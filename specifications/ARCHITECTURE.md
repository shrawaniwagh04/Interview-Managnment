# Architecture Design
# Interview Tracking System (Interview Management System)

| Field | Value |
|---|---|
| Document | Solution Architecture |
| Version | 1.0 (Draft for technical sign-off) |
| Date | 2026-12-15 |
| Inputs | `SRS.md` v1.0, `00-module-index-and-conventions.md`, `MOD-01` … `MOD-11` |
| Mandated stack | React (frontend), Node.js (backend) |
| Status | Design only — no implementation |

> Technology choices in this document are **recommendations** for technical sign-off (they resolve OI-32 and OI-33 as proposals). Functional behaviour is unchanged from the SRS. Where an open item (OI-xx) affects the design, the design is made configurable rather than assuming a value.

---

## Table of Contents
1. Architecture Goals & Drivers
2. Architecture Overview (style, context, containers)
3. Technology Stack & Rationale
4. Frontend Architecture (React)
5. Backend Architecture (Node.js)
6. Database Design
7. API Communication
8. Background Job System
9. Notification System
10. File Storage Architecture
11. Security Architecture
12. Scalability, Reliability & Performance
13. Observability
14. Deployment Architecture
15. Project Folder Structure
16. Clean Code & Maintainability Standards
17. Testing Strategy
18. Architecture Decision Records (ADR)
19. Open Items Affecting Architecture

---

## 1. Architecture Goals & Drivers

| # | Driver | Source | Architectural response |
|---|---|---|---|
| AD-1 | 11 well-defined functional modules | MOD-01…11 | Modular monolith; one backend module per spec module |
| AD-2 | Time-critical automatic actions (No-Show +15 min, overtime alerts, 10-min repeats, day-end close, 6-month purge) | NFR-05, JOB-01…04 | Durable, persistent job queue with delayed & repeatable jobs + reconciliation sweep |
| AD-3 | Alerts by email **and** browser push | NFR-06, D-13 | Notification service with outbox, per-channel workers, delivery log |
| AD-4 | Strict role & ownership rules (Interviewer sees only own) | NFR-02, NFR-03 | Server-side RBAC guard + ownership policy layer |
| AD-5 | Hard business invariants under concurrency (max 2 extensions, single check-in/day, state machine) | BR-10, BR-13, SRS §4.2 | DB constraints + conditional (atomic) state transitions |
| AD-6 | Sensitive personal data (photos, resumes, contact details) with 6-month deletion | NFR-08, FR-046 | Private object storage, encryption, signed URLs, purge job |
| AD-7 | Single office / single time zone | NFR-04, BR-22 | UTC storage + one configured `OFFICE_TIMEZONE` |
| AD-8 | Many undecided values (OI-2, OI-8, OI-19 …) | SRS §11 | Configuration-driven rules; no hard-coded open values |
| AD-9 | Unknown scale (OI-18) | NFR-09 | Stateless API + separately scalable workers; scale-out path documented |

---

## 2. Architecture Overview

### 2.1 Architectural Style
**Modular monolith** backend (one codebase, one API deployable, one worker deployable) with a **Single-Page Application** frontend.

- Each backend module owns its data, services and endpoints and communicates with other modules only through **public service interfaces** and **domain events** (EVT-01…10).
- The same codebase runs in two processes: **API** (HTTP) and **Worker** (background jobs). Both are stateless and horizontally scalable.
- Module boundaries are drawn so that any module can later be extracted into a service without redesign.

Why not microservices: one office, three roles, scale TBD; microservices would add network, deployment and data-consistency cost with no current benefit.

### 2.2 System Context

```mermaid
flowchart LR
    TA([TA Team])
    INT([Interviewer])
    REC([Receptionist])
    CAND([Candidate<br/>not a system user])

    SYS[[Interview Tracking System]]

    MAIL[(Email Service<br/>SMTP / SES)]
    PUSH[(Browser Push Services<br/>FCM · Mozilla · Apple)]
    OBJ[(Object Storage<br/>S3-compatible)]

    TA -->|schedule, manage users, analytics| SYS
    INT -->|start / end / extend| SYS
    REC -->|check-in + photo| SYS
    CAND -. arrives at reception .-> REC

    SYS -->|emails| MAIL
    SYS -->|web push| PUSH
    SYS -->|photos, resumes| OBJ
    MAIL --> INT
    PUSH --> INT
```

### 2.3 Container Diagram

```mermaid
flowchart TB
    subgraph Client["Browser"]
        SPA["React SPA<br/>(TypeScript, Vite)"]
        SW["Service Worker<br/>(Web Push receiver)"]
    end

    subgraph Edge["Edge"]
        RP["Reverse Proxy / Load Balancer<br/>TLS, static assets, rate limit"]
    end

    subgraph App["Application (Node.js 24 LTS, NestJS)"]
        API["API process<br/>REST /api/v1"]
        WRK["Worker process<br/>BullMQ consumers + schedulers"]
    end

    subgraph Data["Data"]
        PG[("PostgreSQL 17<br/>system of record")]
        RD[("Redis 7<br/>sessions + job queues")]
        S3[("Object storage<br/>private bucket")]
    end

    EXT1["Email provider"]
    EXT2["Web Push services"]

    SPA -->|HTTPS JSON| RP --> API
    SW -. push events .- EXT2
    API --> PG
    API --> RD
    API -->|upload via server| S3
    WRK --> PG
    WRK --> RD
    WRK --> S3
    WRK --> EXT1
    WRK --> EXT2
```

### 2.4 Module Map (spec → code)

| Spec module | Backend module | Frontend feature | Owns tables | Owns jobs |
|---|---|---|---|---|
| MOD-01 AUTH | `auth`, `users` | `features/auth`, `features/users` | users | — |
| MOD-02 SET | `settings` | `features/settings` | settings | — |
| MOD-03 CAN | `candidates` | `features/candidates` | candidates | — |
| MOD-04 SCH | `scheduling` | `features/scheduling` | interviews (write: schedule fields) | — |
| MOD-05 REC | `reception` | `features/reception` | check_ins | — |
| MOD-06 EXE | `execution` | `features/my-interviews` | interviews (write: run fields) | JOB-03 |
| MOD-07 OVT | `overtime` | `features/my-interviews` (extend) | extensions | JOB-02 |
| MOD-08 NOT | `notifications` | `features/push` + service worker | notification_logs, push_subscriptions | dispatch |
| MOD-09 NSH | `no-show` | — | — (writes interview status) | JOB-01 |
| MOD-10 ANL | `analytics` | `features/dashboard`, `features/analytics` | — (read-only) | — |
| MOD-11 RET | `retention` | — | retention_runs | JOB-04 |

