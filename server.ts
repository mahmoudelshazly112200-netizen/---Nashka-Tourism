import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  dispatchMetaCapiEvent,
  getServerTrackingHealth,
  inspectMetaCapiHealth,
  isSupportedCapiEvent,
  sanitizeServerCustomData,
  type CapiDispatchResult,
} from './server/metaCapi.ts';
import { buildOrderConversionEventId } from './src/tracking/events.ts';
import { evaluateTrackingEnvironmentPolicy } from './src/tracking/domainPolicy.ts';
import {
  dispatchOrderWhatsappConfirmation,
  isMakeWhatsappConfigured,
  type WhatsappConfirmationRecord,
} from './server/makeWhatsapp.ts';
import {
  buildNonDestructiveDataQualityReport,
  evaluateApplicationPurgeGuard,
  evaluateCustomerSoftDeleteGuard,
  findRecentNearDuplicate,
  generateAtomicUniqueReferenceId,
  normalizeDigitsOnly,
  normalizePersonNameForCompare,
  readAuditLogsFromDisk,
  recordAuditLogSerialized,
  runSerialized,
  sanitizePlainText,
  SERVER_ROLE_PERMISSIONS_MATRIX,
  type ServerPermissionKey,
  type ServerStaffRole,
  type SoftDeleteRecordMeta,
} from './server/operationsCore.ts';
import { createResoolAdminRouter } from './server/resool/routes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const PRICE_PER_PERSON_EGP = 7900;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const AUTHORIZED_SUPER_ADMIN_EMAIL = 'nashkatourism@gmail.com';
const GOOGLE_SECURETOKEN_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function loadFirebaseConfig(): { projectId: string; databaseId: string; apiKey: string } {
  try {
    const cwdConfigPath = path.join(process.cwd(), 'firebase-applet-config.json');
    const localConfigPath = path.join(__dirname, 'firebase-applet-config.json');
    const configPath = fs.existsSync(cwdConfigPath) ? cwdConfigPath : localConfigPath;
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
        apiKey?: string;
      };
      return {
        projectId: parsed.projectId || '',
        databaseId: parsed.firestoreDatabaseId || '(default)',
        apiKey: parsed.apiKey || '',
      };
    }
  } catch {
    // Fallback if config unreadable
  }
  return { projectId: '', databaseId: '(default)', apiKey: '' };
}

const FIREBASE_CONFIG = loadFirebaseConfig();
const FIREBASE_PROJECT_ID = FIREBASE_CONFIG.projectId;
const FIREBASE_DATABASE_ID = FIREBASE_CONFIG.databaseId;
const FIREBASE_API_KEY = FIREBASE_CONFIG.apiKey;

type StaffRole = ServerStaffRole;
type AdminPermissionKey = ServerPermissionKey;

const STAFF_ROLE_LABELS_AR: Record<StaffRole, string> = {
  super_admin: 'المدير العام',
  visa_operations_manager: 'مدير عمليات التأشيرات',
  document_reviewer: 'مراجع المستندات',
  customer_support: 'مسؤول خدمة العملاء',
};

const APP_STATUS_LABELS_AR: Record<string, string> = {
  new_submission: 'طلب جديد',
  documents_under_review: 'قيد مراجعة المستندات',
  additional_info_needed: 'مطلوب استكمال بيانات',
  customer_no_answer: 'العميل لا يرد على الهاتف',
  customer_postponed: 'العميل طلب التأجيل',
  contact_requested: 'مطلوب التواصل معنا',
  ready_for_processing: 'جاهز للتنفيذ',
  visa_issued: 'صدرت التأشيرة',
  rejected: 'مرفوض / مغلق',
};

const SERVER_ROLE_PERMISSIONS = SERVER_ROLE_PERMISSIONS_MATRIX;

interface VerifiedAdminSession {
  uid: string;
  email: string;
  role: StaffRole;
}

interface AdminRequest extends Request {
  adminSession?: VerifiedAdminSession;
}

interface GoogleJwkKey extends crypto.JsonWebKey {
  kid?: string;
}

let cachedJwks: { keys: GoogleJwkKey[]; expiresAtMs: number } | null = null;

async function getGoogleSecureTokenJwks(forceRefresh = false): Promise<GoogleJwkKey[]> {
  if (!forceRefresh && cachedJwks && Date.now() < cachedJwks.expiresAtMs) {
    return cachedJwks.keys;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(GOOGLE_SECURETOKEN_JWK_URL, {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error('Unable to fetch Google SecureToken public keys');
    }
    const body = (await response.json()) as { keys?: GoogleJwkKey[] };
    const keys = Array.isArray(body.keys) ? body.keys : [];
    cachedJwks = {
      keys,
      expiresAtMs: Date.now() + 60 * 60 * 1000,
    };
    return keys;
  } finally {
    clearTimeout(timer);
  }
}

async function lookupStaffDirectoryRoleFromFirestore(
  email: string,
  idToken: string
): Promise<StaffRole | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const normalized = email.trim().toLowerCase();
  const digest = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
  const staffKey = `stf_${digest}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents/staffDirectory/${encodeURIComponent(
    staffKey
  )}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return null;

    const docBody = (await response.json()) as {
      fields?: {
        email?: { stringValue?: string };
        role?: { stringValue?: string };
      };
    };
    const docEmail = String(docBody.fields?.email?.stringValue || '').trim().toLowerCase();
    const docRole = String(docBody.fields?.role?.stringValue || '').trim();
    if (docEmail !== normalized) return null;
    if (
      docRole === 'visa_operations_manager' ||
      docRole === 'document_reviewer' ||
      docRole === 'customer_support'
    ) {
      return docRole;
    }
    return null;
  } catch {
    return null;
  }
}

async function verifyFirebaseStaffSession(idToken: string): Promise<VerifiedAdminSession | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const email = String(payload.email || '').trim().toLowerCase();
  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    payload.email_verified !== true ||
    !email
  ) {
    return null;
  }

  let keys = await getGoogleSecureTokenJwks(false);
  let matchingJwk = keys.find((k) => k.kid === header.kid);
  if (!matchingJwk) {
    keys = await getGoogleSecureTokenJwks(true);
    matchingJwk = keys.find((k) => k.kid === header.kid);
  }
  if (!matchingJwk) return null;

  try {
    const publicKey = crypto.createPublicKey({
      key: matchingJwk,
      format: 'jwk',
    });
    const sigValid = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${headerB64}.${payloadB64}`),
      publicKey,
      Buffer.from(signatureB64, 'base64url')
    );
    if (!sigValid) return null;
  } catch {
    return null;
  }

  if (email === AUTHORIZED_SUPER_ADMIN_EMAIL) {
    return { uid: payload.sub, email, role: 'super_admin' };
  }

  const staffRole = await lookupStaffDirectoryRoleFromFirestore(email, idToken);
  if (!staffRole) return null;

  return { uid: payload.sub, email, role: staffRole };
}

const ALLOWED_PASSPORT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_BANK_STATUSES = new Set([
  'available_if_requested',
  'not_available_currently',
  'need_consultation',
]);
const VALID_APP_STATUSES = new Set([
  'new_submission',
  'documents_under_review',
  'additional_info_needed',
  'customer_no_answer',
  'customer_postponed',
  'contact_requested',
  'ready_for_processing',
  'visa_issued',
  'rejected',
]);
const VALID_DOC_STATUSES = new Set([
  'pending',
  'approved',
  'replacement_required',
]);

const SAFE_STORED_FILENAME_REGEX = /^[0-9]+-[0-9a-f-]+\.(jpg|jpeg|png|webp|pdf|bin)$/i;

