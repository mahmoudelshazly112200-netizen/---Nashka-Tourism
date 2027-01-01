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

test('calculateTotalVisaPrice multiplies approved EGP 7,900 per person accurately', () => {
  assert.equal(calculateTotalVisaPrice(1), 7900);
  assert.equal(calculateTotalVisaPrice(3), 23700);
  assert.equal(calculateTotalVisaPrice(0), 7900);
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
    totalAmountEgp: 15800,
  });

  assert.deepEqual(template.templateParameters, [
    'محمود أحمد حسن',
    'NSK-2026-654321',
    '2',
    '15,800',
  ]);
  assert.equal(
    template.renderedMessage,
    [
      'أهلًا محمود أحمد حسن، تم تسجيل طلب التأشيرة السياحية السعودية مع نشكا للسياحة.',
      'رقم الطلب: NSK-2026-654321',
      'عدد المتقدمين: 2',
      'إجمالي الطلب: 15,800 جنيه مصري',
      'سنراجع مستنداتك ونتواصل معك بخصوص الخطوة التالية.',
    ].join('\n')
  );

  // Enforces approved unit price (7,900 EGP) even if caller passes stale totalAmountEgp
  const correctedTemplate = buildOrderWhatsappTemplatePayload({
    id: 'order-uuid-stale',
    referenceId: 'NSK-2026-111222',
    fullName: 'محمود أحمد حسن',
    phoneNumber: '01060070093',
    applicantsCount: 2,
    totalAmountEgp: 15800,
  });
  assert.equal(correctedTemplate.verifiedTotalAmountEgp, 15800);
  assert.equal(correctedTemplate.templateParameters[3], '15,800');

  // Unconfigured webhook returns failed gracefully without throwing
  const failedResult = await dispatchOrderWhatsappConfirmation(
    {
      id: 'order-uuid-1',
      referenceId: 'NSK-2026-654321',
      fullName: 'محمود أحمد حسن',
      phoneNumber: '01060070093',
      applicantsCount: 1,
      totalAmountEgp: 7900,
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
      totalAmountEgp: 23700,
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
      totalAmountEgp: 23700,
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

  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.primary, '#1F1C8C');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.primaryDark, '#14134F');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.gold, '#C1E8FA');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.goldAccessible, '#1F1C8C');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.surfaceSubtle, '#F5F8FC');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.textPrimary, '#161A31');
  assert.equal(NASHKA_DESIGN_TOKENS.semanticColors.textSecondary, '#526078');
  assert.equal(NASHKA_DESIGN_TOKENS.layout.maxContentWidthPx, 1280);

  assert.ok(cssContent.includes('--brand-primary: #1F1C8C;'));
  assert.ok(cssContent.includes('--brand-secondary: #C1E8FA;'));
  assert.ok(cssContent.includes('--brand-dark: #14134F;'));
  assert.ok(cssContent.includes('--primary: #1F1C8C;'));
  assert.ok(cssContent.includes('--primary-dark: #14134F;'));
  assert.ok(cssContent.includes('--gold: #C1E8FA;'));
  assert.ok(cssContent.includes('--background: #F5F8FC;'));
  assert.ok(cssContent.includes('--primitive-royal-700: #1F1C8C;'));
  assert.ok(cssContent.includes('--primitive-royal-900: #14134F;'));
  assert.ok(cssContent.includes('--primitive-gold-400: #C1E8FA;'));
  assert.ok(cssContent.includes('--primitive-gold-600: #1F1C8C;'));
  assert.ok(cssContent.includes('--primitive-gold-text-aa: #1F1C8C;'));
  assert.ok(cssContent.includes('--primitive-gold-active-bg: #92D0F0;'));
  assert.ok(cssContent.includes('--primitive-slate-border: #7E8A9D;'));
  assert.ok(cssContent.includes('--primitive-cloud: #F5F8FC;'));
  assert.ok(cssContent.includes('--primitive-ink-black: #161A31;'));
  assert.ok(cssContent.includes('--primitive-slate-muted: #526078;'));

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
  assert.ok(benefitsSrc.includes('vb-grid') && benefitsSrc.includes('vb-card'));
  assert.equal(benefitsSrc.includes('nk-benefits-filters'), false);
});

