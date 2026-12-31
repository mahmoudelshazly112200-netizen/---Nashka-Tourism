/**
 * Unified phone & Arabic name normalization and anti-duplicate matching rules
 * for linking Resool contacts with existing Nashka CRM customer records.
 *
 * Guarantees:
 * - Converts Eastern Arabic (٠-٩) and Persian (۰-۹) digits to ASCII before normalization.
 * - Normalizes Egyptian phone formats (01x, +20, 0020, 2001x) to canonical E.164 digits (`201xxxxxxxxx`).
 * - Strictly blocks automatic merging when a phone number matches a different customer name
 *   (protects shared family/companion phones).
 */

import type {
  ResoolCustomerCandidate,
  ResoolMatchResult,
  ResoolNormalizedPhone,
} from './types.ts';

/** Convert Eastern Arabic (٠-٩) and Persian (۰-۹) numerals to ASCII digits (0-9). */
export function convertArabicDigitsToEnglish(input: string): string {
  return String(input || '')
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/**
 * Normalizes Arabic and English phone numbers to a unified canonical representation.
 */
export function normalizePhoneUnified(rawPhone: string): ResoolNormalizedPhone {
  const raw = String(rawPhone || '').trim();
  const ascii = convertArabicDigitsToEnglish(raw);
  let digits = ascii.replace(/[^\d]/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  let e164Digits = digits;
  if (/^01[0125]\d{8}$/.test(digits)) {
    e164Digits = `20${digits.slice(1)}`;
  } else if (/^1[0125]\d{8}$/.test(digits)) {
    e164Digits = `20${digits}`;
  } else if (/^2001[0125]\d{8}$/.test(digits)) {
    e164Digits = `20${digits.slice(3)}`;
  }

  const phoneLast9 = e164Digits.length >= 9 ? e164Digits.slice(-9) : e164Digits;
  const isValid =
    e164Digits.length >= 9 &&
    e164Digits.length <= 15 &&
    /^[+0-9\s\-()]+$/.test(ascii);

  return {
    raw,
    digits,
    e164Digits,
    e164: e164Digits ? `+${e164Digits}` : '',
    phoneLast9,
    isValid,
  };
}

/**
 * Normalizes Arabic and Latin person names consistently with `src/utils/crmHelpers.ts`.
 */
export function normalizeArabicPersonName(input: string): string {
  return String(input || '')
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

/**
 * Evaluates how an incoming Resool contact relates to existing CRM customers.
 * Never permits automatic merging on shared phone numbers with different names.
 */
export function matchResoolContactToCustomer(
  incoming: {
    resoolContactId?: string;
    fullName?: string;
    phoneNumber?: string;
  },
  existingCustomers: ResoolCustomerCandidate[]
): ResoolMatchResult {
  const incomingExternalId = String(incoming.resoolContactId || '').trim();
  if (incomingExternalId) {
    const byExternalId = existingCustomers.find(
      (c) => c.resoolContactId && c.resoolContactId === incomingExternalId
    );
    if (byExternalId) {
      return {
        decision: 'exact_external_id',
        allowAutoMerge: true,
        matchedCustomer: byExternalId,
        conflictingCustomers: [],
        reasonAr: 'تطابق مباشر عبر معرّف جهة الاتصال المربوط مسبقًا.',
      };
    }
  }

  const normalizedIncomingName = normalizeArabicPersonName(incoming.fullName || '');
  const normalizedIncomingPhone = normalizePhoneUnified(incoming.phoneNumber || '');
  const incomingLast9 =
    normalizedIncomingPhone.isValid && normalizedIncomingPhone.phoneLast9.length === 9
      ? normalizedIncomingPhone.phoneLast9
      : '';

  const sharedPhoneMatches: ResoolCustomerCandidate[] = [];
  const similarNameMatches: ResoolCustomerCandidate[] = [];

  for (const customer of existingCustomers) {
    const custLast9 =
      customer.phoneLast9 && /^\d{9}$/.test(customer.phoneLast9)
        ? customer.phoneLast9
        : normalizePhoneUnified(customer.phoneNumber).phoneLast9;
    const custNormName =
      customer.normalizedName && customer.normalizedName.trim()
        ? normalizeArabicPersonName(customer.normalizedName)
        : normalizeArabicPersonName(customer.fullName);

    const samePhone = Boolean(incomingLast9 && custLast9 === incomingLast9);
    const sameName = Boolean(
      normalizedIncomingName.length >= 3 &&
        custNormName.length >= 3 &&
        custNormName === normalizedIncomingName
    );

    if (samePhone && sameName) {
      return {
        decision: 'exact_phone_and_name',
        allowAutoMerge: true,
        matchedCustomer: customer,
        conflictingCustomers: [],
        reasonAr: 'تطابق كامل في رقم الهاتف والاسم العربي المطبّع.',
      };
    }

    if (samePhone) {
      sharedPhoneMatches.push(customer);
    } else if (sameName) {
      similarNameMatches.push(customer);
    }
  }

  if (sharedPhoneMatches.length > 0) {
    return {
      decision: 'shared_phone_conflict',
      allowAutoMerge: false,
      conflictingCustomers: sharedPhoneMatches,
      reasonAr:
        'رقم الهاتف مرتبط بعميل آخر باسم مختلف؛ تم منع الدمج التلقائي لحماية بيانات الهواتف المشتركة.',
    };
  }

  if (similarNameMatches.length > 0) {
    return {
      decision: 'similar_name_only',
      allowAutoMerge: false,
      conflictingCustomers: similarNameMatches,
      reasonAr: 'يوجد عميل بنفس الاسم مع رقم هاتف مختلف؛ يلزم تأكيد الموظف قبل الربط.',
    };
  }

  return {
    decision: 'no_match',
    allowAutoMerge: false,
    conflictingCustomers: [],
    reasonAr: 'لا يوجد عميل مطابق في سجلات CRM الحالية.',
  };
}
