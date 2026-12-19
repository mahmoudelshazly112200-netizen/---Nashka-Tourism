import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NASHKA_DESIGN_TOKENS } from '../styles/tokens';
import {
  clampApplicantsCount,
  getLocalTodayIso,
  validateFutureOrTodayDate,
  validatePhoneOrWhatsapp,
  validateUploadedFile,
  validateVisaApplicationForm,
} from './validation';
import {
  buildSafeOrderReferenceShareMessage,
  calculateTotalVisaPrice,
  getOrderConfirmationStatusLabel,
} from './formatters';
import { computeStaffKey, computeTrackingKey, sha256Hex } from './trackingHash';
import {
  buildCustomerWhatsappHref,
  formatIntlPhoneDisplay,
  normalizeWhatsappDigits,
} from '../constants/brand';
import { buildUtf8Csv } from './csvExport';
import {
  getChecklistSummary,
  togglePreparationItem,
} from './checklist';
import { BankStatementStatus, VisaApplicationFormData } from '../types/visa';
import {
  buildOrderWhatsappTemplatePayload,
  dispatchOrderWhatsappConfirmation,
  normalizeWhatsappRecipientDigits,
  validateMakeWebhookUrl,
} from '../../server/makeWhatsapp';
import {
  buildNonDestructiveDataQualityReport,
  findRecentNearDuplicate,
  generateAtomicUniqueReferenceId,
  runSerialized,
  sanitizePlainText,
} from '../../server/operationsCore';
import { deriveAdminCustomers, validateStatusChangeReason } from './adminCustomers';
import {
  AdminApplicationRecord,
  ApplicationRecordStatus,
} from '../types/admin';

test('calculateTotalVisaPrice multiplies approved EGP 7,400 per person accurately', () => {
  assert.equal(calculateTotalVisaPrice(1), 7400);
  assert.equal(calculateTotalVisaPrice(3), 22200);
  assert.equal(calculateTotalVisaPrice(0), 7400);
});

test('sha256Hex matches official NIST RFC 6234 test vector and computeTrackingKey normalizes phone formats', () => {
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  const keyLocal = computeTrackingKey('nsk-2026-123456', '01060450450');
  const keyIntl = computeTrackingKey('NSK-2026-123456', '+20 106 045 0450');
  assert.equal(keyLocal, keyIntl);
  assert.match(keyLocal, /^trk_[a-f0-9]{64}$/);
});

test('computeStaffKey normalizes case and whitespace into deterministic 68-char stf_ hash', () => {
  const k1 = computeStaffKey('  Staff.Member@Gmail.com ');
  const k2 = computeStaffKey('staff.member@gmail.com');
  assert.equal(k1, k2);
  assert.match(k1, /^stf_[a-f0-9]{64}$/);
});

test('normalizeWhatsappDigits, formatIntlPhoneDisplay, and buildCustomerWhatsappHref handle Egyptian & intl formats', () => {
  assert.equal(normalizeWhatsappDigits('01060450450'), '201060450450');
  assert.equal(normalizeWhatsappDigits('+20 106 045 0450'), '201060450450');
  assert.equal(normalizeWhatsappDigits('00966501234567'), '966501234567');
  assert.equal(formatIntlPhoneDisplay('01060450450'), '+20 106 045 0450');
  assert.equal(formatIntlPhoneDisplay('201060450450'), '+20 106 045 0450');
  const href = buildCustomerWhatsappHref('01060450450', 'مرحباً عميلنا الكريم');
  assert.ok(href.startsWith('https://wa.me/201060450450?text='));
});

test('buildUtf8Csv prepends UTF-8 BOM, quotes cells, and neutralizes formula injection prefixes', () => {
  const csv = buildUtf8Csv(
    ['المرجع', 'الملاحظات'],
    [['NSK-2026-111111', '=HYPERLINK("http://evil.test")']]
  );
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=HYPERLINK(""http://evil.test"")"'));
});

test('clampApplicantsCount enforces minimum 1 and maximum 20', () => {
  assert.equal(clampApplicantsCount(0), 1);
  assert.equal(clampApplicantsCount(-4), 1);
  assert.equal(clampApplicantsCount(4), 4);
  assert.equal(clampApplicantsCount(30), 20);
});

test('getLocalTodayIso formats local year, month, and day accurately', () => {
  const sample = new Date(2026, 0, 5, 1, 30, 0);
  assert.equal(getLocalTodayIso(sample), '2026-01-05');
});

test('validatePhoneOrWhatsapp accepts Egyptian and international phone numbers', () => {
  assert.equal(validatePhoneOrWhatsapp('01012345678'), true);
  assert.equal(validatePhoneOrWhatsapp('+20 101 234 5678'), true);
  assert.equal(validatePhoneOrWhatsapp('+966501234567'), true);
  assert.equal(validatePhoneOrWhatsapp('12345'), false);
  assert.equal(validatePhoneOrWhatsapp('abc12345678'), false);
});

test('validateFutureOrTodayDate rejects past/impossible calendar dates and accepts today/future dates', () => {
  assert.equal(validateFutureOrTodayDate('2026-12-01', '2026-11-14'), true);
  assert.equal(validateFutureOrTodayDate('2026-11-14', '2026-11-14'), true);
  assert.equal(validateFutureOrTodayDate('2026-11-13', '2026-11-14'), false);
  assert.equal(validateFutureOrTodayDate('2026-02-31', '2026-01-01'), false);
  assert.equal(validateFutureOrTodayDate('2026-13-10', '2026-01-01'), false);
});

test('validateUploadedFile enforces passport (image/PDF) vs personal photo (image only) and max size', () => {
  assert.equal(
    validateUploadedFile({ name: 'passport.pdf', size: 1024 * 500, type: 'application/pdf' }, 'passport').valid,
    true
  );
  assert.equal(
    validateUploadedFile({ name: 'photo.pdf', size: 1024 * 500, type: 'application/pdf' }, 'personal_photo').valid,
    false
  );
  assert.equal(
    validateUploadedFile({ name: 'photo.jpg', size: 1024 * 500, type: 'image/jpeg' }, 'personal_photo').valid,
    true
  );
  assert.equal(
    validateUploadedFile({ name: 'huge.jpg', size: 12 * 1024 * 1024, type: 'image/jpeg' }, 'passport').valid,
    false
  );
});

test('validateVisaApplicationForm requires passport and personal photo without requiring bank statement file upload', () => {
  const dummyFile = {} as File;
  const validForm: VisaApplicationFormData = {
    fullName: 'أحمد محمد محمود',
    phoneNumber: '01098765432',
    nationality: 'مصري',
    currentProfession: 'مهندس معماري',
    expectedTravelDate: '2026-12-20',
    applicantsCount: 2,
    passportDocument: {
      file: dummyFile,
      fileName: 'passport.jpg',
      fileSize: 420000,
      mimeType: 'image/jpeg',
      previewUrl: null,
    },
    personalPhoto: {
      file: dummyFile,
      fileName: 'personal_photo.png',
      fileSize: 280000,
      mimeType: 'image/png',
      previewUrl: null,
    },
    bankStatementStatus: BankStatementStatus.NOT_AVAILABLE_CURRENTLY,
    explanatoryNotes: '',
    dataUsageConsent: true,
  };

  const errors = validateVisaApplicationForm(validForm, '2026-11-14');
  assert.equal(Object.keys(errors).length, 0);

  const missingConsentAndName = validateVisaApplicationForm(
    { ...validForm, fullName: 'أحمد', dataUsageConsent: false },
    '2026-11-14'
  );
  assert.ok(missingConsentAndName.fullName);
  assert.ok(missingConsentAndName.dataUsageConsent);

  const missingBankWhenRequired = validateVisaApplicationForm(
    { ...validForm, bankStatementStatus: '' },
    '2026-11-14',
    { requireBankStatement: true }
  );
  assert.ok(missingBankWhenRequired.bankStatementStatus);

  const validWhenBankHidden = validateVisaApplicationForm(
    { ...validForm, bankStatementStatus: '' },
    '2026-11-14',
    { requireBankStatement: false }
  );
  assert.equal(Object.keys(validWhenBankHidden).length, 0);
});

test('togglePreparationItem and getChecklistSummary track readiness progress cleanly', () => {
  assert.deepEqual(getChecklistSummary([]), {
    totalRequiredCount: 2,
    completedCount: 0,
    isReadyToApply: false,
    progressPercent: 0,
  });

  const step1 = togglePreparationItem([], 'doc-passport');
  assert.deepEqual(step1, ['doc-passport']);
  assert.deepEqual(getChecklistSummary(step1), {
    totalRequiredCount: 2,
    completedCount: 1,
    isReadyToApply: false,
    progressPercent: 50,
  });

  const step2 = togglePreparationItem(step1, 'doc-photo');
  assert.deepEqual(getChecklistSummary(step2), {
    totalRequiredCount: 2,
    completedCount: 2,
    isReadyToApply: true,
    progressPercent: 100,
  });

  const unchecked = togglePreparationItem(step2, 'doc-passport');
  assert.deepEqual(unchecked, ['doc-photo']);
});

test('Make.com WhatsApp confirmation formats exact Arabic message, normalizes phone, enforces HTTPS, and sends only once', async () => {
  assert.equal(normalizeWhatsappRecipientDigits('01060070093'), '201060070093');
  assert.equal(normalizeWhatsappRecipientDigits('+20 106 007 0093'), '201060070093');
  assert.equal(normalizeWhatsappRecipientDigits('00966501234567'), '966501234567');

  assert.equal(validateMakeWebhookUrl('http://hook.eu2.make.com/abc'), null);
  assert.equal(validateMakeWebhookUrl('https://localhost/webhook'), null);
  assert.equal(validateMakeWebhookUrl('https://127.0.0.1/webhook'), null);
  assert.equal(validateMakeWebhookUrl('https://192.168.1.10/webhook'), null);
  assert.ok(validateMakeWebhookUrl('https://hook.eu2.make.com/examplewebhookid'));

  const template = buildOrderWhatsappTemplatePayload({
    id: 'order-uuid-1',
    referenceId: 'NSK-2026-654321',
    fullName: 'محمود أحمد حسن',
    phoneNumber: '01060070093',
    applicantsCount: 2,
    totalAmountEgp: 14800,
  });

  assert.deepEqual(template.templateParameters, [
    'محمود أحمد حسن',
    'NSK-2026-654321',
    '2',
    '14,800',
  ]);
  assert.equal(
    template.renderedMessage,
    [
      'أهلًا محمود أحمد حسن، تم تسجيل طلب التأشيرة السياحية السعودية مع نشكا للسياحة.',
      'رقم الطلب: NSK-2026-654321',
      'عدد المتقدمين: 2',
      'إجمالي الطلب: 14,800 جنيه مصري',
      'سنراجع مستنداتك ونتواصل معك بخصوص الخطوة التالية.',
    ].join('\n')
  );

  // Enforces approved unit price (7,400 EGP) even if caller passes stale totalAmountEgp
  const correctedTemplate = buildOrderWhatsappTemplatePayload({
    id: 'order-uuid-stale',
    referenceId: 'NSK-2026-111222',
    fullName: 'محمود أحمد حسن',
    phoneNumber: '01060070093',
    applicantsCount: 2,
    totalAmountEgp: 15800,
  });
  assert.equal(correctedTemplate.verifiedTotalAmountEgp, 14800);
  assert.equal(correctedTemplate.templateParameters[3], '14,800');

  // Unconfigured webhook returns failed gracefully without throwing
  const failedResult = await dispatchOrderWhatsappConfirmation(
    {
      id: 'order-uuid-1',
      referenceId: 'NSK-2026-654321',
      fullName: 'محمود أحمد حسن',
      phoneNumber: '01060070093',
      applicantsCount: 1,
      totalAmountEgp: 7400,
    },
    { webhookUrlOverride: '' }
  );
  assert.equal(failedResult.status, 'failed');
  assert.equal(failedResult.attempts, 1);

  // Mocked successful webhook dispatch & subsequent idempotency check
  let networkCallCount = 0;
  const mockFetch = (async () => {
    networkCallCount += 1;
    return new Response('Accepted', { status: 200 });
  }) as typeof fetch;

  const sentResult = await dispatchOrderWhatsappConfirmation(
    {
      id: 'order-uuid-2',
      referenceId: 'NSK-2026-777888',
      fullName: 'سارة علي إبراهيم',
      phoneNumber: '01060070093',
      applicantsCount: 3,
      totalAmountEgp: 22200,
    },
    {
      previousAttempts: 1,
      webhookUrlOverride: 'https://hook.eu2.make.com/mockwebhook',
      fetchImpl: mockFetch,
    }
  );
  assert.equal(sentResult.status, 'sent');
  assert.equal(sentResult.attempts, 2);
  assert.equal(networkCallCount, 1);

  // Repeating dispatch when existingConfirmation.status === 'sent' must NOT call fetch again
  const duplicateGuardResult = await dispatchOrderWhatsappConfirmation(
    {
      id: 'order-uuid-2',
      referenceId: 'NSK-2026-777888',
      fullName: 'سارة علي إبراهيم',
      phoneNumber: '01060070093',
      applicantsCount: 3,
      totalAmountEgp: 22200,
    },
    {
      previousAttempts: 2,
      existingConfirmation: sentResult,
      webhookUrlOverride: 'https://hook.eu2.make.com/mockwebhook',
      fetchImpl: mockFetch,
    }
  );
  assert.equal(duplicateGuardResult.status, 'sent');
  assert.equal(networkCallCount, 1);
});

test('Design tokens CSS and TypeScript registry preserve exact brand palette, Hero typography, CTA heights, and Z-index layers', () => {
  const cssPath = path.resolve(process.cwd(), 'src/styles/design-tokens.css');
  const cssContent = fs.readFileSync(cssPath, 'utf8');

  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.primary, '#2E2F7F');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.primaryDark, '#1B1C54');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.gold, '#C9A13B');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.goldAccessible, '#88681C');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.surfaceSubtle, '#F7F8FB');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.textPrimary, '#161616');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.textSecondary, '#4B5565');
  assert.equal(NASHKA_DESIGN_TOKENS.layout.maxContentWidthPx, 1280);

  assert.ok(cssContent.includes('--primary: #2E2F7F;'));
  assert.ok(cssContent.includes('--primary-dark: #1B1C54;'));
  assert.ok(cssContent.includes('--gold: #C9A13B;'));
  assert.ok(cssContent.includes('--background: #F7F8FB;'));
  assert.ok(cssContent.includes('--primitive-royal-700: #2E2F7F;'));
  assert.ok(cssContent.includes('--primitive-royal-900: #1B1C54;'));
  assert.ok(cssContent.includes('--primitive-gold-400: #C9A13B;'));
  assert.ok(cssContent.includes('--primitive-gold-600: #947221;'));
  assert.ok(cssContent.includes('--primitive-gold-text-aa: #88681C;'));
  assert.ok(cssContent.includes('--primitive-gold-active-bg: #B08828;'));
  assert.ok(cssContent.includes('--primitive-slate-border: #7E8A9D;'));
  assert.ok(cssContent.includes('--primitive-cloud: #F7F8FB;'));
  assert.ok(cssContent.includes('--primitive-ink-black: #161616;'));
  assert.ok(cssContent.includes('--primitive-slate-muted: #4B5565;'));

  assert.equal(NASHKA_DESIGN_TOKENS.hero.h1SizePx.mobileXs, 28);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.h1SizePx.mobile, 32);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.h1SizePx.tablet, 36);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.h1SizePx.laptop, 48);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.h1SizePx.wide, 48);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.btnHeightPx.mobile, 48);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.btnHeightPx.tablet, 50);
  assert.equal(NASHKA_DESIGN_TOKENS.hero.btnHeightPx.desktop, 52);

  assert.ok(cssContent.includes('--hero-h1-size: 28px;'));
  assert.ok(cssContent.includes('--hero-h1-size: 32px;'));
  assert.ok(cssContent.includes('--hero-h1-size: 36px;'));
  assert.ok(cssContent.includes('--hero-h1-size: 48px;'));
  assert.ok(cssContent.includes('--hero-btn-h: 48px;'));
  assert.ok(cssContent.includes('--hero-btn-h: 50px;'));
  assert.ok(cssContent.includes('--hero-btn-h: 52px;'));
  assert.ok(cssContent.includes('--line-height-h3: 1.40;'));

  assert.deepEqual(NASHKA_DESIGN_TOKENS.zIndex, {
    base: 0,
    elevated: 10,
    dropdown: 40,
    stickyNav: 50,
    consentBanner: 55,
    floatingCta: 60,
    drawerBackdrop: 65,
    drawer: 70,
    modal: 80,
    toast: 90,
  });
});

