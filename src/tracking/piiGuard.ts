/**
 * PII & Sensitive Data Protection Guard for Analytics Payloads
 *
 * Ensures zero customer PII (names, phone numbers, emails, passport data, notes,
 * uploaded files, or application reference IDs) ever leaks to Meta Pixel, CAPI custom_data,
 * GA4, or GTM dataLayer.
 */

const BANNED_PII_KEYS = new Set([
  'fullname',
  'full_name',
  'firstname',
  'first_name',
  'lastname',
  'last_name',
  'name',
  'phone',
  'phonenumber',
  'phone_number',
  'mobile',
  'tel',
  'whatsapp',
  'email',
  'passport',
  'passportdocument',
  'passport_document',
  'personalphoto',
  'personal_photo',
  'file',
  'filename',
  'file_name',
  'notes',
  'explanatorynotes',
  'explanatory_notes',
  'nationality',
  'currentprofession',
  'current_profession',
  'expectedtraveldate',
  'expected_travel_date',
  'bankstatementstatus',
  'bank_statement_status',
  'referenceid',
  'reference_id',
  'customerid',
  'customer_id',
  'trackingkey',
  'tracking_key',
  'dataurl',
  'data_url',
  'access_token',
  'token',
]);

export const ALLOWED_EVENT_PARAM_KEYS = new Set([
  'content_name',
  'content_category',
  'content_type',
  'content_ids',
  'currency',
  'value',
  'num_items',
  'button_name',
  'button_location',
  'section_name',
  'event_source',
  'target_path',
  'contact_method',
  'step_number',
  'error_type',
  'error_count',
  'invalid_fields',
  'page_path',
  'page_title',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'service_line',
  'market',
]);

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_DIGITS_PATTERN = /(?:\+?\d[\d\s\-()]{7,}\d)/;
const REFERENCE_ID_PATTERN = /NSK-\d{4}-\d{4,}/i;
const DATA_URL_PATTERN = /^data:[a-z0-9/+.-]+;base64,/i;

export function isLikelyPiiString(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (DATA_URL_PATTERN.test(trimmed)) return true;
  if (EMAIL_PATTERN.test(trimmed)) return true;
  if (REFERENCE_ID_PATTERN.test(trimmed)) return true;
  const digitCount = trimmed.replace(/[^\d]/g, '').length;
  if (digitCount >= 9 && PHONE_DIGITS_PATTERN.test(trimmed)) return true;
  return false;
}

export type SafeTrackingPrimitive = string | number | boolean | string[];
export type SafeTrackingParams = Record<string, SafeTrackingPrimitive>;

export function sanitizeTrackingParams(
  raw: Record<string, unknown> | undefined | null
): SafeTrackingParams {
  const safe: SafeTrackingParams = {};
  if (!raw || typeof raw !== 'object') {
    return safe;
  }

  for (const [key, val] of Object.entries(raw)) {
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || BANNED_PII_KEYS.has(normalizedKey)) {
      continue;
    }
    if (!ALLOWED_EVENT_PARAM_KEYS.has(key)) {
      continue;
    }

    if (typeof val === 'string') {
      const cleaned = val.trim().slice(0, 140);
      if (!cleaned || isLikelyPiiString(cleaned)) {
        continue;
      }
      safe[key] = cleaned;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      safe[key] = val;
    } else if (typeof val === 'boolean') {
      safe[key] = val;
    } else if (Array.isArray(val)) {
      const safeItems = val
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 64))
        .filter((item) => Boolean(item) && !isLikelyPiiString(item))
        .slice(0, 12);
      if (safeItems.length > 0) {
        safe[key] = safeItems;
      }
    }
  }

  return safe;
}

export function sanitizeUtmValue(raw: string | null | undefined, maxLength = 120): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().slice(0, maxLength);
  if (!trimmed) return undefined;
  if (isLikelyPiiString(trimmed)) return undefined;
  // Strip control characters and angle brackets
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F<>]/g, '');
  return cleaned || undefined;
}
