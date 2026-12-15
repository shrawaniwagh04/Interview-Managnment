# Implementation Plan & Roadmap
# Interview Tracking System

| Field | Value |
|---|---|
| Document | Implementation Plan & Roadmap |
| Version | 1.0 (Draft for sign-off) |
| Date | 2026-12-15 |
| Inputs | `../requirement.md`, `SRS.md`, `00-module-index-and-conventions.md`, `MOD-01`…`MOD-11`, `ARCHITECTURE.md`, `DATABASE-SCHEMA.md`, `API-CONTRACTS.md`, `SECURITY-DESIGN.md`, `AI-INTEGRATION-DESIGN.md` |
| Status | Plan only — **no coding has started** |

> **Planning basis.** Team size, target go-live date and hosting provider are not decided (**OI-79, OI-80**). This plan therefore fixes the **sequence, dependencies, milestone gates and relative effort**, not calendar dates. Effort is given as ideal person-days ranges per work package; converting to a calendar needs OI-79. AI work (Phase 7) is optional and only starts if OI-75 is approved.

---

## 1. Planning Principles

| # | Principle | Effect on the plan |
|---|---|---|
| PP-1 | **Foundations before features** | Platform (Phase 0) and identity/access (Phase 1) are built before any business module |
| PP-2 | **Follow the dependency graph** | A module starts only when the modules it depends on have passed their exit criteria (§3) |
| PP-3 | **Vertical slices** | Each work package delivers DB + API + UI + tests together, demonstrable end to end |
| PP-4 | **Deterministic rules first, verified by tests** | State machine, extension limit, No-Show, alerts are built and tested before analytics or AI |
| PP-5 | **Configurable where undecided** | Open values (OI-2, OI-8, OI-16, OI-22, OI-23 …) are config with a placeholder; the build is not blocked, go-live is |
| PP-6 | **Security built in, not bolted on** | RBAC, validation, audit logging and secure upload are part of each phase's Definition of Done |
| PP-7 | **Every acceptance criterion becomes a test** | SRS AC-xxx.n and module `<CODE>-AC-nn` map to automated tests; test names carry the AC ID |
| PP-8 | **AI last and optional** | MOD-12 only after the deterministic system is complete and OI-75 is approved |

---

## 2. Pre-Requisites & Decision Gates

Open items are grouped by **when** a decision is needed. "Build with placeholder" means development can proceed using a configurable default that is replaced before go-live.

### 2.1 Needed before Phase 0 starts (blocking)

| OI | Decision | Why blocking |
|---|---|---|
| OI-32 | Technology stack & session mechanism (ARCHITECTURE sign-off) | Determines project scaffold |
| OI-33 | Pagination / list conventions | Affects every list endpoint |
| OI-79 | **New.** Team size/composition and target go-live date | Needed to turn this plan into a calendar |
| OI-80 | **New.** Hosting provider/environment (cloud vs on-premise), email provider | Infrastructure-as-code and environment setup |

### 2.2 Needed before the phase that uses them (build with placeholder until then; must be final before go-live)

| Phase | OIs |
|---|---|
| Phase 1 (Identity) | OI-17 initial credentials / reset, OI-23 password & session policy, OI-31 display name, OI-34 logout, OI-35 user list, OI-36 home screens, OI-37 email case, OI-72 MFA, OI-73 TA-creates-TA controls, OI-2 editable settings, OI-38 setting change effect |
| Phase 2 (Candidates & Scheduling) | OI-3 edit/delete candidates & users, OI-16 resume rules, OI-25 past scheduling, OI-29 field formats, OI-39 resume visibility, OI-40 duration on reschedule, OI-41 change candidate, OI-42 overlap rule, OI-46 reassign No-Show, OI-7 reschedule after check-in |
| Phase 3 (Notifications, Reception, No-Show) | OI-4 receptionist date range, OI-5 photo retake, OI-6 late check-in cut-off, OI-11 check-out, OI-21 photo consent/law, OI-22 photo limits, OI-26 photo visibility, OI-43 reception search, OI-44 reschedule into checked-in day, OI-45 undo check-in, OI-47 missed No-Show recovery, OI-50 notification retry, OI-59 notification content |
| Phase 4 (Execution & Overtime) | OI-8 end-of-day time, OI-9 correct auto-closed end, OI-10 extend before planned end, OI-51 undo start/end, OI-52 interviewer list range, OI-53 concurrent in-progress, OI-54 never-started at day end, OI-55 live timer, OI-56 early-extension alert, OI-57 candidate details for interviewer, OI-58 extension from past end |
| Phase 5 (Analytics & Retention) | OI-1 metrics, OI-12 reschedule counting, OI-13 periods/filters, OI-14 dashboard widgets, OI-15 retention scope, OI-27 TA attribution, OI-28 multi-round wait time, OI-60 purge frequency, OI-61…66 metric definitions, OI-67 notification-log retention, OI-69 purge with upcoming interview, OI-74 legal hold |
| Phase 6 (Hardening & Release) | OI-18 volume, OI-19 performance/latency targets, OI-20 browsers/devices, OI-24 availability & backup, OI-68 backup deletion, OI-70 audit log viewing, OI-71 audit retention, OI-30 accessibility |
| Phase 7 (AI, optional) | OI-75 approve AI, OI-76 provider terms, OI-77 naming individuals, OI-78 AI budget |

