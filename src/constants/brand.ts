export const BRAND_TOKENS = {
  colors: {
    royalBlue: '#2E2F7F',
    darkBlue: '#1B1C54',
    actionBlue: '#2E2F7F',
    skyBlue: '#DCE3F5',
    gold: '#C9A13B',
    deepBlack: '#161616',
    primaryText: '#161616',
    white: '#FFFFFF',
    cloudWhite: '#F7F8FB',
    softBackground: '#F7F8FB',
    softGray: '#DFE5EC',
    neutral: '#DFE5EC',
    secondaryText: '#4B5565',
  },
  fonts: {
    arabic: 'Cairo',
    english: 'Inter',
  },
  direction: 'rtl' as const,
} as const;

export const VISA_SERVICE_CONFIG = {
  serviceNameAr: 'التأشيرة السياحية السعودية',
  serviceNameEn: 'Saudi Tourist Visa',
  pricePerPersonEgp: 9500,
  umrahBarcodeFeeEgp: 4500,
  currencyCode: 'EGP',
  currencyLabelAr: 'ج.م',
  minApplicants: 1,
  maxApplicantsPerSubmission: 20,
  maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB max per file
  acceptedPassportTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  acceptedPhotoTypes: ['image/jpeg', 'image/png', 'image/webp'],
} as const;

const envObj = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const LEGACY_PHONES = new Set([
  '01040009577',
  '+201040009577',
  '201040009577',
  '01060450450',
  '+201060450450',
  '201060450450',
]);
const LEGACY_EMAILS = new Set(['nashkatourism@gmail.com']);

const rawEnvPhone = (envObj.VITE_NASHKA_PHONE || '').trim();
const configuredPhone =
  rawEnvPhone && !LEGACY_PHONES.has(rawEnvPhone) ? rawEnvPhone : '01060070093';

const rawEnvWhatsappDigits = (envObj.VITE_NASHKA_WHATSAPP || '').trim().replace(/[^\d]/g, '');
const configuredWhatsappDigits =
  rawEnvWhatsappDigits && !LEGACY_PHONES.has(rawEnvWhatsappDigits)
    ? rawEnvWhatsappDigits
    : '201060070093';

const rawEnvEmail = (envObj.VITE_NASHKA_EMAIL || '').trim();
const configuredEmail =
  rawEnvEmail && !LEGACY_EMAILS.has(rawEnvEmail.toLowerCase())
    ? rawEnvEmail
    : 'Info@sauditouristvisa.online';

const INVALID_ENV_PLACEHOLDERS = new Set(['no', 'none', 'n/a', 'na', 'false', '0', '-', 'null', 'undefined']);
function sanitizeOptionalConfigValue(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || INVALID_ENV_PLACEHOLDERS.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
}

const configuredCommercialRegNo = sanitizeOptionalConfigValue(envObj.VITE_COMMERCIAL_REG_NO);
const configuredTourismLicenseNo = sanitizeOptionalConfigValue(envObj.VITE_TOURISM_LICENSE_NO);
const rawShowBankStatement = String(envObj.VITE_SHOW_BANK_STATEMENT ?? 'true')
  .trim()
  .toLowerCase();

export const APPLICATION_FORM_CONFIG = {
  /**
   * Central toggle controlling visibility and requirement of the Bank Statement section
   * across ApplyPage notice and VisaApplicationForm Step 4.
   * Set directly to `false` or define `VITE_SHOW_BANK_STATEMENT="false"` to hide it.
   */
  showBankStatementRequirement:
    rawShowBankStatement !== 'false' && rawShowBankStatement !== '0',
} as const;

const configuredSiteUrl = (envObj.VITE_SITE_URL || '').trim().replace(/\/+$/, '');

export function getSiteOrigin(): string {
  if (configuredSiteUrl) return configuredSiteUrl;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function normalizeWhatsappDigits(phone: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) return `20${digits.slice(1)}`;
  return digits;
}

export function formatIntlPhoneDisplay(phoneOrDigits: string): string {
  const digits = normalizeWhatsappDigits(phoneOrDigits);
  if (digits.startsWith('20') && digits.length === 12) {
    return `+20 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 12)}`;
  }
  if (!digits) return phoneOrDigits;
  return `+${digits}`;
}

export function buildCustomerWhatsappHref(phone: string, message: string): string {
  const normalized = normalizeWhatsappDigits(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

const resolvedWhatsappDigits = configuredWhatsappDigits || '201060070093';
const resolvedWhatsappDisplay =
  resolvedWhatsappDigits.startsWith('20') && resolvedWhatsappDigits.length === 12
    ? `0${resolvedWhatsappDigits.slice(2)}`
    : resolvedWhatsappDigits;

export const CONTACT_CONFIG = {
  brandNameAr: 'نشكا للسياحة',
  brandNameEn: 'NASHKA TOURISM',
  platformTitleAr: 'نشكا للسياحة | التأشيرة السياحية السعودية',
  platformTitleEn: 'Nashka Tourism — Saudi Tourist Visa',
  email: configuredEmail,
  commercialRegisterNo: configuredCommercialRegNo,
  tourismLicenseNo: configuredTourismLicenseNo,
  companyPhoneDisplay: configuredPhone,
  companyPhoneIntl: configuredPhone.startsWith('+')
    ? configuredPhone
    : configuredPhone.startsWith('0')
      ? `+20${configuredPhone.slice(1)}`
      : `+${configuredPhone}`,
  companyPhoneIntlDisplay: formatIntlPhoneDisplay(configuredPhone),
  whatsappDisplay: resolvedWhatsappDisplay,
  whatsappIntlDigits: resolvedWhatsappDigits,
  whatsappIntlDisplay: formatIntlPhoneDisplay(resolvedWhatsappDigits),
  getPhoneHref(): string {
    return `tel:${this.companyPhoneIntl}`;
  },
  getWhatsappHref(customMessage?: string): string {
    const defaultMsg =
      customMessage ||
      'مرحباً نشكا للسياحة، أرغب في الاستفسار عن خدمة التأشيرة السياحية السعودية';
    const encoded = encodeURIComponent(defaultMsg);
    return `https://wa.me/${this.whatsappIntlDigits}?text=${encoded}`;
  },
} as const;