function isStorageDirWritable(dirPath: string): boolean {
  try {
    const uploadsSubdir = path.join(dirPath, 'uploads');
    if (!fs.existsSync(uploadsSubdir)) {
      fs.mkdirSync(uploadsSubdir, { recursive: true });
    }
    const probeFile = path.join(dirPath, `.write-probe-${process.pid}.tmp`);
    fs.writeFileSync(probeFile, 'ok', 'utf-8');
    fs.unlinkSync(probeFile);

    for (const jsonFile of [
      'applications.json',
      'leads.json',
      'audit_logs.json',
      'trashed_customers.json',
    ]) {
      const target = path.join(dirPath, jsonFile);
      if (fs.existsSync(target)) {
        fs.accessSync(target, fs.constants.R_OK | fs.constants.W_OK);
      } else {
        fs.writeFileSync(target, JSON.stringify([], null, 2), 'utf-8');
      }
    }
    fs.accessSync(uploadsSubdir, fs.constants.R_OK | fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveWritableDataDir(): string {
  const localDataDir = path.join(process.cwd(), '.data');
  if (isStorageDirWritable(localDataDir)) {
    return localDataDir;
  }
  const tmpDataDir = path.join(os.tmpdir(), 'nashka-visa-data');
  isStorageDirWritable(tmpDataDir);
  return tmpDataDir;
}

const DATA_DIR = resolveWritableDataDir();
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const APPLICATIONS_DB_PATH = path.join(DATA_DIR, 'applications.json');
const LEADS_DB_PATH = path.join(DATA_DIR, 'leads.json');
const INQUIRIES_DB_PATH = path.join(DATA_DIR, 'inquiries.json');
const AUDIT_LOGS_DB_PATH = path.join(DATA_DIR, 'audit_logs.json');
const TRASH_CUSTOMERS_DB_PATH = path.join(DATA_DIR, 'trashed_customers.json');
const IN_FLIGHT_REFERENCE_IDS = new Set<string>();

function ensureStorageReady(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(APPLICATIONS_DB_PATH)) {
    fs.writeFileSync(APPLICATIONS_DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(LEADS_DB_PATH)) {
    fs.writeFileSync(LEADS_DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(INQUIRIES_DB_PATH)) {
    fs.writeFileSync(INQUIRIES_DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(AUDIT_LOGS_DB_PATH)) {
    fs.writeFileSync(AUDIT_LOGS_DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(TRASH_CUSTOMERS_DB_PATH)) {
    fs.writeFileSync(TRASH_CUSTOMERS_DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

interface StoredDocumentItem {
  id: string;
  type: 'passport' | 'personal_photo';
  labelAr: string;
  fileName: string;
  storedFileName: string;
  fileSizeBytes: number;
  mimeType: string;
  verificationStatus: string;
  replacementReason?: string;
  softDelete?: SoftDeleteRecordMeta;
}

interface StoredHistoryEntry {
  id: string;
  timestampIso: string;
  actorEmail: string;
  actorRoleAr: string;
  actionType:
    | 'status_change'
    | 'document_review'
    | 'note_update'
    | 'assignment_update'
    | 'whatsapp_notification'
    | 'soft_delete'
    | 'restore_record';
  summaryAr: string;
  note?: string;
}

interface StoredApplicantItem {
  id: string;
  fullName: string;
  relationAr: string;
  passportStatus: string;
  photoStatus: string;
  biometricStatus: 'pending' | 'scheduled' | 'completed';
  notes?: string;
}

interface StoredAttributionMetadata {
  firstTouch?: Record<string, string>;
  lastTouch?: Record<string, string>;
}

interface StoredTrackingContext {
  marketingConsent: boolean;
  fbp?: string;
  fbc?: string;
  originHost?: string;
  eventSourceUrl?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
}

interface StoredQualificationRecord {
  qualifiedAtIso: string;
  qualifiedByEmail: string;
  note?: string;
  capiEventId?: string;
  capiSent?: boolean;
  capiMode?: string;
  capiSkippedReason?: string;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  fbtraceId?: string;
}

interface StoredPaymentConfirmationRecord {
  status: 'confirmed';
  paidAmountEgp: number;
  currency: 'EGP';
  paymentSource: string;
  paymentReference: string;
  confirmedAtIso: string;
  confirmedByEmail: string;
  capiEventId?: string;
  capiSent?: boolean;
  capiMode?: string;
  capiSkippedReason?: string;
  metaErrorCode?: number;
  metaErrorSubcode?: number;
  fbtraceId?: string;
}

interface StoredApplicationRecord {
  id: string;
  referenceId: string;
  customerId: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  expectedTravelDate: string;
  applicantsCount: number;
  totalAmountEgp: number;
  bankStatementStatus: string;
  explanatoryNotes: string;
  internalNotes?: string;
  assignedToEmail?: string;
  assignedToNameAr?: string;
  biometricsAppointmentDate?: string;
  biometricsCenter?: string;
  applicants?: StoredApplicantItem[];
  status: string;
  documents: StoredDocumentItem[];
  statusHistory?: StoredHistoryEntry[];
  whatsappConfirmation?: WhatsappConfirmationRecord;
  createdAt: string;
  source: 'backend_persisted';
  clientSubmissionId?: string;
  receiptTokenHash?: string;
  attribution?: StoredAttributionMetadata;
  trackingContext?: StoredTrackingContext;
  qualification?: StoredQualificationRecord;
  payment?: StoredPaymentConfirmationRecord;
  softDelete?: SoftDeleteRecordMeta;
}

interface StoredTrashedCustomerRecord {
  id: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  applicationsCount: number;
  totalSpentEgp: number;
  latestReferenceId?: string;
  softDelete: SoftDeleteRecordMeta;
}

function hashReceiptToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

function stripInternalApplicationFields(
  record: StoredApplicationRecord
): Omit<StoredApplicationRecord, 'receiptTokenHash' | 'clientSubmissionId' | 'trackingContext'> {
  const {
    receiptTokenHash: _tokenHash,
    clientSubmissionId: _subId,
    trackingContext: _trackingContext,
    ...safeRecord
  } = record;
  return {
    ...safeRecord,
    documents: (safeRecord.documents || []).filter((doc) => !doc.softDelete),
  };
}

interface StoredProgressiveLeadRecord {
  id: string;
  leadSessionId: string;
  fullName: string;
  phoneNumber: string;
  nationality: string;
  currentProfession: string;
  status: 'preliminary_lead' | 'converted';
  sourceStep: 1;
  createdAt: string;
  updatedAt: string;
  convertedReferenceId?: string;
  convertedAt?: string;
  attribution?: StoredAttributionMetadata;
  softDelete?: SoftDeleteRecordMeta;
}

function readApplications(): StoredApplicationRecord[] {
  ensureStorageReady();
  try {
    const raw = fs.readFileSync(APPLICATIONS_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeApplications(records: StoredApplicationRecord[]): void {
  ensureStorageReady();
  const tempPath = `${APPLICATIONS_DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, APPLICATIONS_DB_PATH);
}

function readProgressiveLeads(): StoredProgressiveLeadRecord[] {
  ensureStorageReady();
  try {
    const raw = fs.readFileSync(LEADS_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeProgressiveLeads(records: StoredProgressiveLeadRecord[]): void {
  ensureStorageReady();
  const tempPath = `${LEADS_DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, LEADS_DB_PATH);
}

interface StoredContactInquiryRecord {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  service: 'tourist_visa' | 'electronic_tourist_visa' | 'umrah_visa' | 'other';
  serviceLabelAr: string;
  message: string;
  status: 'new';
  createdAt: string;
}

const CONTACT_INQUIRY_SERVICES: Record<StoredContactInquiryRecord['service'], string> = {
  tourist_visa: 'التأشيرة السياحية السعودية',
  electronic_tourist_visa: 'التأشيرة السياحية الإلكترونية',
  umrah_visa: 'تأشيرة العمرة',
  other: 'استفسار آخر',
};

function readContactInquiries(): StoredContactInquiryRecord[] {
  ensureStorageReady();
  try {
    const raw = fs.readFileSync(INQUIRIES_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeContactInquiries(records: StoredContactInquiryRecord[]): void {
  ensureStorageReady();
  const tempPath = `${INQUIRIES_DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, INQUIRIES_DB_PATH);
}

function readTrashedCustomers(): StoredTrashedCustomerRecord[] {
  ensureStorageReady();
  try {
    const raw = fs.readFileSync(TRASH_CUSTOMERS_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTrashedCustomers(records: StoredTrashedCustomerRecord[]): void {
  ensureStorageReady();
  const tempPath = `${TRASH_CUSTOMERS_DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, TRASH_CUSTOMERS_DB_PATH);
}

function normalizeDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

const ALLOWED_ATTRIBUTION_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'fbclid',
  'fbc',
  'campaign_id',
  'adset_id',
  'ad_id',
  'placement',
  'landingPath',
  'referrerHost',
  'capturedAtIso',
]);

function sanitizeStoredTouch(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_ATTRIBUTION_KEYS.has(k) || typeof v !== 'string') continue;
    const maxLen = k === 'fbclid' || k === 'fbc' ? 260 : 140;
    const cleaned = v.trim().slice(0, maxLen);
    if (cleaned && !/@/.test(cleaned)) {
      out[k] = cleaned;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function parseOptionalAttribution(rawInput: unknown): StoredAttributionMetadata | undefined {
  try {
    let parsed: { firstTouch?: unknown; lastTouch?: unknown } | null = null;
    if (typeof rawInput === 'string') {
      if (!rawInput.trim() || rawInput.length > 6144) return undefined;
      parsed = JSON.parse(rawInput) as { firstTouch?: unknown; lastTouch?: unknown };
    } else if (rawInput && typeof rawInput === 'object') {
      parsed = rawInput as { firstTouch?: unknown; lastTouch?: unknown };
    }
    if (!parsed) return undefined;
    const firstTouch = sanitizeStoredTouch(parsed.firstTouch);
    const lastTouch = sanitizeStoredTouch(parsed.lastTouch);
    if (!firstTouch && !lastTouch) return undefined;
    return {
      ...(firstTouch ? { firstTouch } : {}),
      ...(lastTouch ? { lastTouch } : {}),
    };
  } catch {
    return undefined;
  }
}

function extractRequestClientIp(req: Request): string | undefined {
  return req.ip || req.socket.remoteAddress || undefined;
}

function parseOptionalTrackingContext(
  rawInput: unknown,
  req: Request,
  attribution?: StoredAttributionMetadata
): StoredTrackingContext {
  let parsed: {
    marketingConsent?: unknown;
    fbp?: unknown;
    fbc?: unknown;
    eventSourceUrl?: unknown;
  } = {};
  try {
    if (typeof rawInput === 'string' && rawInput.trim() && rawInput.length <= 2048) {
      parsed = JSON.parse(rawInput) as typeof parsed;
    } else if (rawInput && typeof rawInput === 'object') {
      parsed = rawInput as typeof parsed;
    }
  } catch {
    parsed = {};
  }

  const marketingConsent = parsed.marketingConsent === true;
  const originHost = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
  const eventSourceUrl =
    typeof parsed.eventSourceUrl === 'string' &&
    /^https?:\/\/[^\s]{4,300}$/i.test(parsed.eventSourceUrl.trim())
      ? parsed.eventSourceUrl.trim()
      : undefined;

  if (!marketingConsent) {
    return {
      marketingConsent: false,
      ...(originHost ? { originHost } : {}),
      ...(eventSourceUrl ? { eventSourceUrl } : {}),
    };
  }

  const rawFbp = typeof parsed.fbp === 'string' ? parsed.fbp.trim() : '';
  const fbp = /^fb\.\d+\.\d+\.\d+$/i.test(rawFbp) ? rawFbp : undefined;

  const candidateFbc =
    (typeof parsed.fbc === 'string' ? parsed.fbc.trim() : '') ||
    attribution?.lastTouch?.fbc ||
    attribution?.firstTouch?.fbc ||
    '';
  const fbc = /^fb\.\d+\.\d+\.[a-zA-Z0-9_.-]+$/i.test(candidateFbc) ? candidateFbc : undefined;

  const clientIpAddress = extractRequestClientIp(req);
  const clientUserAgent = String(req.headers['user-agent'] || '').trim().slice(0, 320) || undefined;

  return {
    marketingConsent: true,
    ...(fbp ? { fbp } : {}),
    ...(fbc ? { fbc } : {}),
    ...(originHost ? { originHost } : {}),
    ...(eventSourceUrl ? { eventSourceUrl } : {}),
    ...(clientIpAddress ? { clientIpAddress } : {}),
    ...(clientUserAgent ? { clientUserAgent } : {}),
  };
}

function extractAttributionCustomParams(
  attribution?: StoredAttributionMetadata
): Record<string, string> {
  const source = attribution?.lastTouch || attribution?.firstTouch;
  if (!source) return {};
  const keys = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'campaign_id',
    'adset_id',
    'ad_id',
    'placement',
  ] as const;
  const out: Record<string, string> = {};
  for (const k of keys) {
    if (typeof source[k] === 'string' && source[k]) {
      out[k] = source[k];
    }
  }
  return out;
}

function isValidFutureOrTodayIsoDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return false;
  }

  const minAllowedMs = Date.now() - 36 * 60 * 60 * 1000;
  const maxAllowedMs = Date.now() + 365 * 5 * 24 * 60 * 60 * 1000;
  return candidate.getTime() >= minAllowedMs && candidate.getTime() <= maxAllowedMs;
}

function verifyFileMagicBytes(filePath: string, expectedMime: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const header = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, header, 0, 12, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) return false;

    if (expectedMime === 'image/jpeg') {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (expectedMime === 'image/png') {
      return (
        bytesRead >= 8 &&
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47 &&
        header[4] === 0x0d &&
        header[5] === 0x0a &&
        header[6] === 0x1a &&
        header[7] === 0x0a
      );
    }
    if (expectedMime === 'image/webp') {
      return (
        bytesRead >= 12 &&
        header.subarray(0, 4).toString('ascii') === 'RIFF' &&
        header.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    if (expectedMime === 'application/pdf') {
      return bytesRead >= 5 && header.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    return false;
  } catch {
    return false;
  }
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const recent = (hits.get(clientIp) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المسموح للطلبات المتتالية، يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      });
      return;
    }

    recent.push(now);
    hits.set(clientIp, recent);

    if (hits.size > 1000) {
      for (const [ip, timestamps] of hits.entries()) {
        if (timestamps.every((ts) => now - ts >= windowMs)) {
          hits.delete(ip);
        }
      }
    }

    next();
  };
}

function allocateReferenceIdAtomically(existing: StoredApplicationRecord[]): string {
  return generateAtomicUniqueReferenceId(
    existing.map((r) => r.referenceId),
    IN_FLIGHT_REFERENCE_IDS
  );
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureStorageReady();
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const safeExt = MIME_TO_EXT[file.mimetype] || '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${safeExt}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 2,
    fields: 22,
    fieldSize: 16 * 1024,
  },
});

function cleanupUploadedFiles(filesDict: Record<string, Express.Multer.File[]> | undefined): void {
  if (!filesDict) return;
  for (const list of Object.values(filesDict)) {
    for (const f of list) {
      try {
        if (f.path && fs.existsSync(f.path)) {
          fs.unlinkSync(f.path);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

function timingSafeEqualStrings(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

function requireAdminPermission(permission?: AdminPermissionKey | AdminPermissionKey[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = String(req.headers.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const configuredStaticToken = (process.env.ADMIN_ACCESS_TOKEN || '').trim();
    const headerToken = String(req.headers['x-admin-token'] || '').trim();

    if (
      configuredStaticToken &&
      (timingSafeEqualStrings(bearerToken, configuredStaticToken) ||
        timingSafeEqualStrings(headerToken, configuredStaticToken))
    ) {
      (req as AdminRequest).adminSession = {
        uid: 'static_admin',
        email: AUTHORIZED_SUPER_ADMIN_EMAIL,
        role: 'super_admin',
      };
      next();
      return;
    }

    if (!bearerToken) {
      res.status(401).json({
        ok: false,
        error: 'غير مصرح بالوصول إلى مسارات الإدارة دون تسجيل الدخول بحساب الإدارة المعتمد.',
      });
      return;
    }

    const session = await verifyFirebaseStaffSession(bearerToken);
    if (!session) {
      res.status(403).json({
        ok: false,
        error: 'غير مصرح لهذا الحساب بالوصول إلى بيانات الإدارة.',
      });
      return;
    }

    if (permission) {
      const requiredList = Array.isArray(permission) ? permission : [permission];
      const hasAnyPermission = requiredList.some(
        (perm) => Boolean(SERVER_ROLE_PERMISSIONS[session.role]?.[perm])
      );
      if (!hasAnyPermission) {
        res.status(403).json({
          ok: false,
          error: 'ليس لديك صلاحية تنفيذ هذا الإجراء وفق دورك الوظيفي الحالي.',
        });
        return;
      }
    }

    (req as AdminRequest).adminSession = session;
    next();
  };
}

async function fetchStoredApplicationFromFirestore(
  applicationId: string,
  idToken: string
): Promise<StoredApplicationRecord | null> {
  if (!FIREBASE_PROJECT_ID || !idToken || !/^[a-zA-Z0-9_-]{8,128}$/.test(applicationId)) {
    return null;
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents/applications/${encodeURIComponent(
    applicationId
  )}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return null;

    const docBody = (await response.json()) as {
      fields?: {
        id?: { stringValue?: string };
        referenceId?: { stringValue?: string };
        customerId?: { stringValue?: string };
        fullName?: { stringValue?: string };
        phoneNumber?: { stringValue?: string };
        nationality?: { stringValue?: string };
        currentProfession?: { stringValue?: string };
        expectedTravelDate?: { stringValue?: string };
        applicantsCount?: { integerValue?: string };
        totalAmountEgp?: { integerValue?: string };
        bankStatementStatus?: { stringValue?: string };
        explanatoryNotes?: { stringValue?: string };
        status?: { stringValue?: string };
        createdAtIso?: { stringValue?: string };
        whatsappConfirmation?: {
          mapValue?: {
            fields?: {
              status?: { stringValue?: string };
              idempotencyKey?: { stringValue?: string };
              recipientPhone?: { stringValue?: string };
              attempts?: { integerValue?: string };
              lastAttemptAtIso?: { stringValue?: string };
              sentAtIso?: { stringValue?: string };
              failureReason?: { stringValue?: string };
              messagePreview?: { stringValue?: string };
              templateParameters?: {
                arrayValue?: { values?: Array<{ stringValue?: string }> };
              };
            };
          };
        };
        qualification?: {
          mapValue?: {
            fields?: {
              qualifiedAtIso?: { stringValue?: string };
              qualifiedByEmail?: { stringValue?: string };
              note?: { stringValue?: string };
              capiEventId?: { stringValue?: string };
              capiSent?: { booleanValue?: boolean };
              capiMode?: { stringValue?: string };
            };
          };
        };
        payment?: {
          mapValue?: {
            fields?: {
              status?: { stringValue?: string };
              paidAmountEgp?: { integerValue?: string };
              currency?: { stringValue?: string };
              paymentSource?: { stringValue?: string };
              paymentReference?: { stringValue?: string };
              confirmedAtIso?: { stringValue?: string };
              confirmedByEmail?: { stringValue?: string };
              capiEventId?: { stringValue?: string };
              capiSent?: { booleanValue?: boolean };
              capiMode?: { stringValue?: string };
            };
          };
        };
      };
    };

    const fields = docBody.fields;
    if (!fields?.referenceId?.stringValue || !fields?.fullName?.stringValue || !fields?.phoneNumber?.stringValue) {
      return null;
    }

    const applicantsCount = Math.max(
      1,
      Math.min(20, Number.parseInt(fields.applicantsCount?.integerValue || '1', 10) || 1)
    );
    const expectedTotal = applicantsCount * PRICE_PER_PERSON_EGP;
    const rawTotal = Number.parseInt(fields.totalAmountEgp?.integerValue || String(expectedTotal), 10);
    const totalAmountEgp = rawTotal === expectedTotal ? rawTotal : expectedTotal;

    const waFields = fields.whatsappConfirmation?.mapValue?.fields;
    let whatsappConfirmation: WhatsappConfirmationRecord | undefined;
    if (
      waFields?.status?.stringValue === 'sent' ||
      waFields?.status?.stringValue === 'failed'
    ) {
      const rawParams =
        waFields.templateParameters?.arrayValue?.values?.map((v) => String(v.stringValue || '')) || [];
      if (rawParams.length === 4) {
        whatsappConfirmation = {
          status: waFields.status.stringValue,
          idempotencyKey: String(waFields.idempotencyKey?.stringValue || `wa-confirm-${fields.referenceId.stringValue}`),
          recipientPhone: String(waFields.recipientPhone?.stringValue || ''),
          attempts: Math.max(1, Number.parseInt(waFields.attempts?.integerValue || '1', 10) || 1),
          lastAttemptAtIso: String(waFields.lastAttemptAtIso?.stringValue || new Date().toISOString()),
          ...(waFields.sentAtIso?.stringValue ? { sentAtIso: waFields.sentAtIso.stringValue } : {}),
          ...(waFields.failureReason?.stringValue ? { failureReason: waFields.failureReason.stringValue } : {}),
          templateParameters: [rawParams[0], rawParams[1], rawParams[2], rawParams[3]],
          messagePreview: String(waFields.messagePreview?.stringValue || ''),
        };
      }
    }

    const qualFields = fields.qualification?.mapValue?.fields;
    const qualification: StoredQualificationRecord | undefined =
      qualFields?.qualifiedAtIso?.stringValue && qualFields?.qualifiedByEmail?.stringValue
        ? {
            qualifiedAtIso: qualFields.qualifiedAtIso.stringValue,
            qualifiedByEmail: qualFields.qualifiedByEmail.stringValue,
            ...(qualFields.note?.stringValue ? { note: qualFields.note.stringValue } : {}),
            ...(qualFields.capiEventId?.stringValue
              ? { capiEventId: qualFields.capiEventId.stringValue }
              : {}),
            ...(typeof qualFields.capiSent?.booleanValue === 'boolean'
              ? { capiSent: qualFields.capiSent.booleanValue }
              : {}),
            ...(qualFields.capiMode?.stringValue ? { capiMode: qualFields.capiMode.stringValue } : {}),
          }
        : undefined;

    const payFields = fields.payment?.mapValue?.fields;
    const payment: StoredPaymentConfirmationRecord | undefined =
      payFields?.status?.stringValue === 'confirmed' &&
      payFields?.paymentReference?.stringValue &&
      payFields?.confirmedAtIso?.stringValue
        ? {
            status: 'confirmed',
            paidAmountEgp: Math.max(
              1,
              Number.parseInt(payFields.paidAmountEgp?.integerValue || String(totalAmountEgp), 10) ||
                totalAmountEgp
            ),
            currency: 'EGP',
            paymentSource: String(payFields.paymentSource?.stringValue || 'bank_transfer'),
            paymentReference: payFields.paymentReference.stringValue,
            confirmedAtIso: payFields.confirmedAtIso.stringValue,
            confirmedByEmail: String(payFields.confirmedByEmail?.stringValue || AUTHORIZED_SUPER_ADMIN_EMAIL),
            ...(payFields.capiEventId?.stringValue
              ? { capiEventId: payFields.capiEventId.stringValue }
              : {}),
            ...(typeof payFields.capiSent?.booleanValue === 'boolean'
              ? { capiSent: payFields.capiSent.booleanValue }
              : {}),
            ...(payFields.capiMode?.stringValue ? { capiMode: payFields.capiMode.stringValue } : {}),
          }
        : undefined;

    return {
      id: fields.id?.stringValue || applicationId,
      referenceId: fields.referenceId.stringValue,
      customerId: fields.customerId?.stringValue || `CUST-${fields.referenceId.stringValue}`,
      fullName: fields.fullName.stringValue,
      phoneNumber: fields.phoneNumber.stringValue,
      nationality: fields.nationality?.stringValue || '',
      currentProfession: fields.currentProfession?.stringValue || '',
      expectedTravelDate: fields.expectedTravelDate?.stringValue || '',
      applicantsCount,
      totalAmountEgp,
      bankStatementStatus: fields.bankStatementStatus?.stringValue || 'need_consultation',
      explanatoryNotes: fields.explanatoryNotes?.stringValue || '',
      status: fields.status?.stringValue || 'new_submission',
      documents: [],
      statusHistory: [],
      ...(whatsappConfirmation ? { whatsappConfirmation } : {}),
      ...(qualification ? { qualification } : {}),
      ...(payment ? { payment } : {}),
      createdAt: fields.createdAtIso?.stringValue || new Date().toISOString(),
      source: 'backend_persisted',
    };
  } catch {
    return null;
  }
}

function isSafeOriginHost(rawHost: string): boolean {
  const host = rawHost.trim();
  if (!host || host.length > 253) return false;
  if (/[\s\/\\@?#\r\n]/.test(host)) return false;
  return /^(?:\[[a-fA-F0-9:]+\]|[a-zA-Z0-9.-]+)(?::\d{1,5})?$/.test(host);
}

function resolvePublicOrigin(req: Request): string {
  const explicitSiteUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (explicitSiteUrl) {
    try {
      const parsed = new URL(explicitSiteUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed SITE_URL and fall back safely
    }
  }
  const fallbackAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (fallbackAppUrl) {
    try {
      const parsed = new URL(fallbackAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed APP_URL and fall back safely
    }
  }
  const host = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (isSafeOriginHost(host)) {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : req.protocol === 'https'
      ? 'https'
      : 'http';
    return `${proto}://${host}`;
  }
  return `http://localhost:${PORT}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}


// Nashka Operations V2: encrypted, append-only manual account journal.
type NvLine = {order:string; amount:number};
type NvEvent = {
  id:string; account:string; kind:string; name:string; phone:string; service:string;
  relation:string; amount:number; method:string; reference:string; lines:NvLine[];
  when:string; actor:string; note:string;
};
class NvInvalid extends Error {}
function nvCheck(ok: unknown, message:string): asserts ok {
  if (!ok) throw new NvInvalid(message);
}
function nvPhone(s:string) {
  const digits=s.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[^0-9]/g,'').replace(/^00/,'');
  return /^01\d{9}$/.test(digits)?'2'+digits:digits;
}
function nvEntry(history:NvEvent[], raw:Record<string,unknown>, actor:string):NvEvent {
  const txt=(key:string,n=100)=>typeof raw[key]==='string'?String(raw[key]).trim().replace(/\s+/g,' ').slice(0,n):'';
  const id=txt('id'),kind=txt('kind'), account=kind==='customer'?id:txt('account');
  nvCheck(/^[a-f0-9-]{36}$/.test(id)&&!history.some(e=>e.id===id),'رقم العملية مكرر أو غير صالح');
  const name=txt('name'), phone=nvPhone(txt('phone')), amount=Number(raw.amount||0);
  const event:NvEvent={id,kind,account,name:'',phone:'',amount:0,service:'',relation:'',method:'',reference:'',lines:[],when:new Date().toISOString(),actor,note:txt('note',240)};
  if(kind==='customer'){
    nvCheck(name.length>=3&&/^\d{8,15}$/.test(phone)&&/^[+٠-٩\d ()-]+$/.test(txt('phone')),'راجع الاسم والهاتف');
    nvCheck(!history.some(e=>e.kind==='customer'&&e.phone===phone),'الهاتف مسجّل بالفعل. ابحث عن العميل أولًا');
    return {...event,name,phone};
  }
  const own=history.filter(e=>e.account===account);
  nvCheck(own.some(e=>e.kind==='customer'),'حساب العميل غير موجود');
  if(kind==='status'){
    nvCheck(own.some(e=>e.kind==='order'&&e.id===txt('order'))&&["طلب جديد","استكمال ومراجعة المستندات","تجهيز الطلب والتأمين والحجوزات","حجز موعد البصمة","انتظار نتيجة التأشيرة","صدور التأشيرة","التسليم وإغلاق الطلب","مرفوض","ملغى","متوقف مؤقتًا"].includes(txt('status')),'بيانات الحالة غير صحيحة');
    return {...event,reference:txt('order'),name:txt('status')};
  }
  nvCheck(Number.isSafeInteger(amount)&&amount>0&&amount<=10000000000,'راجع المبلغ');
  if(kind==='order'){
    nvCheck(name.length>=3&&txt('service')&&txt('relation'),'أكمل بيانات المسافر والخدمة');
    return {...event,amount,name,service:txt('service'),relation:txt('relation')};
  }
  nvCheck(['payment','refund','discount','commission'].includes(kind),'نوع الحركة غير صالح');
  const method=txt('method'),reference=txt('reference',80).toUpperCase();
  nvCheck(reference.length>=4&&!history.some(e=>e.kind!=='status'&&e.reference===reference),'مرجع الحركة مكرر أو قصير');
  nvCheck(['نقدي','تحويل بنكي','محفظة','بطاقة','تسوية'].includes(method)&&(['commission','discount'].includes(kind)===(method==='تسوية')),'راجع طريقة السداد');
  if(kind!=='payment')nvCheck(event.note.length>=3,'أدخل سبب التسوية أو الاسترداد');
  nvCheck(Array.isArray(raw.lines)&&raw.lines.length>0&&raw.lines.length<=100,'اختر الطلبات');
  const lines:NvLine[]=[];
  for(const line of raw.lines){
    nvCheck(line&&typeof line==='object'&&Number.isSafeInteger(line.amount)&&line.amount>0&&!lines.some(x=>x.order===line.order),'توزيع غير صالح');
    const order=own.find(e=>e.kind==='order'&&e.id===line.order);
    nvCheck(order,'الطلب غير مرتبط بالعميل');
    let paid=0,due=order.amount,commission=0;
    for(const e of own){
      const v=e.lines.find(x=>x.order===order.id)?.amount||0;
      if(e.kind==='discount')due-=v;
      if(e.kind==='payment')paid+=v;
      if(e.kind==='refund')paid-=v;
      if(e.kind==='commission')commission+=v;
    }
    const max=kind==='refund'?paid:kind==='commission'?due-commission:kind==='discount'?due-Math.max(paid,commission):due-paid;
    nvCheck(line.amount<=max,'الحركة تتجاوز الرصيد المتاح للطلب');
    lines.push({order:order.id,amount:line.amount});
  }
  nvCheck(lines.reduce((s,l)=>s+l.amount,0)===amount,'مجموع التوزيع لا يطابق مبلغ الحركة');
  return {...event,amount,reference,method,lines};
}
function nvBatch(history:NvEvent[],body:Record<string,unknown>,actor:string):NvEvent[]{
  if(body.kind!=='convert'&&body.kind!=='inbox')return [nvEntry(history,body,actor)];
  const lead=readProgressiveLeads().find(l=>l.id===body.lead&&!l.softDelete&&l.status==='preliminary_lead');
  nvCheck(lead,'الطلب الوارد غير متاح');
  nvCheck(!history.some(e=>e.kind==='order'&&e.reference===lead.id),'تم تحويل هذا الطلب بالفعل');
  const now=new Date().toISOString();
  if(body.kind==='inbox'){
    const state=String(body.state);
    nvCheck(['جديد','تم التواصل','مغلق'].includes(state),'حالة غير صالحة');
    return [{id:crypto.randomUUID(),account:lead.id,kind:'inbox',name:state,phone:'',amount:0,service:'',relation:'',method:'',reference:lead.id,lines:[],when:now,actor,note:''}];
  }
  const rows:NvEvent[]=[];
  const push=(v:Record<string,unknown>)=>{
    const e=nvEntry([...history,...rows],{...v,id:crypto.randomUUID()},actor);
    rows.push(e);return e;
  };
  const owner=history.find(e=>e.kind==='customer'&&nvPhone(e.phone)===nvPhone(lead.phoneNumber));
  nvCheck(!owner||owner.name.trim().toLowerCase()===lead.fullName.trim().toLowerCase(),'الهاتف مرتبط باسم مختلف. راجع هوية العميل قبل الدمج');
  const account=owner?.id||push({kind:'customer',name:lead.fullName,phone:lead.phoneNumber}).id;
  const order=push({kind:'order',account,name:body.name,relation:body.relation,service:body.service,amount:body.amount,note:body.note});
  order.reference=lead.id;
  const amount=Number(body.paid||0);
  nvCheck(Number.isSafeInteger(amount)&&amount>=0,'راجع المدفوع');
  if(amount)push({kind:'payment',account,amount,reference:body.reference,method:body.method,lines:[{order:order.id,amount}],note:'دفعة عند التحويل'});
  return rows;
}
async function nvJournal(req:Request,res:Response){
  res.setHeader('Cache-Control','no-store');
  const session=(req as AdminRequest).adminSession!;
  const perms=SERVER_ROLE_PERMISSIONS[session.role];
  if(!perms.manageCustomers||!perms.managePayments||session.uid==='static_admin'){
    res.status(403).json({error:'يلزم حساب موظف بصلاحيتي العملاء والمدفوعات'});return;
  }
  let folder=process.env.NASHKA_LEDGER_DIR||'';
  let key:Buffer=Buffer.from(process.env.NASHKA_LEDGER_KEY||'','base64');
  if(!folder&&!key.length&&process.env.NODE_ENV!=='production'){
    try{
      folder=path.join(os.homedir(),'.nashka-private','preview-ledger');
      fs.mkdirSync(folder,{recursive:true,mode:0o700});
      const keyPath=path.join(folder,'preview.key');
      if(!fs.existsSync(keyPath)&&!fs.existsSync(path.join(folder,'nashka-v2.sqlite')))fs.writeFileSync(keyPath,crypto.randomBytes(32),{flag:'wx',mode:0o600});
      key=fs.readFileSync(keyPath);
    }catch{res.status(503).json({error:'تعذر تجهيز دفتر المعاينة'});return}
  }
  if(key.length!==32||!path.isAbsolute(folder)||!fs.existsSync(folder)||!path.relative(process.cwd(),fs.realpathSync(folder)).startsWith('..'+path.sep)){
    res.status(503).json({error:'الدفتر اليدوي غير مفعّل. يلزم مجلد دائم خاص خارج المشروع ومفتاح تشفير على الخادم.'});return;
  }
  try{
    const {DatabaseSync}=await import('node:sqlite');
    const db=new DatabaseSync(path.join(folder,'nashka-v2.sqlite'));
    try{
      db.exec('PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS journal (seq INTEGER PRIMARY KEY, payload TEXT NOT NULL); BEGIN IMMEDIATE;');
      const history=db.prepare('SELECT seq,payload FROM journal ORDER BY seq').all().map(row=>{
        const bytes=Buffer.from(String(row.payload),'base64');
        const dec=crypto.createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));
        dec.setAAD(Buffer.from(String(row.seq)));
        dec.setAuthTag(bytes.subarray(12,28));
        return JSON.parse(Buffer.concat([dec.update(bytes.subarray(28)),dec.final()]).toString()) as NvEvent;
      });
      if(req.method==='POST'){
        if(!perms.updateApplicationStatus&&['status','inbox','convert'].includes(req.body?.kind)){res.sendStatus(403);return}
        for(const event of nvBatch(history,req.body||{},session.email)){
        const iv=crypto.randomBytes(12),enc=crypto.createCipheriv('aes-256-gcm',key,iv);
        enc.setAAD(Buffer.from(String(history.length+1)));
        const data=Buffer.concat([enc.update(JSON.stringify(event),'utf8'),enc.final()]);
        db.prepare('INSERT INTO journal(seq,payload) VALUES(?,?)').run(history.length+1,Buffer.concat([iv,enc.getAuthTag(),data]).toString('base64'));
        history.push(event);
        }
      }
      db.exec('COMMIT');
      res.json({events:history});
    }finally{db.close()}
  }catch(err){
    if(err instanceof NvInvalid){res.status(400).json({error:err.message});return}
    res.status(503).json({error:'تعذر فتح الدفتر. تحقق من التخزين والتشفير وإصدار Node.js.'});
  }
}


// Disabled unless the operator has provisioned private, local OCR binaries.
let nvReading=false;
async function nvReadPassport(req:Request,res:Response){
 res.setHeader('Cache-Control','no-store');
 const session=(req as AdminRequest).adminSession!;
 if(session.uid==='static_admin'||!SERVER_ROLE_PERMISSIONS[session.role].reviewDocuments){res.sendStatus(403);return}
 if(process.env.NASHKA_LOCAL_OCR!=='1'){res.status(503).json({error:'القراءة الآلية غير مفعّلة على الخادم. يمكنك لصق سطرَي MRZ للمراجعة محليًا.'});return}
 if(nvReading){res.status(429).json({error:'تجري قراءة مستند آخر. حاول مجددًا بعد قليل.'});return}
 nvReading=true;
 try{
  const receive=multer({storage:multer.memoryStorage(),limits:{files:1,fileSize:6*1024*1024,fields:0,parts:2}}).single('passport');
  await new Promise<void>((ok,fail)=>receive(req,res,err=>err?fail(err):ok()));
  const file=req.file?.buffer;
  if(!file||file.length<16){res.status(400).json({error:'اختر صورة أو ملف PDF صالحًا'});return}
  const {spawn}=await import('node:child_process');
  const execLocal=(program:string,args:string[],input:Buffer,limit:number)=>new Promise<Buffer>((ok,fail)=>{
    const proc=spawn(program,args,{shell:false,env:{PATH:'/usr/bin:/usr/local/bin:/bin',OMP_THREAD_LIMIT:'1'},timeout:18000,killSignal:'SIGKILL',stdio:['pipe','pipe','ignore']});
    const chunks:Buffer[]=[];let count=0;
    proc.stdout.on('data',(b:Buffer)=>{count+=b.length;if(count>limit)proc.kill('SIGKILL');else chunks.push(b)});
    proc.on('error',fail);proc.stdin.on('error',()=>{});proc.stdin.end(input);
    proc.on('close',code=>code===0&&count<=limit?ok(Buffer.concat(chunks)):fail(Error('OCR')));
  });
  const signature=file.subarray(0,12).toString('hex');
  const pdf=signature.startsWith('255044462d');
  if(!pdf&&!/^(ffd8ff|89504e470d0a1a0a|49492a00|4d4d002a|52494646.{8}57454250)/.test(signature)){
    res.status(415).json({error:'الصيغ المتاحة JPG وPNG وWEBP وTIFF وPDF'});return
  }
  const image=pdf?await execLocal('pdftoppm',['-f','1','-l','1','-singlefile','-scale-to','2200','-png','-'],file,18000000):file;
  const result=await execLocal('tesseract',['stdin','stdout','-l','eng','--psm','6','-c','tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'],image,65536);
  const mrz=result.toString('utf8').split(/\r?\n/).filter(l=>l.includes('<')||/^[A-Z0-9]{44}$/.test(l)).slice(-2).join('\n');
  res.json({mrz});
 }catch{res.status(422).json({error:'تعذرت القراءة. تحقق من وضوح الصورة والحجم حتى 6 ميجابايت وتوفر أدوات القراءة على الخادم.'})}
 finally{nvReading=false;req.file?.buffer.fill(0)}
}

async function startServer(): Promise<void> {
  ensureStorageReady();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (
      req.path === '/admin' ||
      req.path.startsWith('/admin/') ||
      req.path === '/crm' ||
      req.path.startsWith('/crm/') ||
      req.path === '/ops' ||
      req.path.startsWith('/ops/') ||
      req.path === '/track' ||
      req.path.startsWith('/api/admin')
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.type('text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /apply',
        'Allow: /faq',
        'Allow: /contact',
        'Allow: /saudi-electronic-tourist-visa',
        'Allow: /umrah-visa',
        'Disallow: /admin',
        'Disallow: /track',
        'Disallow: /api/',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const publicRoutes = [
      { path: '/', changefreq: 'weekly', priority: '1.0' },
      { path: '/apply', changefreq: 'weekly', priority: '0.9' },
      { path: '/saudi-electronic-tourist-visa', changefreq: 'weekly', priority: '0.85' },
      { path: '/umrah-visa', changefreq: 'weekly', priority: '0.85' },
      { path: '/faq', changefreq: 'weekly', priority: '0.8' },
      { path: '/contact', changefreq: 'monthly', priority: '0.7' },
    ];
    const urlEntries = publicRoutes
      .map(
        (route) => `  <url>
    <loc>${escapeXml(`${origin}${route.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
      )
      .join('\n');

    res.type('application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`
    );
  });

  const submitRateLimit = createRateLimiter(20, 15 * 60 * 1000);
  const leadsRateLimit = createRateLimiter(30, 15 * 60 * 1000);
  const inquiriesRateLimit = createRateLimiter(15, 15 * 60 * 1000);
  const trackRateLimit = createRateLimiter(25, 15 * 60 * 1000);
  const eventsRateLimit = createRateLimiter(120, 15 * 60 * 1000);
  const adminRateLimit = createRateLimiter(120, 15 * 60 * 1000);

  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/admin', adminRateLimit);
  app.use('/api/admin/resool', createResoolAdminRouter({ requireAdminPermission }));

  const healthRateLimit = createRateLimiter(30, 15 * 60 * 1000);

  app.get('/api/health', healthRateLimit, async (req, res) => {
    const deepCheck = req.query.deep === '1';
    const checkedAtIso = new Date().toISOString();
    res.setHeader('Cache-Control', 'no-store');

    const authHeader = String(req.headers.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const configuredStaticToken = (process.env.ADMIN_ACCESS_TOKEN || '').trim();
    const headerToken = String(req.headers['x-admin-token'] || '').trim();

    let isAuthenticatedAdmin = false;
    if (
      configuredStaticToken &&
      (timingSafeEqualStrings(bearerToken, configuredStaticToken) ||
        timingSafeEqualStrings(headerToken, configuredStaticToken))
    ) {
      isAuthenticatedAdmin = true;
    } else if (bearerToken) {
      const staffSession = await verifyFirebaseStaffSession(bearerToken);
      isAuthenticatedAdmin = Boolean(staffSession);
    }

    if (!isAuthenticatedAdmin) {
      res.json({
        ok: true,
        checkedAtIso,
      });
      return;
    }

    let uploadsStatus: 'active' | 'attention_needed' = 'active';
    let uploadsDetail = 'التخزين المحلي وفحص الملفات يعملان بشكل سليم.';
    try {
      ensureStorageReady();
      fs.accessSync(UPLOADS_DIR, fs.constants.R_OK | fs.constants.W_OK);
    } catch {
      uploadsStatus = 'attention_needed';
      uploadsDetail = 'تعذر الوصول إلى مجلد حفظ المستندات على الخادم.';
    }

    let databaseStatus: 'active' | 'unverified' | 'attention_needed' = FIREBASE_PROJECT_ID
      ? 'unverified'
      : 'attention_needed';
    let databaseDetail = FIREBASE_PROJECT_ID
      ? 'تمت تهيئة إعدادات المشروع؛ بانتظار الفحص المباشر.'
      : 'إعدادات مشروع Cloud Firestore غير مكتملة.';

    let authStatus: 'active' | 'unverified' | 'attention_needed' = FIREBASE_PROJECT_ID
      ? 'unverified'
      : 'attention_needed';
    let authDetail = FIREBASE_PROJECT_ID
      ? 'بانتظار التحقق من مفاتيح مصادقة Google.'
      : 'معرّف المشروع غير مضبوط للتحقق من الجلسات.';

    if (deepCheck && FIREBASE_PROJECT_ID) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const pingKey = `trk_${'0'.repeat(64)}`;
        const dbUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          FIREBASE_PROJECT_ID
        )}/databases/${encodeURIComponent(FIREBASE_DATABASE_ID)}/documents/applicationTracking/${pingKey}${
          FIREBASE_API_KEY ? `?key=${encodeURIComponent(FIREBASE_API_KEY)}` : ''
        }`;
        const dbRes = await fetch(dbUrl, { signal: controller.signal });
        clearTimeout(timer);
        if (dbRes.ok || dbRes.status === 404) {
          databaseStatus = 'active';
          databaseDetail = 'تم التحقق من استجابة قاعدة البيانات السحابية بنجاح.';
        } else {
          databaseStatus = 'attention_needed';
          databaseDetail = `استجابة غير متوقعة من خدمة قاعدة البيانات (${dbRes.status}).`;
        }
      } catch {
        databaseStatus = 'attention_needed';
        databaseDetail = 'تعذر الوصول إلى خدمة Cloud Firestore أثناء الفحص المباشر.';
      }

      try {
        const keys = await getGoogleSecureTokenJwks(false);
        if (keys.length > 0) {
          authStatus = 'active';
          authDetail = 'مفاتيح التحقق من جلسات الموظفين محمّلة وتعمل بشكل سليم.';
        } else {
          authStatus = 'attention_needed';
          authDetail = 'تعذر العثور على مفاتيح التحقق العامة من Google.';
        }
      } catch {
        authStatus = 'attention_needed';
        authDetail = 'فشل جلب مفاتيح مصادقة الموظفين من الخادم.';
      }
    }

    let metaTokenHealth:
      | {
          pixelVerified: boolean;
          tokenValid?: boolean;
          errorHttpStatus?: number;
          errorCode?: number;
          errorSubcode?: number;
          errorType?: string;
          fbtraceId?: string;
          permissionsCount?: number;
        }
      | undefined;

    if (deepCheck) {
      try {
        const diag = await inspectMetaCapiHealth();
        metaTokenHealth = {
          pixelVerified: diag.pixelVerified,
          ...(typeof diag.tokenValid === 'boolean' ? { tokenValid: diag.tokenValid } : {}),
          ...(diag.errorHttpStatus !== undefined ? { errorHttpStatus: diag.errorHttpStatus } : {}),
          ...(diag.errorCode !== undefined ? { errorCode: diag.errorCode } : {}),
          ...(diag.errorSubcode !== undefined ? { errorSubcode: diag.errorSubcode } : {}),
          ...(diag.errorType ? { errorType: diag.errorType } : {}),
          ...(diag.fbtraceId ? { fbtraceId: diag.fbtraceId } : {}),
          ...(diag.permissions ? { permissionsCount: diag.permissions.length } : {}),
        };
      } catch {
        metaTokenHealth = { pixelVerified: false, tokenValid: false };
      }
    }

    res.json({
      ok: true,
      checkedAtIso,
      persistence: 'cloud_firestore_and_local_uploads',
      firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
      adminAuthEnforced: true,
      services: {
        database: { status: databaseStatus, detail: databaseDetail },
        auth: { status: authStatus, detail: authDetail },
        uploads: { status: uploadsStatus, detail: uploadsDetail },
        notifications: {
          email: 'disabled' as const,
          whatsapp: isMakeWhatsappConfigured() ? ('active' as const) : ('disabled' as const),
        },
      },
      tracking: {
        ...getServerTrackingHealth(
          String(req.get('x-forwarded-host') || req.get('host') || '')
        ),
        ...(metaTokenHealth ? { metaTokenHealth } : {}),
      },
    });
  });

  app.post('/api/events/dispatch', eventsRateLimit, async (req, res) => {
    const body = (req.body || {}) as {
      eventName?: unknown;
      eventId?: unknown;
      eventSourceUrl?: unknown;
      customData?: unknown;
      fbp?: unknown;
      fbc?: unknown;
      referenceId?: unknown;
      testEventCode?: unknown;
      marketingConsent?: unknown;
    };

    if (body.marketingConsent !== true) {
      res.status(200).json({ ok: true, sent: false, skippedReason: 'consent_not_granted' });
      return;
    }

    const eventName = String(body.eventName || '').trim();
    const eventId = String(body.eventId || '').trim();
    const eventSourceUrl = String(body.eventSourceUrl || '').trim();

    if (
      !isSupportedCapiEvent(eventName) ||
      !/^[a-zA-Z0-9_-]{8,80}$/.test(eventId) ||
      !/^https?:\/\/[^\s]{4,300}$/i.test(eventSourceUrl)
    ) {
      res.status(400).json({ ok: false, error: 'Invalid conversion event payload.' });
      return;
    }

    // Reject browser-originated sales qualification or purchase events:
    // QualifiedLead & Purchase are strictly server-verified CRM/payment actions.
    if (eventName === 'Purchase' || eventName === 'QualifiedLead') {
      res.status(403).json({
        ok: false,
        error: 'Server-verified sales and payment events cannot be dispatched from client requests.',
      });
      return;
    }

    const sanitizedCustomData = sanitizeServerCustomData(
      body.customData && typeof body.customData === 'object'
        ? (body.customData as Record<string, unknown>)
        : undefined
    );

    let verifiedUserMatch:
      | { phone?: string; firstName?: string; externalId?: string }
      | undefined;
    let fallbackFbp: string | undefined;
    let fallbackFbc: string | undefined;

    // Server-side verification: Lead & SubmitApplication require a real persisted referenceId
    if (eventName === 'Lead' || eventName === 'SubmitApplication') {
      const refId = String(body.referenceId || '').trim().toUpperCase();
      if (!/^NSK-\d{4}-\d{6}$/.test(refId)) {
        res.status(400).json({
          ok: false,
          error: 'Missing or invalid referenceId for conversion verification.',
        });
        return;
      }

      const records = readApplications();
      const verifiedRecord = records.find(
        (item) => !item.softDelete && item.referenceId.toUpperCase() === refId
      );
      if (!verifiedRecord) {
        res.status(404).json({
          ok: false,
          error: 'Conversion referenceId is not verified on server.',
        });
        return;
      }

      // Enforce authoritative server-side conversion monetary amount, currency & order linkage
      sanitizedCustomData.value = verifiedRecord.totalAmountEgp;
      sanitizedCustomData.currency = 'EGP';
      sanitizedCustomData.num_items = verifiedRecord.applicantsCount;
      sanitizedCustomData.order_id = verifiedRecord.referenceId;

      const attrParams = extractAttributionCustomParams(verifiedRecord.attribution);
      Object.assign(sanitizedCustomData, attrParams, { ...sanitizedCustomData });

      verifiedUserMatch = {
        phone: verifiedRecord.phoneNumber,
        firstName: verifiedRecord.fullName,
        externalId: verifiedRecord.customerId || verifiedRecord.referenceId,
      };
      fallbackFbp = verifiedRecord.trackingContext?.fbp;
      fallbackFbc =
        verifiedRecord.trackingContext?.fbc ||
        verifiedRecord.attribution?.lastTouch?.fbc ||
        verifiedRecord.attribution?.firstTouch?.fbc;
    }

    const requestHost = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
    const clientIp = extractRequestClientIp(req);
    const clientUserAgent = String(req.headers['user-agent'] || '').trim() || undefined;

    const result = await dispatchMetaCapiEvent({
      eventName,
      eventId,
      eventSourceUrl,
      actionSource: 'website',
      requestHost,
      clientIpAddress: clientIp,
      clientUserAgent,
      fbp: typeof body.fbp === 'string' && body.fbp ? body.fbp : fallbackFbp,
      fbc: typeof body.fbc === 'string' && body.fbc ? body.fbc : fallbackFbc,
      userData: verifiedUserMatch,
      customData: sanitizedCustomData,
      testEventCode: typeof body.testEventCode === 'string' ? body.testEventCode : undefined,
    });

    res.status(200).json({
      ok: true,
      eventName,
      eventId,
      sent: result.sent,
      ...(result.deduplicated ? { deduplicated: result.deduplicated } : {}),
      ...(result.skippedReason ? { skippedReason: result.skippedReason } : {}),
      ...(result.eventsReceived !== undefined ? { eventsReceived: result.eventsReceived } : {}),
      ...(result.attempts !== undefined ? { attempts: result.attempts } : {}),
      ...(result.mode ? { mode: result.mode } : {}),
      ...(result.httpStatus !== undefined ? { httpStatus: result.httpStatus } : {}),
      ...(result.metaErrorCode !== undefined ? { metaErrorCode: result.metaErrorCode } : {}),
      ...(result.metaErrorSubcode !== undefined
        ? { metaErrorSubcode: result.metaErrorSubcode }
        : {}),
      ...(result.metaErrorType ? { metaErrorType: result.metaErrorType } : {}),
      ...(result.fbtraceId ? { fbtraceId: result.fbtraceId } : {}),
    });
  });

  app.post('/api/leads/progressive', leadsRateLimit, async (req, res) => {
    const body = (req.body || {}) as {
      leadSessionId?: unknown;
      fullName?: unknown;
      phoneNumber?: unknown;
      nationality?: unknown;
      currentProfession?: unknown;
      attribution?: unknown;
      website?: unknown;
      companyUrl?: unknown;
    };

    if (
      String(body.website || '').trim().length > 0 ||
      String(body.companyUrl || '').trim().length > 0
    ) {
      res.status(400).json({
        ok: false,
        error: 'تعذر معالجة الطلب، يرجى المحاولة بشكل صحيح.',
      });
      return;
    }

    const leadSessionId = sanitizePlainText(body.leadSessionId, 80);
    const fullName = sanitizePlainText(body.fullName, 150);
    const phoneNumber = sanitizePlainText(body.phoneNumber, 20);
    const nationality = sanitizePlainText(body.nationality, 80);
    const currentProfession = sanitizePlainText(body.currentProfession, 120);

    if (
      !/^[a-zA-Z0-9_-]{8,80}$/.test(leadSessionId) ||
      fullName.length < 5 ||
      fullName.length > 150 ||
      fullName.split(/\s+/).length < 2 ||
      !/^\+?\d{9,15}$/.test(phoneNumber.replace(/[\s\-()]/g, '')) ||
      phoneNumber.length > 20 ||
      nationality.length < 2 ||
      nationality.length > 80 ||
      currentProfession.length < 2 ||
      currentProfession.length > 120
    ) {
      res.status(400).json({
        ok: false,
        error: 'بيانات العميل المحتمل غير مكتملة أو غير صالحة.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const optionalAttribution = parseOptionalAttribution(body.attribution);

    const outcome = await runSerialized('leads', () => {
      const existingLeads = readProgressiveLeads();
      const existingIdx = existingLeads.findIndex((item) => item.leadSessionId === leadSessionId);

      if (existingIdx !== -1) {
        const current = existingLeads[existingIdx];
        const updatedLead: StoredProgressiveLeadRecord = {
          ...current,
          fullName,
          phoneNumber,
          nationality,
          currentProfession,
          updatedAt: nowIso,
          ...(optionalAttribution ? { attribution: optionalAttribution } : {}),
        };
        existingLeads[existingIdx] = updatedLead;
        writeProgressiveLeads(existingLeads);
        return { statusCode: 200 as const, lead: updatedLead };
      }

      const newLead: StoredProgressiveLeadRecord = {
        id: `LEAD-${crypto.randomUUID()}`,
        leadSessionId,
        fullName,
        phoneNumber,
        nationality,
        currentProfession,
        status: 'preliminary_lead',
        sourceStep: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
        ...(optionalAttribution ? { attribution: optionalAttribution } : {}),
      };

      writeProgressiveLeads([newLead, ...existingLeads]);
      return { statusCode: 201 as const, lead: newLead };
    });

    res.status(outcome.statusCode).json({
      ok: true,
      leadId: outcome.lead.id,
      status: outcome.lead.status,
    });
  });

  app.post('/api/inquiries', inquiriesRateLimit, async (req, res) => {
    const body = (req.body || {}) as {
      fullName?: unknown;
      phone?: unknown;
      email?: unknown;
      service?: unknown;
      message?: unknown;
      website?: unknown;
      companyUrl?: unknown;
    };

    if (
      String(body.website || '').trim().length > 0 ||
      String(body.companyUrl || '').trim().length > 0
    ) {
      res.status(400).json({
        ok: false,
        error: 'تعذر معالجة الرسالة، يرجى المحاولة بشكل صحيح.',
      });
      return;
    }

    const fullName = sanitizePlainText(body.fullName, 120);
    const rawPhone = sanitizePlainText(body.phone, 24).replace(/[٠-٩]/g, (d) =>
      String(d.charCodeAt(0) - 0x0660)
    ).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
    const compactPhone = rawPhone.replace(/[\s\-()]/g, '');
    const email = sanitizePlainText(body.email, 160);
    const serviceKey = sanitizePlainText(body.service, 40) as StoredContactInquiryRecord['service'];
    const message = sanitizePlainText(body.message, 2000);

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 3 || fullName.length > 120) {
      fieldErrors.fullName = 'يرجى إدخال الاسم بالكامل (3 أحرف على الأقل)';
    }
    if (!/^\+?\d{8,15}$/.test(compactPhone)) {
      fieldErrors.phone = 'يرجى إدخال رقم هاتف صحيح';
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      fieldErrors.email = 'يرجى إدخال بريد إلكتروني صحيح';
    }
    if (!(serviceKey in CONTACT_INQUIRY_SERVICES)) {
      fieldErrors.service = 'يرجى اختيار الخدمة المطلوبة';
    }
    if (message.length < 10 || message.length > 2000) {
      fieldErrors.message = 'يرجى كتابة تفاصيل استفسارك (10 أحرف على الأقل)';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({
        ok: false,
        error: 'يرجى مراجعة الحقول المطلوبة وإعادة المحاولة.',
        fieldErrors,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const inquiryId = `INQ-${crypto.randomUUID()}`;
    const record: StoredContactInquiryRecord = {
      id: inquiryId,
      fullName,
      phone: compactPhone,
      ...(email ? { email } : {}),
      service: serviceKey,
      serviceLabelAr: CONTACT_INQUIRY_SERVICES[serviceKey],
      message,
      status: 'new',
      createdAt: nowIso,
    };

    try {
      await runSerialized('inquiries', () => {
        const existing = readContactInquiries();
        writeContactInquiries([record, ...existing]);
      });

      res.status(201).json({
        ok: true,
        inquiryId,
        receivedAtIso: nowIso,
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'حدث خطأ مؤقت أثناء حفظ رسالتك، يرجى المحاولة مرة أخرى.',
      });
    }
  });

  app.post(
    '/api/applications',
    submitRateLimit,
    (req, res, next) => {
      const uploader = upload.fields([
        { name: 'passportDocument', maxCount: 1 },
        { name: 'personalPhoto', maxCount: 1 },
      ]);
      uploader(req, res, (err) => {
        if (err) {
          res.status(400).json({
            ok: false,
            error: 'تعذر رفع الملفات. تأكد من أن حجم كل ملف لا يتجاوز 10 ميجابايت.',
          });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      const filesDict = req.files as Record<string, Express.Multer.File[]> | undefined;
      const passportFile = filesDict?.passportDocument?.[0];
      const photoFile = filesDict?.personalPhoto?.[0];

      // Spam / automated bot honeypot check
      if (
        String(req.body.website || '').trim().length > 0 ||
        String(req.body.companyUrl || '').trim().length > 0
      ) {
        cleanupUploadedFiles(filesDict);
        res.status(400).json({
          ok: false,
          error: 'تعذر التحقق من الطلب المرسل، يرجى إعادة المحاولة من المتصفح.',
        });
        return;
      }

      const fullName = sanitizePlainText(req.body.fullName, 150);
      const phoneNumber = sanitizePlainText(req.body.phoneNumber, 20);
      const nationality = sanitizePlainText(req.body.nationality, 80);
      const currentProfession = sanitizePlainText(req.body.currentProfession, 120);
      const expectedTravelDate = sanitizePlainText(req.body.expectedTravelDate, 10);
      const applicantsCount = Number.parseInt(String(req.body.applicantsCount || '1'), 10);
      const bankStatementStatus = sanitizePlainText(req.body.bankStatementStatus, 30);
      const explanatoryNotes = sanitizePlainText(req.body.explanatoryNotes, 2000);
      const dataUsageConsent = String(req.body.dataUsageConsent || '') === 'true';

      if (
        fullName.length < 5 ||
        fullName.length > 150 ||
        fullName.split(/\s+/).length < 2 ||
        !/^\+?\d{9,15}$/.test(phoneNumber.replace(/[\s\-()]/g, '')) ||
        phoneNumber.length > 20 ||
        !nationality ||
        nationality.length > 80 ||
        currentProfession.length < 2 ||
        currentProfession.length > 120 ||
        explanatoryNotes.length > 2000 ||
        !isValidFutureOrTodayIsoDate(expectedTravelDate) ||
        !Number.isInteger(applicantsCount) ||
        applicantsCount < 1 ||
        applicantsCount > 20 ||
        !VALID_BANK_STATUSES.has(bankStatementStatus) ||
        !dataUsageConsent ||
        !passportFile ||
        !photoFile
      ) {
        cleanupUploadedFiles(filesDict);
        res.status(400).json({
          ok: false,
          error: 'يرجى استكمال كافة البيانات والمستندات المطلوبة بشكل صحيح قبل الإرسال.',
        });
        return;
      }

      if (
        !ALLOWED_PASSPORT_TYPES.has(passportFile.mimetype) ||
        !ALLOWED_PHOTO_TYPES.has(photoFile.mimetype) ||
        !verifyFileMagicBytes(passportFile.path, passportFile.mimetype) ||
        !verifyFileMagicBytes(photoFile.path, photoFile.mimetype)
      ) {
        cleanupUploadedFiles(filesDict);
        res.status(400).json({
          ok: false,
          error: 'صيغة أحد الملفات المرفوعة غير مدعومة أو الملف تالف، يرجى رفع صورة أو ملف PDF صالح.',
        });
        return;
      }

      const clientSubmissionIdRaw = String(req.body.clientSubmissionId || '').trim();
      const clientSubmissionId = /^[a-zA-Z0-9_-]{8,80}$/.test(clientSubmissionIdRaw)
        ? clientSubmissionIdRaw
        : '';

      const optionalAttribution = parseOptionalAttribution(req.body.attribution);
      const trackingContext = parseOptionalTrackingContext(
        req.body.trackingContext,
        req,
        optionalAttribution
      );
      const nowIso = new Date().toISOString();

      const reservationOutcome = await runSerialized('applications', () => {
        const existingRecords = readApplications();

        // 1. Idempotent replay protection by clientSubmissionId
        if (clientSubmissionId) {
          const duplicateIdx = existingRecords.findIndex(
            (item) => item.clientSubmissionId && item.clientSubmissionId === clientSubmissionId
          );
          if (duplicateIdx !== -1) {
            const existingMatch = existingRecords[duplicateIdx];
            const refreshedReceiptToken = crypto.randomBytes(24).toString('base64url');
            existingRecords[duplicateIdx] = {
              ...existingMatch,
              receiptTokenHash: hashReceiptToken(refreshedReceiptToken),
            };
            writeApplications(existingRecords);
            return {
              kind: 'replay' as const,
              record: existingRecords[duplicateIdx],
              receiptToken: refreshedReceiptToken,
            };
          }
        } else {
          // 2. Short-window near-duplicate submission protection when no clientSubmissionId was sent.
          // Never rotate receiptTokenHash or disclose the existing application record without possession proof.
          const nearMatch = findRecentNearDuplicate(existingRecords, {
            fullName,
            phoneNumber,
            expectedTravelDate,
            applicantsCount,
          });
          if (nearMatch) {
            return {
              kind: 'duplicate_conflict' as const,
            };
          }
        }

        // 3. Atomic Reference ID reservation & immediate persistence inside mutex
        const referenceId = allocateReferenceIdAtomically(existingRecords);
        const totalAmountEgp = applicantsCount * PRICE_PER_PERSON_EGP;
        const recordUuid = crypto.randomUUID();
        const receiptToken = crypto.randomBytes(24).toString('base64url');

        const newRecord: StoredApplicationRecord = {
          id: recordUuid,
          referenceId,
          customerId: `CUST-${referenceId}`,
          fullName,
          phoneNumber,
          nationality,
          currentProfession,
          expectedTravelDate,
          applicantsCount,
          totalAmountEgp,
          bankStatementStatus,
          explanatoryNotes,
          status: 'new_submission',
          createdAt: nowIso,
          source: 'backend_persisted',
          ...(clientSubmissionId ? { clientSubmissionId } : {}),
          receiptTokenHash: hashReceiptToken(receiptToken),
          ...(optionalAttribution ? { attribution: optionalAttribution } : {}),
          trackingContext,
          documents: [
            {
              id: `DOC-PASS-${recordUuid.slice(0, 8)}`,
              type: 'passport',
              labelAr: 'صورة جواز السفر',
              fileName: path.basename(passportFile.originalname).slice(0, 140),
              storedFileName: passportFile.filename,
              fileSizeBytes: passportFile.size,
              mimeType: passportFile.mimetype,
              verificationStatus: 'pending',
            },
            {
              id: `DOC-PHOTO-${recordUuid.slice(0, 8)}`,
              type: 'personal_photo',
              labelAr: 'صورة شخصية',
              fileName: path.basename(photoFile.originalname).slice(0, 140),
              storedFileName: photoFile.filename,
              fileSizeBytes: photoFile.size,
              mimeType: photoFile.mimetype,
              verificationStatus: 'pending',
            },
          ],
        };

        writeApplications([newRecord, ...existingRecords]);
        return {
          kind: 'created' as const,
          record: newRecord,
          receiptToken,
        };
      });

      if (reservationOutcome.kind === 'duplicate_conflict') {
        cleanupUploadedFiles(filesDict);
        res.status(409).json({
          ok: false,
          error: 'تم استلام طلب مطابق قبل لحظات. يرجى التحقق من حالة طلبك عبر صفحة تتبع الطلبات.',
        });
        return;
      }

      if (reservationOutcome.kind === 'replay') {
        cleanupUploadedFiles(filesDict);
        res.status(200).json({
          ok: true,
          idempotentReplay: true,
          referenceId: reservationOutcome.record.referenceId,
          status: reservationOutcome.record.status,
          applicantsCount: reservationOutcome.record.applicantsCount,
          createdAt: reservationOutcome.record.createdAt,
          totalAmountEgp: reservationOutcome.record.totalAmountEgp,
          receiptToken: reservationOutcome.receiptToken,
          application: stripInternalApplicationFields(reservationOutcome.record),
        });
        return;
      }

      const newRecord = reservationOutcome.record;
      const receiptToken = reservationOutcome.receiptToken;

      try {
        const progressiveLeadSessionId = String(req.body.progressiveLeadSessionId || '').trim();
        if (/^[a-zA-Z0-9_-]{8,80}$/.test(progressiveLeadSessionId)) {
          await runSerialized('leads', () => {
            const leads = readProgressiveLeads();
            const leadIdx = leads.findIndex(
              (item) => item.leadSessionId === progressiveLeadSessionId
            );
            if (leadIdx !== -1) {
              leads[leadIdx] = {
                ...leads[leadIdx],
                status: 'converted',
                convertedReferenceId: newRecord.referenceId,
                convertedAt: nowIso,
                updatedAt: nowIso,
              };
              writeProgressiveLeads(leads);
            }
          });
        }

        // Trigger automatic Make.com WhatsApp order confirmation once on saved order (non-blocking if Make fails)
        const whatsappConfirmation = await dispatchOrderWhatsappConfirmation(newRecord, {
          previousAttempts: 0,
        });

        const persistedRecord = await runSerialized('applications', () => {
          const refreshedRecords = readApplications();
          const targetIdx = refreshedRecords.findIndex((r) => r.id === newRecord.id);
          const nextRecord: StoredApplicationRecord = {
            ...(targetIdx !== -1 ? refreshedRecords[targetIdx] : newRecord),
            whatsappConfirmation,
          };
          if (targetIdx !== -1) {
            refreshedRecords[targetIdx] = nextRecord;
            writeApplications(refreshedRecords);
          }
          return nextRecord;
        });

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: 'public_intake',
          actorRole: 'applicant',
          actorRoleAr: 'تقديم عميل',
          actionType: 'application_created',
          targetType: 'application',
          targetId: persistedRecord.id,
          referenceId: persistedRecord.referenceId,
          summaryAr: `تسجيل طلب تأشيرة جديد (${persistedRecord.referenceId}) لعدد ${persistedRecord.applicantsCount} فرد`,
        });

        res.status(201).json({
          ok: true,
          referenceId: persistedRecord.referenceId,
          status: persistedRecord.status,
          applicantsCount: persistedRecord.applicantsCount,
          createdAt: persistedRecord.createdAt,
          totalAmountEgp: persistedRecord.totalAmountEgp,
          receiptToken,
          application: stripInternalApplicationFields(persistedRecord),
        });
      } finally {
        IN_FLIGHT_REFERENCE_IDS.delete(newRecord.referenceId);
      }
    }
  );

  app.post('/api/applications/:id/rollback', trackRateLimit, async (req, res) => {
    const targetId = sanitizePlainText(req.params.id, 128);
    const rawToken = String(req.get('x-receipt-token') || '').trim();

    if (!targetId || rawToken.length < 16 || rawToken.length > 128) {
      res.status(400).json({ ok: false, error: 'بيانات التراجع عن الطلب غير صالحة.' });
      return;
    }

    const outcome = await runSerialized('applications', () => {
      const records = readApplications();
      const target = records.find((item) => item.id === targetId);
      if (!target) {
        return { kind: 'not_found' as const };
      }
      if (!target.receiptTokenHash) {
        return { kind: 'forbidden' as const };
      }
      const incomingHashBuf = Buffer.from(hashReceiptToken(rawToken), 'utf8');
      const storedHashBuf = Buffer.from(target.receiptTokenHash, 'utf8');
      if (
        incomingHashBuf.length !== storedHashBuf.length ||
        !crypto.timingSafeEqual(incomingHashBuf, storedHashBuf)
      ) {
        return { kind: 'forbidden' as const };
      }
      const createdMs = Date.parse(target.createdAt);
      const isRecent = Number.isFinite(createdMs) && Date.now() - createdMs <= 15 * 60 * 1000;
      if (
        target.softDelete ||
        target.status !== 'new_submission' ||
        target.payment ||
        target.qualification ||
        !isRecent
      ) {
        return { kind: 'locked' as const };
      }
      writeApplications(records.filter((item) => item.id !== targetId));
      return { kind: 'deleted' as const, record: target };
    });

    if (outcome.kind === 'not_found') {
      res.json({ ok: true, alreadyRemoved: true });
      return;
    }
    if (outcome.kind !== 'deleted') {
      res.status(outcome.kind === 'forbidden' ? 403 : 409).json({
        ok: false,
        error: 'تعذر التراجع عن هذا السجل حالياً.',
      });
      return;
    }

    const uploadsRoot = path.resolve(UPLOADS_DIR);
    for (const docItem of outcome.record.documents || []) {
      if (docItem.storedFileName && SAFE_STORED_FILENAME_REGEX.test(docItem.storedFileName)) {
        try {
          const fullPath = path.resolve(uploadsRoot, path.basename(docItem.storedFileName));
          if (fullPath.startsWith(uploadsRoot + path.sep) && fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        } catch {
          // Non-fatal cleanup error
        }
      }
    }

    res.json({ ok: true });
  });

  app.get('/api/applications/receipt', trackRateLimit, (req, res) => {
    const referenceId = String(req.query.ref || '').trim().toUpperCase();
    const rawToken = String(req.get('x-receipt-token') || '').trim();

    if (
      !/^NSK-\d{4}-\d{6}$/.test(referenceId) ||
      rawToken.length < 16 ||
      rawToken.length > 128
    ) {
      res.status(400).json({
        ok: false,
        error: 'تعذر التحقق من بيانات تأكيد هذا الطلب.',
      });
      return;
    }

    const records = readApplications();
    const match = records.find(
      (item) => !item.softDelete && item.referenceId.toUpperCase() === referenceId
    );
    if (!match || !match.receiptTokenHash) {
      res.status(404).json({
        ok: false,
        error: 'تعذر العثور على تأكيد صالح لهذا الطلب.',
      });
      return;
    }

    const incomingHashBuf = Buffer.from(hashReceiptToken(rawToken), 'utf8');
    const storedHashBuf = Buffer.from(match.receiptTokenHash, 'utf8');
    if (
      incomingHashBuf.length !== storedHashBuf.length ||
      !crypto.timingSafeEqual(incomingHashBuf, storedHashBuf)
    ) {
      res.status(404).json({
        ok: false,
        error: 'تعذر التحقق من بيانات تأكيد هذا الطلب.',
      });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      receipt: {
        referenceId: match.referenceId,
        status: match.status,
        applicantsCount: match.applicantsCount,
        totalAmountEgp: match.totalAmountEgp,
        createdAt: match.createdAt,
      },
    });
  });

  app.get('/api/applications/track', trackRateLimit, (req, res) => {
    const referenceId = String(req.query.referenceId || '').trim().toUpperCase();
    const phone = normalizeDigits(String(req.query.phone || ''));

    if (!referenceId || referenceId.length > 32 || phone.length < 8 || phone.length > 16) {
      res.status(400).json({
        ok: false,
        error: 'يرجى إدخال رقم الطلب المرجعي ورقم الهاتف بشكل صحيح.',
      });
      return;
    }

    const records = readApplications();
    const match = records.find((item) => {
      if (item.softDelete) return false;
      if (item.referenceId.toUpperCase() !== referenceId) return false;
      const storedDigits = normalizeDigits(item.phoneNumber);
      return (
        storedDigits === phone ||
        (phone.length >= 9 && storedDigits.length >= 9 && storedDigits.slice(-9) === phone.slice(-9))
      );
    });

    if (!match) {
      res.status(404).json({
        ok: false,
        error: 'لم يتم العثور على طلب مطابق لرقم المرجع ورقم الهاتف المدخلين.',
      });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      tracking: {
        referenceId: match.referenceId,
        fullName: match.fullName,
        applicantsCount: match.applicantsCount,
        totalAmountEgp: match.totalAmountEgp,
        expectedTravelDate: match.expectedTravelDate,
        status: match.status,
        createdAt: match.createdAt,
        documents: match.documents
          .filter((d) => !d.softDelete)
          .map((d) => ({
            type: d.type,
            labelAr: d.labelAr,
            verificationStatus: d.verificationStatus,
            ...(d.replacementReason ? { replacementReason: d.replacementReason } : {}),
          })),
      },
    });
  });

  app.post('/api/admin/v2/passport', requireAdminPermission('manageCustomers'), nvReadPassport);
  app.get('/api/admin/v2/ledger', requireAdminPermission('managePayments'), nvJournal);
  app.post('/api/admin/v2/ledger', requireAdminPermission('managePayments'), nvJournal);
  app.get('/api/admin/session', requireAdminPermission(), (req, res) => {
    const session = (req as AdminRequest).adminSession!;
    res.json({
      ok: true,
      session: {
        ...session,
        roleLabelAr: STAFF_ROLE_LABELS_AR[session.role],
        permissions: SERVER_ROLE_PERMISSIONS[session.role],
      },
    });
  });

  app.get('/api/admin/applications', requireAdminPermission('viewApplications'), (_req, res) => {
    const records = readApplications()
      .filter((r) => !r.softDelete)
      .map(stripInternalApplicationFields);
    res.json({
      ok: true,
      applications: records,
    });
  });

  // Customer files are opaque encrypted blobs. Never serve them as web content.
  const profileRoot=path.join(DATA_DIR,'client-v3');
  function profileKey(create:boolean){
    const configured=process.env.NASHKA_CUSTOMER_KEY;
    if(configured){
      const key=Buffer.from(configured,'base64');
      if(key.length!==32)throw Error('Invalid key');
      return key;
    }
    if(process.env.NODE_ENV==='production')throw Error('Missing production key');
    const dir=path.join(os.homedir(),'.nashka-private');
    const keyFile=path.join(dir,'customer-v3.key');
    if(create&&!fs.existsSync(keyFile)){
      if(fs.existsSync(profileRoot)&&fs.readdirSync(profileRoot).length)throw Error('Missing key');
      fs.mkdirSync(dir,{recursive:true,mode:0o700});
      fs.writeFileSync(keyFile,crypto.randomBytes(32),{flag:'wx',mode:0o600});
    }
    const key=fs.readFileSync(keyFile);
    if(key.length!==32)throw Error('Invalid key');
    return key;
  }
  function vaultWrite(id:string,file:string,data:Buffer,key:Buffer){
    const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
    cipher.setAAD(Buffer.from(id+'/'+file));
    const bytes=Buffer.concat([cipher.update(data),cipher.final()]);
    fs.writeFileSync(path.join(profileRoot,id,file),Buffer.concat([iv,cipher.getAuthTag(),bytes]),{mode:0o600,flag:'wx'});
  }
  function vaultRead(id:string,file:string){
    const data=fs.readFileSync(path.join(profileRoot,id,file));
    const cipher=crypto.createDecipheriv('aes-256-gcm',profileKey(false),data.subarray(0,12));
    cipher.setAAD(Buffer.from(id+'/'+file));
    cipher.setAuthTag(data.subarray(12,28));
    return Buffer.concat([cipher.update(data.subarray(28)),cipher.final()]);
  }
  const intakeUpload=multer({storage:multer.memoryStorage(),limits:{files:10,fileSize:10*1024*1024,fields:24,fieldSize:1024,parts:36}}).array('documents',10);
  const eligible=(req:Request)=>{
    const session=(req as AdminRequest).adminSession!;
    const p=SERVER_ROLE_PERMISSIONS[session.role];
    return session.uid!=='static_admin'&&p.managePayments&&p.reviewDocuments;
  };
  app.get('/api/admin/customers/:id/profile',requireAdminPermission('manageCustomers'),async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    if(!eligible(req)){res.sendStatus(403);return}
    const id=String(req.params.id),file=String(req.query.file||'profile');
    if(!/^CUS-[a-f0-9-]{36}$/.test(id)||!readProgressiveLeads().some(x=>x.id===id&&!x.softDelete)||
      !/^(profile|doc-[0-9])$/.test(file)||!fs.existsSync(path.join(profileRoot,id,file))){res.sendStatus(404);return}
    try{
      const bytes=vaultRead(id,file);
      const session=(req as AdminRequest).adminSession!;
      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH,{actorEmail:session.email,actorRole:session.role,actorRoleAr:STAFF_ROLE_LABELS_AR[session.role],actionType:'document_viewed',targetType:'customer',targetId:id,summaryAr:file==='profile'?'عرض تفاصيل عميل':'تنزيل مرفق عميل'});
      if(file==='profile'){res.json(JSON.parse(bytes.toString('utf8')));return}
      res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
      res.setHeader('X-Content-Type-Options','nosniff');
      res.setHeader('Content-Disposition','attachment; filename="document.bin"');
      res.type('application/octet-stream').send(bytes);
    }catch{res.sendStatus(503)}
  });
  app.post('/api/admin/customers',requireAdminPermission('manageCustomers'),async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    const session=(req as AdminRequest).adminSession!;
    if(!eligible(req)){res.status(403).json({error:'يتطلب الملف الكامل صلاحيات العملاء والمستندات والمدفوعات.'});return}
    if(!req.is('multipart/form-data')){res.status(400).json({error:'استخدم نموذج العميل المحدّث'});return}
    try{await new Promise<void>((ok,fail)=>intakeUpload(req,res,err=>err?fail(err):ok()))}
    catch{res.status(400).json({error:'راجع عدد الملفات وحجمها. الحد 10 ملفات و10 ميجابايت للملف.'});return}
    const files=(req.files||[]) as Express.Multer.File[];
    if(files.some(f=>!f.size)||files.reduce((s,f)=>s+f.size,0)>25*1024*1024){
      res.status(400).json({error:'تحقق من أن الملفات غير فارغة وإجمالي حجمها لا يتجاوز 25 ميجابايت.'});return
    }
    const b=req.body||{};
    const str=(v:unknown,n=120)=>typeof v==='string'&&v.length<=n?v.trim().replace(/\s+/g,' '):'';
    const clean=(v:unknown,n:number)=>sanitizePlainText(str(v,n),n);
    const fullName=clean(b.fullName,150),nationality=clean(b.nationality,80),service=clean(b.service,100);
    const tel=(raw:unknown)=>{
      const val=str(raw,25),digits=nvPhone(val);
      return /^\+?[\d٠-٩ ()-]+$/.test(val)&&/^[1-9]\d{8,14}$/.test(digits)&&(!digits.startsWith('201')||/^201[0125]\d{8}$/.test(digits))?'+'+digits:'';
    };
    const phoneNumber=tel(b.phoneNumber),whatsapp=tel(b.whatsapp);
    const passport=str(b.passport,24).toUpperCase(),email=str(b.email,254),travelDate=str(b.travelDate,10);
    const money=(v:unknown)=>/^\d{1,9}(\.\d{1,2})?$/.test(str(v))?Math.round(Number(v)*100):-1;
    const total=money(b.total),paid=money(b.paid),date=new Date(travelDate+'T00:00:00Z');
    if(fullName.length<3||!/\p{L}/u.test(fullName)||!phoneNumber||!whatsapp||!nationality||!service||
      !/^[A-Z0-9-]{4,24}$/.test(passport)||(b.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||
      !Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==travelDate||total<0||paid<0||paid>total){
      res.status(400).json({error:'راجع بيانات العميل والسفر. لا يمكن أن يتجاوز المدفوع المبلغ الإجمالي.'});return
    }
    try{
      const lead=await runSerialized('leads',()=>{
        ensureStorageReady();
        const leads:StoredProgressiveLeadRecord[]=JSON.parse(fs.readFileSync(LEADS_DB_PATH,'utf8'));
        const apps:StoredApplicationRecord[]=JSON.parse(fs.readFileSync(APPLICATIONS_DB_PATH,'utf8'));
        if(!Array.isArray(leads)||!Array.isArray(apps))throw Error('Invalid CRM store');
        if([...leads,...apps].some(x=>!x.softDelete&&nvPhone(x.phoneNumber)===nvPhone(phoneNumber)))return null;
        const now=new Date().toISOString(),id='CUS-'+crypto.randomUUID();
        const item:StoredProgressiveLeadRecord & {createdByUid:string}={
          id,leadSessionId:'manual:'+crypto.randomUUID(),fullName,phoneNumber,nationality,currentProfession:clean(b.currentProfession,120),
          status:'preliminary_lead',sourceStep:1,createdAt:now,updatedAt:now,createdByUid:session.uid
        };
        const key=profileKey(true),dir=path.join(profileRoot,id);
        fs.mkdirSync(profileRoot,{mode:0o700,recursive:true});
        fs.mkdirSync(dir,{mode:0o700});
        try{
          const docs=files.map((f,i)=>{
            const file='doc-'+i;
            vaultWrite(id,file,f.buffer,key);
            return {file,name:path.basename(str(b['label'+i],240)||f.originalname).replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,''),size:f.size};
          });
          vaultWrite(id,'profile',Buffer.from(JSON.stringify({passport,whatsapp,email,service,travelDate,total,paid,remaining:total-paid,docs})),key);
          writeProgressiveLeads([item,...leads]);return item;
        }catch(err){fs.rmSync(dir,{recursive:true,force:true});throw err}
      });
      if(!lead){res.status(409).json({error:'رقم الهاتف مسجّل بالفعل.'});return}
      let audited=true;
      try{await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH,{actorEmail:session.email,actorRole:session.role,actorRoleAr:STAFF_ROLE_LABELS_AR[session.role],actionType:'note_update',targetType:'customer',targetId:lead.id,summaryAr:'إنشاء ملف عميل وخدمة ومرفقات'})}catch{audited=false}
      res.status(201).json({ok:true,lead,audited});
    }catch{res.status(503).json({error:'لم يتم الحفظ. تحقق من مفتاح تشفير العملاء ومساحة التخزين على الخادم.'})}
    finally{files.forEach(f=>f.buffer.fill(0))}
  });

  app.get('/api/admin/leads', requireAdminPermission('manageCustomers'), (_req, res) => {
    const leads = readProgressiveLeads().filter((l) => !l.softDelete);
    res.json({
      ok: true,
      leads,
    });
  });

  app.patch(
    '/api/admin/applications/:id/status',
    requireAdminPermission('updateApplicationStatus'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const status = sanitizePlainText(req.body.status, 32);
      const note = sanitizePlainText(req.body.note, 500);
      if (!VALID_APP_STATUSES.has(status)) {
        res.status(400).json({ ok: false, error: 'حالة الطلب غير صالحة.' });
        return;
      }

      if (
        (status === 'rejected' || status === 'additional_info_needed') &&
        note.length < 4
      ) {
        res.status(400).json({
          ok: false,
          error:
            status === 'rejected'
              ? 'يجب إدخال سبب واضح عند رفض أو إغلاق الطلب (4 أحرف على الأقل).'
              : 'يجب توضيح البيانات المطلوب استكمالها من العميل (4 أحرف على الأقل).',
        });
        return;
      }

      const outcome = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id && !r.softDelete);
        if (idx === -1) {
          return { errorStatus: 404 as const, error: 'الطلب غير موجود أو نُقل إلى سلة المحذوفات.' };
        }

        const current = records[idx];
        if (
          (current.status === 'visa_issued' || current.status === 'rejected') &&
          session.role !== 'super_admin'
        ) {
          return {
            errorStatus: 403 as const,
            error: 'تقتصر إعادة فتح أو تعديل الطلبات المغلقة على المدير العام فقط.',
          };
        }

        const historyEntry: StoredHistoryEntry = {
          id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
          timestampIso: new Date().toISOString(),
          actorEmail: session.email,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'status_change',
          summaryAr: `تغيير حالة الطلب إلى «${APP_STATUS_LABELS_AR[status] || status}»`,
          ...(note ? { note } : {}),
        };

        const nextHistory = [historyEntry, ...(current.statusHistory || [])].slice(0, 25);
        records[idx] = { ...current, status, statusHistory: nextHistory };
        writeApplications(records);
        return { ok: true as const, record: records[idx] };
      });

      if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
        res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
        return;
      }

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'status_change',
        targetType: 'application',
        targetId: outcome.record.id,
        referenceId: outcome.record.referenceId,
        summaryAr: `تغيير حالة الطلب ${outcome.record.referenceId} إلى «${APP_STATUS_LABELS_AR[status] || status}»`,
        ...(note ? { note } : {}),
      });

      res.json({ ok: true, application: stripInternalApplicationFields(outcome.record) });
    }
  );

  app.patch(
    '/api/admin/applications/:id/details',
    requireAdminPermission(['updateApplicationStatus', 'manageCustomers']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const body = (req.body || {}) as {
        internalNotes?: unknown;
        assignedToEmail?: unknown;
        assignedToNameAr?: unknown;
        biometricsAppointmentDate?: unknown;
        biometricsCenter?: unknown;
        applicants?: unknown;
      };

      const hasInternalNotes = Object.prototype.hasOwnProperty.call(body, 'internalNotes');
      const hasAssignment = Object.prototype.hasOwnProperty.call(body, 'assignedToEmail');
      const hasBiometrics =
        Object.prototype.hasOwnProperty.call(body, 'biometricsAppointmentDate') ||
        Object.prototype.hasOwnProperty.call(body, 'biometricsCenter');
      const hasApplicants = Array.isArray(body.applicants);

      const safeInternalNotes = hasInternalNotes
        ? sanitizePlainText(body.internalNotes, 2000)
        : undefined;
      const safeAssignedEmail = hasAssignment
        ? sanitizePlainText(body.assignedToEmail, 160).toLowerCase()
        : undefined;
      const safeAssignedName = hasAssignment
        ? sanitizePlainText(body.assignedToNameAr, 120)
        : undefined;
      const rawBiometricsDate = sanitizePlainText(body.biometricsAppointmentDate, 10);
      if (
        Object.prototype.hasOwnProperty.call(body, 'biometricsAppointmentDate') &&
        rawBiometricsDate &&
        !/^\d{4}-\d{2}-\d{2}$/.test(rawBiometricsDate)
      ) {
        res.status(400).json({ ok: false, error: 'صيغة تاريخ موعد البصمة غير صالحة.' });
        return;
      }
      const safeBiometricsCenter = Object.prototype.hasOwnProperty.call(body, 'biometricsCenter')
        ? sanitizePlainText(body.biometricsCenter, 120)
        : undefined;

      const sanitizedApplicants: StoredApplicantItem[] | undefined = hasApplicants
        ? (body.applicants as Array<Record<string, unknown>>)
            .slice(0, 20)
            .map((item, idx) => ({
              id: sanitizePlainText(item?.id || `app-slot-${idx + 1}`, 64) || `app-slot-${idx + 1}`,
              fullName: sanitizePlainText(item?.fullName, 150) || `متقدم ${idx + 1}`,
              relationAr: sanitizePlainText(item?.relationAr, 60) || (idx === 0 ? 'مقدم الطلب الرئيسي' : 'مرافق'),
              passportStatus: VALID_DOC_STATUSES.has(String(item?.passportStatus || ''))
                ? String(item.passportStatus)
                : 'pending',
              photoStatus: VALID_DOC_STATUSES.has(String(item?.photoStatus || ''))
                ? String(item.photoStatus)
                : 'pending',
              biometricStatus:
                item?.biometricStatus === 'scheduled' || item?.biometricStatus === 'completed'
                  ? item.biometricStatus
                  : 'pending',
              ...(sanitizePlainText(item?.notes, 300)
                ? { notes: sanitizePlainText(item?.notes, 300) }
                : {}),
            }))
        : undefined;

      const outcome = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id && !r.softDelete);
        if (idx === -1) {
          return { errorStatus: 404 as const, error: 'الطلب غير موجود أو نُقل إلى سلة المحذوفات.' };
        }
        const current = records[idx];
        const summaryParts: string[] = [];
        if (hasInternalNotes) summaryParts.push('تحديث الملاحظات الداخلية');
        if (hasAssignment) summaryParts.push('تحديث الموظف المسؤول');
        if (hasBiometrics) summaryParts.push('تحديث بيانات موعد البصمة');
        if (hasApplicants) summaryParts.push('تحديث ملفات المتقدمين بالطلب');

        const historyEntry: StoredHistoryEntry = {
          id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
          timestampIso: new Date().toISOString(),
          actorEmail: session.email,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: hasAssignment ? 'assignment_update' : 'note_update',
          summaryAr: summaryParts.join(' · ') || 'تحديث تفاصيل الطلب',
        };

        const nextHistory = [historyEntry, ...(current.statusHistory || [])].slice(0, 25);
        records[idx] = {
          ...current,
          ...(hasInternalNotes ? { internalNotes: safeInternalNotes } : {}),
          ...(hasAssignment
            ? {
                assignedToEmail: safeAssignedEmail || undefined,
                assignedToNameAr: safeAssignedName || undefined,
              }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(body, 'biometricsAppointmentDate')
            ? { biometricsAppointmentDate: rawBiometricsDate || undefined }
            : {}),
          ...(safeBiometricsCenter !== undefined
            ? { biometricsCenter: safeBiometricsCenter || undefined }
            : {}),
          ...(sanitizedApplicants ? { applicants: sanitizedApplicants } : {}),
          statusHistory: nextHistory,
        };
        writeApplications(records);
        return { ok: true as const, record: records[idx], summaryAr: historyEntry.summaryAr };
      });

      if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
        res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
        return;
      }

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: hasAssignment ? 'assignment_update' : 'note_update',
        targetType: 'application',
        targetId: outcome.record.id,
        referenceId: outcome.record.referenceId,
        summaryAr: `${outcome.summaryAr} (${outcome.record.referenceId})`,
      });

      res.json({ ok: true, application: stripInternalApplicationFields(outcome.record) });
    }
  );

  app.patch(
    '/api/admin/applications/:id/documents/:docId',
    requireAdminPermission('reviewDocuments'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id, docId } = req.params;
      const verificationStatus = sanitizePlainText(req.body.verificationStatus, 32);
      const replacementReason = sanitizePlainText(req.body.replacementReason, 300);

      if (!VALID_DOC_STATUSES.has(verificationStatus)) {
        res.status(400).json({ ok: false, error: 'حالة المستند غير صالحة.' });
        return;
      }

      if (verificationStatus === 'replacement_required' && replacementReason.length < 4) {
        res.status(400).json({
          ok: false,
          error: 'يرجى توضيح سبب طلب استبدال المستند (4 أحرف على الأقل).',
        });
        return;
      }

      const outcome = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id && !r.softDelete);
        if (idx === -1) {
          return { errorStatus: 404 as const, error: 'الطلب غير موجود.' };
        }

        const current = records[idx];
        const targetDoc = current.documents.find((d) => d.id === docId && !d.softDelete);
        if (!targetDoc) {
          return { errorStatus: 404 as const, error: 'المستند غير موجود.' };
        }

        const historyEntry: StoredHistoryEntry = {
          id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
          timestampIso: new Date().toISOString(),
          actorEmail: session.email,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'document_review',
          summaryAr:
            verificationStatus === 'approved'
              ? `اعتماد ${targetDoc.labelAr}`
              : verificationStatus === 'replacement_required'
              ? `طلب استبدال ${targetDoc.labelAr}`
              : `إعادة فحص ${targetDoc.labelAr}`,
          ...(verificationStatus === 'replacement_required' && replacementReason
            ? { note: replacementReason }
            : {}),
        };

        const nextHistory = [historyEntry, ...(current.statusHistory || [])].slice(0, 25);

        records[idx] = {
          ...current,
          statusHistory: nextHistory,
          documents: current.documents.map((docItem) => {
            if (docItem.id !== docId) return docItem;
            const nextDoc: StoredDocumentItem = {
              ...docItem,
              verificationStatus,
            };
            if (verificationStatus === 'replacement_required' && replacementReason) {
              nextDoc.replacementReason = replacementReason;
            } else {
              delete nextDoc.replacementReason;
            }
            return nextDoc;
          }),
        };
        writeApplications(records);
        return {
          ok: true as const,
          record: records[idx],
          summaryAr: historyEntry.summaryAr,
        };
      });

      if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
        res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
        return;
      }

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'document_review',
        targetType: 'document',
        targetId: docId,
        referenceId: outcome.record.referenceId,
        summaryAr: `${outcome.summaryAr} — ${outcome.record.referenceId}`,
        ...(replacementReason ? { note: replacementReason } : {}),
      });

      res.json({ ok: true, application: stripInternalApplicationFields(outcome.record) });
    }
  );

  app.post(
    '/api/admin/applications/:id/whatsapp/retry',
    requireAdminPermission(['updateApplicationStatus', 'manageCustomers']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

      let current = await runSerialized('applications', () => {
        const records = readApplications();
        return records.find((r) => r.id === id) || null;
      });

      if (!current && bearerToken && session.uid !== 'static_admin') {
        current = await fetchStoredApplicationFromFirestore(id, bearerToken);
      }

      if (!current || current.softDelete) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود أو تم نقله إلى سلة المحذوفات.' });
        return;
      }

      // Single-send idempotency guarantee: never send a second confirmation if already sent
      if (current.whatsappConfirmation?.status === 'sent') {
        res.json({
          ok: true,
          alreadySent: true,
          whatsappConfirmation: current.whatsappConfirmation,
          statusHistory: current.statusHistory || [],
          application: stripInternalApplicationFields(current),
        });
        return;
      }

      const nextConfirmation = await dispatchOrderWhatsappConfirmation(current, {
        previousAttempts: current.whatsappConfirmation?.attempts || 0,
        existingConfirmation: current.whatsappConfirmation,
      });

      const historyEntry: StoredHistoryEntry = {
        id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        timestampIso: new Date().toISOString(),
        actorEmail: session.email,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'whatsapp_notification',
        summaryAr:
          nextConfirmation.status === 'sent'
            ? 'تم إرسال إشعار تأكيد الطلب عبر واتساب'
            : 'تعذّر إرسال إشعار تأكيد الطلب عبر واتساب',
        ...(nextConfirmation.status === 'failed' && nextConfirmation.failureReason
          ? { note: nextConfirmation.failureReason.slice(0, 300) }
          : {}),
      };

      const updatedRecord = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id);
        const latest = idx !== -1 ? records[idx] : current!;
        const nextHistory = [historyEntry, ...(latest.statusHistory || [])].slice(0, 25);
        const nextRec: StoredApplicationRecord = {
          ...latest,
          whatsappConfirmation: nextConfirmation,
          statusHistory: nextHistory,
        };
        if (idx !== -1) {
          records[idx] = nextRec;
          writeApplications(records);
        } else {
          writeApplications([nextRec, ...records]);
        }
        return nextRec;
      });

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'whatsapp_notification',
        targetType: 'application',
        targetId: updatedRecord.id,
        referenceId: updatedRecord.referenceId,
        summaryAr: `${historyEntry.summaryAr} (${updatedRecord.referenceId})`,
        ...(historyEntry.note ? { note: historyEntry.note } : {}),
      });

      res.json({
        ok: true,
        alreadySent: false,
        whatsappConfirmation: nextConfirmation,
        statusHistory: updatedRecord.statusHistory || [],
        application: stripInternalApplicationFields(updatedRecord),
      });
    }
  );

  // Authentic Sales Qualification -> QualifiedLead Server CAPI (only upon explicit staff verification)
  app.post(
    '/api/admin/applications/:id/qualify',
    requireAdminPermission(['updateApplicationStatus', 'manageCustomers']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const note = sanitizePlainText(req.body?.note, 500);
      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

      let current = await runSerialized('applications', () => {
        const records = readApplications();
        return records.find((r) => r.id === id) || null;
      });

      if (!current && bearerToken && session.uid !== 'static_admin') {
        current = await fetchStoredApplicationFromFirestore(id, bearerToken);
      }

      if (!current || current.softDelete) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود أو تم نقله إلى سلة المحذوفات.' });
        return;
      }

      const retryCapiOnly = req.body?.retryCapiOnly === true;
      if (current.qualification && !(retryCapiOnly && current.qualification.capiSent === false)) {
        res.json({
          ok: true,
          alreadyQualified: true,
          qualification: current.qualification,
          application: stripInternalApplicationFields(current),
        });
        return;
      }

      const eventId = buildOrderConversionEventId('QualifiedLead', current.referenceId);
      const requestHost = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
      const orderTrackingAllowed = Boolean(current.trackingContext?.marketingConsent);
      let capiResult: CapiDispatchResult = {
        sent: false,
        skippedReason: 'consent_not_granted',
        mode: 'blocked',
        eventId,
      };

      if (orderTrackingAllowed) {
        const envCheck = evaluateTrackingEnvironmentPolicy({
          hostname: current.trackingContext?.originHost || requestHost,
          eventSourceUrl: current.trackingContext?.eventSourceUrl,
          serverTestEventCode: process.env.META_TEST_EVENT_CODE,
        });
        if (envCheck.allowCapi) {
          capiResult = await dispatchMetaCapiEvent({
            eventName: 'QualifiedLead',
            eventId,
            actionSource: current.trackingContext?.eventSourceUrl ? 'website' : 'system_generated',
            eventSourceUrl: current.trackingContext?.eventSourceUrl,
            requestHost: current.trackingContext?.originHost || requestHost,
            clientIpAddress: current.trackingContext?.clientIpAddress,
            clientUserAgent: current.trackingContext?.clientUserAgent,
            fbp: current.trackingContext?.fbp,
            fbc:
              current.trackingContext?.fbc ||
              current.attribution?.lastTouch?.fbc ||
              current.attribution?.firstTouch?.fbc,
            userData: {
              phone: current.phoneNumber,
              firstName: current.fullName,
              externalId: current.customerId || current.referenceId,
            },
            customData: {
              content_name: 'Saudi Tourist Visa Qualified Lead',
              content_category: 'Visa Service',
              content_type: 'service',
              value: current.totalAmountEgp,
              currency: 'EGP',
              num_items: current.applicantsCount,
              order_id: current.referenceId,
              ...extractAttributionCustomParams(current.attribution),
            },
          });
        } else {
          capiResult = { sent: false, skippedReason: envCheck.reason, mode: envCheck.mode, eventId };
        }
      }

      const qualificationRecord: StoredQualificationRecord = {
        qualifiedAtIso: current.qualification?.qualifiedAtIso || new Date().toISOString(),
        qualifiedByEmail: current.qualification?.qualifiedByEmail || session.email,
        ...(note || current.qualification?.note
          ? { note: note || current.qualification?.note }
          : {}),
        capiEventId: eventId,
        capiSent: capiResult.sent || Boolean(capiResult.deduplicated && current.qualification?.capiSent),
        capiMode: capiResult.mode,
        ...(capiResult.skippedReason ? { capiSkippedReason: capiResult.skippedReason } : {}),
        ...(capiResult.metaErrorCode !== undefined
          ? { metaErrorCode: capiResult.metaErrorCode }
          : {}),
        ...(capiResult.metaErrorSubcode !== undefined
          ? { metaErrorSubcode: capiResult.metaErrorSubcode }
          : {}),
        ...(capiResult.fbtraceId ? { fbtraceId: capiResult.fbtraceId } : {}),
      };

      const historyEntry: StoredHistoryEntry = {
        id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        timestampIso: new Date().toISOString(),
        actorEmail: session.email,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'status_change',
        summaryAr: retryCapiOnly
          ? `إعادة إرسال حدث QualifiedLead للطلب (${current.referenceId})`
          : `تأهيل العميل مبيعياً (${current.referenceId})`,
        ...(note ? { note } : {}),
      };

      const updatedRecord = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id);
        const latest = idx !== -1 ? records[idx] : current!;
        const nextRec: StoredApplicationRecord = {
          ...latest,
          qualification: qualificationRecord,
          statusHistory: [historyEntry, ...(latest.statusHistory || [])].slice(0, 25),
        };
        if (idx !== -1) {
          records[idx] = nextRec;
          writeApplications(records);
        } else {
          writeApplications([nextRec, ...records]);
        }
        return nextRec;
      });

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'status_change',
        targetType: 'application',
        targetId: updatedRecord.id,
        referenceId: updatedRecord.referenceId,
        summaryAr: `تأهيل العميل مبيعياً للطلب ${updatedRecord.referenceId}`,
        ...(note ? { note } : {}),
      });

      res.json({
        ok: true,
        alreadyQualified: false,
        qualification: qualificationRecord,
        capiResult,
        application: stripInternalApplicationFields(updatedRecord),
      });
    }
  );

  // Authentic Payment Confirmation -> Purchase Server CAPI (strictly EGP, verified amount & source)
  const ALLOWED_PAYMENT_SOURCES = new Set([
    'bank_transfer',
    'instapay',
    'cash_office',
    'pos_card',
    'online_gateway',
  ]);

  app.post(
    '/api/admin/applications/:id/confirm-payment',
    requireAdminPermission('managePayments'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const rawBody = (req.body || {}) as {
        paidAmountEgp?: unknown;
        currency?: unknown;
        paymentSource?: unknown;
        paymentReference?: unknown;
      };

      const paidAmountEgp =
        typeof rawBody.paidAmountEgp === 'number'
          ? rawBody.paidAmountEgp
          : Number(rawBody.paidAmountEgp);
      const currency = String(rawBody.currency || '').trim().toUpperCase();
      const paymentSource = sanitizePlainText(rawBody.paymentSource, 40);
      const paymentReference = sanitizePlainText(rawBody.paymentReference, 80);

      if (
        !Number.isFinite(paidAmountEgp) ||
        paidAmountEgp <= 0 ||
        paidAmountEgp > 500000 ||
        currency !== 'EGP' ||
        !ALLOWED_PAYMENT_SOURCES.has(paymentSource) ||
        paymentReference.length < 4
      ) {
        res.status(400).json({
          ok: false,
          error:
            'بيانات تأكيد السداد غير مكتملة: يجب إدخال المبلغ المدفوع فعلياً بالجنيه المصري (EGP) ومصدر ورقم مرجع الدفع.',
        });
        return;
      }

      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

      let current = await runSerialized('applications', () => {
        const records = readApplications();
        return records.find((r) => r.id === id) || null;
      });

      if (!current && bearerToken && session.uid !== 'static_admin') {
        current = await fetchStoredApplicationFromFirestore(id, bearerToken);
      }

      if (!current || current.softDelete) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود أو تم نقله إلى سلة المحذوفات.' });
        return;
      }

      const retryCapiOnly = rawBody && (req.body as { retryCapiOnly?: unknown }).retryCapiOnly === true;
      const isAlreadyConfirmed = current.payment?.status === 'confirmed';

      if (isAlreadyConfirmed && !(retryCapiOnly && current.payment?.capiSent === false)) {
        res.json({
          ok: true,
          alreadyConfirmed: true,
          payment: current.payment,
          application: stripInternalApplicationFields(current),
        });
        return;
      }

      const effectivePaidAmount = isAlreadyConfirmed ? current.payment!.paidAmountEgp : paidAmountEgp;
      const effectivePaymentSource = isAlreadyConfirmed
        ? current.payment!.paymentSource
        : paymentSource;
      const effectivePaymentReference = isAlreadyConfirmed
        ? current.payment!.paymentReference
        : paymentReference;

      if (!isAlreadyConfirmed) {
        const duplicatePaymentRef = await runSerialized('applications', () => {
          const records = readApplications();
          return records.some(
            (r) =>
              r.id !== current!.id &&
              r.payment?.status === 'confirmed' &&
              r.payment.paymentReference.toLowerCase() === effectivePaymentReference.toLowerCase()
          );
        });

        if (duplicatePaymentRef) {
          res.status(409).json({
            ok: false,
            error: 'رقم مرجع السداد هذا مستخدم بالفعل لطلب آخر ولا يمكن تكراره.',
          });
          return;
        }
      }

      const eventId = buildOrderConversionEventId('Purchase', current.referenceId);
      const requestHost = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
      const orderTrackingAllowed = Boolean(current.trackingContext?.marketingConsent);
      let capiResult: CapiDispatchResult = {
        sent: false,
        skippedReason: 'consent_not_granted',
        mode: 'blocked',
        eventId,
      };

      if (orderTrackingAllowed) {
        const envCheck = evaluateTrackingEnvironmentPolicy({
          hostname: current.trackingContext?.originHost || requestHost,
          eventSourceUrl: current.trackingContext?.eventSourceUrl,
          serverTestEventCode: process.env.META_TEST_EVENT_CODE,
        });
        if (envCheck.allowCapi) {
          capiResult = await dispatchMetaCapiEvent({
            eventName: 'Purchase',
            eventId,
            actionSource: current.trackingContext?.eventSourceUrl ? 'website' : 'system_generated',
            eventSourceUrl: current.trackingContext?.eventSourceUrl,
            requestHost: current.trackingContext?.originHost || requestHost,
            clientIpAddress: current.trackingContext?.clientIpAddress,
            clientUserAgent: current.trackingContext?.clientUserAgent,
            fbp: current.trackingContext?.fbp,
            fbc:
              current.trackingContext?.fbc ||
              current.attribution?.lastTouch?.fbc ||
              current.attribution?.firstTouch?.fbc,
            userData: {
              phone: current.phoneNumber,
              firstName: current.fullName,
              externalId: current.customerId || current.referenceId,
            },
            customData: {
              content_name: 'Saudi Tourist Visa Service Payment',
              content_category: 'Visa Service',
              content_type: 'service',
              value: effectivePaidAmount,
              currency: 'EGP',
              num_items: current.applicantsCount,
              order_id: current.referenceId,
              ...extractAttributionCustomParams(current.attribution),
            },
          });
        } else {
          capiResult = { sent: false, skippedReason: envCheck.reason, mode: envCheck.mode, eventId };
        }
      }

      const paymentRecord: StoredPaymentConfirmationRecord = {
        status: 'confirmed',
        paidAmountEgp: effectivePaidAmount,
        currency: 'EGP',
        paymentSource: effectivePaymentSource,
        paymentReference: effectivePaymentReference,
        confirmedAtIso: current.payment?.confirmedAtIso || new Date().toISOString(),
        confirmedByEmail: current.payment?.confirmedByEmail || session.email,
        capiEventId: eventId,
        capiSent: capiResult.sent || Boolean(capiResult.deduplicated && current.payment?.capiSent),
        capiMode: capiResult.mode,
        ...(capiResult.skippedReason ? { capiSkippedReason: capiResult.skippedReason } : {}),
        ...(capiResult.metaErrorCode !== undefined
          ? { metaErrorCode: capiResult.metaErrorCode }
          : {}),
        ...(capiResult.metaErrorSubcode !== undefined
          ? { metaErrorSubcode: capiResult.metaErrorSubcode }
          : {}),
        ...(capiResult.fbtraceId ? { fbtraceId: capiResult.fbtraceId } : {}),
      };

      const historyEntry: StoredHistoryEntry = {
        id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        timestampIso: new Date().toISOString(),
        actorEmail: session.email,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'status_change',
        summaryAr: retryCapiOnly
          ? `إعادة إرسال حدث Purchase للطلب (${current.referenceId})`
          : `تأكيد سداد مبلغ ${effectivePaidAmount} EGP (${effectivePaymentSource} — ${effectivePaymentReference})`,
      };

      const updatedRecord = await runSerialized('applications', () => {
        const records = readApplications();
        const idx = records.findIndex((r) => r.id === id);
        const latest = idx !== -1 ? records[idx] : current!;
        const nextRec: StoredApplicationRecord = {
          ...latest,
          payment: paymentRecord,
          statusHistory: [historyEntry, ...(latest.statusHistory || [])].slice(0, 25),
        };
        if (idx !== -1) {
          records[idx] = nextRec;
          writeApplications(records);
        } else {
          writeApplications([nextRec, ...records]);
        }
        return nextRec;
      });

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'status_change',
        targetType: 'application',
        targetId: updatedRecord.id,
        referenceId: updatedRecord.referenceId,
        summaryAr: `${historyEntry.summaryAr} (${updatedRecord.referenceId})`,
      });

      res.json({
        ok: true,
        alreadyConfirmed: false,
        payment: paymentRecord,
        capiResult,
        application: stripInternalApplicationFields(updatedRecord),
      });
    }
  );

  app.get(
    '/api/admin/tracking/diagnostics',
    requireAdminPermission(['manageIntegrations', 'viewAuditLogs']),
    async (req, res) => {
      const requestHost = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
      const [metaDiagnostics] = await Promise.all([inspectMetaCapiHealth()]);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        tracking: getServerTrackingHealth(requestHost),
        diagnostics: metaDiagnostics,
      });
    }
  );

  app.get('/api/admin/audit-logs', requireAdminPermission('viewAuditLogs'), (req, res) => {
    const actionFilter = sanitizePlainText(req.query.actionType, 40);
    const search = sanitizePlainText(req.query.q ?? req.query.search, 120).toLowerCase();
    const limitParam = Math.max(10, Math.min(500, Number.parseInt(String(req.query.limit || '200'), 10) || 200));

    let logs = readAuditLogsFromDisk(AUDIT_LOGS_DB_PATH);
    if (actionFilter && actionFilter !== 'all') {
      logs = logs.filter((item) => item.actionType === actionFilter);
    }
    if (search) {
      logs = logs.filter(
        (item) =>
          item.summaryAr.toLowerCase().includes(search) ||
          item.actorEmail.toLowerCase().includes(search) ||
          (item.referenceId || '').toLowerCase().includes(search) ||
          (item.note || '').toLowerCase().includes(search)
      );
    }

    res.json({
      ok: true,
      logs: logs.slice(0, limitParam),
      total: logs.length,
    });
  });

  app.post('/api/admin/audit-logs/event', requireAdminPermission('viewApplications'), async (req, res) => {
    const session = (req as AdminRequest).adminSession!;
    const body = (req.body || {}) as {
      actionType?: unknown;
      targetType?: unknown;
      targetId?: unknown;
      referenceId?: unknown;
      summaryAr?: unknown;
      note?: unknown;
    };

    const auditActionPermissions: Record<string, AdminPermissionKey[]> = {
      csv_exported: ['exportData'],
      staff_role_change: ['manageUsersAndRoles'],
      staff_revoked: ['manageUsersAndRoles'],
      testimonial_change: ['manageCustomers'],
      note_update: ['updateApplicationStatus', 'manageCustomers'],
      assignment_update: ['updateApplicationStatus', 'manageCustomers'],
      status_change: ['updateApplicationStatus'],
      document_review: ['reviewDocuments'],
      soft_delete: ['softDeleteRecords', 'deleteOrders', 'deleteCustomers'],
      restore_record: ['restoreTrash'],
      permanent_purge: ['permanentPurge'],
      bulk_action: ['updateApplicationStatus', 'softDeleteRecords', 'deleteOrders'],
    };
    const actionType = sanitizePlainText(body.actionType, 40);
    const targetType = sanitizePlainText(body.targetType, 24);
    const targetId = sanitizePlainText(body.targetId, 128);
    const summaryAr = sanitizePlainText(body.summaryAr, 220);

    if (
      !Object.prototype.hasOwnProperty.call(auditActionPermissions, actionType) ||
      !['application', 'document', 'customer', 'staff', 'testimonial', 'system'].includes(targetType) ||
      !targetId ||
      !summaryAr
    ) {
      res.status(400).json({ ok: false, error: 'بيانات سجل النشاط غير صالحة.' });
      return;
    }

    const requiredPerms = auditActionPermissions[actionType];
    const hasAuditEventPermission = requiredPerms.some(
      (perm) => Boolean(SERVER_ROLE_PERMISSIONS[session.role]?.[perm])
    );
    if (!hasAuditEventPermission) {
      res.status(403).json({
        ok: false,
        error: 'ليس لديك صلاحية تسجيل هذا النوع من أحداث السجل.',
      });
      return;
    }

    const created = await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
      actorEmail: session.email,
      actorRole: session.role,
      actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
      actionType: actionType as
        | 'csv_exported'
        | 'staff_role_change'
        | 'staff_revoked'
        | 'testimonial_change'
        | 'note_update'
        | 'assignment_update'
        | 'status_change'
        | 'document_review'
        | 'soft_delete'
        | 'restore_record'
        | 'permanent_purge'
        | 'bulk_action',
      targetType: targetType as 'application' | 'document' | 'customer' | 'staff' | 'testimonial' | 'system',
      targetId,
      referenceId: sanitizePlainText(body.referenceId, 24) || undefined,
      summaryAr,
      note: sanitizePlainText(body.note, 300) || undefined,
    });

    res.status(201).json({ ok: true, entry: created });
  });

  app.get(
    '/api/admin/diagnostics',
    requireAdminPermission(['viewAuditLogs', 'manageIntegrations', 'manageCustomers']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const records = readApplications();
      const leads = readProgressiveLeads().filter((l) => !l.softDelete);
      const report = buildNonDestructiveDataQualityReport(records, leads.length, UPLOADS_DIR);

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'diagnostics_run',
        targetType: 'system',
        targetId: 'data_quality',
        summaryAr: `تشغيل فحص جودة البيانات غير الإتلافي (${report.issues.length} ملاحظة)`,
      });

      res.json({ ok: true, report });
    }
  );

  // =========================================================================
  // TRASH / SOFT DELETE / RESTORE / PERMANENT PURGE / BULK / STAFF REVOCATION
  // =========================================================================
  app.get('/api/admin/trash', requireAdminPermission('restoreTrash'), (_req, res) => {
    const applications = readApplications();
    const leads = readProgressiveLeads();
    const trashedCustomers = readTrashedCustomers();

    const items: Array<{
      id: string;
      recordType: 'application' | 'lead' | 'customer' | 'document';
      recordId: string;
      parentApplicationId?: string;
      referenceId?: string;
      displayName: string;
      subtitleAr: string;
      amountEgp?: number;
      deletedAtIso: string;
      deletedByEmail: string;
      deletedByRole: string;
      deletedByRoleAr: string;
      deleteReason: string;
      canPurge: boolean;
      purgeBlockedReasonAr?: string;
      source: 'backend_persisted';
    }> = [];

    for (const appRecord of applications) {
      if (appRecord.softDelete) {
        const purgeGuard = evaluateApplicationPurgeGuard(appRecord);
        items.push({
          id: `app:${appRecord.id}`,
          recordType: 'application',
          recordId: appRecord.id,
          referenceId: appRecord.referenceId,
          displayName: appRecord.fullName,
          subtitleAr: `طلب تأشيرة · ${appRecord.applicantsCount} فرد · ${APP_STATUS_LABELS_AR[appRecord.status] || appRecord.status}`,
          amountEgp: appRecord.totalAmountEgp,
          deletedAtIso: appRecord.softDelete.deletedAtIso,
          deletedByEmail: appRecord.softDelete.deletedByEmail,
          deletedByRole: appRecord.softDelete.deletedByRole,
          deletedByRoleAr:
            STAFF_ROLE_LABELS_AR[appRecord.softDelete.deletedByRole as StaffRole] ||
            appRecord.softDelete.deletedByRole,
          deleteReason: appRecord.softDelete.deleteReason,
          canPurge: purgeGuard.canPurge,
          ...(purgeGuard.blockedReasonAr ? { purgeBlockedReasonAr: purgeGuard.blockedReasonAr } : {}),
          source: 'backend_persisted',
        });
      } else {
        for (const docItem of appRecord.documents || []) {
          if (docItem.softDelete) {
            items.push({
              id: `doc:${docItem.id}`,
              recordType: 'document',
              recordId: docItem.id,
              parentApplicationId: appRecord.id,
              referenceId: appRecord.referenceId,
              displayName: `${docItem.labelAr} — ${appRecord.fullName}`,
              subtitleAr: `مستند مرفق (${docItem.fileName}) · طلب ${appRecord.referenceId}`,
              deletedAtIso: docItem.softDelete.deletedAtIso,
              deletedByEmail: docItem.softDelete.deletedByEmail,
              deletedByRole: docItem.softDelete.deletedByRole,
              deletedByRoleAr:
                STAFF_ROLE_LABELS_AR[docItem.softDelete.deletedByRole as StaffRole] ||
                docItem.softDelete.deletedByRole,
              deleteReason: docItem.softDelete.deleteReason,
              canPurge: true,
              source: 'backend_persisted',
            });
          }
        }
      }
    }

    for (const lead of leads) {
      if (lead.softDelete) {
        items.push({
          id: `lead:${lead.id}`,
          recordType: 'lead',
          recordId: lead.id,
          referenceId: lead.convertedReferenceId,
          displayName: lead.fullName,
          subtitleAr: `عميل محتمل · ${lead.phoneNumber} · ${lead.nationality}`,
          deletedAtIso: lead.softDelete.deletedAtIso,
          deletedByEmail: lead.softDelete.deletedByEmail,
          deletedByRole: lead.softDelete.deletedByRole,
          deletedByRoleAr:
            STAFF_ROLE_LABELS_AR[lead.softDelete.deletedByRole as StaffRole] ||
            lead.softDelete.deletedByRole,
          deleteReason: lead.softDelete.deleteReason,
          canPurge: true,
          source: 'backend_persisted',
        });
      }
    }

    for (const cust of trashedCustomers) {
      const custGuard = evaluateCustomerSoftDeleteGuard({
        phoneNumber: cust.phoneNumber,
        fullName: cust.fullName,
        applications,
      });
      items.push({
        id: `customer:${cust.id}`,
        recordType: 'customer',
        recordId: cust.id,
        referenceId: cust.latestReferenceId,
        displayName: cust.fullName,
        subtitleAr: `ملف عميل · ${cust.phoneNumber} · ${cust.applicationsCount} طلب`,
        amountEgp: cust.totalSpentEgp,
        deletedAtIso: cust.softDelete.deletedAtIso,
        deletedByEmail: cust.softDelete.deletedByEmail,
        deletedByRole: cust.softDelete.deletedByRole,
        deletedByRoleAr:
          STAFF_ROLE_LABELS_AR[cust.softDelete.deletedByRole as StaffRole] ||
          cust.softDelete.deletedByRole,
        deleteReason: cust.softDelete.deleteReason,
        canPurge: custGuard.allowed,
        ...(custGuard.reasonAr ? { purgeBlockedReasonAr: custGuard.reasonAr } : {}),
        source: 'backend_persisted',
      });
    }

    items.sort((a, b) => b.deletedAtIso.localeCompare(a.deletedAtIso));
    res.json({ ok: true, items });
  });

  app.post(
    '/api/admin/trash/soft-delete',
    requireAdminPermission(['softDeleteRecords', 'deleteOrders', 'deleteCustomers']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const body = (req.body || {}) as {
        recordType?: unknown;
        recordId?: unknown;
        parentApplicationId?: unknown;
        reason?: unknown;
        forceSuperAdminCascade?: unknown;
        customerSnapshot?: {
          fullName?: unknown;
          phoneNumber?: unknown;
          nationality?: unknown;
          currentProfession?: unknown;
          applicationsCount?: unknown;
          totalSpentEgp?: unknown;
          latestReferenceId?: unknown;
        };
      };

      const recordType = sanitizePlainText(body.recordType, 24);
      const recordId = sanitizePlainText(body.recordId, 128);
      const parentApplicationId = sanitizePlainText(body.parentApplicationId, 128);
      const reason = sanitizePlainText(body.reason, 300);
      const rolePerms = SERVER_ROLE_PERMISSIONS[session.role];

      if (
        recordType === 'application' &&
        !(rolePerms.deleteOrders || rolePerms.softDeleteRecords)
      ) {
        res.status(403).json({ ok: false, error: 'ليس لديك صلاحية حذف الطلبات.' });
        return;
      }
      if (
        (recordType === 'customer' || recordType === 'lead') &&
        !(rolePerms.deleteCustomers || rolePerms.softDeleteRecords)
      ) {
        res.status(403).json({ ok: false, error: 'ليس لديك صلاحية حذف العملاء.' });
        return;
      }
      if (recordType === 'document' && !rolePerms.softDeleteRecords) {
        res.status(403).json({ ok: false, error: 'ليس لديك صلاحية نقل المستندات لسلة المحذوفات.' });
        return;
      }

      if (reason.length < 4 || !recordId) {
        res.status(400).json({
          ok: false,
          error: 'يجب إدخال سبب واضح لنقل السجل إلى سلة المحذوفات (4 أحرف على الأقل).',
        });
        return;
      }

      const meta: SoftDeleteRecordMeta = {
        deletedAtIso: new Date().toISOString(),
        deletedByEmail: session.email,
        deletedByRole: session.role,
        deleteReason: reason,
      };

      if (recordType === 'application') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const idx = records.findIndex((r) => r.id === recordId);
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'الطلب غير موجود.' };
          }
          const current = records[idx];
          if (current.softDelete) {
            return { errorStatus: 409 as const, error: 'الطلب موجود بالفعل في سلة المحذوفات.' };
          }
          if (
            (current.status === 'visa_issued' || current.payment?.status === 'confirmed') &&
            session.role !== 'super_admin'
          ) {
            return {
              errorStatus: 403 as const,
              error: 'لا يمكن لغير المدير العام أرشفة أو حذف طلب مدفوع أو صدرت تأشيرته.',
            };
          }
          const nextHistory: StoredHistoryEntry[] = [
            {
              id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
              timestampIso: meta.deletedAtIso,
              actorEmail: session.email,
              actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
              actionType: 'soft_delete' as const,
              summaryAr: 'نقل الطلب إلى سلة المحذوفات',
              note: reason,
            },
            ...(current.statusHistory || []),
          ].slice(0, 25);

          records[idx] = {
            ...current,
            softDelete: { ...meta, originalStatus: current.status },
            statusHistory: nextHistory,
          };
          writeApplications(records);
          return { ok: true as const, record: records[idx] };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'soft_delete',
          targetType: 'application',
          targetId: outcome.record.id,
          referenceId: outcome.record.referenceId,
          summaryAr: `نقل الطلب ${outcome.record.referenceId} إلى سلة المحذوفات`,
          note: reason,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'document') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const idx = records.findIndex((r) =>
            parentApplicationId
              ? r.id === parentApplicationId
              : r.documents.some((d) => d.id === recordId)
          );
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'الطلب المرتبط بالمستند غير موجود.' };
          }
          const current = records[idx];
          const docTarget = current.documents.find((d) => d.id === recordId);
          if (!docTarget || docTarget.softDelete) {
            return { errorStatus: 404 as const, error: 'المستند غير موجود أو محذوف بالفعل.' };
          }
          const nextHistory: StoredHistoryEntry[] = [
            {
              id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
              timestampIso: meta.deletedAtIso,
              actorEmail: session.email,
              actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
              actionType: 'soft_delete' as const,
              summaryAr: `نقل ${docTarget.labelAr} إلى سلة المحذوفات`,
              note: reason,
            },
            ...(current.statusHistory || []),
          ].slice(0, 25);

          records[idx] = {
            ...current,
            statusHistory: nextHistory,
            documents: current.documents.map((d) =>
              d.id === recordId
                ? { ...d, softDelete: { ...meta, originalStatus: d.verificationStatus } }
                : d
            ),
          };
          writeApplications(records);
          return { ok: true as const, record: records[idx], labelAr: docTarget.labelAr };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'soft_delete',
          targetType: 'document',
          targetId: recordId,
          referenceId: outcome.record.referenceId,
          summaryAr: `نقل ${outcome.labelAr} (${outcome.record.referenceId}) إلى سلة المحذوفات`,
          note: reason,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'lead') {
        const outcome = await runSerialized('leads', () => {
          const leads = readProgressiveLeads();
          const idx = leads.findIndex((l) => l.id === recordId);
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'العميل المحتمل غير موجود.' };
          }
          if (leads[idx].softDelete) {
            return { errorStatus: 409 as const, error: 'العميل المحتمل موجود بالفعل في السلة.' };
          }
          leads[idx] = {
            ...leads[idx],
            softDelete: { ...meta, originalStatus: leads[idx].status },
          };
          writeProgressiveLeads(leads);
          return { ok: true as const, lead: leads[idx] };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'soft_delete',
          targetType: 'customer',
          targetId: outcome.lead.id,
          summaryAr: `نقل العميل المحتمل «${outcome.lead.fullName}» إلى سلة المحذوفات`,
          note: reason,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'customer') {
        const fullName = sanitizePlainText(body.customerSnapshot?.fullName, 150);
        const phoneNumber = sanitizePlainText(body.customerSnapshot?.phoneNumber, 24);
        if (!fullName || !phoneNumber) {
          res.status(400).json({ ok: false, error: 'بيانات العميل مطلوبة للتحقق قبل الحذف.' });
          return;
        }

        const applications = readApplications();
        const allowSuperCascade =
          session.role === 'super_admin' && body.forceSuperAdminCascade === true;
        if (!allowSuperCascade) {
          const guard = evaluateCustomerSoftDeleteGuard({
            fullName,
            phoneNumber,
            applications,
          });

          if (!guard.allowed) {
            res.status(409).json({
              ok: false,
              error: guard.reasonAr || 'لا يمكن حذف العميل لارتباطه بطلبات نشطة أو مدفوعة.',
              blockingReferenceIds: guard.blockingReferenceIds,
            });
            return;
          }
        }

        await runSerialized('trashed_customers', () => {
          const list = readTrashedCustomers();
          const filtered = list.filter((c) => c.id !== recordId);
          filtered.unshift({
            id: recordId,
            fullName,
            phoneNumber,
            nationality: sanitizePlainText(body.customerSnapshot?.nationality, 80),
            currentProfession: sanitizePlainText(body.customerSnapshot?.currentProfession, 120),
            applicationsCount: Math.max(
              0,
              Number.parseInt(String(body.customerSnapshot?.applicationsCount || '0'), 10) || 0
            ),
            totalSpentEgp: Math.max(
              0,
              Number.parseInt(String(body.customerSnapshot?.totalSpentEgp || '0'), 10) || 0
            ),
            latestReferenceId: sanitizePlainText(body.customerSnapshot?.latestReferenceId, 24) || undefined,
            softDelete: meta,
          });
          writeTrashedCustomers(filtered);
        });

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'soft_delete',
          targetType: 'customer',
          targetId: recordId,
          summaryAr: `نقل ملف العميل «${fullName}» إلى سلة المحذوفات`,
          note: reason,
        });

        res.json({ ok: true });
        return;
      }

      res.status(400).json({ ok: false, error: 'نوع السجل غير مدعوم للحذف الآمن.' });
    }
  );

  app.post(
    '/api/admin/trash/:recordType/:recordId/restore',
    requireAdminPermission('restoreTrash'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const recordType = sanitizePlainText(req.params.recordType, 24);
      const recordId = sanitizePlainText(req.params.recordId, 128);
      const parentApplicationId = sanitizePlainText(req.body?.parentApplicationId, 128);

      if (recordType === 'application') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const idx = records.findIndex((r) => r.id === recordId);
          if (idx === -1 || !records[idx].softDelete) {
            return { errorStatus: 404 as const, error: 'الطلب غير موجود في سلة المحذوفات.' };
          }
          const current = records[idx];
          const restoredStatus = current.softDelete?.originalStatus || current.status;
          const nextHistory: StoredHistoryEntry[] = [
            {
              id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
              timestampIso: new Date().toISOString(),
              actorEmail: session.email,
              actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
              actionType: 'restore_record' as const,
              summaryAr: 'استعادة الطلب من سلة المحذوفات',
            },
            ...(current.statusHistory || []),
          ].slice(0, 25);
          const { softDelete: _sd, ...rest } = current;
          records[idx] = { ...rest, status: restoredStatus, statusHistory: nextHistory };
          writeApplications(records);
          return { ok: true as const, record: records[idx] };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'restore_record',
          targetType: 'application',
          targetId: outcome.record.id,
          referenceId: outcome.record.referenceId,
          summaryAr: `استعادة الطلب ${outcome.record.referenceId} من سلة المحذوفات`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'document') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const idx = records.findIndex((r) =>
            parentApplicationId
              ? r.id === parentApplicationId
              : r.documents.some((d) => d.id === recordId)
          );
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'الطلب المرتبط غير موجود.' };
          }
          const current = records[idx];
          const docTarget = current.documents.find((d) => d.id === recordId && d.softDelete);
          if (!docTarget) {
            return { errorStatus: 404 as const, error: 'المستند غير موجود في سلة المحذوفات.' };
          }
          const nextHistory: StoredHistoryEntry[] = [
            {
              id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
              timestampIso: new Date().toISOString(),
              actorEmail: session.email,
              actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
              actionType: 'restore_record' as const,
              summaryAr: `استعادة ${docTarget.labelAr} من سلة المحذوفات`,
            },
            ...(current.statusHistory || []),
          ].slice(0, 25);
          records[idx] = {
            ...current,
            statusHistory: nextHistory,
            documents: current.documents.map((d) => {
              if (d.id !== recordId) return d;
              const { softDelete: _sd, ...docRest } = d;
              return docRest;
            }),
          };
          writeApplications(records);
          return { ok: true as const, record: records[idx], labelAr: docTarget.labelAr };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'restore_record',
          targetType: 'document',
          targetId: recordId,
          referenceId: outcome.record.referenceId,
          summaryAr: `استعادة ${outcome.labelAr} (${outcome.record.referenceId}) من سلة المحذوفات`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'lead') {
        const outcome = await runSerialized('leads', () => {
          const leads = readProgressiveLeads();
          const idx = leads.findIndex((l) => l.id === recordId && l.softDelete);
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'العميل المحتمل غير موجود في السلة.' };
          }
          const { softDelete: _sd, ...rest } = leads[idx];
          leads[idx] = rest;
          writeProgressiveLeads(leads);
          return { ok: true as const, lead: leads[idx] };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'restore_record',
          targetType: 'customer',
          targetId: outcome.lead.id,
          summaryAr: `استعادة العميل المحتمل «${outcome.lead.fullName}» من سلة المحذوفات`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'customer') {
        const removed = await runSerialized('trashed_customers', () => {
          const list = readTrashedCustomers();
          const target = list.find((c) => c.id === recordId);
          if (!target) return null;
          writeTrashedCustomers(list.filter((c) => c.id !== recordId));
          return target;
        });

        if (!removed) {
          res.status(404).json({ ok: false, error: 'ملف العميل غير موجود في سلة المحذوفات.' });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'restore_record',
          targetType: 'customer',
          targetId: removed.id,
          summaryAr: `استعادة ملف العميل «${removed.fullName}» من سلة المحذوفات`,
        });

        res.json({ ok: true });
        return;
      }

      res.status(400).json({ ok: false, error: 'نوع السجل غير صالح للاستعادة.' });
    }
  );

  app.delete(
    '/api/admin/trash/:recordType/:recordId/purge',
    requireAdminPermission('permanentPurge'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      if (session.role !== 'super_admin') {
        res.status(403).json({
          ok: false,
          error: 'الحذف النهائي الدائم مسموح للمدير العام فقط.',
        });
        return;
      }
      if (req.body?.confirmPermanent !== true) {
        res.status(400).json({
          ok: false,
          error: 'مطلوب تأكيد صريح لتنفيذ الحذف النهائي الذي لا يمكن التراجع عنه.',
        });
        return;
      }

      const recordType = sanitizePlainText(req.params.recordType, 24);
      const recordId = sanitizePlainText(req.params.recordId, 128);
      const parentApplicationId = sanitizePlainText(req.body?.parentApplicationId, 128);
      const rolePerms = SERVER_ROLE_PERMISSIONS[session.role];

      if (recordType === 'application' && !rolePerms.deleteOrders) {
        res.status(403).json({ ok: false, error: 'ليس لديك صلاحية حذف الطلبات نهائياً.' });
        return;
      }
      if ((recordType === 'customer' || recordType === 'lead') && !rolePerms.deleteCustomers) {
        res.status(403).json({ ok: false, error: 'ليس لديك صلاحية حذف العملاء نهائياً.' });
        return;
      }

      if (recordType === 'application') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const target = records.find((r) => r.id === recordId);
          if (!target) {
            return { errorStatus: 404 as const, error: 'الطلب غير موجود.' };
          }
          const guard = evaluateApplicationPurgeGuard(target);
          if (!guard.canPurge) {
            return {
              errorStatus: 409 as const,
              error: guard.blockedReasonAr || 'لا يمكن حذف هذا الطلب نهائياً.',
            };
          }
          writeApplications(records.filter((r) => r.id !== recordId));
          return { ok: true as const, record: target };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        // Remove physical disk files only after record purge succeeds
        for (const docItem of outcome.record.documents || []) {
          if (docItem.storedFileName && SAFE_STORED_FILENAME_REGEX.test(docItem.storedFileName)) {
            try {
              const p = path.resolve(UPLOADS_DIR, path.basename(docItem.storedFileName));
              if (p.startsWith(path.resolve(UPLOADS_DIR) + path.sep) && fs.existsSync(p)) {
                fs.unlinkSync(p);
              }
            } catch {
              // Non-fatal file cleanup error
            }
          }
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'permanent_purge',
          targetType: 'application',
          targetId: outcome.record.id,
          referenceId: outcome.record.referenceId,
          summaryAr: `حذف نهائي دائم للطلب ${outcome.record.referenceId}`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'document') {
        const outcome = await runSerialized('applications', () => {
          const records = readApplications();
          const idx = records.findIndex((r) =>
            parentApplicationId
              ? r.id === parentApplicationId
              : r.documents.some((d) => d.id === recordId)
          );
          if (idx === -1) {
            return { errorStatus: 404 as const, error: 'الطلب المرتبط غير موجود.' };
          }
          const current = records[idx];
          const docTarget = current.documents.find((d) => d.id === recordId && d.softDelete);
          if (!docTarget) {
            return { errorStatus: 404 as const, error: 'المستند غير موجود في سلة المحذوفات.' };
          }
          records[idx] = {
            ...current,
            documents: current.documents.filter((d) => d.id !== recordId),
          };
          writeApplications(records);
          return { ok: true as const, record: records[idx], doc: docTarget };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        if (outcome.doc.storedFileName && SAFE_STORED_FILENAME_REGEX.test(outcome.doc.storedFileName)) {
          try {
            const p = path.resolve(UPLOADS_DIR, path.basename(outcome.doc.storedFileName));
            if (p.startsWith(path.resolve(UPLOADS_DIR) + path.sep) && fs.existsSync(p)) {
              fs.unlinkSync(p);
            }
          } catch {
            // Non-fatal
          }
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'permanent_purge',
          targetType: 'document',
          targetId: recordId,
          referenceId: outcome.record.referenceId,
          summaryAr: `حذف نهائي دائم للمستند ${outcome.doc.labelAr} (${outcome.record.referenceId})`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'lead') {
        const outcome = await runSerialized('leads', () => {
          const leads = readProgressiveLeads();
          const target = leads.find((l) => l.id === recordId && l.softDelete);
          if (!target) {
            return { errorStatus: 404 as const, error: 'العميل المحتمل غير موجود في السلة.' };
          }
          writeProgressiveLeads(leads.filter((l) => l.id !== recordId));
          return { ok: true as const, lead: target };
        });

        if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
          res.status(outcome.errorStatus).json({ ok: false, error: outcome.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'permanent_purge',
          targetType: 'customer',
          targetId: outcome.lead.id,
          summaryAr: `حذف نهائي دائم للعميل المحتمل «${outcome.lead.fullName}»`,
        });

        res.json({ ok: true });
        return;
      }

      if (recordType === 'customer') {
        const applications = readApplications();
        const purged = await runSerialized('trashed_customers', () => {
          const list = readTrashedCustomers();
          const target = list.find((c) => c.id === recordId);
          if (!target) {
            return { errorStatus: 404 as const, error: 'ملف العميل غير موجود في السلة.' };
          }
          const guard = evaluateCustomerSoftDeleteGuard({
            fullName: target.fullName,
            phoneNumber: target.phoneNumber,
            applications,
          });
          if (!guard.allowed) {
            return {
              errorStatus: 409 as const,
              error: guard.reasonAr || 'لا يمكن حذف العميل نهائياً لارتباطه بطلبات نشطة.',
            };
          }
          writeTrashedCustomers(list.filter((c) => c.id !== recordId));
          return { ok: true as const, customer: target };
        });

        if ('errorStatus' in purged && typeof purged.errorStatus === 'number') {
          res.status(purged.errorStatus).json({ ok: false, error: purged.error });
          return;
        }

        await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
          actorEmail: session.email,
          actorRole: session.role,
          actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
          actionType: 'permanent_purge',
          targetType: 'customer',
          targetId: purged.customer.id,
          summaryAr: `حذف نهائي دائم لملف العميل «${purged.customer.fullName}»`,
        });

        res.json({ ok: true });
        return;
      }

      res.status(400).json({ ok: false, error: 'نوع السجل غير مدعوم للحذف النهائي.' });
    }
  );

  app.post(
    '/api/admin/applications/bulk',
    requireAdminPermission(['updateApplicationStatus', 'softDeleteRecords', 'deleteOrders']),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const body = (req.body || {}) as {
        ids?: unknown;
        action?: unknown;
        status?: unknown;
        reason?: unknown;
      };

      const rawIds = Array.isArray(body.ids) ? body.ids : [];
      const ids = Array.from(
        new Set(rawIds.map((v) => sanitizePlainText(v, 128)).filter(Boolean))
      ).slice(0, 50);

      const action = sanitizePlainText(body.action, 24);
      const targetStatus = sanitizePlainText(body.status, 32);
      const reason = sanitizePlainText(body.reason, 300);

      if (ids.length === 0 || (action !== 'status_update' && action !== 'soft_delete')) {
        res.status(400).json({ ok: false, error: 'بيانات الإجراء الجماعي غير مكتملة.' });
        return;
      }

      if (action === 'status_update') {
        if (!SERVER_ROLE_PERMISSIONS[session.role].updateApplicationStatus) {
          res.status(403).json({ ok: false, error: 'ليس لديك صلاحية تحديث حالة الطلبات.' });
          return;
        }
        if (!VALID_APP_STATUSES.has(targetStatus)) {
          res.status(400).json({ ok: false, error: 'الحالة المطلوبة غير صالحة.' });
          return;
        }
        if (
          (targetStatus === 'rejected' || targetStatus === 'additional_info_needed') &&
          reason.length < 4
        ) {
          res.status(400).json({ ok: false, error: 'يرجى كتابة السبب (4 أحرف على الأقل).' });
          return;
        }
      } else {
        if (
          !SERVER_ROLE_PERMISSIONS[session.role].softDeleteRecords &&
          !SERVER_ROLE_PERMISSIONS[session.role].deleteOrders
        ) {
          res.status(403).json({ ok: false, error: 'ليس لديك صلاحية حذف الطلبات أو نقلها لسلة المحذوفات.' });
          return;
        }
        if (reason.length < 4) {
          res.status(400).json({ ok: false, error: 'يرجى كتابة سبب الحذف الآمن (4 أحرف على الأقل).' });
          return;
        }
      }

      const targetSet = new Set(ids);
      const nowIso = new Date().toISOString();

      const outcome = await runSerialized('applications', () => {
        const records = readApplications();
        let updatedCount = 0;
        let skippedCount = 0;

        const nextRecords = records.map((rec) => {
          if (!targetSet.has(rec.id) || rec.softDelete) return rec;
          if (action === 'status_update') {
            if (
              (rec.status === 'visa_issued' || rec.status === 'rejected') &&
              session.role !== 'super_admin'
            ) {
              skippedCount += 1;
              return rec;
            }
            updatedCount += 1;
            const entry: StoredHistoryEntry = {
              id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
              timestampIso: nowIso,
              actorEmail: session.email,
              actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
              actionType: 'status_change',
              summaryAr: `تحديث جماعي للحالة إلى «${APP_STATUS_LABELS_AR[targetStatus] || targetStatus}»`,
              ...(reason ? { note: reason } : {}),
            };
            return {
              ...rec,
              status: targetStatus,
              statusHistory: [entry, ...(rec.statusHistory || [])].slice(0, 25),
            };
          }

          if (
            (rec.status === 'visa_issued' || rec.payment?.status === 'confirmed') &&
            session.role !== 'super_admin'
          ) {
            skippedCount += 1;
            return rec;
          }
          updatedCount += 1;
          const entry: StoredHistoryEntry = {
            id: `hist-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
            timestampIso: nowIso,
            actorEmail: session.email,
            actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
            actionType: 'soft_delete',
            summaryAr: 'نقل جماعي إلى سلة المحذوفات',
            note: reason,
          };
          return {
            ...rec,
            softDelete: {
              deletedAtIso: nowIso,
              deletedByEmail: session.email,
              deletedByRole: session.role,
              deleteReason: reason,
              originalStatus: rec.status,
            },
            statusHistory: [entry, ...(rec.statusHistory || [])].slice(0, 25),
          };
        });

        writeApplications(nextRecords);
        return { updatedCount, skippedCount };
      });

      await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'bulk_action',
        targetType: 'application',
        targetId: `bulk_${ids.length}`,
        summaryAr:
          action === 'status_update'
            ? `تحديث جماعي لحالة ${outcome.updatedCount} طلب إلى «${APP_STATUS_LABELS_AR[targetStatus] || targetStatus}»`
            : `نقل جماعي لـ ${outcome.updatedCount} طلب إلى سلة المحذوفات`,
        ...(reason ? { note: reason } : {}),
      });

      res.json({
        ok: true,
        updatedCount: outcome.updatedCount,
        skippedCount: outcome.skippedCount,
      });
    }
  );

  app.post(
    '/api/admin/staff/revoke-audit',
    requireAdminPermission('manageUsersAndRoles'),
    async (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const revokedEmail = sanitizePlainText(req.body?.email, 160).toLowerCase();
      const revokedRole = sanitizePlainText(req.body?.role, 40);
      if (!revokedEmail || !revokedEmail.includes('@')) {
        res.status(400).json({ ok: false, error: 'بريد الموظف غير صالح.' });
        return;
      }

      const entry = await recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
        actorEmail: session.email,
        actorRole: session.role,
        actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
        actionType: 'staff_revoked',
        targetType: 'staff',
        targetId: revokedEmail,
        summaryAr: `سحب صلاحيات الموظف (${revokedEmail}) مع الاحتفاظ الكامل بسجلاته التاريخية`,
        ...(revokedRole ? { note: `الدور السابق: ${revokedRole}` } : {}),
      });

      res.status(201).json({ ok: true, entry });
    }
  );

  app.get('/api/admin/documents/:storedFileName', requireAdminPermission('viewApplications'), (req, res) => {
    const session = (req as AdminRequest).adminSession!;
    const safeName = path.basename(String(req.params.storedFileName || ''));
    if (!safeName || !SAFE_STORED_FILENAME_REGEX.test(safeName)) {
      res.status(400).end();
      return;
    }
    const uploadsRoot = path.resolve(UPLOADS_DIR);
    const fullPath = path.resolve(uploadsRoot, safeName);
    if (!fullPath.startsWith(uploadsRoot + path.sep)) {
      res.status(400).end();
      return;
    }
    if (!fs.existsSync(fullPath)) {
      res.status(404).end();
      return;
    }
    void recordAuditLogSerialized(AUDIT_LOGS_DB_PATH, {
      actorEmail: session.email,
      actorRole: session.role,
      actorRoleAr: STAFF_ROLE_LABELS_AR[session.role],
      actionType: 'document_viewed',
      targetType: 'document',
      targetId: safeName,
      summaryAr: `معاينة نسخة مستند محمي (${safeName.slice(0, 28)})`,
    });
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; sandbox"
    );
    res.setHeader('Content-Disposition', 'attachment');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(fullPath);
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: 'المسار البرمجي المطلوب غير موجود.',
    });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
      res.status(400).json({
        ok: false,
        error: 'صيغة البيانات المرسلة غير صالحة.',
      });
      return;
    }
    if (req.path.startsWith('/api/')) {
      console.error('[API Error]', err instanceof Error ? err.message : 'Unexpected server error');
      if (!res.headersSent) {
        res.status(500).json({
          ok: false,
          error: 'حدث خطأ غير متوقع أثناء معالجة الطلب. يرجى المحاولة مرة أخرى.',
        });
      }
      return;
    }
    next(err);
  });

  const distPath = path.join(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distPath, 'index.html'));
  let viteMiddlewareAttached = false;

  if (process.env.NODE_ENV !== 'production') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true, fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**'] } },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      viteMiddlewareAttached = true;
    } catch (err) {
      if (!hasDistBuild) {
        throw err;
      }
      console.warn('Vite dev middleware unavailable; serving production dist/ build.');
    }
  }

  if (!viteMiddlewareAttached) {
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '7d',
        immutable: true,
      })
    );
    app.use(express.static(distPath, { index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nashka Visa Platform server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