### 2.3 Confirmations pending from module specs
C-1 (no reschedule/reassign after check-in), C-2 (no reassign of No-Show), C-3 (settings read-only) — confirm before Phase 2 / Phase 1 respectively.

---

## 3. Module Dependency Analysis

### 3.1 Dependency Graph

```mermaid
flowchart TB
    P0["P0 Platform foundations<br/>repo · CI · config · DB · Redis · queues ·<br/>storage · outbox · audit · errors · Clock"]
    M01["MOD-01 Auth & Users"]
    M02["MOD-02 Settings"]
    M03["MOD-03 Candidates"]
    M04["MOD-04 Scheduling"]
    M08["MOD-08 Notifications"]
    M05["MOD-05 Reception & Check-In"]
    M09["MOD-09 No-Show"]
    M06["MOD-06 Execution"]
    M07["MOD-07 Overtime & Extensions"]
    M10["MOD-10 Analytics"]
    M11["MOD-11 Retention"]
    M12["MOD-12 AI Insights (optional)"]

    P0 --> M01
    M01 --> M02
    M01 --> M03
    M02 --> M04
    M03 --> M04
    M04 --> M08
    M04 --> M05
    M08 --> M05
    M04 --> M09
    M05 --> M09
    M05 --> M06
    M06 --> M07
    M08 --> M07
    M04 --> M10
    M05 --> M10
    M06 --> M10
    M07 --> M10
    M09 --> M10
    M03 --> M11
    M05 --> M11
    M10 --> M12
```

### 3.2 Dependency Table

| Module | Depends on | Reason | Depended on by |
|---|---|---|---|
| P0 Platform | — | Everything needs it | all |
| MOD-01 Auth & Users | P0 | Every API needs authentication & roles | all modules |
| MOD-02 Settings | MOD-01 | TA-only; supplies durations, extension options, grace, interval, end-of-day | MOD-04, 06, 07, 09 |
| MOD-03 Candidates | MOD-01, P0 storage | TA creates candidates; resume upload | MOD-04, MOD-11 |
| MOD-04 Scheduling | MOD-01, 02, 03 | Needs interviewers (users), candidates, duration settings | MOD-05, 06, 08, 09, 10 |
| MOD-08 Notifications | MOD-04 (events), P0 outbox & queues | First events (EVT-01…03) come from scheduling | MOD-05, MOD-07 |
| MOD-05 Reception | MOD-04, MOD-08, P0 storage | Checks in scheduled interviews; photo; arrival notification | MOD-06, 09, 10, 11 |
| MOD-09 No-Show | MOD-04, MOD-05, P0 queues | Evaluates scheduled interviews without check-in; reversal via check-in | MOD-10 |
| MOD-06 Execution | MOD-05 | Start requires Checked-In | MOD-07, MOD-10 |
| MOD-07 Overtime | MOD-06, MOD-08, P0 queues | Extends running interviews; alerts delivered by MOD-08 | MOD-10 |
| MOD-10 Analytics | MOD-04…09 | Reads data produced by all operational modules | MOD-12 |
| MOD-11 Retention | MOD-03, MOD-05, P0 storage | Deletes candidate data and photos | — |
| MOD-12 AI (optional) | MOD-10 | Explains analytics output | — |

### 3.3 Implementation Order (topological)
`P0 → MOD-01 → MOD-02 → MOD-03 → MOD-04 → MOD-08 → MOD-05 → MOD-09 → MOD-06 → MOD-07 → MOD-10 → MOD-11 → (MOD-12)`

### 3.4 Critical Path
`P0 → MOD-01 → MOD-03 → MOD-04 → MOD-05 → MOD-06 → MOD-07 → MOD-10 → Hardening → Release`
Any delay on these items delays release. MOD-02, MOD-08, MOD-09 and MOD-11 have some float and can run in parallel tracks (§5).

