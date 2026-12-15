# Security Design
# Interview Tracking System

| Field | Value |
|---|---|
| Document | Security Design & Risk Register |
| Version | 1.0 (Draft for sign-off) |
| Date | 2026-12-15 |
| Inputs | `SRS.md`, `MOD-01`…`MOD-11`, `ARCHITECTURE.md`, `DATABASE-SCHEMA.md`, `API-CONTRACTS.md` |
| Companion | `AI-INTEGRATION-DESIGN.md` |
| Status | Design only — no implementation |

> Requirements marked **Approved** trace to SRS IDs. Controls marked **Proposed** are security recommendations that need sign-off; they do not change business behaviour. Undecided values stay **TBD (OI-xx)**. New open items: OI-72 to OI-74.

---

## 1. Specification Review Summary

Security-relevant facts from the approved specifications:

| # | Fact | Source | Security consequence |
|---|---|---|---|
| F-1 | Three roles, one role per user; no Admin | D-1, D-4, BR-01/02 | TA is the most privileged role — it creates all accounts, including other TAs |
| F-2 | Email + password only | D-2 | Password security and brute-force protection are critical; no SSO/MFA approved |
| F-3 | Interviewer sees only own interviews | D-3, NFR-03 | Object-level authorisation (IDOR prevention) required |
| F-4 | Mandatory candidate photo at check-in | D-15, BR-09 | Highest-sensitivity personal data in the system |
| F-5 | Resume upload | D-25 | Untrusted files from outside the organisation |
| F-6 | Check-in time system-generated, not editable | D-16, FR-021 | Integrity control — client must never supply times |
| F-7 | Notifications by email and browser push | D-13 | Data leaves the system through third parties |
| F-8 | Analytics TA-only, all TAs' stats visible | D-6, BR-20 | Internal, but personal performance data about staff |
| F-9 | 6-month deletion of candidate data & photos | D-30, FR-046 | Deletion must be complete (storage, DB, logs, backups) |
| F-10 | No change history | D-21 | Audit logging must be internal only (OI-70) |
| F-11 | Many security values undecided | OI-17, OI-21, OI-23, OI-24, OI-68 | Design is configurable; values needed before go-live |

---

## 2. Assets & Data Classification

| Class | Data | Examples | Handling |
|---|---|---|---|
| **Restricted** | Candidate photo | `check_ins.photo_file_id` object | Encrypted, private storage, short-lived signed URLs, access audited, never in email/push/logs/AI |
| **Restricted** | Resume | `candidates.resume_file_id` object | As photo; served as download, never rendered inline |
| **Restricted** | Credentials & secrets | password hashes, session IDs, VAPID private key, DB/storage/SMTP credentials | Hashing / secret manager; never logged |
| **Confidential** | Candidate contact data | name, email, phone, position | Encrypted at rest; RBAC; redacted in logs; 6-month deletion |
| **Confidential** | Staff performance data | TA-wise statistics, overtime per interviewer | TA-only; not sent outside system except aggregated/pseudonymised (AI) |
| **Internal** | Interview schedule & status | interviews, extensions, check-in times | RBAC + ownership |
| **Internal** | Audit & security logs | `audit_logs` | Append-only; no personal data |
| **Public** | Health status | `/health/live` | No data |

---

## 3. Threat Model

### 3.1 Threat Actors

| Actor | Motivation | Example |
|---|---|---|
| External attacker | Steal candidate data, deface, ransom | Credential stuffing on login; exploit upload |
| Malicious or careless TA | Misuse highest privilege | Create unauthorised TA account; bulk view resumes |
| Curious Interviewer | See others' interviews/candidates | Change interview ID in URL (IDOR) |
| Receptionist misuse | Photo misuse | Download/share candidate photos |
| Compromised browser/device | Session theft | Shared reception tablet left logged in |
| Third-party provider | Data exposure | Email/push/AI provider breach |

