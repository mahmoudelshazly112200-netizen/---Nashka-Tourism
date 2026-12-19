# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Visual PII & Unapproved Fee Exposure | `public/assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp` | Binary asset | The hero visa card image left a scannable QR code, two readable MRZ identity lines, and an `$81` fee value unmasked at the bottom of the graphic. | High | Fixed | Blurred and frosted out the exact `$81`, QR code, and MRZ regions in place while preserving the `1149×1368` layout asset. |
| Raw User Email & UID Logging | `src/firebase.ts` | 63–91 | `handleFirestoreError` included raw Firebase user email addresses, full `uid`, and `providerData` emails in `console.error` and thrown error JSON. | Medium | Fixed | Added `redactEmailForLog`, truncated `uid`, and removed `email` from `providerInfo` while keeping the JSON structure intact. |
| Sensitive Cache Persistence on Admin & Tracking Routes | `server.ts` | 1246–1250, 1982 | `/api/admin/*` endpoints (applications, leads, audit logs, trash, session) and `/api/applications/track` returned applicant PII without `Cache-Control: no-store`. | Medium | Fixed | Enforced `Cache-Control: no-store` via `/api/admin` middleware and inside `GET /api/applications/track`. |
| Untrusted Client Filename Extension Fallback | `server.ts` | 845–849 | `multer` disk storage fell back to sanitized `path.extname(file.originalname)` if `MIME_TO_EXT` missed, letting client-provided extensions touch disk prior to magic-byte inspection. | Low | Fixed | Restricted stored extensions strictly to `MIME_TO_EXT[file.mimetype] || '.bin'`. |
| Unreferenced Mockups Exposed in Public Bundle | `public/assets/` & `public/assets/aistudio/` | Static assets | 17 unreferenced legacy UI mockups and tokens (including outdated `4,500` and `9,500` EGP screenshots) were copied into `dist/` and publicly reachable. | Medium | Fixed | Verified zero active references in code/tests and deleted all 17 orphaned files. |
| Broken Favicon & Social Image References | `index.html`, `src/components/ui/NashkaLogo.tsx` | 75–102, 66 | `<link rel="icon">`, `og:image`, `twitter:image`, and `NashkaLogo` (`mark`) pointed to missing `PROFILE_PICTURE-18` / `PROFILE_PICTURE-19` files (404), and Schema.org lacked `logo`/`image` + `canonical`. | Low | Fixed | Created `/public/assets/nashka-mark.png` (`512×512`) and `/public/assets/nashka-og-card.jpg` (`1200×630`), updated all references, and added `canonical`, `og:url`, and Schema.org `logo`/`image`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin Authentication & RBAC | `server.ts`, `src/utils/adminRoles.ts` | Server validates Firebase ID tokens (`verifyFirebaseBearerToken`), enforces bootstrapped super-admin/staff records and per-action permissions (`SERVER_ROLE_PERMISSIONS`), and returns `401`/`403` before route handlers run. |
| Document Download Confinement | `server.ts` | `/api/admin/documents/:storedFileName` enforces `requireAdminPermission`, `SAFE_STORED_FILENAME_REGEX`, `path.basename`, `path.resolve` directory confinement, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: sandbox`. |
| Uploaded File Integrity | `server.ts` | Enforces 10 MB limits, allowlisted MIME types, honeypot checks, and server-side `verifyFileMagicBytes` (JPEG/PNG/WEBP/PDF signatures) with automatic cleanup on failure. |
| Meta CAPI Domain Isolation & Atomic Deduplication | `server.ts`, `src/utils/metaCapi.ts` | Keeps Pixel `571071882231100` on Graph API `v25.0`, stores secrets in server `process.env`, uses SQLite (`capi_event_dispatches`) atomic locks for deduplication/retry, blocks browser-forged `QualifiedLead`/`Purchase`, and blocks non-production origins when running in live production mode (`META_TEST_EVENT_CODE` unset). |
| Production Dependency Check | `package.json`, `package-lock.json` | Read-only `npm audit --omit=dev` reported 0 critical/low/moderate advisories and 2 transitive high advisories inside `@grpc/grpc-js` (via `@firebase/firestore`), flagged for future Firebase SDK upgrade coordination. |

---

## PoC Verification

### Unmasked QR Code, MRZ Identity Lines, and `$81` Fee in Hero Asset
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive PII and Conflicting Pricing Exposure in Public Media |
| Impact | High |
| Affected File | `public/assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp` |
| Test Scenario | Direct HTTP `GET /assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp` followed by visual inspection at full resolution (`1149×1368`). |

#### How It Was Fixed
Targeted pixel regions covering `$81` (`82×32+707+792` & `26×32+782+792`), the QR code (`88×84+721+1071`), and both bottom MRZ lines (`544×58+500+1151`) were pixelated/blurred and frosted in place while keeping dimensions and aspect ratio intact.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Browser or external scraper fetches `/assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp`. | HTTP `200` (`image/webp`, `1149×1368`) |
| 2 | Image pixels in the Visa Fees value, QR square, and MRZ band render from the updated WebP file. | Data is non-recoverable frosted blur |
| 3 | Visual inspection via `view_file` confirms card framing and Arabic/English labels remain crisp. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither machine scanners nor human viewers can extract passport/name/QR data or conflicting foreign fee amounts from the hero image.

---

### Raw User Email Exposure in Firestore Error Telemetry
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive User PII in Error Logs & Thrown Exceptions |
| Impact | Medium |
| Affected File | `src/firebase.ts:63-91` |
| Test Scenario | Simulated `handleFirestoreError(new Error('permission-denied'), OperationType.CREATE, 'applications/test')` with a signed-in user record (`admin@example.com`, UID `abcdef123456`). |

#### How It Was Fixed
Added `redactEmailForLog` to mask the local part of emails (`a***@example.com`), truncated `userId` to the first 6 characters plus ellipsis, and dropped `provider.email` from `providerInfo`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | A Firestore operation fails and calls `handleFirestoreError(...)`. | Enters handler at `src/firebase.ts:71` |
| 2 | `redactEmailForLog(auth.currentUser?.email)` and UID truncation build `errInfo.authInfo`. | Raw email and full UID replaced with masked values |
| 3 | `console.error` logs and `Error` throws serialized `errInfo` JSON. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Diagnostic context (`operationType`, `path`, `error`) remains intact for troubleshooting without leaking full email addresses or UIDs.

---

### Missing `Cache-Control: no-store` on Admin and Customer Tracking Endpoints
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Response Caching Risk |
| Impact | Medium |
| Affected File | `server.ts:1246-1250`, `server.ts:1982` |
| Test Scenario | Live `GET /api/admin/applications` (unauthenticated & forged bearer token) and `GET /api/applications/track?referenceId=<id>&phone=01012345678` against `http://127.0.0.1:3000`. |

