# Development Task Tracker
# Interview Tracking System

| Field | Value |
|---|---|
| Document | Development Task Tracker |
| Version | 1.0 |
| Date | 2026-12-15 |
| Source | `IMPLEMENTATION-PLAN.md` (phases, work packages, milestones), `SRS.md`, `MOD-01`…`MOD-11`, `API-CONTRACTS.md`, `DATABASE-SCHEMA.md`, `SECURITY-DESIGN.md`, `AI-INTEGRATION-DESIGN.md` |
| Companion file | `TASK-TRACKER.csv` — same data for import into Jira / spreadsheet |
| Tasks | 139 |
| Status | **No task has been started.** |

## 1. How to Read This Tracker

| Field | Meaning |
|---|---|
| Task ID | `T<phase>-<nn>`, unique; phase = implementation phase 0–7 |
| Module | Spec module (MOD-xx), Platform, Frontend, Release or Milestone |
| Linked requirement | SRS IDs (FR, NFR, BR, VAL, PERM), security/architecture IDs (SEC, ADR) or milestone |
| Specification reference | Section of the specification that defines the work |
| Dependencies | Task IDs that must be **Done** first (only same or earlier phase) |
| Acceptance criteria | SRS / module / security AC IDs or explicit criteria |
| Test cases | `TC-<task>-<nn>`; automated test names must start with the AC or TC ID (PP-7) |
| Decisions needed | Open items (OI-xx) to resolve before the task can be **Done** (build with placeholder until then — IMPLEMENTATION-PLAN §2.2) |

**Priority**

| Priority | Meaning |
|---|---|
| P1 Critical | On the critical path or blocks other tasks; required for go-live |
| P2 High | Required for go-live; has some schedule float |
| P3 Medium | Required, low risk; can be scheduled flexibly |
| P4 Low / Optional | Optional scope (Phase 7 AI) |

**Status values**: Not Started · In Progress · In Review · Blocked (decision or dependency) · Done · On Hold (waiting for approval).

## 2. Summary

| Phase | Milestone | Tasks | P1 | P2 | P3 | P4 | Status |
|---|---|--:|--:|--:|--:|--:|---|
| Phase 0 — Platform Foundations | M0 Platform ready | 26 | 19 | 6 | 1 | 0 | Not Started |
| Phase 1 — Identity & Access (MOD-01, MOD-02) | M1 Secure access | 20 | 14 | 3 | 3 | 0 | Not Started |
| Phase 2 — Candidates & Scheduling (MOD-03, MOD-04) | M2 Interviews can be scheduled | 21 | 12 | 7 | 2 | 0 | Not Started |
| Phase 3 — Notifications, Reception & No-Show (MOD-08, MOD-05, MOD-09) | M3 Candidate arrival handled | 21 | 15 | 5 | 1 | 0 | Not Started |
| Phase 4 — Interview Execution & Overtime (MOD-06, MOD-07) | M4 Interview day works end to end | 15 | 13 | 2 | 0 | 0 | Not Started |
| Phase 5 — Analytics & Retention (MOD-10, MOD-11) | M5 Feature complete | 10 | 6 | 4 | 0 | 0 | Not Started |
| Phase 6 — Hardening, UAT & Release | M6 Go-live | 16 | 11 | 4 | 1 | 0 | Not Started |
| Phase 7 — AI Insights (optional, MOD-12) | M7 AI insights live (optional) | 10 | 0 | 0 | 0 | 10 | On Hold (OI-75) |
| **Total** | | **139** | 90 | 31 | 8 | 10 | |

## 3. Requirement Coverage (FR → Tasks)

| FR | Tasks |
|---|---|
| FR-001 | T1-04, T1-05, T1-06, T1-15 |
| FR-002 | T1-06, T1-07, T1-08, T1-16 |
| FR-003 | T1-01, T1-10, T1-17 |
| FR-004 | T1-01, T1-10, T1-17 |
| FR-005 | T0-13, T1-12, T1-13, T1-14, T1-18 |
| FR-006 | T2-01, T2-02, T2-03, T2-06, T2-07 |
| FR-007 | T2-01, T2-02, T2-05, T2-07 |
| FR-008 | T2-04, T2-05, T2-08 |
| FR-009 | T1-11, T2-04, T2-09, T2-13, T2-18, T4-14 |
| FR-010 | T2-13, T2-18, T4-14 |
| FR-011 | T2-12, T2-13, T2-15, T2-16, T2-18, T4-14 |
| FR-012 | T2-15, T2-20, T4-14 |
| FR-013 | T1-11, T2-16, T2-20, T4-14 |
| FR-014 | T2-15, T2-20, T4-14 |
| FR-015 | T2-17, T4-14 |
| FR-016 | T2-13, T4-14 |
| FR-017 | T2-14, T2-19, T4-14 |
| FR-018 | T3-13, T3-15, T4-14 |
| FR-019 | T3-10, T3-17, T4-14 |
| FR-020 | T3-12, T3-14, T3-16, T3-17, T4-14 |
| FR-021 | T3-09, T3-11, T3-17, T4-14 |
| FR-022 | T3-09, T3-11, T3-17, T4-14 |
| FR-023 | T3-11, T3-17, T4-14 |
| FR-024 | T4-01, T4-11, T4-14 |
| FR-025 | T4-02, T4-12, T4-14 |
| FR-026 | T4-02, T4-12, T4-14 |
| FR-027 | T4-03, T4-12, T4-14 |
| FR-028 | T4-04, T4-12, T4-14 |
| FR-029 | T4-08, T4-09, T4-12, T4-14 |
| FR-030 | T4-06, T4-12, T4-14 |
| FR-031 | T4-06, T4-12, T4-14 |
| FR-032 | T4-08, T4-09, T4-14 |
| FR-033 | T4-09, T4-14 |
| FR-034 | T3-01, T3-05, T3-06, T3-07, T4-09, T4-14 |
| FR-035 | T3-01, T3-02, T3-03 |
| FR-036 | T3-01, T3-02, T3-03 |
| FR-037 | T3-01, T3-02, T3-03 |
| FR-038 | T3-01, T3-02, T3-03 |
| FR-039 | T3-08 |
| FR-040 | T3-18, T3-19 |
| FR-041 | T5-01, T5-02, T5-05, T5-06 |
| FR-042 | T5-01, T5-02, T5-05, T5-06 |
| FR-043 | T5-01, T5-02, T5-05, T5-06 |
| FR-044 | T5-01, T5-02, T5-05, T5-06 |
| FR-045 | T5-02, T5-05 |
| FR-046 | T2-01, T5-07, T5-08 |

## 4. Phase 0 — Platform Foundations

**Milestone:** M0 Platform ready

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T0-01 | Initialise monorepo | Platform | ADR-01, ADR-08 | P1 | Not Started | — |
| T0-02 | Lint, format & import-boundary rules | Platform | ARCH §16 | P2 | Not Started | T0-01 |
| T0-03 | CI pipeline — build & test | Platform | ARCH §14 | P1 | Not Started | T0-01, T0-02 |
| T0-04 | CI pipeline — security scans | Platform | SEC §10, §12 | P2 | Not Started | T0-03 |
| T0-05 | Local environment (Docker Compose) | Platform | ARCH §14 | P1 | Not Started | T0-01 |
| T0-06 | API & worker process skeleton | Platform | NFR-05 | P1 | Not Started | T0-01, T0-05 |
| T0-07 | Structured logging with PII redaction | Platform | NFR-01, SEC-66 | P2 | Not Started | T0-06 |
| T0-08 | Error envelope & domain errors | Platform | API §1.4–1.5 | P1 | Not Started | T0-06 |
| T0-09 | Validation pipe & base schemas | Platform | VAL-xx, SEC-40…43 | P1 | Not Started | T0-08, T0-24 |
| T0-10 | Clock & office time-zone helpers | Platform | NFR-04, BR-22 | P1 | Not Started | T0-06 |
| T0-11 | Health endpoints | Platform | NFR-05 | P3 | Not Started | T0-06, T0-12, T0-15, T0-18 |
| T0-12 | Prisma, enums, migrations & DB roles | Platform | ADR-03 | P1 | Not Started | T0-05, T0-06 |
| T0-13 | Baseline tables | Platform | BR-01, FR-005 | P1 | Not Started | T0-12 |
| T0-14 | Audit log table & service | Platform | OI-70, SEC-50…52 | P2 | Not Started | T0-12 |
| T0-15 | Job queue infrastructure | Platform | ADR-04 | P1 | Not Started | T0-06, T0-05 |
| T0-16 | Transactional outbox | Platform | ADR-06 | P1 | Not Started | T0-13, T0-15 |
| T0-17 | Reconciliation job skeleton | Platform | NFR-05 | P2 | Not Started | T0-15 |
| T0-18 | Object storage adapter & signed URLs | Platform | ADR-07, SEC-24…26 | P1 | Not Started | T0-05, T0-06 |
| T0-19 | Upload validation pipeline | Platform | VAL-05, VAL-12, SEC-23, SEC-44 | P1 | Not Started | T0-18, T0-13 |
| T0-20 | Security headers, CORS & body limits | Platform | SEC §10 | P2 | Not Started | T0-06 |
| T0-21 | Rate limiting & CSRF middleware | Platform | SEC-05, SEC-10 | P1 | Not Started | T0-15, T0-08 |
| T0-22 | Frontend skeleton | Platform | ADR-11 | P1 | Not Started | T0-01 |
| T0-23 | Frontend HTTP client | Platform | API §1.4 | P1 | Not Started | T0-22, T0-24 |
| T0-24 | Shared package: enums, constants, error codes | Platform | ADR-08 | P1 | Not Started | T0-01 |
| T0-25 | Test harness & AC traceability report | Platform | PP-7 | P1 | Not Started | T0-03, T0-10 |
| T0-26 | M0 gate review | Platform | M0 | P1 | Not Started | T0-04, T0-07, T0-11, T0-14, T0-16, T0-17, T0-19, T0-20, T0-21, T0-23, T0-25 |

### T0-01 — Initialise monorepo

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-01, ADR-08 |
| Specification reference | ARCH §15; PLAN WP-0.1 |
| Description | Create pnpm workspaces + Turborepo with apps/web, apps/api, packages/shared; TypeScript strict in all packages. |
| Dependencies | — |
| Acceptance criteria | • Workspace builds with one command<br>• TS `strict: true` in every package |
| Test cases | TC-T0-01-01: Run install + build on a clean clone: succeeds<br>TC-T0-01-02: Introduce an implicit any: type-check fails |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-32, OI-79 |

### T0-02 — Lint, format & import-boundary rules

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ARCH §16 |
| Specification reference | ARCH §15.1, §16; PLAN WP-0.1 |
| Description | ESLint + Prettier + lint-staged; rules: features may not import other features' internals; domain/ may not import Nest/Prisma; no raw SQL string concatenation. |
| Dependencies | T0-01 |
| Acceptance criteria | • Boundary violations fail lint<br>• Pre-commit hook formats staged files |
| Test cases | TC-T0-02-01: Import another feature's internal file: lint error<br>TC-T0-02-02: Import Prisma in a domain/ file: lint error |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T0-03 — CI pipeline — build & test

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ARCH §14 |
| Specification reference | ARCH §14; PLAN WP-0.2 |
| Description | Pipeline: install → lint → type-check → unit → integration → build images; required for merge. |
| Dependencies | T0-01, T0-02 |
| Acceptance criteria | • Pipeline runs on every PR<br>• Merge blocked on failure |
| Test cases | TC-T0-03-01: Open PR with failing test: merge blocked<br>TC-T0-03-02: Green PR: images built and tagged |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-80 |

