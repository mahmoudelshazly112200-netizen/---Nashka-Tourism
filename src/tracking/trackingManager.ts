/**
 * Central Tracking Orchestrator — NASHKA TOURISM
 *
 * Coordinates Meta Pixel, Server-Side Meta Conversions API, GA4/GTM, UTM Attribution,
 * Consent Management, Event ID Deduplication, Domain Isolation, and PII Protection.
 */

import { VISA_SERVICE_CONFIG } from '../constants/brand';
import {
  initGoogleAnalyticsAndTagManager,
  syncGoogleConsentMode,
  trackAnalyticsEvent,
} from './analyticsService';
import { dispatchServerConversionEvent } from './capiClient';
import { TRACKING_CONFIG } from './config';
import { ConsentState, isCategoryAllowed } from './consentManager';
import { getBrowserTrackingPolicy } from './domainPolicy';
import {
  ActionTrackingMetadata,
  buildOrderConversionEventId,
  ConfirmedConversionInput,
  CUSTOM_EVENTS,
  FormErrorTrackingMetadata,
  generateTrackingEventId,
  META_STANDARD_EVENTS,
  TrackableEventName,
} from './events';
import {
  initMetaPixel,
  revokeMetaPixelConsent,
  trackMetaPixelEvent,
} from './metaPixel';
import { sanitizeTrackingParams } from './piiGuard';
import {
  captureLandingAttribution,
  getAttributionEventParams,
  syncAttributionStorageWithConsent,
} from './utmAttribution';

const CONFIRMED_CONVERSIONS_STORAGE_KEY = 'nashka_dispatched_conversions_v1';
const ACTION_THROTTLE_MS = 650;

let lastTrackedPageRouteKey = '';
let lastTrackedViewContentRouteKey = '';
let hasTrackedFormViewInSession = false;
let pendingInitialRoute: { pathname: string; search: string } | null = null;
const lastActionTimestamps = new Map<string, number>();
const memoryDispatchedConversions = new Set<string>();

function isAdminRoute(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isServiceContentRoute(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/apply' ||
    pathname === '/faq' ||
    pathname === '/saudi-electronic-tourist-visa' ||
    pathname === '/umrah-visa'
  );
}

function readStoredDispatchedConversions(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.sessionStorage.getItem(CONFIRMED_CONVERSIONS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    }
  } catch {
    // Ignore storage errors
  }
  return new Set();
}

function markConversionDispatched(referenceId: string): void {
  memoryDispatchedConversions.add(referenceId);
  if (typeof window === 'undefined') return;
  try {
    const existing = readStoredDispatchedConversions();
    existing.add(referenceId);
    const trimmed = Array.from(existing).slice(-25);
    window.sessionStorage.setItem(
      CONFIRMED_CONVERSIONS_STORAGE_KEY,
      JSON.stringify(trimmed)
    );
  } catch {
    // Ignore storage errors
  }
}

function hasConversionAlreadyDispatched(referenceId: string): boolean {
  if (memoryDispatchedConversions.has(referenceId)) return true;
  return readStoredDispatchedConversions().has(referenceId);
}

function isThrottledAction(actionKey: string): boolean {
  const now = Date.now();
  const prev = lastActionTimestamps.get(actionKey);
  if (prev !== undefined && now - prev < ACTION_THROTTLE_MS) {
    return true;
  }
  lastActionTimestamps.set(actionKey, now);
  return false;
}

