# API Contract Specification
# Interview Tracking System

| Field | Value |
|---|---|
| Document | API Contract Specification (REST, JSON) |
| Version | 1.0 (Draft for sign-off) |
| Date | 2026-12-15 |
| Base URL | `/api/v1` |
| Inputs | `SRS.md`, `00-module-index-and-conventions.md` §7, `MOD-01`…`MOD-11` (§7 API Requirements), `ARCHITECTURE.md` §7, §11 |
| Companion | `DATABASE-SCHEMA.md` |
| Status | Specification only — no implementation |

> This is the **consolidated, authoritative** API contract. It keeps the paths, fields and error codes from the module specifications and aligns them with the architecture. Differences from the module specs are listed in §9. Values not yet decided are marked **TBD (OI-xx)**.

---

## 1. Conventions

### 1.1 Transport & Format
| Item | Rule |
|---|---|
| Protocol | HTTPS only (TLS 1.2+) |
| Body format | `application/json; charset=utf-8`; uploads `multipart/form-data` |
| Field naming | `camelCase` |
| IDs | UUID strings (v7), e.g. `0193b3a2-7c4e-7d10-9a01-5f2c00000101` |
| Dates | `YYYY-MM-DD`, office-local (`scheduledDate`, `checkInDate`) |
| Times | `HH:mm` 24-hour, office-local (`scheduledStartTime`) |
| Timestamps | ISO 8601 UTC, e.g. `2026-12-20T09:50:12Z`; UI converts to office time zone (NFR-04) |
| Server-generated times | `checkedInAt`, `actualStartAt`, `actualEndAt`, extension `createdAt` — any client-supplied value is rejected (`ERR-02`) (FR-021) |
| Empty values | Absent optional values are returned as `null` |

> Example timestamps assume an office time zone offset of +00:00 purely so local and UTC values read the same. The real office time zone is configuration.

### 1.2 Authentication & Session (ARCHITECTURE ADR-05)
| Item | Rule |
|---|---|
| Login | `POST /auth/login` sets cookie `sid` (`HttpOnly; Secure; SameSite=Strict; Path=/`) |
| CSRF | Login also sets cookie `XSRF-TOKEN` (readable by JS). Every `POST`, `PUT`, `PATCH`, `DELETE` must send header `X-XSRF-TOKEN` with the same value; mismatch ⇒ `ERR-03` |
| Unauthenticated | Any endpoint other than login and health ⇒ `ERR-01` |
| Authorisation | Role (PERM matrix, SRS §3.1) and ownership (NFR-03) checked on every request |
| Session lifetime | **TBD (OI-23)** · Logout endpoint **TBD (OI-34)** |

### 1.3 Pagination, Sorting, Filtering (proposal for OI-33)
List endpoints accept `page` (≥1, default 1) and `pageSize` (1–100, default 25). Response:
```json
{ "items": [], "total": 0, "page": 1, "pageSize": 25 }
```
Filters and sort keys per endpoint are marked *proposal* until OI-33 is signed off.

### 1.4 Error Envelope
```json
{
  "error": {
    "code": "ERR-02",
    "name": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "fields": [ { "field": "email", "rule": "VAL-02", "message": "Enter a valid email address" } ],
    "requestId": "req-7f3a1c"
  }
}
```
`fields` appears only for `ERR-02` / `ERR-05`. Additional keys (`conflicts`, `existing`) are defined per endpoint. Stack traces and internal details are never returned.

### 1.5 Error Codes

| Code | Name | HTTP | Meaning |
|---|---|---|---|
| ERR-01 | UNAUTHENTICATED | 401 | No/expired session, or invalid login credentials |
| ERR-02 | VALIDATION_ERROR | 400 | A validation rule (VAL-xx) failed |
| ERR-03 | FORBIDDEN | 403 | Role, ownership or CSRF check failed |
| ERR-04 | NOT_FOUND | 404 | Resource does not exist (or has been purged) |
| ERR-05 | DUPLICATE | 409 | Unique value already exists |
| ERR-06 | INVALID_STATE | 409 | Action not allowed in the interview's current status |
| ERR-07 | INTERVIEWER_CONFLICT | 409 | Double-booking warning not yet acknowledged |
| ERR-08 | EXTENSION_LIMIT_REACHED | 409 | Two extensions already used |
| ERR-09 | NOT_ELIGIBLE_FOR_CHECK_IN | 409 | Candidate has no interview today |
| ERR-10 | RATE_LIMITED | 429 | Too many requests (login protection) — *added, see §9* |
| ERR-11 | INTERNAL_ERROR | 500 | Unexpected server error — *added, see §9* |

Error precedence for one request: `ERR-01` → `ERR-03` (role) → `ERR-02` (shape) → `ERR-04` → `ERR-03` (ownership) → business errors (`ERR-05…09`).

---

## 2. Endpoint Catalogue

