# Module Specifications — Index & Shared Conventions
# Interview Tracking System

| Field | Value |
|---|---|
| Document | Module index, shared data model and API conventions |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 |
| Status | Specification only — no implementation |

This file defines what every module specification shares: the module list, ID scheme, logical data model, status values, domain events, scheduled jobs, API conventions and the module document template. Module specifications reference this file instead of repeating it.

---

## 1. Module Index

| Module ID | Code | Module | File | SRS FRs |
|---|---|---|---|---|
| MOD-01 | AUTH | Authentication & User Management | `MOD-01-authentication-user-management.md` | FR-001 – FR-004 |
| MOD-02 | SET | System Settings | `MOD-02-system-settings.md` | FR-005 |
| MOD-03 | CAN | Candidate Management | `MOD-03-candidate-management.md` | FR-006 – FR-008 |
| MOD-04 | SCH | Interview Scheduling | `MOD-04-interview-scheduling.md` | FR-009 – FR-017 |
| MOD-05 | REC | Reception & Check-In | `MOD-05-reception-check-in.md` | FR-018 – FR-023 |
| MOD-06 | EXE | Interview Execution | `MOD-06-interview-execution.md` | FR-024 – FR-028 |
| MOD-07 | OVT | Overtime Alerts & Extensions | `MOD-07-overtime-alerts-extensions.md` | FR-029 – FR-034 |
| MOD-08 | NOT | Notifications | `MOD-08-notifications.md` | FR-035 – FR-039 |
| MOD-09 | NSH | No-Show Handling | `MOD-09-no-show-handling.md` | FR-040 |
| MOD-10 | ANL | Dashboard & Analytics | `MOD-10-dashboard-analytics.md` | FR-041 – FR-045 |
| MOD-11 | RET | Data Retention | `MOD-11-data-retention.md` | FR-046 |

### 1.1 Module Dependency Overview

```
MOD-01 AUTH ◄──────────── every module (authentication + role check)
MOD-02 SET  ◄──────────── MOD-04, MOD-06, MOD-07, MOD-09 (configured values, scope TBD OI-2)

MOD-03 CAN ──► MOD-04 SCH ──► MOD-05 REC ──► MOD-06 EXE ──► MOD-07 OVT
                  │              │              │              │
                  │              ▼              │              │
                  │          MOD-09 NSH         │              │
                  ▼              ▼              ▼              ▼
              ───────────── MOD-08 NOT (email + browser push) ─────────────
                  │              │              │              │
                  └──────────────┴──── MOD-10 ANL (reads all) ─┘
MOD-11 RET ──► deletes candidate data & photos owned by MOD-03 / MOD-05
```

---

## 2. ID Scheme

| Prefix | Meaning | Defined in |
|---|---|---|
| FR-xxx, BR-xx, VAL-xx, NFR-xx, EC-xx, PERM-xx, AC-xxx.n, OI-xx | SRS identifiers — **reused unchanged** | `SRS.md` |
| D-xx | Approved decision | `../requirement.md` §9 |
| `<CODE>-WF-nn` | Workflow within a module, e.g. `SCH-WF-01` | Module spec |
| `<CODE>-API-nn` | API requirement, e.g. `REC-API-02` | Module spec |
| `<CODE>-AC-nn` | Module-level acceptance criterion (API / workflow level), e.g. `OVT-AC-03` | Module spec |
| ENT-xx | Logical data entity | This file §3 |
| EVT-xx | Domain event | This file §5 |
| JOB-xx | Scheduled system job | This file §6 |
| ERR-xx | Standard error code | This file §7.4 |
| DEP-x | External dependency | `SRS.md` §2.4 |

**Rule:** Module specs introduce **no new requirements**. Everything traces to an SRS ID. Anything not decided is marked **TBD** with an OI reference. New open questions found while writing module specs are numbered from **OI-31** upward and listed in §9 of this file.

---

## 3. Logical Data Model

Logical entities only — no database or storage design is implied.