function dispatchUnifiedEvent(options: {
  eventName: TrackableEventName;
  isStandardMeta: boolean;
  eventIdPrefix: string;
  explicitEventId?: string;
  params?: Record<string, unknown>;
  sendToCapi?: boolean;
  confirmedReferenceId?: string;
}): string | null {
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return null;

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  if (isAdminRoute(pathname)) return null;

  const marketingAllowed = isCategoryAllowed('marketing');
  const analyticsAllowed = isCategoryAllowed('analytics');
  if (!marketingAllowed && !analyticsAllowed) {
    return null;
  }

  const eventId =
    options.explicitEventId || generateTrackingEventId(options.eventIdPrefix);
  const utmParams = getAttributionEventParams();
  const mergedParams = sanitizeTrackingParams({
    service_line: 'saudi_tourist_visa',
    market: 'EG',
    ...utmParams,
    ...(options.params ?? {}),
  });

  if (marketingAllowed) {
    trackMetaPixelEvent({
      eventName: options.eventName,
      isStandard: options.isStandardMeta,
      customData: mergedParams,
      eventId,
    });

    if (options.sendToCapi) {
      void dispatchServerConversionEvent({
        eventName: options.eventName,
        eventId,
        customData: mergedParams,
        referenceId: options.confirmedReferenceId,
      });
    }
  }

  if (analyticsAllowed) {
    trackAnalyticsEvent({
      eventName: options.eventName,
      eventId,
      customData: mergedParams,
    });
  }

  return eventId;
}

export function initializeTrackingSession(pathname: string, search: string): void {
  if (typeof window === 'undefined') return;
  captureLandingAttribution({
    search,
    pathname,
    referrer: typeof document !== 'undefined' ? document.referrer : '',
  });

  if (isAdminRoute(pathname)) return;
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return;

  const policy = getBrowserTrackingPolicy();
  syncGoogleConsentMode();
  if (policy.allowBrowserPixel && isCategoryAllowed('marketing')) {
    initMetaPixel();
  }
  if (
    policy.isProductionOrigin &&
    (isCategoryAllowed('analytics') || isCategoryAllowed('marketing'))
  ) {
    initGoogleAnalyticsAndTagManager();
  }
}

export function handleTrackingConsentUpdated(state: ConsentState): void {
  syncAttributionStorageWithConsent();
  syncGoogleConsentMode();

  const policy = getBrowserTrackingPolicy();

  if (state.marketing && TRACKING_CONFIG.TRACKING_ENABLED && policy.allowBrowserPixel) {
    initMetaPixel();
  } else {
    revokeMetaPixelConsent();
  }

  if (
    (state.analytics || state.marketing) &&
    TRACKING_CONFIG.TRACKING_ENABLED &&
    policy.isProductionOrigin
  ) {
    initGoogleAnalyticsAndTagManager();
  }

  // Flush deferred initial page view & view content if user just granted consent on the same route
  if (
    pendingInitialRoute &&
    !isAdminRoute(pendingInitialRoute.pathname) &&
    (isCategoryAllowed('marketing') || isCategoryAllowed('analytics'))
  ) {
    const routeToFlush = pendingInitialRoute;
    pendingInitialRoute = null;
    trackPageView(routeToFlush.pathname, routeToFlush.search);
    if (isServiceContentRoute(routeToFlush.pathname)) {
      trackViewContent(routeToFlush.pathname);
    }
  }
}

export function trackPageView(pathname: string, search = ''): string | null {
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return null;
  if (isAdminRoute(pathname)) return null;

  captureLandingAttribution({ search, pathname });

  if (!isCategoryAllowed('marketing') && !isCategoryAllowed('analytics')) {
    pendingInitialRoute = { pathname, search };
    return null;
  }

  const routeKey = `${pathname}${search}`;
  if (lastTrackedPageRouteKey === routeKey) {
    return null;
  }
  lastTrackedPageRouteKey = routeKey;
  pendingInitialRoute = null;

  // Reset form view guard when navigating away from /apply so returning tracks FormView once
  if (pathname !== '/apply') {
    hasTrackedFormViewInSession = false;
  }

  return dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.PAGE_VIEW,
    isStandardMeta: true,
    eventIdPrefix: 'pv',
    params: {
      page_path: pathname,
      page_title:
        typeof document !== 'undefined' ? document.title.slice(0, 120) : undefined,
    },
    sendToCapi: true,
  });
}

