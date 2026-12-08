import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const serializedQueues = new Map<string, Promise<unknown>>();

/**
 * In-process async mutex per resource key to prevent concurrent read-modify-write
 * races on JSON persistence files and reference ID allocation.
 */
export function runSerialized<T>(queueKey: string, task: () => Promise<T> | T): Promise<T> {
  const prev = serializedQueues.get(queueKey) ?? Promise.resolve();
  const next = prev.then(
    () => task(),
    () => task()
  );
  const cleanup = next.then(
    () => undefined,
    () => undefined
  );
  serializedQueues.set(queueKey, cleanup);
  return next;
}

export function sanitizePlainText(raw: unknown, maxLength: number): string {
  const str = typeof raw === 'string' ? raw : String(raw ?? '');
  const stripped = str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return stripped.trim().slice(0, maxLength);
}

export function normalizeDigitsOnly(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function normalizePersonNameForCompare(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export interface DuplicateCandidateRecord {
  id: string;
  referenceId: string;
  fullName: string;
  phoneNumber: string;
  expectedTravelDate: string;
  applicantsCount: number;
  createdAt: string;
  clientSubmissionId?: string;
}

export function findRecentNearDuplicate<T extends DuplicateCandidateRecord>(
  existing: T[],
  candidate: {
    fullName: string;
    phoneNumber: string;
    expectedTravelDate: string;
    applicantsCount: number;
  },
  windowMs = 120_000
): T | null {
  const candidatePhone = normalizeDigitsOnly(candidate.phoneNumber);
  const candidateName = normalizePersonNameForCompare(candidate.fullName);
  const nowMs = Date.now();

  if (!candidatePhone || !candidateName) return null;

  for (const item of existing) {
    const createdMs = Date.parse(item.createdAt);
    if (!Number.isFinite(createdMs) || Math.abs(nowMs - createdMs) > windowMs) {
      continue;
    }
    if (
      normalizeDigitsOnly(item.phoneNumber) === candidatePhone &&
      normalizePersonNameForCompare(item.fullName) === candidateName &&
      item.expectedTravelDate === candidate.expectedTravelDate &&
      item.applicantsCount === candidate.applicantsCount
    ) {
      return item;
    }
  }
  return null;
}

export function generateAtomicUniqueReferenceId(
  existingReferenceIds: Iterable<string>,
  inFlightReferenceIds: Set<string>,
  yearOverride?: number
): string {
  const taken = new Set<string>(existingReferenceIds);
  for (const ref of inFlightReferenceIds) {
    taken.add(ref);
  }
  const year = yearOverride || new Date().getFullYear();

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const num = crypto.randomInt(100000, 999999);
    const candidate = `NSK-${year}-${num}`;
    if (!taken.has(candidate)) {
      inFlightReferenceIds.add(candidate);
      return candidate;
    }
  }

  let fallbackNum = Number.parseInt(Date.now().toString().slice(-6), 10) || 100000;
  for (let offset = 0; offset < 1000; offset += 1) {
    const wrapped = 100000 + ((fallbackNum + offset) % 899999);
    const candidate = `NSK-${year}-${wrapped}`;
    if (!taken.has(candidate)) {
      inFlightReferenceIds.add(candidate);
      return candidate;
    }
  }

  throw new Error('تعذر توليد رقم مرجعي فريد للطلب في الوقت الحالي');
}

export interface AuditLogStoredEntry {
  id: string;
  timestampIso: string;
  actorEmail: string;
  actorRole: string;
  actorRoleAr: string;
  actionType:
    | 'application_created'
    | 'status_change'
    | 'document_review'
    | 'note_update'
    | 'assignment_update'
    | 'whatsapp_notification'
    | 'document_viewed'
    | 'csv_exported'
    | 'staff_role_change'
    | 'testimonial_change'
    | 'diagnostics_run';
  targetType: 'application' | 'document' | 'customer' | 'staff' | 'testimonial' | 'system';
  targetId: string;
  referenceId?: string;
  summaryAr: string;
  note?: string;
}

export function readAuditLogsFromDisk(auditDbPath: string): AuditLogStoredEntry[] {
  try {
    if (!fs.existsSync(auditDbPath)) {
      return [];
    }
    const raw = fs.readFileSync(auditDbPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AuditLogStoredEntry[]) : [];
  } catch {
    return [];
  }
}

export function writeAuditLogsToDisk(
  auditDbPath: string,
  entries: AuditLogStoredEntry[]
): void {
  const dir = path.dirname(auditDbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const bounded = entries.slice(0, 2000);
  const tempPath = `${auditDbPath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(bounded, null, 2), 'utf-8');
  fs.renameSync(tempPath, auditDbPath);
}

export async function recordAuditLogSerialized(
  auditDbPath: string,
  input: Omit<AuditLogStoredEntry, 'id' | 'timestampIso'> & {
    id?: string;
    timestampIso?: string;
  }
): Promise<AuditLogStoredEntry> {
  const entry: AuditLogStoredEntry = {
    id: input.id || `aud-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    timestampIso: input.timestampIso || new Date().toISOString(),
    actorEmail: sanitizePlainText(input.actorEmail, 160),
    actorRole: sanitizePlainText(input.actorRole, 40),
    actorRoleAr: sanitizePlainText(input.actorRoleAr, 60),
    actionType: input.actionType,
    targetType: input.targetType,
    targetId: sanitizePlainText(input.targetId, 128),
    ...(input.referenceId ? { referenceId: sanitizePlainText(input.referenceId, 24) } : {}),
    summaryAr: sanitizePlainText(input.summaryAr, 220),
    ...(input.note ? { note: sanitizePlainText(input.note, 300) } : {}),
  };

  await runSerialized('audit_logs', () => {
    const current = readAuditLogsFromDisk(auditDbPath);
    writeAuditLogsToDisk(auditDbPath, [entry, ...current]);
  });

  return entry;
}

export interface DiagnosticApplicationInput {
  id: string;
  referenceId: string;
  fullName: string;
  phoneNumber: string;
  expectedTravelDate: string;
  applicantsCount: number;
  createdAt: string;
  documents?: Array<{
    id: string;
    type: string;
    storedFileName?: string;
  }>;
}

export interface DiagnosticReportIssue {
  id: string;
  code:
    | 'duplicate_reference_id'
    | 'near_duplicate_submission'
    | 'shared_phone_multiple_names'
    | 'invalid_phone_format'
    | 'missing_uploaded_file';
  severity: 'critical' | 'warning' | 'info';
  titleAr: string;
  detailAr: string;
  affectedIds: string[];
  referenceIds: string[];
}

export interface DiagnosticReportResult {
  checkedAtIso: string;
  totalRecordsScanned: number;
  totalLeadsScanned: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  issues: DiagnosticReportIssue[];
}

/**
 * Strictly read-only non-destructive data quality and anomaly scanner.
 * Never auto-deletes or auto-merges customer/order records.
 */
export function buildNonDestructiveDataQualityReport(
  records: DiagnosticApplicationInput[],
  leadsCount: number,
  uploadsDir: string
): DiagnosticReportResult {
  const issues: DiagnosticReportIssue[] = [];

  // 1. Duplicate reference IDs
  const byReference = new Map<string, DiagnosticApplicationInput[]>();
  for (const rec of records) {
    const key = rec.referenceId.trim().toUpperCase();
    const list = byReference.get(key) || [];
    list.push(rec);
    byReference.set(key, list);
  }
  for (const [refId, group] of byReference.entries()) {
    if (group.length > 1) {
      issues.push({
        id: `dup-ref-${refId}`,
        code: 'duplicate_reference_id',
        severity: 'critical',
        titleAr: `تكرار رقم مرجعي: ${refId}`,
        detailAr: `يوجد ${group.length} سجلات تشترك في نفس الرقم المرجعي وتحتاج مراجعة يدوية عاجلة.`,
        affectedIds: group.map((g) => g.id),
        referenceIds: [refId],
      });
    }
  }

  // 2. Near-duplicate submissions (same normalized phone + name + travel date within 15 minutes)
  const nearDupChecked = new Set<string>();
  for (let i = 0; i < records.length; i += 1) {
    const a = records[i];
    const phoneA = normalizeDigitsOnly(a.phoneNumber);
    const nameA = normalizePersonNameForCompare(a.fullName);
    const timeA = Date.parse(a.createdAt);
    if (!phoneA || !Number.isFinite(timeA)) continue;

    for (let j = i + 1; j < records.length; j += 1) {
      const b = records[j];
      const pairKey = [a.id, b.id].sort().join('::');
      if (nearDupChecked.has(pairKey)) continue;
      const phoneB = normalizeDigitsOnly(b.phoneNumber);
      const nameB = normalizePersonNameForCompare(b.fullName);
      const timeB = Date.parse(b.createdAt);
      if (
        phoneA === phoneB &&
        nameA === nameB &&
        a.expectedTravelDate === b.expectedTravelDate &&
        a.applicantsCount === b.applicantsCount &&
        Number.isFinite(timeB) &&
        Math.abs(timeA - timeB) <= 15 * 60 * 1000
      ) {
        nearDupChecked.add(pairKey);
        issues.push({
          id: `near-dup-${a.id}-${b.id}`,
          code: 'near_duplicate_submission',
          severity: 'warning',
          titleAr: `اشتباه تكرار إرسال للعميل: ${a.fullName}`,
          detailAr: `تم تسجيل طلبين متطابقين في البيانات خلال أقل من 15 دقيقة (${a.referenceId} و ${b.referenceId}).`,
          affectedIds: [a.id, b.id],
          referenceIds: [a.referenceId, b.referenceId],
        });
      }
    }
  }

  // 3. Shared phone number across distinct names (never auto-merge — flag for review)
  const phoneBuckets = new Map<
    string,
    { names: Set<string>; ids: string[]; refs: string[] }
  >();
  for (const rec of records) {
    const digits = normalizeDigitsOnly(rec.phoneNumber);
    if (digits.length < 9 || digits.length > 15) {
      issues.push({
        id: `bad-phone-${rec.id}`,
        code: 'invalid_phone_format',
        severity: 'warning',
        titleAr: `تنسيق رقم هاتف غير قياسي (${rec.referenceId})`,
        detailAr: `رقم الهاتف المسجل للعميل «${rec.fullName}» يحتوي على ${digits.length} أرقام ويحتاج تأكيداً يدوياً.`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
      continue;
    }

    const last9 = digits.slice(-9);
    const bucket = phoneBuckets.get(last9) || {
      names: new Set<string>(),
      ids: [],
      refs: [],
    };
    bucket.names.add(normalizePersonNameForCompare(rec.fullName));
    bucket.ids.push(rec.id);
    bucket.refs.push(rec.referenceId);
    phoneBuckets.set(last9, bucket);
  }

  for (const [phoneSuffix, bucket] of phoneBuckets.entries()) {
    if (bucket.names.size > 1) {
      issues.push({
        id: `shared-phone-${phoneSuffix}`,
        code: 'shared_phone_multiple_names',
        severity: 'info',
        titleAr: `هاتف مشترك بين ${bucket.names.size} أسماء مختلفة (***${phoneSuffix.slice(-4)})`,
        detailAr:
          'تم رصد أكثر من اسم مسجل على نفس رقم الهاتف (قد يكون طلباً عائلياً أو وكيلاً). لا يتم الدمج تلقائياً.',
        affectedIds: bucket.ids,
        referenceIds: bucket.refs,
      });
    }
  }

  // 4. Missing stored document files on disk
  for (const rec of records) {
    for (const docItem of rec.documents || []) {
      if (!docItem.storedFileName) continue;
      const safeName = path.basename(docItem.storedFileName);
      const targetPath = path.join(uploadsDir, safeName);
      if (!fs.existsSync(targetPath)) {
        issues.push({
          id: `missing-file-${rec.id}-${docItem.id}`,
          code: 'missing_uploaded_file',
          severity: 'warning',
          titleAr: `ملف مستند مفقود من القرص المحلي (${rec.referenceId})`,
          detailAr: `الملف ${safeName} غير متوفر حالياً في مجلد الخادم المحلي (قد يتوفر عبر النسخة السحابية).`,
          affectedIds: [rec.id],
          referenceIds: [rec.referenceId],
        });
      }
    }
  }

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  return {
    checkedAtIso: new Date().toISOString(),
    totalRecordsScanned: records.length,
    totalLeadsScanned: leadsCount,
    criticalCount,
    warningCount,
    infoCount,
    issues,
  };
}
