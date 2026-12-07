/**
 * Google Analytics 4 (GA4) & Google Tag Manager (GTM) Service — NASHKA TOURISM
 *
 * - Respects GTM already installed in `index.html` and prevents duplicate GTM script or `gtm.start` pushes.
 * - Never mixes direct `gtag.js` script loading when GTM is active, preventing duplicate event hits.
 * - Implements Google Consent Mode v2 (`default` = denied until explicit analytics/marketing grant).
 * - Pushes non-PII, deduplicated canonical GA4 events (`page_view`, `view_content`, `form_start`,
 *   `form_submit_attempt`, `form_error`, `generate_lead`, `whatsapp_click`, `phone_click`, `cta_click`)
 *   ONLY when `TRACKING_ENABLED`, `GA4_ENABLED`, and `analytics` consent are all granted.
 */

import {
  isValidGa4MeasurementId,
  isValidGtmContainerId,
  TRACKING_CONFIG,
} from './config';
import { getConsentState, isCategoryAllowed } from './consentManager';
import { GA4_EVENT_NAME_MAP, TrackableEventName } from './events';
import { sanitizeTrackingParams } from './piiGuard';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    google_tag_manager?: Record<string, unknown>;
    __nashkaConsentModeInitialized?: boolean;
    __nashkaGa4InitializedIds?: Set<string>;
    __nashkaGtmInitializedIds?: Set<string>;
  }
}

const GA4_SCRIPT_ID = 'nashka-ga4-script';
const GTM_SCRIPT_ID = 'nashka-gtm-script';
const dispatchedAnalyticsKeys = new Set<string>();
let lastSyncedConsentSignature = 'false:false';

function detectDomGtmContainerId(): string {
  if (typeof document === 'undefined') return '';
  const gtmScript = document.querySelector<HTMLScriptElement>(
    'script[src*="googletagmanager.com/gtm.js?id="]'
  );
  if (gtmScript?.src) {
    const match = gtmScript.src.match(/[?&]id=(GTM-[A-Z0-9]+)/i);
    if (match?.[1]) return match[1].toUpperCase();
  }
  if (typeof window !== 'undefined' && window.__nashkaGtmInitializedIds?.size) {
    const first = window.__nashkaGtmInitializedIds.values().next().value;
    if (typeof first === 'string' && isValidGtmContainerId(first)) {
      return first.toUpperCase();
    }
  }
  return '';
}

export function isGtmActiveInRuntime(): boolean {
  if (isValidGtmContainerId(TRACKING_CONFIG.GTM_CONTAINER_ID)) {
    return true;
  }
  if (detectDomGtmContainerId()) {
    return true;
  }
  if (typeof document !== 'undefined' && document.getElementById(GTM_SCRIPT_ID)) {
    return true;
  }
  return false;
}

function ensureDataLayerAndGtag(): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function (...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  if (!window.__nashkaConsentModeInitialized) {
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
      wait_for_update: 500,
    });
    window.__nashkaConsentModeInitialized = true;
  }
}

export function syncGoogleConsentMode(): void {
  if (typeof window === 'undefined') return;
  const hasAnyGoogleTool =
    isGtmActiveInRuntime() || isValidGa4MeasurementId(TRACKING_CONFIG.GA4_MEASUREMENT_ID);
  if (!hasAnyGoogleTool) return;

  ensureDataLayerAndGtag();
  const consent = getConsentState();
  const analyticsGranted =
    TRACKING_CONFIG.TRACKING_ENABLED &&
    TRACKING_CONFIG.GA4_ENABLED &&
    (!TRACKING_CONFIG.CONSENT_REQUIRED || (consent.decision !== 'pending' && consent.analytics));
  const marketingGranted =
    TRACKING_CONFIG.TRACKING_ENABLED &&
    (!TRACKING_CONFIG.CONSENT_REQUIRED || (consent.decision !== 'pending' && consent.marketing));

  const nextSignature = `${analyticsGranted}:${marketingGranted}`;
  if (nextSignature === lastSyncedConsentSignature) {
    return;
  }
  lastSyncedConsentSignature = nextSignature;

  window.gtag?.('consent', 'update', {
    analytics_storage: analyticsGranted ? 'granted' : 'denied',
    ad_storage: marketingGranted ? 'granted' : 'denied',
    ad_user_data: marketingGranted ? 'granted' : 'denied',
    ad_personalization: marketingGranted ? 'granted' : 'denied',
  });
}

