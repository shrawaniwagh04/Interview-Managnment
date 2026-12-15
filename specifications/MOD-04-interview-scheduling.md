# MOD-04 — Interview Scheduling (SCH)

| Field | Value |
|---|---|
| Module ID / Code | MOD-04 / SCH |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0, `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Allows TA users to create interviews for existing candidates, assign exactly one interviewer, reschedule interviews (including No-Show interviews), reassign interviewers, and view all interviews. Records the scheduling TA for TA-wise statistics. Provides **no** cancellation function.

### 1.2 Actors
| Actor | Role in module |
|---|---|
| TA user | Schedules, reschedules, reassigns, views all interviews |
| System | Raises events (EVT-01, EVT-02, EVT-03) consumed by MOD-08, MOD-09, MOD-10 |

### 1.3 In Scope
- Create interview (candidate, one interviewer, date, start time, planned duration)
- Duration choice 30 / 45 / 60 minutes
- Interviewer double-booking warning (non-blocking)
- Reschedule (date / start time), including No-Show interviews
- Change interviewer
- TA list / detail view of all interviews
- Recording of scheduling TA

### 1.4 Out of Scope
- Cancellation of interviews (FR-015, BR-08)
- Change history (D-21, AC-012.2)
- Room / location / meeting link (D-20, AC-009.3)
- Panel interviews (BR-06)
- Interviewer's own interview list (MOD-06, FR-024)
- Receptionist interview list (MOD-05, FR-018)
- Sending notifications (MOD-08)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016, FR-017 |
| BR | BR-05, BR-06, BR-07, BR-08, BR-17, BR-22 |
| VAL | VAL-06, VAL-07, VAL-08, VAL-09, VAL-10 |
| PERM | PERM-06, PERM-07, PERM-08, PERM-09, PERM-10 |
| NFR | NFR-02, NFR-04 |
| EC | EC-03, EC-05, EC-06, EC-18 |
| OI | OI-7, OI-12, OI-25, OI-27, OI-33, OI-40, OI-41, OI-42, OI-44, OI-46 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| F-1 | Create interview with candidate, one interviewer, date, start time, planned duration; initial status `SCHEDULED` | FR-009 |
| F-2 | Planned duration limited to 30 / 45 / 60 minutes | FR-010 |
| F-3 | Warn TA on interviewer overlap; save only after TA acknowledges | FR-011 |
| F-4 | Reschedule date and/or start time; status stays `SCHEDULED`; no history kept; reschedule counted for analytics | FR-012 |
| F-5 | Change interviewer; previous interviewer loses visibility; overlap warning applies to new interviewer | FR-013 |
| F-6 | Reschedule a `NO_SHOW` interview; status returns to `SCHEDULED` | FR-014 |
| F-7 | No cancel function for any role | FR-015 |
| F-8 | Record scheduling TA (`scheduledById`) on creation | FR-016 |
| F-9 | TA lists and views all interviews (created by any TA) | FR-017 |

---

## 3. Data

### 3.1 Entities Owned
**ENT-03 Interview** — this module creates the record and writes:

| Field | Written by | When |
|---|---|---|
| interviewId | SCH | Create |
| candidateId | SCH | Create (change after create: TBD OI-41) |
| interviewerId | SCH | Create, reassign |
| scheduledById | SCH | Create only (attribution on later changes: TBD OI-27) |
| scheduledDate, scheduledStartTime | SCH | Create, reschedule |
| plannedDurationMin | SCH | Create (change on reschedule: TBD OI-40) |
| status | SCH | Create → `SCHEDULED`; reschedule of `NO_SHOW` → `SCHEDULED` |
| rescheduleCount | SCH | Incremented on each reschedule (counting rule for analytics TBD OI-12) |

All other ENT-03 fields are written by MOD-05, MOD-06, MOD-07 and MOD-09.

### 3.2 Entities Read
| Entity | Purpose |
|---|---|
| ENT-01 User | Validate interviewer role (VAL-07); identify TA (FR-016) |
| ENT-02 Candidate | Validate candidate exists (VAL-06) |
| ENT-05 CheckIn | Resolve status when rescheduling into a day with an existing check-in (TBD OI-44) |

---

## 4. Workflows

### SCH-WF-01 — Schedule a new interview
| Item | Detail |
|---|---|
| Trigger | TA chooses "Schedule interview" |
| Actor | TA |
| Preconditions | TA is authenticated (NFR-01); candidate exists in MOD-03; at least one user with role `INTERVIEWER` exists |
| Refs | FR-009, FR-010, FR-011, FR-016, BR-05, BR-06, BR-07 |

**Main flow**
1. TA selects an existing candidate (candidate lookup from MOD-03).
2. TA selects exactly one interviewer from users with role `INTERVIEWER` (user lookup from MOD-01).
3. TA enters scheduled date and start time.
4. TA selects planned duration: 30, 45 or 60 minutes.
5. TA submits (SCH-API-01).
6. System validates VAL-06, VAL-07, VAL-08, VAL-09.
7. System checks interviewer overlap (VAL-10). No overlap → continue.
8. System creates the interview with status `SCHEDULED`, `scheduledById` = current TA, `rescheduleCount` = 0.
9. System raises **EVT-01 InterviewScheduled**.
10. System returns the created interview.

**Alternate flow A1 — Interviewer overlap (EC-06)**
- 7a. System finds one or more overlapping interviews for the interviewer and returns **ERR-07 INTERVIEWER_CONFLICT** with the list of conflicts.
- 7b. TA reviews the warning and resubmits with `acknowledgeConflict: true`.
- 7c. System re-runs validations; continues at step 8.
- 7d. If TA does not resubmit, nothing is saved.

**Exception flows**
- E1. Any VAL rule fails → **ERR-02 VALIDATION_ERROR** with field errors; nothing saved.
- E2. Candidate or interviewer id does not exist → **ERR-02** (VAL-06 / VAL-07).
- E3. Selected user does not have role `INTERVIEWER` → **ERR-02** (VAL-07).
- E4. Caller is not a TA → **ERR-03 FORBIDDEN** (PERM-06).
- E5. Date/time in the past → behaviour **TBD (OI-25)**.

**Postconditions**: one new interview in `SCHEDULED`; EVT-01 raised (MOD-08 sends FR-035 notification; MOD-09 plans JOB-01 for scheduled start + 15 min; MOD-10 counts it for the scheduling TA).

---

### SCH-WF-02 — Reschedule an interview
| Item | Detail |
|---|---|
| Trigger | TA chooses "Reschedule" on an interview |
| Actor | TA |
| Preconditions | Interview status is `SCHEDULED` or `NO_SHOW` (T-5, T-4). Other statuses: see E3 |
| Refs | FR-012, FR-014, FR-011, BR-07, BR-17 |

**Main flow**
1. TA opens the interview and enters a new date and/or start time.
2. TA submits (SCH-API-04).
3. System validates VAL-08.
4. System checks interviewer overlap for the new slot (VAL-10, excluding this interview itself).
5. System updates `scheduledDate` / `scheduledStartTime`; overwrites old values (no history, AC-012.2).
6. System increments `rescheduleCount`.
7. If status was `NO_SHOW`, system sets status `SCHEDULED` (FR-014). If status was `SCHEDULED`, it stays `SCHEDULED` (AC-012.1).
8. System raises **EVT-02 InterviewRescheduled**.
9. System returns the updated interview.

**Alternate flow A1 — Interviewer overlap**: as SCH-WF-01 A1.

**Alternate flow A2 — New date is a day on which the candidate is already checked in**: resulting status **TBD (OI-44)**.

**Exception flows**
- E1. VAL-08 fails → **ERR-02**.
- E2. Interview not found → **ERR-04 NOT_FOUND**.
- E3. Status is `CHECKED_IN` or `IN_PROGRESS` → not covered by approved transitions; rejected with **ERR-06 INVALID_STATE** pending **OI-7**.
- E4. Status is `COMPLETED` or `AUTO_CLOSED` → **ERR-06 INVALID_STATE** (no approved transition).
- E5. Caller not TA → **ERR-03**.

**Postconditions**: new date/time stored; status `SCHEDULED`; EVT-02 raised (MOD-08 sends FR-036 notification; MOD-09 replaces the pending JOB-01 evaluation with one for new start + 15 min; MOD-10 counts the reschedule).

---

### SCH-WF-03 — Change interviewer
| Item | Detail |
|---|---|
| Trigger | TA chooses "Change interviewer" |
| Actor | TA |
| Preconditions | Interview status is `SCHEDULED` (T-5). Other statuses: see E3 |
| Refs | FR-013, FR-011, BR-06, BR-07, EC-05, EC-18 |

**Main flow**
1. TA selects a different user with role `INTERVIEWER`.
2. TA submits (SCH-API-05).
3. System validates VAL-07; new interviewer must differ from the current one.
4. System checks overlap for the new interviewer at the interview's slot (VAL-10).
5. System sets `interviewerId` to the new interviewer.
6. System raises **EVT-03 InterviewReassigned** carrying previous and new interviewer ids.
7. System returns the updated interview.

**Alternate flow A1 — Overlap for new interviewer**: as SCH-WF-01 A1 (AC-013.2).

**Exception flows**
- E1. Selected user is not an interviewer / does not exist → **ERR-02** (VAL-07).
- E2. Same interviewer selected → **ERR-02**.
- E3. Status `CHECKED_IN` or `IN_PROGRESS` → **ERR-06** pending **OI-7**. Status `NO_SHOW` → **ERR-06** pending **OI-46**. Status `COMPLETED` / `AUTO_CLOSED` → **ERR-06**.
- E4. Caller not TA → **ERR-03**.

**Postconditions**: interview visible only to the new interviewer (AC-013.1, enforced by MOD-06 / NFR-03); MOD-08 notifies both interviewers (FR-037).

---

### SCH-WF-04 — View interviews (TA)
| Item | Detail |
|---|---|
| Trigger | TA opens interview list or an interview |
| Refs | FR-017, PERM-10 |

**Main flow**
1. TA requests the interview list (SCH-API-02).
2. System returns all interviews regardless of which TA scheduled them, each with status, candidate, interviewer, date, start time, duration, `autoClosedFlag`.
3. TA opens one interview (SCH-API-03) and sees its full details.

Filters, sorting, pagination: **TBD (OI-33)**.

**Exception**: caller not TA → **ERR-03**.

---

### SCH-WF-05 — Cancellation attempt (negative workflow)
No cancel action exists in UI or API (FR-015). An interview that will not take place remains `SCHEDULED` until it becomes `NO_SHOW` via MOD-09, or is rescheduled.

---

## 5. Validations

| ID | Field / check | Rule | Enforced at | Error |
|---|---|---|---|---|
| VAL-06 | candidateId | Mandatory; existing candidate | SCH-API-01 | ERR-02 |
| VAL-07 | interviewerId | Mandatory; exactly one; existing user with role `INTERVIEWER`; active-status rule TBD (OI-3) | SCH-API-01, SCH-API-05 | ERR-02 |
| VAL-08 | scheduledDate, scheduledStartTime | Mandatory; valid date/time in office time zone (BR-22). Past values: **TBD (OI-25)** | SCH-API-01, SCH-API-04 | ERR-02 |
| VAL-09 | plannedDurationMin | Mandatory; ∈ {30, 45, 60} | SCH-API-01 | ERR-02 |
| VAL-10 | Interviewer overlap | Same interviewer has another interview whose time range overlaps. Precise definition (boundaries; which statuses count; whether extensions count) **TBD (OI-42)**; must satisfy AC-011.1 (10:00–11:00 vs 10:30 is an overlap) | SCH-API-01, SCH-API-04, SCH-API-05 | ERR-07 (warning; save on `acknowledgeConflict: true`) |

All validations run server-side (NFR-02). Client-side checks, if any, are additional only.

---

## 6. Business Rules

| ID | Rule | Application in this module |
|---|---|---|
| BR-05 | Duration ∈ {30, 45, 60} | VAL-09 |
| BR-06 | Exactly one interviewer per interview | Single `interviewerId` in create and reassign; arrays rejected |
| BR-07 | Double-booking warns, does not block | VAL-10 via ERR-07 + `acknowledgeConflict` |
| BR-08 | No cancellation; only reschedule or reassign | No cancel/delete endpoint (SCH-WF-05) |
| BR-17 | No-Show may be rescheduled by TA | SCH-WF-02 accepts `NO_SHOW`; status → `SCHEDULED` |
| BR-22 | Single office time zone | All date/time inputs and outputs in office time zone |

---

## 7. API Requirements

Conventions per `00-module-index-and-conventions.md` §7. All endpoints: role **TA** only (others → ERR-03).

### SCH-API-01 — Create interview
| Item | Value |
|---|---|
| Method & path | `POST /api/v1/interviews` |
| Role | TA |
| FR | FR-009, FR-010, FR-011, FR-016 |

Request:
```json
{
  "candidateId": "cand-1001",
  "interviewerId": "user-2001",
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "acknowledgeConflict": false
}
```

Response `201 Created`:
```json
{
  "interviewId": "int-5001",
  "candidateId": "cand-1001",
  "interviewerId": "user-2001",
  "scheduledById": "user-0101",
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "status": "SCHEDULED",
  "rescheduleCount": 0
}
```

Conflict warning `409` (ERR-07):
```json
{
  "error": {
    "code": "ERR-07",
    "name": "INTERVIEWER_CONFLICT",
    "message": "The interviewer already has an interview at this time.",
    "conflicts": [
      { "interviewId": "int-4999", "scheduledDate": "2026-12-20", "scheduledStartTime": "09:30", "plannedDurationMin": 60 }
    ]
  }
}
```

Errors: ERR-01, ERR-02 (VAL-06–VAL-09), ERR-03, ERR-07.

### SCH-API-02 — List interviews
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/interviews` |
| Role | TA |
| FR | FR-017 |

