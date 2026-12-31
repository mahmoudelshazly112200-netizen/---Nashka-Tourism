/**
 * Server-only REST API client for Resool Developer API (`https://api.resool.io/v1`).
 *
 * Phase 1 Guarantees:
 * - Strictly read-only (GET only). Zero create/update/delete calls to Resool.
 * - Reads `RESOOL_API_TOKEN` exclusively from server environment variables.
 * - Enforces HTTPS-only `api.resool.io/v1`, `redirect: 'error'`, and `AbortController` timeout.
 * - Redacts secrets from all errors, logs, and returned health reports.
 */

import {
  APPROVED_RESOOL_BASE_URL,
  readResoolConfigFromEnv,
  redactResoolSecrets,
  validateResoolBaseUrl,
  validateResoolRelativePath,
} from './config.ts';
import type {
  ResoolApiConfig,
  ResoolErrorCode,
  ResoolHealthReport,
} from './types.ts';

export interface ResoolGetResult<T = unknown> {
  ok: boolean;
  httpStatus?: number;
  data?: T;
  errorCode?: ResoolErrorCode;
  retryAfterSeconds?: number;
  errorMessageAr?: string;
  latencyMs: number;
}

export interface ResoolClientOptions {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  logger?: (level: 'info' | 'warn' | 'error', message: string) => void;
}

function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  const numeric = Number.parseInt(trimmed, 10);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.min(60, numeric);
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
    return Math.min(60, Math.max(0, diffSec));
  }
  return undefined;
}

function isRedirectFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = `${err.name} ${err.message}`.toLowerCase();
  return msg.includes('redirect');
}

export class ResoolApiClient {
  private readonly env: NodeJS.ProcessEnv;
  private readonly fetchImpl: typeof fetch;
  private readonly logFn: (level: 'info' | 'warn' | 'error', message: string) => void;

  constructor(options: ResoolClientOptions = {}) {
    this.env = options.env || process.env;
    this.fetchImpl = options.fetchImpl || fetch;
    this.logFn =
      options.logger ||
      ((level, msg) => {
        if (level === 'error') console.error(msg);
        else if (level === 'warn') console.warn(msg);
      });
  }

  private safeLog(
    level: 'info' | 'warn' | 'error',
    message: string,
    token?: string
  ): void {
    this.logFn(level, `[Resool] ${redactResoolSecrets(message, token)}`);
  }