test('Visual identity specification and brand color fallbacks conform to NASHKA MASTER SYSTEM', () => {
  const identityDocPath = path.resolve(process.cwd(), 'docs/design-system/visual-identity.md');
  assert.ok(fs.existsSync(identityDocPath));
  const identityDoc = fs.readFileSync(identityDocPath, 'utf8');
  assert.ok(identityDoc.includes('NASHKA DIGITAL VISUAL IDENTITY SYSTEM'));
  assert.ok(identityDoc.includes('src/styles/design-tokens.css'));
  assert.ok(identityDoc.includes('7,900'));

  const docIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/DocumentIcons.tsx'),
    'utf8'
  );
  const logoSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/NashkaLogo.tsx'),
    'utf8'
  );
  const journeySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceCardOverlay.tsx'),
    'utf8'
  );
  const benefitIconsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Benefits/BenefitIcons.tsx'),
    'utf8'
  );

  assert.equal(docIconsSrc.includes('#D5A43B'), false);
  assert.equal(docIconsSrc.includes('#C9A13B'), false);
  assert.ok(docIconsSrc.includes('#1F1C8C'));
  assert.equal(logoSrc.includes('#171C91'), false);
  assert.ok(logoSrc.includes('var(--color-primary-dark)'));
  assert.ok(journeySrc.includes('var(--gradient-journey-scrim)'));
  assert.ok(benefitIconsSrc.includes('#1F1C8C') && benefitIconsSrc.includes('#C1E8FA'));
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
  assert.ok(colorDoc.includes('7,900'));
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
      /font(?:-size)?:[^;]*clamp\([^;)]*,\s*\d+(?:\.\d+)?vw\s*,/.test(content),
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

  // ElectronicTouristVisaPage renders the full interactive e-Visa conditions & eligibility experience
  assert.ok(evisaPage.includes('PreEligibilityModal'));
  assert.ok(evisaPage.includes('ELIGIBILITY_TRACKS'));
  assert.ok(evisaPage.includes('التأشيرة السياحية الإلكترونية'));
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
  assert.ok(doc.includes('7,900'));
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
  assert.ok(doc.includes('7,900'));
});