test('Page architecture enforces container padding breakpoints, section cadence tokens, and scroll-margin alignment', () => {
  const cssPath = path.resolve(process.cwd(), 'src/styles/design-tokens.css');
  const indexCssPath = path.resolve(process.cwd(), 'src/index.css');
  const cssContent = fs.readFileSync(cssPath, 'utf8');
  const indexCss = fs.readFileSync(indexCssPath, 'utf8');

  assert.deepEqual(NASHKA_DESIGN_TOKENS.layout.containerPaddingPx, {
    mobile: 16,
    tablet: 24,
    laptop: 32,
    desktop: 32,
  });

  assert.ok(cssContent.includes('--container-padding: 16px;'));
  assert.ok(cssContent.includes('--container-padding: 24px;'));
  assert.ok(cssContent.includes('--container-padding: 32px;'));
  assert.ok(cssContent.includes('--gutter-mobile: var(--space-4);'));
  assert.ok(cssContent.includes('--gutter-tablet: var(--space-6);'));
  assert.ok(cssContent.includes('--gutter-laptop: var(--space-8);'));
  assert.ok(cssContent.includes('--gutter-desktop: var(--space-8);'));
  assert.ok(cssContent.includes('--section-py-mobile: 48px;'));
  assert.ok(cssContent.includes('--section-py-tablet: 64px;'));
  assert.ok(cssContent.includes('--section-py-desktop: 80px;'));
  assert.ok(cssContent.includes('--card-pad-sm: var(--space-4);'));
  assert.ok(cssContent.includes('--card-pad-md: var(--space-5);'));
  assert.ok(cssContent.includes('--card-pad-lg: var(--space-6);'));

  assert.deepEqual(NASHKA_DESIGN_TOKENS.layout.sectionGapPx, {
    mobile: 48,
    tablet: 64,
    desktop: 80,
  });
  assert.deepEqual(NASHKA_DESIGN_TOKENS.layout.relatedSectionGapPx, {
    mobile: 32,
    tablet: 40,
    desktop: 48,
  });
  assert.deepEqual(NASHKA_DESIGN_TOKENS.layout.compactSectionGapPx, {
    mobile: 24,
    tablet: 24,
    desktop: 32,
  });

  assert.ok(cssContent.includes('--section-related-band-py:'));
  assert.ok(cssContent.includes('--section-compact-band-py:'));
  assert.ok(cssContent.includes('--section-scroll-margin:'));
  assert.ok(indexCss.includes('.nashka-section--primary'));
  assert.ok(indexCss.includes('.nashka-section--related'));
  assert.ok(indexCss.includes('.nashka-section--compact'));
  assert.ok(indexCss.includes('box-sizing: border-box;'));
});

test('Responsive & adaptive hardening preserves >=44px touch targets and modal scroll lock', () => {
  const consentSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/privacy/ConsentBanner.tsx'),
    'utf8'
  );
  const navbarSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/navigation/Navbar.tsx'),
    'utf8'
  );
  const faqSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/faq/FaqAccordion.tsx'),
    'utf8'
  );

  assert.ok(consentSrc.includes("document.body.style.overflow = 'hidden'"));
  assert.ok(consentSrc.includes('document.body.style.overflow = previousOverflow'));
  assert.equal(consentSrc.includes('md:min-h-[38px]'), false);
  assert.ok(navbarSrc.includes('min-w-[44px] justify-center'));
  assert.equal(faqSrc.includes('md:min-h-[38px]'), false);
});

test('Grid tokens, axis alignment, and spotlight geometry avoid negative offsets and dead vertical voids', () => {
  const cssContent = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );
  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Documents/RequiredDocumentsSection.tsx'),
    'utf8'
  );
  const faqHomeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/FAQ/FaqSection.tsx'),
    'utf8'
  );
  const benefitsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/VisaBenefitsSection.tsx'),
    'utf8'
  );

  assert.deepEqual(NASHKA_DESIGN_TOKENS.grid, {
    mobile: { columns: 4, gutterPx: 16, minGutterPx: 16 },
    tablet: { columns: 8, gutterPx: 20, minGutterPx: 20 },
    desktop: { columns: 12, gutterPx: 24, minGutterPx: 24, maxContentWidthPx: 1280 },
  });
  assert.ok(cssContent.includes('--grid-cols: 4;'));
  assert.ok(cssContent.includes('--grid-cols: 8;'));
  assert.ok(cssContent.includes('--grid-cols: 12;'));
  assert.ok(cssContent.includes('--grid-gutter: var(--space-4);'));
  assert.ok(cssContent.includes('--grid-gutter: var(--space-5);'));
  assert.ok(cssContent.includes('--grid-gutter: var(--space-6);'));

  assert.equal(docsSrc.includes('-mx-[8px]'), false);
  assert.ok(faqHomeSrc.includes('useState<string | null>(null)'));
  assert.equal(faqHomeSrc.includes('type-numeral'), false);
  assert.ok(benefitsSrc.includes('benefits-mosaic'));
});

test('Visual identity specification and brand color fallbacks conform to NASHKA MASTER SYSTEM', () => {
  const identityDocPath = path.resolve(process.cwd(), 'docs/design-system/visual-identity.md');
  assert.ok(fs.existsSync(identityDocPath));
  const identityDoc = fs.readFileSync(identityDocPath, 'utf8');
  assert.ok(identityDoc.includes('NASHKA DIGITAL VISUAL IDENTITY SYSTEM'));
  assert.ok(identityDoc.includes('src/styles/design-tokens.css'));
  assert.ok(identityDoc.includes('7,400'));

  const docIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/DocumentIcons.tsx'),
    'utf8'
  );
  const logoSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/NashkaLogo.tsx'),
    'utf8'
  );
  const journeySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/JourneySection.tsx'),
    'utf8'
  );
  const benefitIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/BenefitIcons.tsx'),
    'utf8'
  );

  assert.equal(docIconsSrc.includes('#D5A43B'), false);
  assert.ok(docIconsSrc.includes('#C9A13B'));
  assert.equal(logoSrc.includes('#171C91'), false);
  assert.ok(logoSrc.includes('var(--color-primary-dark)'));
  assert.ok(journeySrc.includes('var(--gradient-journey-scrim)'));
  assert.ok(benefitIconsSrc.includes('#2E2F7F') && benefitIconsSrc.includes('#C9A13B'));
});

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function wcagContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('Master Color System WCAG 2.2 AA contrast ratios pass across all light, dark, button, alert, and control pairings', () => {
  const p = NASHKA_DESIGN_TOKENS.primitiveColors;
  const s = NASHKA_DESIGN_TOKENS.semanticColors;

  // Normal text (>= 4.5:1) on light surfaces
  assert.ok(wcagContrastRatio(s.textPrimary, s.surfaceCanvas) >= 4.5);
  assert.ok(wcagContrastRatio(s.textPrimary, s.surfaceSubtle) >= 4.5);
  assert.ok(wcagContrastRatio(s.textSecondary, s.surfaceCanvas) >= 4.5);
  assert.ok(wcagContrastRatio(s.textSecondary, s.surfaceSubtle) >= 4.5);
  assert.ok(wcagContrastRatio(s.primary, s.surfaceCanvas) >= 4.5);
  assert.ok(wcagContrastRatio(s.primary, s.surfaceSubtle) >= 4.5);

  // Accessible gold text (#88681C) on every light surface including warmSand & gold50
  assert.ok(wcagContrastRatio(s.goldAccessible, p.white) >= 4.5);
  assert.ok(wcagContrastRatio(s.goldAccessible, p.cloud) >= 4.5);
  assert.ok(wcagContrastRatio(s.goldAccessible, p.gold50) >= 4.5);
  assert.ok(wcagContrastRatio(s.goldAccessible, p.warmSand) >= 4.5);

  // Gold CTA states (#1B1C54 ink over default, hover, active gold)
  assert.ok(wcagContrastRatio(s.primaryDark, s.gold) >= 4.5);
  assert.ok(wcagContrastRatio(s.primaryDark, s.goldHover) >= 4.5);
  assert.ok(wcagContrastRatio(s.primaryDark, s.goldActive) >= 4.5);

  // Dark stage text & star gold accent on dark surfaces
  assert.ok(wcagContrastRatio(s.textInverse, s.primaryDark) >= 4.5);
  assert.ok(wcagContrastRatio(s.textInverseMuted, s.primaryDark) >= 4.5);
  assert.ok(wcagContrastRatio(s.goldStar, s.primaryDark) >= 4.5);

  // Semantic error & success text on alert backgrounds and white
  assert.ok(wcagContrastRatio(p.errorText, p.errorBg) >= 4.5);
  assert.ok(wcagContrastRatio(p.errorText, p.white) >= 4.5);
  assert.ok(wcagContrastRatio(p.successText, p.successBg) >= 4.5);
  assert.ok(wcagContrastRatio(p.successText, p.white) >= 4.5);

  // WCAG 1.4.11 non-text contrast (>= 3.0:1) for control borders
  assert.ok(wcagContrastRatio(s.controlBorder, s.surfaceCanvas) >= 3.0);
  assert.ok(wcagContrastRatio(s.controlBorder, s.surfaceSubtle) >= 3.0);
});