### T0-04 — CI pipeline — security scans

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | SEC §10, §12 |
| Specification reference | SECURITY-DESIGN §12; PLAN WP-0.2 |
| Description | Add SAST, secret scanning, dependency audit, container image scan and SBOM generation to CI. |
| Dependencies | T0-03 |
| Acceptance criteria | • Critical findings fail the build<br>• SBOM artefact produced per build |
| Test cases | TC-T0-04-01: Commit a fake secret: pipeline fails<br>TC-T0-04-02: Add a package with known critical CVE: pipeline fails |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T0-05 — Local environment (Docker Compose)

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ARCH §14 |
| Specification reference | ARCH §14; PLAN WP-0.3 |
| Description | Compose file with PostgreSQL 17, Redis 7, MinIO, Mailpit; `.env.example`; one-command start. |
| Dependencies | T0-01 |
| Acceptance criteria | • `docker compose up` starts all services healthy<br>• No secrets committed |
| Test cases | TC-T0-05-01: Fresh machine: services reachable on documented ports<br>TC-T0-05-02: `.env.example` contains placeholders only |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-06 — API & worker process skeleton

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-05 |
| Specification reference | ARCH §5.4; PLAN WP-0.4 |
| Description | NestJS app with two entry points (HTTP API, Worker); typed, validated configuration (fails fast on missing/invalid env). |
| Dependencies | T0-01, T0-05 |
| Acceptance criteria | • API and Worker start independently<br>• Invalid config stops startup with clear message |
| Test cases | TC-T0-06-01: Start API without DB URL: startup fails with config error<br>TC-T0-06-02: Start Worker: no HTTP port opened |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-07 — Structured logging with PII redaction

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-01, SEC-66 |
| Specification reference | ARCH §13; SECURITY-DESIGN §8.1; PLAN WP-0.4 |
| Description | pino logger, correlation ID per request/job, redaction of name/email/phone/password/token fields. |
| Dependencies | T0-06 |
| Acceptance criteria | • Every log line has correlation ID<br>• Redacted fields never printed<br>• SEC-AC-10 (re-verified on the E2E journey, T4-14) |
| Test cases | TC-T0-07-01: Log an object with email + password: values redacted<br>TC-T0-07-02: Two log lines of same request share correlation ID<br>TC-T0-07-03: Scan logs of a full test journey: no candidate name, email, phone or photo URL |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T0-08 — Error envelope & domain errors

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | API §1.4–1.5 |
| Specification reference | API-CONTRACTS §1.4, §1.5; PLAN WP-0.4 |
| Description | Global filter mapping typed domain errors to ERR-01…ERR-11 envelope; no stack traces in responses. |
| Dependencies | T0-06 |
| Acceptance criteria | • All errors use the envelope<br>• Unknown errors return ERR-11 without internals |
| Test cases | TC-T0-08-01: Throw validation error: 400 ERR-02 with fields[]<br>TC-T0-08-02: Throw unexpected error: 500 ERR-11, no stack trace |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-09 — Validation pipe & base schemas

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | VAL-xx, SEC-40…43 |
| Specification reference | API-CONTRACTS §11; SECURITY-DESIGN §7; PLAN WP-0.4 |
| Description | Zod validation pipe using shared schemas; reject unknown properties; UUID, date (YYYY-MM-DD), time (HH:mm), string normalisation (NFC, trim). |
| Dependencies | T0-08, T0-24 |
| Acceptance criteria | • Unknown JSON properties rejected (ERR-02)<br>• Invalid UUID in path rejected |
| Test cases | TC-T0-09-01: POST with extra field: ERR-02<br>TC-T0-09-02: GET with id 'abc': ERR-02<br>TC-T0-09-03: Name '  Asha ' stored as 'Asha' |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-10 — Clock & office time-zone helpers

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-04, BR-22 |
| Specification reference | ARCH §5.1, §6.1; DB §5.5; PLAN WP-0.4 |
| Description | Injectable Clock (real + fake); helpers converting office-local date+time ↔ UTC and deriving office-local date, using OFFICE_TIMEZONE. |
| Dependencies | T0-06 |
| Acceptance criteria | • All time reads go through Clock<br>• Conversions correct across DST changes |
| Test cases | TC-T0-10-01: Fake clock advanced 15 min: services see new time<br>TC-T0-10-02: Local 10:00 on a DST change day converts correctly<br>TC-T0-10-03: UTC instant maps to correct office-local date near midnight |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-11 — Health endpoints

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-05 |
| Specification reference | API-CONTRACTS §10; PLAN WP-0.4 |
| Description | GET /health/live and /health/ready (DB, Redis, storage checks); no business data. |
| Dependencies | T0-06, T0-12, T0-15, T0-18 |
| Acceptance criteria | • Ready returns 503 when a dependency is down |
| Test cases | TC-T0-11-01: Stop Redis: /health/ready 503<br>TC-T0-11-02: All up: 200 with checks ok |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | — |

### T0-12 — Prisma, enums, migrations & DB roles

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-03 |
| Specification reference | DB §1, §4, §11; PLAN WP-0.5 |
| Description | Prisma setup; enums (user_role, interview_status, file_kind, notification_*, audit_*); migration pipeline; DB roles app_rw, app_migrator, app_retention, app_readonly with grants. |
| Dependencies | T0-05, T0-06 |
| Acceptance criteria | • Migrations apply from empty DB<br>• app_rw has no DELETE on protected tables |
| Test cases | TC-T0-12-01: Run migrations twice: idempotent<br>TC-T0-12-02: As app_rw, DELETE from audit_logs: permission denied |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-13 — Baseline tables

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | BR-01, FR-005 |
| Specification reference | DB §5.1, §5.4, §5.10, §5.11, §5.13; PLAN WP-0.5 |
| Description | Create roles (seed 3 rows, read-only), settings (seed MOD-02 values), files, outbox_events, retention_runs. |
| Dependencies | T0-12 |
| Acceptance criteria | • roles has exactly TA, INTERVIEWER, RECEPTIONIST<br>• settings seeded with approved values, editable=false |
| Test cases | TC-T0-13-01: Insert 4th role as app_rw: denied<br>TC-T0-13-02: Read settings: 6 keys with approved values |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-2, OI-8 |

### T0-14 — Audit log table & service

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | OI-70, SEC-50…52 |
| Specification reference | DB §5.12; SECURITY-DESIGN §8; PLAN WP-0.8 |
| Description | audit_logs table + trigger blocking UPDATE/DELETE; service writing in the caller's transaction with allow-listed details keys. |
| Dependencies | T0-12 |
| Acceptance criteria | • Audit row committed/rolled back with business change<br>• Non-allow-listed detail keys rejected |
| Test cases | TC-T0-14-01: Business TX rolls back: no audit row<br>TC-T0-14-02: UPDATE audit_logs: rejected by trigger (SEC-AC-08)<br>TC-T0-14-03: details with 'email' key: rejected |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-70, OI-71 |

### T0-15 — Job queue infrastructure

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-04 |
| Specification reference | ARCH §8; PLAN WP-0.6 |
| Description | BullMQ connection, queue registry (no-show, overtime, day-end, retention, notifications, maintenance), worker bootstrap, retry/backoff defaults, internal-only queue dashboard. |
| Dependencies | T0-06, T0-05 |
| Acceptance criteria | • Jobs survive worker restart<br>• Dashboard not reachable from public route |
| Test cases | TC-T0-15-01: Enqueue delayed job, restart worker: job still runs<br>TC-T0-15-02: Request dashboard via public URL: 404 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-16 — Transactional outbox

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-06 |
| Specification reference | ARCH §9.2; DB §5.11; PLAN WP-0.6 |
| Description | Outbox writer (same transaction as business change) and relay job publishing to queues, marking published; idempotent consumers. |
| Dependencies | T0-13, T0-15 |
| Acceptance criteria | • Event published only if TX committed<br>• Each event delivered at least once |
| Test cases | TC-T0-16-01: Rolled-back TX: no event published<br>TC-T0-16-02: Relay crash mid-batch: unpublished rows re-sent |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-17 — Reconciliation job skeleton

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-05 |
| Specification reference | ARCH §8.1, §8.5; PLAN WP-0.6 |
| Description | Repeatable maintenance job (every minute) with pluggable checks; later tasks register No-Show and alert reconcilers. |
| Dependencies | T0-15 |
| Acceptance criteria | • Job runs every minute and logs registered checks |
| Test cases | TC-T0-17-01: Register dummy check: called each minute<br>TC-T0-17-02: Check throws: job logs error and continues |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T0-18 — Object storage adapter & signed URLs

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-07, SEC-24…26 |
| Specification reference | ARCH §10; SECURITY-DESIGN §6; PLAN WP-0.7 |
| Description | S3-compatible adapter (MinIO locally), private bucket with public access blocked, encryption at rest, random keys, pre-signed GET URL service with configurable expiry. |
| Dependencies | T0-05, T0-06 |
| Acceptance criteria | • Objects not publicly readable<br>• Signed URL expires after configured time |
| Test cases | TC-T0-18-01: Anonymous GET of object: denied<br>TC-T0-18-02: Signed URL used after expiry: denied (SEC-AC-04) |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-80 |

### T0-19 — Upload validation pipeline

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | VAL-05, VAL-12, SEC-23, SEC-44 |
| Specification reference | ARCH §10.1; SECURITY-DESIGN §6, §7.2; PLAN WP-0.7 |
| Description | Streaming upload handling: size limit (config), type from magic bytes, image decode + re-encode JPEG + EXIF/GPS strip + pixel limit; resume type allow-list (config); writes files row. |
| Dependencies | T0-18, T0-13 |
| Acceptance criteria | • Renamed non-image rejected<br>• Stored photos contain no EXIF |
| Test cases | TC-T0-19-01: Upload .exe renamed .jpg: ERR-02 (SEC-AC-06)<br>TC-T0-19-02: Upload JPEG with GPS EXIF: stored copy has none (SEC-AC-03)<br>TC-T0-19-03: Upload decompression bomb: rejected |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-16, OI-22 |

### T0-20 — Security headers, CORS & body limits

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | SEC §10 |
| Specification reference | SECURITY-DESIGN §7.3, §10; PLAN WP-0.9 |
| Description | helmet with CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy (camera only on reception), frame-ancestors none; CORS for SPA origin; JSON body size limit. |
| Dependencies | T0-06 |
| Acceptance criteria | • Headers present on all responses<br>• Cross-origin request from other origin blocked |
| Test cases | TC-T0-20-01: Inspect response headers: all present<br>TC-T0-20-02: Oversized JSON body: 413/ERR-02 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T0-21 — Rate limiting & CSRF middleware

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | SEC-05, SEC-10 |
| Specification reference | SECURITY-DESIGN §4; API-CONTRACTS §1.2; PLAN WP-0.9 |
| Description | Redis-backed rate limiter (ERR-10) and double-submit CSRF check on POST/PUT/PATCH/DELETE (ERR-03). |
| Dependencies | T0-15, T0-08 |
| Acceptance criteria | • Missing/mismatched CSRF header refused<br>• Limit exceeded returns ERR-10 |
| Test cases | TC-T0-21-01: POST without X-XSRF-TOKEN: ERR-03 (SEC-AC-09)<br>TC-T0-21-02: Exceed limit: 429 ERR-10 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-23 |

### T0-22 — Frontend skeleton

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-11 |
| Specification reference | ARCH §4; PLAN WP-0.10 |
| Description | Vite + React 19 + React Router + TanStack Query + MUI theme; app shell, layout, not-found and error pages. |
| Dependencies | T0-01 |
| Acceptance criteria | • App builds and serves shell<br>• Unknown route shows not-found page |
| Test cases | TC-T0-22-01: Build production bundle: succeeds<br>TC-T0-22-02: Navigate to /xyz: not-found page |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-23 — Frontend HTTP client

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | API §1.4 |
| Specification reference | ARCH §4.5; PLAN WP-0.10 |
| Description | Typed fetch wrapper: sends cookies + CSRF header, maps ERR codes (ERR-01 → login redirect, ERR-02 → field errors, ERR-03/04 → not-available). |
| Dependencies | T0-22, T0-24 |
| Acceptance criteria | • Every API call uses the client<br>• Error codes mapped consistently |
| Test cases | TC-T0-23-01: Mock 401: redirect to /login<br>TC-T0-23-02: Mock ERR-02 with fields: errors bound to form fields |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-24 — Shared package: enums, constants, error codes

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | ADR-08 |
| Specification reference | ARCH §15; PLAN WP-0.11 |
| Description | packages/shared with roles, statuses, ERR codes, constants (30/45/60, 10/15/30, max 2, 15 min, 10 min) and base Zod schemas. |
| Dependencies | T0-01 |
| Acceptance criteria | • Used by both web and api<br>• No duplicate definitions elsewhere |
| Test cases | TC-T0-24-01: Import enums in web and api: compiles<br>TC-T0-24-02: Search repo for literal duration list outside shared: none |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-25 — Test harness & AC traceability report

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | PP-7 |
| Specification reference | ARCH §17; IMPLEMENTATION-PLAN §7; PLAN WP-0.12 |
| Description | Vitest, Supertest, Testcontainers (PG/Redis/MinIO), fake-clock utilities, Playwright scaffold; CI report listing AC IDs without tests. |
| Dependencies | T0-03, T0-10 |
| Acceptance criteria | • Integration tests run against containers<br>• Traceability report generated in CI |
| Test cases | TC-T0-25-01: Sample integration test passes in CI<br>TC-T0-25-02: Remove a test for an AC: report lists that AC |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T0-26 — M0 gate review

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | M0 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M0) |
| Description | Verify M0 exit criteria and demo empty secured app in test environment. |
| Dependencies | T0-04, T0-07, T0-11, T0-14, T0-16, T0-17, T0-19, T0-20, T0-21, T0-23, T0-25 |
| Acceptance criteria | • All M0 criteria met and recorded |
| Test cases | TC-T0-26-01: Run M0 checklist: all items pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 5. Phase 1 — Identity & Access (MOD-01, MOD-02)