### ENT-01 User
| Field | Type | Notes | Ref |
|---|---|---|---|
| userId | identifier | System-generated | — |
| email | string | Unique; login identifier | VAL-17 |
| password | secret | Policy and storage standard TBD | VAL-19, OI-23 |
| role | enum `TA` \| `INTERVIEWER` \| `RECEPTIONIST` | Exactly one | VAL-18, BR-02 |
| displayName | string | **TBD (OI-31)** — not in approved decisions | OI-31 |
| active | boolean | Deactivation **TBD (OI-3)** | OI-3 |
| createdBy | userId (TA) | | FR-003 |
| createdAt | datetime | | — |

### ENT-02 Candidate
| Field | Type | Notes | Ref |
|---|---|---|---|
| candidateId | identifier | | — |
| name | string | Mandatory | VAL-01 |
| email | string | Mandatory, unique | VAL-02 |
| phone | string | Mandatory, unique | VAL-03 |
| position | string | Mandatory | VAL-04 |
| resume | file reference | Mandatory? TBD | VAL-05, OI-16 |
| createdBy | userId (TA) | | — |
| createdAt | datetime | Retention start point TBD | OI-15 |

### ENT-03 Interview
| Field | Type | Notes | Ref |
|---|---|---|---|
| interviewId | identifier | | — |
| candidateId | ENT-02 ref | | FR-009 |
| interviewerId | ENT-01 ref (role INTERVIEWER) | Exactly one | BR-06 |
| scheduledById | ENT-01 ref (role TA) | Used for TA-wise stats | FR-016 |
| scheduledDate | date | | FR-009 |
| scheduledStartTime | time | | FR-009 |
| plannedDurationMin | int ∈ {30,45,60} | | BR-05 |
| status | enum — see §4 | | SRS §4 |
| actualStartAt | datetime | Server time on Start | FR-025 |
| plannedEndAt | datetime | actualStartAt + plannedDurationMin | SRS §1.4 |
| currentEndAt | datetime | plannedEndAt + Σ extensions | SRS §1.4 |
| extensionsUsed | int 0–2 | | BR-13 |
| actualEndAt | datetime | Server time on End or auto-close | FR-027, FR-028 |
| autoClosedFlag | boolean | | FR-028 |
| rescheduleCount | int | Counting rule TBD | OI-12 |

### ENT-04 Extension
| Field | Type | Notes | Ref |
|---|---|---|---|
| extensionId | identifier | | — |
| interviewId | ENT-03 ref | | — |
| sequence | int ∈ {1,2} | | BR-13 |
| minutes | int ∈ {10,15,30} | | VAL-15 |
| createdBy | ENT-01 ref (assigned interviewer) | | BR-13 |
| createdAt | datetime | | — |

### ENT-05 CheckIn
| Field | Type | Notes | Ref |
|---|---|---|---|
| checkInId | identifier | | — |
| candidateId | ENT-02 ref | One per candidate per day | BR-10 |
| checkInDate | date | | BR-10 |
| checkedInAt | datetime | Server time; not editable | FR-021 |
| photo | file reference | Mandatory; limits TBD | VAL-12, OI-22 |
| receptionistId | ENT-01 ref (role RECEPTIONIST) | | — |

### ENT-06 NotificationLog
| Field | Type | Notes | Ref |
|---|---|---|---|
| notificationId | identifier | | — |
| type | enum — see MOD-08 | | FR-035 – FR-038, FR-029 – FR-033 |
| interviewId | ENT-03 ref | | — |
| recipientUserId | ENT-01 ref (role INTERVIEWER) | Interviewer only | BR-19 |
| channel | enum `EMAIL` \| `PUSH` | Both sent per notification | NFR-06 |
| triggerAt | datetime | | — |
| sentAt | datetime | | — |
| deliveryStatus | enum `SENT` \| `FAILED` | Retry policy TBD (OI-50) | — |

### ENT-07 PushSubscription
| Field | Type | Notes | Ref |
|---|---|---|---|
| subscriptionId | identifier | | — |
| userId | ENT-01 ref (role INTERVIEWER) | | DEP-2 |
| endpointDetails | opaque | Browser-provided | DEP-2 |
| createdAt | datetime | | — |