test('Color System governance doc exists with all 16 sections and links to CSS/TS tokens without exposing uncentralized public page hexes', () => {
  const colorDocPath = path.resolve(process.cwd(), 'docs/design-system/color-system.md');
  assert.ok(fs.existsSync(colorDocPath));
  const colorDoc = fs.readFileSync(colorDocPath, 'utf8');

  assert.ok(colorDoc.includes('NASHKA MASTER COLOR SYSTEM'));
  assert.ok(colorDoc.includes('src/styles/design-tokens.css'));
  assert.ok(colorDoc.includes('src/styles/tokens.ts'));
  assert.ok(colorDoc.includes('docs/design-system/visual-identity.md'));
  assert.ok(colorDoc.includes('7,400'));
  assert.ok(colorDoc.includes('BenefitIcons.tsx'));
  assert.ok(colorDoc.includes('60–30–10'));
  assert.ok(colorDoc.includes('#88681C'));

  for (let i = 1; i <= 16; i += 1) {
    const secNum = String(i).padStart(2, '0');
    assert.ok(colorDoc.includes(`## ${secNum} —`), `Missing section ${secNum} in color-system.md`);
  }
});

test('Public pages and shared UI components avoid raw legacy low-contrast hex overrides', () => {
  const publicFilesToGuard = [
    'src/pages/Apply/ApplyPage.tsx',
    'src/pages/Faq/FaqPage.tsx',
    'src/pages/Track/TrackPage.tsx',
    'src/pages/Contact/ContactPage.tsx',
    'src/pages/Umrah/UmrahVisaPage.tsx',
    'src/pages/ElectronicTouristVisa/ElectronicTouristVisaPage.tsx',
    'src/forms/VisaApplicationForm.tsx',
    'src/forms/OrderSuccessConfirmation.tsx',
    'src/components/ui/FormControls.tsx',
    'src/components/ui/StatusBadge.tsx',
    'src/components/ui/NashkaIcon.tsx',
  ];

  for (const relPath of publicFilesToGuard) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(content), false, `Found uncentralized hex color in ${relPath}`);
  }
});

/* ============================================================================
   PROMPT 08 — MASTER TYPOGRAPHY SYSTEM REGRESSION GUARDS
   ============================================================================ */

const collectPublicSourceFiles = (dir: string, out: string[] = []): string[] => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'Admin' || entry.name === 'node_modules') continue;
      collectPublicSourceFiles(full, out);
    } else if (/\.(tsx|ts|css)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
};

test('Master Typography System defines all 19 semantic roles synchronized across design-tokens.css, tokens.ts, and index.css', () => {
  const tokensCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/design-tokens.css'), 'utf8');
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const t = NASHKA_DESIGN_TOKENS.typography;

  assert.equal(t.arabicFont, 'Cairo');
  assert.equal(t.numeralFont, 'Inter');
  assert.equal(t.direction, 'rtl');
  assert.deepEqual([...t.weights], [400, 600, 700]);
  assert.equal(t.minReadableFontPx, 12);
  assert.equal(t.mobileInputFontPx, 16);
  assert.equal(t.proseMaxWidth, '44rem');
  assert.equal(t.lineHeights.h1, 1.25);
  assert.equal(t.lineHeights.pageH1, 1.25);
  assert.equal(t.lineHeights.h2, 1.35);
  assert.equal(t.lineHeights.h3, 1.4);
  assert.equal(t.lineHeights.body, 1.7);
  assert.equal(t.lineHeights.short, 1.5);
  assert.equal(t.lineHeights.numeral, 1.15);

  // All 19 semantic role CSS custom properties exist
  const requiredCssVars = [
    '--text-display:',
    '--text-h1:',
    '--text-page-h1:',
    '--text-h2:',
    '--text-h3:',
    '--text-h3-panel:',
    '--text-h3-spotlight:',
    '--text-h4:',
    '--text-eyebrow:',
    '--text-body-lg:',
    '--text-body:',
    '--text-body-sm:',
    '--text-caption:',
    '--text-label:',
    '--text-btn:',
    '--text-btn-sm:',
    '--text-btn-md:',
    '--text-btn-lg:',
    '--text-badge:',
    '--text-numeral:',
    '--text-price:',
    '--text-price-hero:',
    '--text-input:',
    '--text-helper:',
    '--text-error:',
    '--text-nav:',
    '--measure-prose: 44rem;',
  ];
  for (const token of requiredCssVars) {
    assert.ok(tokensCss.includes(token), `Missing typography CSS token ${token}`);
  }

  // Non-Hero semantic text tokens use rem or rem-based clamp() (WCAG 1.4.4 200% root scaling)
  const remTokenPatterns = [
    /--text-page-h1:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-h2:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-h3:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-body:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-caption:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-btn-md:\s*(?:clamp\([^)]*rem[^)]*\)|[\d.]+rem);/,
    /--text-input:\s*1rem;/,
  ];
  for (const re of remTokenPatterns) {
    assert.ok(re.test(tokensCss), `Expected rem unit for ${re}`);
  }

  // All semantic utility classes exist in src/index.css
  const requiredClasses = [
    '.type-display',
    '.type-hero-h1',
    '.type-page-h1',
    '.type-section-h2',
    '.type-h3',
    '.type-h3-panel',
    '.type-h3-spotlight',
    '.type-h4',
    '.type-eyebrow',
    '.type-body-lg',
    '.type-body',
    '.type-desc',
    '.type-caption',
    '.type-helper',
    '.type-label',
    '.type-btn',
    '.type-btn-sm',
    '.type-btn-lg',
    '.type-badge',
    '.type-numeral',
    '.type-price',
    '.type-input',
    '.type-error',
    '.type-nav',
    '.type-prose',
    '.type-bidi-ltr',
  ];
  for (const cls of requiredClasses) {
    assert.ok(indexCss.includes(cls), `Missing typography utility class ${cls} in src/index.css`);
  }
});

test('Public UI enforces Arabic script integrity: zero tatweel, zero Arabic letter-spacing, zero bare vw font-size, and zero <12px text', () => {
  const publicFiles = collectPublicSourceFiles(path.resolve(process.cwd(), 'src'));
  assert.ok(publicFiles.length > 20);

  for (const filePath of publicFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const rel = path.relative(process.cwd(), filePath);

    // 1. Zero manual Arabic tatweel/kashida (U+0640)
    assert.equal(content.includes('\u0640'), false, `Found forbidden Arabic tatweel (U+0640) in ${rel}`);

    // 2. Zero Tailwind wide tracking classes on public UI
    assert.equal(
      /\btracking-(?:wide|wider|widest)\b/.test(content),
      false,
      `Found forbidden Arabic tracking-* class in ${rel}`
    );

    // 3. Zero bare vw middle argument in clamp() font-size (must include rem additive base for WCAG 1.4.4)
    assert.equal(
      /clamp\([^)]*,\s*\d+(?:\.\d+)?vw\s*,/.test(content),
      false,
      `Found bare vw inside clamp() font-size in ${rel}`
    );

    // 4. Zero sub-12px font size classes
    assert.equal(
      /\btext-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(content),
      false,
      `Found forbidden <12px font class in ${rel}`
    );
  }
});

test('Public hero, CTA, and e-visa components obey unified H2, guarded font loading, and clean Bidi isolation', () => {
  const nashkaHero = fs.readFileSync(path.resolve(process.cwd(), 'src/components/NashkaHero.tsx'), 'utf8');
  const finalCta = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/CTA/FinalCtaSection.tsx'), 'utf8');
  const evisaPage = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ElectronicTouristVisa/ElectronicTouristVisaPage.tsx'),
    'utf8'
  );

  // NashkaHero: no manual tatweel, no duplicate unconditional Google Fonts Cairo link injection
  assert.equal(nashkaHero.includes('تأشيــــــرة'), false);
  assert.ok(nashkaHero.includes('type-hero-h1'));

  // FinalCtaSection: unified H2 via .type-section-h2
  assert.ok(finalCta.includes('type-section-h2'));

  // ElectronicTouristVisaPage now renders the calm ServiceComingSoon experience
  assert.ok(evisaPage.includes('ServiceComingSoon'));
  assert.ok(evisaPage.includes('التأشيرة الإلكترونية'));
});

test('Typography System governance doc exists with all 20 sections synchronized with tokens', () => {
  const docPath = path.resolve(process.cwd(), 'docs/design-system/typography-system.md');
  assert.ok(fs.existsSync(docPath));
  const doc = fs.readFileSync(docPath, 'utf8');

  assert.ok(doc.includes('NASHKA MASTER TYPOGRAPHY SYSTEM'));
  assert.ok(doc.includes('src/styles/design-tokens.css'));
  assert.ok(doc.includes('src/styles/tokens.ts'));
  assert.ok(doc.includes('src/index.css'));
  assert.ok(doc.includes('Cairo'));
  assert.ok(doc.includes('Inter'));
  assert.ok(doc.includes('7,400'));
  assert.ok(doc.includes('WCAG 1.4.4'));
  assert.ok(doc.includes('WCAG 1.4.12'));

  for (let i = 1; i <= 20; i += 1) {
    const secNum = String(i).padStart(2, '0');
    assert.ok(doc.includes(`## ${secNum} —`), `Missing section ${secNum} in typography-system.md`);
  }
});

test('Final design standard governance doc exists and validates master design standards', () => {
  const docPath = path.resolve(process.cwd(), 'docs/design-system/final-design-standard.md');
  assert.ok(fs.existsSync(docPath));
  const doc = fs.readFileSync(docPath, 'utf8');
  assert.ok(doc.includes('NASHKA DIGITAL VISUAL & UX MASTER STANDARD'));
  assert.ok(doc.includes('Cairo'));
  assert.ok(doc.includes('Inter'));
  assert.ok(doc.includes('7,400'));
});