---

## 4. Development Phases

Effort ranges are **ideal person-days** (total across backend, frontend and test work) and are indicative, for relative sizing only.

### Phase 0 — Platform Foundations

**Goal:** a running, secured, empty application skeleton that every module builds on.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-0.1 | Repository & tooling | pnpm/Turborepo monorepo (`apps/web`, `apps/api`, `packages/shared`), TypeScript strict, ESLint (incl. import-boundary rules), Prettier, commit hooks | ARCH §15, §16 | 3–5 |
| WP-0.2 | CI pipeline | Lint, type-check, unit/integration tests, build, image scan, SAST, secret scan, dependency audit | ARCH §14, SEC §12 | 3–5 |
| WP-0.3 | Local environment | Docker Compose: PostgreSQL, Redis, MinIO, Mailpit; `.env.example`; seed scripts | ARCH §14 | 2–3 |
| WP-0.4 | Backend skeleton | NestJS app + worker entry points, typed config, pino logging with PII redaction, correlation IDs, health endpoints, error filter (ERR-01…11 envelope), Zod validation pipe, Clock abstraction | ARCH §5, API §1 | 5–8 |
| WP-0.5 | Database baseline | Prisma setup, enums, `roles`, `settings`, `files`, `outbox_events`, `audit_logs`, migration pipeline, DB roles & grants | DB §4, §5.1, §5.4, §5.10–5.12, §11 | 4–6 |
| WP-0.6 | Async infrastructure | BullMQ queues and worker bootstrap, outbox writer + relay, reconciliation job skeleton, queue dashboard (internal) | ARCH §8, §9.2 | 4–6 |
| WP-0.7 | File storage adapter | S3-compatible adapter, private bucket policy, upload validation pipeline (content sniffing, size, image re-encode, EXIF strip), signed-URL issuing | ARCH §10, SEC §6 | 4–6 |
| WP-0.8 | Audit log service | Append-only writer in same transaction, allow-listed `details`, trigger blocking update/delete | DB §5.12, SEC §8 | 2–3 |
| WP-0.9 | Security baseline | helmet headers, CSP, CORS, rate-limit middleware, CSRF middleware | SEC §7, §10 | 2–4 |
| WP-0.10 | Frontend skeleton | Vite + React + Router + TanStack Query + MUI theme, HTTP client with ERR mapping, layout shell, error pages | ARCH §4 | 4–6 |
| WP-0.11 | Shared package | Enums (roles, statuses, error codes), constants (30/45/60, 10/15/30), base Zod schemas | ARCH §15 | 1–2 |
| WP-0.12 | Test harness | Vitest, Supertest, Testcontainers (PG/Redis/MinIO), Playwright, fake Clock utilities | ARCH §17 | 3–5 |

**Exit criteria / Milestone M0 — "Platform ready":** CI green on an empty app; health checks pass in local and test environments; upload pipeline strips EXIF in a test; audit trigger rejects UPDATE; security headers verified.

---

### Phase 1 — Identity & Access (MOD-01, MOD-02)

**Goal:** users can log in; every endpoint is protected by role.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-1.1 | Users table & bootstrap | `users` table, first-TA bootstrap (OI-32), argon2id hashing | DB §5.2, SEC-02/03 | 2–4 |
| WP-1.2 | Login & sessions | AUTH-API-01/02, Redis sessions, cookie + CSRF token, rate limiting, generic errors, audit LOGIN_* | FR-001, SEC-05…10 | 4–6 |
| WP-1.3 | RBAC framework | Permission map (PERM-01…19), `@RequirePermission`, ownership policy base, deny-by-default build check, ACCESS_DENIED audit | FR-002, SEC §5 | 3–5 |
| WP-1.4 | User management | AUTH-API-03/04, create user (TA only), list interviewers; UI pages | FR-003, FR-004 | 3–5 |
| WP-1.5 | Settings (read-only) | `settings` seed, SET-API-01; SET-API-02 implemented but disabled (C-3/OI-2); settings page | FR-005 | 2–3 |
| WP-1.6 | Frontend auth & routing | Login page, session handling, role-guarded routes, role home map (OI-36) | ARCH §4.3 | 3–5 |
| WP-1.7 | RBAC test matrix | Generated tests endpoint × role × ownership | SEC §5.6 | 2–3 |

**Exit criteria / M1 — "Secure access":** AC-001.x…AC-004.x, AUTH-AC, SET-AC pass; SEC-AC-01, 09 pass; RBAC matrix green; a TA can create Interviewer and Receptionist accounts and each can log in to their own area.