---

## 3. Technology Stack & Rationale

### 3.1 Frontend

| Concern | Choice | Reason |
|---|---|---|
| Language | **TypeScript 5** | Type safety shared with backend; fewer runtime defects |
| Framework | **React 19** | Mandated; mature ecosystem |
| Build tool | **Vite** | Fast dev server and builds; first-class TS |
| Routing | **React Router 7** | Nested, role-guarded routes |
| Server state | **TanStack Query 5** | Caching, refetch, retries, mutations; removes most global state |
| Client state | React context (auth/session only) | Little client-only state — avoids Redux overhead |
| Forms & validation | **React Hook Form + Zod** | Zod schemas shared with backend → one source of validation truth (VAL-xx) |
| UI components | **MUI (Material UI) 7** + MUI X Date Pickers | Accessible components, data tables, date/time pickers out of the box |
| Charts | **Recharts** | Simple, declarative charts for analytics |
| Dates / time zone | **date-fns + date-fns-tz** | Display in office time zone (NFR-04); tree-shakeable |
| Camera capture | Native **MediaDevices.getUserMedia** API | No dependency; fallback to `<input type="file" accept="image/*" capture>` (FR-020) |
| Push | **Service Worker + Push API + Notification API** | Browser push (D-13) |
| HTTP client | **fetch wrapper** (typed) | Small; cookies sent automatically; central error mapping |

### 3.2 Backend

| Concern | Choice | Reason |
|---|---|---|
| Runtime | **Node.js 24 LTS** | Mandated; long-term support |
| Language | **TypeScript 5** | Shared types with frontend |
| Framework | **NestJS 11** | Built-in modules, dependency injection, guards, pipes, interceptors → maps 1-to-1 to spec modules; enforces structure for maintainability |
| ORM / migrations | **Prisma 6** | Type-safe queries, declarative schema, versioned migrations |
| Validation | **Zod** (via shared package) + Nest pipe | Same schemas as frontend |
| Job queue | **BullMQ 5** on **Redis 7** | Durable delayed jobs, repeatable (cron) jobs, retries with backoff, job IDs for de-duplication/cancellation |
| Email | **Nodemailer** over SMTP, or provider SDK (e.g. AWS SES) | Provider-agnostic adapter |
| Web push | **web-push** (VAPID) | Standard Web Push protocol; no vendor lock-in |
| Password hashing | **argon2id** | Current OWASP-recommended algorithm |
| Sessions | **Server-side sessions in Redis**, HTTP-only cookie | Instant revocation, no token storage in browser JS (see ADR-05) |
| File storage SDK | **AWS SDK v3 (S3 client)** | Works with AWS S3, MinIO and other S3-compatible stores |
| Image processing | **sharp** | Validate, resize, re-encode, strip EXIF from photos |
| Logging | **pino** (nestjs-pino) | Fast structured JSON logs; redaction support |
| API docs | **@nestjs/swagger (OpenAPI 3)** | Generated contract from code |
| Security middleware | **helmet**, `@nestjs/throttler` | Security headers; rate limiting |

### 3.3 Data & Infrastructure

| Concern | Choice | Reason |
|---|---|---|
| Database | **PostgreSQL 17** | Relational data with strong constraints (unique, check, partial indexes), transactions, `timestamptz`, good aggregate queries for analytics |
| Cache / queue backend | **Redis 7** (or Valkey) | Required by BullMQ; also session store |
| Object storage | **S3-compatible** (AWS S3 in cloud, MinIO on-premise) | Durable, private, lifecycle-capable storage for photos/resumes |
| Containers | **Docker** | Same artefact in all environments |
| Local dev | **Docker Compose** (Postgres, Redis, MinIO, Mailpit) | One-command environment; Mailpit captures emails |
| Monorepo | **pnpm workspaces + Turborepo** | Shared packages, cached builds |
| CI | Any (e.g. GitHub Actions) | Lint → type-check → test → build → image |

Hosting provider and region: **TBD** (not decided) — the design is cloud-agnostic.

---

## 4. Frontend Architecture (React)

### 4.1 Principles
- **Feature-based structure**: each feature folder contains its pages, components, API hooks and schemas. Mirrors backend modules.
- **Server state lives in TanStack Query**; no duplicated copies in global stores.
- **Role-aware routing**: routes declare allowed roles; UI hides what the API would refuse anyway (the API is the real enforcement — NFR-02).
- **Shared contracts**: request/response types and Zod schemas come from `packages/shared`.
- **No business rule only in the UI**: UI rules (e.g. disable Extend after 2) mirror server rules for UX; the server decides.

### 4.2 Layering

```mermaid
flowchart TB
    Pages["Pages / Routes<br/>(role-guarded)"] --> Comp["Feature components"]
    Comp --> Hooks["Feature API hooks<br/>(TanStack Query)"]
    Hooks --> Client["HTTP client<br/>(fetch wrapper, error mapping)"]
    Comp --> UI["Shared UI kit<br/>(MUI-based)"]
    Hooks --> Shared["packages/shared<br/>types · Zod schemas · enums"]
    Client -->|HTTPS + cookie| API[(REST API)]
```

### 4.3 Application Shell & Routing

| Route | Role | Feature | Spec |
|---|---|---|---|
| `/login` | public | auth | MOD-01 |
| `/ta/interviews` | TA | scheduling | MOD-04 |
| `/ta/interviews/new`, `/ta/interviews/:id` | TA | scheduling | MOD-04 |
| `/ta/candidates`, `/ta/candidates/new` | TA | candidates | MOD-03 |
| `/ta/users` | TA | users | MOD-01 |
| `/ta/settings` | TA | settings | MOD-02 |
| `/ta/dashboard`, `/ta/analytics` | TA | dashboard / analytics | MOD-10 |
| `/reception` | RECEPTIONIST | reception | MOD-05 |
| `/reception/check-in/:candidateId` | RECEPTIONIST | reception (camera / upload) | MOD-05 |
| `/interviewer/interviews`, `/interviewer/interviews/:id` | INTERVIEWER | my-interviews (start/end/extend) | MOD-06, MOD-07 |

