/**
 * Client Bridge to Server-Side Meta Conversions API — NASHKA TOURISM
 *
 * - Communicates ONLY with our first-party Express endpoint (`/api/events/dispatch`).
 * - NEVER touches, imports, or stores Meta Access Tokens in browser code.
 * - Blocks dispatch on non-production origins unless an explicit `META_TEST_EVENT_CODE`
 *   sandbox test code is configured for intentional CAPI QA testing.
 * - Forwards ONLY non-PII event parameters, matching `event_id`, `_fbp`, `_fbc`, and
 *   confirmed `referenceId` (for server verification & EMQ enrichment on `Lead`).
 */

import { TRACKING_CONFIG } from './config';
import { isCategoryAllowed } from './consentManager';
import { getBrowserTrackingPolicy, isValidMetaTestEventCode } from './domainPolicy';
import { TrackableEventName } from './events';
import { readFbpCookie } from './metaPixel';
import { sanitizeTrackingParams } from './piiGuard';
import { getAttributionSnapshot } from './utmAttribution';

export interface CapiDispatchRequestPayload {
  eventName: TrackableEventName;
  eventId: string;
  eventSourceUrl: string;
  customData: Record<string, unknown>;
  fbp?: string;
  fbc?: string;
  referenceId?: string;
  testEventCode?: string;
  marketingConsent: boolean;
}

const dispatchedCapiKeys = new Set<string>();

export async function dispatchServerConversionEvent(params: {
  eventName: TrackableEventName;
  eventId: string;
  customData?: Record<string, unknown>;
  referenceId?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return false;
  if (!TRACKING_CONFIG.META_CAPI_ENABLED) return false;
  if (!isCategoryAllowed('marketing')) return false;

  // Enforce environment isolation on frontend before issuing CAPI bridge request
  const policy = getBrowserTrackingPolicy();
  const hasExplicitClientTestCode = isValidMetaTestEventCode(
    TRACKING_CONFIG.META_TEST_EVENT_CODE
  );
  if (!policy.isProductionOrigin && !hasExplicitClientTestCode) {
    return false;
  }

  const dedupeKey = `${params.eventName}:${params.eventId}`;
  if (dispatchedCapiKeys.has(dedupeKey)) {
    return false;
  }
  dispatchedCapiKeys.add(dedupeKey);

  const attribution = getAttributionSnapshot();
  const payload: CapiDispatchRequestPayload = {
    eventName: params.eventName,
    eventId: params.eventId,
    eventSourceUrl: `${window.location.origin}${window.location.pathname}`,
    customData: sanitizeTrackingParams(params.customData),
    fbp: readFbpCookie(),
    fbc: attribution.fbc,
    referenceId: params.referenceId,
    testEventCode: hasExplicitClientTestCode
      ? TRACKING_CONFIG.META_TEST_EVENT_CODE
      : undefined,
    marketingConsent: true,
  };

  try {
    const response = await fetch(TRACKING_CONFIG.CAPI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    if (!response.ok) {
      dispatchedCapiKeys.delete(dedupeKey);
      return false;
    }
    return true;
  } catch {
    dispatchedCapiKeys.delete(dedupeKey);
    return false;
  }
}

export function resetCapiClientForTesting(): void {
  dispatchedCapiKeys.clear();
}
