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

export type ServerStaffRole =
  | 'super_admin'
  | 'visa_operations_manager'
  | 'document_reviewer'
  | 'customer_support';

export type ServerPermissionKey =
  | 'viewApplications'
  | 'updateApplicationStatus'
  | 'reviewDocuments'
  | 'manageCustomers'
  | 'managePayments'
  | 'manageUsersAndRoles'
  | 'deleteOrders'
  | 'deleteCustomers'
  | 'softDeleteRecords'
  | 'restoreTrash'
  | 'permanentPurge'
  | 'exportData'
  | 'manageIntegrations'
  | 'viewAuditLogs';

export const SERVER_ROLE_PERMISSIONS_MATRIX: Record<
  ServerStaffRole,
  Record<ServerPermissionKey, boolean>
> = {
  super_admin: {
    viewApplications: true,
    updateApplicationStatus: true,
    reviewDocuments: true,
    manageCustomers: true,
    managePayments: true,
    manageUsersAndRoles: true,
    deleteOrders: true,
    deleteCustomers: true,
    softDeleteRecords: true,
    restoreTrash: true,
    permanentPurge: true,
    exportData: true,
    manageIntegrations: true,
    viewAuditLogs: true,
  },
  visa_operations_manager: {
    viewApplications: true,
    updateApplicationStatus: true,
    reviewDocuments: true,
    manageCustomers: true,
    managePayments: true,
    manageUsersAndRoles: false,
    deleteOrders: true,
    deleteCustomers: true,
    softDeleteRecords: true,
    restoreTrash: true,
    permanentPurge: false,
    exportData: true,
    manageIntegrations: false,
    viewAuditLogs: true,
  },
  document_reviewer: {
    viewApplications: true,
    updateApplicationStatus: false,
    reviewDocuments: true,
    manageCustomers: false,
    managePayments: false,
    manageUsersAndRoles: false,
    deleteOrders: false,
    deleteCustomers: false,
    softDeleteRecords: false,
    restoreTrash: false,
    permanentPurge: false,
    exportData: false,
    manageIntegrations: false,
    viewAuditLogs: false,
  },
  customer_support: {
    viewApplications: true,
    updateApplicationStatus: false,
    reviewDocuments: false,
    manageCustomers: true,
    managePayments: false,
    manageUsersAndRoles: false,
    deleteOrders: false,
    deleteCustomers: false,
    softDeleteRecords: false,
    restoreTrash: false,
    permanentPurge: false,
    exportData: false,
    manageIntegrations: false,
    viewAuditLogs: false,
  },
};

export interface SoftDeleteRecordMeta {
  deletedAtIso: string;
  deletedByEmail: string;
  deletedByRole: string;
  deleteReason: string;
  originalStatus?: string;
}

export interface CustomerDeleteGuardInput {
  phoneNumber: string;
  fullName: string;
  applications: Array<{
    id: string;
    referenceId: string;
    fullName: string;
    phoneNumber: string;
    status: string;
    payment?: { status?: string };
    softDelete?: SoftDeleteRecordMeta;
  }>;
}

export function evaluateCustomerSoftDeleteGuard(input: CustomerDeleteGuardInput): {
  allowed: boolean;
  reasonAr?: string;
  blockingReferenceIds: string[];
} {
  const targetPhoneKey = normalizeDigitsOnly(input.phoneNumber).slice(-9);
  const targetNameKey = normalizePersonNameForCompare(input.fullName);

  const matchingApps = input.applications.filter((app) => {
    if (app.softDelete) return false;
    const appPhoneKey = normalizeDigitsOnly(app.phoneNumber).slice(-9);
    const appNameKey = normalizePersonNameForCompare(app.fullName);
    return appPhoneKey === targetPhoneKey && appNameKey === targetNameKey;
  });

  const activeOrPaid = matchingApps.filter(
    (app) =>
      app.payment?.status === 'confirmed' ||
      (app.status !== 'visa_issued' && app.status !== 'rejected')
  );

  if (activeOrPaid.length > 0) {
    return {
      allowed: false,
      blockingReferenceIds: activeOrPaid.map((a) => a.referenceId),
      reasonAr: `لا يمكن حذف ملف العميل لارتباطه بـ ${activeOrPaid.length} طلب نشط أو مدفوع (${activeOrPaid
        .map((a) => a.referenceId)
        .join('، ')}).`,
    };
  }

  return { allowed: true, blockingReferenceIds: [] };
}

