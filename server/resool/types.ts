/**
 * Types for the isolated Nashka Resool Integration module (Phase 1: Read-Only Diagnostics & Matching).
 */

export type ResoolErrorCode =
  | 'NOT_CONFIGURED'
  | 'HEALTH_PATH_REQUIRED'
  | 'DISABLED'
  | 'INVALID_BASE_URL'
  | 'INVALID_PATH'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'REDIRECT_BLOCKED'
  | 'NETWORK_ERROR'
  | 'UPSTREAM_ERROR'
  | 'INVALID_RESPONSE';

export type ResoolHealthStatus =
  | 'not_configured'
  | 'disabled'
  | 'invalid_config'
  | 'ok'
  | 'auth_failed'
  | 'rate_limited'
  | 'timeout'
  | 'unreachable'
  | 'error';

export interface ResoolApiConfig {
  baseUrl: string;
  apiToken: string;
  enabled: boolean;
  timeoutMs: number;
  workspaceId?: string;
  healthPath?: string;
}

export interface ResoolConfigValidationResult {
  ok: boolean;
  enabled: boolean;
  configured: boolean;
  config?: ResoolApiConfig;
  issues: string[];
}

/**
 * Strictly sanitized health check response returned by GET /api/admin/resool/health.
 * Never includes tokens, authorization headers, raw upstream payloads, or customer PII.
 */
export interface ResoolHealthReport {
  ok: boolean;
  phase: 'phase1_read_only';
  status: ResoolHealthStatus;
  configured: boolean;
  enabled: boolean;
  liveCheckAttempted: boolean;
  baseUrl: string;
  httpStatus?: number;
  errorCode?: ResoolErrorCode;
  retryAfterSeconds?: number;
  latencyMs?: number;
  messageAr: string;
  issues?: string[];
  checkedAtIso: string;
}

/** Prepared DTOs for future Phase 2 integration (not mutated in Phase 1). */
export interface ResoolContactRef {
  resoolContactId: string;
  fullName?: string;
  phoneNumber?: string;
  email?: string;
  channel?: string;
}

export interface ResoolConversationRef {
  resoolConversationId: string;
  resoolContactId: string;
  channel: string;
  status: 'open' | 'closed' | 'pending' | 'unknown';
  lastMessageAtIso?: string;
}

export interface ResoolMessageSummary {
  resoolMessageId: string;
  resoolConversationId: string;
  direction: 'inbound' | 'outbound';
  channel: string;
  textPreview: string;
  createdAtIso: string;
}

export interface ResoolNormalizedPhone {
  raw: string;
  digits: string;
  e164Digits: string;
  e164: string;
  phoneLast9: string;
  isValid: boolean;
}

export interface ResoolCustomerCandidate {
  id: string;
  fullName: string;
  phoneNumber: string;
  normalizedName?: string;
  phoneLast9?: string;
  resoolContactId?: string;
}

export type ResoolMatchDecision =
  | 'exact_external_id'
  | 'exact_phone_and_name'
  | 'shared_phone_conflict'
  | 'similar_name_only'
  | 'no_match';

export interface ResoolMatchResult {
  decision: ResoolMatchDecision;
  allowAutoMerge: boolean;
  matchedCustomer?: ResoolCustomerCandidate;
  conflictingCustomers: ResoolCustomerCandidate[];
  reasonAr: string;
}
