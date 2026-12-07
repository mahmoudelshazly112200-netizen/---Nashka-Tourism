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
  isSupportedCapiEvent,
  sanitizeServerCustomData,
} from './server/metaCapi.ts';
import {
  dispatchOrderWhatsappConfirmation,
  isMakeWhatsappConfigured,
  type WhatsappConfirmationRecord,
} from './server/makeWhatsapp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const PRICE_PER_PERSON_EGP = 9500;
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

type StaffRole =
  | 'super_admin'
  | 'visa_operations_manager'
  | 'document_reviewer'
  | 'customer_support';

type AdminPermissionKey =
  | 'viewApplications'
  | 'updateApplicationStatus'
  | 'reviewDocuments'
  | 'manageCustomers'
  | 'managePayments'
  | 'manageUsersAndRoles';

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
  ready_for_processing: 'جاهز للتنفيذ',
  visa_issued: 'صدرت التأشيرة',
  rejected: 'مرفوض / مغلق',
};

const SERVER_ROLE_PERMISSIONS: Record<StaffRole, Record<AdminPermissionKey, boolean>> = {
  super_admin: {
    viewApplications: true,
    updateApplicationStatus: true,
    reviewDocuments: true,
    manageCustomers: true,
    managePayments: true,
    manageUsersAndRoles: true,
  },
  visa_operations_manager: {
    viewApplications: true,
    updateApplicationStatus: true,
    reviewDocuments: true,
    manageCustomers: true,
    managePayments: true,
    manageUsersAndRoles: false,
  },
  document_reviewer: {
    viewApplications: true,
    updateApplicationStatus: false,
    reviewDocuments: true,
    manageCustomers: false,
    managePayments: false,
    manageUsersAndRoles: false,
  },
  customer_support: {
    viewApplications: true,
    updateApplicationStatus: false,
    reviewDocuments: false,
    manageCustomers: true,
    managePayments: false,
    manageUsersAndRoles: false,
  },
};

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

    for (const jsonFile of ['applications.json', 'leads.json']) {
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
}

interface StoredHistoryEntry {
  id: string;
  timestampIso: string;
  actorEmail: string;
  actorRoleAr: string;
  actionType: 'status_change' | 'document_review' | 'note_update' | 'whatsapp_notification';
  summaryAr: string;
  note?: string;
}

interface StoredAttributionMetadata {
  firstTouch?: Record<string, string>;
  lastTouch?: Record<string, string>;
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
  status: string;
  documents: StoredDocumentItem[];
  statusHistory?: StoredHistoryEntry[];
  whatsappConfirmation?: WhatsappConfirmationRecord;
  createdAt: string;
  source: 'backend_persisted';
  attribution?: StoredAttributionMetadata;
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

function normalizeDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

const ALLOWED_ATTRIBUTION_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'landingPath',
  'referrerHost',
  'capturedAtIso',
]);

function sanitizeStoredTouch(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_ATTRIBUTION_KEYS.has(k) || typeof v !== 'string') continue;
    const cleaned = v.trim().slice(0, 120);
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
      if (!rawInput.trim() || rawInput.length > 4096) return undefined;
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

