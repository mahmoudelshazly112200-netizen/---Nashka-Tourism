import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTrackingConfigurationSummary,
  isValidGa4MeasurementId,
  isValidGtmContainerId,
  isValidMetaPixelId,
  TRACKING_CONFIG,
} from './config';
import {
  acceptAllConsent,
  getConsentState,
  isCategoryAllowed,
  rejectOptionalConsent,
  resetConsentState,
  saveCustomConsent,
} from './consentManager';
import { GA4_EVENT_NAME_MAP, generateTrackingEventId } from './events';
import {
  resetAnalyticsServiceForTesting,
  trackAnalyticsEvent,
} from './analyticsService';
import { isLikelyPiiString, sanitizeTrackingParams, sanitizeUtmValue } from './piiGuard';
import {
  buildFbcFromFbclid,
  captureLandingAttribution,
  getAttributionSnapshot,
  parseUtmTouchFromUrl,
  resetAttributionMemoryForTesting,
} from './utmAttribution';
import {
  buildMetaCapiRequestBody,
  isSupportedCapiEvent,
  sanitizeServerCustomData,
  sha256Normalized,
} from '../../server/metaCapi';

test('TRACKING_CONFIG has zero hardcoded Pixel/GA4/GTM secrets and validates ID formats', () => {
  assert.equal(TRACKING_CONFIG.META_PIXEL_ID, '');
  assert.equal(TRACKING_CONFIG.GA4_MEASUREMENT_ID, '');
  assert.equal(TRACKING_CONFIG.GTM_CONTAINER_ID, '');
  assert.equal(TRACKING_CONFIG.TRACKING_ENABLED, true);
  assert.equal(TRACKING_CONFIG.GA4_ENABLED, true);
  assert.equal(TRACKING_CONFIG.CONSENT_REQUIRED, true);

  const summary = getTrackingConfigurationSummary();
  assert.equal(summary.metaPixelConfigured, false);
  assert.equal(summary.ga4Enabled, true);
  assert.equal(summary.ga4Configured, false);
  assert.equal(summary.gtmConfigured, false);

  assert.equal(isValidMetaPixelId('571071882231100'), true);
  assert.equal(isValidMetaPixelId('abc'), false);
  assert.equal(isValidGa4MeasurementId('G-ABCD1234EF'), true);
  assert.equal(isValidGa4MeasurementId('GTM-KHR6FWM8'), false);
  assert.equal(isValidGa4MeasurementId('UA-12345-1'), false);
  assert.equal(isValidGtmContainerId('GTM-KHR6FWM8'), true);
  assert.equal(isValidGtmContainerId('INVALID'), false);

  assert.equal(GA4_EVENT_NAME_MAP.PageView, 'page_view');
  assert.equal(GA4_EVENT_NAME_MAP.ViewContent, 'view_content');
  assert.equal(GA4_EVENT_NAME_MAP.FormStart, 'form_start');
  assert.equal(GA4_EVENT_NAME_MAP.FormSubmitAttempt, 'form_submit_attempt');
  assert.equal(GA4_EVENT_NAME_MAP.FormError, 'form_error');
  assert.equal(GA4_EVENT_NAME_MAP.Lead, 'generate_lead');
  assert.equal(GA4_EVENT_NAME_MAP.WhatsAppClick, 'whatsapp_click');
  assert.equal(GA4_EVENT_NAME_MAP.PhoneClick, 'phone_click');
  assert.equal(GA4_EVENT_NAME_MAP.CTA_Click, 'cta_click');
});

test('piiGuard strips all sensitive applicant fields and detects email/phone/reference patterns', () => {
  assert.equal(isLikelyPiiString('customer@example.com'), true);
  assert.equal(isLikelyPiiString('01060450450'), true);
  assert.equal(isLikelyPiiString('+20 106 045 0450'), true);
  assert.equal(isLikelyPiiString('NSK-2026-123456'), true);
  assert.equal(isLikelyPiiString('data:image/jpeg;base64,AAAA'), true);
  assert.equal(isLikelyPiiString('hero_start_visa_application'), false);

  const sanitized = sanitizeTrackingParams({
    content_name: 'Saudi Tourist Visa Application',
    value: 9500,
    currency: 'EGP',
    num_items: 1,
    button_name: 'hero_start_visa_application',
    // Sensitive / banned fields that MUST be removed
    fullName: 'محمد أحمد علي',
    phoneNumber: '01012345678',
    email: 'test@example.com',
    referenceId: 'NSK-2026-654321',
    passportDocument: 'passport.pdf',
    explanatoryNotes: 'ملاحظات خاصة',
    // Allowed key carrying PII-like value MUST also be blocked
    utm_source: 'user@example.com',
    utm_campaign: 'visa_cairo_2026',
  });

  assert.equal(sanitized.content_name, 'Saudi Tourist Visa Application');
  assert.equal(sanitized.value, 9500);
  assert.equal(sanitized.currency, 'EGP');
  assert.equal(sanitized.utm_campaign, 'visa_cairo_2026');
  assert.equal('fullName' in sanitized, false);
  assert.equal('phoneNumber' in sanitized, false);
  assert.equal('email' in sanitized, false);
  assert.equal('referenceId' in sanitized, false);
  assert.equal('passportDocument' in sanitized, false);
  assert.equal('explanatoryNotes' in sanitized, false);
  assert.equal('utm_source' in sanitized, false);

  assert.equal(sanitizeUtmValue('fb_ads_cairo'), 'fb_ads_cairo');
  assert.equal(sanitizeUtmValue('01099887766'), undefined);
});

