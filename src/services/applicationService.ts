import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  AdminDocumentItem,
  AdminRole,
  AdminTrashItem,
  ApplicationApplicantItem,
  ApplicationHistoryEntry,
  ApplicationPaymentInfo,
  ApplicationQualificationInfo,
  ApplicationRecordStatus,
  AssignableStaffRole,
  AuditActionType,
  AuditLogEntry,
  DataQualityReport,
  DocumentVerificationStatus,
  IntegrationServiceStatus,
  PaymentConfirmationSource,
  ProgressiveLeadRecord,
  SoftDeleteMetadata,
  StaffDirectoryEntry,
  TrashRecordType,
  WhatsappConfirmationState,
} from '../types/admin';
import {
  BankStatementStatus,
  OrderReceiptSummary,
  SubmissionOutcome,
  SubmissionOutcomeStatus,
  TrackingResultData,
  VisaApplicationFormData,
} from '../types/visa';
import { calculateTotalVisaPrice, getApplicationStatusLabel } from '../utils/formatters';
import { computeStaffKey, computeTrackingKey } from '../utils/trackingHash';
import { isCategoryAllowed } from '../tracking/consentManager';
import { readFbpCookie } from '../tracking/metaPixel';
import { getAttributionSnapshot } from '../tracking/utmAttribution';

// Blueprint-synchronized volumetric & regex constraints (firebase-blueprint.json)
export const BLUEPRINT_LIMITS = {
  fullNameMin: 5,
  fullNameMax: 150,
  phoneMin: 9,
  phoneMax: 20,
  phonePattern: /^\+?[0-9\s\-()]{9,20}$/,
  nationalityMin: 2,
  nationalityMax: 80,
  professionMin: 2,
  professionMax: 120,
  notesMax: 2000,
  referencePattern: /^NSK-[0-9]{4}-[0-9]{6}$/,
} as const;

export function formatUserFacingErrorAr(err: unknown, fallbackMessage: string): string {
  const raw = err instanceof Error ? err.message.trim() : typeof err === 'string' ? err.trim() : '';
  if (!raw) return fallbackMessage;

  let codeHint = raw.toLowerCase();
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        codeHint = parsed.error.trim().toLowerCase();
      } else {
        return fallbackMessage;
      }
    } catch {
      return fallbackMessage;
    }
  } else if (raw.includes('"operationType"')) {
    return fallbackMessage;
  }

  if (
    codeHint.includes('permission-denied') ||
    codeHint.includes('missing or insufficient permissions')
  ) {
    return 'تعذر تنفيذ العملية لعدم تطابق الصلاحيات أو قواعد التحقق في قاعدة البيانات السحابية.';
  }
  if (codeHint.includes('already-exists')) {
    return 'هذا السجل مسجل بالفعل في قاعدة البيانات السحابية.';
  }
  if (codeHint.includes('not-found') || codeHint.includes('no document to update')) {
    return 'تعذر العثور على السجل المطلوب في قاعدة البيانات السحابية. يرجى تحديث الصفحة والمحاولة مرة أخرى.';
  }
  if (codeHint.includes('unavailable') || codeHint.includes('failed to get document')) {
    return 'قاعدة البيانات السحابية غير متاحة مؤقتاً. يرجى التحقق من الاتصال والمحاولة مرة أخرى.';
  }
  if (codeHint.includes('deadline-exceeded') || codeHint.includes('timeout')) {
    return 'استغرق الاتصال بقاعدة البيانات وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.';
  }
  if (codeHint.includes('resource-exhausted') || codeHint.includes('quota')) {
    return 'تم بلوغ الحد المؤقت للطلبات على قاعدة البيانات. يرجى الانتظار قليلاً ثم إعادة المحاولة.';
  }
  if (codeHint.includes('unauthenticated')) {
    return 'انتهت صلاحية جلسة تسجيل الدخول. يرجى إعادة تسجيل الدخول والمحاولة مرة أخرى.';
  }
  if (codeHint.includes('failed-precondition')) {
    return 'تعذر إتمام التحديث بسبب تعارض في حالة السجل الحالية. يرجى تحديث الصفحة والمحاولة مرة أخرى.';
  }

  // Return clean Arabic or explicit user-facing messages only
  if (/[\u0600-\u06FF]/.test(raw) && !raw.includes('{"')) {
    return raw;
  }
  return fallbackMessage;
}

async function rollbackServerApplication(
  applicationId: string,
  receiptToken?: string
): Promise<void> {
  if (!applicationId || !receiptToken) return;
  try {
    await fetch(`/api/applications/${encodeURIComponent(applicationId)}/rollback`, {
      method: 'POST',
      headers: {
        'x-receipt-token': receiptToken,
      },
    });
  } catch {
    // Non-fatal cleanup request
  }
}

interface FirestoreDocumentMap {
  id: string;
  type: 'passport' | 'personal_photo';
  labelAr: string;
  fileName: string;
  storedFileName: string;
  fileSizeBytes: number;
  mimeType: string;
  verificationStatus: DocumentVerificationStatus;
  replacementReason?: string;
}

interface FirestoreApplicationDoc {
  id: string;
  referenceId: string;
  trackingKey: string;
  customerId: string;
  adminOwnerEmail: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  expectedTravelDate: string;
  applicantsCount: number;
  totalAmountEgp: number;
  bankStatementStatus: BankStatementStatus;
  explanatoryNotes: string;
  dataUsageConsent: boolean;
  status: ApplicationRecordStatus;
  passportDoc: FirestoreDocumentMap;
  photoDoc: FirestoreDocumentMap;
  statusHistory?: ApplicationHistoryEntry[];
  whatsappConfirmation?: WhatsappConfirmationState;
  qualification?: ApplicationQualificationInfo;
  payment?: ApplicationPaymentInfo;
  internalNotes?: string;
  assignedToEmail?: string;
  assignedToNameAr?: string;
  biometricsAppointmentDate?: string;
  biometricsCenter?: string;
  applicants?: ApplicationApplicantItem[];
  softDelete?: SoftDeleteMetadata;
  createdAtIso: string;
}

function sanitizeWhatsappConfirmation(
  raw: WhatsappConfirmationState | undefined
): WhatsappConfirmationState | undefined {
  if (!raw || (raw.status !== 'sent' && raw.status !== 'failed')) return undefined;
  if (!Array.isArray(raw.templateParameters) || raw.templateParameters.length !== 4) {
    return undefined;
  }

  return {
    status: raw.status,
    idempotencyKey: String(raw.idempotencyKey || '').slice(0, 80),
    recipientPhone: String(raw.recipientPhone || '').slice(0, 24),
    attempts: Math.max(1, Math.min(50, Math.floor(raw.attempts || 1))),
    lastAttemptAtIso: String(raw.lastAttemptAtIso || new Date().toISOString()).slice(0, 35),
    ...(raw.status === 'sent' && raw.sentAtIso
      ? { sentAtIso: String(raw.sentAtIso).slice(0, 35) }
      : {}),
    ...(raw.status === 'failed' && raw.failureReason
      ? { failureReason: String(raw.failureReason).slice(0, 300) }
      : {}),
    templateParameters: [
      String(raw.templateParameters[0] || ''),
      String(raw.templateParameters[1] || ''),
      String(raw.templateParameters[2] || ''),
      String(raw.templateParameters[3] || ''),
    ],
    messagePreview: String(raw.messagePreview || '').slice(0, 600),
  };
}

function mapFirestoreDocToAdminRecord(raw: FirestoreApplicationDoc): AdminApplicationRecord {
  const rawDocs: Array<FirestoreDocumentMap & { softDelete?: SoftDeleteMetadata }> = [
    raw.passportDoc,
    raw.photoDoc,
  ].filter(Boolean);
  const docs: AdminDocumentItem[] = rawDocs.filter((d) => !d.softDelete);
  return {
    id: raw.id,
    referenceId: raw.referenceId,
    trackingKey: raw.trackingKey,
    customerId: raw.customerId,
    fullName: raw.fullName,
    phoneNumber: raw.phoneNumber,
    nationality: raw.nationality,
    currentProfession: raw.currentProfession,
    expectedTravelDate: raw.expectedTravelDate,
    applicantsCount: raw.applicantsCount,
    totalAmountEgp: raw.totalAmountEgp,
    bankStatementStatus: raw.bankStatementStatus,
    explanatoryNotes: raw.explanatoryNotes || '',
    status: raw.status,
    documents: docs,
    statusHistory: Array.isArray(raw.statusHistory) ? raw.statusHistory : [],
    ...(raw.whatsappConfirmation ? { whatsappConfirmation: raw.whatsappConfirmation } : {}),
    ...(raw.qualification ? { qualification: raw.qualification } : {}),
    ...(raw.payment ? { payment: raw.payment } : {}),
    ...(raw.internalNotes ? { internalNotes: raw.internalNotes } : {}),
    ...(raw.assignedToEmail ? { assignedToEmail: raw.assignedToEmail } : {}),
    ...(raw.assignedToNameAr ? { assignedToNameAr: raw.assignedToNameAr } : {}),
    ...(raw.biometricsAppointmentDate ? { biometricsAppointmentDate: raw.biometricsAppointmentDate } : {}),
    ...(raw.biometricsCenter ? { biometricsCenter: raw.biometricsCenter } : {}),
    ...(Array.isArray(raw.applicants) ? { applicants: raw.applicants } : {}),
    ...(raw.softDelete ? { softDelete: raw.softDelete } : {}),
    createdAt: raw.createdAtIso,
    source: 'cloud_firestore',
  };
}

const MAX_CLOUD_DATA_URL_LENGTH = 820000;
const MAX_RAW_PDF_CLOUD_BYTES = 580000;

interface CloudAttachmentPayload {
  mimeType: 'image/jpeg' | 'application/pdf';
  dataUrl: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unexpected FileReader output'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  quality: number
): Promise<string | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const encoded = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objectUrl);
        resolve(encoded);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

async function buildCloudAttachmentCopy(file: File | undefined): Promise<CloudAttachmentPayload | null> {
  if (!file || typeof document === 'undefined') return null;

  try {
    if (file.type === 'application/pdf') {
      if (file.size > MAX_RAW_PDF_CLOUD_BYTES) {
        return null;
      }
      const dataUrl = await readFileAsDataUrl(file);
      if (
        dataUrl.length >= 20 &&
        dataUrl.length <= MAX_CLOUD_DATA_URL_LENGTH &&
        dataUrl.startsWith('data:application/pdf;base64,')
      ) {
        return { mimeType: 'application/pdf', dataUrl };
      }
      return null;
    }

    if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp') {
      const firstPass = await compressImageToDataUrl(file, 1280, 0.78);
      if (
        firstPass &&
        firstPass.length >= 20 &&
        firstPass.length <= MAX_CLOUD_DATA_URL_LENGTH &&
        firstPass.startsWith('data:image/jpeg;base64,')
      ) {
        return { mimeType: 'image/jpeg', dataUrl: firstPass };
      }

      const secondPass = await compressImageToDataUrl(file, 960, 0.6);
      if (
        secondPass &&
        secondPass.length >= 20 &&
        secondPass.length <= MAX_CLOUD_DATA_URL_LENGTH &&
        secondPass.startsWith('data:image/jpeg;base64,')
      ) {
        return { mimeType: 'image/jpeg', dataUrl: secondPass };
      }
    }
  } catch {
    return null;
  }

  return null;
}