function generateUniqueReferenceId(existing: StoredApplicationRecord[]): string {
  const existingIds = new Set(existing.map((r) => r.referenceId));
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 20; attempt++) {
    const num = crypto.randomInt(100000, 999999);
    const candidate = `NSK-${year}-${num}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `NSK-${year}-${Date.now().toString().slice(-6)}`;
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
    const safeExt =
      MIME_TO_EXT[file.mimetype] ||
      path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') ||
      '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${safeExt}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 2,
    fields: 15,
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
      createdAt: fields.createdAtIso?.stringValue || new Date().toISOString(),
      source: 'backend_persisted',
    };
  } catch {
    return null;
  }
}

function resolvePublicOrigin(req: Request): string {
  const explicitSiteUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (explicitSiteUrl) {
    return explicitSiteUrl;
  }
  const host = (req.get('x-forwarded-host') || req.get('host') || '').trim();
  if (host) {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim();
    const proto = forwardedProto || req.protocol || 'https';
    return `${proto}://${host}`;
  }
  const fallbackAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (fallbackAppUrl) {
    return fallbackAppUrl;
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

async function startServer(): Promise<void> {
  ensureStorageReady();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (
      req.path === '/admin' ||
      req.path.startsWith('/admin/') ||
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
  const trackRateLimit = createRateLimiter(25, 15 * 60 * 1000);
  const eventsRateLimit = createRateLimiter(120, 15 * 60 * 1000);
  const adminRateLimit = createRateLimiter(120, 15 * 60 * 1000);

  app.use('/api/admin', adminRateLimit);

  app.get('/api/health', async (req, res) => {
    const deepCheck = req.query.deep === '1';
    const checkedAtIso = new Date().toISOString();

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
      tracking: getServerTrackingHealth(),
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

    const sanitizedCustomData = sanitizeServerCustomData(
      body.customData && typeof body.customData === 'object'
        ? (body.customData as Record<string, unknown>)
        : undefined
    );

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
      const verifiedRecord = records.find((item) => item.referenceId.toUpperCase() === refId);
      if (!verifiedRecord) {
        res.status(404).json({
          ok: false,
          error: 'Conversion referenceId is not verified on server.',
        });
        return;
      }

      // Enforce authoritative server-side conversion monetary amount & item count
      sanitizedCustomData.value = verifiedRecord.totalAmountEgp;
      sanitizedCustomData.currency = 'EGP';
      sanitizedCustomData.num_items = verifiedRecord.applicantsCount;
    }

    const forwardedFor = String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim();
    const clientIp = forwardedFor || req.ip || req.socket.remoteAddress || undefined;
    const clientUserAgent = String(req.headers['user-agent'] || '').trim() || undefined;

    const result = await dispatchMetaCapiEvent({
      eventName,
      eventId,
      eventSourceUrl,
      clientIpAddress: clientIp,
      clientUserAgent,
      fbp: typeof body.fbp === 'string' ? body.fbp : undefined,
      fbc: typeof body.fbc === 'string' ? body.fbc : undefined,
      customData: sanitizedCustomData,
      testEventCode: typeof body.testEventCode === 'string' ? body.testEventCode : undefined,
    });

    res.status(200).json({
      ok: true,
      eventName,
      eventId,
      ...result,
    });
  });

  app.post('/api/leads/progressive', leadsRateLimit, (req, res) => {
    const body = (req.body || {}) as {
      leadSessionId?: unknown;
      fullName?: unknown;
      phoneNumber?: unknown;
      nationality?: unknown;
      currentProfession?: unknown;
      attribution?: unknown;
    };

    const leadSessionId = String(body.leadSessionId || '').trim();
    const fullName = String(body.fullName || '').trim();
    const phoneNumber = String(body.phoneNumber || '').trim();
    const nationality = String(body.nationality || '').trim();
    const currentProfession = String(body.currentProfession || '').trim();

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

      res.status(200).json({
        ok: true,
        leadId: updatedLead.id,
        status: updatedLead.status,
      });
      return;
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

    res.status(201).json({
      ok: true,
      leadId: newLead.id,
      status: newLead.status,
    });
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

      const fullName = String(req.body.fullName || '').trim();
      const phoneNumber = String(req.body.phoneNumber || '').trim();
      const nationality = String(req.body.nationality || '').trim();
      const currentProfession = String(req.body.currentProfession || '').trim();
      const expectedTravelDate = String(req.body.expectedTravelDate || '').trim();
      const applicantsCount = Number.parseInt(String(req.body.applicantsCount || '1'), 10);
      const bankStatementStatus = String(req.body.bankStatementStatus || '').trim();
      const explanatoryNotes = String(req.body.explanatoryNotes || '').trim();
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

      const existingRecords = readApplications();
      const referenceId = generateUniqueReferenceId(existingRecords);
      const nowIso = new Date().toISOString();
      const totalAmountEgp = applicantsCount * PRICE_PER_PERSON_EGP;
      const recordUuid = crypto.randomUUID();

      const optionalAttribution = parseOptionalAttribution(req.body.attribution);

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
        ...(optionalAttribution ? { attribution: optionalAttribution } : {}),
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

      const progressiveLeadSessionId = String(req.body.progressiveLeadSessionId || '').trim();
      if (/^[a-zA-Z0-9_-]{8,80}$/.test(progressiveLeadSessionId)) {
        const leads = readProgressiveLeads();
        const leadIdx = leads.findIndex((item) => item.leadSessionId === progressiveLeadSessionId);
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
      }

      // Trigger automatic Make.com WhatsApp order confirmation once on saved order (non-blocking if Make fails)
      const whatsappConfirmation = await dispatchOrderWhatsappConfirmation(newRecord, {
        previousAttempts: 0,
      });

      const persistedRecord: StoredApplicationRecord = {
        ...newRecord,
        whatsappConfirmation,
      };
      const refreshedRecords = readApplications();
      const targetIdx = refreshedRecords.findIndex((r) => r.id === newRecord.id);
      if (targetIdx !== -1) {
        refreshedRecords[targetIdx] = persistedRecord;
        writeApplications(refreshedRecords);
      }

      res.status(201).json({
        ok: true,
        referenceId: persistedRecord.referenceId,
        createdAt: persistedRecord.createdAt,
        totalAmountEgp: persistedRecord.totalAmountEgp,
        application: persistedRecord,
      });
    }
  );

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
        documents: match.documents.map((d) => ({
          type: d.type,
          labelAr: d.labelAr,
          verificationStatus: d.verificationStatus,
          ...(d.replacementReason ? { replacementReason: d.replacementReason } : {}),
        })),
      },
    });
  });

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
    const records = readApplications();
    res.json({
      ok: true,
      applications: records,
    });
  });

  app.get('/api/admin/leads', requireAdminPermission('manageCustomers'), (_req, res) => {
    const leads = readProgressiveLeads();
    res.json({
      ok: true,
      leads,
    });
  });

  app.patch(
    '/api/admin/applications/:id/status',
    requireAdminPermission('updateApplicationStatus'),
    (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id } = req.params;
      const status = String(req.body.status || '');
      const note = typeof req.body.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
      if (!VALID_APP_STATUSES.has(status)) {
        res.status(400).json({ ok: false, error: 'حالة الطلب غير صالحة.' });
        return;
      }

      const records = readApplications();
      const idx = records.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
        return;
      }

      const current = records[idx];
      if (
        (current.status === 'visa_issued' || current.status === 'rejected') &&
        session.role !== 'super_admin'
      ) {
        res.status(403).json({
          ok: false,
          error: 'تقتصر إعادة فتح أو تعديل الطلبات المغلقة على المدير العام فقط.',
        });
        return;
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
      res.json({ ok: true, application: records[idx] });
    }
  );

  app.patch(
    '/api/admin/applications/:id/documents/:docId',
    requireAdminPermission('reviewDocuments'),
    (req, res) => {
      const session = (req as AdminRequest).adminSession!;
      const { id, docId } = req.params;
      const verificationStatus = String(req.body.verificationStatus || '');
      const replacementReason =
        typeof req.body.replacementReason === 'string'
          ? req.body.replacementReason.trim().slice(0, 300)
          : '';

      if (!VALID_DOC_STATUSES.has(verificationStatus)) {
        res.status(400).json({ ok: false, error: 'حالة المستند غير صالحة.' });
        return;
      }

      if (verificationStatus === 'replacement_required' && !replacementReason) {
        res.status(400).json({
          ok: false,
          error: 'يرجى توضيح سبب طلب استبدال المستند.',
        });
        return;
      }

      const records = readApplications();
      const idx = records.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
        return;
      }

      const current = records[idx];
      const targetDoc = current.documents.find((d) => d.id === docId);
      if (!targetDoc) {
        res.status(404).json({ ok: false, error: 'المستند غير موجود.' });
        return;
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
      res.json({ ok: true, application: records[idx] });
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

      const records = readApplications();
      let idx = records.findIndex((r) => r.id === id);
      let current: StoredApplicationRecord | null = idx !== -1 ? records[idx] : null;

      if (!current && bearerToken && session.uid !== 'static_admin') {
        current = await fetchStoredApplicationFromFirestore(id, bearerToken);
      }

      if (!current) {
        res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
        return;
      }

      // Single-send idempotency guarantee: never send a second confirmation if already sent
      if (current.whatsappConfirmation?.status === 'sent') {
        res.json({
          ok: true,
          alreadySent: true,
          whatsappConfirmation: current.whatsappConfirmation,
          statusHistory: current.statusHistory || [],
          application: current,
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

      const nextHistory = [historyEntry, ...(current.statusHistory || [])].slice(0, 20);
      const updatedRecord: StoredApplicationRecord = {
        ...current,
        whatsappConfirmation: nextConfirmation,
        statusHistory: nextHistory,
      };

      if (idx !== -1) {
        records[idx] = updatedRecord;
        writeApplications(records);
      } else {
        writeApplications([updatedRecord, ...records]);
      }

      res.json({
        ok: true,
        alreadySent: false,
        whatsappConfirmation: nextConfirmation,
        statusHistory: nextHistory,
        application: updatedRecord,
      });
    }
  );

  app.get('/api/admin/documents/:storedFileName', requireAdminPermission('viewApplications'), (req, res) => {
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
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; sandbox"
    );
    res.setHeader('Content-Disposition', 'inline');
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
        server: { middlewareMode: true },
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