| # | Method & Path | Role | Module | FR |
|---|---|---|---|---|
| AUTH-API-01 | `POST /auth/login` | Public | MOD-01 | FR-001 |
| AUTH-API-02 | `GET /auth/me` | Any | MOD-01 | FR-001, FR-002 |
| AUTH-API-03 | `POST /users` | TA | MOD-01 | FR-003, FR-004 |
| AUTH-API-04 | `GET /users?role=INTERVIEWER` | TA | MOD-01 | FR-009, FR-013 |
| SET-API-01 | `GET /settings` | TA | MOD-02 | FR-005 |
| SET-API-02 | `PUT /settings/{key}` | TA (inactive, OI-2) | MOD-02 | FR-005 |
| CAN-API-01 | `POST /candidates` | TA | MOD-03 | FR-006, FR-007 |
| CAN-API-02 | `GET /candidates?query=` | TA | MOD-03 | FR-008, FR-009 |
| CAN-API-03 | `GET /candidates/{candidateId}` | TA | MOD-03 | FR-007, FR-008 |
| CAN-API-04 | `GET /candidates/{candidateId}/resume` | TA (others OI-39) | MOD-03 | FR-006 |
| SCH-API-01 | `POST /interviews` | TA | MOD-04 | FR-009–011, FR-016 |
| SCH-API-02 | `GET /interviews` | TA | MOD-04 | FR-017 |
| SCH-API-03 | `GET /interviews/{interviewId}` | TA | MOD-04 | FR-017 |
| SCH-API-04 | `PATCH /interviews/{interviewId}/schedule` | TA | MOD-04 | FR-011, FR-012, FR-014 |
| SCH-API-05 | `PATCH /interviews/{interviewId}/interviewer` | TA | MOD-04 | FR-011, FR-013 |
| REC-API-01 | `GET /reception/interviews` | Receptionist | MOD-05 | FR-018, FR-019 |
| REC-API-02 | `POST /reception/check-ins` | Receptionist | MOD-05 | FR-019–023 |
| REC-API-03 | `GET /reception/check-ins/{checkInId}/photo` | Receptionist (others OI-26) | MOD-05 | FR-020 |
| EXE-API-01 | `GET /interviewer/interviews` | Interviewer | MOD-06 | FR-024 |
| EXE-API-02 | `GET /interviewer/interviews/{interviewId}` | Interviewer (own) | MOD-06 | FR-024 |
| EXE-API-03 | `POST /interviews/{interviewId}/start` | Interviewer (own) | MOD-06 | FR-025, FR-026 |
| EXE-API-04 | `POST /interviews/{interviewId}/end` | Interviewer (own) | MOD-06 | FR-027 |
| OVT-API-01 | `POST /interviews/{interviewId}/extensions` | Interviewer (own) | MOD-07 | FR-030, FR-031 |
| NOT-API-01 | `POST /notifications/push-subscriptions` | Interviewer | MOD-08 | FR-034 |
| NOT-API-02 | `DELETE /notifications/push-subscriptions/{subscriptionId}` | Interviewer (own) | MOD-08 | FR-034 |
| ANL-API-01 | `GET /analytics/summary` | TA | MOD-10 | FR-041–044 |
| ANL-API-02 | `GET /analytics/ta-statistics` | TA | MOD-10 | FR-041, FR-042 |
| ANL-API-03 | `GET /analytics/scheduled-trend` | TA | MOD-10 | FR-041 |
| ANL-API-04 | `GET /analytics/overtime-extensions` | TA | MOD-10 | FR-043 |
| ANL-API-05 | `GET /analytics/wait-time` | TA | MOD-10 | FR-044 |
| ANL-API-06 | `GET /dashboard` | TA | MOD-10 | SRS §5.10 |
| OPS-API-01 | `GET /health/live` | Public (no data) | Platform | NFR-05 |
| OPS-API-02 | `GET /health/ready` | Public (no data) | Platform | NFR-05 |

**Not provided by requirement:** interview cancel/delete (FR-015, BR-08), interview history (D-21), check-in edit/delete (FR-021), check-in without a scheduled interview (FR-019), check-out (OI-11), analytics export (FR-045), notification inbox (D-13), audit log access (OI-70), logout (OI-34), password reset (OI-17), user edit/deactivate (OI-3), candidate edit/delete (OI-3).

### 2.1 Example IDs used below
| Name | ID |
|---|---|
| TA user | `0193b3a2-7c4e-7d10-9a01-5f2c00000101` |
| Interviewer A | `0193b3a2-7c4e-7d10-9a01-5f2c00000201` |
| Interviewer B | `0193b3a2-7c4e-7d10-9a01-5f2c00000202` |
| Receptionist | `0193b3a2-7c4e-7d10-9a01-5f2c00000301` |
| Candidate | `0193b3a3-11aa-7b20-8c02-6d3e00001001` |
| Interview (10:00) | `0193b3a4-22bb-7c30-9d03-7e4f00005001` |
| Interview (14:00) | `0193b3a4-22bb-7c30-9d03-7e4f00005002` |

---

## 3. Authentication & Users (MOD-01)

### AUTH-API-01 — Log in
`POST /api/v1/auth/login` · Public · FR-001

Request
```json
{ "email": "ta.one@example.com", "password": "<password>" }
```
| Field | Rules | VAL |
|---|---|---|
| email | required; valid email format | VAL-17 |
| password | required; non-empty | VAL-19 |

Response `200` (+ `Set-Cookie: sid=…`, `Set-Cookie: XSRF-TOKEN=…`)
```json
{
  "user": {
    "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000101",
    "email": "ta.one@example.com",
    "role": "TA"
  }
}
```
Errors

| Code | When |
|---|---|
| ERR-02 | email or password missing / malformed |
| ERR-01 | wrong email or password — same generic message for both |
| ERR-10 | too many failed attempts (limits TBD OI-23) |

```json
{ "error": { "code": "ERR-01", "name": "UNAUTHENTICATED", "message": "Email or password is incorrect" } }
```

### AUTH-API-02 — Current user
`GET /api/v1/auth/me` · Any role · FR-001, FR-002