Home route per role: **TBD (OI-36)** — configured in one `roleHome` map.

### 4.4 Key Frontend Flows
- **Check-in with photo**: `CameraCapture` component → canvas → JPEG blob → preview → submit as `multipart/form-data`. If camera permission is denied or unavailable, switch to file upload (EC-14).
- **Push subscription**: after an Interviewer logs in, request notification permission → register service worker → `PushManager.subscribe(VAPID public key)` → `POST /api/v1/notifications/push-subscriptions`. If permission is denied, email still works (EC-21).
- **Interview run screen**: shows status, current end time, extensions used (AC-031.3), Start / End / Extend buttons driven by server state. Live timer is **TBD (OI-55)**; the component is optional behind a feature flag.
- **Double-booking warning**: on `ERR-07`, show a confirmation dialog listing conflicts; on confirm resend with `acknowledgeConflict: true`.

### 4.5 Error Handling
Central HTTP client maps the error envelope (`00-…conventions` §7.2):
- `ERR-01` → redirect to `/login`
- `ERR-02` → field errors bound to form fields
- `ERR-03`/`ERR-04` → "not available" page
- `ERR-05…09` → inline business message

---

## 5. Backend Architecture (Node.js)

### 5.1 Layered Module Structure (Clean Architecture inside each module)

```mermaid
flowchart TB
    C["Controller<br/>HTTP in/out, DTO validation"] --> A["Application service (use cases)<br/>orchestrates, transactions, emits events"]
    A --> D["Domain<br/>entities, state machine, rules (pure TS)"]
    A --> R["Repository interface"]
    R --> I["Infrastructure<br/>Prisma repo, S3 adapter, mail adapter, queue adapter"]
    A --> P["Policies<br/>RBAC + ownership"]
```

- **Controllers** are thin: validate → call use case → map result.
- **Domain layer is framework-free** (no Nest, no Prisma): status transitions, extension rules, alert timeline calculation, No-Show rule. Fully unit-testable.
- **Infrastructure adapters** implement interfaces (ports), so providers (SES vs SMTP, S3 vs MinIO) are swappable.
- **Clock abstraction** (`Clock.now()`) injected everywhere time matters — makes time rules testable and guarantees server time (FR-021).

### 5.2 Cross-Cutting Components

| Component | Responsibility |
|---|---|
| `AuthGuard` | Resolves session cookie → user; `ERR-01` if absent |
| `RolesGuard` + `@Roles()` | Enforces PERM-xx matrix (NFR-02) |
| `Ownership policies` | e.g. `InterviewerOwnsInterview` for MOD-06/07 (NFR-03) |
| `ZodValidationPipe` | Applies shared Zod schemas (VAL-xx) → `ERR-02` |
| `ErrorFilter` | Maps domain errors to `ERR-xx` envelope |
| `EventBus` (in-process) + **Outbox** | Publishes EVT-xx reliably (see §9.2) |
| `ConfigModule` | Typed, validated env + DB settings (OI-dependent values) |
| `RequestContext` | Correlation ID, current user for logs |

### 5.3 Interview State Machine (domain)

Implemented once in `domain/interview-state.ts` and enforced by **conditional updates** so concurrent actors cannot break it.

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED
    SCHEDULED --> CHECKED_IN: T-1 check-in
    SCHEDULED --> NO_SHOW: T-2 +15 min, no check-in
    NO_SHOW --> CHECKED_IN: T-3 late check-in
    NO_SHOW --> SCHEDULED: T-4 reschedule
    SCHEDULED --> SCHEDULED: T-5 reschedule / reassign
    CHECKED_IN --> IN_PROGRESS: T-6 start
    IN_PROGRESS --> COMPLETED: T-7 end
    IN_PROGRESS --> AUTO_CLOSED: T-8 end of day
    COMPLETED --> [*]
    AUTO_CLOSED --> [*]
```

Atomic transition pattern (example T-6):
```sql
UPDATE interviews
   SET status = 'IN_PROGRESS', actual_start_at = now(), planned_end_at = now() + planned_duration_min * interval '1 minute',
       current_end_at = now() + planned_duration_min * interval '1 minute', version = version + 1
 WHERE id = $1 AND interviewer_id = $2 AND status = 'CHECKED_IN';
-- 0 rows updated → ERR-06 INVALID_STATE (or ERR-03 if not owner)
```

Same pattern for extensions (BR-13):
```sql
UPDATE interviews
   SET extensions_used = extensions_used + 1, current_end_at = current_end_at + $3 * interval '1 minute', version = version + 1
 WHERE id = $1 AND interviewer_id = $2 AND status = 'IN_PROGRESS' AND extensions_used < 2