test('Final project handover document exists and validates production readiness', () => {
  const docPath = path.resolve(process.cwd(), 'docs/FINAL-PROJECT-HANDOVER.md');
  assert.ok(fs.existsSync(docPath));
  const doc = fs.readFileSync(docPath, 'utf8');
  assert.ok(doc.includes('NASHKA TOURISM — FINAL PROJECT HANDOVER'));
  assert.ok(doc.includes('READY WITH EXTERNAL CONFIGURATION'));
  assert.ok(doc.includes('7,400'));
});

test('FINAL 01 visual & UX guards enforce unique SVG IDs, Hero spacing, surface alternation, >=44px touch targets, and TextArea aria-describedby', () => {
  const benefitIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/BenefitIcons.tsx'),
    'utf8'
  );
  const tokensCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );
  const journeySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/JourneySection.tsx'),
    'utf8'
  );
  const formSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/forms/VisaApplicationForm.tsx'),
    'utf8'
  );
  const formControlsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/FormControls.tsx'),
    'utf8'
  );
  const navbarSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/navigation/Navbar.tsx'),
    'utf8'
  );

  // 1. BenefitIcons scopes all SVG gradient IDs via React useId() with zero hardcoded static gradient IDs
  assert.ok(benefitIconsSrc.includes('useId'));
  assert.equal(/<linearGradient\s+id="nashka/.test(benefitIconsSrc), false);

  // 2. Desktop Hero Lead -> Description vertical rhythm token equals 12px (var(--space-3))
  assert.ok(tokensCss.includes('--hero-lead-desc-gap: var(--space-3);'));

  // 3. JourneySection alternates cleanly on canvas between PricingSection (subtle) and TestimonialsSection (dark)
  assert.ok(journeySrc.includes('surface="canvas"'));

  // 4. VisaApplicationForm preserves >=44px touch targets (zero 32px action buttons)
  assert.equal(formSrc.includes('min-h-[32px]'), false);
  assert.ok(formSrc.includes('min-h-[44px] min-w-[44px]'));

  // 5. TextAreaField wires hintId into aria-describedby
  assert.ok(formControlsSrc.includes('aria-describedby={error ? errorId : hint ? hintId : undefined}'));

  // 6. Mobile drawer close button uses explicit 44x44px dimensions
  assert.equal(navbarSrc.includes('w-[40px] h-[40px] min-w-[44px] min-h-[44px]'), false);
  assert.ok(navbarSrc.includes('w-[44px] h-[44px] min-w-[44px] min-h-[44px]'));
});

test('FINAL 02 engineering & security guards enforce timing-safe auth, uploads confinement, fetch timeouts, sanitized API errors, and route splitting', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const metaCapiSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/metaCapi.ts'), 'utf8');
  const appServiceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/applicationService.ts'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const viteConfigSrc = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');

  // 1. Constant-time comparison for static admin token
  assert.ok(serverSrc.includes('crypto.timingSafeEqual'));

  // 2. Explicit uploads directory path confinement boundary check
  assert.ok(serverSrc.includes('fullPath.startsWith(uploadsRoot + path.sep)'));

  // 3. Tightened tracking rate limit, admin rate limit, and >= 9-digit tracking suffix guard
  assert.ok(serverSrc.includes('const trackRateLimit = createRateLimiter(25, 15 * 60 * 1000);'));
  assert.ok(serverSrc.includes("app.use('/api/admin', adminRateLimit);"));
  assert.ok(serverSrc.includes('phone.length >= 9 && storedDigits.length >= 9'));

  // 4. Outbound fetch AbortController timeouts on JWKS, Meta CAPI, and client submit/track calls
  assert.ok(serverSrc.includes('GOOGLE_SECURETOKEN_JWK_URL'));
  assert.ok(serverSrc.includes('signal: controller.signal'));
  assert.ok(metaCapiSrc.includes('new AbortController()'));
  assert.ok(metaCapiSrc.includes("skippedReason: isTimeout ? 'timeout' : 'network_error'"));
  assert.ok(appServiceSrc.includes('setTimeout(() => controller.abort(), 30000)'));
  assert.ok(appServiceSrc.includes('setTimeout(() => controller.abort(), 10000)'));

  // 5. Sanitized API 500 fallback handler without exposing stack traces
  assert.ok(serverSrc.includes("if (req.path.startsWith('/api/'))"));

  // 6. Route-level code splitting & vendor chunking for fast homepage delivery
  assert.ok(appSrc.includes('const AdminPage = lazy('));
  assert.ok(appSrc.includes('<Suspense fallback={<RouteLoadingFallback />}>'));
  assert.ok(appSrc.includes('<FirestoreErrorBoundary>'));
  assert.ok(viteConfigSrc.includes('manualChunks(id)'));
});

test('ORDER SUCCESS & CONFIRMATION SYSTEM enforces standalone layout, non-PII share, idempotency, and verified receipts', () => {
  const applySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/Apply/ApplyPage.tsx'), 'utf8');
  const confirmSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/forms/OrderSuccessConfirmation.tsx'),
    'utf8'
  );
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');

  // 1. Order status label & non-PII share text
  assert.equal(getOrderConfirmationStatusLabel('new_submission'), 'تم الاستلام');
  assert.equal(getOrderConfirmationStatusLabel('documents_under_review'), 'قيد مراجعة المستندات');
  assert.equal(getOrderConfirmationStatusLabel('visa_issued'), 'صدرت التأشيرة');

  const safeMsg = buildSafeOrderReferenceShareMessage('NSK-2026-123456');
  assert.ok(safeMsg.includes('NSK-2026-123456'));
  assert.equal(/010\d{8}/.test(safeMsg), false);

  // 2. ApplyPage separates intake header & pre-notice from standalone OrderSuccessConfirmation
  assert.ok(applySrc.includes('isConfirmationView ?'));
  assert.ok(applySrc.includes('<OrderSuccessConfirmation'));
  assert.ok(applySrc.includes("robots: 'noindex, nofollow'"));

  // 3. Confirmation screen contains zero phone query leakage, zero unguarded copy success, and exact headings
  assert.equal(confirmSrc.includes('&phone='), false);
  assert.ok(confirmSrc.includes('تم استلام طلبك بنجاح'));
  assert.ok(confirmSrc.includes('ما الخطوة التالية؟'));
  assert.ok(confirmSrc.includes('تتبع طلبك الآن'));
  assert.ok(confirmSrc.includes('مشاركة رقم الطلب'));
  assert.ok(confirmSrc.includes('العودة للرئيسية'));
  assert.ok(confirmSrc.includes('max-w-[640px]'));
  assert.equal(confirmSrc.includes('تقديم طلب آخر'), false);

  // 4. Server exposes idempotent clientSubmissionId and rate-limited /api/applications/receipt verification
  assert.ok(serverSrc.includes('clientSubmissionId'));
  assert.ok(serverSrc.includes("app.get('/api/applications/receipt', trackRateLimit"));
  assert.ok(serverSrc.includes('stripInternalApplicationFields'));
});

test('MASTER TOURISM IMAGE & VISUAL APPEAL SYSTEM enforces file budgets, zero-CLS dimensions, safe focal framing, and loading priority', () => {
  const imagesDir = path.resolve(process.cwd(), 'src/assets/images');
  const imageFiles = fs.readdirSync(imagesDir);

  for (const fileName of imageFiles) {
    const stat = fs.statSync(path.join(imagesDir, fileName));
    if (fileName.startsWith('hero_featured')) {
      assert.ok(
        stat.size <= 350 * 1024,
        `${fileName} (${Math.round(stat.size / 1024)}KB) exceeds Hero 350KB performance budget`
      );
    } else if (fileName.startsWith('testimonial_')) {
      assert.ok(
        stat.size <= 80 * 1024,
        `${fileName} (${Math.round(stat.size / 1024)}KB) exceeds Testimonial Avatar 80KB budget`
      );
    } else {
      assert.ok(
        stat.size <= 220 * 1024,
        `${fileName} (${Math.round(stat.size / 1024)}KB) exceeds Section Tourism Image 220KB budget`
      );
    }
  }

  const heroSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/Hero/HeroSection.tsx'), 'utf8');
  const journeySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/JourneySection.tsx'),
    'utf8'
  );
  const testimonialsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Testimonials/TestimonialsSection.tsx'),
    'utf8'
  );
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const umrahSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/Umrah/UmrahVisaPage.tsx'), 'utf8');
  const evisaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ElectronicTouristVisa/ElectronicTouristVisaPage.tsx'),
    'utf8'
  );
  const logoSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ui/NashkaLogo.tsx'), 'utf8');

  // Hero eager LCP + dimensions + safe referrerPolicy + twilight reception arch asset
  assert.ok(heroSrc.includes('GENERATED_IMAGES.heroReceptionArch'));
  assert.ok(heroSrc.includes('width={1376}'));
  assert.ok(heroSrc.includes('height={768}'));
  assert.ok(heroSrc.includes('fetchPriority="high"'));
  assert.ok(heroSrc.includes('decoding="sync"'));
  assert.ok(heroSrc.includes('referrerPolicy="no-referrer"'));
  assert.equal(heroSrc.includes('$81'), false);

  // Journey lazy loading + hairline frame + explicit dimensions + per-destination focal points
  assert.ok(journeySrc.includes('loading="lazy"'));
  assert.ok(journeySrc.includes('dest.objectPositionClass'));
  assert.ok(journeySrc.includes('border border-[var(--color-border-hairline)]'));
  assert.ok(contentSrc.includes("objectPositionClass: 'object-[56%_44%]'"));
  assert.ok(contentSrc.includes("objectPositionClass: 'object-[42%_38%]'"));
  assert.ok(contentSrc.includes("objectPositionClass: 'object-[50%_46%]'"));

  // Testimonials explicit 44x44 dimensions + face-top focal safety
  assert.ok(testimonialsSrc.includes('width={44}'));
  assert.ok(testimonialsSrc.includes('height={44}'));
  assert.ok(testimonialsSrc.includes('object-top'));

  // Umrah & E-Visa routes intentionally render the unified Coming Soon sanctuary
  assert.ok(umrahSrc.includes('ServiceComingSoon'));
  assert.ok(umrahSrc.includes('تأشيرة العمرة'));
  assert.ok(evisaSrc.includes('ServiceComingSoon'));
  assert.ok(evisaSrc.includes('canonicalPath="/saudi-electronic-tourist-visa"'));

  // Brand logo explicit dimensions for zero CLS
  assert.ok(logoSrc.includes('width={210}'));
  assert.ok(logoSrc.includes('height={54}'));
});

test('SMART VISA OPERATIONS CENTER guarantees atomic reference IDs, serialized writes, near-duplicate protection, and input sanitization', async () => {
  // 1. generateAtomicUniqueReferenceId yields unique NSK-YYYY-XXXXXX across 100 concurrent allocations
  const existing = ['NSK-2026-100001', 'NSK-2026-411775'];
  const inFlight = new Set<string>();
  const generated = new Set<string>();
  for (let i = 0; i < 100; i += 1) {
    const ref = generateAtomicUniqueReferenceId(existing, inFlight, 2026);
    assert.match(ref, /^NSK-2026-\d{6}$/);
    assert.equal(existing.includes(ref), false);
    assert.equal(generated.has(ref), false);
    generated.add(ref);
  }
  assert.equal(generated.size, 100);

  // 2. runSerialized executes concurrent updates strictly sequentially without lost updates
  let sharedCounter = 0;
  await Promise.all(
    Array.from({ length: 20 }, () =>
      runSerialized('test-counter-queue', async () => {
        const snapshot = sharedCounter;
        await new Promise((r) => setTimeout(r, 2));
        sharedCounter = snapshot + 1;
      })
    )
  );
  assert.equal(sharedCounter, 20);

  // 3. findRecentNearDuplicate catches identical submissions within 120s window and ignores older/distinct ones
  const nowIso = new Date().toISOString();
  const oldIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const existingApps = [
    {
      id: 'app-1',
      referenceId: 'NSK-2026-777888',
      fullName: 'محمد   سالم  على',
      phoneNumber: '+201099887766',
      expectedTravelDate: '2026-12-25',
      applicantsCount: 2,
      createdAt: nowIso,
    },
    {
      id: 'app-2',
      referenceId: 'NSK-2026-111222',
      fullName: 'سارة إبراهيم',
      phoneNumber: '+201055443322',
      expectedTravelDate: '2026-12-30',
      applicantsCount: 1,
      createdAt: oldIso,
    },
  ];
  const matchedDup = findRecentNearDuplicate(existingApps, {
    fullName: 'محمد سالم على',
    phoneNumber: '201099887766',
    expectedTravelDate: '2026-12-25',
    applicantsCount: 2,
  });
  assert.equal(matchedDup?.referenceId, 'NSK-2026-777888');

  const notDup = findRecentNearDuplicate(existingApps, {
    fullName: 'سارة إبراهيم',
    phoneNumber: '+201055443322',
    expectedTravelDate: '2026-12-30',
    applicantsCount: 1,
  });
  assert.equal(notDup, null);

  // 4. sanitizePlainText strips control characters and enforces max length
  const dirty = '  أحمد\u0000\u0007 خليل  ';
  assert.equal(sanitizePlainText(dirty, 8), 'أحمد خليل'.slice(0, 8));
  assert.equal(sanitizePlainText('1234567890', 5), '12345');
});