Response `200`
```json
{ "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000101", "email": "ta.one@example.com", "role": "TA" }
```
Errors: `ERR-01`.

### AUTH-API-03 — Create user
`POST /api/v1/users` · TA · FR-003, FR-004

Request
```json
{ "email": "interviewer.a@example.com", "password": "<initial password>", "role": "INTERVIEWER" }
```
| Field | Rules | VAL |
|---|---|---|
| email | required; valid email; unique among users (case rule OI-37) | VAL-17 |
| password | required; policy **TBD (OI-23)** | VAL-19 |
| role | required; exactly one of `TA`, `INTERVIEWER`, `RECEPTIONIST`; arrays rejected | VAL-18 |
| displayName | not accepted until **OI-31** | — |

Response `201`
```json
{
  "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201",
  "email": "interviewer.a@example.com",
  "role": "INTERVIEWER",
  "createdBy": "0193b3a2-7c4e-7d10-9a01-5f2c00000101",
  "createdAt": "2026-12-15T10:05:00Z"
}
```
Errors

| Code | When |
|---|---|
| ERR-01 | not logged in |
| ERR-03 | caller is not TA |
| ERR-02 | VAL-17 / VAL-18 / VAL-19 |
| ERR-05 | email already used |

```json
{
  "error": {
    "code": "ERR-02", "name": "VALIDATION_ERROR", "message": "User could not be created",
    "fields": [ { "field": "role", "rule": "VAL-18", "message": "Select exactly one role" } ]
  }
}
```

### AUTH-API-04 — List interviewers
`GET /api/v1/users?role=INTERVIEWER` · TA · FR-009, FR-013

| Query | Rules |
|---|---|
| role | required; only `INTERVIEWER` accepted until **OI-35** |
| page, pageSize | §1.3 (proposal) |

Response `200`
```json
{
  "items": [
    { "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201", "email": "interviewer.a@example.com", "role": "INTERVIEWER" },
    { "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000202", "email": "interviewer.b@example.com", "role": "INTERVIEWER" }
  ],
  "total": 2, "page": 1, "pageSize": 25
}
```
Errors: `ERR-01`, `ERR-03`, `ERR-02` (role other than INTERVIEWER).

---

## 4. Settings (MOD-02)

### SET-API-01 — Get settings
`GET /api/v1/settings` · TA · FR-005

Response `200`
```json
{
  "items": [
    { "key": "interview.durationOptionsMin", "value": [30, 45, 60], "editable": false },
    { "key": "extension.optionsMin", "value": [10, 15, 30], "editable": false },
    { "key": "extension.maxCount", "value": 2, "editable": false },
    { "key": "alert.repeatIntervalMin", "value": 10, "editable": false },
    { "key": "noShow.graceMin", "value": 15, "editable": false },
    { "key": "autoClose.endOfDayTime", "value": null, "editable": false }
  ],
  "total": 6
}
```
Errors: `ERR-01`, `ERR-03`.

### SET-API-02 — Update setting *(inactive until OI-2)*
`PUT /api/v1/settings/{key}` · TA · FR-005

Request `{ "value": 15 }` → Response `200`
```json
{ "key": "noShow.graceMin", "value": 15, "editable": true, "updatedBy": "0193b3a2-7c4e-7d10-9a01-5f2c00000101", "updatedAt": "2026-12-15T11:00:00Z" }
```
Errors: `ERR-01`, `ERR-03` (not TA, or key not editable — currently all keys), `ERR-04` (unknown key), `ERR-02` (value invalid for key).

---

## 5. Candidates / Interviewees (MOD-03)

### CAN-API-01 — Create candidate
`POST /api/v1/candidates` · TA · `multipart/form-data` · FR-006, FR-007

| Part | Type | Rules | VAL |
|---|---|---|---|
| name | text | required; trimmed; non-empty; max length **TBD (OI-29)** | VAL-01 |
| email | text | required; valid email; unique among candidates | VAL-02, BR-04 |
| phone | text | required; unique among candidates; format **TBD (OI-29)**; stored normalised | VAL-03, BR-04 |
| position | text | required; non-empty (free text vs list **TBD OI-29**) | VAL-04 |
| resume | file | mandatory? types? size? **TBD (OI-16)**; type checked from file content | VAL-05 |

Response `201`
```json
{
  "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001",
  "name": "Asha Rao",
  "email": "asha.rao@example.com",
  "phone": "+919800000010",
  "position": "Backend Engineer",
  "resume": { "fileName": "asha_rao_cv.pdf", "sizeBytes": 182344 },
  "createdBy": "0193b3a2-7c4e-7d10-9a01-5f2c00000101",
  "createdAt": "2026-12-15T10:20:00Z"
}
```
Errors

| Code | When |
|---|---|
| ERR-01 / ERR-03 | not logged in / not TA |
| ERR-02 | VAL-01…05 |
| ERR-05 | email **or** phone already exists — creation blocked (FR-007) |

```json
{
  "error": {
    "code": "ERR-05", "name": "DUPLICATE",
    "message": "A candidate with this email or phone already exists",
    "fields": [ { "field": "email", "rule": "VAL-02", "message": "Email already used" } ],
    "existing": [ { "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00000998", "name": "Asha Rao" } ]
  }
}
```

### CAN-API-02 — Search candidates
`GET /api/v1/candidates?query={text}` · TA · FR-008, FR-009