---

### Phase 2 — Candidates & Scheduling (MOD-03, MOD-04)

**Goal:** TA can register candidates and schedule, reschedule and reassign interviews.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-2.1 | Candidate data & API | `candidates` table with purge columns & CHECKs; CAN-API-01…03; duplicate blocking (ERR-05) | FR-006…008, BR-04 | 4–6 |
| WP-2.2 | Resume upload & access | Multipart upload via storage pipeline; CAN-API-04 signed link; RESUME_ACCESSED audit | FR-006, SEC-44 | 2–4 |
| WP-2.3 | Candidate UI | Create form (shared Zod), search, details with interview list | MOD-03 | 3–5 |
| WP-2.4 | Interview domain model | `interviews` table, constraints, transition trigger; pure-TS state machine (T-1…T-8); time-zone conversion helpers | SRS §4, DB §5.5 | 4–6 |
| WP-2.5 | Schedule interview | SCH-API-01/02/03; overlap query + ERR-07 acknowledge handshake; scheduled_by attribution | FR-009…011, FR-016, FR-017 | 4–6 |
| WP-2.6 | Reschedule & reassign | SCH-API-04/05; allowed-status rules (C-1, C-2); optimistic `version`; domain events EVT-01…03 to outbox | FR-012…015 | 3–5 |
| WP-2.7 | Scheduling UI | Schedule form with conflict dialog, interview list & detail, reschedule/reassign actions | MOD-04 | 4–6 |

**Exit criteria / M2 — "Interviews can be scheduled":** AC-006…AC-017 and CAN-AC/SCH-AC pass; duplicate and double-booking behaviours verified; events for scheduled/rescheduled/reassigned are written to the outbox (delivery comes in Phase 3).

---

### Phase 3 — Notifications, Reception & No-Show (MOD-08, MOD-05, MOD-09)

**Goal:** interviewers are notified; reception can check candidates in with a photo; no-shows are detected.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-3.1 | Notification service | Outbox relay → notification service → `notification_logs` with dedupe; email adapter + templates (content OI-59); retry policy config (OI-50) | FR-035…039, DB §5.8 | 4–6 |
| WP-3.2 | Browser push | VAPID keys, `push_subscriptions`, NOT-API-01/02, service worker, permission prompt UX, expired-subscription cleanup | FR-034, DB §5.9 | 3–5 |
| WP-3.3 | Check-in backend | `check_ins` table & constraints; REC-API-01/02; eligibility (ERR-09), one per day (ERR-05), all rounds to CHECKED_IN, No-Show reversal; EVT-04 | FR-018…023, BR-09…11 | 4–6 |
| WP-3.4 | Photo capture & protection | Camera capture component with upload fallback; photo pipeline; REC-API-03 signed link; PHOTO_ACCESSED audit | FR-020, SEC-20…32 | 4–6 |
| WP-3.5 | Reception UI | Today's list, check-in screen optimised for tablet | MOD-05 | 3–4 |
| WP-3.6 | No-Show job (JOB-01) | Delayed jobs keyed by interview version, conditional update, skip if candidate checked in that day, reconciliation for missed jobs (OI-47) | FR-040, BR-16 | 3–4 |

**Exit criteria / M3 — "Candidate arrival handled":** AC-018…023, AC-035…040, REC-AC, NOT-AC, NSH-AC pass; time-travel tests for No-Show pass; SEC-AC-03…06 pass; interviewer receives email and push for scheduling and arrival in the test environment.

---

### Phase 4 — Interview Execution & Overtime (MOD-06, MOD-07)

**Goal:** interviewers run interviews; overtime alerts and the two-extension limit work exactly as approved.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-4.1 | Start / end | EXE-API-01…04, ownership policy, conditional updates, server times | FR-024…027, BR-12 | 3–5 |
| WP-4.2 | Day-end auto-close (JOB-03) | Repeatable job at configured end of day (OI-8), flagging, alert cancellation | FR-028, BR-18 | 2–3 |
| WP-4.3 | Extensions | `extensions` table; OVT-API-01; atomic limit (ERR-08); 10/15/30 validation | FR-030, FR-031, BR-13 | 3–4 |
| WP-4.4 | Alert scheduler (JOB-02) | Alert at planned end, at each extension end, repeat every 10 min after 2nd extension; job IDs per end time; idempotent handlers; cancellation on end/auto-close; reconciliation | FR-029, FR-032…034, BR-14, BR-15 | 5–8 |
| WP-4.5 | Interviewer UI | My interviews list, run screen (start/end/extend, extensions remaining), push opt-in | MOD-06, MOD-07 | 4–6 |