RETURNING extensions_used, current_end_at;
-- 0 rows → ERR-08 EXTENSION_LIMIT_REACHED / ERR-06
```

### 5.4 Process Model

| Process | Entry point | Runs | Scales by |
|---|---|---|---|
| API | `apps/api/src/main.ts` | HTTP controllers, outbox writer | Replicas behind load balancer |
| Worker | `apps/api/src/worker.ts` | BullMQ processors, cron schedulers, outbox relay | Replicas / per-queue concurrency |

Both use the same modules; the worker simply does not mount HTTP controllers.

---

## 6. Database Design

### 6.1 Principles
- PostgreSQL is the **single source of truth**; Redis holds only sessions and queue state (rebuildable).
- All timestamps `timestamptz` (UTC). Interview date + start time are stored as one `scheduled_start_at timestamptz`, converted using `OFFICE_TIMEZONE` (BR-22).
- Business invariants enforced **in the database as well as in code** (defence in depth).
- UUID v7 primary keys (time-ordered, non-guessable).
- `version` column on `interviews` for optimistic concurrency.

### 6.2 Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ INTERVIEWS : "schedules (TA)"
    USERS ||--o{ INTERVIEWS : "conducts (INTERVIEWER)"
    CANDIDATES ||--o{ INTERVIEWS : has
    CANDIDATES ||--o{ CHECK_INS : "max 1 per day"
    USERS ||--o{ CHECK_INS : "records (RECEPTIONIST)"
    INTERVIEWS ||--o{ EXTENSIONS : "max 2"
    INTERVIEWS ||--o{ NOTIFICATION_LOGS : triggers
    USERS ||--o{ NOTIFICATION_LOGS : receives
    USERS ||--o{ PUSH_SUBSCRIPTIONS : owns
    USERS ||--o{ SETTINGS : updates
    FILES ||--o| CANDIDATES : "resume"
    FILES ||--o| CHECK_INS : "photo"

    USERS {
        uuid id PK
        citext email UK
        text password_hash
        user_role role
        text display_name "TBD OI-31"
        bool active "TBD OI-3"
        uuid created_by FK
        timestamptz created_at
    }
    CANDIDATES {
        uuid id PK
        text name
        citext email UK
        text phone UK
        text position
        uuid resume_file_id FK
        uuid created_by FK
        timestamptz created_at
        timestamptz purge_after
    }
    INTERVIEWS {
        uuid id PK
        uuid candidate_id FK
        uuid interviewer_id FK
        uuid scheduled_by_id FK
        timestamptz scheduled_start_at
        smallint planned_duration_min "30/45/60"
        interview_status status
        timestamptz actual_start_at
        timestamptz planned_end_at
        timestamptz current_end_at
        smallint extensions_used "0..2"
        timestamptz actual_end_at
        bool auto_closed_flag
        int reschedule_count
        int version
    }
    EXTENSIONS {
        uuid id PK
        uuid interview_id FK
        smallint sequence "1..2"
        smallint minutes "10/15/30"
        uuid created_by FK
        timestamptz created_at
    }
    CHECK_INS {
        uuid id PK
        uuid candidate_id FK
        date check_in_date
        timestamptz checked_in_at
        uuid photo_file_id FK
        uuid receptionist_id FK
    }
    FILES {
        uuid id PK
        text storage_key
        file_kind kind "PHOTO/RESUME"
        text mime_type
        int size_bytes
        text sha256
        timestamptz created_at
    }
    NOTIFICATION_LOGS {
        uuid id PK
        notification_type type
        uuid interview_id FK
        uuid recipient_user_id FK
        channel channel
        timestamptz trigger_at
        timestamptz sent_at
        delivery_status status
        int attempts
    }
    PUSH_SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        text endpoint UK
        jsonb keys
        timestamptz created_at
    }
    SETTINGS {
        text key PK
        jsonb value
        uuid updated_by FK
        timestamptz updated_at
    }
```

Supporting tables (not in ERD): `outbox_events` (id, type, payload jsonb, created_at, published_at), `retention_runs` (id, started_at, finished_at, counts, errors).

### 6.3 Constraints Mapped to Rules

| Constraint | Enforces |
|---|---|
| `UNIQUE (email)` on users (citext → case-insensitive, pending OI-37) | VAL-17 |
| `UNIQUE (email)`, `UNIQUE (phone)` on candidates | BR-04, FR-007 |
| `CHECK (planned_duration_min IN (30,45,60))` | BR-05 |
| `CHECK (extensions_used BETWEEN 0 AND 2)` | BR-13 |
| `UNIQUE (interview_id, sequence)` + `CHECK (sequence IN (1,2))` on extensions | BR-13 |
| `CHECK (minutes IN (10,15,30))` on extensions | VAL-15 |
| `UNIQUE (candidate_id, check_in_date)` on check_ins | BR-10 |
| `check_ins.photo_file_id NOT NULL` | BR-09 |
| Enum `user_role` with 3 values; `role NOT NULL` | BR-01, BR-02 |
| FK `interviews.interviewer_id` → users; role checked in service | BR-06, VAL-07 |

> Allowed values (30/45/60, 10/15/30) are fixed per approved decisions. If OI-2 makes them editable settings, the CHECK constraints are replaced by service-level validation against `settings`.

### 6.4 Indexes

| Index | Serves |
|---|---|
| `interviews (interviewer_id, scheduled_start_at)` | Interviewer list, double-booking check (FR-011) |
| `interviews (scheduled_start_at) WHERE status = 'SCHEDULED'` | No-Show sweep, reception day list |
| `interviews (status) WHERE status = 'IN_PROGRESS'` | Alert reconciliation, day-end close |
| `interviews (scheduled_by_id, created_at)` | TA-wise stats (FR-041) |
| `check_ins (check_in_date)` | Reception list |
| `candidates (purge_after)` | Retention purge |
| `notification_logs (interview_id, type)` | Idempotency of alerts |

### 6.5 Migrations & Data Access
- Prisma schema is the source; every change is a versioned migration committed to git; migrations run as a separate deploy step before the new API version starts.
- Complex conditional updates (§5.3) and analytics aggregates use Prisma's typed raw SQL (`$queryRaw` with parameters — never string concatenation).

---

## 7. API Communication

### 7.1 Style
- **REST over HTTPS, JSON**, base `/api/v1` (per conventions §7).
- File uploads: `multipart/form-data` to the API (server validates and streams to storage).
- File downloads: API returns a **short-lived pre-signed URL** after permission check.
- **OpenAPI 3** spec generated from controllers; published at `/api/docs` in non-production.
- Versioning: URI major version; additive changes only within `v1`.

### 7.2 Request Pipeline

```mermaid
sequenceDiagram
    participant B as Browser (SPA)
    participant P as Reverse proxy
    participant A as API (NestJS)
    participant R as Redis (sessions)
    participant D as PostgreSQL

    B->>P: HTTPS request + session cookie + CSRF header
    P->>A: forward (rate limited)
    A->>A: helmet headers, correlation id
    A->>R: AuthGuard: load session
    A->>A: RolesGuard (PERM) → Ownership policy
    A->>A: ZodValidationPipe (VAL-xx)
    A->>D: Use case (transaction, conditional update, outbox insert)
    A-->>B: 2xx JSON / error envelope ERR-xx
```

### 7.3 Endpoint Summary
Full contracts are in each module spec (`<CODE>-API-nn`). Summary:

Paths below are exactly those defined in the module specs (prefix `/api/v1`):