| Query | Rules |
|---|---|
| query | optional; min 2 characters (proposal); matches name, email, phone (searchable fields TBD OI-33) |
| page, pageSize | §1.3 |

Response `200`
```json
{
  "items": [
    { "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001", "name": "Asha Rao", "email": "asha.rao@example.com", "phone": "+919800000010", "position": "Backend Engineer" }
  ],
  "total": 1, "page": 1, "pageSize": 25
}
```
Purged candidates are not returned. Errors: `ERR-01`, `ERR-03`, `ERR-02`.

### CAN-API-03 — Candidate details
`GET /api/v1/candidates/{candidateId}` · TA

Response `200`
```json
{
  "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001",
  "name": "Asha Rao",
  "email": "asha.rao@example.com",
  "phone": "+919800000010",
  "position": "Backend Engineer",
  "resume": { "fileName": "asha_rao_cv.pdf", "sizeBytes": 182344 },
  "createdAt": "2026-12-15T10:20:00Z",
  "interviews": [
    { "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001", "scheduledDate": "2026-12-20", "scheduledStartTime": "10:00", "interviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201", "status": "SCHEDULED" },
    { "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005002", "scheduledDate": "2026-12-20", "scheduledStartTime": "14:00", "interviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000202", "status": "SCHEDULED" }
  ]
}
```
Errors: `ERR-01`, `ERR-03`, `ERR-04` (unknown or purged).

### CAN-API-04 — Resume download link
`GET /api/v1/candidates/{candidateId}/resume` · TA (other roles **TBD OI-39**)

Response `200`
```json
{ "url": "https://storage.example.com/resumes/2026/12/…?X-Amz-Signature=…", "expiresAt": "2026-12-15T10:25:00Z", "fileName": "asha_rao_cv.pdf" }
```
Link lifetime is configuration (proposal: 5 minutes). Access is audit-logged (`RESUME_ACCESSED`, OI-70).
Errors: `ERR-01`, `ERR-03`, `ERR-04` (no resume, or purged).

---

## 6. Interview Scheduling (MOD-04)

Common interview object (TA view):
```json
{
  "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001",
  "candidate": { "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001", "name": "Asha Rao" },
  "interviewer": { "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201", "email": "interviewer.a@example.com" },
  "scheduledBy": { "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000101", "email": "ta.one@example.com" },
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "status": "SCHEDULED",
  "actualStartAt": null,
  "plannedEndAt": null,
  "currentEndAt": null,
  "extensionsUsed": 0,
  "actualEndAt": null,
  "autoClosedFlag": false,
  "rescheduleCount": 0,
  "version": 0
}
```
Display names replace emails if **OI-31** approves them.

### SCH-API-01 — Schedule interview
`POST /api/v1/interviews` · TA · FR-009, FR-010, FR-011, FR-016

Request
```json
{
  "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001",
  "interviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201",
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "acknowledgeConflict": false
}
```
| Field | Rules | VAL / BR |
|---|---|---|
| candidateId | required; existing, not purged candidate | VAL-06 |
| interviewerId | required; exactly one; active user with role INTERVIEWER | VAL-07, BR-06 |
| scheduledDate | required; `YYYY-MM-DD`; past dates **TBD (OI-25)** | VAL-08 |
| scheduledStartTime | required; `HH:mm`; past times **TBD (OI-25)** | VAL-08 |
| plannedDurationMin | required; one of 30, 45, 60 | VAL-09, BR-05 |
| acknowledgeConflict | optional boolean, default false | BR-07 |
| room / location / meetingLink | not accepted (D-20) | — |

Response `201` — interview object with `status: "SCHEDULED"`; `scheduledBy` = caller. Interviewer notified (NT-01).

Double-booking warning `409`
```json
{
  "error": {
    "code": "ERR-07", "name": "INTERVIEWER_CONFLICT",
    "message": "The interviewer already has an interview at this time.",
    "conflicts": [
      { "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00004999", "scheduledDate": "2026-12-20", "scheduledStartTime": "09:30", "plannedDurationMin": 60 }
    ]
  }
}
```
Client re-sends with `"acknowledgeConflict": true` ⇒ `201` (FR-011). Overlap definition **TBD (OI-42)**.

Errors: `ERR-01`, `ERR-03`, `ERR-02`, `ERR-07`.

### SCH-API-02 — List interviews
`GET /api/v1/interviews` · TA · FR-017

| Query (proposal, OI-33) | Rules |
|---|---|
| dateFrom, dateTo | optional `YYYY-MM-DD` |
| status | optional, repeatable, `interview_status` values |
| interviewerId, candidateId, scheduledById | optional UUID |
| sort | `scheduledStart:asc` (default) \| `scheduledStart:desc` |
| page, pageSize | §1.3 |

Response `200` — `{ "items": [<interview object>], "total": n, "page": 1, "pageSize": 25 }`. Errors: `ERR-01`, `ERR-03`, `ERR-02`.

### SCH-API-03 — Get interview
`GET /api/v1/interviews/{interviewId}` · TA · FR-017
Response `200` — interview object plus `extensions: [{ "sequence": 1, "minutes": 15, "createdAt": "…" }]`. Photo exposure **TBD (OI-26)**. Errors: `ERR-01`, `ERR-03`, `ERR-04`.

### SCH-API-04 — Reschedule
`PATCH /api/v1/interviews/{interviewId}/schedule` · TA · FR-012, FR-014, FR-011