**Milestone:** M1 Secure access

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T1-01 | Users table | MOD-01 Auth & Users | FR-003, FR-004, VAL-17, VAL-18 | P1 | Not Started | T0-13 |
| T1-02 | Password hashing service | MOD-01 Auth & Users | VAL-19, SEC-03 | P1 | Not Started | T1-01 |
| T1-03 | First-TA bootstrap | MOD-01 Auth & Users | SEC-02 | P1 | Not Started | T1-02, T0-14 |
| T1-04 | Session store & AuthGuard | MOD-01 Auth & Users | FR-001, NFR-01, SEC-08 | P1 | Not Started | T0-15, T1-01 |
| T1-05 | POST /auth/login | MOD-01 Auth & Users | FR-001 | P1 | Not Started | T1-02, T1-04, T0-21, T0-14 |
| T1-06 | GET /auth/me | MOD-01 Auth & Users | FR-001, FR-002 | P2 | Not Started | T1-04 |
| T1-07 | Permission map & guard | MOD-01 Auth & Users | FR-002, NFR-02, PERM-01…19 | P1 | Not Started | T1-04 |
| T1-08 | Ownership policy framework | MOD-01 Auth & Users | NFR-03, FR-002 | P1 | Not Started | T1-07 |
| T1-09 | ACCESS_DENIED auditing & metric | MOD-01 Auth & Users | SEC §5.4, §8.5 | P3 | Not Started | T1-07, T0-14 |
| T1-10 | POST /users | MOD-01 Auth & Users | FR-003, FR-004, VAL-17…19 | P1 | Not Started | T1-07, T1-02 |
| T1-11 | GET /users?role=INTERVIEWER | MOD-01 Auth & Users | FR-009, FR-013 | P1 | Not Started | T1-10 |
| T1-12 | GET /settings | MOD-02 Settings | FR-005 | P2 | Not Started | T0-13, T1-07 |
| T1-13 | PUT /settings/{key} (inactive) | MOD-02 Settings | FR-005 | P3 | Not Started | T1-12 |
| T1-14 | Settings provider for modules | MOD-02 Settings | FR-005 | P1 | Not Started | T1-12 |
| T1-15 | Login page & session bootstrap | Frontend (MOD-01/02) | FR-001 | P1 | Not Started | T0-23, T1-05, T1-06 |
| T1-16 | Role-guarded routing | Frontend (MOD-01/02) | FR-002 | P1 | Not Started | T1-15 |
| T1-17 | User management page | Frontend (MOD-01/02) | FR-003, FR-004 | P2 | Not Started | T1-16, T1-10, T1-11 |
| T1-18 | Settings page (read-only) | Frontend (MOD-01/02) | FR-005 | P3 | Not Started | T1-16, T1-12 |
| T1-19 | RBAC test matrix generator | Platform | NFR-02, NFR-03 | P1 | Not Started | T1-07, T1-08, T0-25 |
| T1-20 | M1 gate review | Milestone | M1 | P1 | Not Started | T1-03, T1-09, T1-13, T1-14, T1-17, T1-18, T1-19 |

### T1-01 — Users table

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-003, FR-004, VAL-17, VAL-18 |
| Specification reference | DB §5.2; MOD-01 §3 |
| Description | Create users table (citext email unique, role FK, is_active, display_name nullable, created_by). |
| Dependencies | T0-13 |
| Acceptance criteria | • Email unique (case rule per OI-37)<br>• Role required and single |
| Test cases | TC-T1-01-01: Insert duplicate email: rejected<br>TC-T1-01-02: Insert user without role: rejected |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-31, OI-37, OI-3 |

### T1-02 — Password hashing service

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | VAL-19, SEC-03 |
| Specification reference | SECURITY-DESIGN §4; MOD-01 §5 |
| Description | argon2id hashing/verification with configurable parameters; password policy validator as config placeholder. |
| Dependencies | T1-01 |
| Acceptance criteria | • Hashes are argon2id with salt<br>• Policy rules come from config |
| Test cases | TC-T1-02-01: Hash same password twice: different hashes, both verify<br>TC-T1-02-02: Policy placeholder rejects empty password |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-23 |

### T1-03 — First-TA bootstrap

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | SEC-02 |
| Specification reference | SECURITY-DESIGN §4; MOD-01 §3.1 |
| Description | One-time, audited command to create the first TA account in a new environment. |
| Dependencies | T1-02, T0-14 |
| Acceptance criteria | • Runs only when no TA exists<br>• Creates audit USER_CREATED (actor SYSTEM) |
| Test cases | TC-T1-03-01: Run on empty DB: TA created<br>TC-T1-03-02: Run again: refuses |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-32 |

### T1-04 — Session store & AuthGuard

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-001, NFR-01, SEC-08 |
| Specification reference | SECURITY-DESIGN §4; ARCH §11.1 |
| Description | Redis session (random ID, role, timestamps), cookie issuing/rotation, AuthGuard returning ERR-01; timeouts from config. |
| Dependencies | T0-15, T1-01 |
| Acceptance criteria | • Unauthenticated request → ERR-01 (AC-001.3)<br>• Session ID rotates on login |
| Test cases | TC-T1-04-01: Call protected endpoint without cookie: ERR-01<br>TC-T1-04-02: Expired session: ERR-01<br>TC-T1-04-03: Login twice: different session IDs |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-23 |

### T1-05 — POST /auth/login

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-001 |
| Specification reference | MOD-01 AUTH-API-01; API-CONTRACTS §3 |
| Description | Validate input, rate limit, constant-time verify (dummy hash for unknown email), generic error, create session, set sid + XSRF cookies, audit LOGIN_*. |
| Dependencies | T1-02, T1-04, T0-21, T0-14 |
| Acceptance criteria | • AC-001.1, AC-001.2, AC-001.4<br>• SEC-AC-01 |
| Test cases | TC-T1-05-01: Valid credentials: 200 + cookies<br>TC-T1-05-02: Wrong password and unknown email: identical ERR-01<br>TC-T1-05-03: 11th rapid failure: ERR-10<br>TC-T1-05-04: No SSO option in response/UI |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-23 |

### T1-06 — GET /auth/me

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-001, FR-002 |
| Specification reference | MOD-01 AUTH-API-02 |
| Description | Return current user id, email, role. |
| Dependencies | T1-04 |
| Acceptance criteria | • Returns caller only |
| Test cases | TC-T1-06-01: Logged in TA: own data<br>TC-T1-06-02: No session: ERR-01 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T1-07 — Permission map & guard

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-002, NFR-02, PERM-01…19 |
| Specification reference | SECURITY-DESIGN §5; SRS §3.1 |
| Description | Static role→permission map (PERM-01…19), @RequirePermission decorator, deny-by-default build/test check for undeclared endpoints. |
| Dependencies | T1-04 |
| Acceptance criteria | • AC-002.1, AC-002.3<br>• Endpoint without permission declaration fails test |
| Test cases | TC-T1-07-01: Interviewer calls TA endpoint: ERR-03<br>TC-T1-07-02: Receptionist calls analytics: ERR-03<br>TC-T1-07-03: Add undecorated route: CI test fails |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T1-08 — Ownership policy framework

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | NFR-03, FR-002 |
| Specification reference | SECURITY-DESIGN §5.2 |
| Description | Reusable ownership policies (e.g. InterviewerOwnsInterview) and repository query scoping helpers. |
| Dependencies | T1-07 |
| Acceptance criteria | • AC-002.2 |
| Test cases | TC-T1-08-01: Policy denies non-owner: ERR-03<br>TC-T1-08-02: Scoped query never returns others' rows |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T1-09 — ACCESS_DENIED auditing & metric

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | SEC §5.4, §8.5 |
| Specification reference | SECURITY-DESIGN §5.4 |
| Description | Every ERR-03 writes audit ACCESS_DENIED and increments a metric for alerting. |
| Dependencies | T1-07, T0-14 |
| Acceptance criteria | • Denials audited without personal data |
| Test cases | TC-T1-09-01: Trigger denial: audit row with actor, action, entity<br>TC-T1-09-02: Metric counter increments |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | — |

### T1-10 — POST /users

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-003, FR-004, VAL-17…19 |
| Specification reference | MOD-01 AUTH-API-03; API-CONTRACTS §3 |
| Description | TA creates user with email, password, single role; ERR-05 on duplicate email; audit USER_CREATED. |
| Dependencies | T1-07, T1-02 |
| Acceptance criteria | • AC-003.1, AC-003.3, AC-004.1 |
| Test cases | TC-T1-10-01: TA creates Interviewer: 201, can log in<br>TC-T1-10-02: Two roles or none: ERR-02<br>TC-T1-10-03: Duplicate email: ERR-05<br>TC-T1-10-04: Interviewer calls endpoint: ERR-03 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-17, OI-73, OI-31 |

### T1-11 — GET /users?role=INTERVIEWER

| Field | Value |
|---|---|
| Module | MOD-01 Auth & Users |
| Linked requirement | FR-009, FR-013 |
| Specification reference | MOD-01 AUTH-API-04 |
| Description | List active interviewers for selection; other roles rejected until OI-35. |
| Dependencies | T1-10 |
| Acceptance criteria | • Only INTERVIEWER accepted |
| Test cases | TC-T1-11-01: role=INTERVIEWER: list<br>TC-T1-11-02: role=TA: ERR-02 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-35 |

### T1-12 — GET /settings

| Field | Value |
|---|---|
| Module | MOD-02 Settings |
| Linked requirement | FR-005 |
| Specification reference | MOD-02 SET-API-01; DB §5.10 |
| Description | Return all settings with editable flags (TA only). |
| Dependencies | T0-13, T1-07 |
| Acceptance criteria | • AC-005.1 |
| Test cases | TC-T1-12-01: TA: 6 settings<br>TC-T1-12-02: Interviewer: ERR-03 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-2 |

### T1-13 — PUT /settings/{key} (inactive)

| Field | Value |
|---|---|
| Module | MOD-02 Settings |
| Linked requirement | FR-005 |
| Specification reference | MOD-02 SET-API-02; C-3 |
| Description | Implement update with per-key validation, but every key editable=false until OI-2 → ERR-03. |
| Dependencies | T1-12 |
| Acceptance criteria | • Non-editable key refused |
| Test cases | TC-T1-13-01: PUT any key now: ERR-03<br>TC-T1-13-02: Unknown key: ERR-04 |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | OI-2, OI-38 |

### T1-14 — Settings provider for modules

| Field | Value |
|---|---|
| Module | MOD-02 Settings |
| Linked requirement | FR-005 |
| Specification reference | MOD-02 §8 |
| Description | Typed read API for other modules (durations, extension options, grace, repeat interval, end of day). |
| Dependencies | T1-12 |
| Acceptance criteria | • Modules read values only through provider |
| Test cases | TC-T1-14-01: Provider returns seeded values<br>TC-T1-14-02: Missing end-of-day (OI-8) reported as not configured |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-8 |

### T1-15 — Login page & session bootstrap

| Field | Value |
|---|---|
| Module | Frontend (MOD-01/02) |
| Linked requirement | FR-001 |
| Specification reference | ARCH §4.3; MOD-01 §4 |
| Description | Login form (shared schema), call /auth/me on load, redirect by role. |
| Dependencies | T0-23, T1-05, T1-06 |
| Acceptance criteria | • Generic error shown on failure |
| Test cases | TC-T1-15-01: Valid login: lands on role area<br>TC-T1-15-02: Invalid: generic message |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-36, OI-34 |

### T1-16 — Role-guarded routing

| Field | Value |
|---|---|
| Module | Frontend (MOD-01/02) |
| Linked requirement | FR-002 |
| Specification reference | ARCH §4.3 |
| Description | Routes declare allowed roles; role-home map; hidden navigation for other roles. |
| Dependencies | T1-15 |
| Acceptance criteria | • Wrong-role route shows not-available |
| Test cases | TC-T1-16-01: Receptionist opens /ta/interviews: not-available<br>TC-T1-16-02: TA sees TA nav only |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-36 |

### T1-17 — User management page

| Field | Value |
|---|---|
| Module | Frontend (MOD-01/02) |
| Linked requirement | FR-003, FR-004 |
| Specification reference | MOD-01 §4 |
| Description | TA page to create users (email, password, one role) and list interviewers. |
| Dependencies | T1-16, T1-10, T1-11 |
| Acceptance criteria | • Single role selection only |
| Test cases | TC-T1-17-01: Create Receptionist: success<br>TC-T1-17-02: Duplicate email: inline error |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-35 |

### T1-18 — Settings page (read-only)