export function evaluateApplicationPurgeGuard(app: {
  referenceId: string;
  status: string;
  payment?: { status?: string };
  softDelete?: SoftDeleteRecordMeta;
}): {
  canPurge: boolean;
  blockedReasonAr?: string;
} {
  if (!app.softDelete) {
    return {
      canPurge: false,
      blockedReasonAr: 'يجب نقل السجل إلى سلة المحذوفات أولاً قبل الحذف النهائي.',
    };
  }
  if (app.payment?.status === 'confirmed') {
    return {
      canPurge: false,
      blockedReasonAr:
        'لا يُسمح بالحذف النهائي لطلب يحمل سداداً مؤكداً حفاظاً على سلامة السجلات المالية.',
    };
  }
  if (app.status === 'visa_issued') {
    return {
      canPurge: false,
      blockedReasonAr:
        'لا يُسمح بالحذف النهائي لطلب صدرت تأشيرته حفاظاً على الأرشيف التشغيلي.',
    };
  }
  return { canPurge: true };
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
    | 'staff_revoked'
    | 'testimonial_change'
    | 'diagnostics_run'
    | 'soft_delete'
    | 'restore_record'
    | 'permanent_purge'
    | 'bulk_action';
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
  nationality?: string;
  currentProfession?: string;
  expectedTravelDate: string;
  applicantsCount: number;
  totalAmountEgp?: number;
  status?: string;
  payment?: { status?: string };
  softDelete?: SoftDeleteRecordMeta;
  createdAt: string;
  documents?: Array<{
    id: string;
    type: string;
    storedFileName?: string;
    verificationStatus?: string;
    softDelete?: SoftDeleteRecordMeta;
  }>;
}

export interface DiagnosticReportIssue {
  id: string;
  code:
    | 'duplicate_reference_id'
    | 'near_duplicate_submission'
    | 'shared_phone_multiple_names'
    | 'invalid_phone_format'
    | 'missing_uploaded_file'
    | 'incomplete_application'
    | 'status_inconsistency'
    | 'arithmetic_mismatch'
    | 'test_data_contamination';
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
  scanStatus: 'clean_within_scope' | 'findings';
  emptyScope: boolean;
  issues: DiagnosticReportIssue[];
}

/**
 * Strictly read-only non-destructive data quality and anomaly scanner.
 * Never auto-deletes or auto-merges customer/order records.
 */