test('SMART VISA OPERATIONS CENTER enforces non-destructive diagnostics, customer conflict separation, and mandatory reason guards', () => {
  const sampleRecords: AdminApplicationRecord[] = [
    {
      id: 'rec-1',
      referenceId: 'NSK-2026-500001',
      customerId: 'cust-1',
      fullName: 'أحمد حسن',
      phoneNumber: '+201012345678',
      nationality: 'مصري',
      currentProfession: 'مهندس',
      expectedTravelDate: '2027-01-15',
      applicantsCount: 1,
      totalAmountEgp: 7400,
      bankStatementStatus: BankStatementStatus.AVAILABLE_IF_REQUESTED,
      explanatoryNotes: '',
      status: ApplicationRecordStatus.NEW_SUBMISSION,
      documents: [],
      createdAt: '2026-12-08T01:00:00.000Z',
      source: 'backend_persisted',
    },
    {
      id: 'rec-2',
      referenceId: 'NSK-2026-500002',
      customerId: 'cust-2',
      fullName: 'منى حسن',
      phoneNumber: '+201012345678',
      nationality: 'مصري',
      currentProfession: 'طبيبة',
      expectedTravelDate: '2027-01-15',
      applicantsCount: 2,
      totalAmountEgp: 14800,
      bankStatementStatus: BankStatementStatus.AVAILABLE_IF_REQUESTED,
      explanatoryNotes: '',
      status: ApplicationRecordStatus.VISA_ISSUED,
      documents: [],
      createdAt: '2026-12-08T02:00:00.000Z',
      source: 'backend_persisted',
    },
    {
      id: 'rec-3',
      referenceId: 'NSK-2026-500001',
      customerId: 'cust-1',
      fullName: 'أحمد حسن',
      phoneNumber: '12345',
      nationality: 'مصري',
      currentProfession: 'مهندس',
      expectedTravelDate: '2027-01-20',
      applicantsCount: 1,
      totalAmountEgp: 7400,
      bankStatementStatus: BankStatementStatus.AVAILABLE_IF_REQUESTED,
      explanatoryNotes: '',
      status: ApplicationRecordStatus.NEW_SUBMISSION,
      documents: [],
      createdAt: '2026-12-08T02:05:00.000Z',
      source: 'backend_persisted',
    },
  ];

  // 1. deriveAdminCustomers keeps distinct names and unmatched phones separated and sums spent EGP
  const customers = deriveAdminCustomers(sampleRecords);
  assert.equal(customers.length, 3);
  const mona = customers.find((c) => c.fullName === 'منى حسن');
  assert.ok(mona);
  assert.equal(mona.hasSharedPhoneConflict, true);
  assert.deepEqual(mona.sharedPhoneCounterpartNames, ['أحمد حسن']);
  assert.equal(mona.totalSpentEgp, 14800);

  // 2. Non-destructive Data Quality Scanner detects duplicate ref & invalid phone without mutating records
  const snapshotBefore = JSON.stringify(sampleRecords);
  const report = buildNonDestructiveDataQualityReport(
    sampleRecords,
    0,
    path.resolve(process.cwd(), '.data/uploads')
  );
  assert.equal(JSON.stringify(sampleRecords), snapshotBefore);
  assert.ok(report.issues.some((i) => i.code === 'duplicate_reference_id'));
  assert.ok(report.issues.some((i) => i.code === 'invalid_phone_format'));

  // 3. Mandatory reason guard rejects empty/short notes on rejected & additional_info_needed
  assert.ok(validateStatusChangeReason(ApplicationRecordStatus.REJECTED, ''));
  assert.ok(validateStatusChangeReason(ApplicationRecordStatus.REJECTED, 'لا'));
  assert.equal(validateStatusChangeReason(ApplicationRecordStatus.REJECTED, 'صورة الجواز غير واضحة'), null);
  assert.ok(validateStatusChangeReason(ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED, '   '));
  assert.equal(validateStatusChangeReason(ApplicationRecordStatus.VISA_ISSUED, ''), null);
});

test('MASTER SECTION LAYOUT SYSTEM exposes centralized primitives, unifies 1280px containers, and keeps layout modules hex-free', () => {
  const layoutIndex = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/index.ts'),
    'utf8'
  );
  const requiredExports = [
    'PageLayout',
    'SectionWrapper',
    'SectionContainer',
    'SectionHeader',
    'SectionContent',
    'SectionGrid',
    'SectionActions',
    'ResponsiveGrid',
    'DesignTokens',
    'SpacingSystem',
    'TypographySystem',
    'CardSystem',
  ];
  for (const symbol of requiredExports) {
    assert.ok(
      layoutIndex.includes(symbol),
      `Expected src/components/layout/index.ts to export centralized symbol ${symbol}`
    );
  }

  const centralizedModules = [
    'src/styles/layoutSystem.ts',
    'src/components/layout/PageLayout.tsx',
    'src/components/layout/SectionSystem.tsx',
    'src/components/ui/CardSystem.tsx',
  ];
  const hexLiteralRegex = /#[0-9a-fA-F]{3,8}\b/g;
  for (const relPath of centralizedModules) {
    const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    const hexMatches = src.match(hexLiteralRegex) ?? [];
    assert.equal(
      hexMatches.length,
      0,
      `Expected centralized layout module ${relPath} to contain zero raw hex colors, found: ${hexMatches.join(', ')}`
    );
  }

  const migratedFiles = [
    'src/components/layout/Footer.tsx',
    'src/sections/Hero/HeroSection.tsx',
    'src/sections/VisaDetails/VisaDetailsSection.tsx',
    'src/sections/Benefits/VisaBenefitsSection.tsx',
    'src/sections/Documents/RequiredDocumentsSection.tsx',
    'src/sections/Steps/ApplicationStepsSection.tsx',
    'src/sections/Pricing/PricingSection.tsx',
    'src/sections/Journey/JourneySection.tsx',
    'src/sections/Testimonials/TestimonialsSection.tsx',
    'src/sections/FAQ/FaqSection.tsx',
    'src/sections/CTA/FinalCtaSection.tsx',
    'src/pages/Home/HomePage.tsx',
    'src/pages/Apply/ApplyPage.tsx',
    'src/pages/Track/TrackPage.tsx',
    'src/pages/Faq/FaqPage.tsx',
    'src/pages/Contact/ContactPage.tsx',
    'src/pages/Umrah/UmrahVisaPage.tsx',
    'src/pages/ElectronicTouristVisa/ElectronicTouristVisaPage.tsx',
  ];
  for (const relPath of migratedFiles) {
    const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.ok(
      !src.includes('max-w-[1120px]'),
      `Expected ${relPath} to use unified 1280px SectionContainer instead of max-w-[1120px]`
    );
  }

  // Cascade layer guard: structural .nashka-container and .nashka-section* live inside @layer components
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const layerComponentsIdx = indexCss.indexOf('@layer components {');
  const containerRuleIdx = indexCss.indexOf('.nashka-container,');
  const primaryRuleIdx = indexCss.indexOf('.nashka-section--primary {');
  const compactRuleIdx = indexCss.indexOf('.nashka-section--compact {');
  assert.ok(layerComponentsIdx !== -1, 'Expected @layer components block in src/index.css');
  assert.ok(containerRuleIdx > layerComponentsIdx);
  assert.ok(primaryRuleIdx > layerComponentsIdx);
  assert.ok(compactRuleIdx > layerComponentsIdx);

  // Non-conflicting centralized layout & card APIs
  const cardSystemSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/CardSystem.tsx'),
    'utf8'
  );
  const sectionSystemSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/SectionSystem.tsx'),
    'utf8'
  );
  assert.ok(cardSystemSrc.includes('hiddenBelow'));
  assert.ok(cardSystemSrc.includes('direction'));
  assert.ok(cardSystemSrc.includes("surface = 'default'"));
  assert.ok(sectionSystemSrc.includes("'cards-2-to-3'"));
  assert.ok(sectionSystemSrc.includes('tight:'));
  assert.ok(sectionSystemSrc.includes('fullWidth = true'));
});

test('NASHKA FULL-WIDTH LAYERED HERO enforces approved copy, 64px mobile header, layered WebP assets, responsive CSS composition, and duotone 32px trust cards', () => {
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const heroSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/Hero/HeroSection.tsx'), 'utf8');
  const heroIconsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/Hero/HeroIcons.tsx'), 'utf8');
  const tokensCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/design-tokens.css'), 'utf8');
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const floatingSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/common/FloatingWhatsApp.tsx'),
    'utf8'
  );
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  const testimonialServiceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/testimonialService.ts'),
    'utf8'
  );

  // 1. Exact approved Hero copy & layered structure
  assert.ok(contentSrc.includes("eyebrow: 'المملكة العربية السعودية'"));
  assert.ok(contentSrc.includes("title: 'تأشيرة السياحة'"));
  assert.ok(contentSrc.includes("subheadline: 'رحلتك تبدأ مع نشكا'"));
  assert.ok(
    contentSrc.includes(
      'نتولى تجهيز مستنداتك وإجراءات تأشيرتك ونتابع طلبك حتى صدورها بكل احترافية'
    )
  );
  assert.ok(contentSrc.includes("ctaLabel: 'قدم طلبك الآن'"));
  assert.ok(heroSrc.includes('className="hero__content'));
  assert.ok(heroSrc.includes('className="hero__visual'));
  assert.ok(heroSrc.includes('className="hero__cta'));
  assert.ok(heroSrc.includes('hero__quick-form'));
  assert.ok(heroSrc.includes('hero-quick-name'));
  assert.ok(heroSrc.includes('hero-quick-phone'));
  assert.ok(heroSrc.includes('بدون دفع'));
  assert.ok(heroSrc.includes("navigate('/apply')"));

  // 2. Responsive header heights (64px mobile/tablet / 72px desktop) & pure white header token
  assert.ok(tokensCss.includes('--header-h: 64px;'));
  assert.ok(tokensCss.includes('--header-h: 72px;'));
  assert.ok(tokensCss.includes('--comp-header-bg: var(--color-surface-canvas);'));

  // 3. Luxury Reception Hero tokens + unified twilight arch asset + warm ivory accent
  assert.ok(indexCss.includes('.hero {'));
  assert.ok(indexCss.includes('--hero-deep-navy: var(--primary-dark);'));
  assert.ok(indexCss.includes('--hero-navy: var(--primary);'));
  assert.ok(indexCss.includes('--hero-gold: var(--gold);'));
  assert.ok(tokensCss.includes('--ivory: #F6F2E9;'));
  assert.ok(heroSrc.includes('GENERATED_IMAGES.heroReceptionArch'));
  assert.ok(heroSrc.includes('hero__reception-card'));
  assert.ok(indexCss.includes('.hero--reception {'));
  assert.ok(indexCss.includes('.hero__cta--indigo {'));
  assert.ok(indexCss.includes('.nk-saudi-map-shell {'));

  // 4. Asymmetric Architectural Trust Showcase (.nk-trust) with featured issuance anchor + 4 bespoke SVG emblems
  const trustSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/Hero/TrustSection.tsx'), 'utf8');
  assert.ok(heroSrc.includes('<TrustSection />'));
  assert.ok(trustSrc.includes('className="nk-trust'));
  assert.ok(trustSrc.includes('className="nk-trust-grid"'));
  assert.ok(trustSrc.includes('nk-trust-meta'));
  assert.ok(trustSrc.includes('nk-trust-title'));
  assert.ok(trustSrc.includes('nk-trust-icon'));
  assert.ok(trustSrc.includes('nk-trust-card--featured'));
  assert.ok(indexCss.includes('.nk-trust-grid'));
  assert.ok(indexCss.includes('minmax(0, 1.28fr)'));
  for (const iconName of [
    'LicensedTrustIcon',
    'ExperienceTrustIcon',
    'IssuanceTrustIcon',
    'RefundTrustIcon',
  ]) {
    assert.ok(heroIconsSrc.includes(iconName), `Missing trust icon ${iconName}`);
    assert.ok(trustSrc.includes(iconName), `Missing ${iconName} wiring in TrustSection`);
  }

  // 5. 48px Floating Contact button
  assert.ok(floatingSrc.includes('w-12 h-12 min-w-[48px] min-h-[48px]'));

  // 6. Firestore auto-detect long-polling stability + one-time public testimonials read
  assert.ok(firebaseSrc.includes('experimentalAutoDetectLongPolling: true'));
  assert.ok(firebaseSrc.includes('initializeFirestore'));
  assert.ok(testimonialServiceSrc.includes('getDocs(q)'));
});