test('consentManager blocks optional tracking until accepted and records timestamped choices', () => {
  resetConsentState();

  assert.equal(getConsentState().decision, 'pending');
  assert.equal(isCategoryAllowed('analytics', { consentRequired: true, trackingEnabled: true }), false);
  assert.equal(isCategoryAllowed('marketing', { consentRequired: true, trackingEnabled: true }), false);

  const custom = saveCustomConsent({ analytics: true, marketing: false });
  assert.equal(custom.decision, 'custom');
  assert.equal(custom.necessary, true);
  assert.equal(custom.analytics, true);
  assert.equal(custom.marketing, false);
  assert.ok(custom.updatedAtIso);
  assert.equal(isCategoryAllowed('analytics', { consentRequired: true, trackingEnabled: true }), true);
  assert.equal(isCategoryAllowed('marketing', { consentRequired: true, trackingEnabled: true }), false);

  const accepted = acceptAllConsent();
  assert.equal(accepted.decision, 'accepted_all');
  assert.equal(isCategoryAllowed('marketing', { consentRequired: true, trackingEnabled: true }), true);

  const rejected = rejectOptionalConsent();
  assert.equal(rejected.decision, 'rejected_optional');
  assert.equal(isCategoryAllowed('analytics', { consentRequired: true, trackingEnabled: true }), false);
  assert.equal(isCategoryAllowed('marketing', { consentRequired: true, trackingEnabled: true }), false);

  // Global kill-switch overrides consent
  acceptAllConsent();
  assert.equal(isCategoryAllowed('marketing', { consentRequired: true, trackingEnabled: false }), false);
});

test('utmAttribution captures UTMs & fbclid, formats fbc, and separates firstTouch vs lastTouch', () => {
  resetConsentState();
  resetAttributionMemoryForTesting();
  acceptAllConsent();

  const { touch, hasExplicitCampaignParams } = parseUtmTouchFromUrl({
    search: '?utm_source=meta&utm_medium=cpc&utm_campaign=saudi_visa_eg&fbclid=IwAR123456',
    pathname: '/',
    nowMs: 1731840000000,
  });

  assert.equal(hasExplicitCampaignParams, true);
  assert.equal(touch.utm_source, 'meta');
  assert.equal(touch.utm_medium, 'cpc');
  assert.equal(touch.utm_campaign, 'saudi_visa_eg');
  assert.equal(touch.fbclid, 'IwAR123456');
  assert.equal(touch.fbc, buildFbcFromFbclid('IwAR123456', 1731840000000));

  captureLandingAttribution({
    search: '?utm_source=meta&utm_campaign=first_camp',
    pathname: '/',
    nowMs: 1731840000000,
  });

  captureLandingAttribution({
    search: '?utm_source=instagram&utm_campaign=retarget_camp',
    pathname: '/apply',
    nowMs: 1731840500000,
  });

  const snapshot = getAttributionSnapshot();
  assert.equal(snapshot.firstTouch?.utm_source, 'meta');
  assert.equal(snapshot.firstTouch?.utm_campaign, 'first_camp');
  assert.equal(snapshot.lastTouch?.utm_source, 'instagram');
  assert.equal(snapshot.lastTouch?.utm_campaign, 'retarget_camp');
});