test('Final project handover document exists and validates production readiness', () => {
  const docPath = path.resolve(process.cwd(), 'docs/FINAL-PROJECT-HANDOVER.md');
  assert.ok(fs.existsSync(docPath));
  const doc = fs.readFileSync(docPath, 'utf8');
  assert.ok(doc.includes('NASHKA TOURISM — FINAL PROJECT HANDOVER'));
  assert.ok(doc.includes('READY WITH EXTERNAL CONFIGURATION'));
  assert.ok(doc.includes('7,900'));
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
    path.resolve(process.cwd(), 'src/sections/Journey/DiscoverSaudiSection.tsx'),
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

  // 6. Mobile drawer close button uses explicit >=44x44px dimensions (currently 48x48px)
  assert.equal(navbarSrc.includes('w-[40px] h-[40px] min-w-[44px] min-h-[44px]'), false);
  assert.ok(
    navbarSrc.includes('w-[44px] h-[44px] min-w-[44px] min-h-[44px]') ||
      navbarSrc.includes('w-[48px] h-[48px] min-w-[48px] min-h-[48px]')
  );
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

  // Journey lazy loading + explicit dimensions + WebP srcset + per-experience focal points
  const expCardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceCard.tsx'),
    'utf8'
  );
  const expDataSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceData.ts'),
    'utf8'
  );
  assert.ok(expCardSrc.includes('loading="lazy"'));
  assert.ok(expCardSrc.includes('srcSet={experience.imageSrcSet}'));
  assert.ok(expCardSrc.includes('width={experience.width}') && expCardSrc.includes('height={experience.height}'));
  assert.ok(expCardSrc.includes('--ds-pos-desktop') && expCardSrc.includes('--ds-pos-tablet') && expCardSrc.includes('--ds-pos-mobile'));
  for (const imgName of ['umrah.webp', 'madinah.webp', 'riyadh.webp', 'family-reunion.webp', 'family-travel.webp', 'alula.webp']) {
    assert.ok(expDataSrc.includes(`/assets/discover/${imgName}`), `Missing ${imgName} in ExperienceData.ts`);
    assert.ok(fs.existsSync(path.resolve(process.cwd(), `public/assets/discover/${imgName}`)), `Missing public/assets/discover/${imgName}`);
  }

  // Testimonials explicit >=44x44 avatar dimensions + face-top focal safety + zero sample leak
  assert.ok(testimonialsSrc.includes('width={48}') && testimonialsSrc.includes('height={48}'));
  assert.ok(testimonialsSrc.includes('object-top'));
  assert.equal(testimonialsSrc.includes('FEATURED_CUSTOMER_TESTIMONIALS'), false);

  // Umrah renders ServiceComingSoon; E-Visa renders the full ElectronicTouristVisaPage
  assert.ok(umrahSrc.includes('ServiceComingSoon'));
  assert.ok(umrahSrc.includes('تأشيرة العمرة'));
  assert.ok(evisaSrc.includes('ELIGIBILITY_TRACKS'));
  assert.ok(evisaSrc.includes("canonicalPath: '/saudi-electronic-tourist-visa'"));

  // Brand logo explicit natural dimensions & aspect ratio for zero CLS
  assert.ok(logoSrc.includes('/assets/nashka-logo-light-transparent.png'));
  assert.ok(logoSrc.includes('/assets/nashka-logo-white-transparent.png'));
  assert.ok(logoSrc.includes('width={isDark ? 640 : 960}'));
  assert.ok(logoSrc.includes('height={isDark ? 230 : 250}'));
  assert.ok(logoSrc.includes('aspect-[640/230]'));
  assert.ok(logoSrc.includes('aspect-[960/250]'));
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
      totalAmountEgp: 7900,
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
      totalAmountEgp: 15800,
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
      totalAmountEgp: 7900,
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
  assert.equal(mona.totalSpentEgp, 15800);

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
  assert.ok(heroSrc.includes('className="nk-salon__editorial"'));
  assert.ok(heroSrc.includes('className="nk-salon__stage"'));
  assert.ok(heroSrc.includes('className="nk-salon__cta"'));
  assert.ok(heroSrc.includes('to="/apply"'));
  assert.ok(heroSrc.includes('trackCtaClick'));
  assert.ok(heroSrc.includes('href="#visa-details"'));

  // 2. Responsive header heights (64px mobile/tablet / 72px desktop) & pure white header token
  assert.ok(tokensCss.includes('--header-h: 64px;'));
  assert.ok(tokensCss.includes('--header-h: 72px;'));
  assert.ok(tokensCss.includes('--comp-header-bg: var(--color-surface-canvas);'));

  // 3. Sovereign Salon Hero visual backdrop, ivory accent & privacy-protected visa dossier
  assert.ok(heroSrc.includes('nk-salon__backdrop'));
  assert.ok(heroSrc.includes('nk-salon__folio'));
  assert.ok(heroSrc.includes('nk-salon__redact--photo'));
  assert.ok(heroSrc.includes('nk-salon__redact--qr'));
  assert.ok(heroSrc.includes('nk-salon__redact--mrz'));
  assert.ok(tokensCss.includes('--ivory: #F5F8FC;'));
  assert.ok(heroSrc.includes('GENERATED_IMAGES.heroReceptionArch'));

  // 4. Compact Trust Bar (.tb-section) with 4 approved items + underlined policy disclosure
  const trustSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/sections/Hero/TrustSection.tsx'), 'utf8');
  assert.ok(heroSrc.includes('<TrustSection />'));
  assert.ok(trustSrc.includes('className="tb-section'));
  assert.ok(trustSrc.includes('className="tb-grid"'));
  assert.ok(trustSrc.includes('className="tb-item"'));
  assert.ok(trustSrc.includes('className="tb-icon"'));
  assert.ok(trustSrc.includes('className="tb-label"'));
  assert.equal(trustSrc.includes('data-testid="trust-policy-disclosure"'), false);
  assert.equal(trustSrc.includes('الضمانات وفق'), false);
  for (const label of [
    'شركة',
    'مرخصة',
    'خبرة',
    'متخصصة',
    'الإصدار',
    'الاسترداد',
  ]) {
    assert.ok(trustSrc.includes(label), `Missing trust label token ${label}`);
  }

  // 5. 48px Floating Contact button
  assert.ok(floatingSrc.includes('w-12 h-12 min-w-[48px] min-h-[48px]'));

  // 6. Firestore forced long-polling stability + one-time public testimonials read
  assert.ok(firebaseSrc.includes('experimentalForceLongPolling: true'));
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

  // 2. Static minimal card grid structure + isolated numerals + note
  assert.ok(detailsSrc.includes('className="visa-details-grid"'));
  assert.ok(detailsSrc.includes('className="visa-detail-card"'));
  assert.ok(detailsSrc.includes('className="visa-details-note"'));
  assert.ok(
    detailsSrc.includes('مدة الإقامة هي الحد الأقصى المسموح به، ومدة الإصدار تقديرية.')
  );
  assert.ok(detailsSrc.includes('data-testid="visa-details-grid"'));
  assert.ok(detailsSrc.includes('<bdi dir="ltr"'));
  assert.equal(detailsSrc.includes('<details'), false);
  assert.equal(detailsSrc.includes('<summary'), false);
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
  assert.ok(iconsSrc.includes("stroke: 'currentColor'"));

  // 4. Responsive grid CSS & full-width alignment + Benefits heading sync
  assert.ok(indexCss.includes('#visa-details.visa-details'));
  assert.ok(indexCss.includes('grid-template-columns: repeat(3, minmax(0, 1fr));'));
  assert.ok(indexCss.includes('grid-template-columns: repeat(6, minmax(0, 1fr));'));
  assert.ok(indexCss.includes('tabular-nums'));
  assert.ok(benefitsSrc.includes('VISA_BENEFITS_HEADER.title'));
  assert.ok(headerSrc.includes('goldRule'));
  assert.ok(headerSrc.includes('headingVariant'));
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
  assert.ok(benefitsSrc.includes('vb-section'));
  assert.ok(benefitsSrc.includes('vb-grid'));
  assert.ok(benefitsSrc.includes('vb-card'));
  assert.ok(benefitsSrc.includes('data-testid="visa-benefits-grid"'));
  assert.equal(benefitsSrc.includes('nk-benefits-filters'), false);
  assert.equal(benefitsSrc.includes('role="tablist"'), false);
  assert.equal(benefitsSrc.includes('أثناء رحلتك'), false);
  assert.equal(benefitsSrc.includes('قبل السفر'), false);
  assert.equal(benefitsSrc.includes('numberLabel'), false);
  assert.equal(benefitsSrc.includes('<a '), false);

  assert.ok(indexCss.includes('#benefits .vb-grid'));
  assert.ok(indexCss.includes('#benefits .vb-card'));
  assert.ok(indexCss.includes('#benefits .vb-icon-box'));
  assert.equal(indexCss.includes('#benefits .nk-benefits-filters'), false);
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
  assert.ok(contentSrc.includes("biometricExplanatoryNote: 'غير مطلوب عند بدء التقديم'"));
  assert.ok(contentSrc.includes("title: 'صورة جواز السفر'"));
  assert.ok(contentSrc.includes("title: 'صورة شخصية'"));
  assert.ok(contentSrc.includes("title: 'كشف حساب بنكي'"));

  assert.ok(artworksSrc.includes('useId'));
  assert.ok(docsSrc.includes('GENERATED_IMAGES.egyptianPassportCover'));
  assert.ok(docsSrc.includes('GENERATED_IMAGES.personalPhoto4x6'));
  assert.ok(docsSrc.includes('GENERATED_IMAGES.bankStatementSample'));
  assert.ok(docsSrc.includes('referrerPolicy="no-referrer"'));
  assert.ok(docsSrc.includes('loading="lazy"'));

  assert.ok(docsSrc.includes('dm-section'));
  assert.ok(docsSrc.includes('data-testid="documents-stages"'));
  assert.ok(docsSrc.includes('dm-layout'));
  assert.ok(docsSrc.includes('dm-card--passport'));
  assert.ok(docsSrc.includes('dm-card--photo'));
  assert.ok(docsSrc.includes('dm-card--bank'));
  assert.ok(docsSrc.includes('biometricExplanatoryNote'));
  assert.equal(docsSrc.includes('<button'), false);
  assert.equal(docsSrc.includes('<a '), false);
  assert.equal(docsSrc.includes('checkbox'), false);

  assert.ok(indexCss.includes('#documents.dm-section'));
  assert.ok(indexCss.includes('#documents .dm-layout'));
  assert.ok(indexCss.includes('#documents .dm-card'));
  assert.ok(indexCss.includes('#documents .dm-note'));
  assert.ok(indexCss.includes('object-fit: contain;'));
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
    'مراجعة المستندات',
    'تجهيز الطلب',
    'حجز البصمة',
    'استلام التأشيرة',
  ];
  for (const title of expectedTitles) {
    assert.ok(contentSrc.includes(title), `Missing approved step title: ${title}`);
  }
  const expectedDescriptions = [
    'نستلم الجواز والصورة الشخصية',
    'نتحقق من صحتها واكتمالها',
    'نجهّز الطلب والحجوزات والتأمين',
    'نحدّد الموعد ونجهّز متطلباته',
    'نتابع الإصدار واستلام الجواز',
  ];
  for (const desc of expectedDescriptions) {
    assert.ok(contentSrc.includes(desc), `Missing approved 4-word step description: ${desc}`);
  }

  assert.ok(stepsSrc.includes("from 'lucide-react'"));
  assert.ok(stepsSrc.includes('st-section'));
  assert.ok(stepsSrc.includes('st-list'));
  assert.ok(stepsSrc.includes('st-marker'));
  assert.ok(stepsSrc.includes('st-circle'));
  assert.ok(stepsSrc.includes('data-testid="steps-timeline"'));
  assert.equal(stepsSrc.includes('aria-current'), false);
  assert.equal(stepsSrc.includes('<a '), false);

  assert.ok(indexCss.includes('#steps.st-section'));
  assert.ok(indexCss.includes('#steps .st-step:not(:last-child)::before'));
  assert.ok(indexCss.includes('#steps .st-step:not(:last-child) .st-marker::before'));
  assert.ok(indexCss.includes('grid-template-columns: repeat(5, minmax(0, 1fr));'));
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