export function trackViewContent(pathname: string): string | null {
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return null;
  if (isAdminRoute(pathname) || !isServiceContentRoute(pathname)) return null;

  if (!isCategoryAllowed('marketing') && !isCategoryAllowed('analytics')) {
    return null;
  }

  if (lastTrackedViewContentRouteKey === pathname) {
    return null;
  }
  lastTrackedViewContentRouteKey = pathname;

  const contentName =
    pathname === '/apply'
      ? 'Saudi Tourist Visa Application Form'
      : pathname === '/faq'
      ? 'Saudi Tourist Visa FAQ'
      : pathname === '/umrah-visa'
      ? 'Umrah & Visit Information Guide'
      : 'Saudi Tourist Visa Landing Page';

  return dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.VIEW_CONTENT,
    isStandardMeta: true,
    eventIdPrefix: 'vc',
    params: {
      content_name: contentName,
      content_category: 'Saudi Tourist Visa',
      content_type: 'service',
      currency: VISA_SERVICE_CONFIG.currencyCode,
      value: VISA_SERVICE_CONFIG.pricePerPersonEgp,
      page_path: pathname,
    },
    sendToCapi: true,
  });
}

export function trackCtaClick(meta: ActionTrackingMetadata): string | null {
  if (isThrottledAction(`cta:${meta.button_name}:${meta.button_location}`)) {
    return null;
  }

  return dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.CTA_CLICK,
    isStandardMeta: false,
    eventIdPrefix: 'cta',
    params: {
      button_name: meta.button_name,
      button_location: meta.button_location,
      section_name: meta.section_name,
      event_source: meta.event_source || 'web_ui',
      target_path: meta.target_path,
    },
  });
}

export function trackWhatsAppClick(meta: ActionTrackingMetadata): void {
  if (isThrottledAction(`wa:${meta.button_name}:${meta.button_location}`)) {
    return;
  }

  const baseParams = {
    button_name: meta.button_name,
    button_location: meta.button_location,
    section_name: meta.section_name,
    event_source: meta.event_source || 'web_ui',
    contact_method: 'whatsapp',
  };

  dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.WHATSAPP_CLICK,
    isStandardMeta: false,
    eventIdPrefix: 'wa',
    params: baseParams,
  });

  dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.CONTACT,
    isStandardMeta: true,
    eventIdPrefix: 'cnt',
    params: baseParams,
    sendToCapi: true,
  });
}

export function trackPhoneClick(meta: ActionTrackingMetadata): void {
  if (isThrottledAction(`ph:${meta.button_name}:${meta.button_location}`)) {
    return;
  }

  const baseParams = {
    button_name: meta.button_name,
    button_location: meta.button_location,
    section_name: meta.section_name,
    event_source: meta.event_source || 'web_ui',
    contact_method: 'phone',
  };

  dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.PHONE_CLICK,
    isStandardMeta: false,
    eventIdPrefix: 'ph',
    params: baseParams,
  });

  dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.CONTACT,
    isStandardMeta: true,
    eventIdPrefix: 'cnt',
    params: baseParams,
    sendToCapi: true,
  });
}

export function trackEmailClick(meta: ActionTrackingMetadata): void {
  if (isThrottledAction(`em:${meta.button_name}:${meta.button_location}`)) {
    return;
  }

  dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.CONTACT,
    isStandardMeta: true,
    eventIdPrefix: 'cnt',
    params: {
      button_name: meta.button_name,
      button_location: meta.button_location,
      section_name: meta.section_name,
      event_source: meta.event_source || 'web_ui',
      contact_method: 'email',
    },
    sendToCapi: true,
  });
}

export function trackFormView(stepNumber = 1): string | null {
  if (hasTrackedFormViewInSession) {
    return null;
  }
  const eventId = dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.FORM_VIEW,
    isStandardMeta: false,
    eventIdPrefix: 'fv',
    params: {
      content_name: 'Saudi Tourist Visa Application Form',
      step_number: stepNumber,
      section_name: 'visa_application_form',
      event_source: 'apply_page',
    },
  });
  if (eventId) {
    hasTrackedFormViewInSession = true;
  }
  return eventId;
}

export function resetFormViewTracking(): void {
  hasTrackedFormViewInSession = false;
}