**Exit criteria / M4 — "Interview day works end to end" (functional MVP of operational flow):** AC-024…034, EXE-AC, OVT-AC pass; MOD-07 §4.3 timeline examples A–E reproduced by time-travel tests (F and G once OI-10 / OI-58 are decided); concurrency tests (parallel extend, check-in vs No-Show) pass; full E2E journey TA → Receptionist → Interviewer passes in Playwright.

---

### Phase 5 — Analytics & Retention (MOD-10, MOD-11)

**Goal:** TA team sees statistics; candidate data is deleted after 6 months.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-5.1 | Analytics queries | Metric definitions ANL-M-01…06 as SQL aggregates with indexes; definitions parameterised for OI-61…65 | FR-041…044 | 4–6 |
| WP-5.2 | Analytics API | ANL-API-01…06, TA-only, date-range validation, no export | FR-045, BR-20 | 2–4 |
| WP-5.3 | Dashboard & analytics UI | Charts (Recharts), TA-wise table, scheduled trend, overtime/extension, wait time; widgets per OI-14 | MOD-10 | 4–6 |
| WP-5.4 | Retention job (JOB-04) | Purge order (objects → files → personal fields → purged_at), `app_retention` role, `retention_runs`, verification, ERR-04 on purged resources | FR-046, SEC-60…66 | 3–5 |

**Exit criteria / M5 — "Feature complete":** all SRS FRs (FR-001…FR-046) implemented; AC-041…046, ANL-AC, RET-AC, SEC-AC-07 pass; analytics figures reconciled against seeded test data by an independent query.

---

### Phase 6 — Hardening, UAT & Release

**Goal:** production-ready, accepted by stakeholders.

| WP | Work package | Key items | Refs | Effort |
|---|---|---|---|---|
| WP-6.1 | Performance & load testing | Against OI-18/19 targets; job lag under load; analytics query timings | NFR-09…11 | 3–5 |
| WP-6.2 | Security assurance | DAST, dependency review, penetration test, fix findings, SEC-AC-01…10 regression | SEC §12 | 4–8 |
| WP-6.3 | Accessibility & browser/device checks | Per OI-20, OI-30; reception tablet camera; push on target browsers | NFR-12, NFR-17 | 2–4 |
| WP-6.4 | Observability & operations | Dashboards, alerts (job lag, 5xx, notification failures, retention failures), runbooks, backup/restore test | ARCH §13, NFR-16 | 3–5 |
| WP-6.5 | Production environment | Infrastructure per OI-80, secrets, DNS/TLS, email domain SPF/DKIM/DMARC, VAPID keys, bootstrap TA | ARCH §14 | 3–6 |
| WP-6.6 | UAT | Role-based UAT scripts from SRS ACs; defect fixing; sign-off | SRS §12 | 4–8 |
| WP-6.7 | Go-live | Migration run, smoke tests, hypercare period, rollback plan | — | 2–3 |

**Exit criteria / M6 — "Go-live":** all go-live decisions (§2.2) closed; zero open critical/high defects; pen-test high findings fixed; UAT signed by TA, Interviewer and Receptionist representatives; backup restore verified.

---

### Phase 7 — AI Insights (optional, MOD-12)

**Entry condition:** M6 reached **and** OI-75, OI-76, OI-77, OI-78 approved.

| WP | Work package | Refs | Effort |
|---|---|---|---|
| WP-7.1 | Fact-sheet builder, pseudonymisation, Claude adapter (`@anthropic-ai/sdk`, `claude-opus-5-5`), structured output, validator | AI §4–6 | 4–6 |
| WP-7.2 | `ai_insights`, `ai_usage`, AI-API-01/02/04, feature flags, budget cap | AI §7 | 3–4 |
| WP-7.3 | Eval set & release gate; weekly digest via Message Batches | AI §9, §4.2 | 3–5 |
| WP-7.4 | Dashboard AI panel with evidence & feedback | AI §7.3 | 2–4 |
| WP-7.5 | (later) AI-05 Q&A with read-only tools | AI §4.4 | 4–6 |

**Exit criteria / M7 — "AI insights live":** AI release gate (AI §9) met; kill switch verified; no PII in requests (automated test).

---

## 5. Implementation Sequence & Parallel Tracks