#### How It Was Fixed
Added `/api/admin` middleware setting `Cache-Control: no-store` across every admin route and added `res.setHeader('Cache-Control', 'no-store')` before `res.json` in `GET /api/applications/track`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends `GET /api/admin/applications` or `GET /api/applications/track`. | Enters route / middleware |
| 2 | `server.ts:1247` / `server.ts:1982` sets `Cache-Control: no-store`; unauthenticated `/api/admin/applications` stops at `requireAdminPermission` with `401` (or `403` for invalid token). | Header present on all responses |
| 3 | Live `fetch` checks recorded `cache-control: no-store`, `401` (no auth), `403` (forged token), and `200` (valid track). | **Handled Safely** |

#### Conclusion
**Fix Verified** - Admin records and customer tracking PII are explicitly marked non-cacheable by browsers and intermediary caches.

---

### Spoofed File Upload Extension & Magic Bytes Rejection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted File Upload Content & Client Extension Trust |
| Impact | Low |
| Affected File | `server.ts:845-849`, `server.ts:1695-1710` |
| Test Scenario | Live multipart `POST /api/applications` attaching `evil.jpg` (`image/jpeg` MIME header) containing `<script>alert(1)</script>` payload instead of JPEG magic bytes. |

#### How It Was Fixed
`multer` disk storage now ignores client `file.originalname` extensions (`MIME_TO_EXT[file.mimetype] || '.bin'`), and the application route runs `verifyFileMagicBytes` and deletes temp files on mismatch.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Multipart payload reaches `POST /api/applications`. | Temp file written using `MIME_TO_EXT` only |
| 2 | `verifyFileMagicBytes` inspects file header bytes against `0xFF 0xD8 0xFF`. | Signature mismatch detected |
| 3 | `cleanupUploadedFiles` unlinks temp files and server returns HTTP `400`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Forged non-image payloads cannot bypass upload validation or execute from disk.
