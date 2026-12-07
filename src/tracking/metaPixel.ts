/**
 * Meta Pixel Service — NASHKA TOURISM
 *
 * - Dynamically loads fbevents.js asynchronously (non-blocking) ONLY when
 *   TRACKING_ENABLED is true, META_PIXEL_ID is valid, and marketing consent is granted.
 * - Prevents duplicate `fbq('init', pixelId)` across re-renders or React StrictMode.
 * - Deduplicates repeated event dispatches using `eventName:eventId`.
 * - Sends standard Meta events via `fbq('track', ...)` and custom events via `fbq('trackCustom', ...)`.
 */

import { isValidMetaPixelId, TRACKING_CONFIG } from './config';
import { isCategoryAllowed } from './consentManager';
import { TrackableEventName } from './events';
import { sanitizeTrackingParams } from './piiGuard';

type FbqCommand = (
  action: 'init' | 'track' | 'trackCustom' | 'consent',
  arg1: string,
  arg2?: Record<string, unknown>,
  arg3?: { eventID?: string }
) => void;

interface FbqQueueFunction extends FbqCommand {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: (...args: unknown[]) => number;
  loaded?: boolean;
  version?: string;
}

declare global {
  interface Window {
    fbq?: FbqQueueFunction;
    _fbq?: FbqQueueFunction;
    __nashkaMetaPixelInitializedIds?: Set<string>;
  }
}

const META_PIXEL_SCRIPT_ID = 'nashka-meta-pixel-script';
const META_PIXEL_NOSCRIPT_ID = 'nashka-meta-pixel-noscript';
const dispatchedPixelKeys = new Set<string>();

function detectDomMetaPixelId(): string {
  if (typeof document === 'undefined') return '';
  const noscriptEl = document.getElementById(META_PIXEL_NOSCRIPT_ID);
  const rawHtml = noscriptEl?.textContent || noscriptEl?.innerHTML || '';
  const match = rawHtml.match(/facebook\.com\/tr\?id=(\d{10,20})/i);
  return match?.[1] || '';
}

function resolveActivePixelId(): string {
  const configured = TRACKING_CONFIG.META_PIXEL_ID;
  if (isValidMetaPixelId(configured)) return configured;
  const fromDom = detectDomMetaPixelId();
  return isValidMetaPixelId(fromDom) ? fromDom : '';
}

function getInitializedSet(): Set<string> {
  if (typeof window === 'undefined') {
    return new Set<string>();
  }
  if (!window.__nashkaMetaPixelInitializedIds) {
    window.__nashkaMetaPixelInitializedIds = new Set<string>();
  }
  return window.__nashkaMetaPixelInitializedIds;
}

function ensureFbqStub(): FbqQueueFunction | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  if (typeof window.fbq === 'function') {
    return window.fbq;
  }

  const fbqFn: FbqQueueFunction = function (...args: unknown[]) {
    if (fbqFn.callMethod) {
      fbqFn.callMethod.apply(fbqFn, args);
    } else if (fbqFn.queue) {
      fbqFn.queue.push(args);
    }
  } as FbqQueueFunction;

  fbqFn.push = (...args: unknown[]) => {
    fbqFn.apply(null, args as Parameters<FbqCommand>);
    return fbqFn.queue?.length ?? 0;
  };
  fbqFn.loaded = true;
  fbqFn.version = '2.0';
  fbqFn.queue = [];

  window.fbq = fbqFn;
  if (!window._fbq) {
    window._fbq = fbqFn;
  }

  return fbqFn;
}

function injectMetaPixelScript(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(META_PIXEL_SCRIPT_ID)) return;

  const existing = document.querySelector('script[src*="connect.facebook.net/"][src*="fbevents.js"]');
  if (existing) return;

  const script = document.createElement('script');
  script.id = META_PIXEL_SCRIPT_ID;
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  const firstScript = document.getElementsByTagName('script')[0];
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
}

export function initMetaPixel(): boolean {
  if (typeof window === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return false;
  if (!isCategoryAllowed('marketing')) return false;

  const pixelId = resolveActivePixelId();
  if (!pixelId) return false;

  const fbq = ensureFbqStub();
  if (!fbq) return false;

  injectMetaPixelScript();

  const initializedSet = getInitializedSet();
  if (initializedSet.has(pixelId)) {
    fbq('consent', 'grant');
    return true;
  }

  fbq('consent', 'grant');
  fbq('init', pixelId);
  initializedSet.add(pixelId);
  return true;
}

export function revokeMetaPixelConsent(): void {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  window.fbq('consent', 'revoke');
}

export function trackMetaPixelEvent(params: {
  eventName: TrackableEventName;
  isStandard: boolean;
  customData?: Record<string, unknown>;
  eventId: string;
}): boolean {
  if (typeof window === 'undefined') return false;
  if (!TRACKING_CONFIG.TRACKING_ENABLED) return false;
  if (!isCategoryAllowed('marketing')) return false;

  const pixelId = resolveActivePixelId();
  if (!pixelId) return false;

  const dedupeKey = `${params.eventName}:${params.eventId}`;
  if (dispatchedPixelKeys.has(dedupeKey)) {
    return false;
  }

  const ready = initMetaPixel();
  if (!ready || typeof window.fbq !== 'function') return false;

  const safeData = sanitizeTrackingParams(params.customData);
  const method = params.isStandard ? 'track' : 'trackCustom';

  window.fbq(method, params.eventName, safeData, { eventID: params.eventId });
  dispatchedPixelKeys.add(dedupeKey);

  if (dispatchedPixelKeys.size > 500) {
    const firstKey = dispatchedPixelKeys.values().next().value;
    if (firstKey) dispatchedPixelKeys.delete(firstKey);
  }

  return true;
}

export function readFbpCookie(): string | undefined {
  if (typeof document === 'undefined' || !document.cookie) return undefined;
  const match = /(?:^|;\s*)_fbp=([^;]+)/.exec(document.cookie);
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function isMetaPixelInitialized(): boolean {
  if (typeof window === 'undefined') return false;
  const pixelId = resolveActivePixelId();
  return Boolean(pixelId && getInitializedSet().has(pixelId));
}
