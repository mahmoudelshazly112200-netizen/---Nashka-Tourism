# Security Summary

**Reviewed Files**: 30+ (server routes, helper services, database rules, frontend forms/admin views, and configuration files)
**Issues Resolved (This Review)**: 8
**Prior Issues Retained & Verified**: 6

### Issues Resolved (Comprehensive Code Review)
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Near-Duplicate Submission Replay | `server.ts` | 1915–2010 | Submitting matching name, phone, travel date, and traveler count within two minutes (without a submission ID) replaced the original applicant's receipt token and returned their full record, allowing an unauthorized rollback. | High | Fixed | Removed token rotation and record disclosure on unauthenticated near-duplicate matches; the server now returns a polite `409` message guiding visitors to the tracking page. |
| Public Deep Health Check Exposure | `server.ts`, `src/services/applicationService.ts`, `src/pages/Admin/components/IntegrationsTab.tsx` | 1433–1468, 1790–1803, 87–95 | `GET /api/health?deep=1` had no login check or rate limit, letting anyone trigger repeated outbound checks to the database, auth keys, and Meta API while viewing internal service diagnostics. | High | Fixed | Added rate limiting and required a verified admin token before running deep checks or returning detailed diagnostics; anonymous requests receive only `{ ok: true, checkedAtIso }`. The admin panel now passes the signed-in admin token. |
| Unbound Cloud Attachment Creation | `firestore.rules` | 938–943 | Anyone could create attachment documents (`applications/{id}/attachments/{docType}`) up to 820KB for arbitrary IDs without proving a matching application was being created at the same time. | High | Fixed | Bound attachment creation strictly to the same batch that creates the parent application (`!exists` before and `existsAfter` after), passed rules lint with zero errors, and deployed the updated rules. |
| Proxy Trust & Rate-Limit IP Spoofing | `server.ts` | 645–647, 1353 | Using `trust proxy: true` and reading the first value in `X-Forwarded-For` let callers spoof arbitrary IP addresses and bypass rate limits on submission, tracking, and admin endpoints. | Medium | Fixed | Restricted `trust proxy` to `1` trusted hop and updated `extractRequestClientIp` to rely on Express's validated `req.ip` fallback. |
| Unvalidated Host & Protocol in SEO Routes | `server.ts` | 1143–1189 | `/robots.txt` and `/sitemap.xml` interpolated `Host`, `X-Forwarded-Host`, and `X-Forwarded-Proto` directly into generated links without checking for safe hostnames or protocols. | Medium | Fixed | Added `isSafeOriginHost` validation, prioritized validated `SITE_URL`/`APP_URL` environment settings, and restricted protocols strictly to `http` or `https`. |
| Audit Event Role Bypass | `server.ts` | 3252–3291 | `POST /api/admin/audit-logs/event` only checked `viewApplications`, allowing lower-privilege staff accounts to log sensitive event types such as staff revocations or permanent deletions. | Medium | Fixed | Mapped each allowed audit event type to its matching role permission and returned `403` when a user attempts to log an event outside their permissions. |
| Outbound Webhook Redirect & IPv6-Mapped Guard | `server/makeWhatsapp.ts` | 56–71, 271–277 | The webhook URL check blocked standard private addresses but missed IPv4-mapped IPv6 forms (`::ffff:...`), and `fetch` followed HTTP redirects automatically. | Medium | Fixed | Extended `isPrivateOrLoopbackHost` to inspect dotted-quad and hex IPv4-mapped IPv6 addresses and set `redirect: 'error'` on outbound Make.com requests. |
| Outdated Firestore Transport Dependency & CSV Prefix Check | `package.json`, `src/utils/csvExport.ts` | 20, 3 | `@firebase/firestore` `4.20.0` pulled in an older `@grpc/grpc-js` (`1.13.5`) with a certificate-validation advisory. CSV export checked leading formula characters but not leading spaces or pipe prefixes. | High / Low | Fixed | Upgraded `@firebase/firestore` to `4.21.0` (updating `@grpc/grpc-js` in `node_modules` to `1.14.7`) and broadened the CSV formula guard to `/^[\s]*[=+\-@|\t]/`. |
| Direct Admin Document Download Header | `server.ts` | 4352 | `/api/admin/documents/:storedFileName` served files with `Content-Disposition: inline` even though the viewer loads files via blob fetch. | Low | Fixed | Switched the header to `Content-Disposition: attachment` alongside `nosniff`, `private, no-store`, and a sandboxed content policy. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin Authentication & RBAC | `server.ts`, `firestore.rules` | Verifies Firebase RS256 ID tokens against Google public keys, enforces `email_verified`, checks `staffDirectory` roles, protects static admin token checks with SHA-256 constant-time comparison, and applies role checks on every admin route. |
| Passport Reading & Local Ledger | `server.ts` | Local passport reading is disabled by default (`NASHKA_LOCAL_OCR`), runs without a shell using fixed arguments and strict file-header checks, and zeroes memory buffers afterward. The operations ledger and customer vault encrypt records with AES-256-GCM and per-record authenticated data. |
| File Upload Validation & Confinement | `server.ts` | Enforces 10 MB limits, allowlisted MIME types, safe server-generated filenames (`MIME_TO_EXT`), magic-byte signature verification, automatic cleanup on failure, and `path.resolve` + separator confinement checks. |
| Meta Conversions API Isolation | `server/metaCapi.ts`, `src/tracking/domainPolicy.ts` | Keeps tokens strictly in server environment variables, hashes user identifiers with SHA-256, blocks browser-originated `Purchase` and `QualifiedLead` events, uses SQLite atomic locking for deduplication, and isolates non-production domains unless a server test code is set. |
| Frontend Safety & Consent | `index.html`, `src/tracking/*`, `src/pages/Admin/*` | Defaults analytics and marketing consent to denied, restricts GTM/chat widget loading to the live production domain outside iframes, opens external WhatsApp links with `noopener,noreferrer`, avoids raw HTML injection, and redacts user emails/UIDs from Firestore error logs. |

