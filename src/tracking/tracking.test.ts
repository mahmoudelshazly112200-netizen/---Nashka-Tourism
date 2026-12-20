import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  APPROVED_META_PIXEL_ID,
  getTrackingConfigurationSummary,
  isApprovedMetaPixelId,
  isValidGa4MeasurementId,
  isValidGtmContainerId,
  isValidMetaPixelId,
  resolveApprovedMetaPixelId,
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
import {
  evaluateTrackingEnvironmentPolicy,
  isProductionTrackingHostname,
} from './domainPolicy';
import {
  buildOrderConversionEventId,
  GA4_EVENT_NAME_MAP,
  generateTrackingEventId,
} from './events';
import {
  resetAnalyticsServiceForTesting,
  trackAnalyticsEvent,
} from './analyticsService';
import {
  initMetaPixel,
  isMetaPixelInitialized,
  resetMetaPixelForTesting,
  trackMetaPixelEvent,
} from './metaPixel';
import { resetCapiClientForTesting } from './capiClient';
import {
  resetTrackingRuntimeForTesting,
  trackConfirmedConversion,
  trackCtaClick,
  trackFormError,
  trackFormStart,
  trackFormSubmitAttempt,
  trackFormView,
  trackPageView,
  trackViewContent,
} from './trackingManager';
import {
  isLikelyPiiString,
  sanitizeAdIdentifierValue,
  sanitizeTrackingParams,
  sanitizeUtmValue,
} from './piiGuard';
import {
  buildFbcFromFbclid,
  captureLandingAttribution,
  getAttributionEventParams,
  getAttributionSnapshot,
  parseUtmTouchFromUrl,
  resetAttributionMemoryForTesting,
  syncAttributionStorageWithConsent,
} from './utmAttribution';
import {
  buildMetaCapiRequestBody,
  DEFAULT_META_GRAPH_API_VERSION,
  dispatchMetaCapiEvent,
  getServerCapiConfig,
  isSupportedCapiEvent,
  normalizeEgyptianPhoneForMeta,
  normalizeFirstNameForMeta,
  redactMetaSensitiveText,
  resetServerCapiDedupeForTesting,
  sanitizeMetaErrorDiagnostics,
  sanitizeServerCustomData,
  sha256Normalized,
} from '../../server/metaCapi';
import {
  acquireCapiDispatchSlot,
  configureCapiDbPathForTesting,
  getCapiDispatchRecord,
  getCapiDispatchSummary,
} from '../../server/capiStore';