export function trackFormStart(stepNumber = 1): string | null {
  return dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.FORM_START,
    isStandardMeta: false,
    eventIdPrefix: 'fs',
    params: {
      content_name: 'Saudi Tourist Visa Application Form',
      step_number: stepNumber,
      section_name: 'visa_application_form',
      event_source: 'apply_page',
    },
  });
}

export function trackFormError(meta: FormErrorTrackingMetadata): string | null {
  const sig = `${meta.error_type}:${meta.step_number}:${meta.invalid_fields.join(',')}`;
  if (isThrottledAction(`ferr:${sig}`)) {
    return null;
  }

  return dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.FORM_ERROR,
    isStandardMeta: false,
    eventIdPrefix: 'fe',
    params: {
      error_type: meta.error_type,
      step_number: meta.step_number,
      error_count: meta.error_count,
      invalid_fields: meta.invalid_fields,
      section_name: 'visa_application_form',
      event_source: 'apply_page',
    },
  });
}

export function trackFormSubmitAttempt(applicantsCount: number): string | null {
  if (isThrottledAction('form_submit_attempt')) {
    return null;
  }

  return dispatchUnifiedEvent({
    eventName: CUSTOM_EVENTS.FORM_SUBMIT_ATTEMPT,
    isStandardMeta: false,
    eventIdPrefix: 'fsa',
    params: {
      content_name: 'Saudi Tourist Visa Application',
      num_items: applicantsCount,
      section_name: 'visa_application_form',
      event_source: 'apply_page',
    },
  });
}

/**
 * Fires ONLY `Lead` (never duplicate SubmitApplication, and NEVER Purchase)
 * ONLY after confirmed server/database save with a real `referenceId`.
 * Uses deterministic order-scoped `event_id` (`lead_<REF>`) so Pixel and Server CAPI
 * deduplicate identically even across retries or refreshes.
 */
export function trackConfirmedConversion(input: ConfirmedConversionInput): {
  dispatched: boolean;
  leadEventId: string | null;
  submitAppEventId: string | null;
} {
  const cleanRef = input.referenceId.trim();
  if (!cleanRef || hasConversionAlreadyDispatched(cleanRef)) {
    return { dispatched: false, leadEventId: null, submitAppEventId: null };
  }

  markConversionDispatched(cleanRef);

  const safeValue =
    Number.isFinite(input.totalAmountEgp) && input.totalAmountEgp > 0
      ? input.totalAmountEgp
      : VISA_SERVICE_CONFIG.pricePerPersonEgp;
  const safeCount =
    Number.isInteger(input.applicantsCount) && input.applicantsCount > 0
      ? input.applicantsCount
      : 1;

  const deterministicLeadEventId = buildOrderConversionEventId('Lead', cleanRef);

  // Note: referenceId is NEVER put inside `params` sent to Pixel/GA4;
  // it is passed separately solely for server-side verification & EMQ enrichment inside /api/events/dispatch.
  const conversionParams = {
    content_name: 'Saudi Tourist Visa Application',
    content_category: 'Visa Service',
    content_type: 'service',
    currency: VISA_SERVICE_CONFIG.currencyCode,
    value: safeValue,
    num_items: safeCount,
    section_name: 'visa_application_form',
    event_source: 'server_confirmed_submission',
  };

  const leadEventId = dispatchUnifiedEvent({
    eventName: META_STANDARD_EVENTS.LEAD,
    isStandardMeta: true,
    eventIdPrefix: 'lead',
    explicitEventId: deterministicLeadEventId,
    params: conversionParams,
    sendToCapi: true,
    confirmedReferenceId: cleanRef,
  });

  return {
    dispatched: Boolean(leadEventId),
    leadEventId,
    submitAppEventId: null,
  };
}

export function resetTrackingRuntimeForTesting(): void {
  lastTrackedPageRouteKey = '';
  lastTrackedViewContentRouteKey = '';
  hasTrackedFormViewInSession = false;
  pendingInitialRoute = null;
  lastActionTimestamps.clear();
  memoryDispatchedConversions.clear();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(CONFIRMED_CONVERSIONS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}