Request
```json
{ "scheduledDate": "2026-12-21", "scheduledStartTime": "11:30", "acknowledgeConflict": false, "version": 0 }
```
| Field | Rules |
|---|---|
| scheduledDate, scheduledStartTime | required; as SCH-API-01 |
| plannedDurationMin | not accepted until **OI-40** |
| version | optional; if sent and stale ⇒ `ERR-06` (concurrent change) |

Allowed only when status is `SCHEDULED` or `NO_SHOW` (C-1, OI-7). Result status `SCHEDULED`; `rescheduleCount` +1 (counting rule OI-12). Interviewer notified (NT-02).

Response `200`
```json
{ "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001", "scheduledDate": "2026-12-21", "scheduledStartTime": "11:30", "status": "SCHEDULED", "rescheduleCount": 1, "version": 1 }
```
Errors: `ERR-01`, `ERR-03`, `ERR-02`, `ERR-04`, `ERR-06`, `ERR-07`.
```json
{ "error": { "code": "ERR-06", "name": "INVALID_STATE", "message": "Only scheduled or no-show interviews can be rescheduled." } }
```

### SCH-API-05 — Change interviewer
`PATCH /api/v1/interviews/{interviewId}/interviewer` · TA · FR-013, FR-011

Request
```json
{ "interviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000202", "acknowledgeConflict": false, "version": 1 }
```
| Field | Rules |
|---|---|
| interviewerId | required; INTERVIEWER role; must differ from current (`ERR-02`) |

Allowed only when status is `SCHEDULED` (C-1 OI-7, C-2 OI-46). New interviewer gets NT-03; previous gets NT-04.

Response `200`
```json
{ "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001", "interviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000202", "previousInterviewerId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201", "status": "SCHEDULED", "version": 2 }
```
Errors: `ERR-01`, `ERR-03`, `ERR-02`, `ERR-04`, `ERR-06`, `ERR-07`.

---

## 7. Reception & Check-In (MOD-05)

### REC-API-01 — Interviews for reception
`GET /api/v1/reception/interviews` · Receptionist · FR-018, FR-019

| Query | Rules |
|---|---|
| date | optional, default today; only today accepted until **OI-4** (`ERR-02` otherwise) |
| search | not accepted until **OI-43** |

Response `200`
```json
{
  "items": [
    {
      "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001",
      "candidate": { "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001", "name": "Asha Rao" },
      "interviewer": { "userId": "0193b3a2-7c4e-7d10-9a01-5f2c00000201", "email": "interviewer.a@example.com" },
      "scheduledDate": "2026-12-20",
      "scheduledStartTime": "10:00",
      "status": "SCHEDULED",
      "candidateCheckedInToday": false,
      "checkInEligible": true
    }
  ],
  "total": 1, "page": 1, "pageSize": 25
}
```
Errors: `ERR-01`, `ERR-03`, `ERR-02`.

### REC-API-02 — Check in candidate
`POST /api/v1/reception/check-ins` · Receptionist · `multipart/form-data` · FR-019–FR-023

| Part | Rules | VAL / BR |
|---|---|---|
| candidateId | required UUID; candidate exists | — |
| photo | **required** image (camera capture or upload); type & size **TBD (OI-22)**; validated by decoding the image; EXIF removed | VAL-12, BR-09 |
| checkedInAt / any time field | **rejected** (server time only) | FR-021 |

Behaviour (one transaction):
1. Candidate must have ≥ 1 interview today with status `SCHEDULED` or `NO_SHOW` ⇒ else `ERR-09` (BR-11).
2. No existing check-in for this candidate today ⇒ else `ERR-05` (BR-10).
3. Create check-in with server time; set **all** of the candidate's today interviews in `SCHEDULED`/`NO_SHOW` to `CHECKED_IN` (FR-022, FR-023).
4. Notify each affected interviewer (NT-05).

Response `201`
```json
{
  "checkInId": "0193b3a5-33cc-7d40-8e04-8f5000007001",
  "candidateId": "0193b3a3-11aa-7b20-8c02-6d3e00001001",
  "checkInDate": "2026-12-20",
  "checkedInAt": "2026-12-20T09:50:12Z",
  "receptionistId": "0193b3a2-7c4e-7d10-9a01-5f2c00000301",
  "affectedInterviews": [
    { "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001", "scheduledStartTime": "10:00", "previousStatus": "SCHEDULED", "status": "CHECKED_IN" },
    { "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005002", "scheduledStartTime": "14:00", "previousStatus": "SCHEDULED", "status": "CHECKED_IN" }
  ]
}
```
Errors

| Code | When |
|---|---|
| ERR-01 / ERR-03 | not logged in / not Receptionist |
| ERR-02 | photo missing or invalid; client-supplied time |
| ERR-04 | candidate not found |
| ERR-05 | already checked in today |
| ERR-09 | no eligible interview today |

```json
{ "error": { "code": "ERR-02", "name": "VALIDATION_ERROR", "message": "A photo is required to check in.",
  "fields": [ { "field": "photo", "rule": "VAL-12", "message": "Photo is mandatory." } ] } }
```
```json
{ "error": { "code": "ERR-09", "name": "NOT_ELIGIBLE_FOR_CHECK_IN", "message": "This candidate has no interview scheduled for today." } }
```

### REC-API-03 — Photo link
`GET /api/v1/reception/check-ins/{checkInId}/photo` · Receptionist (TA / Interviewer **TBD OI-26**)