```mermaid
flowchart LR
    subgraph P0["Phase 0"]
        A0[Platform foundations]
    end
    subgraph P1["Phase 1"]
        A1[MOD-01 Auth & Users] --> A2[MOD-02 Settings]
    end
    subgraph P2["Phase 2"]
        B1[MOD-03 Candidates] --> B2[MOD-04 Scheduling]
    end
    subgraph P3["Phase 3"]
        C1[MOD-08 Notifications]
        C2[MOD-05 Reception] --> C3[MOD-09 No-Show]
    end
    subgraph P4["Phase 4"]
        D1[MOD-06 Execution] --> D2[MOD-07 Overtime]
    end
    subgraph P5["Phase 5"]
        E1[MOD-10 Analytics]
        E2[MOD-11 Retention]
    end
    subgraph P6["Phase 6"]
        F1[Hardening · UAT · Release]
    end
    subgraph P7["Phase 7 (optional)"]
        G1[MOD-12 AI]
    end
    A0 --> A1
    A1 --> B1
    A2 --> B2
    B2 --> C1
    B2 --> C2
    C1 --> C2
    C2 --> D1
    C1 --> D2
    D2 --> E1
    C2 --> E2
    E1 --> F1
    E2 --> F1
    F1 --> G1
```

| Track | Can run in parallel with | Condition |
|---|---|---|
| MOD-02 Settings | MOD-03 Candidates | Both only need MOD-01 |
| MOD-08 Notifications | End of MOD-04 / start of MOD-05 | Outbox events exist from WP-2.6 |
| MOD-11 Retention | MOD-06/07 or MOD-10 | Needs only MOD-03 and MOD-05 data |
| Frontend work packages | Backend of same phase | API contract (API-CONTRACTS.md) is the agreed interface; mock server from OpenAPI |
| Test automation | Every phase | AC-based tests written alongside features |
| Production environment (WP-6.5) | From Phase 3 onward | Needs OI-80 |

---

## 6. Milestones

| Milestone | Name | Gate (all must be true) | Demonstrable outcome |
|---|---|---|---|
| M0 | Platform ready | CI green; health checks; upload pipeline & audit trigger tests pass | Empty secured app deploys to test environment |
| M1 | Secure access | MOD-01/02 ACs; RBAC matrix green; SEC-AC-01, 09 | TA creates users; each role logs in to its own area |
| M2 | Interviews can be scheduled | MOD-03/04 ACs; conflict & duplicate tests | TA registers candidate, schedules, reschedules, reassigns |
| M3 | Candidate arrival handled | MOD-05/08/09 ACs; No-Show time-travel tests; photo security tests | Reception checks in with photo; interviewer notified; no-show auto-marked |
| M4 | Interview day works end to end | MOD-06/07 ACs; MOD-07 timeline examples A–E (F, G after OI-10/OI-58); concurrency tests; E2E journey | Interviewer starts, extends twice, receives alerts, ends |
| M5 | Feature complete | All FR-001…046 and module ACs pass | Analytics dashboard; retention purge demonstrated |
| M6 | Go-live | Decisions closed; no critical/high defects; pen test; UAT sign-off; restore test | Production launch |
| M7 | AI insights live (optional) | OI-75…78 approved; AI release gate | AI panel on TA dashboard |

---

## 7. Testing Strategy

### 7.1 Test Levels

| Level | Tools | Scope | Owner | When |
|---|---|---|---|---|
| Unit | Vitest | Domain logic: state machine, extension rules, alert timeline, No-Show rule, time-zone helpers, validators | Developers | Every commit |
| Integration | Vitest/Jest + Supertest + Testcontainers | API endpoints with real PostgreSQL/Redis/MinIO; DB constraints & triggers; outbox; storage | Developers | Every commit |
| Job / time-based | Fake Clock + BullMQ test harness | JOB-01…04 timing, idempotency, cancellation, reconciliation after downtime | Developers | Every commit |
| Contract | OpenAPI schema diff | API matches API-CONTRACTS.md; frontend types generated from it | Developers | Every build |
| RBAC matrix | Generated tests | Every endpoint × role × ownership | Developers | Every build |
| Concurrency | Parallel request tests | 3rd extension race, duplicate check-in, check-in vs No-Show, concurrent reschedule (`version`) | Developers / QA | Every build |
| End-to-end | Playwright | Role journeys across TA, Receptionist, Interviewer; camera mocked + real-device check later | QA | Nightly + pre-release |
| Security | SAST, secret scan, dependency audit, DAST, pen test | SEC-AC-01…10, OWASP Top 10 | Security / QA | CI + per release |
| Performance | Load tool (e.g. k6) | Targets from OI-18/19; job lag | QA | Phase 6 |
| Accessibility & compatibility | Automated a11y checks + manual | Per OI-20, OI-30 | QA | Phase 6 |
| UAT | Scripted scenarios from SRS ACs | Business acceptance per role | Stakeholders | Phase 6 |