test('server metaCapi builds compliant Meta payload with SHA-256 user_data, test_event_code, and zero secrets', () => {
  assert.equal(isSupportedCapiEvent('Lead'), true);
  assert.equal(isSupportedCapiEvent('SubmitApplication'), true);
  assert.equal(isSupportedCapiEvent('InvalidRandomEvent'), false);

  const leadId = generateTrackingEventId('lead');
  assert.ok(leadId.startsWith('lead_'));

  const sanitized = sanitizeServerCustomData({
    value: 19000,
    currency: 'EGP',
    num_items: 2,
    fullName: 'Secret Name',
    utm_source: 'facebook',
  });
  assert.equal(sanitized.value, 19000);
  assert.equal('fullName' in sanitized, false);

  const body = buildMetaCapiRequestBody(
    {
      eventName: 'Lead',
      eventId: leadId,
      eventSourceUrl: 'https://sauditouristvisa.online/apply',
      clientIpAddress: '41.234.10.20',
      clientUserAgent: 'Mozilla/5.0',
      fbp: 'fb.1.1731840000000.123456789',
      fbc: 'fb.1.1731840000000.IwAR123',
      customData: sanitized,
    },
    {
      enabled: true,
      pixelId: '123456789012345',
      accessToken: 'SUPER_SECRET_SHOULD_NEVER_APPEAR_IN_BODY',
      graphApiVersion: 'v21.0',
      testEventCode: 'TEST12345',
    },
    1731840000
  );

  assert.equal(body.test_event_code, 'TEST12345');
  const serialized = JSON.stringify(body);
  assert.equal(serialized.includes('SUPER_SECRET_SHOULD_NEVER_APPEAR_IN_BODY'), false);

  const dataArr = body.data as Array<Record<string, unknown>>;
  assert.equal(dataArr.length, 1);
  assert.equal(dataArr[0].event_name, 'Lead');
  assert.equal(dataArr[0].event_id, leadId);
  assert.equal(dataArr[0].event_time, 1731840000);
  assert.equal(dataArr[0].action_source, 'website');

  const userData = dataArr[0].user_data as Record<string, unknown>;
  assert.deepEqual(userData.country, [sha256Normalized('eg')]);
  assert.equal(userData.client_ip_address, '41.234.10.20');
  assert.equal(userData.fbp, 'fb.1.1731840000000.123456789');
  assert.equal(userData.fbc, 'fb.1.1731840000000.IwAR123');
});

test('analyticsService respects analytics consent, strips PII, and prevents duplicate GTM/event dispatches', () => {
  resetConsentState();
  resetAnalyticsServiceForTesting();

  const dataLayer: Array<Record<string, unknown>> = [];
  const gtmInitSet = new Set<string>(['GTM-KHR6FWM8']);
  const mockWindow = {
    dataLayer,
    __nashkaGtmInitializedIds: gtmInitSet,
    __nashkaConsentModeInitialized: true,
    google_tag_manager: { 'GTM-KHR6FWM8': {} },
    gtag: (...args: unknown[]) => {
      dataLayer.push(args as unknown as Record<string, unknown>);
    },
  };
  const mockDocument = {
    getElementById: (id: string) => (id === 'nashka-gtm-script' ? ({ id } as HTMLElement) : null),
    querySelector: () => ({ src: 'https://www.googletagmanager.com/gtm.js?id=GTM-KHR6FWM8' }),
    createElement: () => {
      throw new Error('Should not create duplicate GTM or gtag scripts');
    },
    head: { appendChild: () => {} },
  };

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDocument = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).window = mockWindow;
  (globalThis as Record<string, unknown>).document = mockDocument;

  try {
    // 1. Denied when consent is pending
    assert.equal(
      trackAnalyticsEvent({ eventName: 'PageView', eventId: 'pv_1' }),
      false
    );

    // 2. Denied when ONLY marketing is granted (analytics stays false)
    saveCustomConsent({ analytics: false, marketing: true });
    assert.equal(
      trackAnalyticsEvent({ eventName: 'Lead', eventId: 'lead_1' }),
      false
    );

    // 3. Allowed when analytics is granted; emits canonical generate_lead without PII
    saveCustomConsent({ analytics: true, marketing: false });
    const sent = trackAnalyticsEvent({
      eventName: 'Lead',
      eventId: 'lead_2',
      customData: {
        value: 9500,
        currency: 'EGP',
        num_items: 1,
        fullName: 'PII Should Be Stripped',
        phoneNumber: '01060450450',
      },
    });
    assert.equal(sent, true);

    const leadEntry = dataLayer.find((entry) => entry && entry.event === 'generate_lead');
    assert.ok(leadEntry);
    assert.equal(leadEntry.event_id, 'lead_2');
    assert.equal(leadEntry.value, 9500);
    assert.equal('fullName' in leadEntry, false);
    assert.equal('phoneNumber' in leadEntry, false);

    // 4. Duplicate event with same eventName + eventId is suppressed
    assert.equal(
      trackAnalyticsEvent({
        eventName: 'Lead',
        eventId: 'lead_2',
        customData: { value: 9500 },
      }),
      false
    );
  } finally {
    (globalThis as Record<string, unknown>).window = prevWindow;
    (globalThis as Record<string, unknown>).document = prevDocument;
  }
});

