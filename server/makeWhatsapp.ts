export interface WhatsappOrderSummary {
  id: string;
  referenceId: string;
  fullName: string;
  phoneNumber: string;
  applicantsCount: number;
  totalAmountEgp: number;
  createdAt?: string;
}

export interface WhatsappConfirmationRecord {
  status: 'sent' | 'failed';
  idempotencyKey: string;
  recipientPhone: string;
  attempts: number;
  lastAttemptAtIso: string;
  sentAtIso?: string;
  failureReason?: string;
  templateParameters: [string, string, string, string];
  messagePreview: string;
}

const APPROVED_UNIT_PRICE_EGP = 7900;
const MAKE_WEBHOOK_TIMEOUT_MS = 5000;
const inFlightWhatsappDispatches = new Set<string>();

export function normalizeWhatsappRecipientDigits(rawPhone: string): string {
  const digitsOnly = String(rawPhone || '').replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.startsWith('00')) {
    return digitsOnly.slice(2);
  }
  if (/^01[0125]\d{8}$/.test(digitsOnly)) {
    return `20${digitsOnly.slice(1)}`;
  }
  if (/^2001[0125]\d{8}$/.test(digitsOnly)) {
    return `20${digitsOnly.slice(3)}`;
  }
  return digitsOnly;
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  // IPv6 private/link-local/IPv4-mapped ranges
  if (lower.includes(':')) {
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (mapped.includes('.')) {
        return isPrivateOrLoopbackHost(mapped);
      }
      const hexParts = mapped.split(':');
      if (hexParts.length === 2 && /^[0-9a-f]{1,4}$/.test(hexParts[0]) && /^[0-9a-f]{1,4}$/.test(hexParts[1])) {
        const hi = Number.parseInt(hexParts[0], 16);
        const lo = Number.parseInt(hexParts[1], 16);
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrLoopbackHost(ipv4);
      }
      return true;
    }
    if (
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:') ||
      lower === '::'
    ) {
      return true;
    }
  }

  // IPv4 private/loopback/link-local ranges
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const a = Number.parseInt(ipv4Match[1], 10);
    const b = Number.parseInt(ipv4Match[2], 10);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

export function validateMakeWebhookUrl(rawUrl: string): URL | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > 500) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isMakeWhatsappConfigured(): boolean {
  const rawUrl = (process.env.MAKE_WHATSAPP_WEBHOOK_URL || '').trim();
  return validateMakeWebhookUrl(rawUrl) !== null;
}

export function buildOrderWhatsappTemplatePayload(order: WhatsappOrderSummary): {
  idempotencyKey: string;
  recipientPhone: string;
  verifiedTotalAmountEgp: number;
  templateParameters: [string, string, string, string];
  renderedMessage: string;
} {
  const applicantsCount = Math.max(1, Math.min(20, Math.floor(order.applicantsCount || 1)));
  const expectedTotal = applicantsCount * APPROVED_UNIT_PRICE_EGP;
  const verifiedTotalAmountEgp =
    order.totalAmountEgp === expectedTotal ? order.totalAmountEgp : expectedTotal;

  const v1 = order.fullName.trim();
  const v2 = order.referenceId.trim();
  const v3 = String(applicantsCount);
  const v4 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(
    verifiedTotalAmountEgp
  );

  const renderedMessage = [
    `أهلًا ${v1}، تم تسجيل طلب التأشيرة السياحية السعودية مع نشكا للسياحة.`,
    `رقم الطلب: ${v2}`,
    `عدد المتقدمين: ${v3}`,
    `إجمالي الطلب: ${v4} جنيه مصري`,
    `سنراجع مستنداتك ونتواصل معك بخصوص الخطوة التالية.`,
  ].join('\n');

  return {
    idempotencyKey: `wa-confirm-${v2}`,
    recipientPhone: normalizeWhatsappRecipientDigits(order.phoneNumber),
    verifiedTotalAmountEgp,
    templateParameters: [v1, v2, v3, v4],
    renderedMessage,
  };
}