### 7.2 Traceability
- Every SRS acceptance criterion (AC-001.1 … AC-046.1) and module criterion (`AUTH-AC-nn` … `RET-AC-nn`), security criterion (SEC-AC-nn) and AI criterion has at least one automated test whose name starts with the AC ID.
- A CI report lists ACs without tests; milestone gates require it to be empty for the modules in scope.

### 7.3 Critical Test Scenarios (must pass before M4/M5)

| # | Scenario | Refs |
|---|---|---|
| TS-01 | Interview started at 10:00 for 45 min, not ended → exactly one alert at 10:45 | FR-029 |
| TS-02 | Two extensions (15 + 10) → alerts at each end; then every 10 minutes until end | FR-032, FR-033 |
| TS-03 | Third extension attempt → ERR-08; concurrent double extend → only one succeeds when one remains | BR-13 |
| TS-04 | Ending between repeat alerts → no further alerts | AC-033.2 |
| TS-05 | No check-in by +15 min → NO_SHOW; check-in at +14 min → not NO_SHOW | FR-040 |
| TS-06 | Candidate with 10:00 and 14:00 rounds checks in once → both CHECKED_IN; 14:00 never NO_SHOW | FR-022 |
| TS-07 | Late check-in after NO_SHOW → CHECKED_IN | FR-023 |
| TS-08 | Start before check-in → ERR-06; early start after check-in → allowed, planned end from actual start | FR-025, FR-026 |
| TS-09 | Still in progress at end of day → AUTO_CLOSED, flagged, alerts stop | FR-028 |
| TS-10 | Duplicate candidate email or phone → ERR-05 | FR-007 |
| TS-11 | Interviewer double-booked → ERR-07, then saved on acknowledge | FR-011 |
| TS-12 | Interviewer cannot see or act on another's interview | NFR-03 |
| TS-13 | Retention run → photo/resume objects gone, personal fields cleared, APIs ERR-04 | FR-046 |
| TS-14 | DST / time-zone boundary for scheduled times and day-end job | BR-22 |
| TS-15 | Worker restart / Redis loss → reconciliation re-creates missing timers | NFR-05 |

### 7.4 Test Data & Environments
- Synthetic data only (no real candidate data in non-production).
- Seed sets: minimal (one of each role), operational day (multi-round candidates, overlaps), analytics month (known expected figures).
- Environments: local (Compose) → CI (Testcontainers) → test → staging (production-like) → production.

---

## 8. Definition of Ready & Done

### 8.1 Definition of Ready (work package can start)
- Upstream modules passed their milestone gate (§3).
- Relevant open items decided **or** explicitly marked "build with placeholder" (§2.2).
- API contract and DB changes for the WP agreed (API-CONTRACTS, DATABASE-SCHEMA).
- Acceptance criteria identified.

### 8.2 Definition of Done (work package complete)
- Code reviewed; lint, type-check, all tests green in CI.
- Every in-scope AC has an automated test.
- RBAC rows added and passing; inputs validated with shared schemas.
- Audit events emitted where specified; no PII in logs (log check).
- DB migration reviewed and reversible plan documented.
- OpenAPI updated; contract test green.
- UI reviewed on target devices for the role (reception: tablet).
- Feature demonstrated to stakeholders at the phase milestone.

---

## 9. Release & Environment Strategy

| Topic | Approach |
|---|---|
| Branching | Trunk-based with short-lived branches; protected main; PR review required |
| Feature flags | Incomplete features hidden in shared environments; AI behind flags |
| Migrations | Forward-only, backwards-compatible (expand → migrate → contract); run before new API version |
| Deployment | Images built once, promoted test → staging → production |
| Rollback | Previous image redeploy; migrations designed to be compatible with previous version |
| Hypercare | Defined period after go-live with daily review of job lag, notification failures, errors |

---

## 10. Delivery Risks & Mitigations