function dataUrlToBlobUrl(dataUrl: string, fallbackMime: string): { blobUrl: string; mimeType: string } {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) {
    throw new Error('بيانات المستند السحابي غير مكتملة');
  }
  const header = dataUrl.slice(0, commaIndex);
  const base64Body = dataUrl.slice(commaIndex + 1);
  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  const mimeType = mimeMatch?.[1] || fallbackMime || 'application/octet-stream';

  const binary = atob(base64Body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return {
    blobUrl: URL.createObjectURL(blob),
    mimeType,
  };
}

function sanitizeDocumentMap(
  docItem: AdminDocumentItem,
  expectedType: 'passport' | 'personal_photo'
): FirestoreDocumentMap {
  const verificationStatus = docItem.verificationStatus || DocumentVerificationStatus.PENDING;
  const cleanReason =
    verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
    docItem.replacementReason?.trim()
      ? docItem.replacementReason.trim().slice(0, 300)
      : '';

  return {
    id: docItem.id.slice(0, 128),
    type: expectedType,
    labelAr: (expectedType === 'passport' ? 'صورة جواز السفر' : 'صورة شخصية').slice(0, 60),
    fileName: (docItem.fileName || 'document.jpg').slice(0, 160),
    storedFileName: (docItem.storedFileName || '0-00000000.bin').slice(0, 120),
    fileSizeBytes: Math.max(1, Math.min(10485760, Math.floor(docItem.fileSizeBytes || 1))),
    mimeType: (docItem.mimeType || 'image/jpeg').slice(0, 40),
    verificationStatus,
    ...(cleanReason ? { replacementReason: cleanReason } : {}),
  };
}

function getConsentedAttributionSnapshot() {
  const analyticsAllowed = isCategoryAllowed('analytics');
  const marketingAllowed = isCategoryAllowed('marketing');
  if (!marketingAllowed && !analyticsAllowed) {
    return undefined;
  }
  const { firstTouch, lastTouch } = getAttributionSnapshot();
  if (!firstTouch && !lastTouch) return undefined;

  const sanitizeTouchForServer = (t: typeof firstTouch) =>
    t
      ? {
          ...(t.utm_source ? { utm_source: t.utm_source } : {}),
          ...(t.utm_medium ? { utm_medium: t.utm_medium } : {}),
          ...(t.utm_campaign ? { utm_campaign: t.utm_campaign } : {}),
          ...(t.utm_content ? { utm_content: t.utm_content } : {}),
          ...(t.utm_term ? { utm_term: t.utm_term } : {}),
          ...(t.campaign_id ? { campaign_id: t.campaign_id } : {}),
          ...(t.adset_id ? { adset_id: t.adset_id } : {}),
          ...(t.ad_id ? { ad_id: t.ad_id } : {}),
          ...(t.placement ? { placement: t.placement } : {}),
          ...(marketingAllowed && t.fbclid ? { fbclid: t.fbclid } : {}),
          ...(marketingAllowed && t.fbc ? { fbc: t.fbc } : {}),
          ...(t.landingPath ? { landingPath: t.landingPath } : {}),
          ...(t.referrerHost ? { referrerHost: t.referrerHost } : {}),
          capturedAtIso: t.capturedAtIso,
        }
      : undefined;

  return {
    firstTouch: sanitizeTouchForServer(firstTouch),
    lastTouch: sanitizeTouchForServer(lastTouch),
  };
}

function getConsentedTrackingContextPayload() {
  const marketingConsent = isCategoryAllowed('marketing');
  const attribution = getAttributionSnapshot();
  const eventSourceUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;

  return {
    marketingConsent,
    ...(marketingConsent && readFbpCookie() ? { fbp: readFbpCookie() } : {}),
    ...(marketingConsent && attribution.fbc ? { fbc: attribution.fbc } : {}),
    ...(eventSourceUrl ? { eventSourceUrl } : {}),
  };
}

export async function saveProgressiveLead(params: {
  leadSessionId: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  websiteHoneypot?: string;
}): Promise<void> {
  try {
    const safeAttribution = getConsentedAttributionSnapshot();
    await fetch('/api/leads/progressive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      keepalive: true,
      body: JSON.stringify({
        leadSessionId: params.leadSessionId,
        fullName: params.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMax),
        phoneNumber: params.phoneNumber.trim().slice(0, BLUEPRINT_LIMITS.phoneMax),
        nationality: params.nationality.trim().slice(0, BLUEPRINT_LIMITS.nationalityMax),
        currentProfession: params.currentProfession
          .trim()
          .slice(0, BLUEPRINT_LIMITS.professionMax),
        ...(params.websiteHoneypot ? { website: params.websiteHoneypot } : {}),
        ...(safeAttribution ? { attribution: safeAttribution } : {}),
      }),
    });
  } catch {
    // Non-blocking progressive lead capture: never block applicant progression
  }
}

const ORDER_RECEIPTS_STORAGE_KEY = 'nashka_confirmed_receipts_v1';

export function saveSessionOrderReceipt(receipt: OrderReceiptSummary): void {
  if (typeof window === 'undefined' || !receipt.referenceId) return;
  try {
    const raw = window.sessionStorage.getItem(ORDER_RECEIPTS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is OrderReceiptSummary =>
            Boolean(item && typeof item === 'object' && typeof (item as OrderReceiptSummary).referenceId === 'string')
        )
      : [];

    // Store non-PII confirmation summary only
    const sanitizedEntry: OrderReceiptSummary = {
      referenceId: receipt.referenceId,
      status: receipt.status,
      applicantsCount: receipt.applicantsCount,
      totalAmountEgp: receipt.totalAmountEgp,
      createdAt: receipt.createdAt,
      ...(receipt.receiptToken ? { receiptToken: receipt.receiptToken } : {}),
    };

    const filtered = list.filter(
      (item) => item.referenceId.toUpperCase() !== sanitizedEntry.referenceId.toUpperCase()
    );
    window.sessionStorage.setItem(
      ORDER_RECEIPTS_STORAGE_KEY,
      JSON.stringify([sanitizedEntry, ...filtered].slice(0, 5))
    );
  } catch {
    // Ignore sessionStorage restrictions cleanly
  }
}

export function getSessionOrderReceipt(referenceId: string): OrderReceiptSummary | null {
  if (typeof window === 'undefined') return null;
  const cleanRef = referenceId.trim().toUpperCase();
  if (!BLUEPRINT_LIMITS.referencePattern.test(cleanRef)) return null;
  try {
    const raw = window.sessionStorage.getItem(ORDER_RECEIPTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const match = parsed.find(
      (item): item is OrderReceiptSummary =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as OrderReceiptSummary).referenceId === 'string' &&
            (item as OrderReceiptSummary).referenceId.toUpperCase() === cleanRef
        )
    );
    return match || null;
  } catch {
    return null;
  }
}

export async function fetchVerifiedOrderReceipt(
  referenceId: string,
  receiptToken?: string
): Promise<
  { ok: true; receipt: OrderReceiptSummary } | { ok: false; error: string; rejectedByServer?: boolean }
