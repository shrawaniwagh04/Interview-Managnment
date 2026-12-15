# MOD-06 — Interview Execution (EXE)
# Interview Tracking System — Module Specification

| Field | Value |
|---|---|
| Module ID | MOD-06 |
| Code | EXE |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent documents | `SRS.md` v1.0, `00-module-index-and-conventions.md` v1.0 |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Lets the assigned Interviewer see their own interviews, start an interview once the candidate is checked in (even before the scheduled time), and end it. Closes any interview still In Progress at end of day and flags it (JOB-03).

### 1.2 Actors
| Actor | Role in this module |
|---|---|
| Interviewer | Views own interviews; starts and ends own interviews |
| System (JOB-03) | Auto-closes In-Progress interviews at end of day |

### 1.3 In Scope
- Interviewer's own interview list and interview detail
- Start interview (manual, check-in required, early start allowed)
- End interview (manual)
- Day-end auto-close and flag

### 1.4 Out of Scope
- Extensions and overtime alerts → MOD-07
- Check-in → MOD-05
- Scheduling, rescheduling, reassignment → MOD-04
- Interview outcome / feedback (D-27, SRS §1.3)
- Undo of Start / End (TBD, OI-51)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-024, FR-025, FR-026, FR-027, FR-028 |
| BR | BR-12, BR-18, BR-22 |
| VAL | VAL-13, VAL-14 |
| PERM | PERM-11, PERM-14 |
| NFR | NFR-02, NFR-03, NFR-04, NFR-05 |
| EC | EC-09, EC-10, EC-11, EC-16, EC-20, EC-22 |
| Transitions | T-6, T-7, T-8 (SRS §4.2) |
| OI | OI-7, OI-8, OI-9, OI-19, OI-26, OI-33, OI-51, OI-52, OI-53, OI-54, OI-57 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| EXE-F-01 | Interviewer sees a list of only their own assigned interviews | FR-024 |
| EXE-F-02 | Interviewer opens the detail of one of their own interviews | FR-024 |
| EXE-F-03 | Interviewer starts an interview manually; only when status is `CHECKED_IN` | FR-025 |
| EXE-F-04 | Start is allowed before the scheduled start time if checked in | FR-026 |
| EXE-F-05 | Interviewer ends an `IN_PROGRESS` interview manually | FR-027 |
| EXE-F-06 | System auto-closes interviews still `IN_PROGRESS` at end of day and flags them | FR-028 |

---

## 3. Data

### 3.1 Entities Used
| Entity | Access | Fields |
|---|---|---|
| ENT-03 Interview | Read / Write | Write: `status`, `actualStartAt`, `plannedEndAt`, `currentEndAt` (initial value), `actualEndAt`, `autoClosedFlag`. Read: all |
| ENT-02 Candidate | Read | `name`, `position`. Other fields: **TBD (OI-57)** |
| ENT-05 CheckIn | Read | `checkedInAt` (to confirm check-in). Photo: **TBD (OI-26)** |
| ENT-01 User | Read | `userId`, `role` of caller |

### 3.2 Derived Values
| Value | Rule | Ref |
|---|---|---|
| `plannedEndAt` | `actualStartAt + plannedDurationMin` | SRS §1.4, AC-026.1 |
| `currentEndAt` (on start) | equal to `plannedEndAt`; later updated by MOD-07 | SRS §1.4 |
| `isOvertime` | `status = IN_PROGRESS` and server now > `currentEndAt` | SRS §4.1 |

---

## 4. Workflows

### EXE-WF-01 — View Own Interviews
| Item | Detail |
|---|---|
| Trigger | Interviewer opens their interview list |
| Preconditions | Authenticated; role `INTERVIEWER` |
| FR | FR-024 |

**Main flow**
1. Interviewer opens the interview list.
2. System returns only interviews where `interviewerId` = caller's `userId`.
3. Each row shows candidate name, position, scheduled date, scheduled start time, planned duration, status, extensions used, and overtime indicator for `IN_PROGRESS` rows.

**Alternate / exception flows**
- **A1 – No interviews:** an empty list is returned.
- **A2 – Date range:** which dates are listed (today, upcoming, past) is **TBD (OI-52)**.
- **E1 – Wrong role:** TA or Receptionist calling the interviewer list → **ERR-03 FORBIDDEN**.