| ID | Risk | L | I | Mitigation | Owner |
|---|---|:-:|:-:|---|---|
| DR-01 | Many open items (78) undecided, delaying go-live or causing rework | H | H | Decision gates per phase (§2); placeholders via config; weekly decision review | Product owner |
| DR-02 | Team size and dates unknown → plan cannot be scheduled | H | M | Resolve OI-79 before Phase 0; re-baseline plan | Project sponsor |
| DR-03 | Time-based jobs (alerts, No-Show, day-end) behave incorrectly at edges (DST, restarts, clock drift) | M | H | Fake-clock tests (TS-01…09, 14, 15), reconciliation sweep, job-lag monitoring | Tech lead |
| DR-04 | Browser push not delivered on some devices (e.g. iOS requires the web app to be added to the home screen; users may deny permission) | M | M | Email always sent as well; device/browser list (OI-20); onboarding guidance for interviewers | Tech lead |
| DR-05 | Reception tablet camera permissions / quality issues | M | M | File-upload fallback (FR-020); early device test in Phase 3 | QA |
| DR-06 | Email deliverability (spam filtering) | M | M | SPF/DKIM/DMARC, reputable provider (OI-80), monitoring of bounces | Ops |
| DR-07 | Concurrency defects (extension limit, check-in vs No-Show) | M | H | Conditional updates + DB constraints + concurrency tests | Tech lead |
| DR-08 | Data-protection requirements (OI-21) arrive late and change photo handling | M | H | Privacy-by-design already (SEC §6); consent step can be added to check-in | Product owner |
| DR-09 | Performance targets unknown until late (OI-18/19) | M | M | Indexes and load tests designed early; decide targets before Phase 5 | Tech lead |
| DR-10 | Scope creep (new features, AI pressure) | M | M | Approved requirements are the baseline; changes via change control; AI isolated in Phase 7 | Product owner |
| DR-11 | Analytics definitions disputed after build (OI-61…65) | M | M | Definitions parameterised; reconcile with stakeholders using seeded data before M5 | Product owner |
| DR-12 | Third-party dependency or provider change (email, push, storage) | L | M | Adapter interfaces (ports) for each provider | Tech lead |
| DR-13 | Security findings late in pen test | M | H | Security controls in DoD, SAST/DAST from Phase 0, early threat-model review | Security |
| DR-14 | Key-person dependency on domain knowledge | M | M | Specs as single source of truth; pairing; ADRs | Tech lead |

---

## 11. FR Traceability to Phases

| FRs | Module | Phase | WP |
|---|---|---|---|
| FR-001 – FR-004 | MOD-01 | 1 | WP-1.1 – 1.4, 1.6, 1.7 |
| FR-005 | MOD-02 | 1 | WP-1.5 |
| FR-006 – FR-008 | MOD-03 | 2 | WP-2.1 – 2.3 |
| FR-009 – FR-017 | MOD-04 | 2 | WP-2.4 – 2.7 |
| FR-018 – FR-023 | MOD-05 | 3 | WP-3.3 – 3.5 |
| FR-024 – FR-028 | MOD-06 | 4 | WP-4.1, 4.2, 4.5 |
| FR-029 – FR-034 | MOD-07 | 4 (alerts delivered via Phase 3 WP-3.1/3.2) | WP-4.3, 4.4, 4.5 |
| FR-035 – FR-039 | MOD-08 | 3 | WP-3.1, 3.2 |
| FR-040 | MOD-09 | 3 | WP-3.6 |
| FR-041 – FR-045 | MOD-10 | 5 | WP-5.1 – 5.3 |
| FR-046 | MOD-11 | 5 | WP-5.4 |
| NFR-01 – NFR-08 | Platform / Security | 0 – 1, enforced in all | WP-0.4 – 0.9, WP-1.2, 1.3 |
| NFR-09 – NFR-17 | Pending values | 6 | WP-6.1 – 6.4 |
| (AI, not approved) | MOD-12 | 7 | WP-7.1 – 7.5 |

---

## 12. Effort Summary (indicative)

| Phase | Ideal person-days (range) |
|---|---|
| Phase 0 — Foundations | 37 – 59 |
| Phase 1 — Identity & Access | 19 – 31 |
| Phase 2 — Candidates & Scheduling | 24 – 38 |
| Phase 3 — Notifications, Reception, No-Show | 21 – 31 |
| Phase 4 — Execution & Overtime | 17 – 26 |
| Phase 5 — Analytics & Retention | 13 – 21 |
| Phase 6 — Hardening, UAT, Release | 21 – 39 |
| **Total (Phases 0–6)** | **152 – 245** |
| Phase 7 — AI (optional, incl. Q&A) | 16 – 25 |

These are sizing ranges for planning discussion, not commitments. Calendar duration = effort ÷ effective team capacity, after OI-79.

---

## 13. Open Items Raised by This Plan

| ID | Question | Status |
|---|---|---|
| OI-79 | **New.** Team size/composition, target go-live date, working cadence (sprint length) | Needs decision before Phase 0 |
| OI-80 | **New.** Hosting provider/environment and email provider | Needs decision before Phase 0 (environment) / Phase 6 (production) |
