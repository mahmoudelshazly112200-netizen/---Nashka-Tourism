import {
  CrmCustomer,
  CrmDocumentCategory,
  CrmDocumentVerification,
  CrmOrderStatus,
  CrmPaymentMethod,
  CrmPaymentStatus,
  CrmTimelineCategory,
  CrmTimelineChannel,
  CrmVisaType,
  CrmWhatsappTemplate,
  DuplicateCheckResult,
} from '../types/crm';

export const CRM_NAV_ITEMS = [
  { key: 'home', labelAr: 'الرئيسية' },
  { key: 'incoming', labelAr: 'الطلبات الواردة' },
  { key: 'customers', labelAr: 'العملاء' },
  { key: 'orders', labelAr: 'طلبات التأشيرات' },
  { key: 'payments', labelAr: 'المدفوعات' },
  { key: 'settings', labelAr: 'الإعدادات' },
] as const;

export const CRM_VISA_TYPE_LABELS: Record<CrmVisaType, string> = {
  tourist_standard: 'السياحية العادية',
  tourist_evisa: 'السياحية الإلكترونية',
  umrah: 'تأشيرة العمرة',
  visit: 'تأشيرة زيارة',
  other: 'نوع آخر',
};

export const CRM_DEFAULT_VISA_PRICES: Record<CrmVisaType, number> = {
  tourist_standard: 7900,
  tourist_evisa: 7900,
  umrah: 6500,
  visit: 5500,
  other: 7900,
};

export const CRM_ORDER_STATUS_META: Record<
  CrmOrderStatus,
  {
    labelAr: string;
    shortAr: string;
    boardGroup: 'new' | 'in_progress' | 'needs_action' | 'issued' | 'closed';
    toneClass: string;
    stepIndex: number;
  }
> = {
  received: {
    labelAr: 'تم استلام الطلب',
    shortAr: 'مستلم',
    boardGroup: 'new',
    toneClass: 'crm-badge--sky',
    stepIndex: 0,
  },
  under_review: {
    labelAr: 'قيد المراجعة',
    shortAr: 'مراجعة',
    boardGroup: 'in_progress',
    toneClass: 'crm-badge--indigo',
    stepIndex: 1,
  },
  needs_action: {
    labelAr: 'تحتاج إجراء / نواقص',
    shortAr: 'تحتاج إجراء',
    boardGroup: 'needs_action',
    toneClass: 'crm-badge--amber',
    stepIndex: 2,
  },
  biometrics: {
    labelAr: 'موعد البصمة',
    shortAr: 'بصمة',
    boardGroup: 'in_progress',
    toneClass: 'crm-badge--indigo',
    stepIndex: 3,
  },
  ready_submission: {
    labelAr: 'جاهز للتقديم / التنفيذ',
    shortAr: 'جاهز للتنفيذ',
    boardGroup: 'in_progress',
    toneClass: 'crm-badge--royal',
    stepIndex: 4,
  },
  issued: {
    labelAr: 'تم إصدار التأشيرة',
    shortAr: 'صادرة',
    boardGroup: 'issued',
    toneClass: 'crm-badge--green',
    stepIndex: 5,
  },
  postponed: {
    labelAr: 'مؤجل بطلب العميل',
    shortAr: 'مؤجل',
    boardGroup: 'needs_action',
    toneClass: 'crm-badge--slate',
    stepIndex: -1,
  },
  rejected: {
    labelAr: 'مرفوض / مغلق',
    shortAr: 'مرفوض',
    boardGroup: 'closed',
    toneClass: 'crm-badge--red',
    stepIndex: -1,
  },
};

export const CRM_WORKFLOW_STAGES: CrmOrderStatus[] = [
  'received',
  'under_review',
  'needs_action',
  'biometrics',
  'ready_submission',
  'issued',
];

export const CRM_ALL_STATUSES: CrmOrderStatus[] = [
  'received',
  'under_review',
  'needs_action',
  'biometrics',
  'ready_submission',
  'issued',
  'postponed',
  'rejected',
];

export const CRM_PAYMENT_STATUS_LABELS: Record<CrmPaymentStatus, string> = {
  unpaid: 'غير مدفوع',
  partial: 'مدفوع جزئيًا',
  paid: 'مدفوع بالكامل',
};

export const CRM_PAYMENT_METHOD_LABELS: Record<CrmPaymentMethod, string> = {
  bank_transfer: 'تحويل بنكي',
  instapay: 'إنستاباي',
  cash: 'نقدي بالمقر',
  pos_card: 'بطاقة بنكية (POS)',
  online: 'دفع إلكتروني',
  other: 'طريقة أخرى',
};