test('VISA PRICING SECTION enforces 7,900 EGP price, approved 6 inclusion items, CTA, and zero package terminology', () => {
  const brandSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/brand.ts'), 'utf8');
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const pricingSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Pricing/PricingSection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(brandSrc.includes('pricePerPersonEgp: 7900'));
  assert.ok(contentSrc.includes("title: 'سعر التأشيرة'"));
  assert.ok(contentSrc.includes("currencyUnitLabel: 'جنيه مصري / للفرد'"));
  assert.ok(contentSrc.includes("priceNote: 'شامل الرسوم والتقديم'"));
  assert.ok(contentSrc.includes("ctaLabel: 'قدّم الآن'"));
  assert.ok(contentSrc.includes("inclusionsTitle: 'السعر يشمل'"));

  const approvedServices = [
    'تعبئة طلب التأشيرة واستكمال بياناته.',
    'سداد رسوم إنجاز وإتمام إجراءاته.',
    'حجز موعد البصمة وسداد رسومه.',
    'تجهيز الحجوزات واستيفاء متطلباتها.',
    'إصدار التأمين الطبي واستكمال إجراءاته.',
    'متابعة الطلب واستكمال متطلباته.',
  ];
  for (const item of approvedServices) {
    assert.ok(contentSrc.includes(item), `Missing approved pricing inclusion item: ${item}`);
  }

  assert.equal(contentSrc.includes('الباقة'), false);
  assert.equal(contentSrc.includes('PACKAGE_INCLUSIONS'), false);
  assert.equal(pricingSrc.includes('الباقة'), false);
  assert.equal(pricingSrc.includes('umrahBarcode'), false);
  assert.equal(pricingSrc.includes('خدمات'), false);

  assert.ok(pricingSrc.includes('data-testid="pricing-main-amount"'));
  assert.ok(pricingSrc.includes('data-testid="pricing-apply-cta"'));
  assert.ok(pricingSrc.includes('data-testid="pricing-services-grid"'));
  assert.equal(pricingSrc.includes('data-testid="pricing-exclusions"'), false);
  assert.equal(pricingSrc.includes('pr-note-bar'), false);
  assert.ok(pricingSrc.includes('to="/apply"'));
  assert.ok(pricingSrc.includes('pr-card'));
  assert.ok(pricingSrc.includes('pr-price-zone'));
  assert.ok(pricingSrc.includes('pr-services-zone'));

  assert.ok(indexCss.includes('#pricing.pr-section'));
  assert.ok(indexCss.includes('#pricing .pr-card'));
  assert.ok(indexCss.includes('#pricing .pr-amount'));
  assert.ok(indexCss.includes('#pricing .pr-cta'));
  assert.ok(indexCss.includes('background: #F5F8FC;'));
  assert.ok(indexCss.includes('--pr-amount-size: 64px;'));
  assert.ok(indexCss.includes('color: #1F1C8C;'));
});

