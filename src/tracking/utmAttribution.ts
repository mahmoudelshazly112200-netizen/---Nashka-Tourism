/**
 * UTM & Ad Campaign Attribution Manager — NASHKA TOURISM
 *
 * - Captures utm_source, utm_medium, utm_campaign, utm_content, utm_term,
 *   fbclid, campaign_id, adset_id, and ad_id on entry.
 * - Derives and preserves Meta `_fbc` (`fb.1.<timestamp_ms>.<fbclid>`) without mutating case.
 * - Maintains distinct First Touch and Last Touch attribution records.
 * - Keeps data in volatile memory while consent is pending; persists to storage ONLY
 *   when optional analytics/marketing consent is granted, and clears storage if rejected.
 */

import { isCategoryAllowed } from './consentManager';
import { sanitizeAdIdentifierValue, sanitizeUtmValue } from './piiGuard';

export interface AttributionTouch {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  fbc?: string;
  campaign_id?: string;
  adset_id?: string;
  ad_id?: string;
  placement?: string;
  landingPath?: string;
  referrerHost?: string;
  capturedAtIso: string;
}

export interface AttributionSnapshot {
  firstTouch: AttributionTouch | null;
  lastTouch: AttributionTouch | null;
  fbc?: string;
  fbclid?: string;
}

const FIRST_TOUCH_KEY = 'nashka_utm_first_touch_v1';
const LAST_TOUCH_KEY = 'nashka_utm_last_touch_v1';
const SESSION_TOUCH_KEY = 'nashka_utm_session_v1';
const FIRST_TOUCH_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const LAST_TOUCH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredTouchEnvelope {
  expiresAtMs: number;
  data: AttributionTouch;
}

let memoryFirstTouch: AttributionTouch | null = null;
let memoryLastTouch: AttributionTouch | null = null;

function canPersistAttribution(): boolean {
  return isCategoryAllowed('marketing') || isCategoryAllowed('analytics');
}

function canPersistMarketingClickId(): boolean {
  return isCategoryAllowed('marketing');
}

