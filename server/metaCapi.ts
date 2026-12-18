/**
 * Server-Side Meta Conversions API (CAPI) Service — NASHKA TOURISM
 *
 * Security & Quality Guarantees:
 * - Reads `META_ACCESS_TOKEN`, `META_PIXEL_ID`, `META_CAPI_ENABLED`, `META_GRAPH_API_VERSION`,
 *   and `META_TEST_EVENT_CODE` exclusively from server environment variables (`process.env`).
 * - Enforces single official Meta Pixel ID (`571071882231100`) and Graph API v25.0 by default.
 * - Blocks non-production origins unless an explicit server-side `META_TEST_EVENT_CODE` activates
 *   isolated `sandbox_test` mode.
 * - Never exposes `META_ACCESS_TOKEN` or applicant PII in responses, client bundles, or logs.
 * - Normalizes Egyptian phone numbers to E.164 digits (`201xxxxxxxxx`) and hashes `ph`, `fn`,
 *   `em`, `external_id`, `country` with SHA-256 per Meta EMQ specification while keeping
 *   `fbp`, `fbc`, `client_ip_address`, `client_user_agent` unhashed.
 * - Uses atomic SQLite locking & state persistence (`capiStore.ts`) so concurrent or repeated
 *   requests cannot double-send once confirmed (`sent`), while transient errors remain retryable
 *   with exact `event_id` preservation and sanitized Meta `code` / `error_subcode` diagnostics.
 */

import crypto from 'node:crypto';
import {
  APPROVED_META_PIXEL_ID,
  isApprovedMetaPixelId,
} from '../src/tracking/config.ts';
import {
  evaluateTrackingEnvironmentPolicy,
  isValidMetaTestEventCode,
} from '../src/tracking/domainPolicy.ts';
import {
  acquireCapiDispatchSlot,
  configureCapiDbPathForTesting,
  getCapiDispatchSummary,
  markCapiDispatchFailed,
  markCapiDispatchSent,
  type CapiDispatchSummary,
} from './capiStore.ts';

export const DEFAULT_META_GRAPH_API_VERSION = 'v25.0';

export type SupportedCapiEventName =
  | 'PageView'
  | 'ViewContent'
  | 'Lead'
  | 'QualifiedLead'
  | 'Purchase'
  | 'SubmitApplication'
  | 'Contact';

const ALLOWED_CAPI_EVENTS = new Set<string>([
  'PageView',
  'ViewContent',
  'Lead',
  'QualifiedLead',
  'Purchase',
  'SubmitApplication',
  'Contact',
]);

const ALLOWED_CUSTOM_DATA_KEYS = new Set([
  'content_name',
  'content_category',
  'content_type',
  'currency',
  'value',
  'num_items',
  'order_id',
  'button_name',
  'button_location',
  'section_name',
  'event_source',
  'contact_method',
  'page_path',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'campaign_id',
  'adset_id',
  'ad_id',
  'placement',
  'service_line',
  'market',
]);

const DEDUPE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const inFlightDispatches = new Map<string, Promise<CapiDispatchResult>>();

export interface ServerCapiConfig {
  enabled: boolean;
  pixelId: string;
  accessToken: string;
  graphApiVersion: string;
  testEventCode: string;
}

export interface MetaGraphErrorBody {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
  error_user_title?: string;
  error_user_msg?: string;
  fbtrace_id?: string;
  is_transient?: boolean;
}

export interface CapiDispatchResult {
  sent: boolean;
  deduplicated?: boolean;
  skippedReason?: string;
  eventsReceived?: number;
  attempts?: number;
  mode?: 'production' | 'sandbox_test' | 'blocked';
  eventId?: string;
  httpStatus?: number;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  metaErrorType?: string;
  metaErrorMessage?: string;
  fbtraceId?: string;
}

export interface MetaTokenAndPixelDiagnostics {
  checkedAtIso: string;
  graphApiVersion: string;
  pixelId: string;
  capiEnabled: boolean;
  tokenConfigured: boolean;
  testModeActive: boolean;
  pixelVerified: boolean;
  pixelName?: string;
  pixelUnavailable?: boolean;
  pixelLastFiredTime?: string;
  tokenValid?: boolean;
  tokenType?: string;
  tokenAppId?: string;
  tokenExpiresAtIso?: string;
  tokenDataAccessExpiresAtIso?: string;
  scopes?: string[];
  permissions?: Array<{ permission: string; status: string }>;
  errorHttpStatus?: number;
  errorCode?: number;
  errorSubcode?: number;
  errorType?: string;
  errorMessage?: string;
  fbtraceId?: string;
  storeSummary: CapiDispatchSummary;
}