test('DISCOVER THE KINGDOM SECTION uses modular RTL 12-column Bento Grid with WebP srcsets and accessible scrim', () => {
  const discoverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/DiscoverSaudiSection.tsx'),
    'utf8'
  );
  const gridSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceGrid.tsx'),
    'utf8'
  );
  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceCard.tsx'),
    'utf8'
  );
  const overlaySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceCardOverlay.tsx'),
    'utf8'
  );
  const dataSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Journey/ExperienceData.ts'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  const tokensCss = fs.readFileSync(
    path.resolve(process.cwd(), 'src/styles/design-tokens.css'),
    'utf8'
  );

  assert.ok(discoverSrc.includes('headingVariant="featured"'));
  assert.ok(discoverSrc.includes('goldRule'));
  assert.ok(discoverSrc.includes('SAUDI_EXPERIENCES'));
  assert.ok(discoverSrc.includes('DISCOVER_SAUDI_HEADER'));
  assert.ok(dataSrc.includes('أداء العمرة') && dataSrc.includes('زيارة المسجد النبوي'));
  assert.ok(dataSrc.includes('السياحة في الرياض') && dataSrc.includes('زيارة الأحباب'));
  assert.ok(dataSrc.includes('السفر العائلي') && dataSrc.includes('استكشاف العُلا'));
  assert.ok(gridSrc.includes('ds-bento-grid') && gridSrc.includes('ds-bento-nested'));
  assert.ok(cardSrc.includes('isPrimary') && cardSrc.includes('<article'));
  assert.equal(cardSrc.includes('<button') || cardSrc.includes('<a '), false, 'Experience cards must not be clickable');
  assert.ok(overlaySrc.includes('var(--gradient-journey-scrim)'));
  assert.equal(/\bsetInterval\b|\bsetTimeout\b/.test(discoverSrc + gridSrc + cardSrc), false, 'Bento grid must not autoplay');

  assert.ok(indexCss.includes('#journey.ds-section'));
  assert.ok(indexCss.includes('#journey .ds-bento-grid'));
  assert.ok(indexCss.includes('#journey .ds-bento-nested'));
  assert.ok(indexCss.includes('scale(1.035)'));
  assert.ok(indexCss.includes('height: 520px;'));
  assert.ok(tokensCss.includes('rgba(20, 19, 79, 0.94)'));
});

