/**
 * Persistent Atomic SQLite Store for Meta Conversions API (CAPI) Dispatch States
 *
 * Guarantees:
 * - Uses Node's built-in `node:sqlite` (`DatabaseSync`) with WAL mode & `BEGIN IMMEDIATE`
 *   transactions for atomic deduplication locks across concurrent requests and restarts.
 * - Tracks explicit state transitions (`processing` -> `sent` | `retry_scheduled` | `failed`)
 *   alongside attempt counters, sanitized Meta error codes/subcodes, and `fbtrace_id`.
 * - Stores ZERO PII (no names, phones, emails, tokens, or raw IP/UA).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type CapiDispatchStatus = 'processing' | 'sent' | 'failed' | 'retry_scheduled';

export interface CapiDispatchRecord {
  dedupeKey: string;
  eventName: string;
  eventId: string;
  orderReferenceId: string | null;
  mode: string;
  status: CapiDispatchStatus;
  attempts: number;
  eventsReceived: number;
  httpStatus: number | null;
  metaErrorCode: number | null;
  metaErrorSubcode: number | null;
  metaErrorType: string | null;
  metaErrorMessage: string | null;
  fbtraceId: string | null;
  skippedReason: string | null;
  lastAttemptAtMs: number;
  nextRetryAtMs: number | null;
  sentAtMs: number | null;
  expiresAtMs: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CapiDispatchSummary {
  dbEngine: 'sqlite';
  dbPathName: string;
  total: number;
  sent: number;
  retryScheduled: number;
  failed: number;
  processing: number;
  recent: CapiDispatchRecord[];
}

const PROCESSING_LOCK_STALE_MS = 30_000;

let activeDb: DatabaseSync | null = null;
let activeDbPath: string | null = null;
let customDbPathOverride: string | null = null;

function resolveDefaultDbPath(): string {
  const candidates = [
    path.join(process.cwd(), '.data'),
    path.join(os.tmpdir(), 'nashka-visa-data'),
  ];

  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const probe = path.join(dir, `.capi-sqlite-probe-${process.pid}.tmp`);
      fs.writeFileSync(probe, 'ok', 'utf-8');
      fs.unlinkSync(probe);
      return path.join(dir, 'capi_events.sqlite');
    } catch {
      // Try next directory
    }
  }

  return path.join(os.tmpdir(), 'nashka-capi-events.sqlite');
}

function getEffectiveDbPath(): string {
  if (customDbPathOverride) {
    return customDbPathOverride;
  }
  return resolveDefaultDbPath();
}

function getDb(): DatabaseSync {
  const targetPath = getEffectiveDbPath();
  if (activeDb && activeDbPath === targetPath) {
    return activeDb;
  }

  if (activeDb) {
    try {
      activeDb.close();
    } catch {
      // Ignore close errors
    }
    activeDb = null;
  }

  const parentDir = path.dirname(targetPath);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS capi_event_dispatches (
      dedupe_key TEXT PRIMARY KEY,
      event_name TEXT NOT NULL,
      event_id TEXT NOT NULL,
      order_reference_id TEXT,
      mode TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('processing', 'sent', 'failed', 'retry_scheduled')),
      attempts INTEGER NOT NULL DEFAULT 0,
      events_received INTEGER NOT NULL DEFAULT 0,
      http_status INTEGER,
      meta_error_code INTEGER,
      meta_error_subcode INTEGER,
      meta_error_type TEXT,
      meta_error_message TEXT,
      fbtrace_id TEXT,
      skipped_reason TEXT,
      last_attempt_at_ms INTEGER NOT NULL,
      next_retry_at_ms INTEGER,
      sent_at_ms INTEGER,
      expires_at_ms INTEGER NOT NULL,
      created_at_iso TEXT NOT NULL,
      updated_at_iso TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_capi_status_updated
      ON capi_event_dispatches (status, updated_at_iso DESC);
    CREATE INDEX IF NOT EXISTS idx_capi_order_ref
      ON capi_event_dispatches (order_reference_id);
  `);

  activeDb = db;
  activeDbPath = targetPath;
  return db;
}

function mapRowToRecord(row: Record<string, unknown>): CapiDispatchRecord {
  return {
    dedupeKey: String(row.dedupe_key || ''),
    eventName: String(row.event_name || ''),
    eventId: String(row.event_id || ''),
    orderReferenceId: row.order_reference_id ? String(row.order_reference_id) : null,
    mode: String(row.mode || ''),
    status: String(row.status || 'failed') as CapiDispatchStatus,
    attempts: Number(row.attempts || 0),
    eventsReceived: Number(row.events_received || 0),
    httpStatus: typeof row.http_status === 'number' ? row.http_status : null,
    metaErrorCode: typeof row.meta_error_code === 'number' ? row.meta_error_code : null,
    metaErrorSubcode: typeof row.meta_error_subcode === 'number' ? row.meta_error_subcode : null,
    metaErrorType: row.meta_error_type ? String(row.meta_error_type) : null,
    metaErrorMessage: row.meta_error_message ? String(row.meta_error_message) : null,
    fbtraceId: row.fbtrace_id ? String(row.fbtrace_id) : null,
    skippedReason: row.skipped_reason ? String(row.skipped_reason) : null,
    lastAttemptAtMs: Number(row.last_attempt_at_ms || 0),
    nextRetryAtMs: typeof row.next_retry_at_ms === 'number' ? row.next_retry_at_ms : null,
    sentAtMs: typeof row.sent_at_ms === 'number' ? row.sent_at_ms : null,
    expiresAtMs: Number(row.expires_at_ms || 0),
    createdAtIso: String(row.created_at_iso || ''),
    updatedAtIso: String(row.updated_at_iso || ''),
  };
}

export type AcquireSlotResult =
  | {
      acquired: true;
      priorAttempts: number;
      priorStatus?: CapiDispatchStatus;
    }
  | {
      acquired: false;
      reason: 'already_sent' | 'in_flight';
      existing: CapiDispatchRecord;
    };

export function acquireCapiDispatchSlot(params: {
  dedupeKey: string;
  eventName: string;
  eventId: string;
  orderReferenceId?: string | null;
  mode: string;
  ttlMs: number;
}): AcquireSlotResult {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAtMs = nowMs + params.ttlMs;

  db.exec('BEGIN IMMEDIATE;');
  try {
    const existingRow = db
      .prepare('SELECT * FROM capi_event_dispatches WHERE dedupe_key = ?')
      .get(params.dedupeKey) as Record<string, unknown> | undefined;

    if (existingRow) {
      const existing = mapRowToRecord(existingRow);
      const isNotExpired = existing.expiresAtMs > nowMs;

      if (existing.status === 'sent' && isNotExpired) {
        db.exec('COMMIT;');
        return {
          acquired: false,
          reason: 'already_sent',
          existing,
        };
      }

      if (
        existing.status === 'processing' &&
        nowMs - existing.lastAttemptAtMs < PROCESSING_LOCK_STALE_MS
      ) {
        db.exec('COMMIT;');
        return {
          acquired: false,
          reason: 'in_flight',
          existing,
        };
      }

      // Allow atomic transition from failed / retry_scheduled / expired / stale processing -> processing
      const priorAttempts = isNotExpired ? existing.attempts : 0;
      db.prepare(
        `UPDATE capi_event_dispatches
         SET mode = ?,
             order_reference_id = COALESCE(order_reference_id, ?),
             status = 'processing',
             attempts = ?,
             skipped_reason = NULL,
             next_retry_at_ms = NULL,
             last_attempt_at_ms = ?,
             expires_at_ms = ?,
             updated_at_iso = ?
         WHERE dedupe_key = ?`
      ).run(
        params.mode,
        params.orderReferenceId || null,
        priorAttempts,
        nowMs,
        expiresAtMs,
        nowIso,
        params.dedupeKey
      );

      db.exec('COMMIT;');
      return {
        acquired: true,
        priorAttempts,
        priorStatus: existing.status,
      };
    }

    db.prepare(
      `INSERT INTO capi_event_dispatches (
         dedupe_key, event_name, event_id, order_reference_id, mode, status,
         attempts, events_received, last_attempt_at_ms, expires_at_ms, created_at_iso, updated_at_iso
       ) VALUES (?, ?, ?, ?, ?, 'processing', 0, 0, ?, ?, ?, ?)`
    ).run(
      params.dedupeKey,
      params.eventName,
      params.eventId,
      params.orderReferenceId || null,
      params.mode,
      nowMs,
      expiresAtMs,
      nowIso,
      nowIso
    );

    db.exec('COMMIT;');
    return {
      acquired: true,
      priorAttempts: 0,
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback errors
    }
    throw err;
  }
}

export function markCapiDispatchSent(params: {
  dedupeKey: string;
  attempts: number;
  eventsReceived: number;
  httpStatus: number;
  fbtraceId?: string | null;
  ttlMs: number;
}): void {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  db.prepare(
    `UPDATE capi_event_dispatches
     SET status = 'sent',
         attempts = ?,
         events_received = ?,
         http_status = ?,
         meta_error_code = NULL,
         meta_error_subcode = NULL,
         meta_error_type = NULL,
         meta_error_message = NULL,
         fbtrace_id = COALESCE(?, fbtrace_id),
         skipped_reason = NULL,
         next_retry_at_ms = NULL,
         last_attempt_at_ms = ?,
         sent_at_ms = ?,
         expires_at_ms = ?,
         updated_at_iso = ?
     WHERE dedupe_key = ?`
  ).run(
    params.attempts,
    params.eventsReceived,
    params.httpStatus,
    params.fbtraceId || null,
    nowMs,
    nowMs,
    nowMs + params.ttlMs,
    nowIso,
    params.dedupeKey
  );
}

export function markCapiDispatchFailed(params: {
  dedupeKey: string;
  attempts: number;
  isTransient: boolean;
  skippedReason: string;
  httpStatus?: number | null;
  metaErrorCode?: number | null;
  metaErrorSubcode?: number | null;
  metaErrorType?: string | null;
  metaErrorMessage?: string | null;
  fbtraceId?: string | null;
  nextRetryDelayMs?: number | null;
}): void {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const nextStatus: CapiDispatchStatus = params.isTransient ? 'retry_scheduled' : 'failed';
  const nextRetryAtMs =
    params.isTransient && typeof params.nextRetryDelayMs === 'number' && params.nextRetryDelayMs > 0
      ? nowMs + params.nextRetryDelayMs
      : null;

  db.prepare(
    `UPDATE capi_event_dispatches
     SET status = ?,
         attempts = ?,
         http_status = ?,
         meta_error_code = ?,
         meta_error_subcode = ?,
         meta_error_type = ?,
         meta_error_message = ?,
         fbtrace_id = COALESCE(?, fbtrace_id),
         skipped_reason = ?,
         last_attempt_at_ms = ?,
         next_retry_at_ms = ?,
         updated_at_iso = ?
     WHERE dedupe_key = ?`
  ).run(
    nextStatus,
    params.attempts,
    params.httpStatus ?? null,
    params.metaErrorCode ?? null,
    params.metaErrorSubcode ?? null,
    params.metaErrorType ?? null,
    params.metaErrorMessage ? params.metaErrorMessage.slice(0, 400) : null,
    params.fbtraceId ?? null,
    params.skippedReason,
    nowMs,
    nextRetryAtMs,
    nowIso,
    params.dedupeKey
  );
}

export function getCapiDispatchRecord(dedupeKey: string): CapiDispatchRecord | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM capi_event_dispatches WHERE dedupe_key = ?')
    .get(dedupeKey) as Record<string, unknown> | undefined;
  return row ? mapRowToRecord(row) : null;
}

export function getCapiDispatchSummary(recentLimit = 15): CapiDispatchSummary {
  const db = getDb();
  const countRows = db
    .prepare('SELECT status, COUNT(*) as cnt FROM capi_event_dispatches GROUP BY status')
    .all() as Array<{ status: string; cnt: number }>;

  let sent = 0;
  let retryScheduled = 0;
  let failed = 0;
  let processing = 0;

  for (const row of countRows) {
    const cnt = Number(row.cnt || 0);
    if (row.status === 'sent') sent = cnt;
    else if (row.status === 'retry_scheduled') retryScheduled = cnt;
    else if (row.status === 'failed') failed = cnt;
    else if (row.status === 'processing') processing = cnt;
  }

  const safeLimit = Math.max(1, Math.min(50, Math.floor(recentLimit)));
  const recentRows = db
    .prepare('SELECT * FROM capi_event_dispatches ORDER BY updated_at_iso DESC LIMIT ?')
    .all(safeLimit) as Array<Record<string, unknown>>;

  return {
    dbEngine: 'sqlite',
    dbPathName: path.basename(getEffectiveDbPath()),
    total: sent + retryScheduled + failed + processing,
    sent,
    retryScheduled,
    failed,
    processing,
    recent: recentRows.map(mapRowToRecord),
  };
}

export function configureCapiDbPathForTesting(dbPath: string | null): void {
  if (activeDb) {
    try {
      activeDb.close();
    } catch {
      // Ignore
    }
    activeDb = null;
    activeDbPath = null;
  }
  customDbPathOverride = dbPath;
}