### 3.2 Trust Boundaries

```mermaid
flowchart LR
    subgraph Internet
        B[Browsers<br/>TA · Interviewer · Reception tablet]
    end
    subgraph DMZ
        RP[Reverse proxy<br/>TLS · WAF rules · rate limit]
    end
    subgraph App[Private network]
        API[API]
        W[Worker]
    end
    subgraph Data[Data tier — no internet access]
        PG[(PostgreSQL)]
        RD[(Redis)]
        S3[(Object storage)]
    end
    subgraph Third[Third parties]
        M[Email provider]
        P[Push services]
        AI[AI provider — see AI design]
    end
    B -- TB1 --> RP -- TB2 --> API
    API -- TB3 --> PG & RD & S3
    W -- TB3 --> PG & RD & S3
    W -- TB4 --> M & P
    W -- TB4 --> AI
```

| Boundary | Controls |
|---|---|
| TB1 Internet → proxy | TLS 1.2+, HSTS, rate limiting, request size limits |
| TB2 Proxy → API | Session auth, CSRF, RBAC, validation |
| TB3 App → data | Private network, TLS, least-privilege DB roles, encryption at rest |
| TB4 App → third parties | Allow-listed egress, minimal payloads, provider agreements |

### 3.3 STRIDE Analysis

| Threat | Example in this system | Primary controls |
|---|---|---|
| **S**poofing | Credential stuffing / brute force on login | argon2id, rate limiting, generic errors, breached-password check (SEC-03…06) |
| **T**ampering | Client sends fake `checkedInAt`; edits another interviewer's interview | Server-generated times, ownership checks, conditional updates, DB triggers |
| **R**epudiation | "I didn't extend that interview" | Audit log with actor, time, outcome (§8) |
| **I**nformation disclosure | Interviewer reads other candidates; photo URL leaked | Object-level authz, signed short-lived URLs, no PII in logs |
| **D**enial of service | Large uploads, decompression bombs, login floods | Size limits, pixel limits, rate limiting, queue isolation |
| **E**levation of privilege | Interviewer calls TA endpoint; TA creates rogue TA | Deny-by-default RBAC; account-creation audit + OI-73 |

---

## 4. Authentication Design

| ID | Control | Status | Detail |
|---|---|---|---|
| SEC-01 | Email + password login only | Approved (D-2) | `POST /auth/login`; no SSO, no self sign-up (FR-003) |
| SEC-02 | Accounts created only by TA | Approved (D-5) | First TA created by a one-time, audited bootstrap (seed) — procedure **TBD (OI-32)** |
| SEC-03 | Password hashing with **argon2id** | Proposed | Parameters per current OWASP guidance (e.g. memory ≥ 19 MiB, iterations ≥ 2, parallelism 1); unique salt; parameters versioned in hash string for future upgrade |
| SEC-04 | Password policy | **TBD (OI-23)** | Proposal for sign-off: length-based policy (minimum length, long passphrases allowed), check against known-breached password list, no forced periodic rotation, no composition rules (NIST SP 800-63B style) |
| SEC-05 | Brute-force protection | Proposed | Rate limit per IP and per email hash; progressive delay; temporary lockout after N failures (N TBD OI-23); `ERR-10` |
| SEC-06 | No account enumeration | Proposed | Same message and similar response time for unknown email and wrong password |
| SEC-07 | Initial credential delivery | **TBD (OI-17)** | Proposal: TA never sees a reusable password — one-time set-password link with expiry; until decided, TA sets an initial password and user must change it at first login |
| SEC-08 | Session management | Proposed (ADR-05) | Random 256-bit session ID in Redis; cookie `HttpOnly; Secure; SameSite=Strict`; ID rotated at login; idle and absolute timeouts **TBD (OI-23)**; server-side revocation |
| SEC-09 | Logout | **TBD (OI-34)** | Design supports it (delete session); strongly recommended for shared reception devices |
| SEC-10 | CSRF protection | Proposed | `SameSite=Strict` + double-submit token (`XSRF-TOKEN` cookie / `X-XSRF-TOKEN` header) on all state-changing requests |
| SEC-11 | Multi-factor authentication | **Not approved — OI-72** | Recommended at least for TA (highest privilege) |
| SEC-12 | Re-authentication for sensitive actions | Proposed | Creating a TA account requires password re-entry (pending OI-73) |
| SEC-13 | Account deactivation | **TBD (OI-3)** | `users.is_active` ready; deactivation must revoke all sessions immediately |