Response `200`:
```json
{
  "items": [
    {
      "interviewId": "int-5001",
      "candidate": { "candidateId": "cand-1001", "name": "Asha Rao" },
      "interviewer": { "userId": "user-2001" },
      "scheduledBy": { "userId": "user-0101" },
      "scheduledDate": "2026-12-20",
      "scheduledStartTime": "10:00",
      "plannedDurationMin": 45,
      "status": "SCHEDULED",
      "autoClosedFlag": false
    }
  ],
  "total": 1
}
```
Interviewer / TA display fields depend on **OI-31** (display name). Query parameters (filters, sort, pagination): **TBD (OI-33)**.

Errors: ERR-01, ERR-03.

### SCH-API-03 — Get interview
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/interviews/{interviewId}` |
| Role | TA |
| FR | FR-017 |

Response `200`: full ENT-03 record including `actualStartAt`, `plannedEndAt`, `currentEndAt`, `extensionsUsed`, `actualEndAt`, `autoClosedFlag`, `rescheduleCount`. Candidate photo exposure: **TBD (OI-26)**.

Errors: ERR-01, ERR-03, ERR-04.

### SCH-API-04 — Reschedule interview
| Item | Value |
|---|---|
| Method & path | `PATCH /api/v1/interviews/{interviewId}/schedule` |
| Role | TA |
| FR | FR-012, FR-014, FR-011 |

Request:
```json
{
  "scheduledDate": "2026-12-21",
  "scheduledStartTime": "11:30",
  "acknowledgeConflict": false
}
```
Changing `plannedDurationMin` here: **TBD (OI-40)** — not accepted until decided.

Response `200`:
```json
{
  "interviewId": "int-5001",
  "scheduledDate": "2026-12-21",
  "scheduledStartTime": "11:30",
  "status": "SCHEDULED",
  "rescheduleCount": 1
}
```

Errors: ERR-01, ERR-02 (VAL-08), ERR-03, ERR-04, ERR-06 (status not `SCHEDULED` / `NO_SHOW`), ERR-07.

### SCH-API-05 — Change interviewer
| Item | Value |
|---|---|
| Method & path | `PATCH /api/v1/interviews/{interviewId}/interviewer` |
| Role | TA |
| FR | FR-013, FR-011 |

Request:
```json
{ "interviewerId": "user-2002", "acknowledgeConflict": false }
```

Response `200`:
```json
{
  "interviewId": "int-5001",
  "interviewerId": "user-2002",
  "previousInterviewerId": "user-2001",
  "status": "SCHEDULED"
}
```

Errors: ERR-01, ERR-02 (VAL-07, same interviewer), ERR-03, ERR-04, ERR-06, ERR-07.

### Not provided (by requirement)
| Endpoint | Reason |
|---|---|
| `DELETE /api/v1/interviews/{id}` or any cancel action | FR-015, BR-08 |
| `GET /api/v1/interviews/{id}/history` | No change history (D-21) |

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-01 AUTH | Session, TA role check, list of `INTERVIEWER` users |
| Module | MOD-02 SET | Duration options if made configurable (OI-2) |
| Module | MOD-03 CAN | Candidate lookup and existence (VAL-06) |
| Module | MOD-05 REC | Check-in data for OI-44 |
| Module | MOD-06 EXE | Enforces interviewer visibility after reassignment (FR-024) |
| Event out | EVT-01, EVT-02, EVT-03 | Consumed by MOD-08 (FR-035–FR-037), MOD-09 (JOB-01 planning), MOD-10 (FR-041, FR-042) |
| Job | JOB-01 (MOD-09) | Planned / re-planned on create and reschedule |
| External | — | None directly |

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria (restated)
| ID | Criterion |
|---|---|
| AC-009.1 | Given valid inputs (VAL-06…VAL-09), when saved, then an interview is created with status **Scheduled**. |
| AC-009.2 | Only one interviewer can be selected. |
| AC-009.3 | No room / location or meeting-link field is present. |
| AC-010.1 | The duration control offers exactly 30, 45, 60 minutes. |
| AC-011.1 | Given interviewer X has 10:00–11:00, when a TA schedules X for 10:30, then a warning naming the conflicting interview is shown. |
| AC-011.2 | When the TA confirms, then the interview is saved. |
| AC-012.1 | Given a Scheduled interview, when the TA saves a new date/time, then it shows the new date/time and remains **Scheduled**. |
| AC-012.2 | The previous date/time is not retained as history. |
| AC-012.3 | The reschedule is counted for analytics (method TBD, OI-12). |
| AC-013.1 | Given interviewer A, when TA selects B, then the interview is assigned to B and no longer visible to A. |
| AC-013.2 | FR-011 applies to interviewer B. |
| AC-014.1 | Given a No-Show interview, when TA saves a new date/time, then status becomes **Scheduled**. |
| AC-015.1 | No cancel action exists for any role. |
| AC-016.1 | Given TA T schedules an interview, then it is attributed to T in TA-wise statistics. |
| AC-017.1 | Given interviews created by any TA, when a TA opens the list, then all interviews are listed. |

### 9.2 Module-Level Acceptance Criteria
| ID | Given | When | Then | Ref |
|---|---|---|---|---|
| SCH-AC-01 | An Interviewer or Receptionist session | It calls SCH-API-01, -02, -03, -04 or -05 | `403` ERR-03; no data changes | PERM-06–PERM-10, NFR-02 |
| SCH-AC-02 | A create request with `plannedDurationMin: 90` | Submitted | `400` ERR-02 with field `plannedDurationMin`, rule VAL-09 | VAL-09 |
| SCH-AC-03 | A create request with `interviewerId` of a Receptionist | Submitted | `400` ERR-02, rule VAL-07 | VAL-07 |
| SCH-AC-04 | A create request with an array of interviewer ids | Submitted | `400` ERR-02 | BR-06 |
| SCH-AC-05 | Overlap exists and `acknowledgeConflict` is false | Create submitted | `409` ERR-07 listing conflicts; nothing saved | VAL-10 |
| SCH-AC-06 | Same request with `acknowledgeConflict: true` | Resubmitted | `201`; interview saved | BR-07 |
| SCH-AC-07 | A successful create | — | EVT-01 raised once; `scheduledById` = caller | FR-016 |
| SCH-AC-08 | A successful reschedule | — | EVT-02 raised once; `rescheduleCount` incremented by 1 | FR-012 |
| SCH-AC-09 | A successful reassignment A → B | — | EVT-03 raised with previous = A, new = B | FR-013 |
| SCH-AC-10 | Interview in `COMPLETED` or `AUTO_CLOSED` | Reschedule or reassign attempted | `409` ERR-06; no change | SRS §4.2 |
| SCH-AC-11 | Reassign request with the current interviewer id | Submitted | `400` ERR-02 | FR-013 |
| SCH-AC-12 | Any HTTP method attempting delete/cancel of an interview | Sent | No cancel capability exists; interview unchanged | FR-015 |
| SCH-AC-13 | Reschedule of a `NO_SHOW` interview | Saved | Status `SCHEDULED`; a new No-Show evaluation planned for new start + 15 min (MOD-09) | FR-014, FR-040 |

---

## 10. Edge Cases

| ID | Scenario | Behaviour in this module |
|---|---|---|
| EC-03 | Candidate never arrives | MOD-09 marks `NO_SHOW`; TA may reschedule via SCH-WF-02 |
| EC-05 | Interviewer unavailable | TA uses SCH-WF-03; both interviewers notified by MOD-08 |
| EC-06 | Interviewer double-booked | ERR-07 warning; saved on acknowledgement |
| EC-18 | Interview reassigned A → B | Only B sees it (MOD-06); both notified |
| SCH-EC-01 | Reschedule to the exact same date and time | Accepted as a reschedule per FR-012 (counting rule OI-12) |
| SCH-EC-02 | Two TAs reschedule the same interview at the same time | Last successful write wins; each successful write raises EVT-02. Concurrency handling detail: technical design (OI-32) |
| SCH-EC-03 | Reschedule into a day where the candidate is already checked in | **TBD (OI-44)** |
| SCH-EC-04 | Scheduling in the past or less than 15 min before now | **TBD (OI-25)** |
| SCH-EC-05 | Reassigning a `NO_SHOW` interview | ERR-06 pending **OI-46** |

---

## 11. Open Items

| ID | Question | Source |
|---|---|---|
| OI-7 | Reschedule / reassign after check-in or start? | SRS |
| OI-12 | How reschedules are counted in analytics | SRS |
| OI-25 | Scheduling / rescheduling to a past date or time | SRS |
| OI-27 | TA-wise attribution when another TA reschedules or reassigns | SRS |
| OI-31 | Display name for users (interviewer shown in lists) | Conventions |
| OI-33 | Pagination, sorting, search | Conventions |
| **OI-40** | Can the TA change the planned duration when rescheduling? | New (MOD-04) |
| **OI-41** | Can the TA change the candidate of an existing interview? | New (MOD-04) |
| **OI-42** | Exact overlap definition for the double-booking warning: interval boundaries, which statuses count, whether extensions are included | New (MOD-04) |
| **OI-44** | When an interview is rescheduled into a day on which the candidate is already checked in, is its status `SCHEDULED` or `CHECKED_IN`? | New (MOD-04) |
| **OI-46** | Can a `NO_SHOW` interview be reassigned to a different interviewer? | New (MOD-04) |

---

## 12. Traceability Matrix

| FR | Workflow | API | VAL | BR | PERM | Acceptance Criteria |
|---|---|---|---|---|---|---|
| FR-009 | SCH-WF-01 | SCH-API-01 | VAL-06, VAL-07, VAL-08 | BR-06 | PERM-06 | AC-009.1–009.3, SCH-AC-01, -03, -04, -07 |
| FR-010 | SCH-WF-01 | SCH-API-01 | VAL-09 | BR-05 | PERM-06 | AC-010.1, SCH-AC-02 |
| FR-011 | SCH-WF-01/02/03 A1 | SCH-API-01, -04, -05 | VAL-10 | BR-07 | PERM-06–08 | AC-011.1, AC-011.2, SCH-AC-05, -06 |
| FR-012 | SCH-WF-02 | SCH-API-04 | VAL-08 | — | PERM-07 | AC-012.1–012.3, SCH-AC-08, -10 |
| FR-013 | SCH-WF-03 | SCH-API-05 | VAL-07, VAL-10 | BR-06 | PERM-08 | AC-013.1, AC-013.2, SCH-AC-09, -11 |
| FR-014 | SCH-WF-02 | SCH-API-04 | VAL-08 | BR-17 | PERM-07 | AC-014.1, SCH-AC-13 |
| FR-015 | SCH-WF-05 | (none by design) | — | BR-08 | PERM-09 | AC-015.1, SCH-AC-12 |
| FR-016 | SCH-WF-01 | SCH-API-01 | — | — | PERM-06 | AC-016.1, SCH-AC-07 |
| FR-017 | SCH-WF-04 | SCH-API-02, -03 | — | — | PERM-10 | AC-017.1, SCH-AC-01 |