export const CRM_DOCUMENT_CATEGORY_LABELS: Record<CrmDocumentCategory, string> = {
  passport: 'جواز السفر',
  personal_photo: 'صورة شخصية',
  supporting_visa: 'تأشيرة / إقامة داعمة',
  bank_statement: 'كشف حساب بنكي',
  biometrics_appointment: 'موعد البصمة',
  payment_receipt: 'إيصال سداد',
  issued_visa: 'نسخة التأشيرة الصادرة',
  other: 'مستند إضافي',
};

export const CRM_DOC_VERIFY_LABELS: Record<CrmDocumentVerification, string> = {
  pending: 'قيد المراجعة',
  approved: 'معتمد',
  needs_replacement: 'مطلوب استبدال',
};

export const CRM_TIMELINE_CATEGORY_LABELS: Record<CrmTimelineCategory, string> = {
  conversation: 'محادثة / تواصل',
  status_action: 'تحديث حالة',
  document_action: 'مستند',
  payment_action: 'دفعة مالية',
  biometrics_action: 'موعد بصمة',
  whatsapp_draft: 'مسودة إشعار واتساب',
  system_note: 'ملاحظة نظام',
};

export const CRM_TIMELINE_CHANNEL_LABELS: Record<CrmTimelineChannel, string> = {
  internal: 'ملاحظة داخلية',
  phone_call: 'مكالمة هاتفية',
  whatsapp_manual: 'واتساب يدوي',
  whatsapp_future_hook: 'إشعار واتساب (مستقبلي)',
  in_person: 'مقابلة بالمقر',
  email: 'بريد إلكتروني',
};

export const CRM_RESOOL_WORKSPACE_URL = 'https://app.resool.io/985669/home';
export const CRM_RESOOL_PROVIDER_LABEL = 'Resool — منصة المحادثات الموحدة';

export const CRM_DEFAULT_WHATSAPP_TEMPLATES: CrmWhatsappTemplate[] = [
  {
    key: 'order_received',
    labelAr: 'تأكيد استلام الطلب',
    triggerStatus: 'received',
    bodyAr:
      'مرحبًا {{name}}، تم استلام طلب التأشيرة رقم {{orderCode}} لدى نشكا للسياحة، وسنراجع المستندات ونتواصل معك قريبًا.',
    enabled: true,
  },
  {
    key: 'needs_action',
    labelAr: 'طلب استكمال نواقص',
    triggerStatus: 'needs_action',
    bodyAr:
      'مرحبًا {{name}}، بخصوص طلبك رقم {{orderCode}} نحتاج لاستكمال بعض المستندات أو البيانات لمتابعة الإجراءات.',
    enabled: true,
  },
  {
    key: 'biometrics_scheduled',
    labelAr: 'تذكير موعد البصمة',
    triggerStatus: 'biometrics',
    bodyAr:
      'مرحبًا {{name}}، تم تحديد موعد البصمة لطلبك رقم {{orderCode}} بتاريخ {{biometricsDate}} في {{biometricsCenter}}.',
    enabled: true,
  },
  {
    key: 'payment_recorded',
    labelAr: 'تأكيد تسجيل دفعة',
    triggerStatus: 'payment_recorded',
    bodyAr:
      'مرحبًا {{name}}، تم تسجيل دفعة بقيمة {{amount}} ج.م على طلبك رقم {{orderCode}}. المتبقي الحالي: {{remaining}} ج.م.',
    enabled: true,
  },
  {
    key: 'visa_issued',
    labelAr: 'إشعار إصدار التأشيرة',
    triggerStatus: 'issued',
    bodyAr:
      'مبارك {{name}}! تم إصدار تأشيرتك لطلب رقم {{orderCode}}. يسعد فريق نشكا بتسليمك النسخة وإرشادات السفر.',
    enabled: true,
  },
];

export const CRM_BIOMETRICS_CENTERS = [
  'القاهرة — مركز تأشير الشيخ زايد',
  'القاهرة — مركز تأشير القاهرة الجديدة',
  'الإسكندرية — مركز تأشير سموحة',
  'المنصورة / طنطا — مركز الدلتا',
] as const;

export const CRM_RELATIONSHIP_OPTIONS = [
  'الزوج / الزوجة',
  'الابن / الابنة',
  'الأب / الأم',
  'الأخ / الأخت',
  'قريب',
  'صديق / مرافق',
  'موظف / عميل فرعي',
] as const;

/** Normalize Arabic text for reliable duplicate prevention */
export function normalizeArabicName(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\u0640/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ');
}

function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function extractPhoneDigits(phone: string): string {
  return toAsciiDigits(phone).replace(/[^\d]/g, '');
}