export function redactMetaSensitiveText(raw: string, accessToken?: string): string {
  let cleaned = String(raw || '');
  if (accessToken && accessToken.length >= 6) {
    cleaned = cleaned.split(accessToken).join('[REDACTED_TOKEN]');
  }
  cleaned = cleaned
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [REDACTED]')
    .replace(/\bEAA[A-Za-z0-9]{12,}\b/g, '[REDACTED_TOKEN]')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?:\+?20|0020|0)?1[0125]\d{8}\b/g, '[REDACTED_PHONE]');
  return cleaned.trim().slice(0, 400);
}

export function sanitizeMetaErrorDiagnostics(
  httpStatus: number,
  rawError: MetaGraphErrorBody | undefined,
  accessToken?: string
): {
  httpStatus: number;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  metaErrorType?: string;
  metaErrorMessage: string;
  fbtraceId?: string;
  isTransient: boolean;
} {
  const code = typeof rawError?.code === 'number' ? rawError.code : undefined;
  const subcode = typeof rawError?.error_subcode === 'number' ? rawError.error_subcode : undefined;
  const type = typeof rawError?.type === 'string' ? rawError.type.trim().slice(0, 80) : undefined;
  const fbtraceId =
    typeof rawError?.fbtrace_id === 'string' ? rawError.fbtrace_id.trim().slice(0, 80) : undefined;

  const combinedMsgParts = [
    rawError?.message,
    rawError?.error_user_title,
    rawError?.error_user_msg,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => redactMetaSensitiveText(v, accessToken));

  const metaErrorMessage =
    combinedMsgParts.join(' — ') || `HTTP ${httpStatus}`;

  const isTransient =
    httpStatus === 429 ||
    httpStatus >= 500 ||
    rawError?.is_transient === true ||
    code === 1 ||
    code === 2 ||
    code === 4 ||
    code === 17 ||
    code === 341;

  return {
    httpStatus,
    ...(code !== undefined ? { metaErrorCode: code } : {}),
    ...(subcode !== undefined ? { metaErrorSubcode: subcode } : {}),
    ...(type ? { metaErrorType: type } : {}),
    metaErrorMessage,
    ...(fbtraceId ? { fbtraceId } : {}),
    isTransient,
  };
}

export function getServerCapiConfig(): ServerCapiConfig {
  const enabledRaw = String(process.env.META_CAPI_ENABLED ?? 'true')
    .trim()
    .toLowerCase();
  const enabled = enabledRaw === 'true' || enabledRaw === '1' || enabledRaw === 'yes';
  const rawPixelId = String(process.env.META_PIXEL_ID || APPROVED_META_PIXEL_ID).trim();
  const pixelId = isApprovedMetaPixelId(rawPixelId) ? APPROVED_META_PIXEL_ID : '';
  const accessToken = String(process.env.META_ACCESS_TOKEN || '').trim();
  const rawVersion = String(
    process.env.META_GRAPH_API_VERSION || DEFAULT_META_GRAPH_API_VERSION
  ).trim();
  const graphApiVersion = /^v\d+\.\d+$/.test(rawVersion)
    ? rawVersion
    : DEFAULT_META_GRAPH_API_VERSION;
  const testEventCode = String(process.env.META_TEST_EVENT_CODE || '').trim();

  return {
    enabled,
    pixelId,
    accessToken,
    graphApiVersion,
    testEventCode,
  };
}