Response `200`
```json
{ "url": "https://storage.example.com/photos/2026/12/…?X-Amz-Signature=…", "expiresAt": "2026-12-20T09:55:12Z" }
```
Errors: `ERR-01`, `ERR-03`, `ERR-04` (unknown or purged). Access audit-logged (`PHOTO_ACCESSED`).

---

## 8. Interviewer: Execution, Extensions, Push (MOD-06, MOD-07, MOD-08)

Common interviewer view (EXE-API-01/02, OVT-API-01):
```json
{
  "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001",
  "candidate": { "name": "Asha Rao", "position": "Backend Engineer" },
  "checkedInAt": "2026-12-20T09:50:12Z",
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "status": "IN_PROGRESS",
  "actualStartAt": "2026-12-20T09:58:00Z",
  "plannedEndAt": "2026-12-20T10:43:00Z",
  "currentEndAt": "2026-12-20T10:43:00Z",
  "extensionsUsed": 0,
  "extensionsRemaining": 2,
  "extensions": [],
  "isOvertime": false,
  "actualEndAt": null,
  "autoClosedFlag": false
}
```
Candidate photo, resume and contact details are **not** included until OI-26 / OI-57. `isOvertime` = `status = IN_PROGRESS` and now > `currentEndAt`.

### EXE-API-01 — My interviews
`GET /api/v1/interviewer/interviews` · Interviewer · FR-024
Returns only interviews where `interviewerId` = caller (NFR-03). Date range **TBD (OI-52)**; paging §1.3.
Response `200` `{ "items": [<interviewer view>], "total": n, "page": 1, "pageSize": 25 }`. Errors: `ERR-01`, `ERR-03`.

### EXE-API-02 — My interview detail
`GET /api/v1/interviewer/interviews/{interviewId}` · Interviewer (own) · FR-024
Response `200` interviewer view. Errors: `ERR-01`, `ERR-03` (not assigned), `ERR-04`.

### EXE-API-03 — Start
`POST /api/v1/interviews/{interviewId}/start` · Interviewer (own) · FR-025, FR-026
Request body: none (empty JSON `{}` accepted). Allowed only from `CHECKED_IN`; may be before scheduled time (FR-026). Sets `actualStartAt` = server time, `plannedEndAt` = start + duration, `currentEndAt` = `plannedEndAt`; schedules planned-end alert.
Response `200` interviewer view with `status: "IN_PROGRESS"`.
Errors: `ERR-01`, `ERR-03`, `ERR-04`, `ERR-06`.
```json
{ "error": { "code": "ERR-06", "name": "INVALID_STATE", "message": "Interview cannot be started: candidate has not checked in." } }
```

### EXE-API-04 — End
`POST /api/v1/interviews/{interviewId}/end` · Interviewer (own) · FR-027
Request body: none. Allowed only from `IN_PROGRESS`. Sets `actualEndAt` = server time; cancels pending alerts.
Response `200` interviewer view with `status: "COMPLETED"`. Errors: `ERR-01`, `ERR-03`, `ERR-04`, `ERR-06`.

### OVT-API-01 — Extend
`POST /api/v1/interviews/{interviewId}/extensions` · Interviewer (own) · FR-030, FR-031

Request
```json
{ "minutes": 15 }
```
| Field | Rules | VAL / BR |
|---|---|---|
| minutes | required integer; one of 10, 15, 30 | VAL-15 |
| (state) | status `IN_PROGRESS`; `extensionsUsed` < 2; caller is assigned interviewer | VAL-16, BR-13 |
| (timing) | before planned end allowed? **TBD (OI-10)** — currently allowed any time while IN_PROGRESS | OI-10 |

`currentEndAt` = previous `currentEndAt` + minutes (OI-58 for past end). Next end-time alert is scheduled.

Response `201`
```json
{
  "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001",
  "status": "IN_PROGRESS",
  "plannedEndAt": "2026-12-20T10:43:00Z",
  "currentEndAt": "2026-12-20T10:58:00Z",
  "extensionsUsed": 1,
  "extensionsRemaining": 1,
  "extensions": [ { "sequence": 1, "minutes": 15, "createdAt": "2026-12-20T10:44:10Z" } ],
  "isOvertime": false
}
```
Errors

| Code | When | Message |
|---|---|---|
| ERR-02 | minutes missing / not 10, 15, 30 | "Extension must be 10, 15 or 30 minutes." |
| ERR-03 | not assigned interviewer | — |
| ERR-04 | interview not found | — |
| ERR-06 | status not IN_PROGRESS | "Only an interview in progress can be extended." |
| ERR-08 | 2 extensions used | "This interview has already been extended twice." |

```json
{ "error": { "code": "ERR-08", "name": "EXTENSION_LIMIT_REACHED", "message": "This interview has already been extended twice." } }
```

### NOT-API-01 — Register push subscription
`POST /api/v1/notifications/push-subscriptions` · Interviewer · FR-034

Request (browser `PushSubscription.toJSON()` wrapped)
```json
{
  "endpointDetails": {
    "endpoint": "https://push.example.net/send/abc123",
    "keys": { "p256dh": "BOrK…", "auth": "k8J…" }
  }
}
```
| Field | Rules |
|---|---|
| endpointDetails.endpoint | required; `https` URL; max 2048 chars |
| endpointDetails.keys.p256dh, .auth | required; base64url strings |

Same endpoint registered again ⇒ existing subscription returned (`200`), not duplicated.
Response `201`
```json
{ "subscriptionId": "0193b3a6-44dd-7e50-8f05-9a6100008001", "createdAt": "2026-12-16T09:00:04Z" }
```
Errors: `ERR-01`, `ERR-03` (not Interviewer), `ERR-02`.