function createProdBrowserEnv(hostname = 'sauditouristvisa.online', pathname = '/') {
  const scripts: Array<{ id?: string; async?: boolean; src?: string }> = [];
  const fbqCalls: unknown[][] = [];
  const dataLayer: Array<Record<string, unknown>> = [];
  const fetchCalls: Array<{ url: string; init: RequestInit }> = [];
  let cookieJar = '';

  const fbqFn = (...args: unknown[]) => {
    fbqCalls.push(args);
  };
  (fbqFn as unknown as Record<string, unknown>).queue = [];
  (fbqFn as unknown as Record<string, unknown>).loaded = true;
  (fbqFn as unknown as Record<string, unknown>).version = '2.0';

  const mockWindow: Record<string, unknown> = {
    location: {
      hostname,
      pathname,
      search: '',
      origin: `https://${hostname}`,
      href: `https://${hostname}${pathname}`,
      ancestorOrigins: [],
    },
    dataLayer,
    __nashkaGtmInitializedIds: new Set<string>(['GTM-KHR6FWM8']),
    __nashkaConsentModeInitialized: true,
    google_tag_manager: { 'GTM-KHR6FWM8': {} },
    gtag: (...args: unknown[]) => {
      dataLayer.push(args as unknown as Record<string, unknown>);
    },
  };
  mockWindow.self = mockWindow;
  mockWindow.top = mockWindow;

  const mockDocument: Record<string, unknown> = {
    title: 'نشكا للسياحة — التأشيرة السياحية السعودية',
    referrer: '',
    get cookie() {
      return cookieJar;
    },
    set cookie(val: string) {
      const part = String(val).split(';')[0];
      const [k, ...rest] = part.split('=');
      const key = k.trim();
      const v = rest.join('=');
      const map = new Map<string, string>();
      for (const item of cookieJar.split(';').map((s) => s.trim()).filter(Boolean)) {
        const [ek, ...ev] = item.split('=');
        map.set(ek, ev.join('='));
      }
      if (/max-age=0/i.test(val) || /expires=Thu, 01 Jan 1970/i.test(val)) {
        map.delete(key);
      } else {
        map.set(key, v);
      }
      cookieJar = Array.from(map.entries())
        .map(([ck, cv]) => `${ck}=${cv}`)
        .join('; ');
    },
    getElementById: (id: string) => {
      if (id === 'nashka-gtm-script') return { id };
      if (id === 'nashka-meta-pixel-noscript') {
        return {
          textContent: `<img src="https://www.facebook.com/tr?id=${APPROVED_META_PIXEL_ID}&ev=PageView&noscript=1"/>`,
        };
      }
      return scripts.find((s) => s.id === id) || null;
    },
    querySelector: (selector: string) => {
      if (selector.includes('googletagmanager.com')) {
        return { src: 'https://www.googletagmanager.com/gtm.js?id=GTM-KHR6FWM8' };
      }
      if (selector.includes('fbevents.js')) {
        return scripts.find((s) => s.src?.includes('fbevents.js')) || null;
      }
      return null;
    },
    getElementsByTagName: (tag: string) => (tag === 'script' ? scripts : []),
    createElement: (tag: string) => {
      if (tag === 'script') {
        return { id: '', async: false, src: '' };
      }
      return {};
    },
    head: {
      appendChild: (el: { id?: string; async?: boolean; src?: string }) => {
        scripts.push(el);
        if (el.src?.includes('fbevents.js')) {
          // Simulating fbevents stub remaining available
        }
        return el;
      },
    },
  };

  return {
    mockWindow,
    mockDocument,
    scripts,
    fbqCalls,
    fbqFn,
    dataLayer,
    fetchCalls,
    install() {
      const prevWindow = (globalThis as Record<string, unknown>).window;
      const prevDocument = (globalThis as Record<string, unknown>).document;
      const prevFetch = globalThis.fetch;

      // Intercept fbq creation before initMetaPixel replaces stub or wrap after
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        fetchCalls.push({ url: String(input), init: init || {} });
        return new Response(JSON.stringify({ ok: true, sent: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }) as typeof fetch;

      (globalThis as Record<string, unknown>).window = mockWindow;
      (globalThis as Record<string, unknown>).document = mockDocument;
      mockWindow.fbq = fbqFn;

      return () => {
        (globalThis as Record<string, unknown>).window = prevWindow;
        (globalThis as Record<string, unknown>).document = prevDocument;
        globalThis.fetch = prevFetch;
      };
    },
  };
}

test('01 — TRACKING_CONFIG unifies approved Meta Pixel ID (571071882231100), rejects rogue IDs, and keeps secrets server-only', () => {
  assert.equal(APPROVED_META_PIXEL_ID, '571071882231100');
  assert.equal(TRACKING_CONFIG.META_PIXEL_ID, '571071882231100');
  assert.equal(resolveApprovedMetaPixelId(''), '571071882231100');
  assert.equal(resolveApprovedMetaPixelId('571071882231100'), '571071882231100');
  assert.equal(resolveApprovedMetaPixelId('999999999999999'), '');
  assert.equal(isApprovedMetaPixelId('571071882231100'), true);
  assert.equal(isApprovedMetaPixelId('123456789012345'), false);

  assert.equal('META_ACCESS_TOKEN' in TRACKING_CONFIG, false);
  assert.equal(TRACKING_CONFIG.TRACKING_ENABLED, true);
  assert.equal(TRACKING_CONFIG.META_CAPI_ENABLED, true);
  assert.equal(TRACKING_CONFIG.CONSENT_REQUIRED, true);

  const summary = getTrackingConfigurationSummary();
  assert.equal(summary.metaPixelConfigured, true);
  assert.equal(summary.metaPixelId, '571071882231100');

  assert.equal(isValidMetaPixelId('571071882231100'), true);
  assert.equal(isValidMetaPixelId('abc'), false);
  assert.equal(isValidGa4MeasurementId('G-ABCD1234EF'), true);
  assert.equal(isValidGa4MeasurementId('GTM-KHR6FWM8'), false);
  assert.equal(isValidGtmContainerId('GTM-KHR6FWM8'), true);

  assert.equal(GA4_EVENT_NAME_MAP.PageView, 'page_view');
  assert.equal(GA4_EVENT_NAME_MAP.ViewContent, 'view_content');
  assert.equal(GA4_EVENT_NAME_MAP.CTA_Click, 'cta_click');
  assert.equal(GA4_EVENT_NAME_MAP.FormView, 'form_view');
  assert.equal(GA4_EVENT_NAME_MAP.FormStart, 'form_start');
  assert.equal(GA4_EVENT_NAME_MAP.FormSubmitAttempt, 'form_submit_attempt');
  assert.equal(GA4_EVENT_NAME_MAP.FormError, 'form_error');
  assert.equal(GA4_EVENT_NAME_MAP.Lead, 'generate_lead');
  assert.equal(GA4_EVENT_NAME_MAP.QualifiedLead, 'qualified_lead');
  assert.equal(GA4_EVENT_NAME_MAP.Purchase, 'purchase');
});

test('02 — Domain isolation allows sauditouristvisa.online & www only, blocking AI Studio, localhost, and *.run.app unless sandbox test code active', () => {
  assert.equal(isProductionTrackingHostname('sauditouristvisa.online'), true);
  assert.equal(isProductionTrackingHostname('www.sauditouristvisa.online'), true);
  assert.equal(isProductionTrackingHostname('localhost'), false);
  assert.equal(isProductionTrackingHostname('127.0.0.1'), false);
  assert.equal(isProductionTrackingHostname('aistudio.google.com'), false);
  assert.equal(isProductionTrackingHostname('ais-dev-abc.run.app'), false);

  const prodPolicy = evaluateTrackingEnvironmentPolicy({
    hostname: 'www.sauditouristvisa.online',
    eventSourceUrl: 'https://www.sauditouristvisa.online/apply',
    isFramed: false,
  });
  assert.equal(prodPolicy.mode, 'production');
  assert.equal(prodPolicy.allowBrowserPixel, true);
  assert.equal(prodPolicy.allowCapi, true);

  for (const devHost of [
    'localhost',
    '127.0.0.1',
    'aistudio.google.com',
    'nashka-preview-123.us-central1.run.app',
  ]) {
    const blocked = evaluateTrackingEnvironmentPolicy({
      hostname: devHost,
      eventSourceUrl: `https://${devHost}/`,
      serverTestEventCode: '',
    });
    assert.equal(blocked.mode, 'blocked');
    assert.equal(blocked.allowBrowserPixel, false);
    assert.equal(blocked.allowCapi, false);

    // With explicit test_event_code, Browser Pixel stays blocked while CAPI runs in isolated sandbox_test mode
    const sandbox = evaluateTrackingEnvironmentPolicy({
      hostname: devHost,
      eventSourceUrl: `https://${devHost}/apply`,
      serverTestEventCode: 'TEST98765',
    });
    assert.equal(sandbox.mode, 'sandbox_test');
    assert.equal(sandbox.allowBrowserPixel, false);
    assert.equal(sandbox.allowCapi, true);
    assert.equal(sandbox.enforcedTestEventCode, 'TEST98765');
  }

  // Framed preview embedded inside AI Studio on custom host MUST also be blocked
  const framedAiStudio = evaluateTrackingEnvironmentPolicy({
    hostname: 'sauditouristvisa.online',
    eventSourceUrl: 'https://sauditouristvisa.online/',
    ancestorOrigins: ['https://aistudio.google.com'],
    isFramed: true,
  });
  assert.equal(framedAiStudio.mode, 'blocked');
  assert.equal(framedAiStudio.allowBrowserPixel, false);
  assert.equal(framedAiStudio.allowCapi, false);
});

test('03 — Browser Meta Pixel loads asynchronously ONCE, blocks non-production hosts, and enforces consent', () => {
  resetConsentState();
  resetMetaPixelForTesting();

  // Blocked on localhost even if consent is granted
  const devEnv = createProdBrowserEnv('localhost', '/');
  const restoreDev = devEnv.install();
  try {
    acceptAllConsent();
    assert.equal(initMetaPixel(), false);
    assert.equal(devEnv.scripts.length, 0);
    assert.equal(devEnv.fbqCalls.length, 0);
  } finally {
    restoreDev();
  }

  // Production domain + consent check
  resetConsentState();
  resetMetaPixelForTesting();
  const prodEnv = createProdBrowserEnv('sauditouristvisa.online', '/');
  const restoreProd = prodEnv.install();
  try {
    // Pending consent: blocked
    assert.equal(initMetaPixel(), false);
    assert.equal(isMetaPixelInitialized(), false);
    assert.equal(prodEnv.scripts.length, 0);

    // Granted consent: loads async script ONCE and calls init ONCE even across repeated mounts
    acceptAllConsent();
    assert.equal(initMetaPixel(), true);
    assert.equal(initMetaPixel(), true);
    assert.equal(isMetaPixelInitialized(), true);
    assert.equal(prodEnv.scripts.length, 1);
    assert.equal(prodEnv.scripts[0].async, true);
    assert.ok(prodEnv.scripts[0].src?.includes('fbevents.js'));

    const initCalls = prodEnv.fbqCalls.filter((args) => args[0] === 'init');
    assert.equal(initCalls.length, 1);
    assert.equal(initCalls[0][1], '571071882231100');

    // Duplicate eventName + eventId suppressed in browser Pixel
    assert.equal(
      trackMetaPixelEvent({
        eventName: 'PageView',
        isStandard: true,
        eventId: 'pv_same_1',
      }),
      true
    );
    assert.equal(
      trackMetaPixelEvent({
        eventName: 'PageView',
        isStandard: true,
        eventId: 'pv_same_1',
      }),
      false
    );
  } finally {
    restoreProd();
  }
});

test('04 — Full funnel lifecycle: PageView & ViewContent work, CTA/Form/Error NEVER fire Lead, and Lead fires ONLY on confirmed DB save with matching Event ID', () => {
  resetConsentState();
  resetMetaPixelForTesting();
  resetCapiClientForTesting();
  resetAnalyticsServiceForTesting();
  resetTrackingRuntimeForTesting();
  resetAttributionMemoryForTesting();

  const env = createProdBrowserEnv('sauditouristvisa.online', '/');
  const restore = env.install();
  try {
    acceptAllConsent();

    // Landing PageView & ViewContent with campaign_id + placement
    const pvId = trackPageView('/', '?utm_source=meta&campaign_id=12021456789012345&placement=Instagram_Reels');
    const vcId = trackViewContent('/');
    assert.ok(pvId?.startsWith('pv_'));
    assert.ok(vcId?.startsWith('vc_'));

    // CTA, FormView (deduped in session), FormStart, FormError, FormSubmitAttempt MUST NOT emit Lead or Purchase
    trackCtaClick({
      button_name: 'hero_start',
      button_location: 'hero',
      section_name: 'hero',
    });
    const fv1 = trackFormView(1);
    const fv2 = trackFormView(1); // StrictMode / re-render duplicate suppressed
    assert.ok(fv1);
    assert.equal(fv2, null);

    trackFormStart(1);
    trackFormError({
      error_type: 'validation',
      step_number: 1,
      error_count: 1,
      invalid_fields: ['phoneNumber'],
    });
    trackFormSubmitAttempt(1);

    const anyLeadBeforeSave = env.fbqCalls.some(
      (c) => (c[0] === 'track' || c[0] === 'trackCustom') && (c[1] === 'Lead' || c[1] === 'Purchase')
    );
    assert.equal(anyLeadBeforeSave, false);

    // Failed DB save (empty referenceId) MUST NOT fire Lead
    const emptySave = trackConfirmedConversion({
      referenceId: '',
      applicantsCount: 1,
      totalAmountEgp: 7900,
    });
    assert.equal(emptySave.dispatched, false);

    // Confirmed DB save fires ONLY Lead (no duplicate SubmitApplication, no Purchase)
    const confirmed = trackConfirmedConversion({
      referenceId: 'NSK-2026-445566',
      applicantsCount: 2,
      totalAmountEgp: 15800,
    });
    assert.equal(confirmed.dispatched, true);
    assert.equal(confirmed.leadEventId, 'lead_NSK-2026-445566');
    assert.equal(confirmed.submitAppEventId, null);

    // Replay with same referenceId MUST be suppressed
    const replay = trackConfirmedConversion({
      referenceId: 'NSK-2026-445566',
      applicantsCount: 2,
      totalAmountEgp: 15800,
    });
    assert.equal(replay.dispatched, false);

    // Verify Pixel Lead call and CAPI fetch payload share IDENTICAL event_name and event_id
    const pixelLeadCall = env.fbqCalls.find(
      (c) => c[0] === 'track' && c[1] === 'Lead'
    );
    assert.ok(pixelLeadCall);
    assert.deepEqual(pixelLeadCall[3], { eventID: 'lead_NSK-2026-445566' });

    const capiLeadReq = env.fetchCalls.find((f) => {
      if (!f.url.includes('/api/events/dispatch')) return false;
      const body = JSON.parse(String(f.init.body || '{}')) as { eventName?: string };
      return body.eventName === 'Lead';
    });
    assert.ok(capiLeadReq);
    const capiLeadBody = JSON.parse(String(capiLeadReq.init.body)) as {
      eventName: string;
      eventId: string;
      referenceId: string;
      customData: Record<string, unknown>;
    };
    assert.equal(capiLeadBody.eventName, 'Lead');
    assert.equal(capiLeadBody.eventId, 'lead_NSK-2026-445566');
    assert.equal(capiLeadBody.referenceId, 'NSK-2026-445566');
    assert.equal(capiLeadBody.customData.campaign_id, '12021456789012345');
    assert.equal(capiLeadBody.customData.placement, 'Instagram_Reels');
    assert.equal('referenceId' in capiLeadBody.customData, false);
  } finally {
    restore();
  }
});

test('05 — piiGuard protects PII while preserving 15-20 digit Meta campaign_id / adset_id / ad_id', () => {
  assert.equal(isLikelyPiiString('customer@example.com'), true);
  assert.equal(isLikelyPiiString('01060450450'), true);
  assert.equal(isLikelyPiiString('+20 106 045 0450'), true);
  assert.equal(isLikelyPiiString('NSK-2026-123456'), true);
  assert.equal(isLikelyPiiString('data:image/jpeg;base64,AAAA'), true);
  assert.equal(isLikelyPiiString('hero_start_visa_application'), false);

  assert.equal(sanitizeAdIdentifierValue('120214567890123456'), '120214567890123456');
  assert.equal(sanitizeAdIdentifierValue('01060450450'), undefined);

  const sanitized = sanitizeTrackingParams({
    content_name: 'Saudi Tourist Visa Application',
    value: 7900,
    currency: 'EGP',
    campaign_id: '120214567890123456',
    adset_id: '120214567890987654',
    ad_id: '120214567890555666',
    fbclid: 'IwARShouldBeStrippedFromCustomData',
    fullName: 'محمد أحمد علي',
    phoneNumber: '01012345678',
    email: 'test@example.com',
    referenceId: 'NSK-2026-654321',
    passportDocument: 'passport.pdf',
    explanatoryNotes: 'ملاحظات خاصة',
    utm_source: 'user@example.com',
    utm_campaign: 'visa_cairo_2026',
  });

  assert.equal(sanitized.campaign_id, '120214567890123456');
  assert.equal(sanitized.adset_id, '120214567890987654');
  assert.equal(sanitized.ad_id, '120214567890555666');
  assert.equal('fbclid' in sanitized, false);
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

test('06 — consentManager & utmAttribution capture all 9 attribution parameters, manage _fbc per marketing consent, and preserve first/last touch', () => {
  resetConsentState();
  resetAttributionMemoryForTesting();

  const env = createProdBrowserEnv('sauditouristvisa.online', '/');
  const restore = env.install();
  try {
    acceptAllConsent();

    const { touch, hasExplicitCampaignParams } = parseUtmTouchFromUrl({
      search:
        '?utm_source=meta&utm_medium=cpc&utm_campaign=saudi_visa_eg&utm_content=reel_1&utm_term=tourist&fbclid=IwAR123AbC_xy&campaign_id=120214567890123456&adset_id=120214567890987654&ad_id=120214567890555666&placement=Facebook_Mobile_Feed',
      pathname: '/',
      nowMs: 1731840000000,
    });

    assert.equal(hasExplicitCampaignParams, true);
    assert.equal(touch.utm_source, 'meta');
    assert.equal(touch.utm_medium, 'cpc');
    assert.equal(touch.utm_campaign, 'saudi_visa_eg');
    assert.equal(touch.utm_content, 'reel_1');
    assert.equal(touch.utm_term, 'tourist');
    assert.equal(touch.fbclid, 'IwAR123AbC_xy'); // case preserved!
    assert.equal(touch.campaign_id, '120214567890123456');
    assert.equal(touch.adset_id, '120214567890987654');
    assert.equal(touch.ad_id, '120214567890555666');
    assert.equal(touch.placement, 'Facebook_Mobile_Feed');
    assert.equal(touch.fbc, buildFbcFromFbclid('IwAR123AbC_xy', 1731840000000));

    captureLandingAttribution({
      search:
        '?utm_source=meta&utm_campaign=first_camp&campaign_id=120214567890123456&placement=Instagram_Stories&fbclid=IwARFirstClick',
      pathname: '/',
      nowMs: 1731840000000,
    });
    assert.ok(env.mockDocument.cookie && String(env.mockDocument.cookie).includes('_fbc=fb.1.1731840000000.IwARFirstClick'));

    const snapshot = getAttributionSnapshot();
    assert.equal(snapshot.firstTouch?.utm_campaign, 'first_camp');
    assert.equal(snapshot.firstTouch?.campaign_id, '120214567890123456');
    assert.equal(snapshot.firstTouch?.placement, 'Instagram_Stories');

    const evtParams = getAttributionEventParams();
    assert.equal(evtParams.campaign_id, '120214567890123456');
    assert.equal(evtParams.placement, 'Instagram_Stories');

    // Revoking optional consent clears _fbc and stops optional categories
    const rejected = rejectOptionalConsent();
    syncAttributionStorageWithConsent();
    assert.equal(rejected.decision, 'rejected_optional');
    assert.equal(String(env.mockDocument.cookie || '').includes('_fbc='), false);
    assert.equal(isCategoryAllowed('marketing'), false);
    assert.equal(getConsentState().marketing, false);
  } finally {
    restore();
  }
});

test('07 — EMQ normalization & SHA-256 hashing (Egyptian E.164 ph, fn, non-fabricated em, external_id, unhashed fbp/fbc/ip/ua)', () => {
  assert.equal(normalizeEgyptianPhoneForMeta('01060450450'), '201060450450');
  assert.equal(normalizeEgyptianPhoneForMeta('+20 106 045 0450'), '201060450450');
  assert.equal(normalizeEgyptianPhoneForMeta('00201060450450'), '201060450450');
  assert.equal(normalizeEgyptianPhoneForMeta('+20 01060450450'), '201060450450');
  assert.equal(normalizeEgyptianPhoneForMeta('٠١٠٦٠٤٥٠٤٥٠'), '201060450450');
  assert.equal(normalizeFirstNameForMeta('محمد أحمد محمود علي'), 'محمد');

  assert.equal(isSupportedCapiEvent('Lead'), true);
  assert.equal(isSupportedCapiEvent('QualifiedLead'), true);
  assert.equal(isSupportedCapiEvent('Purchase'), true);
  assert.equal(isSupportedCapiEvent('InvalidRandomEvent'), false);

  const deterministicLeadId = buildOrderConversionEventId('Lead', 'NSK-2026-112233');
  assert.equal(deterministicLeadId, 'lead_NSK-2026-112233');

  const bodyNoEmail = buildMetaCapiRequestBody(
    {
      eventName: 'Lead',
      eventId: deterministicLeadId,
      eventSourceUrl: 'https://sauditouristvisa.online/apply',
      clientIpAddress: '41.234.10.20',
      clientUserAgent: 'Mozilla/5.0',
      fbp: 'fb.1.1731840000000.123456789',
      fbc: 'fb.1.1731840000000.IwAR123.abc',
      userData: {
        phone: '01060450450',
        firstName: 'أحمد محمود',
        externalId: 'CUST-NSK-2026-112233',
      },
      customData: sanitizeServerCustomData({
        value: 15800,
        currency: 'EGP',
        num_items: 2,
        order_id: 'NSK-2026-112233',
        campaign_id: '120214567890123456',
      }),
    },
    {
      enabled: true,
      pixelId: '571071882231100',
      accessToken: 'SUPER_SECRET_TOKEN_SHOULD_NEVER_LEAK',
      graphApiVersion: 'v21.0',
      testEventCode: 'TEST12345',
    },
    1731840000
  );

  assert.equal(bodyNoEmail.test_event_code, 'TEST12345');
  assert.equal(JSON.stringify(bodyNoEmail).includes('SUPER_SECRET_TOKEN_SHOULD_NEVER_LEAK'), false);

  const evt = (bodyNoEmail.data as Array<Record<string, unknown>>)[0];
  assert.equal(evt.event_name, 'Lead');
  assert.equal(evt.event_id, 'lead_NSK-2026-112233');
  assert.equal(evt.action_source, 'website');

  const userData = evt.user_data as Record<string, unknown>;
  assert.deepEqual(userData.ph, [sha256Normalized('201060450450')]);
  assert.deepEqual(userData.fn, [sha256Normalized('أحمد')]);
  assert.deepEqual(userData.external_id, [sha256Normalized('CUST-NSK-2026-112233')]);
  assert.deepEqual(userData.country, [sha256Normalized('eg')]);
  // Missing email MUST NEVER be fabricated
  assert.equal('em' in userData, false);
  // Technical parameters stay unhashed
  assert.equal(userData.client_ip_address, '41.234.10.20');
  assert.equal(userData.client_user_agent, 'Mozilla/5.0');
  assert.equal(userData.fbp, 'fb.1.1731840000000.123456789');
  assert.equal(userData.fbc, 'fb.1.1731840000000.IwAR123.abc');

  const customData = evt.custom_data as Record<string, unknown>;
  assert.equal(customData.order_id, 'NSK-2026-112233');
  assert.equal(customData.campaign_id, '120214567890123456');
  assert.equal(customData.currency, 'EGP');
});

test('08 — CAPI dispatch enforces domain isolation, safe retries with identical event_id, persistent post-success idempotency, Purchase currency/value, and secret redaction', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nashka-capi-test-'));
  const storePath = path.join(tempDir, 'capi_dispatch_log.json');

  const prevEnv = {
    META_CAPI_ENABLED: process.env.META_CAPI_ENABLED,
    META_PIXEL_ID: process.env.META_PIXEL_ID,
    META_ACCESS_TOKEN: process.env.META_ACCESS_TOKEN,
    META_TEST_EVENT_CODE: process.env.META_TEST_EVENT_CODE,
  };

  try {
    resetServerCapiDedupeForTesting({ storePath });
    process.env.META_CAPI_ENABLED = 'true';
    process.env.META_PIXEL_ID = '571071882231100';
    process.env.META_ACCESS_TOKEN = 'SECRET_META_TOKEN_XYZ';
    process.env.META_TEST_EVENT_CODE = '';

    // 1. Live non-production domain blocked cleanly without calling fetch
    let fetchAttemptCount = 0;
    const blockedRes = await dispatchMetaCapiEvent(
      {
        eventName: 'Lead',
        eventId: 'lead_NSK-2026-777001',
        requestHost: 'localhost:3000',
        eventSourceUrl: 'http://localhost:3000/apply',
      },
      {
        fetchImpl: (async () => {
          fetchAttemptCount += 1;
          return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
        }) as typeof fetch,
      }
    );
    assert.equal(blockedRes.sent, false);
    assert.equal(blockedRes.skippedReason, 'non_production_origin_blocked');
    assert.equal(fetchAttemptCount, 0);

    // 2. Production domain transient 503 retries preserving EXACT SAME event_id, then persists success
    const seenEventIds: string[] = [];
    const seenTokensInBody: boolean[] = [];
    let attempt = 0;
    const retryRes = await dispatchMetaCapiEvent(
      {
        eventName: 'Purchase',
        eventId: buildOrderConversionEventId('Purchase', 'NSK-2026-777002'),
        requestHost: 'sauditouristvisa.online',
        eventSourceUrl: 'https://sauditouristvisa.online/apply',
        userData: {
          phone: '01060450450',
          firstName: 'كريم حسن',
          externalId: 'CUST-NSK-2026-777002',
        },
        customData: {
          value: 7900,
          currency: 'EGP',
          order_id: 'NSK-2026-777002',
          num_items: 1,
        },
      },
      {
        maxRetries: 2,
        baseRetryDelayMs: 1,
        fetchImpl: (async (_url, init) => {
          attempt += 1;
          const rawBody = String(init?.body || '');
          seenTokensInBody.push(rawBody.includes('SECRET_META_TOKEN_XYZ'));
          const parsed = JSON.parse(rawBody) as {
            data: Array<{ event_id: string }>;
          };
          seenEventIds.push(parsed.data[0].event_id);

          if (attempt === 1) {
            return new Response(JSON.stringify({ error: { message: 'Temporary overload' } }), {
              status: 503,
            });
          }
          return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
        }) as typeof fetch,
      }
    );

    assert.equal(retryRes.sent, true);
    assert.equal(retryRes.attempts, 2);
    assert.deepEqual(seenEventIds, ['purch_NSK-2026-777002', 'purch_NSK-2026-777002']);
    assert.deepEqual(seenTokensInBody, [false, false]);

    // 3. Even after clearing memory cache, persisted store enforces post-success idempotency
    resetServerCapiDedupeForTesting({ storePath });
    let duplicateCalls = 0;
    const dupRes = await dispatchMetaCapiEvent(
      {
        eventName: 'Purchase',
        eventId: 'purch_NSK-2026-777002',
        requestHost: 'sauditouristvisa.online',
        eventSourceUrl: 'https://sauditouristvisa.online/apply',
        customData: { value: 7900, currency: 'EGP', order_id: 'NSK-2026-777002' },
      },
      {
        fetchImpl: (async () => {
          duplicateCalls += 1;
          return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
        }) as typeof fetch,
      }
    );
    assert.equal(dupRes.sent, false);
    assert.equal(dupRes.deduplicated, true);
    assert.equal(duplicateCalls, 0);

    // 4. Reject Purchase with non-EGP currency or zero amount
    const badCurrencyRes = await dispatchMetaCapiEvent({
      eventName: 'Purchase',
      eventId: 'purch_NSK-2026-777003',
      requestHost: 'sauditouristvisa.online',
      eventSourceUrl: 'https://sauditouristvisa.online/apply',
      customData: { value: 150, currency: 'USD', order_id: 'NSK-2026-777003' },
    });
    assert.equal(badCurrencyRes.sent, false);
    assert.equal(badCurrencyRes.skippedReason, 'invalid_purchase_currency');
  } finally {
    resetServerCapiDedupeForTesting();
    process.env.META_CAPI_ENABLED = prevEnv.META_CAPI_ENABLED;
    process.env.META_PIXEL_ID = prevEnv.META_PIXEL_ID;
    process.env.META_ACCESS_TOKEN = prevEnv.META_ACCESS_TOKEN;
    process.env.META_TEST_EVENT_CODE = prevEnv.META_TEST_EVENT_CODE;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('09 — analyticsService respects analytics consent, production domain policy, and prevents duplicate GTM/event dispatches', () => {
  resetConsentState();
  resetAnalyticsServiceForTesting();

  const env = createProdBrowserEnv('sauditouristvisa.online', '/');
  const restore = env.install();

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
        value: 7900,
        currency: 'EGP',
        num_items: 1,
        fullName: 'PII Should Be Stripped',
        phoneNumber: '01060450450',
      },
    });
    assert.equal(sent, true);

    const leadEntry = env.dataLayer.find((entry) => entry && entry.event === 'generate_lead');
    assert.ok(leadEntry);
    assert.equal(leadEntry.event_id, 'lead_2');
    assert.equal(leadEntry.value, 7900);
    assert.equal('fullName' in leadEntry, false);
    assert.equal('phoneNumber' in leadEntry, false);

    // 4. Duplicate event with same eventName + eventId is suppressed
    assert.equal(
      trackAnalyticsEvent({
        eventName: 'Lead',
        eventId: 'lead_2',
        customData: { value: 7900 },
      }),
      false
    );
  } finally {
    restore();
  }
});

test('10 — UI visual & tracking invariants remain intact (single Pixel ID in HTML, GTM prod-gated, zero rogue pixels)', () => {
  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('https://www.facebook.com/tr?id=571071882231100'));
  assert.ok(indexHtml.includes("host === 'sauditouristvisa.online'"));
  assert.ok(indexHtml.includes("host === 'www.sauditouristvisa.online'"));
  assert.equal(indexHtml.includes('connect.facebook.net/en_US/fbevents.js'), false);

  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.ok(serverSrc.includes('/api/admin/applications/:id/qualify'));
  assert.ok(serverSrc.includes('/api/admin/applications/:id/confirm-payment'));
  assert.ok(serverSrc.includes("eventName === 'Purchase' || eventName === 'QualifiedLead'"));
  assert.ok(serverSrc.includes('/api/admin/tracking/diagnostics'));

  const appsTabSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/Admin/components/ApplicationsTab.tsx'),
    'utf8'
  );
  assert.ok(appsTabSrc.includes('order-qualification-panel'));
  assert.ok(appsTabSrc.includes('order-payment-panel'));
  assert.ok(appsTabSrc.includes('QualifiedLead'));
  assert.ok(appsTabSrc.includes('Purchase'));

  const adminPageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/Admin/AdminPage.tsx'),
    'utf8'
  );
  assert.ok(adminPageSrc.includes('handleQualifyApplication'));
  assert.ok(adminPageSrc.includes('handleConfirmApplicationPayment'));
});

