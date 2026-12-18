/**
 * Domain & Environment Isolation Policy — NASHKA TOURISM
 *
 * Ensures live production Meta Pixel & Conversions API events are dispatched
 * strictly from the approved production domains (`sauditouristvisa.online` and
 * `www.sauditouristvisa.online`), blocking localhost, *.run.app, Google AI Studio,
 * and preview/staging environments unless sandboxed with a valid server test_event_code.
 */

export const PRODUCTION_TRACKING_HOSTNAMES = [
  'sauditouristvisa.online',
  'www.sauditouristvisa.online',
] as const;

const PRODUCTION_HOST_SET = new Set<string>(PRODUCTION_TRACKING_HOSTNAMES);

export function extractHostname(input: string | undefined | null): string {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) return '';

  try {
    if (raw.includes('://')) {
      return new URL(raw).hostname.toLowerCase().replace(/\.$/, '');
    }
    // Support host[:port] values (including bracketed IPv6)
    if (raw.startsWith('[')) {
      const endBracket = raw.indexOf(']');
      if (endBracket !== -1) {
        return raw.slice(1, endBracket).toLowerCase();
      }
    }
    const candidateUrl = new URL(`https://${raw}`);
    return candidateUrl.hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return raw.split('/')[0].split(':')[0].trim().toLowerCase().replace(/\.$/, '');
  }
}

export function isProductionTrackingHostname(input: string | undefined | null): boolean {
  const host = extractHostname(input);
  if (!host) return false;
  return PRODUCTION_HOST_SET.has(host);
}

export function isDevOrPreviewHostname(input: string | undefined | null): boolean {
  const host = extractHostname(input);
  if (!host) return true;
  if (isProductionTrackingHostname(host)) return false;

  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.run.app') ||
    host === 'aistudio.google.com' ||
    host.endsWith('.aistudio.google.com') ||
    host.endsWith('.googleusercontent.com') ||
    host.endsWith('.webcontainer.io') ||
    host.endsWith('.stackblitz.io') ||
    host.endsWith('.csb.app') ||
    true
  );
}

export function isValidMetaTestEventCode(code: string | undefined | null): boolean {
  const trimmed = String(code || '').trim();
  return /^[A-Za-z0-9_-]{4,32}$/.test(trimmed);
}

export interface TrackingEnvironmentPolicyResult {
  mode: 'production' | 'sandbox_test' | 'blocked';
  isProductionOrigin: boolean;
  allowBrowserPixel: boolean;
  allowCapi: boolean;
  enforcedTestEventCode?: string;
  reason: string;
}

export function evaluateTrackingEnvironmentPolicy(input: {
  hostname?: string | null;
  eventSourceUrl?: string | null;
  ancestorOrigins?: readonly string[];
  referrer?: string | null;
  isFramed?: boolean;
  serverTestEventCode?: string | null;
}): TrackingEnvironmentPolicyResult {
  const normalizedTestCode = String(input.serverTestEventCode || '').trim();
  const hasValidTestCode = isValidMetaTestEventCode(normalizedTestCode);

  const primaryHostOk = input.hostname
    ? isProductionTrackingHostname(input.hostname)
    : false;
  const sourceUrlHostOk = input.eventSourceUrl
    ? isProductionTrackingHostname(input.eventSourceUrl)
    : true;

  const hasNonProdAncestor = Array.isArray(input.ancestorOrigins)
    ? input.ancestorOrigins.some((origin) => {
        const host = extractHostname(origin);
        return Boolean(host) && !isProductionTrackingHostname(host);
      })
    : false;

  const framedByNonProdReferrer =
    Boolean(input.isFramed) &&
    Boolean(input.referrer) &&
    !isProductionTrackingHostname(input.referrer);

  const isProductionOrigin =
    primaryHostOk && sourceUrlHostOk && !hasNonProdAncestor && !framedByNonProdReferrer;

  if (isProductionOrigin) {
    return {
      mode: hasValidTestCode ? 'sandbox_test' : 'production',
      isProductionOrigin: true,
      allowBrowserPixel: true,
      allowCapi: true,
      ...(hasValidTestCode ? { enforcedTestEventCode: normalizedTestCode } : {}),
      reason: hasValidTestCode ? 'production_with_test_code' : 'production_domain_verified',
    };
  }

  // Non-production domains (localhost, *.run.app, Google AI Studio, staging)
  // NEVER allow Browser Pixel on non-production domains to protect ad account signal purity.
  // Server CAPI is ONLY allowed when an explicit server-side META_TEST_EVENT_CODE is configured.
  if (hasValidTestCode) {
    return {
      mode: 'sandbox_test',
      isProductionOrigin: false,
      allowBrowserPixel: false,
      allowCapi: true,
      enforcedTestEventCode: normalizedTestCode,
      reason: 'non_production_sandbox_with_test_event_code',
    };
  }

  return {
    mode: 'blocked',
    isProductionOrigin: false,
    allowBrowserPixel: false,
    allowCapi: false,
    reason: 'non_production_origin_blocked',
  };
}

export function getBrowserTrackingPolicy(): TrackingEnvironmentPolicyResult {
  if (typeof window === 'undefined') {
    return {
      mode: 'blocked',
      isProductionOrigin: false,
      allowBrowserPixel: false,
      allowCapi: false,
      reason: 'ssr_or_non_browser',
    };
  }

  let ancestorOrigins: string[] = [];
  try {
    if (window.location?.ancestorOrigins) {
      ancestorOrigins = Array.from(window.location.ancestorOrigins);
    }
  } catch {
    ancestorOrigins = [];
  }

  let isFramed = false;
  try {
    isFramed = window.self !== window.top;
  } catch {
    isFramed = true;
  }

  return evaluateTrackingEnvironmentPolicy({
    hostname: window.location?.hostname || '',
    eventSourceUrl: window.location?.href || '',
    ancestorOrigins,
    referrer: typeof document !== 'undefined' ? document.referrer : '',
    isFramed,
  });
}
