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
  'fbclid',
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
  'campaign_id',
  'adset_id',
  'ad_id',
  'placement',
  'service_line',
  'market',
]);

const EMAIL_PATTERN = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_DIGITS_PATTERN = /(?:\+?\d[\d\s\-()]{7,}\d)/;
const REFERENCE_ID_PATTERN = /NSK-\d{4}-\d{4,}/i;
const DATA_URL_PATTERN = /^data:[a-z0-9/+.-]+;base64,/i;
const META_NUMERIC_AD_ID_KEYS = new Set(['campaign_id', 'adset_id', 'ad_id']);

function isLikelyPhoneNumber(trimmed: string): boolean {
  const compact = trimmed.replace(/[\s\-()]/g, '');
  // Explicit international prefix (+ / 00) or 9-12 digit local mobile numbers (e.g. 01XXXXXXXXX, 201XXXXXXXXX)
  if (/^\+?\d{9,15}$/.test(compact)) {
    if (trimmed.startsWith('+') || compact.startsWith('00') || compact.startsWith('01')) {
      return true;
    }
    if (compact.length >= 9 && compact.length <= 13) {
      return true;
    }
  }
  const digitCount = trimmed.replace(/[^\d]/g, '').length;
  return digitCount >= 9 && digitCount <= 13 && PHONE_DIGITS_PATTERN.test(trimmed);
}

export function isLikelyPiiString(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (DATA_URL_PATTERN.test(trimmed)) return true;
  if (EMAIL_PATTERN.test(trimmed)) return true;
  if (REFERENCE_ID_PATTERN.test(trimmed)) return true;
  if (isLikelyPhoneNumber(trimmed)) return true;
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
      if (META_NUMERIC_AD_ID_KEYS.has(key)) {
        const cleanedAdId = sanitizeAdIdentifierValue(val);
        if (cleanedAdId) {
          safe[key] = cleanedAdId;
        }
        continue;
      }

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

export function sanitizeAdIdentifierValue(
  raw: string | null | undefined,
  maxLength = 120
): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().slice(0, maxLength);
  if (!trimmed) return undefined;
  if (DATA_URL_PATTERN.test(trimmed) || EMAIL_PATTERN.test(trimmed) || REFERENCE_ID_PATTERN.test(trimmed)) {
    return undefined;
  }
  // Block likely local Egyptian phone numbers (01xxxxxxxxx or +201xxxxxxxxx) masquerading as ad IDs
  const compact = trimmed.replace(/[\s\-()]/g, '');
  if (/^(\+?20|0020)?0?1[0125]\d{8}$/.test(compact)) {
    return undefined;
  }
  if (!/^[a-zA-Z0-9_.\-:]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}