**Postconditions:** No data changes.

---

### EXE-WF-02 — View Interview Detail
| Item | Detail |
|---|---|
| Trigger | Interviewer selects one interview |
| Preconditions | Authenticated; role `INTERVIEWER` |
| FR | FR-024, NFR-03 |

**Main flow**
1. Interviewer selects an interview.
2. System checks the caller is the assigned interviewer.
3. System returns the interview detail (fields in EXE-API-02).

**Exception flows**
- **E1 – Not assigned to caller:** **ERR-03 FORBIDDEN**; no interview data returned (AC-002.2, EC-20).
- **E2 – Does not exist:** **ERR-04 NOT_FOUND**.

---

### EXE-WF-03 — Start Interview
| Item | Detail |
|---|---|
| Trigger | Interviewer clicks **Start** |
| Preconditions | Authenticated; role `INTERVIEWER`; caller is assigned interviewer; status `CHECKED_IN` |
| FR / BR | FR-025, FR-026, BR-12 |
| Transition | T-6 `CHECKED_IN → IN_PROGRESS` |

**Main flow**
1. Interviewer clicks **Start** on a `CHECKED_IN` interview.
2. System verifies VAL-13 (status `CHECKED_IN`, caller is assigned interviewer).
3. System records `actualStartAt` = server time.
4. System sets `plannedEndAt` = `actualStartAt + plannedDurationMin` and `currentEndAt` = `plannedEndAt`.
5. System sets `status` = `IN_PROGRESS`, `extensionsUsed` = 0.
6. System raises **EVT-05 InterviewStarted** (MOD-07 schedules the planned-end alert).
7. System returns the updated interview.

**Alternate flows**
- **A1 – Early start (FR-026):** the current time is before `scheduledDate + scheduledStartTime`. Start is allowed; `plannedEndAt` is calculated from the actual start (AC-026.1).
- **A2 – Late start:** the current time is after the scheduled start. Start is allowed; `plannedEndAt` is calculated from the actual start.

**Exception flows**
- **E1 – Status `SCHEDULED` or `NO_SHOW`:** candidate not checked in → **ERR-06 INVALID_STATE**; Start control is not shown (AC-025.2, EC-11).
- **E2 – Status `IN_PROGRESS`, `COMPLETED`, `AUTO_CLOSED`:** **ERR-06 INVALID_STATE**.
- **E3 – Caller not the assigned interviewer:** **ERR-03 FORBIDDEN**.
- **E4 – Interviewer already has another interview `IN_PROGRESS`:** behaviour **TBD (OI-53)**.

**Postconditions:** status `IN_PROGRESS`; `actualStartAt`, `plannedEndAt`, `currentEndAt` set.

---

### EXE-WF-04 — End Interview
| Item | Detail |
|---|---|
| Trigger | Interviewer clicks **End** |
| Preconditions | Authenticated; role `INTERVIEWER`; caller is assigned interviewer; status `IN_PROGRESS` |
| FR | FR-027 |
| Transition | T-7 `IN_PROGRESS → COMPLETED` |

**Main flow**
1. Interviewer clicks **End**.
2. System verifies VAL-14.
3. System records `actualEndAt` = server time.
4. System sets `status` = `COMPLETED`.
5. System raises **EVT-06 InterviewEnded**; MOD-07 cancels all pending alerts for this interview.
6. System returns the updated interview.

**Alternate flows**
- **A1 – Ended before planned end:** no overtime alert is ever sent (AC-029.2, EC-16).
- **A2 – Ended during overtime / between repeat alerts:** no further alerts (AC-033.2, EC-17).

**Exception flows**
- **E1 – Status not `IN_PROGRESS`:** **ERR-06 INVALID_STATE**.
- **E2 – Caller not the assigned interviewer:** **ERR-03 FORBIDDEN**.
- **E3 – Accidental End:** reversal **TBD (OI-51)**.

**Postconditions:** status `COMPLETED`; `actualEndAt` set; no pending alerts.

---