export function extractPhoneLast9(phone: string): string {
  const digits = extractPhoneDigits(phone);
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

export function isValidCrmPhone(phone: string): boolean {
  const trimmed = toAsciiDigits(phone.trim());
  const digits = extractPhoneDigits(trimmed);
  return (
    digits.length >= 9 &&
    digits.length <= 15 &&
    /^\+?[0-9\s\-()]{9,20}$/.test(trimmed)
  );
}

/** Check existing customers to prevent exact duplicates and warn on shared phone/similar names */
export function detectDuplicateCustomer(
  candidates: CrmCustomer[],
  fullName: string,
  phoneNumber: string,
  excludeCustomerId?: string
): DuplicateCheckResult {
  const normName = normalizeArabicName(fullName);
  const phoneLast9 = extractPhoneLast9(phoneNumber);

  let exactMatch: CrmCustomer | null = null;
  const sharedPhoneMatches: CrmCustomer[] = [];
  const similarNameMatches: CrmCustomer[] = [];

  for (const cust of candidates) {
    if (excludeCustomerId && cust.id === excludeCustomerId) continue;
    const samePhone = phoneLast9.length === 9 && cust.phoneLast9 === phoneLast9;
    const sameName = normName.length >= 3 && cust.normalizedName === normName;

    if (samePhone && sameName) {
      exactMatch = cust;
    } else if (samePhone) {
      sharedPhoneMatches.push(cust);
    } else if (sameName) {
      similarNameMatches.push(cust);
    }
  }

  return { exactMatch, sharedPhoneMatches, similarNameMatches };
}

export function computePaymentStatus(
  totalAmountEgp: number,
  paidAmountEgp: number
): CrmPaymentStatus {
  if (totalAmountEgp > 0 && paidAmountEgp >= totalAmountEgp) return 'paid';
  if (paidAmountEgp > 0) return 'partial';
  return 'unpaid';
}

export function generateCrmId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${prefix}_${rand}`;
}

export function generateOrderCode(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(100000 + Math.random() * 900000);
  return `NSK-CRM-${year}-${num}`;
}

export function formatMoneyEgp(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-US').format(safe);
}

export function formatDateShortAr(isoOrDate?: string): string {
  if (!isoOrDate) return '—';
  const datePart = isoOrDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return isoOrDate;
  return datePart;
}

export function formatDateTimeAr(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ');
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function renderWhatsappTemplateDraft(
  template: string,
  vars: Record<string, string | number | undefined>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val === undefined || val === '' ? '—' : String(val);
  });
}

export function buildManualWhatsappUrl(phone: string, text: string): string {
  let digits = extractPhoneDigits(phone);
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `2${digits}`;
  }
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Compress image client-side so base64 copy stays well within Firestore 780KB cap */
export async function prepareCrmFileUpload(file: File): Promise<{
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  dataUrl: string;
  fileSizeBytes: number;
}> {
  const MAX_DATA_URL_LEN = 750000;
  const allowedPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const allowedImg = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);

  if (!allowedPdf && !allowedImg) {
    throw new Error('صيغة الملف غير مدعومة. المسموح: JPG أو PNG أو WEBP أو PDF.');
  }

  if (allowedPdf) {
    if (file.size > 540 * 1024) {
      throw new Error('حجم ملف PDF كبير للتخزين المباشر (الحد الأقصى 540 كيلوبايت حاليًا). يرجى ضغط الملف أولًا.');
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('تعذر قراءة ملف PDF.'));
      reader.readAsDataURL(file);
    });
    if (dataUrl.length > MAX_DATA_URL_LEN) {
      throw new Error('حجم ملف PDF بعد الترميز يتجاوز الحد المسموح.');
    }
    return {
      mimeType: 'application/pdf',
      dataUrl,
      fileSizeBytes: file.size,
    };
  }

  // Image resize & compress loop to guarantee <= 750KB dataUrl
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر معالجة الصورة المختارة.'));
    };
    el.src = objectUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('المتصفح لا يدعم ضغط الصور.');

  const attempts = [
    { maxSide: 1400, quality: 0.8 },
    { maxSide: 1100, quality: 0.7 },
    { maxSide: 900, quality: 0.6 },
    { maxSide: 720, quality: 0.5 },
  ];

  for (const { maxSide, quality } of attempts) {
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_DATA_URL_LEN) {
      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      return {
        mimeType: 'image/jpeg',
        dataUrl,
        fileSizeBytes: Math.max(1, approxBytes),
      };
    }
  }

  throw new Error('تعذر ضغط الصورة إلى حجم مناسب. يرجى اختيار صورة أصغر.');
}