### ENT-08 Setting
| Field | Type | Notes | Ref |
|---|---|---|---|
| key | string | Editable keys TBD | OI-2 |
| value | typed | | OI-2 |
| updatedBy | ENT-01 ref (TA) | | FR-005 |
| updatedAt | datetime | | — |

### Entity Relationships
```
User(TA) 1 ──< Interview >── 1 User(INTERVIEWER)
Candidate 1 ──< Interview 1 ──< Extension (max 2)
Candidate 1 ──< CheckIn (max 1 per day)
Interview 1 ──< NotificationLog >── 1 User(INTERVIEWER)
User(INTERVIEWER) 1 ──< PushSubscription
```

---

## 4. Interview Status Values

| Value | SRS status |
|---|---|
| `SCHEDULED` | Scheduled |
| `CHECKED_IN` | Checked-In |
| `IN_PROGRESS` | In Progress (`isOvertime` is derived: now > currentEndAt) |
| `COMPLETED` | Completed |
| `NO_SHOW` | No-Show |
| `AUTO_CLOSED` | Auto-Closed |

Allowed transitions are T-1 to T-8 in `SRS.md` §4.2. Any other transition is rejected with **ERR-06 INVALID_STATE**.

---

## 5. Domain Events

Events are logical signals between modules. No messaging technology is implied.

| ID | Event | Raised by | Consumed by |
|---|---|---|---|
| EVT-01 | InterviewScheduled | MOD-04 | MOD-08, MOD-09, MOD-10 |
| EVT-02 | InterviewRescheduled | MOD-04 | MOD-08, MOD-09, MOD-10 |
| EVT-03 | InterviewReassigned | MOD-04 | MOD-08, MOD-10 |
| EVT-04 | CandidateCheckedIn | MOD-05 | MOD-08, MOD-09, MOD-10 |
| EVT-05 | InterviewStarted | MOD-06 | MOD-07, MOD-10 |
| EVT-06 | InterviewEnded | MOD-06 | MOD-07, MOD-10 |
| EVT-07 | InterviewAutoClosed | MOD-06 | MOD-07, MOD-10 |
| EVT-08 | InterviewExtended | MOD-07 | MOD-07 (re-plan alerts), MOD-10 |
| EVT-09 | OvertimeAlertDue | MOD-07 | MOD-08 |
| EVT-10 | InterviewMarkedNoShow | MOD-09 | MOD-10 |

---

## 6. Scheduled System Jobs

| ID | Job | Owner | Trigger | SRS |
|---|---|---|---|---|
| JOB-01 | No-Show evaluation | MOD-09 | scheduled start + 15 min | FR-040 |
| JOB-02 | Overtime alert dispatch | MOD-07 | each end time; every 10 min after 2nd extension | FR-029, FR-032, FR-033 |
| JOB-03 | Day-end auto-close | MOD-06 | end of day (time TBD, OI-8) | FR-028 |
| JOB-04 | Retention purge | MOD-11 | periodic (frequency TBD, OI-60) | FR-046 |

Timing tolerance for all jobs: **TBD (OI-19)**, per NFR-05.

---

## 7. API Conventions

> **Note:** The API style below is a **specification convention** used so that every module describes its interface the same way. The technology, framework and transport are not approved decisions and are subject to technical design sign-off (OI-32).

### 7.1 General
- Resource-oriented HTTP endpoints, JSON request and response bodies.
- Base path: `/api/v1`.
- Every endpoint except login requires an authenticated session (NFR-01). Session mechanism: **TBD (OI-32)**.
- Role checks are enforced server-side on every request (NFR-02).
- Date/time values: ISO 8601, in the single office time zone (NFR-04, BR-22).
- System-generated times (check-in, start, end, extension, alert) are set by the server and never accepted from the client (FR-021).

### 7.2 Standard Response Envelope
Success: the resource or list. Lists use `{ "items": [...], "total": n }`. Pagination: **TBD (OI-33)**.

Error:
```json
{
  "error": {
    "code": "ERR-02",
    "name": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "fields": [ { "field": "email", "rule": "VAL-02", "message": "..." } ]
  }
}
```

