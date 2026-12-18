/**
 * Central Tracking & Analytics Configuration — NASHKA TOURISM
 *
 * Security & Environment Boundary:
 * - Official single Meta Pixel ID (`571071882231100`) is enforced across all client & server code.
 * - Any unauthorized/rogue Pixel ID is rejected so a second Meta data source can never initialize.
 * - Secret credentials (`META_ACCESS_TOKEN`) NEVER appear in client configuration;
 *   they reside strictly on the Express server (`process.env.META_ACCESS_TOKEN`).
 */

export const APPROVED_META_PIXEL_ID = '571071882231100';

interface ViteMetaEnv {
  VITE_META_PIXEL_ID?: string;
  VITE_META_CAPI_ENABLED?: string;
  VITE_META_TEST_EVENT_CODE?: string;
  VITE_GA4_ENABLED?: string;
  VITE_GA4_MEASUREMENT_ID?: string;
  VITE_GTM_CONTAINER_ID?: string;
  VITE_TRACKING_ENABLED?: string;
  VITE_CONSENT_REQUIRED?: string;
}

function readMetaEnv(): ViteMetaEnv {
  try {
    return {
      VITE_META_PIXEL_ID: import.meta.env?.VITE_META_PIXEL_ID,
      VITE_META_CAPI_ENABLED: import.meta.env?.VITE_META_CAPI_ENABLED,
      VITE_META_TEST_EVENT_CODE: import.meta.env?.VITE_META_TEST_EVENT_CODE,
      VITE_GA4_ENABLED: import.meta.env?.VITE_GA4_ENABLED,
      VITE_GA4_MEASUREMENT_ID: import.meta.env?.VITE_GA4_MEASUREMENT_ID,
      VITE_GTM_CONTAINER_ID: import.meta.env?.VITE_GTM_CONTAINER_ID,
      VITE_TRACKING_ENABLED: import.meta.env?.VITE_TRACKING_ENABLED,
      VITE_CONSENT_REQUIRED: import.meta.env?.VITE_CONSENT_REQUIRED,
    };
  } catch {
    return {};
  }
}

const rawEnv = readMetaEnv();

function parseBooleanFlag(raw: string | undefined, defaultValue: boolean): boolean {
  if (raw === undefined || raw === null || raw.trim() === '') {
    return defaultValue;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

function sanitizeGa4MeasurementId(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  // Never allow a GTM-* container ID to be treated as a GA4 Measurement ID
  if (!trimmed || /^GTM-/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function resolveApprovedMetaPixelId(rawCandidate?: string): string {
  const candidate = String(rawCandidate || '').trim();
  if (!candidate) return APPROVED_META_PIXEL_ID;
  return candidate === APPROVED_META_PIXEL_ID ? APPROVED_META_PIXEL_ID : '';
}

export interface CentralTrackingConfig {
  readonly META_PIXEL_ID: string;
  readonly META_CAPI_ENABLED: boolean;
  readonly META_TEST_EVENT_CODE: string;
  readonly GA4_ENABLED: boolean;
  readonly GA4_MEASUREMENT_ID: string;
  readonly GTM_CONTAINER_ID: string;
  readonly TRACKING_ENABLED: boolean;
  readonly CONSENT_REQUIRED: boolean;
  readonly CAPI_ENDPOINT: string;
}

export const TRACKING_CONFIG: CentralTrackingConfig = {
  META_PIXEL_ID: resolveApprovedMetaPixelId(rawEnv.VITE_META_PIXEL_ID),
  META_CAPI_ENABLED: parseBooleanFlag(rawEnv.VITE_META_CAPI_ENABLED, true),
  META_TEST_EVENT_CODE: (rawEnv.VITE_META_TEST_EVENT_CODE || '').trim(),
  GA4_ENABLED: parseBooleanFlag(rawEnv.VITE_GA4_ENABLED, true),
  GA4_MEASUREMENT_ID: sanitizeGa4MeasurementId(rawEnv.VITE_GA4_MEASUREMENT_ID),
  GTM_CONTAINER_ID: (rawEnv.VITE_GTM_CONTAINER_ID || '').trim(),
  TRACKING_ENABLED: parseBooleanFlag(rawEnv.VITE_TRACKING_ENABLED, true),
  CONSENT_REQUIRED: parseBooleanFlag(rawEnv.VITE_CONSENT_REQUIRED, true),
  CAPI_ENDPOINT: '/api/events/dispatch',
} as const;

export function isValidMetaPixelId(pixelId: string): boolean {
  return /^\d{10,20}$/.test(pixelId.trim());
}

export function isApprovedMetaPixelId(pixelId: string): boolean {
  return pixelId.trim() === APPROVED_META_PIXEL_ID;
}

export function isValidGa4MeasurementId(measurementId: string): boolean {
  return /^G-[A-Z0-9]{6,16}$/i.test(measurementId.trim());
}

export function isValidGtmContainerId(containerId: string): boolean {
  return /^GTM-[A-Z0-9]{5,12}$/i.test(containerId.trim());
}

export interface TrackingConfigurationSummary {
  trackingEnabled: boolean;
  consentRequired: boolean;
  metaPixelConfigured: boolean;
  metaPixelId: string;
  metaCapiEnabled: boolean;
  metaTestMode: boolean;
  ga4Enabled: boolean;
  ga4Configured: boolean;
  gtmConfigured: boolean;
}

export function getTrackingConfigurationSummary(
  config: CentralTrackingConfig = TRACKING_CONFIG
): TrackingConfigurationSummary {
  return {
    trackingEnabled: config.TRACKING_ENABLED,
    consentRequired: config.CONSENT_REQUIRED,
    metaPixelConfigured: isApprovedMetaPixelId(config.META_PIXEL_ID),
    metaPixelId: config.META_PIXEL_ID,
    metaCapiEnabled: config.META_CAPI_ENABLED,
    metaTestMode: config.META_TEST_EVENT_CODE.length > 0,
    ga4Enabled: config.GA4_ENABLED,
    ga4Configured: isValidGa4MeasurementId(config.GA4_MEASUREMENT_ID),
    gtmConfigured: isValidGtmContainerId(config.GTM_CONTAINER_ID),
  };
}