test('11 — Graph API defaults strictly to v25.0 and Meta error diagnostics preserve code/subcode/fbtrace_id while redacting tokens and PII', () => {
  assert.equal(DEFAULT_META_GRAPH_API_VERSION, 'v25.0');

  const prevVer = process.env.META_GRAPH_API_VERSION;
  try {
    delete process.env.META_GRAPH_API_VERSION;
    assert.equal(getServerCapiConfig().graphApiVersion, 'v25.0');
  } finally {
    if (prevVer !== undefined) {
      process.env.META_GRAPH_API_VERSION = prevVer;
    }
  }

  const secretToken = 'EAABsbCS1iHgBASecretSampleToken12345';
  const redacted = redactMetaSensitiveText(
    `Error validating access token EAABsbCS1iHgBASecretSampleToken12345 for client@example.com or 01060450450 Bearer xyzToken123`,
    secretToken
  );
  assert.equal(redacted.includes(secretToken), false);
  assert.equal(redacted.includes('client@example.com'), false);
  assert.equal(redacted.includes('01060450450'), false);
  assert.ok(redacted.includes('[REDACTED_TOKEN]'));
  assert.ok(redacted.includes('[REDACTED_EMAIL]'));
  assert.ok(redacted.includes('[REDACTED_PHONE]'));

  const diag = sanitizeMetaErrorDiagnostics(
    400,
    {
      message: `Invalid OAuth access token ${secretToken}`,
      type: 'OAuthException',
      code: 190,
      error_subcode: 463,
      fbtrace_id: 'AbC123TraceXYZ',
    },
    secretToken
  );
  assert.equal(diag.httpStatus, 400);
  assert.equal(diag.metaErrorCode, 190);
  assert.equal(diag.metaErrorSubcode, 463);
  assert.equal(diag.metaErrorType, 'OAuthException');
  assert.equal(diag.fbtraceId, 'AbC123TraceXYZ');
  assert.equal(diag.isTransient, false);
  assert.equal(diag.metaErrorMessage.includes(secretToken), false);
});