### 7.3 Warnings (non-blocking)
Used only for interviewer double-booking (BR-07). The first request returns **ERR-07 INTERVIEWER_CONFLICT** listing the conflicting interviews; the client resends with `"acknowledgeConflict": true` to save.

### 7.4 Standard Error Codes

| ID | Name | HTTP | When |
|---|---|---|---|
| ERR-01 | UNAUTHENTICATED | 401 | No or invalid session; invalid login credentials |
| ERR-02 | VALIDATION_ERROR | 400 | A VAL-xx rule fails |
| ERR-03 | FORBIDDEN | 403 | Role or ownership check fails (PERM-xx, NFR-03) |
| ERR-04 | NOT_FOUND | 404 | Resource does not exist |
| ERR-05 | DUPLICATE | 409 | Unique field already exists (BR-04, VAL-17) |
| ERR-06 | INVALID_STATE | 409 | Action not allowed in current interview status |
| ERR-07 | INTERVIEWER_CONFLICT | 409 | Double-booking warning, not acknowledged (BR-07) |
| ERR-08 | EXTENSION_LIMIT_REACHED | 409 | 2 extensions already used (BR-13) |
| ERR-09 | NOT_ELIGIBLE_FOR_CHECK_IN | 409 | No interview today for candidate (BR-11) |

---

## 8. Module Specification Template

Every module file uses these sections in this order:

1. **Overview** — purpose, actors, in/out of scope, SRS references (FR, BR, VAL, PERM, NFR, EC, OI)
2. **Functionality** — features, each mapped to FR IDs
3. **Data** — entities and fields the module owns or reads (ENT-xx)
4. **Workflows** — `<CODE>-WF-nn`: trigger, preconditions, main flow, alternate / exception flows, postconditions, events raised
5. **Validations** — SRS VAL-xx applied in this module, with where and how they are enforced
6. **Business Rules** — SRS BR-xx applied in this module
7. **API Requirements** — `<CODE>-API-nn`: method & path, allowed role, request, response, errors (ERR-xx), FR reference
8. **Dependencies** — modules, events, jobs, external dependencies
9. **Acceptance Criteria** — SRS AC-xxx.n (restated) + module-level `<CODE>-AC-nn`
10. **Edge Cases** — SRS EC-xx relevant to this module
11. **Open Items** — OI-xx affecting this module
12. **Traceability Matrix** — FR → WF / API / VAL / BR / AC

---

## 9. Open Items Added During Module Specification

OI-1 to OI-30 are in `SRS.md` §11. The items below were identified while writing the module specifications.

