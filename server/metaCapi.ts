/**
 * Server-Side Meta Conversions API (CAPI) Service — NASHKA TOURISM
 *
 * Security Guarantees:
 * - Reads `META_ACCESS_TOKEN`, `META_PIXEL_ID`, `META_CAPI_ENABLED`, `META_GRAPH_API_VERSION`,
 *   and `META_TEST_EVENT_CODE` exclusively from server environment variables (`process.env`).
 * - Never exposes `META_ACCESS_TOKEN` in responses, client bundles, or error logs.
 * - Enforces event_id deduplication (`eventName:eventId`) and strips any PII from `custom_data`.
 */

import crypto from 'node:crypto';

export type SupportedCapiEventName =
  | 'PageView'
  | 'ViewContent'
  | 'Lead'
  | 'SubmitApplication'
  | 'Contact';

const ALLOWED_CAPI_EVENTS = new Set<string>([
  'PageView',
  'ViewContent',
  'Lead',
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
  'service_line',
  'market',
]);

const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000;
const dispatchedEventCache = new Map<string, number>();

export interface ServerCapiConfig {
  enabled: boolean;
  pixelId: string;
  accessToken: string;
  graphApiVersion: string;
  testEventCode: string;
}

export function getServerCapiConfig(): ServerCapiConfig {
  const enabledRaw = String(process.env.META_CAPI_ENABLED || '').trim().toLowerCase();
  const enabled = enabledRaw === 'true' || enabledRaw === '1';
  const pixelId = String(process.env.META_PIXEL_ID || '').trim();
  const accessToken = String(process.env.META_ACCESS_TOKEN || '').trim();
  const rawVersion = String(process.env.META_GRAPH_API_VERSION || 'v21.0').trim();
  const graphApiVersion = /^v\d+\.\d+$/.test(rawVersion) ? rawVersion : 'v21.0';
  const testEventCode = String(process.env.META_TEST_EVENT_CODE || '').trim();

  return {
    enabled,
    pixelId,
    accessToken,
    graphApiVersion,
    testEventCode,
  };
}

export function getServerTrackingHealth() {
  const cfg = getServerCapiConfig();
  return {
    capiEnabled: cfg.enabled,
    pixelConfigured: /^\d{10,20}$/.test(cfg.pixelId),
    tokenConfigured: cfg.accessToken.length > 0,
    testModeActive: cfg.testEventCode.length > 0,
  };
}

export function sha256Normalized(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase(), 'utf8').digest('hex');
}

export function isSupportedCapiEvent(eventName: string): eventName is SupportedCapiEventName {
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
      if (cleaned && !/@/.test(cleaned) && !/NSK-\d{4}-\d{4,}/i.test(cleaned)) {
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

export interface CapiDispatchInput {
  eventName: SupportedCapiEventName;
  eventId: string;
  eventSourceUrl: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbp?: string;
  fbc?: string;
  customData?: Record<string, unknown>;
  testEventCode?: string;
}

export function buildMetaCapiRequestBody(
  input: CapiDispatchInput,
  config: ServerCapiConfig,
  nowUnixSec = Math.floor(Date.now() / 1000)
): Record<string, unknown> {
  const userData: Record<string, unknown> = {
    // Market baseline normalization (Egypt) hashed with SHA-256 per Meta CAPI specification
    country: [sha256Normalized('eg')],
  };

  if (input.clientIpAddress && !input.clientIpAddress.startsWith('127.')) {
    userData.client_ip_address = input.clientIpAddress.slice(0, 64);
  }
  if (input.clientUserAgent) {
    userData.client_user_agent = input.clientUserAgent.slice(0, 320);
  }
  if (input.fbp && /^fb\.\d+\.\d+\.[a-zA-Z0-9_-]+$/.test(input.fbp)) {
    userData.fbp = input.fbp;
  }
  if (input.fbc && /^fb\.\d+\.\d+\.[a-zA-Z0-9_-]+$/.test(input.fbc)) {
    userData.fbc = input.fbc;
  }

  const eventPayload: Record<string, unknown> = {
    event_name: input.eventName,
    event_time: nowUnixSec,
    event_id: input.eventId,
    action_source: 'website',
    event_source_url: input.eventSourceUrl,
    user_data: userData,
    custom_data: sanitizeServerCustomData(input.customData),
  };

  const body: Record<string, unknown> = {
    data: [eventPayload],
  };

  const effectiveTestCode = (config.testEventCode || input.testEventCode || '').trim();
  if (effectiveTestCode && /^[A-Za-z0-9_-]{4,32}$/.test(effectiveTestCode)) {
    body.test_event_code = effectiveTestCode;
  }

  return body;
}

function purgeExpiredDedupeEntries(nowMs: number): void {
  if (dispatchedEventCache.size <= 2000) return;
  for (const [key, expiresAt] of dispatchedEventCache.entries()) {
    if (nowMs > expiresAt) {
      dispatchedEventCache.delete(key);
    }
  }
}

export async function dispatchMetaCapiEvent(input: CapiDispatchInput): Promise<{
  sent: boolean;
  deduplicated?: boolean;
  skippedReason?: string;
  eventsReceived?: number;
}> {
  const config = getServerCapiConfig();

  if (!config.enabled) {
    return { sent: false, skippedReason: 'capi_disabled' };
  }
  if (!/^\d{10,20}$/.test(config.pixelId)) {
    return { sent: false, skippedReason: 'pixel_id_not_configured' };
  }
  if (!config.accessToken) {
    return { sent: false, skippedReason: 'access_token_not_configured' };
  }

  const nowMs = Date.now();
  purgeExpiredDedupeEntries(nowMs);
  const dedupeKey = `${input.eventName}:${input.eventId}`;
  const existingExpiry = dispatchedEventCache.get(dedupeKey);
  if (existingExpiry && nowMs < existingExpiry) {
    return { sent: false, deduplicated: true, skippedReason: 'duplicate_event_id' };
  }
  dispatchedEventCache.set(dedupeKey, nowMs + DEDUPE_TTL_MS);

  const endpoint = `https://graph.facebook.com/${config.graphApiVersion}/${encodeURIComponent(
    config.pixelId
  )}/events`;

  const body = buildMetaCapiRequestBody(input, config, Math.floor(nowMs / 1000));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.accessToken}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = (await response.json()) as {
      events_received?: number;
      error?: { message?: string; code?: number };
    };

    if (!response.ok) {
      const safeErrMessage = String(data?.error?.message || `HTTP ${response.status}`).replace(
        config.accessToken,
        '[REDACTED]'
      );
      console.error(`[Meta CAPI] Event dispatch rejected (${input.eventName}): ${safeErrMessage}`);
      return { sent: false, skippedReason: 'meta_api_rejected' };
    }

    return {
      sent: true,
      eventsReceived: data.events_received ?? 1,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const msg = (isTimeout ? 'Request timeout (5000ms)' : err instanceof Error ? err.message : 'Network error').replace(
      config.accessToken,
      '[REDACTED]'
    );
    console.error(`[Meta CAPI] Event dispatch failed (${input.eventName}): ${msg}`);
    return { sent: false, skippedReason: isTimeout ? 'timeout' : 'network_error' };
  } finally {
    clearTimeout(timeout);
  }
}

export function resetServerCapiDedupeForTesting(): void {
  dispatchedEventCache.clear();
}
