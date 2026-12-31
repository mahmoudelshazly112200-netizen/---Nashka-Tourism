/**
 * Server-only configuration, HTTPS destination allowlisting, and secret redaction for Resool API.
 * Reads secrets exclusively from `process.env` — never exposed to Vite/browser bundles.
 */

import type { ResoolConfigValidationResult } from './types.ts';

export const APPROVED_RESOOL_BASE_URL = 'https://api.resool.io/v1';
export const APPROVED_RESOOL_HOST = 'api.resool.io';
export const DEFAULT_RESOOL_TIMEOUT_MS = 5000;
export const MIN_RESOOL_TIMEOUT_MS = 1000;
export const MAX_RESOOL_TIMEOUT_MS = 15000;

function isForbiddenHost(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower) return true;
  if (lower !== APPROVED_RESOOL_HOST) return true;
  return false;
}

/**
 * Strictly validates that the Resool API base URL:
 * - Uses HTTPS only
 * - Contains no embedded credentials (username/password)
 * - Resolves strictly to `api.resool.io` (prevents SSRF and host spoofing)
 * - Uses the `/v1` API prefix with no query string or fragment
 */
export function validateResoolBaseUrl(rawUrl: string): URL | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.length > 200) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== '443') return null;
    if (parsed.search || parsed.hash) return null;
    if (isForbiddenHost(parsed.hostname)) return null;

    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (cleanPath !== '/v1') return null;

    parsed.pathname = '/v1';
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Strictly validates a relative path appended to `https://api.resool.io/v1`.
 * Blocks scheme smuggling, protocol-relative URLs, path traversal, and header injection chars.
 */
export function validateResoolRelativePath(rawPath: string): string | null {
  const trimmed = String(rawPath || '').trim();
  if (!trimmed || trimmed.length > 160) return null;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (/[\r\n\\@]/.test(trimmed)) return null;
  if (trimmed.includes('://')) return null;

  const pathOnly = trimmed.split('?')[0] || '';
  if (pathOnly.split('/').some((seg) => seg === '..' || seg === '.')) {
    return null;
  }
  if (!/^\/[a-zA-Z0-9_\-/?=&.%]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function clampTimeoutMs(raw: string | undefined): number {
  const parsed = Number.parseInt(String(raw || '').trim(), 10);
  if (!Number.isFinite(parsed)) return DEFAULT_RESOOL_TIMEOUT_MS;
  return Math.min(MAX_RESOOL_TIMEOUT_MS, Math.max(MIN_RESOOL_TIMEOUT_MS, parsed));
}

/**
 * Fail-closed enablement check: Resool remains disabled unless RESOOL_ENABLED is explicitly `true`.
 * Missing, empty, `false`, or any unknown value disables the integration.
 */
export function parseEnabledFlag(raw: string | undefined): boolean {
  return String(raw ?? '').trim().toLowerCase() === 'true';
}

/**
 * Loads and validates Resool integration settings from server environment variables.
 * Never includes secret token values in error messages or returned issue lists.
 */
export function readResoolConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env
): ResoolConfigValidationResult {
  const issues: string[] = [];
  const enabled = parseEnabledFlag(env.RESOOL_ENABLED);
  const rawBaseUrl = (env.RESOOL_API_BASE_URL || APPROVED_RESOOL_BASE_URL).trim();
  const apiToken = (env.RESOOL_API_TOKEN || '').trim();
  const workspaceId = (env.RESOOL_WORKSPACE_ID || '').trim().slice(0, 80) || undefined;
  const rawHealthPath = (env.RESOOL_HEALTH_PATH || '').trim();
  const timeoutMs = clampTimeoutMs(env.RESOOL_TIMEOUT_MS);

  const parsedBaseUrl = validateResoolBaseUrl(rawBaseUrl);
  if (!parsedBaseUrl) {
    issues.push('عنوان RESOOL_API_BASE_URL يجب أن يكون https://api.resool.io/v1 فقط.');
  }

  let validHealthPath: string | undefined;
  if (rawHealthPath) {
    const validated = validateResoolRelativePath(rawHealthPath);
    if (!validated) {
      issues.push('مسار RESOOL_HEALTH_PATH غير صالح ويجب أن يكون مسارًا نسبيًا آمنًا.');
    } else {
      validHealthPath = validated;
    }
  }

  if (apiToken && (apiToken.length < 8 || /\s/.test(apiToken))) {
    issues.push('صيغة RESOOL_API_TOKEN غير صالحة (يجب ألا يحتوي على مسافات).');
  }

  const configured = Boolean(apiToken && parsedBaseUrl && validHealthPath);
  if (issues.length > 0) {
    return {
      ok: false,
      enabled,
      configured: false,
      issues,
    };
  }

  return {
    ok: true,
    enabled,
    configured,
    issues: [],
    config: {
      baseUrl: parsedBaseUrl!.toString().replace(/\/+$/, ''),
      apiToken,
      enabled,
      timeoutMs,
      ...(workspaceId ? { workspaceId } : {}),
      ...(validHealthPath ? { healthPath: validHealthPath } : {}),
    },
  };
}

/**
 * Redacts API tokens, Authorization headers, and common secret patterns from logs/errors.
 */
export function redactResoolSecrets(input: unknown, knownSecret?: string): string {
  let text = typeof input === 'string' ? input : input instanceof Error ? input.message : String(input ?? '');
  if (!text) return '';

  const secret = String(knownSecret || '').trim();
  if (secret && secret.length >= 6) {
    text = text.split(secret).join('[REDACTED_RESOOL_TOKEN]');
  }

  text = text
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/(authorization\s*[:=]\s*)(["']?)[^\r\n"',;]+/gi, '$1[REDACTED]')
    .replace(/(resool_api_token|api[_-]?key|access[_-]?token|token)(\s*[:=]\s*)(["']?)[^\s"',;&]+/gi, '$1$2[REDACTED]')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');

  return text.slice(0, 400);
}