### EXE-WF-05 — Day-End Auto-Close (JOB-03)
| Item | Detail |
|---|---|
| Trigger | End of day reached — exact time **TBD (OI-8)** |
| Actor | System |
| FR / BR | FR-028, BR-18 |
| Transition | T-8 `IN_PROGRESS → AUTO_CLOSED` |

**Main flow**
1. JOB-03 runs at end of day.
2. System selects all interviews with `status = IN_PROGRESS`.
3. For each: set `actualEndAt` = server time at closure, `status` = `AUTO_CLOSED`, `autoClosedFlag` = true.
4. System raises **EVT-07 InterviewAutoClosed**; MOD-07 cancels pending alerts, including repeat alerts (EC-22).

**Alternate / exception flows**
- **A1 – No In-Progress interviews:** job completes with no changes.
- **A2 – Interview `CHECKED_IN` but never started:** not covered by FR-028; behaviour **TBD (OI-54)**.
- **A3 – Correcting an auto-closed end time:** **TBD (OI-9)**.
- **E1 – Job runs late:** timing tolerance **TBD (OI-19)**, NFR-05.

**Postconditions:** no interview remains `IN_PROGRESS` after the job; auto-closed interviews are flagged and visible to TA (AC-028.2).

---

## 5. Validations

| VAL | Applied at | Enforcement |
|---|---|---|
| VAL-13 | EXE-API-03 Start | Server rejects unless status `CHECKED_IN` and caller = `interviewerId`. UI hides Start otherwise. |
| VAL-14 | EXE-API-04 End | Server rejects unless status `IN_PROGRESS` and caller = `interviewerId`. UI hides End otherwise. |
| (NFR-03) | EXE-API-01, 02, 03, 04 | Every request filters / checks by `interviewerId` = caller. |
| (FR-021 pattern) | EXE-API-03, 04 | Start and end times are server-generated; any client-supplied time is ignored. |

---

## 6. Business Rules

| BR | Application in MOD-06 |
|---|---|
| BR-12 | Start requires `CHECKED_IN`; start before scheduled time is allowed. |
| BR-18 | JOB-03 auto-closes and flags interviews still `IN_PROGRESS` at end of day. |
| BR-22 | All times in the single office time zone. |

---

## 7. API Requirements

Conventions: `00-module-index-and-conventions.md` §7.

### EXE-API-01 — List Own Interviews
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/interviewer/interviews` |
| Role | `INTERVIEWER` |
| FR | FR-024 |
| Query parameters | Date range / filters **TBD (OI-52, OI-33)** |

**Response 200**
```json
{
  "items": [
    {
      "interviewId": "int-1001",
      "candidate": { "name": "Asha Rao", "position": "Backend Engineer" },
      "scheduledDate": "2026-12-16",
      "scheduledStartTime": "10:00",
      "plannedDurationMin": 45,
      "status": "CHECKED_IN",
      "actualStartAt": null,
      "currentEndAt": null,
      "extensionsUsed": 0,
      "isOvertime": false
    }
  ],
  "total": 1
}
```

**Errors:** ERR-01, ERR-03 (non-interviewer role).

---

### EXE-API-02 — Get Own Interview Detail
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/interviewer/interviews/{interviewId}` |
| Role | `INTERVIEWER` (assigned only) |
| FR | FR-024, NFR-03 |

**Response 200**
```json
{
  "interviewId": "int-1001",
  "candidate": { "name": "Asha Rao", "position": "Backend Engineer" },
  "checkedInAt": "2026-12-16T09:50:12",
  "scheduledDate": "2026-12-16",
  "scheduledStartTime": "10:00",
  "plannedDurationMin": 45,
  "status": "IN_PROGRESS",
  "actualStartAt": "2026-12-16T10:02:00",
  "plannedEndAt": "2026-12-16T10:47:00",
  "currentEndAt": "2026-12-16T10:47:00",
  "extensionsUsed": 0,
  "extensionsRemaining": 2,
  "isOvertime": false,
  "actualEndAt": null,
  "autoClosedFlag": false
}
```
Candidate photo, resume and contact details are **not** included until OI-26 and OI-57 are resolved.

**Errors:** ERR-01, ERR-03 (not assigned), ERR-04.

---