### NOT-API-02 — Remove push subscription
`DELETE /api/v1/notifications/push-subscriptions/{subscriptionId}` · Interviewer (own)
Response `204`. Errors: `ERR-01`, `ERR-03`, `ERR-04`.

### Notification payloads (outbound, not an endpoint)
Push payload (encrypted per Web Push):
```json
{ "type": "OVERTIME_PLANNED_END", "interviewId": "0193b3a4-22bb-7c30-9d03-7e4f00005001", "title": "<TBD OI-59>", "body": "<TBD OI-59>" }
```
Types NT-01…NT-09 as in MOD-08. Email content fields per MOD-08 §; wording, templates and sender address **TBD (OI-59)**.

---

## 9. Analytics & Dashboard (MOD-10)

All TA-only; every TA sees all TAs (BR-20). JSON only — no export (FR-045). Metric set pending **OI-1**.

| Common query | Rules |
|---|---|
| from, to | required `YYYY-MM-DD`; `from ≤ to`; max range **TBD (OI-13)** |
| groupBy | `day` \| `week` \| `month` (scheduled-trend only; OI-13) |

### ANL-API-01 — Summary
`GET /api/v1/analytics/summary?from=2026-12-01&to=2026-12-31`
```json
{
  "scope": { "from": "2026-12-01", "to": "2026-12-31" },
  "interviewsScheduled": 120,
  "statusBreakdown": { "completed": 92, "noShow": 9, "autoClosed": 3, "reschedules": 14 },
  "overtime": { "count": 21, "definition": "TBD-OI-63" },
  "extensions": { "zero": 80, "one": 11, "two": 4 },
  "waitTime": { "aggregate": "TBD-OI-64", "minutes": null }
}
```

### ANL-API-02 — TA-wise statistics
`GET /api/v1/analytics/ta-statistics?from=…&to=…`
```json
{
  "scope": { "from": "2026-12-01", "to": "2026-12-31" },
  "items": [
    { "taUserId": "0193b3a2-7c4e-7d10-9a01-5f2c00000101", "taEmail": "ta.one@example.com", "interviewsScheduled": 70,
      "statusBreakdown": { "completed": 55, "noShow": 5, "autoClosed": 2, "reschedules": 8 } }
  ],
  "total": 1
}
```
Period basis (scheduled-on vs interview date) **TBD (OI-61)**; attribution on reschedule by another TA **TBD (OI-27)**.

### ANL-API-03 — Scheduled trend
`GET /api/v1/analytics/scheduled-trend?from=…&to=…&groupBy=week`
```json
{ "groupBy": "week", "items": [ { "periodStart": "2026-12-07", "count": 31 }, { "periodStart": "2026-12-14", "count": 28 } ], "total": 2 }
```

### ANL-API-04 — Overtime & extensions
`GET /api/v1/analytics/overtime-extensions?from=…&to=…`
```json
{ "startedInterviews": 95, "overtimeCount": 21, "extensionDistribution": { "0": 80, "1": 11, "2": 4 },
  "overtimeMinutes": { "aggregate": "TBD-OI-64" }, "autoClosedIncluded": "TBD-OI-65" }
```

### ANL-API-05 — Wait time
`GET /api/v1/analytics/wait-time?from=…&to=…`
```json
{ "measuredInterviews": 90, "aggregate": "TBD-OI-64", "minutes": null, "multiRoundRule": "TBD-OI-28" }
```

### ANL-API-06 — Dashboard
`GET /api/v1/dashboard` — widget payload **TBD (OI-14)**; refresh mode **TBD (OI-66)**.

Errors for all analytics endpoints: `ERR-01`, `ERR-03` (non-TA), `ERR-02` (bad dates / range / groupBy).
```json
{ "error": { "code": "ERR-02", "name": "VALIDATION_ERROR", "message": "Invalid date range",
  "fields": [ { "field": "to", "rule": "range", "message": "'to' must be on or after 'from'" } ] } }
```

---

## 10. Operational Endpoints

| Endpoint | Response | Notes |
|---|---|---|
| `GET /api/v1/health/live` | `200 { "status": "ok" }` | Process alive |
| `GET /api/v1/health/ready` | `200 { "status": "ok", "checks": { "database": "ok", "redis": "ok", "storage": "ok" } }` or `503` | No business data; may be restricted to internal network |

---

## 11. Validation Rules Catalogue