| Field | Value |
|---|---|
| Module | Frontend (MOD-01/02) |
| Linked requirement | FR-005 |
| Specification reference | MOD-02 §4 |
| Description | Display settings with not-editable state. |
| Dependencies | T1-16, T1-12 |
| Acceptance criteria | • No edit controls while editable=false |
| Test cases | TC-T1-18-01: TA sees values read-only |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | OI-2 |

### T1-19 — RBAC test matrix generator

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | NFR-02, NFR-03 |
| Specification reference | SECURITY-DESIGN §5.6 |
| Description | Generate tests for every endpoint × role × owner/non-owner from the permission map; runs in CI. |
| Dependencies | T1-07, T1-08, T0-25 |
| Acceptance criteria | • Every endpoint covered<br>• New endpoint without matrix row fails CI |
| Test cases | TC-T1-19-01: Matrix run: all expected statuses<br>TC-T1-19-02: Remove a row: CI fails |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T1-20 — M1 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M1 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M1) |
| Description | Verify MOD-01/02 ACs, RBAC matrix, SEC-AC-01/09; demo user creation and role logins. |
| Dependencies | T1-03, T1-09, T1-13, T1-14, T1-17, T1-18, T1-19 |
| Acceptance criteria | • All M1 criteria met |
| Test cases | TC-T1-20-01: Run M1 checklist: pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 6. Phase 2 — Candidates & Scheduling (MOD-03, MOD-04)

**Milestone:** M2 Interviews can be scheduled

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T2-01 | Candidates table | MOD-03 Candidates | FR-006, FR-007, BR-04, FR-046 | P1 | Not Started | T1-01, T0-19 |
| T2-02 | Candidate create service | MOD-03 Candidates | FR-006, FR-007, VAL-01…04 | P1 | Not Started | T2-01, T1-07 |
| T2-03 | POST /candidates (multipart with resume) | MOD-03 Candidates | FR-006, VAL-05 | P1 | Not Started | T2-02, T0-19 |
| T2-04 | GET /candidates search | MOD-03 Candidates | FR-008, FR-009 | P2 | Not Started | T2-02 |
| T2-05 | GET /candidates/{id} | MOD-03 Candidates | FR-007, FR-008 | P2 | Not Started | T2-02 |
| T2-06 | Resume download link | MOD-03 Candidates | FR-006, SEC-26 | P2 | Not Started | T2-03, T0-18 |
| T2-07 | Candidate create form | Frontend (MOD-03) | FR-006, FR-007 | P2 | Not Started | T1-16, T2-03 |
| T2-08 | Candidate search & detail pages | Frontend (MOD-03) | FR-008 | P3 | Not Started | T2-04, T2-05, T2-06 |
| T2-09 | Interviews table & triggers | MOD-04 Scheduling | FR-009, BR-05, BR-06, BR-08 | P1 | Not Started | T2-01, T1-01 |
| T2-10 | Interview state machine (domain) | MOD-04 Scheduling | SRS §4, BR-12 | P1 | Not Started | T0-24 |
| T2-11 | Schedule time mapping | MOD-04 Scheduling | BR-22, VAL-08 | P1 | Not Started | T0-10, T2-09 |
| T2-12 | Interviewer overlap query | MOD-04 Scheduling | FR-011, BR-07 | P1 | Not Started | T2-09 |
| T2-13 | POST /interviews | MOD-04 Scheduling | FR-009, FR-010, FR-011, FR-016 | P1 | Not Started | T2-10, T2-11, T2-12, T1-11, T2-02, T1-14, T0-16 |
| T2-14 | GET /interviews & /interviews/{id} | MOD-04 Scheduling | FR-017 | P2 | Not Started | T2-13 |
| T2-15 | PATCH /interviews/{id}/schedule | MOD-04 Scheduling | FR-012, FR-014, FR-011 | P1 | Not Started | T2-13 |
| T2-16 | PATCH /interviews/{id}/interviewer | MOD-04 Scheduling | FR-013, FR-011 | P1 | Not Started | T2-13 |
| T2-17 | Verify no cancellation path | MOD-04 Scheduling | FR-015, BR-08 | P3 | Not Started | T2-14 |
| T2-18 | Schedule interview form | Frontend (MOD-04) | FR-009…011 | P1 | Not Started | T2-13, T2-07 |
| T2-19 | Interview list & detail | Frontend (MOD-04) | FR-017 | P2 | Not Started | T2-14 |
| T2-20 | Reschedule & reassign dialogs | Frontend (MOD-04) | FR-012…014 | P2 | Not Started | T2-15, T2-16, T2-19 |
| T2-21 | M2 gate review | Milestone | M2 | P1 | Not Started | T2-06, T2-08, T2-17, T2-18, T2-20 |

### T2-01 — Candidates table

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-006, FR-007, BR-04, FR-046 |
| Specification reference | DB §5.3, §6 |
| Description | Create candidates table with unique email/phone, purge_after/purged_at, live/purged CHECKs, trigram name index. |
| Dependencies | T1-01, T0-19 |
| Acceptance criteria | • Duplicate email/phone rejected by DB<br>• Purged row allows NULL personal fields |
| Test cases | TC-T2-01-01: Insert duplicate phone: unique violation<br>TC-T2-01-02: Set purged_at with name present: CHECK fails |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-15, OI-37 |

### T2-02 — Candidate create service

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-006, FR-007, VAL-01…04 |
| Specification reference | MOD-03 CAN-WF-01; API-CONTRACTS §5 |
| Description | Validate fields, normalise phone/email, check duplicates (ERR-05 with existing record), set purge_after, audit CANDIDATE_CREATED / DUPLICATE_BLOCKED. |
| Dependencies | T2-01, T1-07 |
| Acceptance criteria | • AC-006.1, AC-006.2, AC-006.3, AC-007.1, AC-007.2 |
| Test cases | TC-T2-02-01: Valid data: created<br>TC-T2-02-02: Missing phone: ERR-02<br>TC-T2-02-03: Existing email (any case per OI-37): ERR-05 with existing id<br>TC-T2-02-04: No experience/notes fields accepted |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-29, OI-15 |

### T2-03 — POST /candidates (multipart with resume)

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-006, VAL-05 |
| Specification reference | MOD-03 CAN-API-01 |
| Description | Multipart endpoint combining create service and resume upload via pipeline; compensating delete of object on failure. |
| Dependencies | T2-02, T0-19 |
| Acceptance criteria | • Resume stored privately<br>• No orphan object on failed create |
| Test cases | TC-T2-03-01: Create with PDF resume: 201 with fileName<br>TC-T2-03-02: Duplicate after upload: object deleted, ERR-05<br>TC-T2-03-03: Disallowed resume type: ERR-02 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-16 |

### T2-04 — GET /candidates search

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-008, FR-009 |
| Specification reference | MOD-03 CAN-API-02 |
| Description | Search by query (name/email/phone), paginated, excludes purged. |
| Dependencies | T2-02 |
| Acceptance criteria | • Purged candidates excluded |
| Test cases | TC-T2-04-01: Search 'Asha': match returned<br>TC-T2-04-02: Purged candidate: not returned |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-33 |

### T2-05 — GET /candidates/{id}

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-007, FR-008 |
| Specification reference | MOD-03 CAN-API-03 |
| Description | Candidate details with list of interviews. |
| Dependencies | T2-02 |
| Acceptance criteria | • AC-008.1 (after T2-13) |
| Test cases | TC-T2-05-01: Existing: 200 with interviews[]<br>TC-T2-05-02: Unknown/purged: ERR-04 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T2-06 — Resume download link

| Field | Value |
|---|---|
| Module | MOD-03 Candidates |
| Linked requirement | FR-006, SEC-26 |
| Specification reference | MOD-03 CAN-API-04; API-CONTRACTS §5 |
| Description | Issue short-lived signed URL (TA only), audit RESUME_ACCESSED. |
| Dependencies | T2-03, T0-18 |
| Acceptance criteria | • Link expires per config |
| Test cases | TC-T2-06-01: TA requests link: url + expiresAt<br>TC-T2-06-02: Interviewer requests: ERR-03<br>TC-T2-06-03: Expired link: storage denies |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-39 |

### T2-07 — Candidate create form

| Field | Value |
|---|---|
| Module | Frontend (MOD-03) |
| Linked requirement | FR-006, FR-007 |
| Specification reference | MOD-03 §4 |
| Description | Form with shared Zod schema, resume picker, duplicate error showing existing record link. |
| Dependencies | T1-16, T2-03 |
| Acceptance criteria | • Client validation mirrors server |
| Test cases | TC-T2-07-01: Submit empty: field errors<br>TC-T2-07-02: Duplicate: message + link to existing |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T2-08 — Candidate search & detail pages

| Field | Value |
|---|---|
| Module | Frontend (MOD-03) |
| Linked requirement | FR-008 |
| Specification reference | MOD-03 §4 |
| Description | Search list, detail with interviews and resume link. |
| Dependencies | T2-04, T2-05, T2-06 |
| Acceptance criteria | • Resume opens via signed link |
| Test cases | TC-T2-08-01: Search and open detail<br>TC-T2-08-02: Click resume: downloads |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | — |

### T2-09 — Interviews table & triggers

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-009, BR-05, BR-06, BR-08 |
| Specification reference | DB §5.5, §6 |
| Description | Create interviews table with CHECKs, transition trigger (T-1…T-8), role trigger, indexes incl. GiST overlap index; no DELETE grant. |
| Dependencies | T2-01, T1-01 |
| Acceptance criteria | • Invalid duration rejected<br>• Illegal status change rejected by DB |
| Test cases | TC-T2-09-01: Insert duration 50: CHECK fails<br>TC-T2-09-02: Update SCHEDULED→COMPLETED: trigger rejects<br>TC-T2-09-03: interviewer_id = TA user: trigger rejects |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T2-10 — Interview state machine (domain)

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | SRS §4, BR-12 |
| Specification reference | SRS §4.2; ARCH §5.3 |
| Description | Pure TypeScript state machine with transitions T-1…T-8 and guard results; no framework dependencies. |
| Dependencies | T0-24 |
| Acceptance criteria | • Only T-1…T-8 allowed |
| Test cases | TC-T2-10-01: Every allowed transition: ok<br>TC-T2-10-02: Every other pair: INVALID_STATE |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T2-11 — Schedule time mapping

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | BR-22, VAL-08 |
| Specification reference | DB §5.5; ARCH §6.1 |
| Description | Convert scheduledDate + scheduledStartTime (office) to scheduled_start_at/end_at and scheduled_date_local. |
| Dependencies | T0-10, T2-09 |
| Acceptance criteria | • Round-trip returns the same local values |
| Test cases | TC-T2-11-01: 10:00 + 45 → end 10:45 local<br>TC-T2-11-02: Date near midnight correct |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-25 |

### T2-12 — Interviewer overlap query

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-011, BR-07 |
| Specification reference | MOD-04 SCH-WF; DB §8 |
| Description | Find overlapping interviews for interviewer (excluding self); statuses counted configurable pending OI-42. |
| Dependencies | T2-09 |
| Acceptance criteria | • Overlaps detected using range index |
| Test cases | TC-T2-12-01: 09:30–10:30 vs 10:00–10:45: conflict<br>TC-T2-12-02: Back-to-back 10:00–10:45 vs 10:45: per OI-42 rule |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-42 |

### T2-13 — POST /interviews

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-009, FR-010, FR-011, FR-016 |
| Specification reference | MOD-04 SCH-API-01; API-CONTRACTS §6 |
| Description | Validate (VAL-06…09), conflict handshake (ERR-07 / acknowledgeConflict), record scheduled_by, write EVT-01 to outbox, audit. |
| Dependencies | T2-10, T2-11, T2-12, T1-11, T2-02, T1-14, T0-16 |
| Acceptance criteria | • AC-009.1–3, AC-010.1, AC-011.1–2, AC-016.1 |
| Test cases | TC-T2-13-01: Valid: 201 SCHEDULED<br>TC-T2-13-02: Duration 50: ERR-02<br>TC-T2-13-03: Overlap: ERR-07 then 201 with acknowledge<br>TC-T2-13-04: Room field: ERR-02<br>TC-T2-13-05: Outbox has InterviewScheduled |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-25, OI-42 |

### T2-14 — GET /interviews & /interviews/{id}

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-017 |
| Specification reference | MOD-04 SCH-API-02/03 |
| Description | List with proposal filters/pagination and detail with extensions (TA only). |
| Dependencies | T2-13 |
| Acceptance criteria | • AC-017.1 |
| Test cases | TC-T2-14-01: Interviews by two TAs: both listed<br>TC-T2-14-02: Interviewer calls: ERR-03 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-33 |