> {
  const cleanRef = referenceId.trim().toUpperCase();
  if (!BLUEPRINT_LIMITS.referencePattern.test(cleanRef)) {
    return {
      ok: false,
      error: 'رقم الطلب المرجعي غير صالح للتحقق.',
      rejectedByServer: true,
    };
  }

  const cachedReceipt = getSessionOrderReceipt(cleanRef);
  const effectiveToken = (receiptToken || cachedReceipt?.receiptToken || '').trim();
  if (effectiveToken.length < 16) {
    return {
      ok: false,
      error: 'تعذر التحقق من جلسة تأكيد هذا الطلب.',
      rejectedByServer: true,
    };
  }

  try {
    const params = new URLSearchParams({ ref: cleanRef });
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    let response: Response;
    try {
      response = await fetch(`/api/applications/receipt?${params.toString()}`, {
        headers: {
          'x-receipt-token': effectiveToken,
        },
        cache: 'no-store',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const rawText = await response.text();
    let data: {
      ok?: boolean;
      receipt?: OrderReceiptSummary;
      error?: string;
    } = {};
    try {
      data = rawText ? (JSON.parse(rawText) as typeof data) : {};
    } catch {
      data = {};
    }

    if (!response.ok || !data.ok || !data.receipt) {
      return {
        ok: false,
        error: data.error || 'تعذر التحقق من بيانات تأكيد هذا الطلب.',
        rejectedByServer: response.status === 400 || response.status === 404,
      };
    }

    const verifiedReceipt: OrderReceiptSummary = {
      ...data.receipt,
      receiptToken: effectiveToken,
    };
    saveSessionOrderReceipt(verifiedReceipt);
    return { ok: true, receipt: verifiedReceipt };
  } catch {
    return {
      ok: false,
      error: 'تعذر الاتصال بالخادم للتحقق من تأكيد الطلب.',
      rejectedByServer: false,
    };
  }
}

export async function submitVisaApplication(
  formData: VisaApplicationFormData,
  progressiveLeadSessionId?: string,
  clientSubmissionId?: string,
  websiteHoneypot?: string
): Promise<SubmissionOutcome> {
  const totalEgp = calculateTotalVisaPrice(formData.applicantsCount);

  try {
    const safeFullName = formData.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMax);
    const safePhone = formData.phoneNumber.trim().slice(0, BLUEPRINT_LIMITS.phoneMax);
    const safeNationality = formData.nationality.trim().slice(0, BLUEPRINT_LIMITS.nationalityMax);
    const safeProfession = formData.currentProfession
      .trim()
      .slice(0, BLUEPRINT_LIMITS.professionMax);
    const safeNotes = formData.explanatoryNotes.trim().slice(0, BLUEPRINT_LIMITS.notesMax);
    const effectiveBankStatus: BankStatementStatus =
      formData.bankStatementStatus || BankStatementStatus.NEED_CONSULTATION;

    const payload = new FormData();
    payload.append('fullName', safeFullName);
    payload.append('phoneNumber', safePhone);
    payload.append('nationality', safeNationality);
    payload.append('currentProfession', safeProfession);
    payload.append('expectedTravelDate', formData.expectedTravelDate);
    payload.append('applicantsCount', String(formData.applicantsCount));
    payload.append('bankStatementStatus', effectiveBankStatus);
    payload.append('explanatoryNotes', safeNotes);
    payload.append('dataUsageConsent', String(formData.dataUsageConsent));
    if (websiteHoneypot) {
      payload.append('website', websiteHoneypot);
    }
    if (progressiveLeadSessionId) {
      payload.append('progressiveLeadSessionId', progressiveLeadSessionId);
    }
    if (clientSubmissionId) {
      payload.append('clientSubmissionId', clientSubmissionId);
    }

    if (formData.passportDocument) {
      payload.append('passportDocument', formData.passportDocument.file);
    }
    if (formData.personalPhoto) {
      payload.append('personalPhoto', formData.personalPhoto.file);
    }

    const consentedAttribution = getConsentedAttributionSnapshot();
    if (consentedAttribution) {
      payload.append('attribution', JSON.stringify(consentedAttribution));
    }
    payload.append('trackingContext', JSON.stringify(getConsentedTrackingContextPayload()));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    let response: Response;
    try {
      response = await fetch('/api/applications', {
        method: 'POST',
        body: payload,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const rawText = await response.text();
    let result: {
      ok?: boolean;
      referenceId?: string;
      status?: string;
      applicantsCount?: number;
      createdAt?: string;
      totalAmountEgp?: number;
      receiptToken?: string;
      application?: AdminApplicationRecord;
      error?: string;
    } = {};
    try {
      result = rawText ? (JSON.parse(rawText) as typeof result) : {};
    } catch {
      result = {};
    }

    if (!response.ok || !result.ok || !result.referenceId || !result.application) {
      const fallbackMessage =
        response.status === 413
          ? 'حجم الملفات المرفوعة يتجاوز الحد المسموح به للخادم. يرجى ضغط الصور أو تقليل حجمها والمحاولة مرة أخرى'
          : response.status === 429
          ? 'تم تجاوز الحد المسموح للطلبات المتتالية مؤقتاً، يرجى الانتظار قليلاً ثم المحاولة مرة أخرى'
          : 'تعذر إتمام حفظ الطلب على الخادم. تم الاحتفاظ ببياناتك المدخلة للمحاولة مرة أخرى';
      return {
        status: SubmissionOutcomeStatus.ERROR,
        calculatedTotalEgp: totalEgp,
        timestamp: new Date().toISOString(),
        message: result.error || fallbackMessage,
      };
    }

    const serverApp = result.application;
    if (
      typeof serverApp.totalAmountEgp === 'number' &&
      serverApp.totalAmountEgp !== totalEgp
    ) {
      await rollbackServerApplication(serverApp.id, result.receiptToken);
      return {
        status: SubmissionOutcomeStatus.ERROR,
        calculatedTotalEgp: totalEgp,
        timestamp: new Date().toISOString(),
        message:
          'تم تحديث تسعير الخدمة على الخادم. تم الحفاظ على كافة البيانات التي أدخلتها، يرجى إعادة إرسال الطلب الآن.',
      };
    }

    const trackingKey = computeTrackingKey(serverApp.referenceId, serverApp.phoneNumber);
    const passportSource =
      serverApp.documents.find((d) => d.type === 'passport') || serverApp.documents[0];
    const photoSource =
      serverApp.documents.find((d) => d.type === 'personal_photo') || serverApp.documents[1];

    const passportDoc = sanitizeDocumentMap(passportSource, 'passport');
    const photoDoc = sanitizeDocumentMap(photoSource, 'personal_photo');
    const safeWhatsappConfirmation = sanitizeWhatsappConfirmation(serverApp.whatsappConfirmation);
    const createdAtIso = (serverApp.createdAt || new Date().toISOString()).slice(0, 35);

    const [passportCopy, photoCopy] = await Promise.all([
      buildCloudAttachmentCopy(formData.passportDocument?.file),
      buildCloudAttachmentCopy(formData.personalPhoto?.file),
    ]);

    const appDocPath = `applications/${serverApp.id}`;
    try {
      const batch = writeBatch(db);

      batch.set(doc(db, 'applications', serverApp.id), {
        id: serverApp.id,
        referenceId: serverApp.referenceId,
        trackingKey,
        customerId: serverApp.customerId,
        adminOwnerEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        fullName: safeFullName,
        phoneNumber: safePhone,
        nationality: safeNationality,
        currentProfession: safeProfession,
        expectedTravelDate: serverApp.expectedTravelDate,
        applicantsCount: serverApp.applicantsCount,
        totalAmountEgp: serverApp.totalAmountEgp,
        bankStatementStatus: serverApp.bankStatementStatus,
        explanatoryNotes: safeNotes,
        dataUsageConsent: true,
        status: ApplicationRecordStatus.NEW_SUBMISSION,
        passportDoc,
        photoDoc,
        ...(safeWhatsappConfirmation ? { whatsappConfirmation: safeWhatsappConfirmation } : {}),
        createdAtIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'applicationTracking', trackingKey), {
        trackingKey,
        applicationId: serverApp.id,
        referenceId: serverApp.referenceId,
        applicantDisplayName: safeFullName,
        applicantsCount: serverApp.applicantsCount,
        totalAmountEgp: serverApp.totalAmountEgp,
        expectedTravelDate: serverApp.expectedTravelDate,
        status: ApplicationRecordStatus.NEW_SUBMISSION,
        passportVerificationStatus: DocumentVerificationStatus.PENDING,
        photoVerificationStatus: DocumentVerificationStatus.PENDING,
        createdAtIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (passportCopy) {
        batch.set(doc(db, 'applications', serverApp.id, 'attachments', 'passport'), {
          applicationId: serverApp.id,
          docType: 'passport',
          fileName: passportDoc.fileName,
          mimeType: passportCopy.mimeType,
          dataUrl: passportCopy.dataUrl,
          createdAt: serverTimestamp(),
        });
      }

      if (photoCopy) {
        batch.set(doc(db, 'applications', serverApp.id, 'attachments', 'personal_photo'), {
          applicationId: serverApp.id,
          docType: 'personal_photo',
          fileName: photoDoc.fileName,
          mimeType: photoCopy.mimeType,
          dataUrl: photoCopy.dataUrl,
          createdAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'referenceReservations', serverApp.referenceId), {
        referenceId: serverApp.referenceId,
        applicationId: serverApp.id,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (firestoreErr) {
      await rollbackServerApplication(serverApp.id, result.receiptToken);
      handleFirestoreError(firestoreErr, OperationType.CREATE, appDocPath);
    }

    const confirmedStatus =
      result.status || serverApp.status || ApplicationRecordStatus.NEW_SUBMISSION;
    const confirmedApplicantsCount =
      result.applicantsCount ?? serverApp.applicantsCount ?? formData.applicantsCount;
    const confirmedTotalEgp = serverApp.totalAmountEgp ?? result.totalAmountEgp ?? totalEgp;

    saveSessionOrderReceipt({
      referenceId: serverApp.referenceId,
      status: confirmedStatus,
      applicantsCount: confirmedApplicantsCount,
      totalAmountEgp: confirmedTotalEgp,
      createdAt: createdAtIso,
      ...(result.receiptToken ? { receiptToken: result.receiptToken } : {}),
    });

    return {
      status: SubmissionOutcomeStatus.SUBMITTED_CONFIRMED,
      confirmedReferenceId: serverApp.referenceId,
      confirmedStatus,
      confirmedApplicantsCount,
      calculatedTotalEgp: confirmedTotalEgp,
      timestamp: createdAtIso,
      receiptToken: result.receiptToken,
      message: 'سيقوم فريق نشكا بمراجعة بياناتك ومستنداتك واستكمال الإجراءات.',
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const isCloudSyncError =
      err instanceof Error && err.message.includes('"operationType":"create"');
    const cloudDetail = isCloudSyncError
      ? formatUserFacingErrorAr(
          err,
          'تعذر إتمام حفظ الطلب في قاعدة البيانات السحابية حالياً'
        )
      : '';
    return {
      status: SubmissionOutcomeStatus.ERROR,
      calculatedTotalEgp: totalEgp,
      timestamp: new Date().toISOString(),
      message: isTimeout
        ? 'استغرق رفع المستندات وقتاً أطول من المعتاد. تم الحفاظ على كافة البيانات التي أدخلتها، يرجى التحقق من الاتصال والمحاولة مرة أخرى'
        : isCloudSyncError
        ? `${cloudDetail} تم الحفاظ على كافة البيانات التي أدخلتها لتتمكن من المحاولة مرة أخرى دون فقدانها.`
        : 'تعذر الاتصال بخادم استلام الطلبات. تم الحفاظ على كافة البيانات التي أدخلتها لتتمكن من المحاولة مرة أخرى دون فقدانها',
    };
  }
}

export async function queryApplicationTracking(
  referenceId: string,
  phoneNumber: string
): Promise<{ ok: true; tracking: TrackingResultData } | { ok: false; error: string }> {
  const cleanRef = referenceId.trim().toUpperCase();
  const cleanPhoneDigits = phoneNumber.replace(/[^\d]/g, '');

  if (!cleanRef || cleanRef.length > 32 || cleanPhoneDigits.length < 8 || cleanPhoneDigits.length > 16) {
    return {
      ok: false,
      error: 'يرجى إدخال رقم الطلب المرجعي ورقم الهاتف بشكل صحيح',
    };
  }

  const trackingKey = computeTrackingKey(cleanRef, phoneNumber);
  const trackingPath = `applicationTracking/${trackingKey}`;

  try {
    const snap = await getDoc(doc(db, 'applicationTracking', trackingKey));
    if (snap.exists()) {
      const data = snap.data() as {
        referenceId: string;
        applicantDisplayName: string;
        applicantsCount: number;
        totalAmountEgp: number;
        expectedTravelDate: string;
        status: string;
        passportVerificationStatus: string;
        photoVerificationStatus: string;
        passportReplacementReason?: string;
        photoReplacementReason?: string;
        isTrashed?: boolean;
        createdAtIso: string;
      };

      if (data.isTrashed === true) {
        return {
          ok: false,
          error: 'لم يتم العثور على طلب مطابق لرقم المرجع ورقم الهاتف المدخلين',
        };
      }

      return {
        ok: true,
        tracking: {
          referenceId: data.referenceId,
          fullName: data.applicantDisplayName,
          applicantsCount: data.applicantsCount,
          totalAmountEgp: data.totalAmountEgp,
          expectedTravelDate: data.expectedTravelDate,
          status: data.status,
          createdAt: data.createdAtIso,
          documents: [
            {
              type: 'passport',
              labelAr: 'صورة جواز السفر',
              verificationStatus: data.passportVerificationStatus,
              ...(data.passportReplacementReason
                ? { replacementReason: data.passportReplacementReason }
                : {}),
            },
            {
              type: 'personal_photo',
              labelAr: 'صورة شخصية',
              verificationStatus: data.photoVerificationStatus,
              ...(data.photoReplacementReason
                ? { replacementReason: data.photoReplacementReason }
                : {}),
            },
          ],
        },
      };
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, trackingPath);
    } catch {
      // Logged in structured FirestoreErrorInfo format; fall back to API lookup
    }
  }

  try {
    const params = new URLSearchParams({
      referenceId: cleanRef,
      phone: phoneNumber.trim(),
    });
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    let response: Response;
    try {
      response = await fetch(`/api/applications/track?${params.toString()}`, {
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const rawText = await response.text();
    let data: {
      ok?: boolean;
      tracking?: TrackingResultData;
      error?: string;
    } = {};
    try {
      data = rawText ? (JSON.parse(rawText) as typeof data) : {};
    } catch {
      data = {};
    }

    if (!response.ok || !data.ok || !data.tracking) {
      return {
        ok: false,
        error:
          response.status === 429
            ? 'تم تجاوز عدد محاولات البحث المسموح بها مؤقتاً، يرجى الانتظار قليلاً ثم المحاولة مرة أخرى'
            : data.error || 'لم يتم العثور على طلب مطابق لرقم المرجع ورقم الهاتف المدخلين',
      };
    }

    return { ok: true, tracking: data.tracking };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: isTimeout
        ? 'استغرق الاستعلام عن حالة الطلب وقتاً أطول من المعتاد، يرجى المحاولة مرة أخرى'
        : 'تعذر الاتصال بخدمة متابعة الطلبات حالياً، يرجى المحاولة مرة أخرى',
    };
  }
}

export function subscribeToAdminApplications(
  onRecords: (records: AdminApplicationRecord[]) => void,
  onError: (messageAr: string) => void
): Unsubscribe {
  const appsQuery = query(
    collection(db, 'applications'),
    where('adminOwnerEmail', '==', BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
    limit(250)
  );

  return onSnapshot(
    appsQuery,
    (snapshot) => {
      const mapped = snapshot.docs
        .map((docSnap) => mapFirestoreDocToAdminRecord(docSnap.data() as FirestoreApplicationDoc))
        .filter((rec) => !rec.softDelete)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onRecords(mapped);
    },
    (error) => {
      onError('تعذر مزامنة الطلبات من قاعدة البيانات السحابية');
      handleFirestoreError(error, OperationType.LIST, 'applications');
    }
  );
}

export { deriveAdminCustomers } from '../utils/adminCustomers';

function sanitizeHistoryEntries(entries: ApplicationHistoryEntry[]): ApplicationHistoryEntry[] {
  return entries.slice(0, 20).map((item) => ({
    id: item.id.slice(0, 64),
    timestampIso: item.timestampIso.slice(0, 35),
    actorEmail: item.actorEmail.slice(0, 120),
    actorRoleAr: item.actorRoleAr.slice(0, 60),
    actionType: item.actionType,
    summaryAr: item.summaryAr.slice(0, 160),
    ...(item.note?.trim() ? { note: item.note.trim().slice(0, 300) } : {}),
  }));
}

export async function updateCloudApplicationStatus(
  record: AdminApplicationRecord,
  status: ApplicationRecordStatus,
  idToken: string | null,
  options?: {
    note?: string;
    actorEmail?: string;
    actorRoleAr?: string;
  }
): Promise<ApplicationHistoryEntry[]> {
  const cleanNote = options?.note?.trim().slice(0, 300) || '';
  if (
    (status === ApplicationRecordStatus.REJECTED ||
      status === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED) &&
    cleanNote.length < 4
  ) {
    throw new Error('يرجى كتابة سبب واضح لا يقل عن 4 أحرف عند طلب الاستكمال أو رفض الطلب');
  }

  const trackingKey =
    record.trackingKey || computeTrackingKey(record.referenceId, record.phoneNumber);
  const appPath = `applications/${record.id}`;
  const historyEntry: ApplicationHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: new Date().toISOString(),
    actorEmail: (options?.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 120),
    actorRoleAr: (options?.actorRoleAr || 'فريق الإدارة').slice(0, 60),
    actionType: 'status_change',
    summaryAr: `تغيير حالة الطلب إلى «${getApplicationStatusLabel(status)}»`,
    ...(cleanNote ? { note: cleanNote } : {}),
  };
  const nextHistory = sanitizeHistoryEntries([historyEntry, ...(record.statusHistory || [])]);

  if (record.source === 'cloud_firestore') {
    try {
      const hasTrackingDoc = await trackingDocExists(trackingKey);
      const appPayload = {
        status,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      };
      if (hasTrackingDoc) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'applications', record.id), appPayload);
        batch.update(doc(db, 'applicationTracking', trackingKey), {
          status,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await updateDoc(doc(db, 'applications', record.id), appPayload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  if (idToken) {
    const isPrimaryStore = record.source !== 'cloud_firestore';
    try {
      const response = await fetch(`/api/admin/applications/${encodeURIComponent(record.id)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ status, ...(cleanNote ? { note: cleanNote } : {}) }),
      });
      if (isPrimaryStore && !response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'تعذر تحديث حالة الطلب على الخادم');
      }
    } catch (err) {
      if (isPrimaryStore) {
        throw err;
      }
      // Non-fatal mirror to local server storage
    }
  } else if (record.source !== 'cloud_firestore') {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لتحديث حالة الطلب');
  }

  return nextHistory;
}

export async function updateCloudApplicationDetails(
  record: AdminApplicationRecord,
  updates: {
    internalNotes?: string;
    assignedToEmail?: string;
    assignedToNameAr?: string;
    biometricsAppointmentDate?: string;
    biometricsCenter?: string;
    applicants?: ApplicationApplicantItem[];
  },
  idToken: string | null,
  options?: {
    actorEmail?: string;
    actorRoleAr?: string;
  }
): Promise<ApplicationHistoryEntry[]> {
  const firestorePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  let summaryAr = 'تحديث البيانات التشغيلية للطلب';
  let actionType: ApplicationHistoryEntry['actionType'] = 'note_update';

  if (typeof updates.internalNotes === 'string') {
    firestorePayload.internalNotes = updates.internalNotes.trim().slice(0, 2000);
    summaryAr = 'تحديث الملاحظات الداخلية للطلب';
    actionType = 'note_update';
  }
  if (typeof updates.assignedToEmail === 'string') {
    firestorePayload.assignedToEmail = updates.assignedToEmail.trim().slice(0, 160);
    firestorePayload.assignedToNameAr = (updates.assignedToNameAr || '').trim().slice(0, 120);
    summaryAr = updates.assignedToEmail.trim()
      ? `تعيين الموظف المسؤول: ${updates.assignedToNameAr || updates.assignedToEmail}`
      : 'إزالة تعيين الموظف المسؤول';
    actionType = 'assignment_update';
  }
  if (typeof updates.biometricsAppointmentDate === 'string') {
    firestorePayload.biometricsAppointmentDate = updates.biometricsAppointmentDate.trim().slice(0, 10);
    summaryAr = 'تحديث موعد البصمة الحيوية';
    actionType = 'note_update';
  }
  if (typeof updates.biometricsCenter === 'string') {
    firestorePayload.biometricsCenter = updates.biometricsCenter.trim().slice(0, 120);
  }
  if (Array.isArray(updates.applicants)) {
    firestorePayload.applicants = updates.applicants.slice(0, 20);
    summaryAr = 'تحديث قائمة بيانات المتقدمين';
    actionType = 'note_update';
  }

  const historyEntry: ApplicationHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: new Date().toISOString(),
    actorEmail: (options?.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 120),
    actorRoleAr: (options?.actorRoleAr || 'فريق الإدارة').slice(0, 60),
    actionType,
    summaryAr,
  };
  const nextHistory = sanitizeHistoryEntries([historyEntry, ...(record.statusHistory || [])]);
  firestorePayload.statusHistory = nextHistory;

  if (record.source === 'cloud_firestore') {
    const appPath = `applications/${record.id}`;
    try {
      await updateDoc(doc(db, 'applications', record.id), firestorePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  if (idToken) {
    const isPrimaryStore = record.source !== 'cloud_firestore';
    try {
      const response = await fetch(`/api/admin/applications/${encodeURIComponent(record.id)}/details`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(updates),
      });
      if (isPrimaryStore && !response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'تعذر حفظ التحديثات على الخادم');
      }
    } catch (err) {
      if (isPrimaryStore) {
        throw err;
      }
      // Non-fatal mirror to local server storage
    }
  } else if (record.source !== 'cloud_firestore') {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لحفظ التحديثات');
  }

  return nextHistory;
}

export async function updateCloudDocumentStatus(
  record: AdminApplicationRecord,
  documentId: string,
  verificationStatus: DocumentVerificationStatus,
  idToken: string | null,
  options?: {
    replacementReason?: string;
    actorEmail?: string;
    actorRoleAr?: string;
  }
): Promise<ApplicationHistoryEntry[]> {
  const targetDoc = record.documents.find((d) => d.id === documentId);
  if (!targetDoc) {
    throw new Error('المستند المطلوب تحديثه غير موجود');
  }

  const cleanReason =
    verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
      ? (options?.replacementReason || '').trim().slice(0, 300)
      : '';

  if (
    verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
    !cleanReason
  ) {
    throw new Error('يرجى إدخال سبب طلب استبدال المستند');
  }

  const trackingKey =
    record.trackingKey || computeTrackingKey(record.referenceId, record.phoneNumber);
  const appPath = `applications/${record.id}`;
  const updatedDocMap = sanitizeDocumentMap(
    {
      ...targetDoc,
      verificationStatus,
      replacementReason: cleanReason || undefined,
    },
    targetDoc.type
  );

  const historyEntry: ApplicationHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: new Date().toISOString(),
    actorEmail: (options?.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 120),
    actorRoleAr: (options?.actorRoleAr || 'فريق الإدارة').slice(0, 60),
    actionType: 'document_review',
    summaryAr:
      verificationStatus === DocumentVerificationStatus.APPROVED
        ? `اعتماد ${targetDoc.labelAr}`
        : verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
        ? `طلب استبدال ${targetDoc.labelAr}`
        : `إعادة فحص ${targetDoc.labelAr}`,
    ...(cleanReason ? { note: cleanReason } : {}),
  };
  const nextHistory = sanitizeHistoryEntries([historyEntry, ...(record.statusHistory || [])]);

  if (record.source === 'cloud_firestore') {
    try {
      const hasTrackingDoc = await trackingDocExists(trackingKey);
      if (targetDoc.type === 'passport') {
        const appPayload = {
          passportDoc: updatedDocMap,
          statusHistory: nextHistory,
          updatedAt: serverTimestamp(),
        };
        if (hasTrackingDoc) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'applications', record.id), appPayload);
          batch.update(doc(db, 'applicationTracking', trackingKey), {
            passportVerificationStatus: verificationStatus,
            passportReplacementReason: cleanReason,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          await updateDoc(doc(db, 'applications', record.id), appPayload);
        }
      } else {
        const appPayload = {
          photoDoc: updatedDocMap,
          statusHistory: nextHistory,
          updatedAt: serverTimestamp(),
        };
        if (hasTrackingDoc) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'applications', record.id), appPayload);
          batch.update(doc(db, 'applicationTracking', trackingKey), {
            photoVerificationStatus: verificationStatus,
            photoReplacementReason: cleanReason,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          await updateDoc(doc(db, 'applications', record.id), appPayload);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  if (idToken) {
    const isPrimaryStore = record.source !== 'cloud_firestore';
    try {
      const response = await fetch(
        `/api/admin/applications/${encodeURIComponent(record.id)}/documents/${encodeURIComponent(documentId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            verificationStatus,
            ...(cleanReason ? { replacementReason: cleanReason } : {}),
          }),
        }
      );
      if (isPrimaryStore && !response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'تعذر تحديث حالة فحص المستند على الخادم');
      }
    } catch (err) {
      if (isPrimaryStore) {
        throw err;
      }
      // Non-fatal mirror to local server storage
    }
  } else if (record.source !== 'cloud_firestore') {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لتحديث حالة المستند');
  }

  return nextHistory;
}

export async function retryAdminWhatsappConfirmation(
  record: AdminApplicationRecord,
  idToken: string | null
): Promise<{
  whatsappConfirmation: WhatsappConfirmationState;
  statusHistory: ApplicationHistoryEntry[];
  alreadySent: boolean;
}> {
  if (!idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لإعادة إرسال الإشعار');
  }

  const response = await fetch(
    `/api/admin/applications/${encodeURIComponent(record.id)}/whatsapp/retry`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    }
  );

  const body = (await response.json()) as {
    ok?: boolean;
    alreadySent?: boolean;
    whatsappConfirmation?: WhatsappConfirmationState;
    statusHistory?: ApplicationHistoryEntry[];
    error?: string;
  };

  if (!response.ok || !body.ok || !body.whatsappConfirmation) {
    throw new Error(body.error || 'تعذّر إعادة إرسال إشعار واتساب عبر الخادم');
  }

  const sanitizedWa = sanitizeWhatsappConfirmation(body.whatsappConfirmation);
  if (!sanitizedWa) {
    throw new Error('بيانات حالة إشعار واتساب العائدة من الخادم غير مكتملة');
  }

  const nextHistory = sanitizeHistoryEntries(
    Array.isArray(body.statusHistory) ? body.statusHistory : record.statusHistory || []
  );

  if (!body.alreadySent && record.source === 'cloud_firestore') {
    const appPath = `applications/${record.id}`;
    try {
      await updateDoc(doc(db, 'applications', record.id), {
        whatsappConfirmation: sanitizedWa,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  return {
    whatsappConfirmation: sanitizedWa,
    statusHistory: nextHistory,
    alreadySent: Boolean(body.alreadySent),
  };
}

function stripUndefinedFields<T extends Record<string, unknown>>(obj: T): T {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean as T;
}

export async function qualifyAdminApplication(
  record: AdminApplicationRecord,
  idToken: string | null,
  options?: { note?: string; retryCapiOnly?: boolean }
): Promise<{
  qualification: ApplicationQualificationInfo;
  statusHistory: ApplicationHistoryEntry[];
  alreadyQualified: boolean;
}> {
  if (!idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لتأهيل العميل');
  }

  const cleanNote = options?.note?.trim().slice(0, 500) || '';
  const response = await fetch(
    `/api/admin/applications/${encodeURIComponent(record.id)}/qualify`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        ...(cleanNote ? { note: cleanNote } : {}),
        ...(options?.retryCapiOnly ? { retryCapiOnly: true } : {}),
      }),
    }
  );

  const body = (await response.json()) as {
    ok?: boolean;
    alreadyQualified?: boolean;
    qualification?: ApplicationQualificationInfo;
    application?: AdminApplicationRecord;
    error?: string;
  };

  if (!response.ok || !body.ok || !body.qualification) {
    throw new Error(body.error || 'تعذر تنفيذ تأهيل العميل مبيعياً على الخادم');
  }

  const nextHistory = sanitizeHistoryEntries(
    Array.isArray(body.application?.statusHistory)
      ? body.application!.statusHistory!
      : record.statusHistory || []
  );

  if (!body.alreadyQualified && record.source === 'cloud_firestore') {
    const appPath = `applications/${record.id}`;
    try {
      await updateDoc(doc(db, 'applications', record.id), {
        qualification: stripUndefinedFields({ ...body.qualification }),
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  return {
    qualification: body.qualification,
    statusHistory: nextHistory,
    alreadyQualified: Boolean(body.alreadyQualified),
  };
}

export async function confirmAdminApplicationPayment(
  record: AdminApplicationRecord,
  idToken: string | null,
  payload: {
    paidAmountEgp: number;
    paymentSource: PaymentConfirmationSource;
    paymentReference: string;
    retryCapiOnly?: boolean;
  }
): Promise<{
  payment: ApplicationPaymentInfo;
  statusHistory: ApplicationHistoryEntry[];
  alreadyConfirmed: boolean;
}> {
  if (!idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لتأكيد السداد');
  }

  const response = await fetch(
    `/api/admin/applications/${encodeURIComponent(record.id)}/confirm-payment`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        paidAmountEgp: payload.paidAmountEgp,
        currency: 'EGP',
        paymentSource: payload.paymentSource,
        paymentReference: payload.paymentReference.trim(),
        ...(payload.retryCapiOnly ? { retryCapiOnly: true } : {}),
      }),
    }
  );

  const body = (await response.json()) as {
    ok?: boolean;
    alreadyConfirmed?: boolean;
    payment?: ApplicationPaymentInfo;
    application?: AdminApplicationRecord;
    error?: string;
  };

  if (!response.ok || !body.ok || !body.payment) {
    throw new Error(body.error || 'تعذر تأكيد السداد على الخادم');
  }

  const nextHistory = sanitizeHistoryEntries(
    Array.isArray(body.application?.statusHistory)
      ? body.application!.statusHistory!
      : record.statusHistory || []
  );

  if (!body.alreadyConfirmed && record.source === 'cloud_firestore') {
    const appPath = `applications/${record.id}`;
    try {
      await updateDoc(doc(db, 'applications', record.id), {
        payment: stripUndefinedFields({ ...body.payment }),
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, appPath);
    }
  }

  return {
    payment: body.payment,
    statusHistory: nextHistory,
    alreadyConfirmed: Boolean(body.alreadyConfirmed),
  };
}

export async function fetchProtectedAdminDocumentBlob(
  appId: string,
  docType: 'passport' | 'personal_photo',
  storedFileName: string | undefined,
  idToken: string | null
): Promise<{ blobUrl: string; mimeType: string }> {
  if (!idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد لعرض المستند');
  }

  if (storedFileName) {
    try {
      const response = await fetch(`/api/admin/documents/${encodeURIComponent(storedFileName)}`, {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      if (response.ok) {
        const blob = await response.blob();
        return {
          blobUrl: URL.createObjectURL(blob),
          mimeType: blob.type || 'application/octet-stream',
        };
      }
    } catch {
      // Fall back to persisted cloud attachment copy in Firestore
    }
  }

  const attachmentPath = `applications/${appId}/attachments/${docType}`;
  try {
    const snap = await getDoc(doc(db, 'applications', appId, 'attachments', docType));
    if (snap.exists()) {
      const data = snap.data() as { dataUrl?: string; mimeType?: string };
      if (data.dataUrl) {
        return dataUrlToBlobUrl(data.dataUrl, data.mimeType || 'image/jpeg');
      }
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, attachmentPath);
    } catch {
      // Error logged cleanly in structured FirestoreErrorInfo format
    }
  }

  throw new Error(
    'تعذر العثور على نسخة المستند على الخادم أو في النسخة السحابية (الملفات PDF الكبيرة تتوفر عبر الجلسة النشطة للخادم فقط)'
  );
}

export function subscribeToStaffDirectory(
  onStaff: (entries: StaffDirectoryEntry[]) => void,
  onError: (messageAr: string) => void
): Unsubscribe {
  const staffQuery = query(
    collection(db, 'staffDirectory'),
    where('ownerAdminEmail', '==', BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
    limit(100)
  );

  return onSnapshot(
    staffQuery,
    (snapshot) => {
      const mapped: StaffDirectoryEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as {
          staffKey: string;
          email: string;
          displayName: string;
          role: AssignableStaffRole;
          ownerAdminEmail: string;
          addedByUid: string;
          createdAt?: { toDate?: () => Date };
        };
        return {
          staffKey: data.staffKey,
          email: data.email,
          displayName: data.displayName,
          role: data.role,
          ownerAdminEmail: data.ownerAdminEmail,
          addedByUid: data.addedByUid,
          createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : undefined,
        };
      });
      onStaff(mapped);
    },
    (error) => {
      onError('تعذر مزامنة قائمة فريق العمل من قاعدة البيانات السحابية');
      handleFirestoreError(error, OperationType.LIST, 'staffDirectory');
    }
  );
}

export async function saveStaffDirectoryEntry(params: {
  email: string;
  displayName: string;
  role: AssignableStaffRole;
  addedByUid: string;
}): Promise<void> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const safeDisplayName = params.displayName.trim().slice(0, 120);
  const staffKey = computeStaffKey(normalizedEmail);
  const staffRef = doc(db, 'staffDirectory', staffKey);
  const path = `staffDirectory/${staffKey}`;

  try {
    const existingSnap = await getDoc(staffRef);
    if (existingSnap.exists()) {
      await updateDoc(staffRef, {
        displayName: safeDisplayName,
        role: params.role,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(staffRef, {
      staffKey,
      email: normalizedEmail,
      displayName: safeDisplayName,
      role: params.role,
      ownerAdminEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
      addedByUid: params.addedByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStaffDirectoryEntry(staffKey: string): Promise<void> {
  const path = `staffDirectory/${staffKey}`;
  try {
    await deleteDoc(doc(db, 'staffDirectory', staffKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchAdminProgressiveLeads(
  idToken: string | null
): Promise<ProgressiveLeadRecord[]> {
  if (!idToken) return [];
  try {
    const response = await fetch('/api/admin/leads', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!response.ok) return [];
    const body = (await response.json()) as { ok?: boolean; leads?: ProgressiveLeadRecord[] };
    return body.ok && Array.isArray(body.leads) ? body.leads : [];
  } catch {
    return [];
  }
}

export async function fetchAdminApplicationsFromApi(
  idToken: string | null
): Promise<AdminApplicationRecord[]> {
  if (!idToken) return [];
  const response = await fetch('/api/admin/applications', {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!response.ok) {
    throw new Error('تعذر تحميل سجل الطلبات من الخادم');
  }
  const body = (await response.json()) as {
    ok?: boolean;
    applications?: AdminApplicationRecord[];
  };
  return body.ok && Array.isArray(body.applications) ? body.applications : [];
}

export interface BackendHealthDiagnosticResponse {
  ok: boolean;
  checkedAtIso: string;
  services: {
    database: { status: IntegrationServiceStatus; detail: string };
    auth: { status: IntegrationServiceStatus; detail: string };
    uploads: { status: IntegrationServiceStatus; detail: string };
    notifications: {
      email: IntegrationServiceStatus;
      whatsapp: IntegrationServiceStatus;
    };
  };
}

export async function fetchBackendIntegrationHealth(
  deep = true,
  idToken?: string | null
): Promise<BackendHealthDiagnosticResponse> {
  const response = await fetch(`/api/health${deep ? '?deep=1' : ''}`, {
    headers: idToken
      ? {
          Authorization: `Bearer ${idToken}`,
        }
      : undefined,
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('تعذر الاتصال بنقطة فحص الخادم');
  }
  return (await response.json()) as BackendHealthDiagnosticResponse;
}

export async function fetchAdminAuditLogs(
  idToken: string | null,
  params?: { actionType?: string; search?: string; limit?: number }
): Promise<AuditLogEntry[]> {
  if (!idToken) return [];
  const queryParams = new URLSearchParams();
  if (params?.actionType) queryParams.set('actionType', params.actionType);
  if (params?.search) queryParams.set('q', params.search);
  if (params?.limit) queryParams.set('limit', String(params.limit));

  const response = await fetch(`/api/admin/audit-logs?${queryParams.toString()}`, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('تعذر تحميل سجل النشاط التشغيلي');
  }
  const body = (await response.json()) as { ok?: boolean; logs?: AuditLogEntry[] };
  return body.ok && Array.isArray(body.logs) ? body.logs : [];
}

export async function recordAdminAuditEvent(
  idToken: string | null,
  event: {
    actionType: AuditActionType;
    targetType: AuditLogEntry['targetType'];
    targetId: string;
    referenceId?: string;
    summaryAr: string;
    note?: string;
    actorEmail?: string;
    actorRole?: string;
    actorRoleAr?: string;
  }
): Promise<void> {
  if (idToken) {
    try {
      await fetch('/api/admin/audit-logs/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(event),
      });
    } catch {
      // Non-blocking audit event recording
    }
  }

  if (event.actorEmail) {
    try {
      const logId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await setDoc(doc(db, 'auditLogs', logId), {
        id: logId,
        timestampIso: new Date().toISOString().slice(0, 35),
        actorEmail: event.actorEmail.slice(0, 160),
        actorRole: (event.actorRole || 'staff').slice(0, 40),
        actorRoleAr: (event.actorRoleAr || 'فريق الإدارة').slice(0, 60),
        actionType: event.actionType,
        targetType: event.targetType,
        targetId: event.targetId.slice(0, 128),
        ...(event.referenceId ? { referenceId: event.referenceId.slice(0, 20) } : {}),
        summaryAr: event.summaryAr.slice(0, 200),
        ...(event.note ? { note: event.note.slice(0, 300) } : {}),
        ownerAdminEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking mirror to Firestore auditLogs
    }
  }
}

export async function fetchAdminDataDiagnostics(
  idToken: string | null
): Promise<DataQualityReport> {
  if (!idToken) {
    throw new Error('يرجى تسجيل الدخول لإجراء فحص جودة البيانات');
  }
  const response = await fetch('/api/admin/diagnostics', {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('تعذر تشغيل فحص جودة البيانات من الخادم');
  }
  const body = (await response.json()) as { ok?: boolean; report?: DataQualityReport };
  if (!body.ok || !body.report) {
    throw new Error('تقرير فحص جودة البيانات غير مكتمل');
  }
  return body.report;
}

export interface AdminTrackingDiagnosticsReport {
  tracking: {
    capiEnabled: boolean;
    pixelConfigured: boolean;
    pixelId: string;
    tokenConfigured: boolean;
    testModeActive: boolean;
    environmentMode: 'production' | 'sandbox_test' | 'blocked';
    graphApiVersion: string;
  };
  diagnostics: {
    checkedAtIso: string;
    graphApiVersion: string;
    pixelId: string;
    capiEnabled: boolean;
    tokenConfigured: boolean;
    testModeActive: boolean;
    pixelVerified: boolean;
    pixelName?: string;
    pixelUnavailable?: boolean;
    pixelLastFiredTime?: string;
    tokenValid?: boolean;
    tokenType?: string;
    tokenAppId?: string;
    tokenExpiresAtIso?: string;
    scopes?: string[];
    permissions?: Array<{ permission: string; status: string }>;
    errorHttpStatus?: number;
    errorCode?: number;
    errorSubcode?: number;
    errorType?: string;
    errorMessage?: string;
    fbtraceId?: string;
    storeSummary: {
      dbEngine: 'sqlite';
      dbPathName: string;
      total: number;
      sent: number;
      retryScheduled: number;
      failed: number;
      processing: number;
      recent: Array<{
        dedupeKey: string;
        eventName: string;
        eventId: string;
        orderReferenceId: string | null;
        mode: string;
        status: string;
        attempts: number;
        httpStatus: number | null;
        metaErrorCode: number | null;
        metaErrorSubcode: number | null;
        metaErrorMessage: string | null;
        fbtraceId: string | null;
        skippedReason: string | null;
        updatedAtIso: string;
      }>;
    };
  };
}

export async function fetchAdminTrackingDiagnostics(
  idToken: string | null
): Promise<AdminTrackingDiagnosticsReport | null> {
  if (!idToken) return null;
  try {
    const response = await fetch('/api/admin/tracking/diagnostics', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { ok?: boolean } & Partial<AdminTrackingDiagnosticsReport>;
    if (!body.ok || !body.tracking || !body.diagnostics) return null;
    return {
      tracking: body.tracking,
      diagnostics: body.diagnostics,
    };
  } catch {
    return null;
  }
}

export async function fetchAdminTrashItems(idToken: string | null): Promise<AdminTrashItem[]> {
  if (!idToken) return [];
  const response = await fetch('/api/admin/trash', {
    headers: { Authorization: `Bearer ${idToken}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('تعذر تحميل سلة المحذوفات من الخادم');
  }
  const body = (await response.json()) as { ok?: boolean; items?: AdminTrashItem[] };
  return body.ok && Array.isArray(body.items) ? body.items : [];
}

export function subscribeToTrashedCloudApplications(
  onItems: (items: AdminTrashItem[]) => void
): Unsubscribe {
  const appsQuery = query(
    collection(db, 'applications'),
    where('adminOwnerEmail', '==', BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
    limit(250)
  );

  return onSnapshot(
    appsQuery,
    (snapshot) => {
      const items: AdminTrashItem[] = [];
      for (const docSnap of snapshot.docs) {
        const raw = docSnap.data() as FirestoreApplicationDoc;
        if (raw.softDelete) {
          const isPaid = raw.payment?.status === 'confirmed';
          const isIssued = raw.status === ApplicationRecordStatus.VISA_ISSUED;
          items.push({
            id: `cloud_app:${raw.id}`,
            recordType: 'application',
            recordId: raw.id,
            referenceId: raw.referenceId,
            displayName: raw.fullName,
            subtitleAr: `طلب تأشيرة · ${raw.applicantsCount} فرد · ${getApplicationStatusLabel(raw.status)}`,
            amountEgp: raw.totalAmountEgp,
            deletedAtIso: raw.softDelete.deletedAtIso,
            deletedByEmail: raw.softDelete.deletedByEmail,
            deletedByRole: raw.softDelete.deletedByRole,
            deletedByRoleAr: raw.softDelete.deletedByRole,
            deleteReason: raw.softDelete.deleteReason,
            canPurge: !isPaid && !isIssued,
            ...(isPaid
              ? { purgeBlockedReasonAr: 'لا يُسمح بالحذف النهائي لطلب يحمل سداداً مؤكداً.' }
              : isIssued
              ? { purgeBlockedReasonAr: 'لا يُسمح بالحذف النهائي لطلب صدرت تأشيرته.' }
              : {}),
            source: 'cloud_firestore',
          });
        } else {
          const rawDocs = [raw.passportDoc, raw.photoDoc] as Array<
            (FirestoreDocumentMap & { softDelete?: SoftDeleteMetadata }) | undefined
          >;
          for (const d of rawDocs) {
            if (d?.softDelete) {
              items.push({
                id: `cloud_doc:${d.id}`,
                recordType: 'document',
                recordId: d.id,
                parentApplicationId: raw.id,
                referenceId: raw.referenceId,
                displayName: `${d.labelAr} — ${raw.fullName}`,
                subtitleAr: `مستند مرفق (${d.fileName}) · طلب ${raw.referenceId}`,
                deletedAtIso: d.softDelete.deletedAtIso,
                deletedByEmail: d.softDelete.deletedByEmail,
                deletedByRole: d.softDelete.deletedByRole,
                deletedByRoleAr: d.softDelete.deletedByRole,
                deleteReason: d.softDelete.deleteReason,
                canPurge: false,
                purgeBlockedReasonAr:
                  'مستند مرتبط بطلب قائم؛ يمكن استعادته أو نقل الطلب بالكامل للمحذوفات.',
                source: 'cloud_firestore',
              });
            }
          }
        }
      }
      onItems(items);
    },
    () => {
      // Non-fatal fallback; trash page merges available sources
    }
  );
}

export async function softDeleteAdminRecord(params: {
  recordType: TrashRecordType;
  recordId: string;
  parentApplicationId?: string;
  reason: string;
  applicationRecord?: AdminApplicationRecord;
  customerSnapshot?: AdminCustomerSummary;
  forceSuperAdminCascade?: boolean;
  actorEmail: string;
  actorRole: string;
  actorRoleAr: string;
  idToken: string | null;
}): Promise<void> {
  if (!params.idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد.');
  }
  const cleanReason = params.reason.trim().slice(0, 300);
  if (cleanReason.length < 4) {
    throw new Error('يرجى كتابة سبب واضح لا يقل عن 4 أحرف قبل النقل لسلة المحذوفات.');
  }

  const sdMeta: SoftDeleteMetadata = {
    deletedAtIso: new Date().toISOString().slice(0, 35),
    deletedByEmail: params.actorEmail.slice(0, 160),
    deletedByRole: params.actorRole.slice(0, 40),
    deleteReason: cleanReason,
    ...(params.applicationRecord?.status
      ? { originalStatus: params.applicationRecord.status }
      : {}),
  };

  if (params.recordType === 'application' && params.applicationRecord?.source === 'cloud_firestore') {
    const rec = params.applicationRecord;
    const trackingKey = rec.trackingKey || computeTrackingKey(rec.referenceId, rec.phoneNumber);
    const historyEntry: ApplicationHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestampIso: sdMeta.deletedAtIso,
      actorEmail: params.actorEmail.slice(0, 120),
      actorRoleAr: params.actorRoleAr.slice(0, 60),
      actionType: 'soft_delete',
      summaryAr: 'نقل الطلب إلى سلة المحذوفات',
      note: cleanReason,
    };
    const nextHistory = sanitizeHistoryEntries([historyEntry, ...(rec.statusHistory || [])]);
    try {
      const hasTrackingDoc = await trackingDocExists(trackingKey);
      const appPayload = {
        softDelete: sdMeta,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      };
      if (hasTrackingDoc) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'applications', rec.id), appPayload);
        batch.update(doc(db, 'applicationTracking', trackingKey), {
          isTrashed: true,
          updatedAt: serverTimestamp(),
        });
        try {
          await batch.commit();
        } catch (batchErr) {
          if (isFirestoreNotFoundError(batchErr)) {
            await updateDoc(doc(db, 'applications', rec.id), appPayload);
          } else {
            throw batchErr;
          }
        }
      } else {
        await updateDoc(doc(db, 'applications', rec.id), appPayload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${rec.id}`);
    }
  } else if (
    params.recordType === 'document' &&
    params.applicationRecord?.source === 'cloud_firestore'
  ) {
    const rec = params.applicationRecord;
    const targetDoc = rec.documents.find((d) => d.id === params.recordId);
    if (targetDoc) {
      const fieldName = targetDoc.type === 'passport' ? 'passportDoc' : 'photoDoc';
      const historyEntry: ApplicationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestampIso: sdMeta.deletedAtIso,
        actorEmail: params.actorEmail.slice(0, 120),
        actorRoleAr: params.actorRoleAr.slice(0, 60),
        actionType: 'soft_delete',
        summaryAr: `نقل ${targetDoc.labelAr} إلى سلة المحذوفات`,
        note: cleanReason,
      };
      const nextHistory = sanitizeHistoryEntries([historyEntry, ...(rec.statusHistory || [])]);
      try {
        await updateDoc(doc(db, 'applications', rec.id), {
          [fieldName]: {
            ...sanitizeDocumentMap(targetDoc, targetDoc.type),
            softDelete: { ...sdMeta, originalStatus: targetDoc.verificationStatus },
          },
          statusHistory: nextHistory,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `applications/${rec.id}`);
      }
    }
  }

  const response = await fetch('/api/admin/trash/soft-delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      recordType: params.recordType,
      recordId: params.recordId,
      ...(params.parentApplicationId ? { parentApplicationId: params.parentApplicationId } : {}),
      reason: cleanReason,
      ...(params.forceSuperAdminCascade ? { forceSuperAdminCascade: true } : {}),
      ...(params.customerSnapshot
        ? {
            customerSnapshot: {
              fullName: params.customerSnapshot.fullName,
              phoneNumber: params.customerSnapshot.phoneNumber,
              nationality: params.customerSnapshot.nationality,
              currentProfession: params.customerSnapshot.currentProfession,
              applicationsCount: params.customerSnapshot.applicationsCount,
              totalSpentEgp: params.customerSnapshot.totalSpentEgp,
              latestReferenceId: params.customerSnapshot.latestReferenceId,
            },
          }
        : {}),
    }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    // Ignore 404 only when cloud_firestore record did not mirror locally
    if (
      !(
        response.status === 404 &&
        (params.recordType === 'application' || params.recordType === 'document') &&
        params.applicationRecord?.source === 'cloud_firestore'
      )
    ) {
      throw new Error(body.error || 'تعذر نقل السجل إلى سلة المحذوفات');
    }
  }
}

export async function restoreAdminTrashItem(params: {
  item: AdminTrashItem;
  idToken: string | null;
  actorEmail: string;
  actorRoleAr: string;
}): Promise<void> {
  if (!params.idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد.');
  }

  if (params.item.recordType === 'application' && params.item.source === 'cloud_firestore') {
    try {
      const appSnap = await getDoc(doc(db, 'applications', params.item.recordId));
      if (appSnap.exists()) {
        const raw = appSnap.data() as FirestoreApplicationDoc;
        const trackingKey = raw.trackingKey || computeTrackingKey(raw.referenceId, raw.phoneNumber);
        const appRestorePayload = {
          softDelete: deleteField(),
          updatedAt: serverTimestamp(),
        };
        const hasTrackingDoc = await trackingDocExists(trackingKey);
        if (hasTrackingDoc) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'applications', params.item.recordId), appRestorePayload);
          batch.update(doc(db, 'applicationTracking', trackingKey), {
            isTrashed: false,
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
          } catch (batchErr) {
            if (isFirestoreNotFoundError(batchErr)) {
              await updateDoc(doc(db, 'applications', params.item.recordId), appRestorePayload);
            } else {
              throw batchErr;
            }
          }
        } else {
          await updateDoc(doc(db, 'applications', params.item.recordId), appRestorePayload);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${params.item.recordId}`);
    }
  } else if (
    params.item.recordType === 'document' &&
    params.item.source === 'cloud_firestore' &&
    params.item.parentApplicationId
  ) {
    try {
      const appSnap = await getDoc(doc(db, 'applications', params.item.parentApplicationId));
      if (appSnap.exists()) {
        const raw = appSnap.data() as FirestoreApplicationDoc & {
          passportDoc?: FirestoreDocumentMap & { softDelete?: SoftDeleteMetadata };
          photoDoc?: FirestoreDocumentMap & { softDelete?: SoftDeleteMetadata };
        };
        if (raw.passportDoc?.id === params.item.recordId) {
          const { softDelete: _ignored, ...restPassport } = raw.passportDoc;
          await updateDoc(doc(db, 'applications', params.item.parentApplicationId), {
            passportDoc: restPassport,
            updatedAt: serverTimestamp(),
          });
        } else if (raw.photoDoc?.id === params.item.recordId) {
          const { softDelete: _ignored, ...restPhoto } = raw.photoDoc;
          await updateDoc(doc(db, 'applications', params.item.parentApplicationId), {
            photoDoc: restPhoto,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `applications/${params.item.parentApplicationId}`
      );
    }
  }

  const response = await fetch(
    `/api/admin/trash/${encodeURIComponent(params.item.recordType)}/${encodeURIComponent(
      params.item.recordId
    )}/restore`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        ...(params.item.parentApplicationId
          ? { parentApplicationId: params.item.parentApplicationId }
          : {}),
      }),
    }
  );

  if (!response.ok && !(response.status === 404 && params.item.source === 'cloud_firestore')) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'تعذر استعادة السجل من سلة المحذوفات');
  }

  if (params.item.source === 'cloud_firestore') {
    await recordAdminAuditEvent(params.idToken, {
      actionType: 'restore_record',
      targetType: params.item.recordType === 'application' ? 'application' : 'document',
      targetId: params.item.recordId,
      referenceId: params.item.referenceId,
      summaryAr: `استعادة ${params.item.displayName} من سلة المحذوفات`,
      actorEmail: params.actorEmail,
      actorRoleAr: params.actorRoleAr,
    });
  }
}

export async function purgeAdminTrashItem(params: {
  item: AdminTrashItem;
  idToken: string | null;
  actorEmail: string;
  actorRoleAr: string;
}): Promise<void> {
  if (!params.idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب المدير العام.');
  }

  if (params.item.recordType === 'application' && params.item.source === 'cloud_firestore') {
    try {
      const appSnap = await getDoc(doc(db, 'applications', params.item.recordId));
      if (appSnap.exists()) {
        const raw = appSnap.data() as FirestoreApplicationDoc;
        const trackingKey = raw.trackingKey || computeTrackingKey(raw.referenceId, raw.phoneNumber);
        const hasTrackingDoc = await trackingDocExists(trackingKey);
        const batch = writeBatch(db);
        batch.delete(doc(db, 'applications', params.item.recordId, 'attachments', 'passport'));
        batch.delete(doc(db, 'applications', params.item.recordId, 'attachments', 'personal_photo'));
        if (hasTrackingDoc) {
          batch.delete(doc(db, 'applicationTracking', trackingKey));
        }
        batch.delete(doc(db, 'applications', params.item.recordId));
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${params.item.recordId}`);
    }
  }

  const response = await fetch(
    `/api/admin/trash/${encodeURIComponent(params.item.recordType)}/${encodeURIComponent(
      params.item.recordId
    )}/purge`,
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        confirmPermanent: true,
        ...(params.item.parentApplicationId
          ? { parentApplicationId: params.item.parentApplicationId }
          : {}),
      }),
    }
  );

  if (!response.ok && !(response.status === 404 && params.item.source === 'cloud_firestore')) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'تعذر تنفيذ الحذف النهائي للسجل');
  }

  if (params.item.source === 'cloud_firestore') {
    await recordAdminAuditEvent(params.idToken, {
      actionType: 'permanent_purge',
      targetType: 'application',
      targetId: params.item.recordId,
      referenceId: params.item.referenceId,
      summaryAr: `حذف نهائي دائم للسجل ${params.item.referenceId || params.item.displayName}`,
      actorEmail: params.actorEmail,
      actorRoleAr: params.actorRoleAr,
    });
  }
}

export async function deleteApplicationPermanently(params: {
  record: AdminApplicationRecord;
  idToken: string | null;
  actorEmail: string;
  actorRoleAr: string;
}): Promise<void> {
  if (!params.idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب المدير العام.');
  }
  const { record } = params;
  if (record.payment?.status === 'confirmed') {
    throw new Error('لا يُسمح بالحذف النهائي لطلب يحمل سداداً مؤكداً حفاظاً على سلامة السجلات المالية.');
  }
  if (record.status === ApplicationRecordStatus.VISA_ISSUED) {
    throw new Error('لا يُسمح بالحذف النهائي لطلب صدرت تأشيرته حفاظاً على الأرشيف التشغيلي.');
  }

  if (record.source === 'cloud_firestore') {
    try {
      const appSnap = await getDoc(doc(db, 'applications', record.id));
      if (appSnap.exists()) {
        const raw = appSnap.data() as FirestoreApplicationDoc;
        const trackingKey = raw.trackingKey || computeTrackingKey(raw.referenceId, raw.phoneNumber);
        const hasTrackingDoc = await trackingDocExists(trackingKey);
        const batch = writeBatch(db);
        batch.delete(doc(db, 'applications', record.id, 'attachments', 'passport'));
        batch.delete(doc(db, 'applications', record.id, 'attachments', 'personal_photo'));
        if (hasTrackingDoc) {
          batch.delete(doc(db, 'applicationTracking', trackingKey));
        }
        batch.delete(doc(db, 'applications', record.id));
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${record.id}`);
    }
  }

  // Attempt mirror cleanup on local server (if the record also exists there)
  if (record.source !== 'cloud_firestore') {
    await fetch('/api/admin/trash/soft-delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        recordType: 'application',
        recordId: record.id,
        reason: 'حذف نهائي مباشر من المدير العام',
      }),
    }).catch(() => undefined);
  }

  const purgeResponse = await fetch(
    `/api/admin/trash/application/${encodeURIComponent(record.id)}/purge`,
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({ confirmPermanent: true }),
    }
  );

  if (!purgeResponse.ok && !(purgeResponse.status === 404 && record.source === 'cloud_firestore')) {
    const body = (await purgeResponse.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'تعذر تنفيذ الحذف النهائي للطلب');
  }

  await recordAdminAuditEvent(params.idToken, {
    actionType: 'permanent_purge',
    targetType: 'application',
    targetId: record.id,
    referenceId: record.referenceId,
    summaryAr: `حذف نهائي مباشر للطلب ${record.referenceId}`,
    actorEmail: params.actorEmail,
    actorRoleAr: params.actorRoleAr,
  });
}

async function trackingDocExists(trackingKey: string): Promise<boolean> {
  if (!trackingKey || !/^trk_[a-f0-9]{64}$/.test(trackingKey)) {
    return false;
  }
  try {
    const snap = await getDoc(doc(db, 'applicationTracking', trackingKey));
    return snap.exists();
  } catch {
    return false;
  }
}

function isFirestoreNotFoundError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  const message = err instanceof Error ? err.message : String(err || '');
  return (
    code === 'not-found' ||
    code === 'firestore/not-found' ||
    /no document to update/i.test(message)
  );
}

export interface BulkApplicationsResult {
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  updatedIds: string[];
  firstErrorMessage?: string;
}

export async function bulkUpdateAdminApplications(params: {
  records: AdminApplicationRecord[];
  action: 'status_update' | 'soft_delete';
  status?: ApplicationRecordStatus;
  reason?: string;
  actorEmail?: string;
  actorRole?: string;
  actorRoleAr?: string;
  isSuperAdmin?: boolean;
  idToken: string | null;
}): Promise<BulkApplicationsResult> {
  if (!params.idToken) {
    throw new Error('يرجى تسجيل الدخول بحساب الإدارة المعتمد.');
  }

  const cleanReason = (params.reason || '').trim().slice(0, 300);
  if (params.action === 'soft_delete' && cleanReason.length < 4) {
    throw new Error('يرجى كتابة سبب واضح لا يقل عن 4 أحرف قبل النقل لسلة المحذوفات.');
  }

  const nowIso = new Date().toISOString();
  const cloudRecords = params.records.filter((r) => r.source === 'cloud_firestore');
  const localRecords = params.records.filter((r) => r.source !== 'cloud_firestore');
  const updatedIds: string[] = [];
  let cloudSkipped = 0;
  let cloudFailed = 0;
  let firstErrorMessage: string | undefined;

  for (const rec of cloudRecords) {
    if (params.action === 'status_update' && params.status) {
      if (
        (rec.status === ApplicationRecordStatus.VISA_ISSUED ||
          rec.status === ApplicationRecordStatus.REJECTED) &&
        !params.isSuperAdmin
      ) {
        cloudSkipped += 1;
        continue;
      }
      const trackingKey =
        rec.trackingKey || computeTrackingKey(rec.referenceId, rec.phoneNumber);
      const entry: ApplicationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestampIso: nowIso,
        actorEmail: (params.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 120),
        actorRoleAr: (params.actorRoleAr || 'فريق الإدارة').slice(0, 60),
        actionType: 'status_change',
        summaryAr: `تحديث جماعي للحالة إلى «${getApplicationStatusLabel(params.status)}»`,
        ...(cleanReason ? { note: cleanReason } : {}),
      };
      const nextHistory = sanitizeHistoryEntries([entry, ...(rec.statusHistory || [])]);
      const appPayload = {
        status: params.status,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      };
      try {
        const hasTrackingDoc = await trackingDocExists(trackingKey);
        if (hasTrackingDoc) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'applications', rec.id), appPayload);
          batch.update(doc(db, 'applicationTracking', trackingKey), {
            status: params.status,
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
          } catch (batchErr) {
            if (isFirestoreNotFoundError(batchErr)) {
              await updateDoc(doc(db, 'applications', rec.id), appPayload);
            } else {
              throw batchErr;
            }
          }
        } else {
          await updateDoc(doc(db, 'applications', rec.id), appPayload);
        }
        updatedIds.push(rec.id);
      } catch (err) {
        cloudFailed += 1;
        if (!firstErrorMessage) {
          firstErrorMessage = formatUserFacingErrorAr(
            err,
            'تعذر تحديث حالة أحد الطلبات في قاعدة البيانات السحابية.'
          );
        }
        console.error(`Bulk status update failed for ${rec.id}:`, err);
      }
    } else if (params.action === 'soft_delete') {
      if (
        (rec.status === ApplicationRecordStatus.VISA_ISSUED ||
          rec.payment?.status === 'confirmed') &&
        !params.isSuperAdmin
      ) {
        cloudSkipped += 1;
        continue;
      }
      const trackingKey =
        rec.trackingKey || computeTrackingKey(rec.referenceId, rec.phoneNumber);
      const sdMeta: SoftDeleteMetadata = {
        deletedAtIso: nowIso.slice(0, 35),
        deletedByEmail: (params.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 160),
        deletedByRole: (params.actorRole || AdminRole.SUPER_ADMIN).slice(0, 40),
        deleteReason: cleanReason,
        originalStatus: rec.status,
      };
      const entry: ApplicationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestampIso: nowIso,
        actorEmail: (params.actorEmail || BOOTSTRAPPED_SUPER_ADMIN_EMAIL).slice(0, 120),
        actorRoleAr: (params.actorRoleAr || 'فريق الإدارة').slice(0, 60),
        actionType: 'soft_delete',
        summaryAr: 'نقل جماعي إلى سلة المحذوفات',
        note: cleanReason,
      };
      const nextHistory = sanitizeHistoryEntries([entry, ...(rec.statusHistory || [])]);
      const appPayload = {
        softDelete: sdMeta,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      };
      try {
        const hasTrackingDoc = await trackingDocExists(trackingKey);
        if (hasTrackingDoc) {
          const batch = writeBatch(db);
          batch.update(doc(db, 'applications', rec.id), appPayload);
          batch.update(doc(db, 'applicationTracking', trackingKey), {
            isTrashed: true,
            updatedAt: serverTimestamp(),
          });
          try {
            await batch.commit();
          } catch (batchErr) {
            if (isFirestoreNotFoundError(batchErr)) {
              await updateDoc(doc(db, 'applications', rec.id), appPayload);
            } else {
              throw batchErr;
            }
          }
        } else {
          await updateDoc(doc(db, 'applications', rec.id), appPayload);
        }
        updatedIds.push(rec.id);
      } catch (err) {
        cloudFailed += 1;
        const errCode = (err as { code?: unknown } | null)?.code;
        if (!firstErrorMessage) {
          firstErrorMessage = formatUserFacingErrorAr(
            err,
            'تعذر نقل أحد الطلبات إلى سلة المحذوفات في قاعدة البيانات السحابية.'
          );
        }
        console.error(
          `Bulk soft delete failed for ${rec.id} (code=${String(errCode || 'unknown')}):`,
          err
        );
      }
    }
  }

  let serverUpdated = 0;
  let serverSkipped = 0;
  const localIds = localRecords.map((r) => r.id);
  if (localIds.length > 0) {
    try {
      const response = await fetch('/api/admin/applications/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.idToken}`,
        },
        body: JSON.stringify({
          ids: localIds,
          action: params.action,
          ...(params.status ? { status: params.status } : {}),
          ...(cleanReason ? { reason: cleanReason } : {}),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        updatedCount?: number;
        skippedCount?: number;
        error?: string;
      };
      if (response.ok && body.ok) {
        serverUpdated = body.updatedCount ?? 0;
        serverSkipped = body.skippedCount ?? 0;
        if (serverUpdated > 0) {
          for (const rec of localRecords) {
            if (!updatedIds.includes(rec.id)) {
              updatedIds.push(rec.id);
            }
          }
        }
      } else if (updatedIds.length === 0) {
        firstErrorMessage =
          firstErrorMessage || body.error || 'تعذر تنفيذ الإجراء الجماعي على الخادم';
      }
    } catch (syncErr) {
      if (updatedIds.length === 0) {
        firstErrorMessage =
          firstErrorMessage ||
          formatUserFacingErrorAr(syncErr, 'تعذر تنفيذ الإجراء الجماعي على الخادم');
      }
    }
  }

  const cloudUpdatedCount = updatedIds.filter((id) =>
    cloudRecords.some((rec) => rec.id === id)
  ).length;
  if (cloudUpdatedCount > 0) {
    await recordAdminAuditEvent(params.idToken, {
      actionType: 'bulk_action',
      targetType: 'application',
      targetId: `bulk_${params.records.length}`,
      summaryAr:
        params.action === 'status_update' && params.status
          ? `تحديث جماعي لحالة ${cloudUpdatedCount} طلب إلى «${getApplicationStatusLabel(params.status)}»`
          : `نقل جماعي لعدد ${cloudUpdatedCount} طلب إلى سلة المحذوفات`,
      ...(cleanReason ? { note: cleanReason } : {}),
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      actorRoleAr: params.actorRoleAr,
    });
  }

  return {
    updatedCount: Math.max(updatedIds.length, cloudUpdatedCount + serverUpdated),
    skippedCount: cloudSkipped + serverSkipped,
    failedCount: cloudFailed,
    updatedIds,
    ...(firstErrorMessage ? { firstErrorMessage } : {}),
  };
}

export async function recordStaffRevocationAudit(
  idToken: string | null,
  email: string,
  role: string
): Promise<void> {
  if (!idToken) return;
  try {
    await fetch('/api/admin/staff/revoke-audit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ email, role }),
    });
  } catch {
    // Non-blocking audit call
  }
}