function initDirectGa4FallbackIfEligible(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED || !TRACKING_CONFIG.GA4_ENABLED) return false;
  if (!isCategoryAllowed('analytics')) return false;

  // CRITICAL: Do NOT load gtag.js alongside GTM to avoid duplicate GA4 event firing.
  if (isGtmActiveInRuntime()) {
    return false;
  }

  const measurementId = TRACKING_CONFIG.GA4_MEASUREMENT_ID;
  if (!isValidGa4MeasurementId(measurementId)) return false;

  ensureDataLayerAndGtag();
  syncGoogleConsentMode();

  if (!window.__nashkaGa4InitializedIds) {
    window.__nashkaGa4InitializedIds = new Set<string>();
  }

  if (
    !document.getElementById(GA4_SCRIPT_ID) &&
    !document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)
  ) {
    const script = document.createElement('script');
    script.id = GA4_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  if (!window.__nashkaGa4InitializedIds.has(measurementId)) {
    window.gtag?.('js', new Date());
    window.gtag?.('config', measurementId, {
      send_page_view: false,
      anonymize_ip: true,
    });
    window.__nashkaGa4InitializedIds.add(measurementId);
  }

  return true;
}

function initGtmIfEligible(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return false;

  const containerId = TRACKING_CONFIG.GTM_CONTAINER_ID || detectDomGtmContainerId();
  if (!isValidGtmContainerId(containerId)) return false;

  ensureDataLayerAndGtag();
  syncGoogleConsentMode();

  if (!window.__nashkaGtmInitializedIds) {
    window.__nashkaGtmInitializedIds = new Set<string>();
  }

  // If GTM is already loaded via index.html, NEVER inject a second script or duplicate gtm.start.
  const existingGtmScript =
    document.getElementById(GTM_SCRIPT_ID) ||
    document.querySelector('script[src*="googletagmanager.com/gtm.js?id="]');

  if (existingGtmScript || window.google_tag_manager?.[containerId]) {
    window.__nashkaGtmInitializedIds.add(containerId);
    return true;
  }

  // Dynamic fallback ONLY if GTM was omitted from index.html and user opted into analytics/marketing
  const allowAnyOptional = isCategoryAllowed('analytics') || isCategoryAllowed('marketing');
  if (!allowAnyOptional) return false;

  if (!window.__nashkaGtmInitializedIds.has(containerId)) {
    window.dataLayer?.push({
      'gtm.start': new Date().getTime(),
      event: 'gtm.js',
    });
    window.__nashkaGtmInitializedIds.add(containerId);
  }

  const script = document.createElement('script');
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.appendChild(script);

  return true;
}

export function initGoogleAnalyticsAndTagManager(): void {
  syncGoogleConsentMode();
  initGtmIfEligible();
  initDirectGa4FallbackIfEligible();
}

export function trackAnalyticsEvent(params: {
  eventName: TrackableEventName;
  eventId: string;
  customData?: Record<string, unknown>;
}): boolean {
  if (typeof window === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED || !TRACKING_CONFIG.GA4_ENABLED) return false;

  // Strictly block GA4 / Google Analytics events until analytics consent is granted
  const analyticsAllowed = isCategoryAllowed('analytics');
  if (!analyticsAllowed) return false;

  const dedupeKey = `${params.eventName}:${params.eventId}`;
  if (dispatchedAnalyticsKeys.has(dedupeKey)) {
    return false;
  }

  const gtmReady = initGtmIfEligible();
  const directGa4Ready = initDirectGa4FallbackIfEligible();
  if (!gtmReady && !directGa4Ready) {
    return false;
  }

  const safeData = sanitizeTrackingParams(params.customData);
  const ga4EventName = GA4_EVENT_NAME_MAP[params.eventName];

  // Primary channel: GTM dataLayer push with exact GA4 event names (single clean path when GTM is active)
  if (gtmReady) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: ga4EventName,
      nashka_event_name: params.eventName,
      ga4_event_name: ga4EventName,
      event_id: params.eventId,
      analytics_consent: 'granted',
      ...safeData,
    });
  } else if (directGa4Ready && typeof window.gtag === 'function') {
    // Direct GA4 fallback ONLY when GTM is absent and Measurement ID is explicitly supplied
    window.gtag('event', ga4EventName, {
      ...safeData,
      event_id: params.eventId,
      send_to: TRACKING_CONFIG.GA4_MEASUREMENT_ID,
    });
  }

  dispatchedAnalyticsKeys.add(dedupeKey);
  if (dispatchedAnalyticsKeys.size > 500) {
    const firstKey = dispatchedAnalyticsKeys.values().next().value;
    if (firstKey) dispatchedAnalyticsKeys.delete(firstKey);
  }

  return true;
}

export function resetAnalyticsServiceForTesting(): void {
  dispatchedAnalyticsKeys.clear();
  lastSyncedConsentSignature = 'false:false';
}