| Module | Endpoints |
|---|---|
| AUTH | `POST /auth/login`, `GET /auth/me`, `POST /users`, `GET /users?role=INTERVIEWER` (logout pending OI-34) |
| SET | `GET /settings`, `PUT /settings/{key}` (inactive until OI-2) |
| CAN | `POST /candidates` (multipart), `GET /candidates?query=`, `GET /candidates/{candidateId}`, `GET /candidates/{candidateId}/resume` |
| SCH | `POST /interviews`, `GET /interviews`, `GET /interviews/{interviewId}`, `PATCH /interviews/{interviewId}/schedule`, `PATCH /interviews/{interviewId}/interviewer` |
| REC | `GET /reception/interviews`, `POST /reception/check-ins` (multipart), `GET /reception/check-ins/{checkInId}/photo` |
| EXE | `GET /interviewer/interviews`, `GET /interviewer/interviews/{interviewId}`, `POST /interviews/{interviewId}/start`, `POST /interviews/{interviewId}/end` |
| OVT | `POST /interviews/{interviewId}/extensions` |
| NOT | `POST /notifications/push-subscriptions`, `DELETE /notifications/push-subscriptions/{subscriptionId}` |
| ANL | `GET /dashboard`, `GET /analytics/summary`, `GET /analytics/scheduled-trend`, `GET /analytics/ta-statistics`, `GET /analytics/overtime-extensions`, `GET /analytics/wait-time` |

Explicitly **not** provided (per MOD-04): any delete/cancel endpoint for interviews, any interview history endpoint.

The VAPID **public** key for push subscription is delivered to the SPA through build-time configuration (`VITE_VAPID_PUBLIC_KEY`), so no extra endpoint is needed.

### 7.4 Pagination & Filtering (proposal for OI-33)
Offset pagination `?page=&pageSize=` (max 100), `sort=field:asc|desc`, explicit filter params. Response `{ items, total, page, pageSize }`.

### 7.5 Real-time
No WebSocket is required by approved decisions (alerts are email + push). Dashboard refresh mode is **TBD (OI-66)**; the frontend supports interval refetch via TanStack Query without backend change. A Server-Sent Events channel can be added later if live dashboards are requested.

---

## 8. Background Job System

### 8.1 Design
- **BullMQ** queues on Redis; workers in the Worker process.
- **Delayed jobs** for per-interview timers; **repeatable (cron) jobs** for daily tasks.
- **Deterministic job IDs** so a reschedule/extension can replace a job instead of duplicating it.
- **Idempotent handlers**: every handler re-reads the interview and acts only if the state still matches (protects against duplicates and stale jobs).
- **Reconciliation sweep** every minute catches anything missed during downtime (OI-47 cut-off configurable).
- Job timing tolerance target: **TBD (OI-19)**.

### 8.2 Queues

| Queue | Job | Trigger / schedule | Job ID | Spec |
|---|---|---|---|---|
| `no-show` | `evaluate-no-show` | Delayed to `scheduled_start_at + 15 min` on EVT-01/02 | `noshow:{interviewId}:{version}` | JOB-01, FR-040 |
| `overtime` | `alert-end-time` | Delayed to `planned_end_at` on EVT-05; to new `current_end_at` on EVT-08 | `ot:{interviewId}:end:{extensionsUsed}` | JOB-02, FR-029, FR-032 |
| `overtime` | `alert-repeat` | After the 2nd-extension alert fires, delayed +10 min, chained | `ot:{interviewId}:rep:{n}` | FR-033 |
| `day-end` | `auto-close` | Repeatable cron at `END_OF_DAY` (OI-8) in `OFFICE_TIMEZONE` | `day-end:{date}` | JOB-03, FR-028 |
| `retention` | `purge` | Repeatable cron (frequency OI-60) | `retention:{date}` | JOB-04, FR-046 |
| `notifications` | `send-email`, `send-push` | From outbox relay | `notif:{logId}:{channel}` | MOD-08 |
| `maintenance` | `reconcile` | Every 1 min | `reconcile` (repeatable) | NFR-05 |
| `maintenance` | `outbox-relay` | Every few seconds (fallback to immediate) | — | §9.2 |

### 8.3 Overtime Alert Timeline (JOB-02)

```mermaid
sequenceDiagram
    participant I as Interviewer
    participant API
    participant Q as overtime queue
    participant W as Worker
    participant N as notifications

    I->>API: Start (10:00, 45 min)
    API->>Q: delay alert-end-time @10:45 (ot:id:end:0)
    Q->>W: 10:45 fire
    W->>W: still IN_PROGRESS and current_end_at = 10:45? yes
    W->>N: EVT-09 alert #1 (planned end)
    I->>API: Extend +15 (ext 1)
    API->>Q: delay @11:00 (ot:id:end:1)
    Q->>W: 11:00 → EVT-09 alert #2
    I->>API: Extend +10 (ext 2)
    API->>Q: delay @11:10 (ot:id:end:2)
    Q->>W: 11:10 → EVT-09 alert #3
    W->>Q: delay alert-repeat @11:20
    Q->>W: 11:20 → alert, re-queue @11:30 …
    I->>API: End (11:25)
    API->>Q: remove pending ot:id:* jobs
    Note over W: any late job sees status ≠ IN_PROGRESS → no-op
```

### 8.4 No-Show vs Check-In Race
Check-in (T-1) and No-Show (T-2) both use conditional updates on `status = 'SCHEDULED'`. Whichever commits first wins; if No-Show wins and the candidate then checks in, T-3 (NO_SHOW → CHECKED_IN) applies (FR-023). The No-Show handler also skips interviews whose candidate already has a check-in for that day (FR-022, AC-040.3).

### 8.5 Failure Handling
- Retries with exponential backoff; dead-letter (failed set) retained and visible in the ops queue dashboard (Bull Board, ops-only network access).
- Worker crash: jobs stay in Redis and are picked up by another worker.
- Redis loss: reconciliation sweep rebuilds pending timers from PostgreSQL (`SCHEDULED` interviews past start+15, `IN_PROGRESS` past `current_end_at`).

---

## 9. Notification System

### 9.1 Flow