### T2-15 — PATCH /interviews/{id}/schedule

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-012, FR-014, FR-011 |
| Specification reference | MOD-04 SCH-API-04 |
| Description | Reschedule from SCHEDULED or NO_SHOW only; version check; reschedule_count; EVT-02; conflict handshake. |
| Dependencies | T2-13 |
| Acceptance criteria | • AC-012.1–3, AC-014.1 |
| Test cases | TC-T2-15-01: Scheduled: new time, still SCHEDULED<br>TC-T2-15-02: No-Show: becomes SCHEDULED<br>TC-T2-15-03: Checked-in: ERR-06 (C-1)<br>TC-T2-15-04: Stale version: ERR-06 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-7, OI-12, OI-40 |

### T2-16 — PATCH /interviews/{id}/interviewer

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-013, FR-011 |
| Specification reference | MOD-04 SCH-API-05 |
| Description | Reassign from SCHEDULED only; must differ; EVT-03 with previous interviewer; conflict handshake. |
| Dependencies | T2-13 |
| Acceptance criteria | • AC-013.1, AC-013.2 |
| Test cases | TC-T2-16-01: Reassign A→B: B owns it<br>TC-T2-16-02: Same interviewer: ERR-02<br>TC-T2-16-03: No-Show: ERR-06 (C-2) |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-7, OI-46 |

### T2-17 — Verify no cancellation path

| Field | Value |
|---|---|
| Module | MOD-04 Scheduling |
| Linked requirement | FR-015, BR-08 |
| Specification reference | MOD-04 §7; API-CONTRACTS §2 |
| Description | Automated test asserting no cancel/delete/history endpoint exists and no CANCELLED status. |
| Dependencies | T2-14 |
| Acceptance criteria | • AC-015.1 |
| Test cases | TC-T2-17-01: DELETE /interviews/{id}: 404/405<br>TC-T2-17-02: OpenAPI has no cancel operation |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | — |

### T2-18 — Schedule interview form

| Field | Value |
|---|---|
| Module | Frontend (MOD-04) |
| Linked requirement | FR-009…011 |
| Specification reference | MOD-04 §4 |
| Description | Candidate & interviewer pickers, date/time, duration 30/45/60, conflict confirmation dialog. |
| Dependencies | T2-13, T2-07 |
| Acceptance criteria | • Only 30/45/60 offered<br>• Conflict dialog lists conflicts |
| Test cases | TC-T2-18-01: Schedule normally<br>TC-T2-18-02: Confirm through conflict dialog |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T2-19 — Interview list & detail

| Field | Value |
|---|---|
| Module | Frontend (MOD-04) |
| Linked requirement | FR-017 |
| Specification reference | MOD-04 §4 |
| Description | Filterable list and detail view (status, times, auto-closed flag). |
| Dependencies | T2-14 |
| Acceptance criteria | • Shows status and flags |
| Test cases | TC-T2-19-01: Filter by status<br>TC-T2-19-02: Open detail |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T2-20 — Reschedule & reassign dialogs

| Field | Value |
|---|---|
| Module | Frontend (MOD-04) |
| Linked requirement | FR-012…014 |
| Specification reference | MOD-04 §4 |
| Description | Actions available only in allowed statuses; handles ERR-06/07. |
| Dependencies | T2-15, T2-16, T2-19 |
| Acceptance criteria | • Disabled for other statuses |
| Test cases | TC-T2-20-01: Reschedule no-show<br>TC-T2-20-02: Reassign with conflict confirm |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T2-21 — M2 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M2 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M2) |
| Description | Verify MOD-03/04 ACs, duplicate and conflict tests, outbox events present. |
| Dependencies | T2-06, T2-08, T2-17, T2-18, T2-20 |
| Acceptance criteria | • All M2 criteria met |
| Test cases | TC-T2-21-01: Run M2 checklist: pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 7. Phase 3 — Notifications, Reception & No-Show (MOD-08, MOD-05, MOD-09)

**Milestone:** M3 Candidate arrival handled

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T3-01 | Notification tables | MOD-08 Notifications | FR-034…038 | P1 | Not Started | T0-12, T1-01 |
| T3-02 | Notification service | MOD-08 Notifications | FR-035…038, BR-19 | P1 | Not Started | T3-01, T0-16, T2-13 |
| T3-03 | Email adapter & templates | MOD-08 Notifications | FR-035…038, NFR-06 | P1 | Not Started | T3-02 |
| T3-04 | Send workers & retry policy | MOD-08 Notifications | NFR-06 | P2 | Not Started | T3-03, T3-05 |
| T3-05 | Web-push adapter | MOD-08 Notifications | FR-034 | P1 | Not Started | T3-01 |
| T3-06 | Push subscription API | MOD-08 Notifications | FR-034 | P1 | Not Started | T3-05, T1-08 |
| T3-07 | Service worker & push opt-in | Frontend (MOD-08) | FR-034 | P2 | Not Started | T3-06, T1-16 |
| T3-08 | Verify no candidate notifications | MOD-08 Notifications | FR-039 | P3 | Not Started | T3-02 |
| T3-09 | Check-ins table & triggers | MOD-05 Reception | FR-021, FR-022, BR-09, BR-10 | P1 | Not Started | T2-01, T0-13 |
| T3-10 | Check-in eligibility service | MOD-05 Reception | FR-019, BR-11, VAL-11 | P1 | Not Started | T2-09, T0-10 |
| T3-11 | Check-in transaction | MOD-05 Reception | FR-021…023, BR-10 | P1 | Not Started | T3-09, T3-10, T0-16, T0-14 |
| T3-12 | POST /reception/check-ins | MOD-05 Reception | FR-020, VAL-12 | P1 | Not Started | T3-11, T0-19 |
| T3-13 | GET /reception/interviews | MOD-05 Reception | FR-018 | P1 | Not Started | T3-10 |
| T3-14 | Photo link endpoint | MOD-05 Reception | FR-020, PERM-19, SEC-26 | P2 | Not Started | T3-12, T0-18 |
| T3-15 | Reception list (tablet) | Frontend (MOD-05) | FR-018 | P2 | Not Started | T3-13, T1-16 |
| T3-16 | Camera capture component | Frontend (MOD-05) | FR-020, SEC-20 | P1 | Not Started | T0-22 |
| T3-17 | Check-in flow screen | Frontend (MOD-05) | FR-019…023 | P1 | Not Started | T3-12, T3-15, T3-16 |
| T3-18 | Schedule No-Show jobs | MOD-09 No-Show | FR-040, BR-16 | P1 | Not Started | T0-15, T2-13, T2-15, T1-14 |
| T3-19 | No-Show handler | MOD-09 No-Show | FR-040, BR-16, BR-17 | P1 | Not Started | T3-18, T3-11 |
| T3-20 | No-Show reconciliation | MOD-09 No-Show | NFR-05 | P2 | Not Started | T3-19, T0-17 |
| T3-21 | M3 gate review | Milestone | M3 | P1 | Not Started | T3-04, T3-07, T3-08, T3-14, T3-17, T3-20 |

### T3-01 — Notification tables

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-034…038 |
| Specification reference | DB §5.8, §5.9 |
| Description | Create notification_logs (dedupe_key unique) and push_subscriptions tables. |
| Dependencies | T0-12, T1-01 |
| Acceptance criteria | • Duplicate dedupe_key rejected |
| Test cases | TC-T3-01-01: Insert same dedupe_key twice: unique violation |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-02 — Notification service

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-035…038, BR-19 |
| Specification reference | MOD-08 NOT-WF; ARCH §9 |
| Description | Consume EVT-01…04/09 from outbox, resolve interviewer recipient(s), build NT-01…09 content, create per-channel logs with dedupe key, enqueue sends. |
| Dependencies | T3-01, T0-16, T2-13 |
| Acceptance criteria | • AC-035.1, AC-036.1, AC-037.1–2, AC-038.1<br>• Recipients are interviewers only |
| Test cases | TC-T3-02-01: Schedule: NT-01 to interviewer<br>TC-T3-02-02: Reassign A→B: NT-03 to B, NT-04 to A<br>TC-T3-02-03: Duplicate event: single log per channel |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-59 |

### T3-03 — Email adapter & templates

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-035…038, NFR-06 |
| Specification reference | MOD-08 §3; SECURITY-DESIGN §10 |
| Description | Provider-agnostic email adapter (SMTP/SES); escaped templates for NT-01…09 with approved fields only. |
| Dependencies | T3-02 |
| Acceptance criteria | • Only approved fields rendered<br>• Variables escaped |
| Test cases | TC-T3-03-01: Mailpit receives NT-01 with name/date/time/duration<br>TC-T3-03-02: Candidate name with <script>: escaped |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-59, OI-80 |

### T3-04 — Send workers & retry policy

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | NFR-06 |
| Specification reference | MOD-08 NOT-WF; DB §5.8 |
| Description | Email and push queue workers; update delivery_status/attempts; retry with configurable backoff. |
| Dependencies | T3-03, T3-05 |
| Acceptance criteria | • Failures recorded; retries per config |
| Test cases | TC-T3-04-01: Provider down: FAILED after N attempts<br>TC-T3-04-02: Recovery: SENT |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-50 |

### T3-05 — Web-push adapter

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-034 |
| Specification reference | MOD-08 §7; ARCH §9.3 |
| Description | VAPID configuration, web-push sending, deletion of expired subscriptions (404/410). |
| Dependencies | T3-01 |
| Acceptance criteria | • Expired subscription removed |
| Test cases | TC-T3-05-01: Send to valid sub: delivered<br>TC-T3-05-02: Endpoint returns 410: subscription deleted |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-06 — Push subscription API

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-034 |
| Specification reference | MOD-08 NOT-API-01/02 |
| Description | Register (idempotent per endpoint) and delete own subscription; Interviewer only. |
| Dependencies | T3-05, T1-08 |
| Acceptance criteria | • Only owner can delete |
| Test cases | TC-T3-06-01: Register twice: one row<br>TC-T3-06-02: TA registers: ERR-03<br>TC-T3-06-03: Delete other's: ERR-03 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-07 — Service worker & push opt-in

| Field | Value |
|---|---|
| Module | Frontend (MOD-08) |
| Linked requirement | FR-034 |
| Specification reference | ARCH §4.4 |
| Description | Service worker showing notifications; interviewer opt-in prompt; handles denied permission (email still used). |
| Dependencies | T3-06, T1-16 |
| Acceptance criteria | • Denied permission does not break app |
| Test cases | TC-T3-07-01: Grant: subscription registered<br>TC-T3-07-02: Deny: info message, no error |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-20 |

### T3-08 — Verify no candidate notifications

| Field | Value |
|---|---|
| Module | MOD-08 Notifications |
| Linked requirement | FR-039 |
| Specification reference | MOD-08 NOT-AC |
| Description | Test that no action sends to candidate email addresses. |
| Dependencies | T3-02 |
| Acceptance criteria | • AC-039.1 |
| Test cases | TC-T3-08-01: Full journey: no mail to candidate address |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | — |

### T3-09 — Check-ins table & triggers

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-021, FR-022, BR-09, BR-10 |
| Specification reference | DB §5.7 |
| Description | Create check_ins with unique (candidate, date), mandatory photo, immutability and role triggers. |
| Dependencies | T2-01, T0-13 |
| Acceptance criteria | • Second check-in same day rejected<br>• checked_in_at not updatable |
| Test cases | TC-T3-09-01: Insert twice same day: unique violation<br>TC-T3-09-02: UPDATE checked_in_at: rejected |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-10 — Check-in eligibility service

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-019, BR-11, VAL-11 |
| Specification reference | MOD-05 REC-WF |
| Description | Determine eligible interviews today (SCHEDULED/NO_SHOW) for a candidate. |
| Dependencies | T2-09, T0-10 |
| Acceptance criteria | • AC-019.1, AC-019.2 |
| Test cases | TC-T3-10-01: Interview today: eligible<br>TC-T3-10-02: Only tomorrow: not eligible |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-11 — Check-in transaction

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-021…023, BR-10 |
| Specification reference | MOD-05 REC-WF; DB §10 |
| Description | One TX: insert check-in (server time), move all today's eligible rounds to CHECKED_IN, outbox EVT-04, audit. |
| Dependencies | T3-09, T3-10, T0-16, T0-14 |
| Acceptance criteria | • AC-021.1–2, AC-022.1–3, AC-023.1 |
| Test cases | TC-T3-11-01: Two rounds: both CHECKED_IN<br>TC-T3-11-02: Already checked in: ERR-05<br>TC-T3-11-03: No-Show round: becomes CHECKED_IN |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-44, OI-6 |