export function getServerTrackingHealth(requestHost?: string) {
  const cfg = getServerCapiConfig();
  const policy = evaluateTrackingEnvironmentPolicy({
    hostname: requestHost || process.env.SITE_URL || '',
    serverTestEventCode: cfg.testEventCode,
  });
  let storeCounts: { total: number; sent: number; failed: number; retryScheduled: number } | undefined;
  try {
    const summary = getCapiDispatchSummary(1);
    storeCounts = {
      total: summary.total,
      sent: summary.sent,
      failed: summary.failed,
      retryScheduled: summary.retryScheduled,
    };
  } catch {
    storeCounts = undefined;
  }

  return {
    capiEnabled: cfg.enabled,
    pixelConfigured: isApprovedMetaPixelId(cfg.pixelId),
    pixelId: cfg.pixelId || APPROVED_META_PIXEL_ID,
    tokenConfigured: cfg.accessToken.length > 0,
    testModeActive: isValidMetaTestEventCode(cfg.testEventCode),
    environmentMode: policy.mode,
    graphApiVersion: cfg.graphApiVersion,
    ...(storeCounts ? { storeCounts } : {}),
  };
}

export function sha256Normalized(value: string): string {
  return crypto
    .createHash('sha256')
    .update(value.trim().toLowerCase(), 'utf8')
    .digest('hex');
}

function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Converts Egyptian (and standard international) phone numbers into canonical
 * digits-only E.164 format (`201xxxxxxxxx`) per Meta CAPI `ph` specification.
 */
export function normalizeEgyptianPhoneForMeta(rawPhone: string | undefined): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;
  let digits = normalizeArabicDigits(rawPhone).replace(/[^\d]/g, '');
  if (!digits) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('200') && digits.length >= 12) {
    digits = `20${digits.slice(3)}`;
  }
  if (/^01[0125]\d{8}$/.test(digits)) {
    digits = `2${digits}`;
  } else if (/^1[0125]\d{8}$/.test(digits)) {
    digits = `20${digits}`;
  }

  if (!/^\d{10,15}$/.test(digits)) {
    return null;
  }
  return digits;
}

export function normalizeFirstNameForMeta(rawFullName: string | undefined): string | null {
  if (!rawFullName || typeof rawFullName !== 'string') return null;
  const cleaned = rawFullName
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .trim();
  if (!cleaned) return null;
  const firstToken = cleaned.split(/\s+/)[0] || '';
  const lettersOnly = firstToken
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
  return lettersOnly.length >= 2 ? lettersOnly : null;
}

export function normalizeEmailForMeta(rawEmail: string | undefined): string | null {
  if (!rawEmail || typeof rawEmail !== 'string') return null;
  const trimmed = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return null;
  return trimmed;
}

function normalizeClientIpForMeta(rawIp: string | undefined): string | null {
  if (!rawIp || typeof rawIp !== 'string') return null;
  const candidate = rawIp.split(',')[0].trim();
  if (!candidate) return null;
  if (
    candidate.startsWith('127.') ||
    candidate === '::1' ||
    candidate === '::ffff:127.0.0.1' ||
    candidate === '0.0.0.0'
  ) {
    return null;
  }
  return candidate.slice(0, 64);
}

export function isSupportedCapiEvent(
  eventName: string
): eventName is SupportedCapiEventName {
  return ALLOWED_CAPI_EVENTS.has(eventName);
}

export function sanitizeServerCustomData(
  raw: Record<string, unknown> | undefined
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== 'object') return safe;

  for (const [key, val] of Object.entries(raw)) {
    if (!ALLOWED_CUSTOM_DATA_KEYS.has(key)) continue;
    if (typeof val === 'string') {
      const cleaned = val.trim().slice(0, 140);
      if (
        cleaned &&
        !/@/.test(cleaned) &&
        !(key !== 'order_id' && /NSK-\d{4}-\d{4,}/i.test(cleaned))
      ) {
        if (key === 'order_id' && !/^[A-Za-z0-9_-]{4,64}$/.test(cleaned)) {
          continue;
        }
        safe[key] = cleaned;
      }
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      safe[key] = val;
    } else if (typeof val === 'boolean') {
      safe[key] = val;
    }
  }
  return safe;
}

export interface CapiUserMatchInput {
  phone?: string;
  firstName?: string;
  email?: string;
  externalId?: string;
}

export interface CapiDispatchInput {
  eventName: SupportedCapiEventName;
  eventId: string;
  eventSourceUrl?: string;
  actionSource?: 'website' | 'system_generated';
  requestHost?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbp?: string;
  fbc?: string;
  userData?: CapiUserMatchInput;
  customData?: Record<string, unknown>;
  testEventCode?: string;
}