### 4.1 Login Flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as API
    participant R as Redis
    participant D as PostgreSQL
    U->>A: POST /auth/login {email, password}
    A->>R: check rate-limit counters (IP, email hash)
    alt limit exceeded
        A-->>U: 429 ERR-10
    end
    A->>D: find user by email (active)
    A->>A: argon2id verify (dummy verify if user missing — constant work)
    alt failure
        A->>R: increment counters
        A->>D: audit LOGIN_FAILED (no email stored, hash only)
        A-->>U: 401 ERR-01 generic
    else success
        A->>R: create session (new ID), reset counters
        A->>D: audit LOGIN_SUCCEEDED
        A-->>U: 200 + Set-Cookie sid, XSRF-TOKEN
    end
```

---

## 5. Role-Based Access Control (RBAC)

### 5.1 Model
- **Roles:** `TA`, `INTERVIEWER`, `RECEPTIONIST` (BR-01), one per user (BR-02), stored in `users.role` and copied into the session at login.
- **Permissions:** PERM-01…19 (SRS §3.1) — fixed in code as a static map `role → permissions`.
- **Ownership policies:** additional object-level checks for Interviewer (and future rules).
- **Deny by default:** every endpoint declares required permission(s); missing declaration fails the build (lint/test rule).

### 5.2 Enforcement Layers

| Layer | Control | Example |
|---|---|---|
| 1. Route guard | `@RequirePermission(PERM-xx)` checked against session role | `/analytics/*` needs PERM-17 → TA only |
| 2. Ownership policy | Object belongs to caller | `interviews.interviewer_id = session.userId` for start/end/extend/detail (NFR-03) |
| 3. Query scoping | Repository methods for Interviewer always filter by caller ID | `/interviewer/interviews` cannot list others even if guard is bypassed |
| 4. Database | Triggers on role of referenced users; no DELETE grants | `interviewer_id` must reference an INTERVIEWER |
| 5. UI | Hide actions not permitted (usability only) | Extend button hidden after 2 extensions |

### 5.3 Endpoint Authorisation Matrix

| Endpoint group | TA | Interviewer | Receptionist | Ownership rule |
|---|:-:|:-:|:-:|---|
| `POST /auth/login` | public | public | public | — |
| `GET /auth/me` | ✅ | ✅ | ✅ | self |
| `/users` | ✅ | ❌ | ❌ | — |
| `/settings` | ✅ | ❌ | ❌ | — |
| `/candidates`, resume link | ✅ | ❌ (OI-39) | ❌ | — |
| `/interviews` (create, list, get, reschedule, reassign) | ✅ | ❌ | ❌ | — |
| `/reception/*` | ❌ | ❌ | ✅ | today's interviews only (OI-4) |
| Photo link | ❌ (OI-26) | ❌ (OI-26) | ✅ | — |
| `/interviewer/interviews*` | ❌ | ✅ | ❌ | assigned only |
| `/interviews/{id}/start`, `/end`, `/extensions` | ❌ | ✅ | ❌ | assigned only |
| `/notifications/push-subscriptions` | ❌ | ✅ | ❌ | own subscriptions |
| `/analytics/*`, `/dashboard` | ✅ | ❌ | ❌ | — |
| `/ai/*` (proposed, AI design) | ✅ | ❌ | ❌ | — |

### 5.4 Authorisation Error Handling
- Role failure → `ERR-03`. Object-level failure for an Interviewer → `ERR-03` per SRS AC-002.2 (consistent message; no detail about the object).
- Every denial is audit-logged (`ACCESS_DENIED`) and counted; spikes raise a security alert (§8.5).

### 5.5 Privilege Concentration in the TA Role (risk R-05)
Any TA can create accounts, including other TA accounts (approved, D-5). Proposed compensating controls pending **OI-73**: re-authentication for TA-account creation (SEC-12), audit log `USER_CREATED` with role, and a periodic access review report of all TA accounts.

### 5.6 RBAC Verification
An automated test matrix calls **every endpoint × every role × owner/non-owner** and asserts the expected status (allowed / `ERR-03`). The matrix is generated from the permission map so that new endpoints cannot be added without a row.

---

## 6. Candidate Photo Protection

The photo is mandatory (BR-09) and is the most sensitive item in the system. Protection covers the full lifecycle.

```mermaid
flowchart LR
    C[Capture<br/>reception browser] --> U[Upload<br/>TLS, multipart]
    U --> V[Validate & sanitise<br/>decode, re-encode, strip EXIF]
    V --> S[Store<br/>private bucket, SSE-KMS, random key]
    S --> A[Access<br/>RBAC → 5-min signed URL → audit]
    S --> D[Delete<br/>6 months, JOB-04]
```

| Stage | ID | Control | Status |
|---|---|---|---|
| Capture | SEC-20 | Camera via `getUserMedia` only on HTTPS; image held in memory (canvas/Blob), never written to `localStorage`/IndexedDB; object URLs revoked after upload; camera stream stopped immediately | Proposed |
| Capture | SEC-21 | Reception tablet: session timeout and logout strongly recommended (OI-23, OI-34); screen lock policy for device | Proposed |
| Upload | SEC-22 | Only `RECEPTIONIST` may upload (PERM-13); upload accepted only as part of check-in (no free upload endpoint) | Approved (FR-020) |
| Validate | SEC-23 | Type from **content** (magic bytes), not filename/MIME header; size limit (OI-22); pixel-count limit to stop decompression bombs; decode → re-encode to JPEG; **remove all EXIF/GPS/metadata** | Proposed |
| Store | SEC-24 | Private bucket, "block public access" on; server-side encryption (KMS key); random UUID key with no personal data; object versioning off or short lifecycle so deleted photos do not persist | Proposed |
| Store | SEC-25 | Storage credentials only in API/Worker; data tier not reachable from the internet | Proposed |
| Access | SEC-26 | Access through `GET /reception/check-ins/{id}/photo` → permission check (PERM-19, roles beyond Receptionist **TBD OI-26**) → pre-signed GET URL valid ≈5 min → `PHOTO_ACCESSED` audit event | Proposed |
| Access | SEC-27 | Response headers `Cache-Control: no-store`; image shown in-app only, no download button | Proposed |
| Exposure | SEC-28 | Photo is **never** included in emails, push payloads, logs, analytics or AI prompts | Proposed |
| Processing | SEC-29 | **No biometric processing** (no face recognition, matching or attribute inference). Photo is for human visual verification only | Proposed (see AI design §3) |
| Consent | SEC-30 | Consent / notice to candidates and lawful basis **TBD (OI-21)**; design can add a consent confirmation to check-in | TBD |
| Delete | SEC-31 | Deleted with candidate data after 6 months (FR-046): object deleted, then `files` row; verified by retention run; backups **TBD (OI-68)** | Approved + Proposed |
| Monitor | SEC-32 | Alert on unusual access, e.g. one user requesting many photo links in a short time | Proposed |

Resumes (Restricted) follow the same controls SEC-22…28, 31, plus: served with `Content-Disposition: attachment`, from the storage domain (not the app origin), and optionally scanned for malware before acceptance (SEC-44).

---

## 7. Input Validation

### 7.1 Layered Validation

| Layer | Purpose | Authority |
|---|---|---|
| React forms (Zod schemas from `packages/shared`) | Fast feedback | UX only |
| API `ZodValidationPipe` (same schemas) | Reject invalid input → `ERR-02` | **Authoritative** |
| Domain rules (state machine, limits) | Business rules → `ERR-05…09` | Authoritative |
| Database constraints & triggers | Last line of defence | Authoritative |

### 7.2 General Rules

| ID | Rule | Status |
|---|---|---|
| SEC-40 | Allow-list schemas: unknown JSON properties rejected; types, enums, formats enforced | Proposed |
| SEC-41 | Body size limits: JSON ≤ small fixed limit (e.g. 100 KB); multipart limited per file (OI-16, OI-22) | Proposed |
| SEC-42 | Strings: Unicode NFC normalisation, trim, control characters rejected; max lengths (OI-29) | Proposed |
| SEC-43 | Identifiers: path/query IDs must be valid UUIDs; enum query values validated | Proposed |
| SEC-44 | Files: content-type sniffing; resume allow-list (OI-16); optional antivirus scan; images re-encoded; no SVG/HTML accepted | Proposed |
| SEC-45 | Server-controlled fields (`checkedInAt`, `actualStartAt`, `actualEndAt`, `scheduledById`, `createdBy`, `extensionsUsed`) never accepted from clients | Approved (FR-021) |
| SEC-46 | Dates/times parsed strictly (`YYYY-MM-DD`, `HH:mm`), interpreted in office time zone (BR-22) | Proposed |
| SEC-47 | Email syntax validated; phone normalised to a canonical form before uniqueness check (format OI-29) | Proposed |

### 7.3 Injection & Output Safety

| Vector | Control |
|---|---|
| SQL injection | Prisma parameterised queries; raw SQL only via tagged templates with parameters; no string concatenation (lint rule) |
| XSS | React auto-escaping; no `dangerouslySetInnerHTML`; strict CSP (`default-src 'self'`; no inline scripts); AI text rendered as plain text |
| Email template injection | Templates escape all variables; only approved fields (MOD-08) |
| Header / log injection | Structured JSON logging; user input never concatenated into log lines or headers |
| Path traversal | Storage keys generated server-side; user file names stored as metadata only |
| SSRF | Server never fetches user-supplied URLs (push endpoint URLs only from browser push services, validated to `https`) |
| Mass assignment | Explicit DTOs; ORM updates list fields explicitly |

### 7.4 Validation Catalogue
Field-level rules are in `API-CONTRACTS.md` §11 (VAL-01…19) and enforced as above.

---

## 8. Audit Logging

> Audit logging is a security control requested in this phase. It is **internal**: no screen or API exposes it, consistent with D-21 (no user-visible change history). Confirmation and viewing rights: **OI-70**. Retention: **OI-71**.

### 8.1 Logging Layers

| Log | Purpose | Store | Contains PII? |
|---|---|---|---|
| Audit log | Who did what, when, with what outcome | `audit_logs` table (append-only) | **No** — IDs only |
| Application log | Diagnostics | Central log store | No — redacted |
| Security events | Alerts (login failures, denials) | Derived from audit + app logs | No |

### 8.2 Events Logged
As defined in `DATABASE-SCHEMA.md` §5.12: authentication, user creation, settings changes, candidate creation and duplicate blocks, all interview state changes (scheduled, rescheduled, reassigned, started, extended, ended, auto-closed, no-show), check-in, resume and photo access, access denials, retention runs and purges.

### 8.3 Record Content
`occurred_at`, `actor_type` (USER / SYSTEM / ANONYMOUS), `actor_user_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `outcome`, `request_id`, optional `ip_address` (OI-71), `details` (allow-listed non-personal keys, e.g. `{ "from": "SCHEDULED", "to": "CHECKED_IN" }`, `{ "minutes": 15, "sequence": 1 }`).

### 8.4 Integrity & Protection

| ID | Control |
|---|---|
| SEC-50 | Written in the **same transaction** as the business change (cannot be lost or faked by a partial failure) |
| SEC-51 | Append-only: application DB role has INSERT/SELECT only; trigger blocks UPDATE/DELETE |
| SEC-52 | No personal data: `details` validated against an allow-list; failed-login email stored only as a keyed hash |
| SEC-53 | Clock: server time (UTC) from synchronised hosts (NTP) |
| SEC-54 | Optional tamper evidence: periodic hash of each day's records written to separate storage |
| SEC-55 | Retention **TBD (OI-71)**; because there is no PII, audit records do not need to follow the 6-month candidate purge |

### 8.5 Security Monitoring (Proposed)

| Signal | Example threshold (to tune) | Response |
|---|---|---|
| Failed logins per account / IP | Spike above baseline | Rate limit; alert ops |
| `ACCESS_DENIED` per user | Repeated denials | Alert; investigate IDOR attempts |
| Photo / resume link requests per user | Unusually high volume | Alert; review |
| New TA accounts | Any | Notify ops (OI-73) |
| Retention job failures | Any | Alert; re-run |

---

## 9. Data Retention & Deletion

### 9.1 Retention Schedule

| Data | Retention | Status |
|---|---|---|
| Candidate name, email, phone, position | 6 months, then removed | Approved (FR-046); start point **OI-15** |
| Candidate photo (object + metadata) | 6 months | Approved |
| Resume (object + metadata) | 6 months | Approved |
| Check-in record (time) | Removed with photo, or kept without photo | **TBD (OI-15)** |
| Interviews / extensions (no PII once candidate purged) | Kept for analytics or deleted | **TBD (OI-15, OI-69)** |
| Notification logs | **TBD (OI-67)** | — |
| Audit logs (no PII) | **TBD (OI-71)** | — |
| Application logs (PII-redacted) | Operational period, proposal 30–90 days | Proposed |
| Sessions | Session timeout (OI-23) | — |
| Backups | **TBD (OI-68)** | — |
| AI insights (aggregated, pseudonymised) | See AI design | Proposed |

### 9.2 Deletion Mechanics (JOB-04)

| ID | Control |
|---|---|
| SEC-60 | Daily (frequency OI-60) job selects candidates with `purge_after ≤ now()` and `purged_at IS NULL` |
| SEC-61 | Order: delete storage objects → delete `files` rows → clear/delete candidate personal fields → set `purged_at` — idempotent, resumable per candidate |
| SEC-62 | Runs under a dedicated `app_retention` DB role (only role with delete rights) |
| SEC-63 | Records counts in `retention_runs`; audit events `RETENTION_PURGE_RUN`, `CANDIDATE_PURGED` (IDs only) |
| SEC-64 | Verification step: sample check that purged objects return "not found" in storage |
| SEC-65 | Purged resources return `ERR-04` from all APIs (RET-API-01) |
| SEC-66 | Data minimisation: personal data never copied into logs, notification logs, outbox payloads, analytics tables or AI prompts — so deletion in one place is complete |
| SEC-67 | Legal hold (suspend deletion for a candidate) is **not** approved — **OI-74** |

---

## 10. Platform & Infrastructure Security

| Area | Controls (Proposed) |
|---|---|
| Transport | TLS 1.2+ everywhere (including DB/Redis/storage connections); HSTS with long max-age |
| HTTP headers | `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (camera only on reception routes), `frame-ancestors 'none'` |
| CORS | Only the SPA origin; credentials allowed only for that origin |
| Secrets | Secret manager; rotated; never in git, images or logs |
| Network | Data tier in private subnets; API/Worker egress allow-list (email provider, push services, AI provider) |
| Database | Least-privilege roles (`app_rw`, `app_migrator`, `app_retention`, `app_readonly`); encryption at rest; PITR backups encrypted |
| Containers | Minimal base images, non-root user, read-only filesystem, image scanning in CI |
| Dependencies | Lockfile, automated update PRs, `audit` in CI, SBOM generated per build |
| Environments | Production data never copied to dev/test; test data synthetic |
| Email | SPF, DKIM, DMARC on sender domain; minimal content (MOD-08) |
| Push | VAPID keys in secret manager; payload encrypted per Web Push standard; expired subscriptions removed |
| Ops tooling | Queue dashboard (Bull Board), docs (Swagger) only on internal network, not in production public routes |

---

## 11. Security Risk Register

Likelihood (L) / Impact (I): H = high, M = medium, L = low — initial assessment, to be reviewed at sign-off.

| ID | Risk | L | I | Mitigation | Residual |
|---|---|:-:|:-:|---|:-:|
| R-01 | Credential stuffing / brute force on login (password-only, F-2) | H | H | SEC-03…06, SEC-08; MFA via OI-72 | M (L with MFA) |
| R-02 | Interviewer accesses other interviews by changing IDs (IDOR) | M | M | Ownership policy, query scoping, RBAC test matrix (§5) | L |
| R-03 | Candidate photo leaked (URL shared, bucket misconfigured) | M | H | Private bucket, SSE, 5-min signed URLs, no-store, audit, alerts (§6) | L |
| R-04 | Session hijack on shared reception tablet | M | H | Short idle timeout (OI-23), logout (OI-34), HttpOnly cookie, device lock | M until OI-23/34 decided |
| R-05 | TA privilege misuse / rogue TA account | L | H | Audit `USER_CREATED`, re-auth, access review, OI-73 | M |
| R-06 | Malicious resume (malware, polyglot file) | M | M | Content sniffing, allow-list, AV scan, download-only from storage domain | L |
| R-07 | Image decompression bomb / oversized upload (DoS) | M | M | Size & pixel limits, streaming, worker resource limits | L |
| R-08 | XSS via candidate fields rendered to staff | L | H | React escaping, CSP, input normalisation | L |
| R-09 | CSRF on state-changing endpoints | L | M | SameSite=Strict + CSRF token | L |
| R-10 | Client tampers with times (check-in, start, end) | M | M | Server-generated times, rejected fields, DB triggers | L |
| R-11 | Race condition: 3rd extension or duplicate check-in | M | M | Conditional updates, unique constraints | L |
| R-12 | Personal data persists after 6 months (logs, backups, versions) | M | H | SEC-60…66; backup policy OI-68 | M until OI-68 decided |
| R-13 | PII leaks into logs / notifications | M | M | Redaction, allow-listed fields, P-5 | L |
| R-14 | Email spoofing of system notifications | M | L | SPF/DKIM/DMARC | L |
| R-15 | Notification content exposes candidate data on lock screens | M | L | Minimal push payload; wording OI-59 | L |
| R-16 | Third-party provider breach (email, push, AI) | L | M | Minimal data, no photos/resumes sent, provider agreements (OI-76) | L |
| R-17 | Vulnerable dependency exploited | M | H | Automated updates, audits, SBOM, image scanning | L |
| R-18 | Secrets leaked via repo or logs | L | H | Secret manager, scanning in CI, redaction | L |
| R-19 | Job system abused or stalled (alerts/no-show missing) | L | M | Internal-only queue access, reconciliation sweep, monitoring | L |
| R-20 | Audit log tampering / deletion | L | M | Append-only role & trigger, optional hash anchoring | L |
| R-21 | Staff performance data misuse (TA/interviewer stats) | M | M | TA-only access (BR-20), no export (FR-045), AI pseudonymisation | M (policy OI-77) |
| R-22 | Biometric/legal exposure from photo processing | L | H | No biometric processing (SEC-29); consent OI-21 | L |
| R-23 | AI-specific risks (hallucination, prompt injection, data exposure) | M | M | See `AI-INTEGRATION-DESIGN.md` §12 | L |

---

## 12. Security Testing & Assurance

| Activity | When | Scope |
|---|---|---|
| Static analysis (SAST) + secret scanning | Every commit | Code, config |
| Dependency & container scanning | Every build | Packages, images |
| RBAC matrix tests | Every build | All endpoints × roles × ownership (§5.6) |
| Validation & abuse tests | Every build | VAL-01…19, oversized/malformed uploads, unknown fields, server-time fields |
| DAST baseline (e.g. OWASP ZAP) | Staging, each release | Headers, cookies, common vulns |
| Penetration test | Before go-live; after major changes | Full application incl. upload & photo access |
| Retention verification | After each purge run | Objects and rows really gone |
| Access review | Periodic (frequency TBD) | TA accounts, active users |

### 12.1 Security Acceptance Criteria

| ID | Given / When / Then |
|---|---|
| SEC-AC-01 | Given 10 rapid wrong passwords for one email, when an 11th attempt is made, then the response is `ERR-10` and an audit `LOGIN_FAILED` exists for each attempt without the plain email |
| SEC-AC-02 | Given Interviewer A, when A requests Interviewer B's interview detail, start, end or extend, then each returns `ERR-03` and `ACCESS_DENIED` is audited |
| SEC-AC-03 | Given a check-in photo with GPS EXIF data, when stored, then the stored object contains no EXIF metadata |
| SEC-AC-04 | Given a photo link issued at T, when it is used after its expiry, then storage refuses it |
| SEC-AC-05 | Given any request body containing `checkedInAt`, when sent to check-in, then `ERR-02` is returned |
| SEC-AC-06 | Given a non-image file renamed `.jpg`, when uploaded as photo, then `ERR-02` is returned |
| SEC-AC-07 | Given a candidate past `purge_after`, when JOB-04 runs, then photo and resume objects return "not found", personal fields are cleared, and APIs return `ERR-04` |
| SEC-AC-08 | Given an UPDATE on `audit_logs` by the application role, then the database rejects it |
| SEC-AC-09 | Given any state-changing request without a valid CSRF header, then `ERR-03` is returned |
| SEC-AC-10 | Given application logs for a full test journey, then no candidate name, email, phone or photo URL appears in them |

---

## 13. Traceability

| SRS item | Security controls |
|---|---|
| NFR-01 Authentication | SEC-01…10 |
| NFR-02 Authorisation | §5, SEC-12 |
| NFR-03 Data isolation | §5.2 layers 2–3, SEC-AC-02 |
| NFR-04 Time | SEC-45, SEC-46, SEC-53 |
| NFR-07 Reception capture | SEC-20…23 |
| NFR-08 Retention | §9, SEC-60…67 |
| NFR-13 Privacy (TBD) | §2, §6, SEC-30, SEC-66 |
| NFR-15 Credentials (TBD) | SEC-03…09 |
| BR-09 Photo mandatory / time system-only | SEC-22, SEC-45 |
| BR-13 Extension limit | R-11 controls |
| BR-20 Analytics TA-only | §5.3, R-21 |
| BR-21 6-month deletion | §9 |

---

## 14. Open Items

| ID | Question | Status |
|---|---|---|
| OI-72 | **New.** Should multi-factor authentication be required (at least for TA)? | Needs decision |
| OI-73 | **New.** Controls on TA creating other TA accounts (re-authentication, approval, periodic access review)? | Needs decision |
| OI-74 | **New.** Is a legal hold (suspend 6-month deletion for a candidate) needed? | Needs decision |
| OI-17, OI-21, OI-23, OI-26, OI-34, OI-39, OI-60, OI-67, OI-68, OI-70, OI-71 | Carried forward — security-critical values | Open |