### T3-12 — POST /reception/check-ins

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-020, VAL-12 |
| Specification reference | MOD-05 REC-API-02; API-CONTRACTS §7 |
| Description | Multipart with mandatory photo through pipeline; rejects client time fields; compensation on failure. |
| Dependencies | T3-11, T0-19 |
| Acceptance criteria | • AC-020.1–3<br>• SEC-AC-05 |
| Test cases | TC-T3-12-01: No photo: ERR-02<br>TC-T3-12-02: checkedInAt in body: ERR-02<br>TC-T3-12-03: Not eligible: ERR-09 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-22, OI-21 |

### T3-13 — GET /reception/interviews

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-018 |
| Specification reference | MOD-05 REC-API-01 |
| Description | Today's interviews with check-in flags (other dates rejected until OI-4). |
| Dependencies | T3-10 |
| Acceptance criteria | • AC-018.1 |
| Test cases | TC-T3-13-01: Lists today's interviews<br>TC-T3-13-02: date=tomorrow: ERR-02 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-4, OI-43 |

### T3-14 — Photo link endpoint

| Field | Value |
|---|---|
| Module | MOD-05 Reception |
| Linked requirement | FR-020, PERM-19, SEC-26 |
| Specification reference | MOD-05 REC-API-03 |
| Description | Signed URL for Receptionist (others per OI-26), audit PHOTO_ACCESSED, no-store headers. |
| Dependencies | T3-12, T0-18 |
| Acceptance criteria | • Only permitted roles |
| Test cases | TC-T3-14-01: Receptionist: url<br>TC-T3-14-02: TA: ERR-03 until OI-26 |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-26 |

### T3-15 — Reception list (tablet)

| Field | Value |
|---|---|
| Module | Frontend (MOD-05) |
| Linked requirement | FR-018 |
| Specification reference | MOD-05 §4 |
| Description | Today's list optimised for tablet with check-in action. |
| Dependencies | T3-13, T1-16 |
| Acceptance criteria | • Usable at tablet width |
| Test cases | TC-T3-15-01: List shows status and eligibility |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-43 |

### T3-16 — Camera capture component

| Field | Value |
|---|---|
| Module | Frontend (MOD-05) |
| Linked requirement | FR-020, SEC-20 |
| Specification reference | SECURITY-DESIGN §6 |
| Description | getUserMedia capture with preview, in-memory only, stream stopped after capture, file-upload fallback. |
| Dependencies | T0-22 |
| Acceptance criteria | • Image never written to browser storage<br>• Fallback when camera unavailable |
| Test cases | TC-T3-16-01: Capture photo: blob produced<br>TC-T3-16-02: Deny camera: upload input shown<br>TC-T3-16-03: After submit: camera stream stopped |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-17 — Check-in flow screen

| Field | Value |
|---|---|
| Module | Frontend (MOD-05) |
| Linked requirement | FR-019…023 |
| Specification reference | MOD-05 §4 |
| Description | Combine candidate, photo capture and submit; show affected interviews; handle ERR-05/09. |
| Dependencies | T3-12, T3-15, T3-16 |
| Acceptance criteria | • Clear message on not eligible |
| Test cases | TC-T3-17-01: Successful check-in shows rounds<br>TC-T3-17-02: Not eligible message |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-18 — Schedule No-Show jobs

| Field | Value |
|---|---|
| Module | MOD-09 No-Show |
| Linked requirement | FR-040, BR-16 |
| Specification reference | MOD-09 NSH-WF; ARCH §8.2 |
| Description | On EVT-01/02, enqueue delayed job at start + grace with versioned job ID; replace on reschedule. |
| Dependencies | T0-15, T2-13, T2-15, T1-14 |
| Acceptance criteria | • One pending job per interview version |
| Test cases | TC-T3-18-01: Schedule: job at +15<br>TC-T3-18-02: Reschedule: old job removed, new added |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-19 — No-Show handler

| Field | Value |
|---|---|
| Module | MOD-09 No-Show |
| Linked requirement | FR-040, BR-16, BR-17 |
| Specification reference | MOD-09 NSH-WF |
| Description | Conditional SCHEDULED→NO_SHOW if no check-in for candidate that day; EVT-10; audit (SYSTEM). |
| Dependencies | T3-18, T3-11 |
| Acceptance criteria | • AC-040.1, AC-040.2, AC-040.3 |
| Test cases | TC-T3-19-01: No check-in at +15: NO_SHOW (TS-05)<br>TC-T3-19-02: Check-in at +14: stays CHECKED_IN<br>TC-T3-19-03: Other round checked in earlier: not NO_SHOW (TS-06) |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T3-20 — No-Show reconciliation

| Field | Value |
|---|---|
| Module | MOD-09 No-Show |
| Linked requirement | NFR-05 |
| Specification reference | MOD-09 NSH-WF; ARCH §8.5 |
| Description | Register reconciler marking overdue SCHEDULED interviews after downtime (cut-off per OI-47). |
| Dependencies | T3-19, T0-17 |
| Acceptance criteria | • Missed jobs recovered |
| Test cases | TC-T3-20-01: Drop Redis jobs; reconciler marks overdue NO_SHOW (TS-15) |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-47 |

### T3-21 — M3 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M3 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M3) |
| Description | Verify MOD-05/08/09 ACs, photo security tests, device camera check, notifications in test env. |
| Dependencies | T3-04, T3-07, T3-08, T3-14, T3-17, T3-20 |
| Acceptance criteria | • All M3 criteria met |
| Test cases | TC-T3-21-01: Run M3 checklist: pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 8. Phase 4 — Interview Execution & Overtime (MOD-06, MOD-07)

**Milestone:** M4 Interview day works end to end

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T4-01 | Interviewer list & detail APIs | MOD-06 Execution | FR-024, NFR-03 | P1 | Not Started | T1-08, T2-09 |
| T4-02 | POST /interviews/{id}/start | MOD-06 Execution | FR-025, FR-026, BR-12 | P1 | Not Started | T4-01, T3-11, T2-10 |
| T4-03 | POST /interviews/{id}/end | MOD-06 Execution | FR-027 | P1 | Not Started | T4-02 |
| T4-04 | Day-end auto-close (JOB-03) | MOD-06 Execution | FR-028, BR-18 | P1 | Not Started | T4-02, T1-14, T0-15 |
| T4-05 | Extensions table | MOD-07 Overtime | BR-13, VAL-15 | P1 | Not Started | T2-09 |
| T4-06 | POST /interviews/{id}/extensions | MOD-07 Overtime | FR-030, FR-031, BR-13 | P1 | Not Started | T4-05, T4-02 |
| T4-07 | Alert timeline function (domain) | MOD-07 Overtime | BR-14, BR-15 | P1 | Not Started | T2-10 |
| T4-08 | Alert job scheduling | MOD-07 Overtime | FR-029, FR-032 | P1 | Not Started | T4-07, T0-15 |
| T4-09 | Alert handler & repeat chain | MOD-07 Overtime | FR-029, FR-032, FR-033, FR-034 | P1 | Not Started | T4-08, T3-02 |
| T4-10 | Alert reconciliation | MOD-07 Overtime | NFR-05 | P2 | Not Started | T4-09, T0-17 |
| T4-11 | My interviews list | Frontend (MOD-06) | FR-024 | P2 | Not Started | T4-01, T1-16 |
| T4-12 | Interview run screen | Frontend (MOD-06/07) | FR-025…031 | P1 | Not Started | T4-02, T4-03, T4-06, T4-11 |
| T4-13 | Concurrency test suite | Platform | BR-10, BR-13, BR-17 | P1 | Not Started | T4-06, T3-19, T2-15 |
| T4-14 | E2E journey (Playwright) | Platform | FR-009…034 | P1 | Not Started | T4-12, T3-17, T2-18 |
| T4-15 | M4 gate review | Milestone | M4 | P1 | Not Started | T4-04, T4-10, T4-13, T4-14 |

### T4-01 — Interviewer list & detail APIs

| Field | Value |
|---|---|
| Module | MOD-06 Execution |
| Linked requirement | FR-024, NFR-03 |
| Specification reference | MOD-06 EXE-API-01/02 |
| Description | Own interviews only, interviewer view with isOvertime and extensions remaining; no photo/resume/contact (OI-26/57). |
| Dependencies | T1-08, T2-09 |
| Acceptance criteria | • AC-024.1 |
| Test cases | TC-T4-01-01: Own list only<br>TC-T4-01-02: Other's detail: ERR-03 (SEC-AC-02) |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-52, OI-57 |

### T4-02 — POST /interviews/{id}/start

| Field | Value |
|---|---|
| Module | MOD-06 Execution |
| Linked requirement | FR-025, FR-026, BR-12 |
| Specification reference | MOD-06 EXE-API-03 |
| Description | Conditional CHECKED_IN→IN_PROGRESS with server times, planned/current end; EVT-05; audit. |
| Dependencies | T4-01, T3-11, T2-10 |
| Acceptance criteria | • AC-025.1, AC-025.2, AC-026.1 |
| Test cases | TC-T4-02-01: Checked-in: started (TS-08)<br>TC-T4-02-02: Scheduled: ERR-06<br>TC-T4-02-03: Early start: planned end = start + duration |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-53 |

### T4-03 — POST /interviews/{id}/end

| Field | Value |
|---|---|
| Module | MOD-06 Execution |
| Linked requirement | FR-027 |
| Specification reference | MOD-06 EXE-API-04 |
| Description | Conditional IN_PROGRESS→COMPLETED; EVT-06; audit. |
| Dependencies | T4-02 |
| Acceptance criteria | • AC-027.1 |
| Test cases | TC-T4-03-01: In progress: COMPLETED<br>TC-T4-03-02: Already completed: ERR-06 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-51 |

### T4-04 — Day-end auto-close (JOB-03)

| Field | Value |
|---|---|
| Module | MOD-06 Execution |
| Linked requirement | FR-028, BR-18 |
| Specification reference | MOD-06 EXE-WF; ARCH §8.2 |
| Description | Repeatable job at configured end of day: IN_PROGRESS→AUTO_CLOSED with flag; EVT-07; audit. |
| Dependencies | T4-02, T1-14, T0-15 |
| Acceptance criteria | • AC-028.1, AC-028.2 |
| Test cases | TC-T4-04-01: In progress at end of day: AUTO_CLOSED (TS-09)<br>TC-T4-04-02: Completed interviews untouched |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-8, OI-9, OI-54 |

### T4-05 — Extensions table

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | BR-13, VAL-15 |
| Specification reference | DB §5.6 |
| Description | Create extensions table with sequence 1–2 and minutes 10/15/30 constraints. |
| Dependencies | T2-09 |
| Acceptance criteria | • Third sequence impossible |
| Test cases | TC-T4-05-01: Insert sequence 3: CHECK fails<br>TC-T4-05-02: Duplicate sequence: unique violation |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T4-06 — POST /interviews/{id}/extensions

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | FR-030, FR-031, BR-13 |
| Specification reference | MOD-07 OVT-API-01; DB §10 |
| Description | Atomic conditional update + insert; ERR-08 at limit; EVT-08; audit. |
| Dependencies | T4-05, T4-02 |
| Acceptance criteria | • AC-030.1, AC-030.2, AC-031.1–3 |
| Test cases | TC-T4-06-01: Extend 15: current end +15<br>TC-T4-06-02: Minutes 20: ERR-02<br>TC-T4-06-03: Third attempt: ERR-08 (TS-03)<br>TC-T4-06-04: Not in progress: ERR-06 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-10, OI-58 |

### T4-07 — Alert timeline function (domain)

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | BR-14, BR-15 |
| Specification reference | MOD-07 §4 |
| Description | Pure function computing the next due alert(s) from start, planned duration, extensions and now. |
| Dependencies | T2-10 |
| Acceptance criteria | • Matches MOD-07 examples A–E |
| Test cases | TC-T4-07-01: Example B: one alert<br>TC-T4-07-02: Example C: 10:45, 11:00, 11:30, 11:40, 11:50 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-56, OI-58 |

### T4-08 — Alert job scheduling

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | FR-029, FR-032 |
| Specification reference | MOD-07 OVT-WF; ARCH §8.3 |
| Description | On EVT-05/08 schedule end-time alert job (ID per end); on EVT-06/07 remove pending alert jobs. |
| Dependencies | T4-07, T0-15 |
| Acceptance criteria | • One job per end time<br>• Jobs removed on end |
| Test cases | TC-T4-08-01: Start: job at planned end<br>TC-T4-08-02: Extend: job at new end<br>TC-T4-08-03: End: no pending jobs |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T4-09 — Alert handler & repeat chain

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | FR-029, FR-032, FR-033, FR-034 |
| Specification reference | MOD-07 OVT-WF; ARCH §8.3 |
| Description | Verify still IN_PROGRESS with matching end; emit EVT-09 (dedupe); after 2nd-extension end chain repeat every 10 min. |
| Dependencies | T4-08, T3-02 |
| Acceptance criteria | • AC-029.1–3, AC-032.1, AC-033.1–2, AC-034.1–2 |
| Test cases | TC-T4-09-01: TS-01 single alert at planned end<br>TC-T4-09-02: TS-02 repeats every 10 min after 2nd ext<br>TC-T4-09-03: TS-04 end between repeats: no more |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T4-10 — Alert reconciliation