  /**
   * Executes a strictly validated, read-only GET request against `https://api.resool.io/v1`.
   */
  public async getReadOnly<T = unknown>(
    relativePath: string,
    configOverride?: ResoolApiConfig
  ): Promise<ResoolGetResult<T>> {
    const startMs = Date.now();
    const validation = configOverride
      ? { ok: true, enabled: configOverride.enabled, configured: Boolean(configOverride.apiToken), config: configOverride, issues: [] }
      : readResoolConfigFromEnv(this.env);

    if (!validation.ok || !validation.config) {
      return {
        ok: false,
        errorCode: 'INVALID_BASE_URL',
        errorMessageAr: validation.issues[0] || 'إعدادات الاتصال بـ Resool غير صالحة.',
        latencyMs: Date.now() - startMs,
      };
    }

    const config = validation.config;
    if (!config.enabled) {
      return {
        ok: false,
        errorCode: 'DISABLED',
        errorMessageAr: 'تكامل Resool معطّل حاليًا عبر متغير RESOOL_ENABLED.',
        latencyMs: Date.now() - startMs,
      };
    }

    if (!config.apiToken) {
      return {
        ok: false,
        errorCode: 'NOT_CONFIGURED',
        errorMessageAr: 'لم يتم ضبط RESOOL_API_TOKEN على الخادم بعد.',
        latencyMs: Date.now() - startMs,
      };
    }

    const safeBase = validateResoolBaseUrl(config.baseUrl);
    if (!safeBase) {
      return {
        ok: false,
        errorCode: 'INVALID_BASE_URL',
        errorMessageAr: 'تم حظر عنوان الوجهة لأنه لا يطابق https://api.resool.io/v1.',
        latencyMs: Date.now() - startMs,
      };
    }

    if (!String(relativePath || '').trim()) {
      return {
        ok: false,
        errorCode: 'HEALTH_PATH_REQUIRED',
        errorMessageAr: 'مسار الطلب الموثّق مطلوب قبل إجراء أي اتصال بخادم Resool.',
        latencyMs: Date.now() - startMs,
      };
    }

    const safePath = validateResoolRelativePath(relativePath);
    if (!safePath) {
      return {
        ok: false,
        errorCode: 'INVALID_PATH',
        errorMessageAr: 'تم حظر المسار المطلوب لأنه غير آمن.',
        latencyMs: Date.now() - startMs,
      };
    }

    const targetUrl = new URL(`${safeBase.toString().replace(/\/+$/, '')}${safePath}`);
    if (
      targetUrl.protocol !== 'https:' ||
      targetUrl.origin !== 'https://api.resool.io' ||
      !targetUrl.pathname.startsWith('/v1/')
    ) {
      return {
        ok: false,
        errorCode: 'INVALID_BASE_URL',
        errorMessageAr: 'تم حظر وجهة الطلب لأنها خارج نطاق API الرسمي.',
        latencyMs: Date.now() - startMs,
      };
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${config.apiToken}`,
      Accept: 'application/json',
    };
    if (config.workspaceId) {
      headers['X-Workspace-Id'] = config.workspaceId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await this.fetchImpl(targetUrl.toString(), {
        method: 'GET',
        headers,
        redirect: 'error',
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startMs;

      // Reject 3xx responses even if a custom fetch implementation doesn't throw on redirect:'error'
      if (response.status >= 300 && response.status < 400) {
        this.safeLog('warn', `Blocked unauthorized redirect (${response.status})`, config.apiToken);
        return {
          ok: false,
          httpStatus: response.status,
          errorCode: 'REDIRECT_BLOCKED',
          errorMessageAr: 'تم حظر تحويل غير مصرح به من خادم الوجهة.',
          latencyMs,
        };
      }

      if (response.status === 401) {
        this.safeLog('warn', 'Authentication failed (HTTP 401)', config.apiToken);
        return {
          ok: false,
          httpStatus: 401,
          errorCode: 'UNAUTHORIZED',
          errorMessageAr: 'رفض خادم Resool المصادقة (401) — يرجى مراجعة صلاحية RESOOL_API_TOKEN.',
          latencyMs,
        };
      }

      if (response.status === 403) {
        this.safeLog('warn', 'Access forbidden (HTTP 403)', config.apiToken);
        return {
          ok: false,
          httpStatus: 403,
          errorCode: 'FORBIDDEN',
          errorMessageAr: 'لا يملك المفتاح صلاحية الوصول إلى هذا المورد في Resool (403).',
          latencyMs,
        };
      }

      if (response.status === 429) {
        const retryAfterSeconds = parseRetryAfterSeconds(response.headers.get('retry-after'));
        this.safeLog('warn', 'Rate limit reached (HTTP 429)', config.apiToken);
        return {
          ok: false,
          httpStatus: 429,
          errorCode: 'RATE_LIMITED',
          ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
          errorMessageAr: 'تم تجاوز حد الطلبات لدى Resool مؤقتًا (429).',
          latencyMs,
        };
      }

      if (!response.ok) {
        this.safeLog('warn', `Upstream request failed (HTTP ${response.status})`, config.apiToken);
        return {
          ok: false,
          httpStatus: response.status,
          errorCode: 'UPSTREAM_ERROR',
          errorMessageAr: `استجابة غير متوقعة من خادم Resool (${response.status}).`,
          latencyMs,
        };
      }

      const contentType = String(response.headers.get('content-type') || '').toLowerCase();
      if (contentType && !contentType.includes('application/json')) {
        return {
          ok: false,
          httpStatus: response.status,
          errorCode: 'INVALID_RESPONSE',
          errorMessageAr: 'أعاد خادم Resool صيغة استجابة غير متوقعة (ليست JSON).',
          latencyMs,
        };
      }

      let data: T | undefined;
      try {
        data = (await response.json()) as T;
      } catch {
        return {
          ok: false,
          httpStatus: response.status,
          errorCode: 'INVALID_RESPONSE',
          errorMessageAr: 'تعذر تحليل استجابة JSON من خادم Resool.',
          latencyMs,
        };
      }

      return {
        ok: true,
        httpStatus: response.status,
        data,
        latencyMs,
      };
    } catch (err) {
      const latencyMs = Date.now() - startMs;
      if (err instanceof Error && err.name === 'AbortError') {
        this.safeLog('warn', `Request timed out after ${config.timeoutMs}ms`, config.apiToken);
        return {
          ok: false,
          errorCode: 'TIMEOUT',
          errorMessageAr: 'انتهت مهلة الاتصال بخادم Resool قبل استلام رد.',
          latencyMs,
        };
      }

      if (isRedirectFailure(err)) {
        this.safeLog('warn', 'Blocked unauthorized redirect response', config.apiToken);
        return {
          ok: false,
          errorCode: 'REDIRECT_BLOCKED',
          errorMessageAr: 'تم حظر تحويل غير مصرح به من خادم الوجهة.',
          latencyMs,
        };
      }

      this.safeLog(
        'error',
        `Network failure: ${err instanceof Error ? err.message : 'unknown error'}`,
        config.apiToken
      );
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        errorMessageAr: 'تعذر الاتصال بخادم Resool حاليًا.',
        latencyMs,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Executes a read-only health check and returns strictly sanitized diagnostics
   * (never exposes the API token, auth headers, or customer payloads).
   */
  public async checkHealth(): Promise<ResoolHealthReport> {
    const checkedAtIso = new Date().toISOString();
    const validation = readResoolConfigFromEnv(this.env);

    if (!validation.ok || !validation.config) {
      return {
        ok: false,
        phase: 'phase1_read_only',
        status: 'invalid_config',
        configured: false,
        enabled: validation.enabled,
        liveCheckAttempted: false,
        baseUrl: APPROVED_RESOOL_BASE_URL,
        errorCode: 'INVALID_BASE_URL',
        issues: validation.issues,
        messageAr: 'إعدادات اتصال Resool على الخادم غير صالحة.',
        checkedAtIso,
      };
    }

    const config = validation.config;

    if (!config.enabled) {
      return {
        ok: false,
        phase: 'phase1_read_only',
        status: 'disabled',
        configured: Boolean(config.apiToken && config.healthPath),
        enabled: false,
        liveCheckAttempted: false,
        baseUrl: config.baseUrl,
        errorCode: 'DISABLED',
        messageAr:
          'تكامل Resool معطّل افتراضيًا — لا يُفعَّل إلا عند ضبط RESOOL_ENABLED=true صراحةً.',
        checkedAtIso,
      };
    }

    if (!config.apiToken) {
      return {
        ok: false,
        phase: 'phase1_read_only',
        status: 'not_configured',
        configured: false,
        enabled: true,
        liveCheckAttempted: false,
        baseUrl: config.baseUrl,
        errorCode: 'NOT_CONFIGURED',
        messageAr: 'لم يتم ضبط RESOOL_API_TOKEN على الخادم بعد — لم يُجرَ اختبار اتصال حي.',
        checkedAtIso,
      };
    }

    if (!config.healthPath) {
      return {
        ok: false,
        phase: 'phase1_read_only',
        status: 'not_configured',
        configured: false,
        enabled: true,
        liveCheckAttempted: false,
        baseUrl: config.baseUrl,
        errorCode: 'HEALTH_PATH_REQUIRED',
        messageAr:
          'إعداد مسار الفحص الموثّق RESOOL_HEALTH_PATH مطلوب قبل إجراء أي اتصال حي بـ Resool — لم يُجرَ أي طلب خارجي.',
        checkedAtIso,
      };
    }

    const result = await this.getReadOnly(config.healthPath, config);
    if (result.ok) {
      return {
        ok: true,
        phase: 'phase1_read_only',
        status: 'ok',
        configured: true,
        enabled: true,
        liveCheckAttempted: true,
        baseUrl: config.baseUrl,
        httpStatus: result.httpStatus,
        latencyMs: result.latencyMs,
        messageAr: 'تم التحقق من الاتصال بخادم Resool بنجاح (قراءة فقط).',
        checkedAtIso,
      };
    }

    let status: ResoolHealthReport['status'] = 'error';
    if (result.errorCode === 'UNAUTHORIZED' || result.errorCode === 'FORBIDDEN') {
      status = 'auth_failed';
    } else if (result.errorCode === 'RATE_LIMITED') {
      status = 'rate_limited';
    } else if (result.errorCode === 'TIMEOUT') {
      status = 'timeout';
    } else if (result.errorCode === 'NETWORK_ERROR' || result.errorCode === 'REDIRECT_BLOCKED') {
      status = 'unreachable';
    }

    return {
      ok: false,
      phase: 'phase1_read_only',
      status,
      configured: true,
      enabled: true,
      liveCheckAttempted: true,
      baseUrl: config.baseUrl,
      ...(result.httpStatus !== undefined ? { httpStatus: result.httpStatus } : {}),
      ...(result.errorCode ? { errorCode: result.errorCode } : {}),
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
      latencyMs: result.latencyMs,
      messageAr: result.errorMessageAr || 'تعذر التحقق من الاتصال بخادم Resool.',
      checkedAtIso,
    };
  }
}