### EXE-API-03 — Start Interview
| Item | Detail |
|---|---|
| Method & path | `POST /api/v1/interviews/{interviewId}/start` |
| Role | `INTERVIEWER` (assigned only) |
| FR | FR-025, FR-026 |
| Request body | none (start time is server-generated) |

**Response 200** — interview as in EXE-API-02 with `status: "IN_PROGRESS"` and `actualStartAt`, `plannedEndAt`, `currentEndAt` set.

**Errors**
| Code | Condition |
|---|---|
| ERR-01 | Not authenticated |
| ERR-03 | Caller is not the assigned interviewer / wrong role |
| ERR-04 | Interview not found |
| ERR-06 | Status is not `CHECKED_IN` |

```json
{ "error": { "code": "ERR-06", "name": "INVALID_STATE",
  "message": "Interview cannot be started: candidate has not checked in." } }
```

---

### EXE-API-04 — End Interview
| Item | Detail |
|---|---|
| Method & path | `POST /api/v1/interviews/{interviewId}/end` |
| Role | `INTERVIEWER` (assigned only) |
| FR | FR-027 |
| Request body | none (end time is server-generated) |

**Response 200** — interview with `status: "COMPLETED"`, `actualEndAt` set.

**Errors:** ERR-01, ERR-03, ERR-04, ERR-06 (status not `IN_PROGRESS`).

---

### EXE-JOB-03 — Day-End Auto-Close (internal, no public API)
| Item | Detail |
|---|---|
| Job | JOB-03 |
| Schedule | End of day, **TBD (OI-8)** |
| Effect | `IN_PROGRESS → AUTO_CLOSED`, `autoClosedFlag = true`, `actualEndAt` = closure time, EVT-07 |
| FR | FR-028 |

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-01 AUTH | Authentication, role check (NFR-01, NFR-02) |
| Module | MOD-04 SCH | Creates interviews and assigns `interviewerId` |
| Module | MOD-05 REC | Sets status `CHECKED_IN` (precondition for Start) |
| Module | MOD-07 OVT | Consumes EVT-05 / EVT-06 / EVT-07; updates `currentEndAt`, `extensionsUsed` |
| Module | MOD-10 ANL | Consumes EVT-05 / EVT-06 / EVT-07 for durations, wait time, auto-close counts |
| Module | MOD-02 SET | End-of-day time if it becomes a setting (OI-2, OI-8) |
| Events raised | EVT-05, EVT-06, EVT-07 | |
| Job owned | JOB-03 | |

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria
| ID | Criterion |
|---|---|
| AC-024.1 | The Interviewer's list contains only their assigned interviews. |
| AC-025.1 | Given status `CHECKED_IN`, when the Interviewer clicks Start, then status becomes `IN_PROGRESS` and the actual start time is recorded. |
| AC-025.2 | Given status `SCHEDULED` or `NO_SHOW`, the Start action is unavailable. |
| AC-026.1 | Given a 10:00 interview, Checked-In at 09:40, when the Interviewer starts at 09:45, then the interview starts and planned end time is 09:45 + duration. |
| AC-027.1 | Given status `IN_PROGRESS`, when the Interviewer clicks End, then status becomes `COMPLETED`, actual end time is recorded and all pending alerts for it stop. |
| AC-028.1 | Given an In-Progress interview at end of day, then status becomes `AUTO_CLOSED`, the interview is flagged, and alerts stop. |
| AC-028.2 | Auto-Closed interviews are distinguishable in the TA interview list and analytics. |
| AC-002.2 | Given an Interviewer, when they request an interview not assigned to them, then access is refused. |