```mermaid
flowchart LR
    UC["Use case<br/>(schedule, reschedule, reassign, check-in)"] -->|same DB transaction| OB[(outbox_events)]
    JOB2["JOB-02 overtime"] -->|EVT-09| OB
    OB --> RELAY["Outbox relay"]
    RELAY --> NS["Notification service<br/>resolve recipient (Interviewer only, BR-19)<br/>build content (NT-01…09)<br/>create notification_logs rows"]
    NS --> QE["queue: send-email"]
    NS --> QP["queue: send-push"]
    QE --> EM["Email adapter<br/>(SMTP / SES)"]
    QP --> WP["Web-push adapter<br/>(VAPID)"]
    EM --> LOG[(notification_logs<br/>SENT / FAILED)]
    WP --> LOG
```

### 9.2 Transactional Outbox (why)
A notification must never be sent for a change that rolled back, and never be lost for a change that committed. The use case writes the business change **and** an `outbox_events` row in one transaction; the relay publishes committed rows to the queue and marks them published. Consumers are idempotent (`notif:{logId}:{channel}`).

### 9.3 Channels
| Channel | Mechanism | Notes |
|---|---|---|
| Email | Nodemailer/SES adapter; HTML + text templates | Sender address, templates **TBD (OI-59)** |
| Browser push | `web-push` with VAPID keys; payload minimal (type, interview id, short text) | Expired subscriptions (HTTP 404/410) are deleted automatically |

Retry policy (attempts, interval, escalation): **TBD (OI-50)** — implemented as configurable BullMQ `attempts` + `backoff`.

### 9.4 Privacy in Notifications
Push payloads and emails include only fields approved in MOD-08; no photos or resumes are ever attached.

---

## 10. File Storage Architecture

### 10.1 Design

| Aspect | Design |
|---|---|
| Store | S3-compatible object storage, **private bucket**, no public access |
| Encryption | Server-side encryption at rest (SSE-S3/KMS); TLS in transit |
| Key layout | `photos/{yyyy}/{mm}/{uuid}.jpg`, `resumes/{yyyy}/{mm}/{uuid}.{ext}` — random, non-guessable, no personal data in keys |
| Upload path | Browser → API (multipart, streamed) → validation → storage. The API is the only writer |
| Validation | Size limit and allowed types **configurable** (TBD OI-16, OI-22); type detected from **file content (magic bytes)**, not the extension |
| Photo processing | `sharp`: decode (rejects corrupt/non-images), auto-orient, resize to max dimension, re-encode JPEG, **strip EXIF/GPS metadata** |
| Resume processing | Type check; optional malware scan (ClamAV) — recommended, not mandated |
| Metadata | `files` table: key, kind, mime, size, sha256 |
| Download | API checks permission (PERM-19 / OI-26, OI-39) → returns pre-signed GET URL valid for a short time (e.g. 5 min) |
| Deletion | MOD-11 purge deletes objects then rows; versioning disabled or lifecycle-expire old versions so deleted data is really gone (backups: OI-68) |

### 10.2 Upload Sequence (check-in photo)

```mermaid
sequenceDiagram
    participant R as Receptionist (SPA)
    participant A as API
    participant S as Object storage
    participant D as PostgreSQL

    R->>A: POST /reception/check-ins (candidateId, photo)
    A->>A: auth + role RECEPTIONIST; VAL-11 eligibility; VAL-12 photo
    A->>A: sharp: verify, strip EXIF, re-encode
    A->>S: PUT photos/2026/12/{uuid}.jpg
    A->>D: TX: insert files, insert check_ins (unique candidate+date),<br/>update interviews → CHECKED_IN, insert outbox EVT-04
    alt TX fails
        A->>S: delete uploaded object (compensation)
    end
    A-->>R: 201 check-in (checkedInAt = server time)
```

Orphan objects (upload succeeded, crash before compensation) are removed by the reconciliation job comparing storage keys against `files`.

---

## 11. Security Architecture

### 11.1 Authentication & Sessions
- Email + password (D-2); passwords hashed with **argon2id** (policy TBD OI-23).
- On login, a random session ID is stored in Redis (user id, role, expiry) and sent as cookie: `HttpOnly; Secure; SameSite=Strict; Path=/`.
- Session rotation on login; idle/absolute timeout configurable (OI-23); logout deletes the session (OI-34).
- Login rate-limited per IP and per email; generic error message for any failure (no user enumeration).

### 11.2 Authorization
- Deny by default: every controller declares `@Roles(...)`.
- Ownership policies for Interviewer endpoints (`/interviewer/...` queries and interview start/end/extend always filter by `interviewer_id = session.userId`) — NFR-03.
- Role checked **on every request** from the session, not from client input.

### 11.3 OWASP Top 10 Controls

| Risk | Control |
|---|---|
| Broken access control | Guards + ownership policies + tests for every PERM row |
| Cryptographic failures | TLS 1.2+, argon2id, encrypted storage, secrets in a secret manager |
| Injection | Prisma parameterised queries; Zod validation; no dynamic SQL strings |
| Insecure design | State machine with atomic transitions; DB constraints |
| Security misconfiguration | helmet headers, strict CORS (SPA origin only), no stack traces in responses, Swagger off in production |
| Vulnerable components | Lockfile, Dependabot/Renovate, `pnpm audit` in CI |
| Identification & auth failures | Rate limiting, session rotation, secure cookies |
| Software & data integrity | CI-built images, pinned versions, migration review |
| Logging & monitoring failures | Structured security logs (login success/failure, permission denials) |
| SSRF | No user-supplied URLs fetched by the server |

### 11.4 CSRF & XSS
- `SameSite=Strict` cookie **plus** a CSRF token header for state-changing requests.
- React escapes output by default; no `dangerouslySetInnerHTML`; strict Content-Security-Policy.

### 11.5 Personal Data
- PII (names, emails, phones) redacted in logs.
- Photos/resumes only via short-lived signed URLs.
- 6-month purge (FR-046); applicable law and consent **TBD (OI-21)**.

### 11.6 Secrets
DB credentials, Redis password, storage keys, SMTP credentials, VAPID private key, session secret — injected via environment from a secret manager; never committed.

---

## 12. Scalability, Reliability & Performance