export async function dispatchOrderWhatsappConfirmation(
  order: WhatsappOrderSummary,
  options?: {
    previousAttempts?: number;
    existingConfirmation?: WhatsappConfirmationRecord;
    fetchImpl?: typeof fetch;
    webhookUrlOverride?: string;
    webhookSecretOverride?: string;
  }
): Promise<WhatsappConfirmationRecord> {
  if (options?.existingConfirmation?.status === 'sent') {
    return options.existingConfirmation;
  }

  const payload = buildOrderWhatsappTemplatePayload(order);
  const nowIso = new Date().toISOString();
  const attemptNumber = Math.min(50, Math.max(1, (options?.previousAttempts || 0) + 1));

  if (!payload.recipientPhone || payload.recipientPhone.length < 8) {
    return {
      status: 'failed',
      idempotencyKey: payload.idempotencyKey,
      recipientPhone: order.phoneNumber,
      attempts: attemptNumber,
      lastAttemptAtIso: nowIso,
      failureReason: 'رقم هاتف العميل المسجّل غير صالح لإرسال رسالة واتساب.',
      templateParameters: payload.templateParameters,
      messagePreview: payload.renderedMessage,
    };
  }

  const rawWebhookUrl = (
    options?.webhookUrlOverride ??
    process.env.MAKE_WHATSAPP_WEBHOOK_URL ??
    ''
  ).trim();
  if (!rawWebhookUrl) {
    return {
      status: 'failed',
      idempotencyKey: payload.idempotencyKey,
      recipientPhone: payload.recipientPhone,
      attempts: attemptNumber,
      lastAttemptAtIso: nowIso,
      failureReason: 'لم يتم ضبط رابط سيناريو Make.com على الخادم بعد.',
      templateParameters: payload.templateParameters,
      messagePreview: payload.renderedMessage,
    };
  }

  const parsedWebhookUrl = validateMakeWebhookUrl(rawWebhookUrl);
  if (!parsedWebhookUrl) {
    return {
      status: 'failed',
      idempotencyKey: payload.idempotencyKey,
      recipientPhone: payload.recipientPhone,
      attempts: attemptNumber,
      lastAttemptAtIso: nowIso,
      failureReason: 'رابط سيناريو Make.com غير صالح أو لا يستخدم بروتوكول HTTPS الآمن.',
      templateParameters: payload.templateParameters,
      messagePreview: payload.renderedMessage,
    };
  }

  if (inFlightWhatsappDispatches.has(payload.idempotencyKey)) {
    return {
      status: 'failed',
      idempotencyKey: payload.idempotencyKey,
      recipientPhone: payload.recipientPhone,
      attempts: attemptNumber,
      lastAttemptAtIso: nowIso,
      failureReason: 'يوجد طلب إرسال جارٍ بالفعل لهذا الطلب، يرجى الانتظار لحظات.',
      templateParameters: payload.templateParameters,
      messagePreview: payload.renderedMessage,
    };
  }

  inFlightWhatsappDispatches.add(payload.idempotencyKey);
  try {
    const fetchFn = options?.fetchImpl || fetch;
    const webhookSecret = (
      options?.webhookSecretOverride ??
      process.env.MAKE_WHATSAPP_WEBHOOK_SECRET ??
      ''
    ).trim();
    const templateName = (process.env.WHATSAPP_TEMPLATE_NAME || 'nashka_order_confirmation').trim();
    const templateLang = (process.env.WHATSAPP_TEMPLATE_LANG || 'ar').trim();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Idempotency-Key': payload.idempotencyKey,
    };
    if (webhookSecret) {
      headers['x-make-apikey'] = webhookSecret;
    }

    const bodyJson = JSON.stringify({
      event: 'visa_application_created',
      idempotencyKey: payload.idempotencyKey,
      applicationId: order.id,
      referenceId: payload.templateParameters[1],
      to: payload.recipientPhone,
      toE164: `+${payload.recipientPhone}`,
      templateName,
      templateLanguage: templateLang,
      parameters: {
        customerName: payload.templateParameters[0],
        referenceId: payload.templateParameters[1],
        applicantsCount: payload.templateParameters[2],
        totalAmountEgp: payload.templateParameters[3],
      },
      bodyParameters: payload.templateParameters.map((text) => ({
        type: 'text',
        text,
      })),
      messagePreview: payload.renderedMessage,
      order: {
        id: order.id,
        referenceId: payload.templateParameters[1],
        customerName: payload.templateParameters[0],
        phoneNumber: order.phoneNumber,
        applicantsCount: Number.parseInt(payload.templateParameters[2], 10),
        totalAmountEgp: payload.verifiedTotalAmountEgp,
        unitPriceEgp: APPROVED_UNIT_PRICE_EGP,
        currency: 'EGP',
        createdAt: order.createdAt || nowIso,
      },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MAKE_WEBHOOK_TIMEOUT_MS);

    try {
      const response = await fetchFn(parsedWebhookUrl.toString(), {
        method: 'POST',
        headers,
        body: bodyJson,
        redirect: 'error',
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          status: 'failed',
          idempotencyKey: payload.idempotencyKey,
          recipientPhone: payload.recipientPhone,
          attempts: attemptNumber,
          lastAttemptAtIso: nowIso,
          failureReason: `تعذّر قبول الطلب من خادم Make.com (رمز الاستجابة ${response.status}).`,
          templateParameters: payload.templateParameters,
          messagePreview: payload.renderedMessage,
        };
      }

      return {
        status: 'sent',
        idempotencyKey: payload.idempotencyKey,
        recipientPhone: payload.recipientPhone,
        attempts: attemptNumber,
        lastAttemptAtIso: nowIso,
        sentAtIso: nowIso,
        templateParameters: payload.templateParameters,
        messagePreview: payload.renderedMessage,
      };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return {
        status: 'failed',
        idempotencyKey: payload.idempotencyKey,
        recipientPhone: payload.recipientPhone,
        attempts: attemptNumber,
        lastAttemptAtIso: nowIso,
        failureReason: isTimeout
          ? 'انتهت مهلة الاتصال بخادم Make.com قبل تأكيد الإرسال.'
          : 'تعذّر الاتصال بخادم Make.com لإرسال رسالة التأكيد.',
        templateParameters: payload.templateParameters,
        messagePreview: payload.renderedMessage,
      };
    } finally {
      clearTimeout(timer);
    }
  } finally {
    inFlightWhatsappDispatches.delete(payload.idempotencyKey);
  }
}