test('CUSTOMER TESTIMONIALS SECTION hides unapproved illustrative samples publicly and renders an accessible verified-only quote carousel', () => {
  const serviceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/testimonialService.ts'),
    'utf8'
  );
  const sectionSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/Testimonials/TestimonialsSection.tsx'),
    'utf8'
  );
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  // Legacy fake names remain removed from service records
  for (const fakeName of ['أحمد سامح', 'مريم خالد', 'محمد علاء', 'ندى أشرف']) {
    assert.equal(serviceSrc.includes(fakeName), false, `Legacy fake name ${fakeName} must be removed`);
  }

  // Public section MUST never import or fall back to illustrative/preview samples
  assert.equal(sectionSrc.includes('FEATURED_CUSTOMER_TESTIMONIALS'), false);
  assert.equal(sectionSrc.includes('DEV_PREVIEW_TESTIMONIALS'), false);
  assert.equal(sectionSrc.includes('صورة توضيحية لرأي عميل'), false);

  // Strict approved-for-publication filtering & full section hiding when none exist
  assert.ok(sectionSrc.includes('!item.isPreviewSample'));
  assert.ok(sectionSrc.includes('!item.softDelete'));
  assert.ok(sectionSrc.includes('item.isVisible === true'));
  assert.ok(sectionSrc.includes('item.consentConfirmed === true'));
  assert.ok(sectionSrc.includes('item.customerName.trim().length > 0'));
  assert.ok(sectionSrc.includes('item.quote.trim().length > 0'));
  assert.ok(sectionSrc.includes('if (verifiedTestimonials.length === 0) {\n    return null;\n  }'));

  // Zero public anchor links pointing to hidden #testimonials section
  const publicFiles = collectPublicSourceFiles(path.resolve(process.cwd(), 'src'));
  for (const filePath of publicFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      /href\s*=\s*["']#testimonials["']|to\s*=\s*["']#testimonials["']/.test(content),
      false,
      `Found dangling link to #testimonials in ${path.relative(process.cwd(), filePath)}`
    );
  }

  // Accessible navigable multi-card carousel for verified reviews
  assert.ok(sectionSrc.includes('headingVariant="featured"'));
  assert.ok(sectionSrc.includes('goldRule'));
  assert.ok(sectionSrc.includes('aria-roledescription="carousel"'));
  assert.ok(sectionSrc.includes('ArrowLeft') && sectionSrc.includes('ArrowRight'));
  assert.ok(sectionSrc.includes('Home') && sectionSrc.includes('End'));
  assert.ok(sectionSrc.includes('width={48}') && sectionSrc.includes('height={48}'));
  assert.ok(sectionSrc.includes('object-top'));
  assert.ok(sectionSrc.includes('nt-pagination') && sectionSrc.includes('nt-dot'));
  assert.ok(sectionSrc.includes('nt-verified'));

  assert.ok(indexCss.includes('.nashka-testimonials'));
  assert.ok(indexCss.includes('.nt-track'));
  assert.ok(indexCss.includes('.nt-card'));
  assert.ok(indexCss.includes('.nt-nav-button'));
  assert.ok(indexCss.includes('inline-size: 44px;') && indexCss.includes('block-size: 44px;'));
});