test('NASHKA VISA DETAILS (.nk-visa) section enforces approved copy, 6 SVGs, Inter numerals, two-tier architectural grid, and Benefits header sync', () => {
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const detailsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/VisaDetails/VisaDetailsSection.tsx'),
    'utf8'
  );
  const iconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/VisaDetails/VisaDetailIcons.tsx'),
    'utf8'
  );
  const benefitsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/VisaBenefitsSection.tsx'),
    'utf8'
  );
  const headerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/common/SectionHeader.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  // 1. Exact approved 6 items & header
  assert.ok(contentSrc.includes("title: 'تفاصيل التأشيرة'"));
  assert.equal(contentSrc.includes('مدة الإجراءات تقديرية بعد اكتمال المتطلبات وإجراء البصمة.'), false);
  assert.ok(contentSrc.includes("id: 'visa-type'"));
  assert.ok(contentSrc.includes("label: 'نوع التأشيرة'"));
  assert.ok(contentSrc.includes("valueText: 'سياحية'"));
  assert.ok(contentSrc.includes("id: 'validity'"));
  assert.ok(contentSrc.includes("label: 'مدة الصلاحية'"));
  assert.ok(contentSrc.includes("id: 'stay-duration'"));
  assert.ok(contentSrc.includes("label: 'مدة الإقامة'"));
  assert.ok(contentSrc.includes("prefixText: 'حتى'"));
  assert.ok(contentSrc.includes("id: 'entries'"));
  assert.ok(contentSrc.includes("label: 'عدد مرات الدخول'"));
  assert.ok(contentSrc.includes("valueText: 'مرة واحدة'"));
  assert.ok(contentSrc.includes("id: 'processing-time'"));
  assert.ok(contentSrc.includes("label: 'مدة الإجراءات المتوقعة'"));
  assert.ok(contentSrc.includes("unitText: 'أيام'"));
  assert.ok(contentSrc.includes("id: 'biometric'"));
  assert.ok(contentSrc.includes("label: 'البصمة'"));
  assert.ok(contentSrc.includes("valueText: 'مطلوبة'"));

  // 2. Semantic dl/dt/dd two-tier structure + FAQ rules
  assert.ok(detailsSrc.includes('<dl'));
  assert.ok(detailsSrc.includes('className="nk-visa-stats"'));
  assert.ok(detailsSrc.includes('className="nk-visa-specs"'));
  assert.ok(detailsSrc.includes('<dt>'));
  assert.ok(detailsSrc.includes('<bdi className="nk-number">'));
  assert.equal(detailsSrc.includes('nk-note'), false);
  assert.ok(contentSrc.includes('تاريخ الإصدار'));
  assert.ok(contentSrc.includes('تاريخ الدخول'));
  assert.ok(contentSrc.includes('بعد تسجيل البصمة'));

  // 3. Pure informational cards (no clickable links/buttons inside cards) + 6 SVGs under 5KB
  assert.equal(detailsSrc.includes('<button'), false);
  assert.equal(detailsSrc.includes('<a '), false);
  assert.ok(Buffer.byteLength(iconsSrc, 'utf8') < 5 * 1024);
  for (const iconName of [
    'PassportDetailIcon',
    'CalendarClockDetailIcon',
    'ClockDetailIcon',
    'RepeatEntriesDetailIcon',
    'TimerDetailIcon',
    'FingerprintDetailIcon',
  ]) {
    assert.ok(iconsSrc.includes(iconName), `Missing Visa Detail SVG icon ${iconName}`);
  }
  assert.ok(iconsSrc.includes('stroke: \'currentColor\'') || iconsSrc.includes("stroke: 'currentColor'"));

  // 4. Scoped architectural two-tier CSS (.nk-visa, .nk-visa-stats, .nk-visa-specs) + Inter numbers
  assert.ok(indexCss.includes('.nk-visa {'));
  assert.ok(indexCss.includes('.nk-visa-stats {'));
  assert.ok(indexCss.includes('.nk-visa-card {'));
  assert.ok(indexCss.includes('.nk-visa-specs {'));
  assert.ok(indexCss.includes('font-family: var(--font-nums);'));
  assert.ok(indexCss.includes('grid-template-columns: repeat(3, minmax(0, 1fr));'));
  assert.ok(indexCss.includes('grid-template-columns: minmax(0, 1fr);'));

  // 5. Preserved Benefits heading classes & sync
  assert.ok(indexCss.includes('.nashka-featured-heading'));
  assert.ok(headerSrc.includes('goldRule'));
  assert.ok(headerSrc.includes('headingVariant'));
  assert.ok(benefitsSrc.includes('headingVariant="featured"'));
  assert.ok(benefitsSrc.includes('goldRule'));
});

test('NASHKA VISA BENEFITS ASYMMETRIC HORIZON MOSAIC section renders the exact 7 approved benefits, custom emblems, zero sequential numbers, and balanced mosaic layout', () => {
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const benefitsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/VisaBenefitsSection.tsx'),
    'utf8'
  );
  const benefitIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/BenefitIcons.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  const approvedTitles = [
    'تنقّل بحرية بكل مدن المملكة',
    'ادخل وغادر عبر أي مطار دولي',
    'أدِّ العمرة بتأشيرتك السياحية',
    'زُر أهلك وأقاربك بالمملكة',
    'سافر دون الحاجة لكفيل',
    'سافري دون اشتراط محرم',
    'قدّم طلبك دون كشف طبي',
  ];

  for (const title of approvedTitles) {
    assert.ok(contentSrc.includes(title), `Missing approved benefit title: ${title}`);
  }

  assert.ok(benefitIconsSrc.includes('AirportEntryExitIcon'));
  assert.ok(benefitIconsSrc.includes('airport: AirportEntryExitIcon'));
  assert.ok(benefitIconsSrc.includes('viewBox="0 0 64 64"'));
  assert.ok(benefitsSrc.includes('benefits-mosaic'));
  assert.ok(benefitsSrc.includes('benefit-horizon'));
  assert.ok(benefitsSrc.includes('benefits-matrix'));
  assert.ok(benefitsSrc.includes('benefit-tile'));
  assert.ok(benefitsSrc.includes('surface="canvas"'));
  assert.equal(benefitsSrc.includes('numberLabel'), false);
  assert.equal(benefitsSrc.includes('<button'), false);
  assert.equal(benefitsSrc.includes('<a '), false);

  assert.ok(indexCss.includes('.nashka-visa-benefits .benefits-mosaic'));
  assert.ok(indexCss.includes('.nashka-visa-benefits .benefit-horizon'));
  assert.ok(indexCss.includes('.nashka-visa-benefits .benefits-matrix'));
  assert.ok(indexCss.includes('.nashka-visa-benefits .benefit-tile'));
  assert.ok(indexCss.includes('font-size: var(--text-card);'));
});

test('NASHKA REQUIRED DOCUMENTS TWO-STAGE SHOWCASE enforces approved copy, bespoke useId SVG artworks, chronological stage split, and zero interactive/checkbox clutter', () => {
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Documents/RequiredDocumentsSection.tsx'),
    'utf8'
  );
  const artworksSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Documents/DocumentArtworks.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(contentSrc.includes("startStageTitle: 'عند بدء التقديم'"));
  assert.ok(contentSrc.includes("biometricStageTitle: 'عند إجراء البصمة'"));
  assert.ok(contentSrc.includes("biometricExplanatoryNote: 'كشف الحساب البنكي غير مطلوب عند بدء التقديم'"));
  assert.ok(contentSrc.includes("title: 'صورة جواز السفر'"));
  assert.ok(contentSrc.includes("title: 'صورة شخصية'"));
  assert.ok(contentSrc.includes("title: 'كشف حساب بنكي لآخر 3 أشهر'"));

  assert.ok(artworksSrc.includes('useId'));
  assert.ok(artworksSrc.includes('PassportDocumentArtwork'));
  assert.ok(artworksSrc.includes('PersonalPhotoArtwork'));
  assert.ok(artworksSrc.includes('BankStatementArtwork'));
  assert.ok(artworksSrc.includes('GENERATED_IMAGES.egyptianPassportCover'));
  assert.ok(artworksSrc.includes('GENERATED_IMAGES.personalPhoto4x6'));
  assert.ok(artworksSrc.includes('GENERATED_IMAGES.bankStatementSample'));
  assert.ok(artworksSrc.includes('referrerPolicy="no-referrer"'));
  assert.ok(artworksSrc.includes('loading="lazy"'));

  assert.ok(docsSrc.includes('className="nashka-documents"'));
  assert.ok(docsSrc.includes('className="docs-stages"'));
  assert.ok(docsSrc.includes('doc-stage--start'));
  assert.ok(docsSrc.includes('doc-stage--biometric'));
  assert.ok(docsSrc.includes('headingVariant="featured"'));
  assert.ok(docsSrc.includes('goldRule'));
  assert.equal(docsSrc.includes('<button'), false);
  assert.equal(docsSrc.includes('<a '), false);
  assert.equal(docsSrc.includes('checkbox'), false);

  assert.ok(indexCss.includes('.nashka-documents .docs-stages'));
  assert.ok(indexCss.includes('.nashka-documents .doc-stage--start'));
  assert.ok(indexCss.includes('.nashka-documents .doc-stage--biometric'));
  assert.ok(indexCss.includes('.nashka-documents .doc-specimen__plinth'));
  assert.ok(indexCss.includes('.nashka-documents .nk-doc-media__frame--passport'));
  assert.ok(indexCss.includes('.nashka-documents .nk-doc-media__frame--photo'));
  assert.ok(indexCss.includes('.nashka-documents .nk-doc-media__frame--bank'));
});