| VAL | Field / action | Rule | Endpoint(s) | Error |
|---|---|---|---|---|
| VAL-01 | candidate.name | required, non-empty after trim; max length TBD (OI-29) | CAN-API-01 | ERR-02 |
| VAL-02 | candidate.email | required; valid email; unique | CAN-API-01 | ERR-02 / ERR-05 |
| VAL-03 | candidate.phone | required; unique; format TBD (OI-29) | CAN-API-01 | ERR-02 / ERR-05 |
| VAL-04 | candidate.position | required, non-empty | CAN-API-01 | ERR-02 |
| VAL-05 | candidate.resume | mandatory/type/size TBD (OI-16); content-type sniffed | CAN-API-01 | ERR-02 |
| VAL-06 | interview.candidateId | required; existing, not purged | SCH-API-01 | ERR-02 |
| VAL-07 | interview.interviewerId | required; exactly one; INTERVIEWER role; active | SCH-API-01, SCH-API-05 | ERR-02 |
| VAL-08 | scheduledDate / scheduledStartTime | required; valid formats; past values TBD (OI-25) | SCH-API-01, SCH-API-04 | ERR-02 |
| VAL-09 | plannedDurationMin | ∈ {30, 45, 60} | SCH-API-01 | ERR-02 |
| VAL-10 | interviewer overlap | warning until `acknowledgeConflict: true` | SCH-API-01, 04, 05 | ERR-07 |
| VAL-11 | check-in eligibility | interview today in SCHEDULED/NO_SHOW | REC-API-02 | ERR-09 |
| VAL-12 | check-in photo | required; decodable image; limits TBD (OI-22) | REC-API-02 | ERR-02 |
| VAL-13 | start | status CHECKED_IN; caller assigned | EXE-API-03 | ERR-06 / ERR-03 |
| VAL-14 | end | status IN_PROGRESS; caller assigned | EXE-API-04 | ERR-06 / ERR-03 |
| VAL-15 | extension minutes | ∈ {10, 15, 30} | OVT-API-01 | ERR-02 |
| VAL-16 | extension count/state | IN_PROGRESS; extensionsUsed < 2; caller assigned | OVT-API-01 | ERR-08 / ERR-06 / ERR-03 |
| VAL-17 | user.email | required; valid; unique | AUTH-API-03 | ERR-02 / ERR-05 |
| VAL-18 | user.role | exactly one of TA, INTERVIEWER, RECEPTIONIST | AUTH-API-03 | ERR-02 |
| VAL-19 | user.password | required; policy TBD (OI-23) | AUTH-API-03 | ERR-02 |
| — | Unknown JSON properties | rejected | all write endpoints | ERR-02 |
| — | Server-generated time fields in request | rejected | REC-API-02, EXE-API-03/04, OVT-API-01 | ERR-02 |
| — | Path IDs | must be valid UUID | all | ERR-02 |

---

## 12. Business Rule → API Enforcement

| BR | Enforced by | Error |
|---|---|---|
| BR-01, BR-02 | AUTH-API-03 role validation | ERR-02 |
| BR-03 | TA-only guard on `/users`, `/settings` | ERR-03 |
| BR-04 | CAN-API-01 duplicate check + DB unique | ERR-05 |
| BR-05 | SCH-API-01 duration validation | ERR-02 |
| BR-06 | single `interviewerId` field | ERR-02 |
| BR-07 | `acknowledgeConflict` handshake | ERR-07 |
| BR-08 | no cancel/delete endpoint | — |
| BR-09 | REC-API-02 photo required; time server-side | ERR-02 |
| BR-10 | REC-API-02 one check-in per day; all rounds updated | ERR-05 |
| BR-11 | REC-API-02 eligibility | ERR-09 |
| BR-12 | EXE-API-03 from CHECKED_IN only; no time restriction | ERR-06 |
| BR-13 | OVT-API-01 minutes, count, owner | ERR-02 / ERR-08 / ERR-03 |
| BR-14, BR-15 | JOB-02 (no endpoint) with notification dedupe | — |
| BR-16 | JOB-01 (no endpoint) | — |
| BR-17 | REC-API-02 accepts NO_SHOW; SCH-API-04 accepts NO_SHOW | — |
| BR-18 | JOB-03 (no endpoint) | — |
| BR-19 | push subscriptions Interviewer-only; notifications to interviewer only | ERR-03 |
| BR-20 | TA-only guard on `/analytics/*`, `/dashboard` | ERR-03 |
| BR-21 | purged resources ⇒ ERR-04; purged candidates excluded from lists | ERR-04 |
| BR-22 | `scheduledDate` / `scheduledStartTime` interpreted in office time zone | — |

---

## 13. Differences from Module Specifications

| # | Module spec | This contract | Reason |
|---|---|---|---|
| 1 | Example IDs in mixed formats (`u-101`, `int-5001`) | UUID strings everywhere | ARCHITECTURE P-3 / ADR |
| 2 | AUTH-API-01 response had `"session": "<TBD OI-32>"` | Session via `sid` HttpOnly cookie + CSRF cookie; no token in body | ADR-05 |
| 3 | CAN-API-04, REC-API-03 returned the file binary | Return a short-lived signed URL (`url`, `expiresAt`) | ADR-07 |
| 4 | List responses `{ items, total }` | Adds `page`, `pageSize` | OI-33 proposal |
| 5 | Error codes ERR-01…09 | Adds ERR-10 RATE_LIMITED, ERR-11 INTERNAL_ERROR | Login protection; generic failure |
| 6 | Interview objects without `version` | Adds `version` (optional optimistic locking on PATCH) | Concurrency (DATABASE-SCHEMA §10) |
| 7 | No health endpoints | `/health/live`, `/health/ready` | Operations (ARCHITECTURE §13) |

All differences are technical; no business behaviour changed. They need sign-off together with OI-32 / OI-33.

---

## 14. Open Items Affecting the API

OI-1, OI-2, OI-4, OI-10, OI-12, OI-13, OI-14, OI-16, OI-22, OI-23, OI-25, OI-26, OI-27, OI-28, OI-29, OI-31, OI-32, OI-33, OI-34, OI-35, OI-37, OI-39, OI-40, OI-42, OI-43, OI-46, OI-52, OI-57, OI-58, OI-59, OI-61, OI-63, OI-64, OI-65, OI-66, OI-70 — see `SRS.md` §11, `00-module-index-and-conventions.md` §9 and `DATABASE-SCHEMA.md` §13.