| Concern | Approach |
|---|---|
| Horizontal scale | API and Worker are stateless (sessions + jobs in Redis, data in Postgres, files in object storage) → add replicas |
| Job throughput | Per-queue concurrency; separate worker deployments per queue if needed |
| DB load | Indexes in §6.4; connection pooling (PgBouncer when replicas grow); analytics on a read replica if load requires |
| Analytics growth | Start with SQL aggregates; add materialised views refreshed periodically if response targets (OI-19) are not met |
| Large lists | Pagination (OI-33) |
| Static assets | Served by reverse proxy/CDN with long-cache hashed filenames |
| Reliability | Outbox (no lost notifications), idempotent jobs, reconciliation sweep, DB constraints |
| Backups | Postgres PITR backups; object storage versioning policy aligned to retention (OI-24, OI-68) |
| Capacity targets | **TBD (OI-18, OI-19, OI-24)** — design does not depend on specific numbers |

---

## 13. Observability

| Signal | Tooling | Content |
|---|---|---|
| Logs | pino JSON → central log store | Correlation ID, user ID, module, event; PII redacted |
| Metrics | OpenTelemetry / Prometheus | Request latency, error rate, queue depth, job lag (actual fire time − due time), notification failures |
| Tracing | OpenTelemetry | API → DB → queue spans |
| Health | `/health/live`, `/health/ready` (DB, Redis, storage) | For orchestrator probes |
| Queue UI | Bull Board (ops network only) | Failed/delayed jobs |
| Alerting (ops) | On job lag, failure rate, 5xx rate | Thresholds after OI-19 |

---

## 14. Deployment Architecture

```mermaid
flowchart TB
    U[Users' browsers] -->|HTTPS| LB["Load balancer / Reverse proxy (TLS)<br/>serves SPA static build"]
    LB --> API1[API replica 1]
    LB --> API2[API replica n]
    subgraph Private network
        API1 & API2 --> PG[(PostgreSQL<br/>primary + backups)]
        API1 & API2 --> RD[(Redis)]
        API1 & API2 --> S3[(Object storage)]
        W1[Worker replica 1] & W2[Worker replica n] --> PG
        W1 & W2 --> RD
        W1 & W2 --> S3
    end
    W1 & W2 --> MAIL[Email provider]
    W1 & W2 --> PUSH[Web Push services]
```

| Environment | Composition |
|---|---|
| Local | Docker Compose: postgres, redis, minio, mailpit; `pnpm dev` runs web + api + worker |
| Staging / Production | Container platform (Kubernetes, ECS, or similar — **TBD**); managed Postgres & Redis recommended |

Release pipeline: lint → type-check → unit tests → integration tests (Testcontainers) → build images → run migrations → deploy API & Worker → smoke tests.

---

## 15. Project Folder Structure

```
interview-tracking-system/
├── apps/
│   ├── web/                               # React SPA
│   │   ├── public/
│   │   │   └── sw.js                      # Service worker (push)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── App.tsx
│   │   │   │   ├── router.tsx             # role-guarded routes
│   │   │   │   ├── providers.tsx          # QueryClient, Theme, Auth
│   │   │   │   └── role-home.ts           # OI-36
│   │   │   ├── features/
│   │   │   │   ├── auth/                  # MOD-01 login, session
│   │   │   │   ├── users/                 # MOD-01 user admin (TA)
│   │   │   │   ├── settings/              # MOD-02
│   │   │   │   ├── candidates/            # MOD-03
│   │   │   │   ├── scheduling/            # MOD-04
│   │   │   │   ├── reception/             # MOD-05 (camera-capture/)
│   │   │   │   ├── my-interviews/         # MOD-06 + MOD-07
│   │   │   │   ├── push/                  # MOD-08 subscription
│   │   │   │   ├── dashboard/             # MOD-10
│   │   │   │   └── analytics/             # MOD-10
│   │   │   │       ├── api/               # TanStack Query hooks
│   │   │   │       ├── components/
│   │   │   │       ├── pages/
│   │   │   │       └── index.ts           # public surface of feature
│   │   │   ├── shared/
│   │   │   │   ├── api/http-client.ts     # fetch wrapper, ERR-xx mapping
│   │   │   │   ├── ui/                    # MUI-based design system
│   │   │   │   ├── hooks/
│   │   │   │   └── utils/time.ts          # office time zone formatting
│   │   │   └── main.tsx
│   │   ├── tests/e2e/                     # Playwright
│   │   ├── index.html
│   │   └── vite.config.ts
│   │
│   └── api/                               # NestJS (API + Worker entrypoints)
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts                    # first TA account (OI-32)
│       ├── src/
│       │   ├── main.ts                    # HTTP process
│       │   ├── worker.ts                  # job process
│       │   ├── app.module.ts
│       │   ├── config/                    # typed env + settings schema
│       │   ├── common/
│       │   │   ├── auth/                  # AuthGuard, RolesGuard, @Roles
│       │   │   ├── policies/              # ownership policies
│       │   │   ├── errors/                # domain errors → ERR-xx filter
│       │   │   ├── validation/            # ZodValidationPipe
│       │   │   ├── clock/                 # Clock abstraction
│       │   │   ├── events/                # EventBus + outbox
│       │   │   └── logging/
│       │   ├── infrastructure/
│       │   │   ├── prisma/
│       │   │   ├── redis/
│       │   │   ├── queue/                 # BullMQ setup, queue names
│       │   │   ├── storage/               # S3 adapter, image processor
│       │   │   ├── mail/                  # email adapter + templates
│       │   │   └── push/                  # web-push adapter
│       │   └── modules/
│       │       ├── auth/                  # MOD-01
│       │       ├── users/                 # MOD-01
│       │       ├── settings/              # MOD-02
│       │       ├── candidates/            # MOD-03
│       │       ├── scheduling/            # MOD-04
│       │       ├── reception/             # MOD-05
│       │       ├── execution/             # MOD-06 (+ day-end job)
│       │       ├── overtime/              # MOD-07 (+ alert jobs)
│       │       ├── notifications/         # MOD-08
│       │       ├── no-show/               # MOD-09 (+ no-show job)
│       │       ├── analytics/             # MOD-10
│       │       └── retention/             # MOD-11 (+ purge job)
│       │           ├── controllers/       # (if module has HTTP API)
│       │           ├── application/       # use cases / services
│       │           ├── domain/            # pure rules, entities
│       │           ├── infrastructure/    # repositories
│       │           ├── jobs/              # BullMQ processors
│       │           ├── dto/
│       │           └── <name>.module.ts
│       └── test/
│           ├── unit/
│           └── integration/               # Testcontainers (PG, Redis, MinIO)
│
├── packages/
│   ├── shared/                            # used by web + api
│   │   ├── src/
│   │   │   ├── enums/                     # roles, statuses, ERR codes
│   │   │   ├── schemas/                   # Zod schemas (VAL-xx)
│   │   │   ├── contracts/                 # request/response types
│   │   │   └── constants/                 # 30/45/60, 10/15/30, limits
│   │   └── package.json
│   ├── eslint-config/
│   └── tsconfig/
│
├── infra/
│   ├── docker/
│   │   ├── api.Dockerfile
│   │   └── web.Dockerfile
│   ├── docker-compose.yml                 # postgres, redis, minio, mailpit
│   └── nginx/                             # reverse proxy config
│
├── specifications/                        # this folder (SRS, modules, architecture)
├── .github/workflows/ci.yml
├── turbo.json
├── pnpm-workspace.yaml
├── .env.example
└── README.md
```