| Field | Value |
|---|---|
| Module | MOD-07 Overtime |
| Linked requirement | NFR-05 |
| Specification reference | ARCH §8.5 |
| Description | Register reconciler re-creating missing alert timers for IN_PROGRESS interviews after downtime. |
| Dependencies | T4-09, T0-17 |
| Acceptance criteria | • Lost jobs recovered without duplicates |
| Test cases | TC-T4-10-01: Flush queue during overtime: alert resumes once (TS-15) |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T4-11 — My interviews list

| Field | Value |
|---|---|
| Module | Frontend (MOD-06) |
| Linked requirement | FR-024 |
| Specification reference | MOD-06 §4 |
| Description | Interviewer list with status, times, overtime indicator. |
| Dependencies | T4-01, T1-16 |
| Acceptance criteria | • Only own interviews shown |
| Test cases | TC-T4-11-01: List renders own interviews |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-52 |

### T4-12 — Interview run screen

| Field | Value |
|---|---|
| Module | Frontend (MOD-06/07) |
| Linked requirement | FR-025…031 |
| Specification reference | MOD-06/07 §4 |
| Description | Start/End/Extend (10/15/30) controls driven by server state; extensions remaining; disabled after 2. |
| Dependencies | T4-02, T4-03, T4-06, T4-11 |
| Acceptance criteria | • AC-031.3 visible count |
| Test cases | TC-T4-12-01: Start, extend twice, Extend disabled, end |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-55 |

### T4-13 — Concurrency test suite

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | BR-10, BR-13, BR-17 |
| Specification reference | IMPLEMENTATION-PLAN §7.3 |
| Description | Parallel extend, duplicate check-in, check-in vs No-Show, concurrent reschedule with version. |
| Dependencies | T4-06, T3-19, T2-15 |
| Acceptance criteria | • No invariant broken under concurrency |
| Test cases | TC-T4-13-01: 10 parallel extends with 1 remaining: exactly 1 succeeds<br>TC-T4-13-02: Check-in and No-Show at same instant: valid final state (TS-07) |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T4-14 — E2E journey (Playwright)

| Field | Value |
|---|---|
| Module | Platform |
| Linked requirement | FR-009…034 |
| Specification reference | IMPLEMENTATION-PLAN §7.1 |
| Description | TA schedules → Receptionist checks in (mock camera) → Interviewer starts, extends twice, ends; notifications captured. |
| Dependencies | T4-12, T3-17, T2-18 |
| Acceptance criteria | • Journey passes in CI nightly |
| Test cases | TC-T4-14-01: Full journey green<br>TC-T4-14-02: Notifications NT-01, NT-05, NT-06…09 observed |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T4-15 — M4 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M4 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M4) |
| Description | Verify MOD-06/07 ACs, timeline examples A–E, concurrency and E2E. |
| Dependencies | T4-04, T4-10, T4-13, T4-14 |
| Acceptance criteria | • All M4 criteria met |
| Test cases | TC-T4-15-01: Run M4 checklist: pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 9. Phase 5 — Analytics & Retention (MOD-10, MOD-11)

**Milestone:** M5 Feature complete

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T5-01 | Metric queries | MOD-10 Analytics | FR-041…044 | P1 | Not Started | T4-15 |
| T5-02 | Analytics endpoints | MOD-10 Analytics | FR-041…045, BR-20 | P1 | Not Started | T5-01, T1-07 |
| T5-03 | Dashboard endpoint | MOD-10 Analytics | SRS §5.10 | P2 | Not Started | T5-01 |
| T5-04 | Dashboard page | Frontend (MOD-10) | SRS §5.10 | P2 | Not Started | T5-03, T1-16 |
| T5-05 | Analytics pages | Frontend (MOD-10) | FR-041…045 | P2 | Not Started | T5-02, T1-16 |
| T5-06 | Analytics reconciliation tests | MOD-10 Analytics | FR-041…044 | P1 | Not Started | T5-02 |
| T5-07 | Purge selection & execution (JOB-04) | MOD-11 Retention | FR-046, BR-21 | P1 | Not Started | T2-03, T3-12, T0-15, T0-12 |
| T5-08 | Purged-resource behaviour | MOD-11 Retention | FR-046, RET-API-01 | P1 | Not Started | T5-07 |
| T5-09 | Run record, verification & alerting | MOD-11 Retention | SEC-63, SEC-64 | P2 | Not Started | T5-07, T0-14 |
| T5-10 | M5 gate review | Milestone | M5 | P1 | Not Started | T5-04, T5-05, T5-06, T5-08, T5-09 |

### T5-01 — Metric queries

| Field | Value |
|---|---|
| Module | MOD-10 Analytics |
| Linked requirement | FR-041…044 |
| Specification reference | MOD-10 ANL-M-01…06; DB §6, §8 |
| Description | SQL aggregates for scheduled count (per TA/period), status breakdown, overtime & extensions, wait time; definitions parameterised for OI-61…65. |
| Dependencies | T4-15 |
| Acceptance criteria | • AC-041.1, AC-042.1, AC-043.1, AC-044.1 |
| Test cases | TC-T5-01-01: Seeded month: counts match expected<br>TC-T5-01-02: Wait 09:50→10:05 = 15 min |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-1, OI-12, OI-27, OI-28, OI-61, OI-62, OI-63, OI-64, OI-65 |

### T5-02 — Analytics endpoints

| Field | Value |
|---|---|
| Module | MOD-10 Analytics |
| Linked requirement | FR-041…045, BR-20 |
| Specification reference | MOD-10 ANL-API-01…05; API-CONTRACTS §9 |
| Description | summary, ta-statistics, scheduled-trend, overtime-extensions, wait-time; TA-only; range validation; JSON only. |
| Dependencies | T5-01, T1-07 |
| Acceptance criteria | • AC-045.1 no export |
| Test cases | TC-T5-02-01: TA: 200<br>TC-T5-02-02: Interviewer: ERR-03<br>TC-T5-02-03: from > to: ERR-02 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-13 |

### T5-03 — Dashboard endpoint

| Field | Value |
|---|---|
| Module | MOD-10 Analytics |
| Linked requirement | SRS §5.10 |
| Specification reference | MOD-10 ANL-API-06 |
| Description | Widget payload once OI-14 decides widgets; placeholder structure until then. |
| Dependencies | T5-01 |
| Acceptance criteria | • TA-only |
| Test cases | TC-T5-03-01: TA: 200 payload |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-14, OI-66 |

### T5-04 — Dashboard page

| Field | Value |
|---|---|
| Module | Frontend (MOD-10) |
| Linked requirement | SRS §5.10 |
| Specification reference | MOD-10 §4 |
| Description | TA dashboard widgets with refresh mode per OI-66. |
| Dependencies | T5-03, T1-16 |
| Acceptance criteria | • TA only |
| Test cases | TC-T5-04-01: Dashboard renders widgets |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-14, OI-66 |

### T5-05 — Analytics pages

| Field | Value |
|---|---|
| Module | Frontend (MOD-10) |
| Linked requirement | FR-041…045 |
| Specification reference | MOD-10 §4 |
| Description | Charts (trend, overtime/extension), TA-wise table, wait time; period picker; no export buttons. |
| Dependencies | T5-02, T1-16 |
| Acceptance criteria | • No download/export control |
| Test cases | TC-T5-05-01: Change period: charts update<br>TC-T5-05-02: No export button present |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-13 |

### T5-06 — Analytics reconciliation tests

| Field | Value |
|---|---|
| Module | MOD-10 Analytics |
| Linked requirement | FR-041…044 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M5) |
| Description | Seeded analytics month with independently computed expected figures; compare API results. |
| Dependencies | T5-02 |
| Acceptance criteria | • All figures match |
| Test cases | TC-T5-06-01: Run reconciliation: zero differences |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T5-07 — Purge selection & execution (JOB-04)

| Field | Value |
|---|---|
| Module | MOD-11 Retention |
| Linked requirement | FR-046, BR-21 |
| Specification reference | MOD-11 RET-WF; SECURITY-DESIGN §9.2 |
| Description | Repeatable job: select purge_after ≤ now, delete objects → files rows → clear personal fields → purged_at; idempotent per candidate; app_retention role. |
| Dependencies | T2-03, T3-12, T0-15, T0-12 |
| Acceptance criteria | • AC-046.1<br>• SEC-AC-07 |
| Test cases | TC-T5-07-01: Due candidate purged (TS-13)<br>TC-T5-07-02: Re-run: no duplicate work<br>TC-T5-07-03: Storage failure: candidate retried next run |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-15, OI-60, OI-69, OI-74 |

### T5-08 — Purged-resource behaviour

| Field | Value |
|---|---|
| Module | MOD-11 Retention |
| Linked requirement | FR-046, RET-API-01 |
| Specification reference | MOD-11 RET-API-01 |
| Description | All APIs return ERR-04 for purged candidates/photos/resumes; lists exclude purged. |
| Dependencies | T5-07 |
| Acceptance criteria | • No purged personal data reachable |
| Test cases | TC-T5-08-01: GET purged candidate: ERR-04<br>TC-T5-08-02: Photo link for purged: ERR-04 |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T5-09 — Run record, verification & alerting

| Field | Value |
|---|---|
| Module | MOD-11 Retention |
| Linked requirement | SEC-63, SEC-64 |
| Specification reference | MOD-11 RET-WF; DB §5.13 |
| Description | retention_runs counts, audit events, sample verification that objects are gone, alert on failure. |
| Dependencies | T5-07, T0-14 |
| Acceptance criteria | • Each run recorded |
| Test cases | TC-T5-09-01: Run: counts recorded<br>TC-T5-09-02: Force failure: alert raised |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-67, OI-68 |

### T5-10 — M5 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M5 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M5) |
| Description | Verify all FR-001…046 implemented and AC traceability report empty for all modules. |
| Dependencies | T5-04, T5-05, T5-06, T5-08, T5-09 |
| Acceptance criteria | • All M5 criteria met |
| Test cases | TC-T5-10-01: Traceability report: no AC without test |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 10. Phase 6 — Hardening, UAT & Release

**Milestone:** M6 Go-live

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T6-01 | Performance & load testing | Release | NFR-09…11 | P2 | Not Started | T5-10 |
| T6-02 | DAST baseline in staging | Release | SEC §12 | P1 | Not Started | T5-10 |
| T6-03 | Penetration test & remediation | Release | SEC §12 | P1 | Not Started | T6-02 |
| T6-04 | Security regression suite | Release | SEC-AC-01…10 | P1 | Not Started | T5-10 |
| T6-05 | Accessibility checks | Release | NFR-17 | P3 | Not Started | T5-10 |
| T6-06 | Browser & device compatibility | Release | NFR-12 | P2 | Not Started | T5-10 |
| T6-07 | Observability dashboards & alerts | Release | ARCH §13 | P2 | Not Started | T5-10 |
| T6-08 | Runbooks & backup/restore test | Release | NFR-16 | P1 | Not Started | T6-09 |
| T6-09 | Production infrastructure | Release | ARCH §14 | P1 | Not Started | T5-10 |
| T6-10 | Email domain & provider setup | Release | SEC §10 | P1 | Not Started | T6-09 |
| T6-11 | Secrets, VAPID keys & production bootstrap | Release | SEC-02, SEC §10 | P1 | Not Started | T6-09 |
| T6-12 | UAT scripts per role | Release | SRS ACs | P1 | Not Started | T5-10 |
| T6-13 | UAT execution & sign-off | Release | SRS ACs | P1 | Not Started | T6-12, T6-03 |
| T6-14 | Go-live execution | Release | M6 | P1 | Not Started | T6-13, T6-08, T6-10, T6-11, T6-07, T6-04, T6-01, T6-06 |
| T6-15 | Hypercare | Release | M6 | P2 | Not Started | T6-14 |
| T6-16 | M6 gate review | Milestone | M6 | P1 | Not Started | T6-14, T6-05 |

### T6-01 — Performance & load testing

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | NFR-09…11 |
| Specification reference | IMPLEMENTATION-PLAN WP-6.1 |
| Description | Load scripts for key journeys and analytics; measure job lag; compare with targets. |
| Dependencies | T5-10 |
| Acceptance criteria | • Targets (OI-18/19) met |
| Test cases | TC-T6-01-01: Load run report within targets<br>TC-T6-01-02: Job lag under load within tolerance |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-18, OI-19 |