test('12 — SQLite persistent CAPI ledger enforces atomic in-flight lock, records Meta rejection codes safely, and allows manual retry until sent', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nashka-sqlite-capi-'));
  const dbPath = path.join(tempDir, 'capi_events.sqlite');

  const prevEnv = {
    META_CAPI_ENABLED: process.env.META_CAPI_ENABLED,
    META_PIXEL_ID: process.env.META_PIXEL_ID,
    META_ACCESS_TOKEN: process.env.META_ACCESS_TOKEN,
    META_TEST_EVENT_CODE: process.env.META_TEST_EVENT_CODE,
    META_GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION,
  };

  try {
    resetServerCapiDedupeForTesting({ dbPath });
    process.env.META_CAPI_ENABLED = 'true';
    process.env.META_PIXEL_ID = '571071882231100';
    process.env.META_ACCESS_TOKEN = 'SECRET_SQLITE_TOKEN_999';
    process.env.META_TEST_EVENT_CODE = '';
    process.env.META_GRAPH_API_VERSION = 'v25.0';

    // 1. Atomic slot prevents concurrent double-acquisition while in 'processing'
    const firstLock = acquireCapiDispatchSlot({
      dedupeKey: 'QualifiedLead:qual_NSK-2026-888111',
      eventName: 'QualifiedLead',
      eventId: 'qual_NSK-2026-888111',
      orderReferenceId: 'NSK-2026-888111',
      mode: 'production',
      ttlMs: 60_000,
    });
    assert.equal(firstLock.acquired, true);

    const concurrentLock = acquireCapiDispatchSlot({
      dedupeKey: 'QualifiedLead:qual_NSK-2026-888111',
      eventName: 'QualifiedLead',
      eventId: 'qual_NSK-2026-888111',
      orderReferenceId: 'NSK-2026-888111',
      mode: 'production',
      ttlMs: 60_000,
    });
    assert.equal(concurrentLock.acquired, false);
    if (!concurrentLock.acquired) {
      assert.equal(concurrentLock.reason, 'in_flight');
    }

    // 2. Non-transient Meta 400 rejection persists diagnostic code/subcode/fbtrace_id and keeps retryable status
    const rejectedRes = await dispatchMetaCapiEvent(
      {
        eventName: 'QualifiedLead',
        eventId: 'qual_NSK-2026-888222',
        requestHost: 'sauditouristvisa.online',
        eventSourceUrl: 'https://sauditouristvisa.online/apply',
        userData: { phone: '01060450450', firstName: 'محمود', externalId: 'CUST-1' },
        customData: {
          order_id: 'NSK-2026-888222',
          placement: 'Facebook_Feed',
        },
      },
      {
        fetchImpl: (async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'Session has expired SECRET_SQLITE_TOKEN_999',
                type: 'OAuthException',
                code: 190,
                error_subcode: 463,
                fbtrace_id: 'TRACE_REJ_01',
              },
            }),
            { status: 400 }
          )) as typeof fetch,
      }
    );

    assert.equal(rejectedRes.sent, false);
    assert.equal(rejectedRes.skippedReason, 'meta_api_rejected');
    assert.equal(rejectedRes.httpStatus, 400);
    assert.equal(rejectedRes.metaErrorCode, 190);
    assert.equal(rejectedRes.metaErrorSubcode, 463);
    assert.equal(rejectedRes.fbtraceId, 'TRACE_REJ_01');
    assert.equal(rejectedRes.metaErrorMessage?.includes('SECRET_SQLITE_TOKEN_999'), false);

    const failedRow = getCapiDispatchRecord('QualifiedLead:qual_NSK-2026-888222');
    assert.ok(failedRow);
    assert.equal(failedRow.status, 'failed');
    assert.equal(failedRow.attempts, 1);
    assert.equal(failedRow.metaErrorCode, 190);
    assert.equal(failedRow.metaErrorSubcode, 463);
    assert.equal(failedRow.fbtraceId, 'TRACE_REJ_01');
    assert.equal(failedRow.orderReferenceId, 'NSK-2026-888222');

    // 3. After token fix, retrying the SAME event_id succeeds and increments cumulative attempts cleanly
    let calledUrl = '';
    const retrySucceeded = await dispatchMetaCapiEvent(
      {
        eventName: 'QualifiedLead',
        eventId: 'qual_NSK-2026-888222',
        requestHost: 'sauditouristvisa.online',
        eventSourceUrl: 'https://sauditouristvisa.online/apply',
        userData: { phone: '01060450450', firstName: 'محمود', externalId: 'CUST-1' },
        customData: { order_id: 'NSK-2026-888222' },
      },
      {
        fetchImpl: (async (url) => {
          calledUrl = String(url);
          return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
        }) as typeof fetch,
      }
    );

    assert.ok(calledUrl.includes('/v25.0/571071882231100/events'));
    assert.equal(retrySucceeded.sent, true);
    assert.equal(retrySucceeded.attempts, 1);

    const sentRow = getCapiDispatchRecord('QualifiedLead:qual_NSK-2026-888222');
    assert.ok(sentRow);
    assert.equal(sentRow.status, 'sent');
    assert.equal(sentRow.attempts, 2);

    const summary = getCapiDispatchSummary(10);
    assert.equal(summary.dbEngine, 'sqlite');
    assert.equal(summary.sent, 1);
    assert.equal(summary.processing, 1);
  } finally {
    configureCapiDbPathForTesting(null);
    resetServerCapiDedupeForTesting();
    process.env.META_CAPI_ENABLED = prevEnv.META_CAPI_ENABLED;
    process.env.META_PIXEL_ID = prevEnv.META_PIXEL_ID;
    process.env.META_ACCESS_TOKEN = prevEnv.META_ACCESS_TOKEN;
    process.env.META_TEST_EVENT_CODE = prevEnv.META_TEST_EVENT_CODE;
    process.env.META_GRAPH_API_VERSION = prevEnv.META_GRAPH_API_VERSION;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