### 9.2 Module Acceptance Criteria
| ID | Criterion |
|---|---|
| EXE-AC-01 | Given Interviewer A and an interview assigned to B, when A calls EXE-API-02 for it, then ERR-03 is returned and no interview fields are in the response. |
| EXE-AC-02 | Given a `CHECKED_IN` interview with 45 min, when started at 10:02:00, then `plannedEndAt` = `currentEndAt` = 10:47:00 and `extensionsUsed` = 0. |
| EXE-AC-03 | Given a request to EXE-API-03 that includes a start time in the body, then the stored `actualStartAt` is the server time, not the supplied value. |
| EXE-AC-04 | Given a `COMPLETED` interview, when EXE-API-03 or EXE-API-04 is called, then ERR-06 is returned and nothing changes. |
| EXE-AC-05 | Given a successful Start, then EVT-05 is raised exactly once. |
| EXE-AC-06 | Given a successful End, then EVT-06 is raised and no alert for that interview is sent afterwards. |
| EXE-AC-07 | Given 3 interviews `IN_PROGRESS` at end of day, when JOB-03 runs, then all 3 are `AUTO_CLOSED` with `autoClosedFlag` = true and `actualEndAt` set, and none remain `IN_PROGRESS`. |
| EXE-AC-08 | Given a `COMPLETED` or `SCHEDULED` interview at end of day, when JOB-03 runs, then its status is unchanged. |
| EXE-AC-09 | Given a TA or Receptionist, when they call EXE-API-01, 03 or 04, then ERR-03 is returned. |

---

## 10. Edge Cases

| EC | Scenario | Handling in MOD-06 |
|---|---|---|
| EC-09 | Interviewer never clicks End | JOB-03 auto-closes and flags (EXE-WF-05) |
| EC-10 | Candidate checked in early; interviewer ready | Early start allowed (EXE-WF-03 A1) |
| EC-11 | Start before check-in | ERR-06; Start hidden (EXE-WF-03 E1) |
| EC-16 | Ended before planned end | `COMPLETED`; no alert (EXE-WF-04 A1) |
| EC-20 | Interviewer opens another interviewer's interview | ERR-03 (EXE-WF-02 E1) |
| EC-22 | Day ends during repeat alerts | Auto-closed; MOD-07 stops alerts (EXE-WF-05) |

---

## 11. Open Items

| ID | Question | Impact |
|---|---|---|
| OI-7 | Reschedule / reassign after check-in or start? | Whether an `IN_PROGRESS` interview can change interviewer mid-way |
| OI-8 | Definition of "end of day" | JOB-03 schedule |
| OI-9 | Can an Auto-Closed end time be corrected, and by whom? | EXE-WF-05 A3 |
| OI-19 | Timing tolerance for scheduled jobs | JOB-03 |
| OI-26 | Who can view the candidate photo? | EXE-API-02 fields |
| OI-33 | Pagination / sorting for list endpoints | EXE-API-01 |
| **OI-51** | Can an accidental Start or End be undone, and by whom? | EXE-WF-03, EXE-WF-04 |
| **OI-52** | Which dates does the interviewer's list show (today, upcoming, past)? | EXE-API-01 |
| **OI-53** | Can an interviewer start an interview while another of their interviews is In Progress? | EXE-WF-03 E4 |
| **OI-54** | What happens at end of day to an interview that is Checked-In but never started? | EXE-WF-05 A2 |
| **OI-57** | Which candidate details (position, resume, phone, email) can the interviewer see? | EXE-API-01, EXE-API-02 |

---

## 12. Traceability Matrix

| FR | Workflow | API / Job | VAL | BR | PERM | Acceptance Criteria | EC |
|---|---|---|---|---|---|---|---|
| FR-024 | EXE-WF-01, EXE-WF-02 | EXE-API-01, EXE-API-02 | — | — | PERM-11 | AC-024.1, AC-002.2, EXE-AC-01, EXE-AC-09 | EC-20 |
| FR-025 | EXE-WF-03 | EXE-API-03 | VAL-13 | BR-12 | PERM-14 | AC-025.1, AC-025.2, EXE-AC-02, EXE-AC-03, EXE-AC-04, EXE-AC-05 | EC-11 |
| FR-026 | EXE-WF-03 (A1) | EXE-API-03 | VAL-13 | BR-12 | PERM-14 | AC-026.1, EXE-AC-02 | EC-10 |
| FR-027 | EXE-WF-04 | EXE-API-04 | VAL-14 | — | PERM-14 | AC-027.1, EXE-AC-04, EXE-AC-06 | EC-16 |
| FR-028 | EXE-WF-05 | JOB-03 | — | BR-18 | — | AC-028.1, AC-028.2, EXE-AC-07, EXE-AC-08 | EC-09, EC-22 |