### T6-02 — DAST baseline in staging

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SEC §12 |
| Specification reference | SECURITY-DESIGN §12 |
| Description | Automated DAST scan; triage findings. |
| Dependencies | T5-10 |
| Acceptance criteria | • No high findings open |
| Test cases | TC-T6-02-01: Scan report reviewed |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-03 — Penetration test & remediation

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SEC §12 |
| Specification reference | SECURITY-DESIGN §12 |
| Description | External/internal pen test incl. upload, photo access, RBAC; fix high/critical findings. |
| Dependencies | T6-02 |
| Acceptance criteria | • All critical/high fixed and retested |
| Test cases | TC-T6-03-01: Retest of each finding: closed |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-04 — Security regression suite

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SEC-AC-01…10 |
| Specification reference | SECURITY-DESIGN §12.1 |
| Description | Automate SEC-AC-01…10 as a CI suite. |
| Dependencies | T5-10 |
| Acceptance criteria | • All SEC-AC pass in CI |
| Test cases | TC-T6-04-01: Suite green |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-05 — Accessibility checks

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | NFR-17 |
| Specification reference | IMPLEMENTATION-PLAN WP-6.3 |
| Description | Automated + manual checks against chosen standard. |
| Dependencies | T5-10 |
| Acceptance criteria | • Agreed standard met |
| Test cases | TC-T6-05-01: Audit report: no blocking issues |
| Priority | P3 |
| Status | Not Started |
| Decisions needed | OI-30 |

### T6-06 — Browser & device compatibility

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | NFR-12 |
| Specification reference | IMPLEMENTATION-PLAN WP-6.3 |
| Description | Test target browsers/devices; reception tablet camera; push on interviewer devices (iOS home-screen requirement). |
| Dependencies | T5-10 |
| Acceptance criteria | • Works on all agreed devices |
| Test cases | TC-T6-06-01: Camera capture on reception tablet<br>TC-T6-06-02: Push received on each target browser or email fallback |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | OI-20 |

### T6-07 — Observability dashboards & alerts

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | ARCH §13 |
| Specification reference | ARCH §13 |
| Description | Dashboards and alerts: 5xx, latency, job lag, notification failures, retention failures, security signals. |
| Dependencies | T5-10 |
| Acceptance criteria | • Alerts fire on simulated faults |
| Test cases | TC-T6-07-01: Stop worker: job-lag alert<br>TC-T6-07-02: Fail email provider: notification alert |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T6-08 — Runbooks & backup/restore test

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | NFR-16 |
| Specification reference | ARCH §12 |
| Description | Operational runbooks; backup policy; restore drill. |
| Dependencies | T6-09 |
| Acceptance criteria | • Restore verified |
| Test cases | TC-T6-08-01: Restore to new instance: data consistent |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-24, OI-68 |

### T6-09 — Production infrastructure

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | ARCH §14 |
| Specification reference | ARCH §14 |
| Description | Provision production per OI-80: network, managed DB/Redis, storage, proxy/TLS, container runtime. |
| Dependencies | T5-10 |
| Acceptance criteria | • Infra as code reviewed |
| Test cases | TC-T6-09-01: Smoke deploy to production-like env |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-80 |

### T6-10 — Email domain & provider setup

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SEC §10 |
| Specification reference | SECURITY-DESIGN §10 |
| Description | Sender domain with SPF, DKIM, DMARC; provider account; bounce monitoring. |
| Dependencies | T6-09 |
| Acceptance criteria | • DMARC pass |
| Test cases | TC-T6-10-01: Test email passes SPF/DKIM/DMARC |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | OI-80 |

### T6-11 — Secrets, VAPID keys & production bootstrap

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SEC-02, SEC §10 |
| Specification reference | SECURITY-DESIGN §4, §10 |
| Description | Populate secret manager, generate VAPID keys, run first-TA bootstrap in production. |
| Dependencies | T6-09 |
| Acceptance criteria | • No secrets outside secret manager |
| Test cases | TC-T6-11-01: Secret scan of deployment: clean<br>TC-T6-11-02: First TA can log in |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-12 — UAT scripts per role

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SRS ACs |
| Specification reference | SRS §5; IMPLEMENTATION-PLAN WP-6.6 |
| Description | Write UAT scenarios for TA, Receptionist, Interviewer from SRS ACs. |
| Dependencies | T5-10 |
| Acceptance criteria | • Every FR covered by a UAT scenario |
| Test cases | TC-T6-12-01: Review with stakeholders: approved |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-13 — UAT execution & sign-off

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | SRS ACs |
| Specification reference | IMPLEMENTATION-PLAN WP-6.6 |
| Description | Run UAT, triage defects, retest, obtain sign-off. |
| Dependencies | T6-12, T6-03 |
| Acceptance criteria | • Sign-off from all three role representatives |
| Test cases | TC-T6-13-01: All UAT scenarios passed or accepted |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-14 — Go-live execution

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | M6 |
| Specification reference | IMPLEMENTATION-PLAN §9 |
| Description | Run migrations, deploy, smoke tests, rollback plan ready. |
| Dependencies | T6-13, T6-08, T6-10, T6-11, T6-07, T6-04, T6-01, T6-06 |
| Acceptance criteria | • Smoke tests pass in production |
| Test cases | TC-T6-14-01: Production smoke suite green |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

### T6-15 — Hypercare

| Field | Value |
|---|---|
| Module | Release |
| Linked requirement | M6 |
| Specification reference | IMPLEMENTATION-PLAN §9 |
| Description | Daily review of errors, job lag, notification failures for agreed period. |
| Dependencies | T6-14 |
| Acceptance criteria | • No unresolved critical issues at end |
| Test cases | TC-T6-15-01: Hypercare report |
| Priority | P2 |
| Status | Not Started |
| Decisions needed | — |

### T6-16 — M6 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M6 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M6) |
| Description | Confirm all go-live decisions closed, defects, pen test, UAT, restore test. |
| Dependencies | T6-14, T6-05 |
| Acceptance criteria | • All M6 criteria met |
| Test cases | TC-T6-16-01: Run M6 checklist: pass |
| Priority | P1 |
| Status | Not Started |
| Decisions needed | — |

## 11. Phase 7 — AI Insights (optional, MOD-12)

**Milestone:** M7 AI insights live (optional)  
**Entry condition:** M6 reached and OI-75…OI-78 approved.

| ID | Title | Module | Linked requirement | Priority | Status | Depends on |
|---|---|---|---|---|---|---|
| T7-01 | AI tables | MOD-12 AI Insights | AI §7.1 | P4 | On Hold (OI-75) | T6-16 |
| T7-02 | Fact-sheet builder & pseudonymisation | MOD-12 AI Insights | AP-2, AP-4, AIS-01 | P4 | On Hold (OI-75) | T7-01, T5-02 |
| T7-03 | Claude adapter | MOD-12 AI Insights | AI §5 | P4 | On Hold (OI-75) | T7-02 |
| T7-04 | Output validator | MOD-12 AI Insights | AIS-06 | P4 | On Hold (OI-75) | T7-03 |
| T7-05 | AI insight endpoints & controls | MOD-12 AI Insights | AI-API-01/02 | P4 | On Hold (OI-75) | T7-04, T1-07 |
| T7-06 | Weekly digest via Message Batches | MOD-12 AI Insights | AI-04 | P4 | On Hold (OI-75) | T7-05, T0-15 |
| T7-07 | Eval set & release gate | MOD-12 AI Insights | AI §9 | P4 | On Hold (OI-75) | T7-04 |
| T7-08 | AI panel & feedback | Frontend (MOD-12) | AI §7.3 | P4 | On Hold (OI-75) | T7-05, T5-04 |
| T7-09 | Q&A with read-only tools (later) | MOD-12 AI Insights | AI-05 | P4 | On Hold (OI-75) | T7-07 |
| T7-10 | M7 gate review | Milestone | M7 | P4 | On Hold (OI-75) | T7-06, T7-07, T7-08 |

### T7-01 — AI tables

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI §7.1 |
| Specification reference | AI-INTEGRATION-DESIGN §7.1 |
| Description | Create ai_insights and ai_usage tables (no personal data). |
| Dependencies | T6-16 |
| Acceptance criteria | • Unique cache key enforced |
| Test cases | TC-T7-01-01: Duplicate cache key: rejected |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75, OI-78 |

### T7-02 — Fact-sheet builder & pseudonymisation

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AP-2, AP-4, AIS-01 |
| Specification reference | AI-INTEGRATION-DESIGN §6.1 |
| Description | Build allow-listed fact sheets from MOD-10 results; pseudonymise TA labels; hash for caching. |
| Dependencies | T7-01, T5-02 |
| Acceptance criteria | • No PII fields can appear |
| Test cases | TC-T7-02-01: Fact sheet contains only allow-listed keys<br>TC-T7-02-02: TA emails absent; labels TA-1… |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75, OI-77 |

### T7-03 — Claude adapter

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI §5 |
| Specification reference | AI-INTEGRATION-DESIGN §5 |
| Description | Official @anthropic-ai/sdk, model claude-opus-5-5 (configurable), adaptive thinking with explicit effort, structured output, refusal handling + server-side fallback, typed error handling, timeouts. |
| Dependencies | T7-02 |
| Acceptance criteria | • stop_reason checked before content<br>• Model from config |
| Test cases | TC-T7-03-01: Mock refusal: 'insight unavailable'<br>TC-T7-03-02: Mock 429: retried with backoff |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75, OI-76 |

### T7-04 — Output validator

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AIS-06 |
| Specification reference | AI-INTEGRATION-DESIGN §6.3 |
| Description | Schema, numeric grounding, pseudonym-only labels, content and size rules. |
| Dependencies | T7-03 |
| Acceptance criteria | • Invalid items discarded |
| Test cases | TC-T7-04-01: Invented number: item discarded<br>TC-T7-04-02: Real name in output: discarded |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |

### T7-05 — AI insight endpoints & controls

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI-API-01/02 |
| Specification reference | AI-INTEGRATION-DESIGN §7.2 |
| Description | AI-API-01/02 TA-only with feature flags, per-user rate limit, budget cap, ERR-12 AI_UNAVAILABLE. |
| Dependencies | T7-04, T1-07 |
| Acceptance criteria | • Kill switch disables endpoints |
| Test cases | TC-T7-05-01: Flag off: endpoints hidden/ERR-12<br>TC-T7-05-02: Budget reached: generation stops |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75, OI-78 |

### T7-06 — Weekly digest via Message Batches

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI-04 |
| Specification reference | AI-INTEGRATION-DESIGN §4.2 |
| Description | Repeatable job submitting batch requests; results matched by custom_id; stored as insights. |
| Dependencies | T7-05, T0-15 |
| Acceptance criteria | • Results keyed by custom_id |
| Test cases | TC-T7-06-01: Out-of-order results stored correctly |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |

### T7-07 — Eval set & release gate

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI §9 |
| Specification reference | AI-INTEGRATION-DESIGN §9 |
| Description | Synthetic fact sheets, automatic checks, human review, gate thresholds. |
| Dependencies | T7-04 |
| Acceptance criteria | • Gate thresholds met |
| Test cases | TC-T7-07-01: Eval run report meets gate |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |

### T7-08 — AI panel & feedback

| Field | Value |
|---|---|
| Module | Frontend (MOD-12) |
| Linked requirement | AI §7.3 |
| Specification reference | AI-INTEGRATION-DESIGN §7.3 |
| Description | Dashboard panel labelled AI-generated with evidence values; feedback (AI-API-04); hidden when flag off. |
| Dependencies | T7-05, T5-04 |
| Acceptance criteria | • Label and evidence always visible |
| Test cases | TC-T7-08-01: Flag off: panel absent, charts unaffected |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |

### T7-09 — Q&A with read-only tools (later)

| Field | Value |
|---|---|
| Module | MOD-12 AI Insights |
| Linked requirement | AI-05 |
| Specification reference | AI-INTEGRATION-DESIGN §4.4 |
| Description | AI-API-03 with strict read-only analytics tools, tool_choice auto, call limit, injection tests. |
| Dependencies | T7-07 |
| Acceptance criteria | • No write capability reachable |
| Test cases | TC-T7-09-01: Injection prompt cannot call non-existent write tool<br>TC-T7-09-02: Tool params re-validated |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |

### T7-10 — M7 gate review

| Field | Value |
|---|---|
| Module | Milestone |
| Linked requirement | M7 |
| Specification reference | IMPLEMENTATION-PLAN §6 (M7) |
| Description | Verify AI release gate, kill switch and no-PII test. |
| Dependencies | T7-06, T7-07, T7-08 |
| Acceptance criteria | • All M7 criteria met |
| Test cases | TC-T7-10-01: Run M7 checklist: pass |
| Priority | P4 |
| Status | On Hold (OI-75) |
| Decisions needed | OI-75 |