| ID | Question | Module |
|---|---|---|
| OI-31 | Should user accounts have a display name (shown to TA / Receptionist)? | MOD-01 |
| OI-32 | API technology, session mechanism and transport (technical design sign-off) | All |
| OI-33 | Pagination, sorting and search for list endpoints | All |
| OI-34 | Is a logout function required? | MOD-01 |
| OI-35 | Can TA view / list all user accounts (beyond selecting interviewers)? | MOD-01 |
| OI-36 | Each role's home screen after login | MOD-01 |
| OI-37 | Is email matching case-insensitive for login and uniqueness (users and candidates)? | MOD-01, MOD-03 |
| OI-38 | Does a settings change apply to interviews already scheduled or in progress? | MOD-02 |
| OI-39 | Who can view / download the candidate resume (TA only, or Interviewer too)? | MOD-03 |
| OI-40 | Can TA change the planned duration when rescheduling? | MOD-04 |
| OI-41 | Can TA change the candidate of an existing interview? | MOD-04 |
| OI-42 | Exact overlap rule for the double-booking warning (boundaries, statuses counted, extensions included?) | MOD-04 |
| OI-43 | Should the Receptionist be able to search candidates by name / phone? | MOD-05 |
| OI-44 | Interview rescheduled into a day the candidate is already checked in: SCHEDULED or CHECKED_IN? | MOD-04, MOD-05, MOD-09 |
| OI-45 | Can an erroneous check-in (wrong candidate) be undone, and by whom? | MOD-05 |
| OI-46 | Can a NO_SHOW interview be reassigned to a different interviewer? | MOD-04 |
| OI-47 | If a No-Show evaluation is missed (e.g. downtime), should it run on recovery; any cut-off? | MOD-09 |
| OI-50 | Notification delivery failure: retry policy (count, interval, escalation) | MOD-08 |
| OI-51 | Can an accidental Start or End be undone, and by whom? | MOD-06 |
| OI-52 | Which dates does the Interviewer's list show (today / upcoming / past)? | MOD-06 |
| OI-53 | Can an interviewer start an interview while another of theirs is In Progress? | MOD-06 |
| OI-54 | End-of-day handling of a Checked-In interview that was never started | MOD-06 |
| OI-55 | Should the interviewer screen show a live timer / remaining time? | MOD-07 |
| OI-56 | If extended before planned end (if OI-10 allows), is the planned-end alert still sent? | MOD-07 |
| OI-57 | Which candidate details (position, resume, phone, email) can the Interviewer see? | MOD-06 |
| OI-58 | If an extension's computed end is already in the past, alert immediately or count from now? | MOD-07 |
| OI-59 | Notification content fields beyond the SRS ACs; wording, templates, sender address | MOD-08 |
| OI-60 | Retention purge job frequency (and who, if anyone, can view the job run record) | MOD-11 |
| OI-61 | Which date places an interview in a period for "interviews scheduled": date scheduled or interview date? | MOD-10 |
| OI-62 | Status breakdown: current status only, or also interviews that were ever No-Show? | MOD-10 |
| OI-63 | Analytics definition of "ran into overtime": past planned end, or past current end? | MOD-10 |
| OI-64 | Aggregation for wait time / overtime minutes (average, median, max)? | MOD-10 |
| OI-65 | Include Auto-Closed interviews in overtime and duration metrics? | MOD-10 |
| OI-66 | Dashboard / analytics refresh: live or on page load? | MOD-10 |
| OI-67 | Do notification logs containing the candidate's name fall under the 6-month deletion? | MOD-11 |
| OI-68 | Must candidate data and photos also be deleted from backups, and within what time? | MOD-11 |
| OI-69 | Candidate reaching the 6-month point with an upcoming / unfinished interview | MOD-11 |

| OI-70 | Audit logs requested in schema/API design but not covered by an approved decision (D-21 rejected user-visible change history). Keep internal append-only audit log? Who may view it? | DATABASE-SCHEMA, API-CONTRACTS |
| OI-71 | Audit log retention period; record IP addresses or not? | DATABASE-SCHEMA |

| OI-72 | Require multi-factor authentication (at least for TA)? | SECURITY-DESIGN |
| OI-73 | Controls on TA creating other TA accounts (re-authentication, approval, access review)? | SECURITY-DESIGN |
| OI-74 | Is a legal hold (suspend 6-month deletion for a candidate) needed? | SECURITY-DESIGN |
| OI-75 | Approve AI insight features at all (none are approved requirements)? Which of AI-01…05? | AI-INTEGRATION-DESIGN |
| OI-76 | AI provider data terms: DPA, data retention arrangement, inference region | AI-INTEGRATION-DESIGN |
| OI-77 | May AI insights name individual TAs, and show per-interviewer overtime insights? | AI-INTEGRATION-DESIGN |
| OI-78 | AI monthly budget cap, per-user rate limit, retention of generated insights | AI-INTEGRATION-DESIGN |

| OI-79 | Team size/composition, target go-live date, sprint cadence | IMPLEMENTATION-PLAN |
| OI-80 | Hosting provider/environment and email provider | IMPLEMENTATION-PLAN, ARCHITECTURE |

OI-48, OI-49 are unused (reserved range).

### 9.1 Pending Confirmation of Module-Spec Choices
| # | Choice made in module specs | Module | Related OI |
|---|---|---|---|
| C-1 | Reschedule / reassign of CHECKED_IN or IN_PROGRESS interviews is rejected with ERR-06 until decided | MOD-04 | OI-7 |
| C-2 | Reassigning a NO_SHOW interview is rejected with ERR-06 until decided | MOD-04 | OI-46 |
| C-3 | MOD-02 settings are read-only (update workflow/API specified but inactive) until decided | MOD-02 | OI-2 |