---

## PoC Verification

### Near-Duplicate Application Token Rotation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Duplicate Submission Account & Receipt Handling |
| Impact | High |
| Affected File | `server.ts:1915–2010` |
| Test Scenario | Sending a second `POST /api/applications` request with matching name, phone, travel date, and traveler count without a `clientSubmissionId` within 120 seconds. |

#### How It Was Fixed
The near-duplicate branch now returns `duplicate_conflict` (`HTTP 409`) without modifying `receiptTokenHash` or returning the existing application data.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | A duplicate submission without `clientSubmissionId` hits `POST /api/applications`. | Enters the near-duplicate check at `server.ts:1918` |
| 2 | `findRecentNearDuplicate` matches an application created within two minutes. | Returns `{ kind: 'duplicate_conflict' }` |
| 3 | Uploaded temp files are deleted and the client receives HTTP `409` with no token or record data. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Repeat submissions without possession of a submission ID cannot rotate another applicant's receipt token or trigger a rollback deletion.

---

### Unauthenticated Deep Health Diagnostics
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication & Rate Limit on Diagnostics Route |
| Impact | High |
| Affected File | `server.ts:1433–1468` |
| Test Scenario | Sending repeated anonymous `GET /api/health?deep=1` requests. |

#### How It Was Fixed
`/api/health` is now wrapped with `healthRateLimit` and requires a valid admin Bearer token (or configured static admin token) before performing outbound Firestore, Google key, or Meta API probes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Anonymous caller requests `GET /api/health?deep=1`. | Passes through `healthRateLimit` |
| 2 | Server finds no valid admin token. | Skips all outbound checks and internal status fields |
| 3 | Response returns only `{ ok: true, checkedAtIso }` with `Cache-Control: no-store`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Anonymous traffic cannot trigger external API probes or read internal configuration status, while signed-in admins retain full diagnostics in the Integrations tab.

---

### Unbound Cloud Attachment Creation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Parent-Document Binding in Database Rules |
| Impact | High |
| Affected File | `firestore.rules:938–943` |
| Test Scenario | Unauthenticated write directly to `/applications/<randomId>/attachments/passport` without creating the parent application document. |

#### How It Was Fixed
Added `!exists` and `existsAfter` parent-document assertions inside the `attachments` `create` rule, verified with `eslint firestore.rules`, and deployed the updated rules.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated client attempts to create an orphaned attachment document. | Evaluated by `firestore.rules:938` |
| 2 | `existsAfter(/databases/$(database)/documents/applications/$(applicationId))` evaluates to `false`. | Write is denied |
| 3 | Legitimate form submission creates parent application and attachments inside one atomic `writeBatch`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Orphaned attachment spam is blocked while normal visa submissions continue to succeed atomically.

---

### Audit Log Event Permission Check
#### Summary
| Field | Value |
|---|---|
| Issue Type | Overly Broad Role Check on Audit Event Endpoint |
| Impact | Medium |
| Affected File | `server.ts:3252–3291` |
| Test Scenario | Lower-privilege staff role (such as `document_reviewer`) calling `POST /api/admin/audit-logs/event` with `actionType: 'staff_revoked'`. |

#### How It Was Fixed
Replaced the shared `allowlist` set with `auditActionPermissions`, requiring at least one matching role permission for each event type before writing to the audit log.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Signed-in `document_reviewer` sends `actionType: 'staff_revoked'`. | Checked against `auditActionPermissions['staff_revoked']` |
| 2 | `manageUsersAndRoles` is `false` for that role. | Request rejected at `server.ts:3284` |
| 3 | Server responds with HTTP `403` without writing to `audit_logs.json`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Staff members can only record audit events that match actions their role is authorized to perform.