export function buildMetaCapiRequestBody(
  input: CapiDispatchInput,
  config: ServerCapiConfig,
  nowUnixSec = Math.floor(Date.now() / 1000)
): Record<string, unknown> {
  const userData: Record<string, unknown> = {
    country: [sha256Normalized('eg')],
  };

  const normalizedPhone = normalizeEgyptianPhoneForMeta(input.userData?.phone);
  if (normalizedPhone) {
    userData.ph = [sha256Normalized(normalizedPhone)];
  }

  const normalizedFn = normalizeFirstNameForMeta(input.userData?.firstName);
  if (normalizedFn) {
    userData.fn = [sha256Normalized(normalizedFn)];
  }

  const normalizedEmail = normalizeEmailForMeta(input.userData?.email);
  if (normalizedEmail) {
    userData.em = [sha256Normalized(normalizedEmail)];
  }

  const rawExternalId = String(input.userData?.externalId || '').trim();
  if (rawExternalId.length >= 4 && rawExternalId.length <= 120) {
    userData.external_id = [sha256Normalized(rawExternalId)];
  }

  const safeIp = normalizeClientIpForMeta(input.clientIpAddress);
  if (safeIp) {
    userData.client_ip_address = safeIp;
  }
  if (input.clientUserAgent && input.clientUserAgent.trim()) {
    userData.client_user_agent = input.clientUserAgent.trim().slice(0, 320);
  }
  if (input.fbp && /^fb\.\d+\.\d+\.\d+$/i.test(input.fbp.trim())) {
    userData.fbp = input.fbp.trim();
  }
  if (input.fbc && /^fb\.\d+\.\d+\.[a-zA-Z0-9_.-]+$/i.test(input.fbc.trim())) {
    userData.fbc = input.fbc.trim();
  }

  const actionSource = input.actionSource || 'website';
  const eventPayload: Record<string, unknown> = {
    event_name: input.eventName,
    event_time: nowUnixSec,
    event_id: input.eventId,
    action_source: actionSource,
    user_data: userData,
    custom_data: sanitizeServerCustomData(input.customData),
  };

  if (input.eventSourceUrl && /^https?:\/\/[^\s]{4,300}$/i.test(input.eventSourceUrl)) {
    eventPayload.event_source_url = input.eventSourceUrl;
  }

  const body: Record<string, unknown> = {
    data: [eventPayload],
  };

  const effectiveTestCode = (config.testEventCode || input.testEventCode || '').trim();
  if (isValidMetaTestEventCode(effectiveTestCode)) {
    body.test_event_code = effectiveTestCode;
  }

  return body;
}