export function buildNonDestructiveDataQualityReport(
  rawRecords: DiagnosticApplicationInput[],
  leadsCount: number,
  uploadsDir: string
): DiagnosticReportResult {
  const records = rawRecords.filter((rec) => !rec.softDelete);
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

  // 3. Shared phone number across distinct names + phone format validation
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

  // 4. Missing stored document files on disk & incomplete doc slots
  for (const rec of records) {
    const activeDocs = (rec.documents || []).filter((d) => !d.softDelete);
    if ((rec.documents || []).length > 0 && activeDocs.length < 2) {
      issues.push({
        id: `incomplete-docs-${rec.id}`,
        code: 'incomplete_application',
        severity: 'warning',
        titleAr: `نقص في مستندات الطلب (${rec.referenceId})`,
        detailAr: `عدد المستندات الفعالة للطلب أقل من المطلوب (جواز السفر + الصورة الشخصية).`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
    }

    for (const docItem of activeDocs) {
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

  // 5. Incomplete application core fields
  for (const rec of records) {
    if (
      !rec.fullName?.trim() ||
      !rec.expectedTravelDate?.trim() ||
      !Number.isInteger(rec.applicantsCount) ||
      rec.applicantsCount < 1
    ) {
      issues.push({
        id: `incomplete-fields-${rec.id}`,
        code: 'incomplete_application',
        severity: 'warning',
        titleAr: `بيانات طلب غير مكتملة (${rec.referenceId})`,
        detailAr: `الطلب يفتقر إلى بيانات أساسية مطلوبة (الاسم، تاريخ السفر، أو عدد الأفراد).`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
    }
  }

  // 6. Status inconsistency (e.g., ready/issued with rejected docs or payment on rejected order)
  for (const rec of records) {
    const activeDocs = (rec.documents || []).filter((d) => !d.softDelete);
    const hasBlockedDocs = activeDocs.some((d) => d.verificationStatus === 'replacement_required');
    if (
      (rec.status === 'ready_for_processing' || rec.status === 'visa_issued') &&
      hasBlockedDocs
    ) {
      issues.push({
        id: `status-inconsistent-doc-${rec.id}`,
        code: 'status_inconsistency',
        severity: 'critical',
        titleAr: `تعارض حالة الطلب مع حالة المستند (${rec.referenceId})`,
        detailAr: `حالة الطلب متقدمة بينما يوجد مستند مطلوب استبداله ولم يُعتمد بعد.`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
    }
    if (rec.status === 'rejected' && rec.payment?.status === 'confirmed') {
      issues.push({
        id: `status-inconsistent-pay-${rec.id}`,
        code: 'status_inconsistency',
        severity: 'critical',
        titleAr: `طلب مرفوض بسداد مؤكد (${rec.referenceId})`,
        detailAr: `الطلب مسجل بحالة «مرفوض / مغلق» رغم وجود سداد مؤكد — يتطلب مراجعة مالية.`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
    }
  }

  // 7. Arithmetic mismatch (totalAmountEgp vs applicantsCount * 7900, legacy 7400/9500)
  for (const rec of records) {
    if (
      typeof rec.totalAmountEgp === 'number' &&
      Number.isInteger(rec.applicantsCount) &&
      rec.applicantsCount >= 1 &&
      rec.totalAmountEgp !== rec.applicantsCount * 7400 &&
      rec.totalAmountEgp !== rec.applicantsCount * 7900 &&
      rec.totalAmountEgp !== rec.applicantsCount * 9500
    ) {
      issues.push({
        id: `arith-mismatch-${rec.id}`,
        code: 'arithmetic_mismatch',
        severity: 'warning',
        titleAr: `فرق حسابي في إجمالي الطلب (${rec.referenceId})`,
        detailAr: `الإجمالي المسجل (${rec.totalAmountEgp}) لا يطابق حاصل ضرب عدد الأفراد (${rec.applicantsCount}) في السعر المعتمد.`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
    }
  }

  // 8. Test-data contamination heuristic
  for (const rec of records) {
    const lowerName = normalizePersonNameForCompare(rec.fullName);
    const digits = normalizeDigitsOnly(rec.phoneNumber);
    const isSuspectedTest =
      /\b(test|qa|dummy|sandbox)\b/.test(lowerName) ||
      /تجرب|تيست|اختبار/.test(lowerName) ||
      /^(01000000000|01111111111|01222222222|123456789)/.test(digits);
    if (isSuspectedTest) {
      issues.push({
        id: `test-data-${rec.id}`,
        code: 'test_data_contamination',
        severity: 'info',
        titleAr: `بيانات اختبار محتملة (${rec.referenceId})`,
        detailAr: `السجل «${rec.fullName}» يحمل مؤشرات بيانات تجريبية ويمكن مراجعته أو نقله لسلة المحذوفات.`,
        affectedIds: [rec.id],
        referenceIds: [rec.referenceId],
      });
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
    scanStatus: issues.length > 0 ? 'findings' : 'clean_within_scope',
    emptyScope: records.length === 0 && leadsCount === 0,
    issues,
  };
}