### 15.1 Dependency Rules (enforced by lint)
- `features/*` in web may import `shared/*` and `packages/shared`, **not** other features' internals (only their `index.ts`).
- Backend `modules/*` may call another module only via its exported service, never its repository or tables.
- `domain/` folders import nothing from Nest, Prisma, or infrastructure.
- `infrastructure/` implements interfaces declared in `application/` or `domain/`.

---

## 16. Clean Code & Maintainability Standards

| Area | Standard |
|---|---|
| Language | TypeScript `strict: true` in all packages |
| Lint / format | ESLint (incl. import-boundary rules) + Prettier; enforced in CI and pre-commit (lint-staged) |
| Naming | Module, folder and file names mirror spec modules; IDs (FR-xxx) referenced in test names for traceability |
| Single source of truth | Enums, constants and Zod schemas only in `packages/shared` |
| Configuration | No magic numbers; open-item values in config/settings with validation |
| Errors | Typed domain errors mapped centrally to ERR-xx |
| Commits | Conventional Commits; PR review required |
| Docs | OpenAPI generated; ADRs in `specifications/` kept current |
| Dependency updates | Renovate/Dependabot weekly |

---

## 17. Testing Strategy

| Level | Tool | Focus |
|---|---|---|
| Unit | Vitest | Domain rules: state machine, extension limit, alert timeline, No-Show rule (fake Clock) |
| Integration | Vitest/Jest + Supertest + Testcontainers | API endpoints with real Postgres/Redis/MinIO; DB constraints; permission matrix |
| Job tests | BullMQ with fake Clock / time travel | JOB-01…04 timing and idempotency |
| Contract | OpenAPI schema check | Frontend/backend compatibility |
| E2E | Playwright | Role journeys: TA schedules → Receptionist checks in → Interviewer starts/extends/ends |
| Security | OWASP ZAP baseline in CI; dependency audit | — |

Every SRS acceptance criterion (AC-xxx.n) and module AC (`<CODE>-AC-nn`) maps to at least one automated test; test names include the AC ID.

---

## 18. Architecture Decision Records (summary)

| ADR | Decision | Alternatives considered | Reason |
|---|---|---|---|
| ADR-01 | Modular monolith | Microservices | Small domain, one office; lower ops cost; extractable later |
| ADR-02 | NestJS on Node.js 24 LTS | Express, Fastify (bare) | Opinionated modules, DI, guards = consistent structure across 11 modules |
| ADR-03 | PostgreSQL + Prisma | MongoDB; TypeORM | Relational data + strict constraints; type-safe client and migrations |
| ADR-04 | BullMQ + Redis for jobs | node-cron, Agenda (Mongo), pg-boss | Durable delayed jobs with IDs, retries, cron, mature dashboard |
| ADR-05 | Server-side sessions (Redis) with HTTP-only cookie | JWT in localStorage | Immediate revocation; no token exposed to JS; browser-only clients |
| ADR-06 | Transactional outbox for notifications | Send inside request | No lost or phantom notifications |
| ADR-07 | Upload through API, download via pre-signed URL | Direct browser upload via pre-signed PUT | Server validates/strips EXIF before storing sensitive photos |
| ADR-08 | Shared Zod schemas in monorepo | Separate validation per side | One definition of VAL-xx rules |
| ADR-09 | UTC storage + single `OFFICE_TIMEZONE` | Local times in DB | Correct arithmetic across DST; matches BR-22 |
| ADR-10 | Atomic conditional updates for state transitions | Read-then-write in code | Prevents races (extension limit, check-in vs No-Show) |
| ADR-11 | React SPA (Vite) | Next.js SSR | Internal authenticated app; no SEO need; simpler deployment |

---

## 19. Open Items Affecting Architecture

| OI | Impact | How the design accommodates it |
|---|---|---|
| OI-2 | Which values are editable | Constants vs `settings` table; CHECK constraints swappable |
| OI-8 | End-of-day time | `END_OF_DAY` config for JOB-03 cron |
| OI-15, OI-60, OI-67, OI-68, OI-69 | Retention scope & frequency | `purge_after` column, configurable cron, purge strategy per table |
| OI-16, OI-22 | File types and sizes | Config-driven upload validator |
| OI-18, OI-19, OI-24 | Scale, latency, availability | Stateless scale-out, job-lag metrics, backups; sizing after values known |
| OI-20 | Browsers/devices | Push and camera APIs require modern browsers; fallback upload path |
| OI-21 | Data-protection law | Encryption, minimal payloads, purge; consent flow can be added to check-in |
| OI-23, OI-34 | Password policy, logout | Configurable policy; session design supports logout |
| OI-26, OI-39, OI-57 | Who sees photos/resumes/details | Permission policy per file kind; signed-URL endpoint gated by policy |
| OI-31 | Display name | Nullable column ready |
| OI-32 | Tech & session mechanism | **Proposed by this document** — needs sign-off |
| OI-33 | Pagination | **Proposed in §7.4** — needs sign-off |
| OI-36 | Role home screens | Single `role-home` map |
| OI-37 | Case-insensitive email | `citext` proposed; switchable to `text` |
| OI-50 | Notification retry | BullMQ attempts/backoff config |
| OI-55 | Live timer | Optional UI component behind flag |
| OI-66 | Dashboard refresh | Refetch interval or future SSE |

---

*End of document.*