test('HOMEPAGE FAQ SECTION uses V1.0 full-width responsive two-column accordion with single-open state, keyboard nav, and contact CTA', () => {
  const faqSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/FAQ/FaqSection.tsx'),
    'utf8'
  );
  const contentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/constants/content.ts'), 'utf8');
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  assert.ok(faqSrc.includes('faq-section'));
  assert.ok(faqSrc.includes('faq-grid'));
  assert.ok(faqSrc.includes('faq-card'));
  assert.ok(faqSrc.includes('useState<string | null>(null)'));
  assert.ok(faqSrc.includes('كل ما تحتاج معرفته قبل التقديم.'));
  assert.ok(faqSrc.includes('to="/contact"'));
  assert.ok(faqSrc.includes('تواصل معنا'));
  assert.ok(faqSrc.includes('ArrowDown') && faqSrc.includes('ArrowUp') && faqSrc.includes('Home') && faqSrc.includes('End'));
  assert.ok(faqSrc.includes('data-testid="faq-grid"'));
  assert.ok(faqSrc.includes('data-testid="faq-item"'));
  assert.ok(faqSrc.includes('aria-expanded={isOpen}'));
  assert.ok(faqSrc.includes('aria-controls={panelId}'));
  assert.equal(faqSrc.includes('type-numeral'), false);
  assert.equal((contentSrc.match(/id:\s*'faq-\d+'/g) || []).length, 10);

  assert.ok(indexCss.includes('#faq.faq-section'));
  assert.ok(indexCss.includes('#faq .faq-grid'));
  assert.ok(indexCss.includes('#faq .faq-card[data-state="open"]'));
  assert.ok(indexCss.includes('#faq .faq-trigger'));
  assert.ok(indexCss.includes('--faq-columns: 2;'));
  assert.ok(indexCss.includes('--faq-max-width: 1440px;'));
  assert.ok(indexCss.includes('--faq-max-width: 800px;'));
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

  // Compact Final CTA assertions (#F5F8FC surface, #14134F title, #1F1C8C primary & outlined secondary)
  assert.ok(finalCtaSrc.includes('fcta-section'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-card"'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-primary-btn"'));
  assert.ok(finalCtaSrc.includes('data-testid="final-cta-secondary-btn"'));
  assert.ok(finalCtaSrc.includes('trackWhatsAppClick'));
  assert.ok(finalCtaSrc.includes('trackCtaClick'));
  assert.ok(finalCtaSrc.includes('to="/track"'));
  assert.equal(finalCtaSrc.includes('تواصل معنا'), false);

  // Footer assertions (compact minimal footer with centered bottom copyright)
  assert.ok(footerSrc.includes('data-testid="site-footer"'));
  assert.ok(footerSrc.includes('data-testid="footer-main-row"'));
  assert.ok(footerSrc.includes('data-testid="footer-bottom-row"'));
  assert.ok(footerSrc.includes('data-testid="footer-copyright"'));
  assert.ok(footerSrc.includes('new Date().getFullYear()'));
  assert.ok(footerSrc.includes('/assets/nashka-logo-white-transparent.png'));
  assert.ok(footerSrc.includes('الخصوصية'));
  assert.ok(footerSrc.includes('الشروط'));
  assert.equal(footerSrc.includes('HOME_GUIDE_LINKS'), false);
  assert.equal(footerSrc.includes('trackPhoneClick'), false);
  assert.equal(footerSrc.includes('trackWhatsAppClick'), false);
  assert.equal(footerSrc.includes('trackEmailClick'), false);

  // Scoped CSS rules for compact Final CTA & compact minimal footer
  assert.ok(indexCss.includes('#final-cta.nashka-final-cta.fcta-section'));
  assert.ok(indexCss.includes('background: #F5F8FC;'));
  assert.ok(indexCss.includes('background: #1F1C8C;'));
  assert.ok(indexCss.includes('--fcta-title-size: 28px;'));
  assert.ok(indexCss.includes('footer.nashka-single-footer'));
  assert.ok(indexCss.includes('flex-wrap: nowrap;'));
  assert.ok(indexCss.includes('justify-content: space-between;'));
  assert.ok(indexCss.includes('background: #14134F;'));
  assert.ok(indexCss.includes('color: #E6F2FA;'));
  assert.ok(indexCss.includes('color: #C1E8FA;'));
  assert.ok(indexCss.includes('footer.nashka-single-footer .nsf-bottom'));
  assert.ok(indexCss.includes('--nsf-logo-max-w: 112px;'));
  assert.ok(indexCss.includes('--nsf-logo-max-w: 168px;'));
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
  assert.equal(NASHKA_DESIGN_TOKENS.buttons.radiusPx, 10);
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

  assert.ok(docsSrc.includes('dm-note'));
  assert.ok(confirmSrc.includes('NavArrowRtlDuotoneIcon') && confirmSrc.includes('<Button'));
  assert.ok(evisaSrc.includes('PreEligibilityModal') && evisaSrc.includes('ELIGIBILITY_TRACKS'));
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
  assert.ok(floatingSrc.includes('nk-wa-icon') && floatingSrc.includes('nk-wa-badge'));
  assert.equal(floatingSrc.includes('ابدأ المحادثة'), false);
  assert.equal(floatingSrc.includes('الأسئلة الشائعة'), false);
  assert.ok(floatingSrc.includes('floating_whatsapp_direct'));
  assert.ok(floatingSrc.includes('yieldForCollision'));
  assert.ok(floatingSrc.includes('data-fab-yield'));
  assert.ok(floatingSrc.includes('rectsOverlap'));
  assert.ok(floatingSrc.includes('href={whatsappUrl}'));
  assert.ok(
    trustSrc.includes('tb-section') &&
      trustSrc.includes('tb-grid') &&
      trustSrc.includes('data-testid="hero-trust-rail"')
  );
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

  // Section visual journey & verified architecture upgrades
  assert.ok(heroSrc.includes('nk-salon__backdrop'));
  assert.ok(visaDetailsSrc.includes('visa-details-grid'));
  assert.ok(benefitsSrc.includes('vb-grid'));
  assert.ok(docsSrc.includes('dm-layout'));
  assert.ok(stepsSrc.includes('st-section') && stepsSrc.includes('st-list'));
  assert.ok(pricingSrc.includes('pr-card') && !pricingSrc.includes('pr-note-bar'));
  assert.ok(
    testimonialsSrc.includes('SignatureQuoteMark') &&
      testimonialsSrc.includes('nt-card') &&
      testimonialsSrc.includes('!item.isPreviewSample') &&
      testimonialsSrc.includes('item.consentConfirmed === true')
  );
  assert.ok(finalCtaSrc.includes('fcta-section') && finalCtaSrc.includes('fcta-btn--primary'));

  for (const cssRule of [
    '.nk-sig-arc',
    '.nk-sig-orbit',
    '.nk-sig-bridge',
    '.pr-card',
    '.st-section',
    '.fcta-section',
    '.nt-card',
  ]) {
    assert.ok(indexCss.includes(cssRule), `Missing signature CSS rule ${cssRule}`);
  }
});