test('NASHKA APPLICATION STEPS ARCHITECTURAL SPINE enforces 5 approved steps, bespoke useId SVG medallions, connected rail, and final destination finish', () => {
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const stepsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Steps/ApplicationStepsSection.tsx'),
    'utf8'
  );
  const stepIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Steps/StepIcons.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  const expectedTitles = [
    'إرسال المستندات',
    'مراجعة الملف',
    'تجهيز الطلب',
    'حجز موعد البصمة',
    'استلام التأشيرة',
  ];
  for (const title of expectedTitles) {
    assert.ok(contentSrc.includes(title), `Missing approved step title: ${title}`);
  }

  assert.ok(stepIconsSrc.includes('useId'));
  for (const iconName of [
    'SendDocsStepIcon',
    'ReviewFileStepIcon',
    'PrepareAppStepIcon',
    'BiometricBookingStepIcon',
    'ReceiveVisaStepIcon',
  ]) {
    assert.ok(stepIconsSrc.includes(iconName), `Missing step artwork: ${iconName}`);
  }

  assert.ok(stepsSrc.includes('className="nashka-steps"'));
  assert.ok(stepsSrc.includes('className="steps-rail"'));
  assert.ok(stepsSrc.includes('step-node--final'));
  assert.ok(stepsSrc.includes('surface="canvas"'));
  assert.ok(stepsSrc.includes('headingVariant="featured"'));
  assert.ok(stepsSrc.includes('goldRule'));
  assert.equal(stepsSrc.includes('<button'), false);
  assert.equal(stepsSrc.includes('<a '), false);

  assert.ok(indexCss.includes('.nashka-steps .steps-rail'));
  assert.ok(indexCss.includes('.nashka-steps .step-node__medallion'));
  assert.ok(indexCss.includes('.nashka-steps .step-node--final'));
});

test('FULL-WIDTH FLUID LAYOUT enforces 100% container max-width with subtle balanced horizontal gutters across all containers', () => {
  const tokensCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/design-tokens.css'), 'utf8');
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(tokensCss.includes('--container-max: 100%;'));
  assert.ok(tokensCss.includes('--container-wide-max: var(--container-max);'));
  assert.ok(tokensCss.includes('--container-padding: 16px;'));
  assert.ok(tokensCss.includes('--container-padding: 24px;'));
  assert.ok(tokensCss.includes('--container-padding: 32px;'));

  for (const containerSelector of ['.nashka-container,', '.hero__inner {', '.nk-container {']) {
    assert.ok(indexCss.includes(containerSelector), `Missing container rule ${containerSelector}`);
  }
  assert.ok(indexCss.includes('padding-inline: var(--container-padding);'));
  assert.ok(indexCss.includes('max-width: var(--container-max);'));
});

test('VISA PRICING SECTION enforces 7,400 EGP price, approved 6 inclusion items, CTA, and zero package terminology', () => {
  const brandSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/brand.ts'), 'utf8');
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const pricingSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Pricing/PricingSection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(brandSrc.includes('pricePerPersonEgp: 7400'));
  assert.ok(contentSrc.includes("title: 'سعر التأشيرة'"));
  assert.ok(contentSrc.includes("currencyUnitLabel: 'جنيه مصري للفرد'"));
  assert.ok(contentSrc.includes("priceNote: 'شامل الرسوم الحكومية وخدمات التقديم'"));
  assert.ok(contentSrc.includes("ctaLabel: 'قدّم الآن'"));
  assert.ok(contentSrc.includes("inclusionsTitle: 'السعر يشمل'"));

  const approvedServices = [
    'تعبئة طلب التأشيرة',
    'سداد رسوم إنجاز',
    'حجز موعد البصمة',
    'تجهيز الحجوزات المطلوبة',
    'توفير التأمين الطبي المعتمد',
    'متابعة الطلب حتى صدور التأشيرة',
  ];
  for (const item of approvedServices) {
    assert.ok(contentSrc.includes(item), `Missing approved pricing inclusion item: ${item}`);
  }

  assert.equal(contentSrc.includes('الباقة'), false);
  assert.equal(contentSrc.includes('PACKAGE_INCLUSIONS'), false);
  assert.equal(pricingSrc.includes('الباقة'), false);
  assert.equal(pricingSrc.includes('umrahBarcode'), false);

  assert.ok(pricingSrc.includes('data-testid="pricing-main-amount"'));
  assert.ok(pricingSrc.includes('data-testid="pricing-apply-cta"'));
  assert.ok(pricingSrc.includes('data-testid="pricing-services-grid"'));
  assert.ok(pricingSrc.includes('to="/apply"'));

  assert.ok(indexCss.includes('#pricing .nk-pricing-anchor'));
  assert.ok(indexCss.includes('#pricing .nk-pricing-amount'));
  assert.ok(indexCss.includes('#pricing .nk-pricing-inclusions'));
});

test('DISCOVER THE KINGDOM SECTION uses featured architectural gallery layout with safe scrim and no color IACVT trap', () => {
  const journeySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/JourneySection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const tokensCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );

  assert.ok(journeySrc.includes('headingVariant="featured"'));
  assert.ok(journeySrc.includes('goldRule'));
  assert.ok(journeySrc.includes('nk-journey-showcase'));
  assert.ok(journeySrc.includes('nk-journey-matrix'));
  assert.ok(journeySrc.includes('nk-journey-card--lead'));
  assert.ok(journeySrc.includes('nk-journey-rule'));
  assert.ok(journeySrc.includes('nk-journey-city'));
  assert.ok(journeySrc.includes('nk-journey-landmark'));
  // Prevent Tailwind v4 IACVT color collision between text-[var(--royal-100)] and text-[var(--text-body-sm)]
  assert.equal(journeySrc.includes('text-[var(--text-body-sm)]'), false);
  assert.equal(journeySrc.includes('text-[var(--text-body)]'), false);

  assert.ok(indexCss.includes('.nashka-journey .nk-journey-showcase'));
  assert.ok(indexCss.includes('.nashka-journey .nk-journey-matrix'));
  assert.ok(indexCss.includes('.nashka-journey .nk-journey-card--lead'));
  assert.ok(indexCss.includes('color: var(--royal-100);'));
  assert.ok(indexCss.includes('color: var(--color-text-inverse);'));
  assert.ok(tokensCss.includes('rgba(27, 28, 84, 0.94)'));
});

test('CUSTOMER TESTIMONIALS SECTION enforces 6 ordered quotes, no fake names/badges, 44x44 avatars, #C9A13B stars, 14px mobile 1-line carousel, and 3-col desktop grid', () => {
  const serviceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/testimonialService.ts'),
    'utf8'
  );
  const sectionSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Testimonials/TestimonialsSection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  const expectedQuotes = [
    'تعامل راقي ومتابعة واضحة من أول يوم.',
    'بصراحة التزام تام بالمواعيد وبكل كلمة.',
    'جهزوا الملف واستلمت التأشيرة في المعاد.',
    'الخطوات سهلة وواضحة والمتابعة مريحة.',
    'قدمت معاهم وسافرت من غير أي تعقيد.',
    'خلصت التأشيرة بسرعة ومن غير أي تعب.',
  ];
  let prevIdx = -1;
  for (const quote of expectedQuotes) {
    const idx = serviceSrc.indexOf(quote);
    assert.ok(idx > prevIdx, `Expected ordered quote "${quote}" in testimonialService.ts`);
    prevIdx = idx;
  }

  for (const fakeName of ['أحمد سامح', 'مريم خالد', 'محمد علاء', 'ندى أشرف']) {
    assert.equal(serviceSrc.includes(fakeName), false, `Legacy fake name ${fakeName} must be removed`);
  }

  for (const egyptianName of [
    'محمد أحمد',
    'منال رضا',
    'طارق محمود',
    'سحر إبراهيم',
    'كريم مصطفى',
    'نادية حسن',
  ]) {
    assert.ok(serviceSrc.includes(egyptianName), `Missing Egyptian name ${egyptianName}`);
  }
  assert.ok(sectionSrc.includes('const showCustomerName = item.customerName.trim().length > 0;'));

  const avatarImports = [
    'testimonial_egyptian_man_40s_1797362385948.jpg',
    'testimonial_egyptian_woman_30s_1797362384326.jpg',
    'testimonial_egyptian_man_50s_1797362384240.jpg',
    'testimonial_egyptian_woman_40s_1797362387932.jpg',
    'testimonial_egyptian_man_30s_1797362385773.jpg',
    'testimonial_egyptian_woman_50s_1797362387199.jpg',
  ];
  for (const imgFile of avatarImports) {
    assert.ok(serviceSrc.includes(imgFile), `Missing portrait ${imgFile}`);
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/assets/images', imgFile)));
  }

  assert.ok(sectionSrc.includes('headingVariant="featured"'));
  assert.ok(sectionSrc.includes('goldRule'));
  assert.ok(sectionSrc.includes('width={44}'));
  assert.ok(sectionSrc.includes('height={44}'));
  assert.ok(sectionSrc.includes('صورة توضيحية لرأي عميل'));
  assert.ok(sectionSrc.includes('nk-testimonials-track'));
  assert.ok(sectionSrc.includes('nk-testimonial-quote'));

  assert.ok(indexCss.includes('.nashka-testimonials .nk-testimonial-quote'));
  assert.ok(indexCss.includes('font-size: 14px;'));
  assert.ok(indexCss.includes('white-space: nowrap;'));
  assert.ok(indexCss.includes('scroll-snap-type: x mandatory;'));
  assert.ok(indexCss.includes('grid-template-columns: repeat(3, minmax(0, 1fr));'));
  assert.ok(indexCss.includes('color: var(--gold);'));
});

test('HOMEPAGE FAQ SECTION uses architectural card-row accordion, featured header, integrated support strip, and zero color/numeral regressions', () => {
  const faqSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/FAQ/FaqSection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(faqSrc.includes('headingVariant="featured"'));
  assert.ok(faqSrc.includes('goldRule'));
  assert.ok(faqSrc.includes('useState<string | null>(null)'));
  assert.equal(faqSrc.includes('type-numeral'), false);
  assert.equal(faqSrc.includes('max-w-[1120px]'), false);
  assert.ok(faqSrc.includes('data-testid="faq-grid"'));
  assert.ok(faqSrc.includes('data-testid="faq-item"'));
  assert.ok(faqSrc.includes('data-testid="faq-support-strip"'));
  assert.ok(faqSrc.includes('trackWhatsAppClick'));
  assert.ok(faqSrc.includes('trackPhoneClick'));
  assert.ok(faqSrc.includes('aria-expanded={isOpen}'));

  assert.ok(indexCss.includes('.nashka-faq .nk-faq-grid'));
  assert.ok(indexCss.includes('.nashka-faq .nk-faq-item--open'));
  assert.ok(indexCss.includes('.nashka-faq .nk-faq-support'));
  assert.ok(indexCss.includes('.nashka-faq .nk-faq-btn--whatsapp'));
  assert.ok(indexCss.includes('.nashka-faq .nk-faq-btn--phone'));
});

test('FINAL CTA & ARCHITECTURAL FOOTER prevent gold CTA color IACVT collision, remove quick links per user request, keep clickable channels, and preserve FAB-safe clearance', () => {
  const finalCtaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/CTA/FinalCtaSection.tsx'),
    'utf8'
  );
  const footerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/Footer.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  // Final CTA assertions
  assert.ok(finalCtaSrc.includes('type-section-h2'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-card"'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-primary-btn"'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-secondary-btn"'));
  assert.ok(finalCtaSrc.includes('nk-final-cta-rule'));
  // Prevent Tailwind v4 IACVT white-on-gold contrast regression
  assert.equal(finalCtaSrc.includes('text-[var(--comp-btn-gold-text)]'), false);

  // Footer assertions
  assert.ok(footerSrc.includes('data-testid="site-footer"'));
  assert.ok(footerSrc.includes('data-testid="footer-main-row"'));
  assert.ok(footerSrc.includes('data-testid="footer-bottom-row"'));
  assert.ok(footerSrc.includes('data-testid="footer-privacy-preferences-btn"'));
  assert.equal(footerSrc.includes('روابط سريعة'), false);
  assert.equal(footerSrc.includes('FOOTER_QUICK_LINKS'), false);
  assert.ok(footerSrc.includes('CONTACT_CONFIG.email'));
  assert.ok(footerSrc.includes('trackPhoneClick'));
  assert.ok(footerSrc.includes('trackWhatsAppClick'));
  assert.ok(footerSrc.includes('trackEmailClick'));

  // Scoped CSS rules
  assert.ok(indexCss.includes('.nashka-final-cta .nk-final-cta-btn--primary'));
  assert.ok(indexCss.includes('color: var(--comp-btn-gold-text);'));
  assert.ok(indexCss.includes('.nashka-footer .nk-footer-grid'));
  assert.ok(indexCss.includes('padding-inline-end: 76px;'));
});