function readCookieValue(name: string): string | undefined {
  if (typeof document === 'undefined' || !document.cookie) return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`).exec(document.cookie);
  return match ? decodeURIComponent(match[1]) : undefined;
}

function writeCookieFbcIfConsented(fbc: string | undefined): void {
  if (typeof document === 'undefined' || !fbc || !canPersistMarketingClickId()) return;
  try {
    const maxAgeSec = 90 * 24 * 60 * 60;
    const isSecure = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    document.cookie = `_fbc=${encodeURIComponent(fbc)}; path=/; max-age=${maxAgeSec}; SameSite=Lax${
      isSecure ? '; Secure' : ''
    }`;
  } catch {
    // Ignore cookie write restriction errors
  }
}

function clearFbcCookieIfRejected(): void {
  if (typeof document === 'undefined') return;
  try {
    if (!canPersistMarketingClickId() && readCookieValue('_fbc')) {
      document.cookie = '_fbc=; path=/; max-age=0; SameSite=Lax';
    }
  } catch {
    // Ignore cookie clear errors
  }
}

function readStoredTouch(storageKey: string): AttributionTouch | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTouchEnvelope>;
    if (!parsed?.data || typeof parsed.expiresAtMs !== 'number') {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    if (Date.now() > parsed.expiresAtMs) {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStoredTouch(storageKey: string, ttlMs: number, touch: AttributionTouch): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitizedForStorage: AttributionTouch = canPersistMarketingClickId()
      ? touch
      : {
          ...touch,
          fbclid: undefined,
          fbc: undefined,
        };
    const payload: StoredTouchEnvelope = {
      expiresAtMs: Date.now() + ttlMs,
      data: sanitizedForStorage,
    };
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function writeSessionTouch(touch: AttributionTouch): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitizedForStorage: AttributionTouch = canPersistMarketingClickId()
      ? touch
      : {
          ...touch,
          fbclid: undefined,
          fbc: undefined,
        };
    window.sessionStorage.setItem(SESSION_TOUCH_KEY, JSON.stringify(sanitizedForStorage));
  } catch {
    // Ignore sessionStorage errors
  }
}

function stripEmptyKeys(touch: AttributionTouch): AttributionTouch {
  const result: AttributionTouch = { capturedAtIso: touch.capturedAtIso };
  if (touch.utm_source) result.utm_source = touch.utm_source;
  if (touch.utm_medium) result.utm_medium = touch.utm_medium;
  if (touch.utm_campaign) result.utm_campaign = touch.utm_campaign;
  if (touch.utm_content) result.utm_content = touch.utm_content;
  if (touch.utm_term) result.utm_term = touch.utm_term;
  if (touch.fbclid) result.fbclid = touch.fbclid;
  if (touch.fbc) result.fbc = touch.fbc;
  if (touch.campaign_id) result.campaign_id = touch.campaign_id;
  if (touch.adset_id) result.adset_id = touch.adset_id;
  if (touch.ad_id) result.ad_id = touch.ad_id;
  if (touch.placement) result.placement = touch.placement;
  if (touch.landingPath) result.landingPath = touch.landingPath;
  if (touch.referrerHost) result.referrerHost = touch.referrerHost;
  return result;
}

function parseReferrerHost(referrer: string | undefined): string | undefined {
  if (!referrer) return undefined;
  try {
    const parsed = new URL(referrer);
    if (typeof window !== 'undefined' && parsed.hostname === window.location.hostname) {
      return undefined;
    }
    return sanitizeUtmValue(parsed.hostname, 80);
  } catch {
    return undefined;
  }
}

export function sanitizeFbclidValue(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().slice(0, 250);
  if (!trimmed) return undefined;
  // Preserve exact case per Meta CAPI click ID rules; reject spaces, HTML, or email chars
  if (!/^[A-Za-z0-9_.\-]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function isValidMetaBrowserIdentifier(raw: string | undefined): boolean {
  return Boolean(raw && /^fb\.\d+\.\d+\.[A-Za-z0-9_.\-]+$/.test(raw));
}

export function buildFbcFromFbclid(fbclid: string, timestampMs = Date.now()): string | undefined {
  const clean = sanitizeFbclidValue(fbclid);
  if (!clean) return undefined;
  return `fb.1.${Math.floor(timestampMs)}.${clean}`;
}

export function parseUtmTouchFromUrl(options?: {
  search?: string;
  pathname?: string;
  referrer?: string;
  nowMs?: number;
}): { touch: AttributionTouch; hasExplicitCampaignParams: boolean } {
  const searchStr =
    options?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const pathname =
    options?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const referrer =
    options?.referrer ?? (typeof document !== 'undefined' ? document.referrer : '');
  const nowMs = options?.nowMs ?? Date.now();

  const params = new URLSearchParams(searchStr);
  const utm_source = sanitizeUtmValue(params.get('utm_source'));
  const utm_medium = sanitizeUtmValue(params.get('utm_medium'));
  const utm_campaign = sanitizeUtmValue(params.get('utm_campaign'));
  const utm_content = sanitizeUtmValue(params.get('utm_content'));
  const utm_term = sanitizeUtmValue(params.get('utm_term'));
  const fbclid = sanitizeFbclidValue(params.get('fbclid'));
  const campaign_id = sanitizeAdIdentifierValue(params.get('campaign_id'));
  const adset_id = sanitizeAdIdentifierValue(params.get('adset_id'));
  const ad_id = sanitizeAdIdentifierValue(params.get('ad_id'));
  const placement = sanitizeUtmValue(params.get('placement'), 80);

  const rawFbcCookie = readCookieValue('_fbc');
  const fbcCookie = isValidMetaBrowserIdentifier(rawFbcCookie) ? rawFbcCookie : undefined;
  const fbc = fbclid ? buildFbcFromFbclid(fbclid, nowMs) : fbcCookie;
  const referrerHost = parseReferrerHost(referrer);

  const hasExplicitCampaignParams = Boolean(
    utm_source ||
      utm_medium ||
      utm_campaign ||
      utm_content ||
      utm_term ||
      fbclid ||
      campaign_id ||
      adset_id ||
      ad_id ||
      placement
  );

  const touch = stripEmptyKeys({
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,
    fbclid,
    fbc,
    campaign_id,
    adset_id,
    ad_id,
    placement,
    landingPath: pathname.slice(0, 120),
    referrerHost,
    capturedAtIso: new Date(nowMs).toISOString(),
  });

  return { touch, hasExplicitCampaignParams };
}

export function captureLandingAttribution(options?: {
  search?: string;
  pathname?: string;
  referrer?: string;
  nowMs?: number;
}): AttributionSnapshot {
  const { touch, hasExplicitCampaignParams } = parseUtmTouchFromUrl(options);

  const persistedAllowed = canPersistAttribution();
  if (persistedAllowed) {
    if (!memoryFirstTouch) {
      memoryFirstTouch = readStoredTouch(FIRST_TOUCH_KEY);
    }
    if (!memoryLastTouch) {
      memoryLastTouch = readStoredTouch(LAST_TOUCH_KEY);
    }
  }

  if (!memoryFirstTouch) {
    memoryFirstTouch = touch;
  } else if (
    hasExplicitCampaignParams &&
    !memoryFirstTouch.utm_source &&
    !memoryFirstTouch.fbclid &&
    !memoryFirstTouch.campaign_id
  ) {
    memoryFirstTouch = touch;
  }

  if (hasExplicitCampaignParams || !memoryLastTouch) {
    memoryLastTouch = touch;
  }

  if (persistedAllowed) {
    if (memoryFirstTouch) {
      writeStoredTouch(FIRST_TOUCH_KEY, FIRST_TOUCH_TTL_MS, memoryFirstTouch);
    }
    if (memoryLastTouch) {
      writeStoredTouch(LAST_TOUCH_KEY, LAST_TOUCH_TTL_MS, memoryLastTouch);
      writeSessionTouch(memoryLastTouch);
    }
    if (touch.fbc) {
      writeCookieFbcIfConsented(touch.fbc);
    }
  }

  return getAttributionSnapshot();
}

export function syncAttributionStorageWithConsent(): void {
  if (typeof window === 'undefined') return;

  if (!canPersistAttribution()) {
    try {
      window.localStorage.removeItem(FIRST_TOUCH_KEY);
      window.localStorage.removeItem(LAST_TOUCH_KEY);
      window.sessionStorage.removeItem(SESSION_TOUCH_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    clearFbcCookieIfRejected();
    return;
  }

  clearFbcCookieIfRejected();

  if (memoryFirstTouch) {
    writeStoredTouch(FIRST_TOUCH_KEY, FIRST_TOUCH_TTL_MS, memoryFirstTouch);
  }
  if (memoryLastTouch) {
    writeStoredTouch(LAST_TOUCH_KEY, LAST_TOUCH_TTL_MS, memoryLastTouch);
    writeSessionTouch(memoryLastTouch);
    if (memoryLastTouch.fbc) {
      writeCookieFbcIfConsented(memoryLastTouch.fbc);
    }
  }
}

export function getAttributionSnapshot(): AttributionSnapshot {
  const persistedAllowed = canPersistAttribution();
  const firstTouch =
    memoryFirstTouch ?? (persistedAllowed ? readStoredTouch(FIRST_TOUCH_KEY) : null);
  const lastTouch =
    memoryLastTouch ?? (persistedAllowed ? readStoredTouch(LAST_TOUCH_KEY) : null);

  const rawCookieFbc = readCookieValue('_fbc');
  const cookieFbc = isValidMetaBrowserIdentifier(rawCookieFbc) ? rawCookieFbc : undefined;
  const resolvedFbc = canPersistMarketingClickId()
    ? lastTouch?.fbc || cookieFbc || firstTouch?.fbc
    : undefined;
  const resolvedFbclid = canPersistMarketingClickId()
    ? lastTouch?.fbclid || firstTouch?.fbclid
    : undefined;

  return {
    firstTouch,
    lastTouch,
    fbc: resolvedFbc,
    fbclid: resolvedFbclid,
  };
}

export function getAttributionEventParams(): Record<string, string> {
  const { lastTouch, firstTouch } = getAttributionSnapshot();
  const active = lastTouch || firstTouch;
  if (!active) return {};

  const out: Record<string, string> = {};
  if (active.utm_source) out.utm_source = active.utm_source;
  if (active.utm_medium) out.utm_medium = active.utm_medium;
  if (active.utm_campaign) out.utm_campaign = active.utm_campaign;
  if (active.utm_content) out.utm_content = active.utm_content;
  if (active.utm_term) out.utm_term = active.utm_term;
  if (active.campaign_id) out.campaign_id = active.campaign_id;
  if (active.adset_id) out.adset_id = active.adset_id;
  if (active.ad_id) out.ad_id = active.ad_id;
  if (active.placement) out.placement = active.placement;
  return out;
}

export function resetAttributionMemoryForTesting(): void {
  memoryFirstTouch = null;
  memoryLastTouch = null;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(FIRST_TOUCH_KEY);
      window.localStorage.removeItem(LAST_TOUCH_KEY);
      window.sessionStorage.removeItem(SESSION_TOUCH_KEY);
    } catch {
      // Ignore
    }
  }
}