export interface CapiDispatchOptions {
  maxRetries?: number;
  baseRetryDelayMs?: number;
  requestTimeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractOrderRefFromCustomData(
  customData: Record<string, unknown> | undefined
): string | null {
  const raw = customData?.order_id;
  if (typeof raw === 'string' && /^NSK-\d{4}-\d{6}$/i.test(raw.trim())) {
    return raw.trim().toUpperCase();
  }
  return null;
}

export async function dispatchMetaCapiEvent(
  input: CapiDispatchInput,
  options?: CapiDispatchOptions
): Promise<CapiDispatchResult> {
  const config = getServerCapiConfig();

  if (!config.enabled) {
    return { sent: false, skippedReason: 'capi_disabled', mode: 'blocked' };
  }
  if (!isApprovedMetaPixelId(config.pixelId)) {
    return { sent: false, skippedReason: 'pixel_id_not_approved', mode: 'blocked' };
  }
  if (!config.accessToken) {
    return { sent: false, skippedReason: 'access_token_not_configured', mode: 'blocked' };
  }

  const policy = evaluateTrackingEnvironmentPolicy({
    hostname: input.requestHost || input.eventSourceUrl || '',
    eventSourceUrl: input.eventSourceUrl,
    serverTestEventCode: config.testEventCode,
  });

  if (!policy.allowCapi) {
    return {
      sent: false,
      skippedReason: policy.reason,
      mode: 'blocked',
      eventId: input.eventId,
    };
  }

  if (input.eventName === 'Purchase') {
    const rawValue = input.customData?.value;
    const rawCurrency = String(input.customData?.currency || '').trim().toUpperCase();
    if (typeof rawValue !== 'number' || !Number.isFinite(rawValue) || rawValue <= 0) {
      return { sent: false, skippedReason: 'invalid_purchase_value', mode: policy.mode };
    }
    if (rawCurrency !== 'EGP') {
      return { sent: false, skippedReason: 'invalid_purchase_currency', mode: policy.mode };
    }
  }

  const dedupeKey = `${input.eventName}:${input.eventId}`;
  const inflight = inFlightDispatches.get(dedupeKey);
  if (inflight) {
    return inflight;
  }

  const slot = acquireCapiDispatchSlot({
    dedupeKey,
    eventName: input.eventName,
    eventId: input.eventId,
    orderReferenceId: extractOrderRefFromCustomData(input.customData),
    mode: policy.mode,
    ttlMs: DEDUPE_TTL_MS,
  });

  if (!slot.acquired) {
    return {
      sent: false,
      deduplicated: true,
      skippedReason: slot.reason === 'in_flight' ? 'dispatch_in_progress' : 'duplicate_event_id',
      mode: policy.mode,
      eventId: input.eventId,
      attempts: slot.existing.attempts,
    };
  }

  const execution = (async (): Promise<CapiDispatchResult> => {
    const effectiveConfig: ServerCapiConfig = {
      ...config,
      testEventCode: policy.enforcedTestEventCode || config.testEventCode,
    };

    const endpoint = `https://graph.facebook.com/${effectiveConfig.graphApiVersion}/${encodeURIComponent(
      effectiveConfig.pixelId
    )}/events`;

    const body = buildMetaCapiRequestBody(
      {
        ...input,
        testEventCode: policy.enforcedTestEventCode,
      },
      effectiveConfig,
      Math.floor(Date.now() / 1000)
    );

    const fetchFn = options?.fetchImpl || fetch;
    const maxRetries = Math.max(0, Math.min(4, options?.maxRetries ?? 2));
    const baseRetryDelayMs = Math.max(0, options?.baseRetryDelayMs ?? 350);
    const requestTimeoutMs = Math.max(500, options?.requestTimeoutMs ?? 5000);

    let lastFailure: CapiDispatchResult = {
      sent: false,
      skippedReason: 'network_error',
      mode: policy.mode,
      eventId: input.eventId,
    };

    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      const totalAttempts = slot.priorAttempts + attempt;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

      try {
        const response = await fetchFn(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${effectiveConfig.accessToken}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        let data: {
          events_received?: number;
          fbtrace_id?: string;
          error?: MetaGraphErrorBody;
        } = {};
        try {
          data = (await response.json()) as typeof data;
        } catch {
          data = {};
        }

        if (response.ok) {
          const eventsReceived = data.events_received ?? 1;
          markCapiDispatchSent({
            dedupeKey,
            attempts: totalAttempts,
            eventsReceived,
            httpStatus: response.status,
            fbtraceId: data.fbtrace_id || null,
            ttlMs: DEDUPE_TTL_MS,
          });

          return {
            sent: true,
            eventsReceived,
            attempts: attempt,
            mode: policy.mode,
            eventId: input.eventId,
            httpStatus: response.status,
            ...(data.fbtrace_id ? { fbtraceId: data.fbtrace_id } : {}),
          };
        }

        const diag = sanitizeMetaErrorDiagnostics(
          response.status,
          data.error,
          effectiveConfig.accessToken
        );

        console.error(
          `[Meta CAPI] Attempt ${attempt} failed (${input.eventName}, HTTP ${diag.httpStatus}, code=${
            diag.metaErrorCode ?? 'none'
          }, subcode=${diag.metaErrorSubcode ?? 'none'}, fbtrace=${
            diag.fbtraceId ?? 'none'
          }): ${diag.metaErrorMessage}`
        );

        const nextRetryDelayMs =
          diag.isTransient && attempt <= maxRetries ? baseRetryDelayMs * attempt : null;

        markCapiDispatchFailed({
          dedupeKey,
          attempts: totalAttempts,
          isTransient: diag.isTransient,
          skippedReason: 'meta_api_rejected',
          httpStatus: diag.httpStatus,
          metaErrorCode: diag.metaErrorCode ?? null,
          metaErrorSubcode: diag.metaErrorSubcode ?? null,
          metaErrorType: diag.metaErrorType ?? null,
          metaErrorMessage: diag.metaErrorMessage,
          fbtraceId: diag.fbtraceId ?? null,
          nextRetryDelayMs,
        });

        lastFailure = {
          sent: false,
          skippedReason: 'meta_api_rejected',
          attempts: attempt,
          mode: policy.mode,
          eventId: input.eventId,
          httpStatus: diag.httpStatus,
          ...(diag.metaErrorCode !== undefined ? { metaErrorCode: diag.metaErrorCode } : {}),
          ...(diag.metaErrorSubcode !== undefined
            ? { metaErrorSubcode: diag.metaErrorSubcode }
            : {}),
          ...(diag.metaErrorType ? { metaErrorType: diag.metaErrorType } : {}),
          metaErrorMessage: diag.metaErrorMessage,
          ...(diag.fbtraceId ? { fbtraceId: diag.fbtraceId } : {}),
        };

        if (!diag.isTransient || attempt > maxRetries) {
          return lastFailure;
        }
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        const msg = redactMetaSensitiveText(
          isTimeout
            ? `Request timeout (${requestTimeoutMs}ms)`
            : err instanceof Error
            ? err.message
            : 'Network error',
          effectiveConfig.accessToken
        );

        console.error(
          `[Meta CAPI] Attempt ${attempt} error (${input.eventName}): ${msg}`
        );

        const nextRetryDelayMs = attempt <= maxRetries ? baseRetryDelayMs * attempt : null;

        markCapiDispatchFailed({
          dedupeKey,
          attempts: totalAttempts,
          isTransient: true,
          skippedReason: isTimeout ? 'timeout' : 'network_error',
          metaErrorMessage: msg,
          nextRetryDelayMs,
        });

        lastFailure = {
          sent: false,
          skippedReason: isTimeout ? 'timeout' : 'network_error',
          attempts: attempt,
          mode: policy.mode,
          eventId: input.eventId,
          metaErrorMessage: msg,
        };

        if (attempt > maxRetries) {
          return lastFailure;
        }
      } finally {
        clearTimeout(timeout);
      }

      await delay(baseRetryDelayMs * attempt);
    }

    return lastFailure;
  })();

  inFlightDispatches.set(dedupeKey, execution);
  try {
    return await execution;
  } finally {
    inFlightDispatches.delete(dedupeKey);
  }
}

export async function inspectMetaCapiHealth(options?: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<MetaTokenAndPixelDiagnostics> {
  const cfg = getServerCapiConfig();
  const checkedAtIso = new Date().toISOString();
  const storeSummary = getCapiDispatchSummary(15);
  const fetchFn = options?.fetchImpl || fetch;
  const timeoutMs = Math.max(1000, options?.timeoutMs ?? 4500);

  const base: MetaTokenAndPixelDiagnostics = {
    checkedAtIso,
    graphApiVersion: cfg.graphApiVersion,
    pixelId: cfg.pixelId || APPROVED_META_PIXEL_ID,
    capiEnabled: cfg.enabled,
    tokenConfigured: cfg.accessToken.length > 0,
    testModeActive: isValidMetaTestEventCode(cfg.testEventCode),
    pixelVerified: false,
    storeSummary,
  };

  if (!cfg.accessToken || !cfg.pixelId) {
    return {
      ...base,
      errorMessage: !cfg.accessToken
        ? 'META_ACCESS_TOKEN not configured on server.'
        : 'Approved META_PIXEL_ID not configured.',
    };
  }

  async function graphGet(pathWithQuery: string): Promise<{
    ok: boolean;
    status: number;
    body: Record<string, unknown>;
  }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchFn(
        `https://graph.facebook.com/${cfg.graphApiVersion}/${pathWithQuery}`,
        {
          headers: { Authorization: `Bearer ${cfg.accessToken}` },
          signal: controller.signal,
        }
      );
      let body: Record<string, unknown> = {};
      try {
        body = (await res.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }
      return { ok: res.ok, status: res.status, body };
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const [pixelRes, permsRes, debugRes] = await Promise.all([
      graphGet(
        `${encodeURIComponent(cfg.pixelId)}?fields=id,name,creation_time,last_fired_time,is_unavailable`
      ),
      graphGet('me/permissions'),
      graphGet(`debug_token?input_token=${encodeURIComponent(cfg.accessToken)}`),
    ]);

    const result: MetaTokenAndPixelDiagnostics = { ...base };

    if (pixelRes.ok && pixelRes.body.id) {
      result.pixelVerified = String(pixelRes.body.id) === cfg.pixelId;
      result.pixelName =
        typeof pixelRes.body.name === 'string' ? pixelRes.body.name : undefined;
      result.pixelUnavailable =
        typeof pixelRes.body.is_unavailable === 'boolean'
          ? pixelRes.body.is_unavailable
          : undefined;
      result.pixelLastFiredTime =
        typeof pixelRes.body.last_fired_time === 'string'
          ? pixelRes.body.last_fired_time
          : undefined;
    } else if (pixelRes.body.error && typeof pixelRes.body.error === 'object') {
      const diag = sanitizeMetaErrorDiagnostics(
        pixelRes.status,
        pixelRes.body.error as MetaGraphErrorBody,
        cfg.accessToken
      );
      result.errorHttpStatus = diag.httpStatus;
      result.errorCode = diag.metaErrorCode;
      result.errorSubcode = diag.metaErrorSubcode;
      result.errorType = diag.metaErrorType;
      result.errorMessage = diag.metaErrorMessage;
      result.fbtraceId = diag.fbtraceId;
    }

    if (permsRes.ok && Array.isArray(permsRes.body.data)) {
      result.permissions = (permsRes.body.data as Array<{ permission?: string; status?: string }>)
        .filter((p) => typeof p.permission === 'string' && typeof p.status === 'string')
        .map((p) => ({ permission: p.permission!, status: p.status! }));
    }

    if (debugRes.ok && debugRes.body.data && typeof debugRes.body.data === 'object') {
      const d = debugRes.body.data as {
        is_valid?: boolean;
        type?: string;
        app_id?: string;
        expires_at?: number;
        data_access_expires_at?: number;
        scopes?: string[];
      };
      result.tokenValid = Boolean(d.is_valid);
      result.tokenType = typeof d.type === 'string' ? d.type : undefined;
      result.tokenAppId = typeof d.app_id === 'string' ? d.app_id : undefined;
      result.scopes = Array.isArray(d.scopes) ? d.scopes : undefined;
      if (typeof d.expires_at === 'number' && d.expires_at > 0) {
        result.tokenExpiresAtIso = new Date(d.expires_at * 1000).toISOString();
      } else if (d.expires_at === 0) {
        result.tokenExpiresAtIso = 'never';
      }
      if (typeof d.data_access_expires_at === 'number' && d.data_access_expires_at > 0) {
        result.tokenDataAccessExpiresAtIso = new Date(
          d.data_access_expires_at * 1000
        ).toISOString();
      }
    } else if (!result.errorMessage && debugRes.body.error && typeof debugRes.body.error === 'object') {
      const debugErr = sanitizeMetaErrorDiagnostics(
        debugRes.status,
        debugRes.body.error as MetaGraphErrorBody,
        cfg.accessToken
      );
      if (!result.pixelVerified) {
        result.tokenValid = false;
      }
      result.errorHttpStatus = result.errorHttpStatus ?? debugErr.httpStatus;
      result.errorCode = result.errorCode ?? debugErr.metaErrorCode;
      result.errorSubcode = result.errorSubcode ?? debugErr.metaErrorSubcode;
      result.errorType = result.errorType ?? debugErr.metaErrorType;
      result.errorMessage = debugErr.metaErrorMessage;
      result.fbtraceId = result.fbtraceId ?? debugErr.fbtraceId;
    }

    if (result.tokenValid === undefined && result.pixelVerified) {
      result.tokenValid = true;
    }

    return result;
  } catch (err) {
    return {
      ...base,
      errorMessage: redactMetaSensitiveText(
        err instanceof Error ? err.message : 'Network error checking Meta Graph API',
        cfg.accessToken
      ),
    };
  }
}

export function resetServerCapiDedupeForTesting(options?: {
  dbPath?: string | null;
  storePath?: string | null;
}): void {
  inFlightDispatches.clear();
  if (options && 'dbPath' in options) {
    configureCapiDbPathForTesting(options.dbPath ?? null);
  } else if (options && 'storePath' in options) {
    configureCapiDbPathForTesting(options.storePath ? `${options.storePath}.sqlite` : null);
  } else {
    configureCapiDbPathForTesting(null);
  }
}