test('NASHKA SIGNATURE UI enforces centralized Button System, Soft Duotone Icons (8 categories), Micro-interactions, and hex-free UI components', async () => {
  const { NASHKA_DUOTONE_ICON_FAMILIES } = await import('../components/ui/NashkaDuotoneIcons');
  const designTokensCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );
  const buttonSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/Button.tsx'),
    'utf8'
  );
  const duotoneSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/NashkaDuotoneIcons.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  // 1. Button System Token Contract
  assert.deepEqual(NASHKA_DESIGN_TOKENS.buttons.variants, [
    'primary',
    'secondary',
    'premium',
    'ghost',
    'floating',
    'icon',
  ]);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.heightPx.md, 48);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.heightPx.lg, 56);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.radiusPx, 14);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.fontWeight, 700);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.iconSizePx, 20);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.gapPx, 8);
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.mobileFullWidth, true);

  // 2. NASHKA Soft Duotone Icon System Token Contract
  assert.equal(NASHKA_DESIGN_TOKENS.icons.systemName, 'NASHKA Soft Duotone Icons');
  assert.equal(NASHKA_DESIGN_TOKENS.icons.gridPx, 24);
  assert.equal(NASHKA_DESIGN_TOKENS.icons.strokeWidthPx, 2);
  assert.equal(NASHKA_DESIGN_TOKENS.icons.strokeLinecap, 'round');
  assert.equal(NASHKA_DESIGN_TOKENS.icons.strokeLinejoin, 'round');
  assert.deepEqual(NASHKA_DESIGN_TOKENS.icons.containerPx, { sm: 48, md: 56, lg: 64 });
  assert.equal(NASHKA_DESIGN_TOKENS.icons.categories.length, 8);
  assert.deepEqual(Object.keys(NASHKA_DUOTONE_ICON_FAMILIES), [
    'trust',
    'visa',
    'benefits',
    'documents',
    'process',
    'payment',
    'travel',
    'navigation',
  ]);

  // 3. Micro-interaction Tokens & Reduced-Motion Guard
  assert.equal(NASHKA_DESIGN_TOKENS.microInteractions.hoverLiftPx, -2);
  assert.equal(NASHKA_DESIGN_TOKENS.microInteractions.pressScale, 0.975);
  assert.equal(NASHKA_DESIGN_TOKENS.microInteractions.arrowNudgeRtlPx, -4);
  assert.equal(NASHKA_DESIGN_TOKENS.microInteractions.respectsReducedMotion, true);

  // 4. Centralized CSS Custom Properties & Component Rules (synchronized with nashka-tokens spec)
  const requiredCssVars = [
    '--gradient-primary:',
    '--gradient-gold:',
    '--ring-focus:',
    '--btn-height: 52px;',
    '--btn-radius: var(--radius-btn);',
    '--icon-box: 48px;',
    '--icon-box-lg: 64px;',
    '--ease:',
    '--hover-lift: -2px;',
    '--nk-btn-h-md: 48px;',
    '--nk-btn-h-lg: 56px;',
    '--nk-btn-radius: var(--radius-btn);',
    '--nk-btn-icon-size: 20px;',
    '--nk-btn-gap: var(--space-2);',
    '--nk-duotone-fill:',
    '--nk-duotone-accent:',
    '--nk-icon-container-sm: 48px;',
    '--nk-icon-container-md: 56px;',
    '--nk-icon-container-lg: 64px;',
    '--nk-motion-hover-lift: -2px;',
    '--nk-motion-press-scale: 0.975;',
    '--nk-motion-arrow-nudge-rtl: -4px;',
    '--nk-motion-icon-glow:',
  ];
  for (const tokenDecl of requiredCssVars) {
    assert.ok(designTokensCss.includes(tokenDecl), `Missing CSS token ${tokenDecl}`);
  }

  for (const variantClass of [
    '.nk-btn--primary',
    '.nk-btn--secondary',
    '.nk-btn--premium',
    '.nk-btn--ghost',
    '.nk-btn--floating',
    '.nk-btn--icon',
    '.nk-btn:focus-visible',
    '.nk-icon-box--interactive:hover',
  ]) {
    assert.ok(indexCss.includes(variantClass), `Missing CSS rule ${variantClass}`);
  }

  // 5. Button.tsx & NashkaDuotoneIcons.tsx Hex-Free & Geometry Integrity + Full-Site Parity
  assert.ok(buttonSrc.includes('export function IconButton'));
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(buttonSrc), false, 'Button.tsx must use CSS vars only');
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(duotoneSrc), false, 'NashkaDuotoneIcons.tsx must use CSS vars only');
  assert.ok(duotoneSrc.includes("viewBox: '0 0 24 24'"));
  assert.ok(duotoneSrc.includes('strokeWidth = 2'));

  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Documents/RequiredDocumentsSection.tsx'),
    'utf8'
  );
  const confirmSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/forms/OrderSuccessConfirmation.tsx'),
    'utf8'
  );
  const evisaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ElectronicTouristVisa/ElectronicTouristVisaPage.tsx'),
    'utf8'
  );
  const preEligibilitySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/evisa/PreEligibilityModal.tsx'),
    'utf8'
  );
  const applyPageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/Apply/ApplyPage.tsx'),
    'utf8'
  );
  const consentSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/privacy/ConsentBanner.tsx'),
    'utf8'
  );
  const sectionSystemSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/layout/SectionSystem.tsx'),
    'utf8'
  );
  const resilientImgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/ResilientImage.tsx'),
    'utf8'
  );
  const errorBoundarySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/common/FirestoreErrorBoundary.tsx'),
    'utf8'
  );
  const floatingSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/common/FloatingWhatsApp.tsx'),
    'utf8'
  );

  const soonSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/common/ServiceComingSoon.tsx'),
    'utf8'
  );
  const navbarSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/navigation/Navbar.tsx'),
    'utf8'
  );
  const trustSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Hero/TrustSection.tsx'),
    'utf8'
  );

  assert.ok(docsSrc.includes('DocInfoDuotoneIcon'));
  assert.ok(confirmSrc.includes('NavArrowRtlDuotoneIcon') && confirmSrc.includes('<Button'));
  assert.ok(evisaSrc.includes('ServiceComingSoon'));
  assert.ok(
    soonSrc.includes('قريبًا مع نشكا') &&
      soonSrc.includes('نعمل على تطوير هذه الخدمة لنقدم لك تجربة أكثر سهولة وتميزًا.') &&
      soonSrc.includes('NavArrowRtlDuotoneIcon') &&
      soonSrc.includes('variant="primary"')
  );
  assert.equal(navbarSrc.includes('header_track_mobile'), false);
  assert.ok(navbarSrc.includes('mobile_drawer_track_application'));
  assert.ok(
    preEligibilitySrc.includes('NavWhatsappDuotoneIcon') &&
      preEligibilitySrc.includes('variant="premium"') &&
      preEligibilitySrc.includes('variant="secondary"')
  );
  assert.ok(
    applyPageSrc.includes('DocInfoDuotoneIcon') &&
      applyPageSrc.includes('VisaFingerprintDuotoneIcon')
  );
  assert.ok(
    consentSrc.includes('TrustShieldDuotoneIcon') &&
      consentSrc.includes('variant="secondary"') &&
      !consentSrc.includes('variant="outline"')
  );
  assert.ok(sectionSystemSrc.includes('NavChevronRightDuotoneIcon'));
  assert.ok(resilientImgSrc.includes('TravelCompassDuotoneIcon'));
  assert.ok(errorBoundarySrc.includes('NavRefreshDuotoneIcon'));
  assert.ok(floatingSrc.includes('NavWhatsappDuotoneIcon'));
  assert.equal(floatingSrc.includes('ابدأ المحادثة'), false);
  assert.equal(floatingSrc.includes('الأسئلة الشائعة'), false);
  assert.ok(floatingSrc.includes('floating_whatsapp_direct'));
  assert.ok(trustSrc.includes('nk-trust-pavilion'));
});

test('NASHKA SIGNATURE SHAPES & VISUAL JOURNEY (01-08) enforce hex-free travel arcs, shape tokens, Bento differentiation, and NavStarDuotoneIcon', () => {
  const shapesSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/NashkaSignatureShapes.tsx'),
    'utf8'
  );
  const designTokensCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const heroSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Hero/HeroSection.tsx'),
    'utf8'
  );
  const visaDetailsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/VisaDetails/VisaDetailsSection.tsx'),
    'utf8'
  );
  const benefitsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/VisaBenefitsSection.tsx'),
    'utf8'
  );
  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Documents/RequiredDocumentsSection.tsx'),
    'utf8'
  );
  const stepsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Steps/ApplicationStepsSection.tsx'),
    'utf8'
  );
  const pricingSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Pricing/PricingSection.tsx'),
    'utf8'
  );
  const testimonialsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Testimonials/TestimonialsSection.tsx'),
    'utf8'
  );
  const finalCtaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/CTA/FinalCtaSection.tsx'),
    'utf8'
  );

  // Hex-free & accessible SVG contract for Signature Shapes
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(shapesSrc), false, 'NashkaSignatureShapes.tsx must be hex-free');
  assert.ok(shapesSrc.includes('useId'));
  assert.ok(shapesSrc.includes('aria-hidden="true"'));
  for (const symbol of [
    'SignatureFlightArcBackdrop',
    'SignatureCornerOrbit',
    'SignatureDossierBridge',
    'SignatureQuoteMark',
    'SignatureWaypointDivider',
  ]) {
    assert.ok(shapesSrc.includes(symbol), `Missing signature shape ${symbol}`);
  }

  // Centralized Shape Tokens
  assert.ok(designTokensCss.includes('--nk-shape-arc-stroke:'));
  assert.ok(designTokensCss.includes('--nk-shape-arc-gold:'));
  assert.ok(designTokensCss.includes('--nk-notch-size: 14px;'));
  assert.ok(designTokensCss.includes('--nk-bento-radius:'));
  assert.equal(NASHKA_DESIGN_TOKENS.signatureShapes.notchSizePx, 14);

  // Section visual journey & Bento upgrades
  assert.ok(heroSrc.includes('SignatureFlightArcBackdrop'));
  assert.ok(visaDetailsSrc.includes('nk-visa-card--featured') && visaDetailsSrc.includes('SignatureCornerOrbit'));
  assert.ok(benefitsSrc.includes('benefit-tile--tinted') && benefitsSrc.includes('benefit-tile--gold'));
  assert.ok(docsSrc.includes('SignatureDossierBridge') && docsSrc.includes('SignatureCornerOrbit'));
  assert.ok(stepsSrc.includes('step-node--elevated') && stepsSrc.includes('SignatureCornerOrbit'));
  assert.ok(pricingSrc.includes('SignatureFlightArcBackdrop'));
  assert.ok(
    testimonialsSrc.includes('NavStarDuotoneIcon') &&
      testimonialsSrc.includes('SignatureQuoteMark') &&
      testimonialsSrc.includes('nk-testimonial-card--spotlight')
  );
  assert.equal(testimonialsSrc.includes('lucide-react'), false);
  assert.ok(finalCtaSrc.includes('SignatureFlightArcBackdrop'));

  for (const cssRule of [
    '.nk-sig-arc',
    '.nk-sig-orbit',
    '.nk-sig-bridge',
    '.nk-visa-card--featured',
    '.benefit-tile--tinted',
    '.step-node--elevated',
    '.nk-testimonial-card--spotlight',
  ]) {
    assert.ok(indexCss.includes(cssRule), `Missing signature CSS rule ${cssRule}`);
  }
});




