# MOD-05 — Reception & Check-In (REC)

| Field | Value |
|---|---|
| Module ID / Code | MOD-05 / REC |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0, `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Lets the Receptionist see scheduled interviews and check candidates in on arrival. Check-in requires a photo (camera capture or file upload), records the server time automatically, applies to all of the candidate's interviews that day, and can revert a `NO_SHOW` back to `CHECKED_IN`.

### 1.2 Actors
| Actor | Role in module |
|---|---|
| Receptionist | Views scheduled interviews; checks candidates in with photo |
| System | Stamps check-in time; updates interview statuses; raises EVT-04 |

### 1.3 In Scope
- Receptionist interview list
- Check-in of candidates with an interview on the current day
- Mandatory photo (camera or upload)
- System-generated, non-editable check-in time
- One check-in per candidate per day covering all that day's rounds
- Late check-in after automatic No-Show

### 1.4 Out of Scope
- Walk-in / unscheduled candidate check-in (D-24, FR-019)
- Editing check-in time (FR-021)
- Check-out time (TBD OI-11)
- Visitor badges, ID document capture (not requested)
- Notifying the interviewer (performed by MOD-08 on EVT-04)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-018, FR-019, FR-020, FR-021, FR-022, FR-023 |
| BR | BR-09, BR-10, BR-11, BR-17, BR-22 |
| VAL | VAL-11, VAL-12 |
| PERM | PERM-12, PERM-13, PERM-19 |
| NFR | NFR-02, NFR-04, NFR-07, NFR-14 |
| EC | EC-01, EC-02, EC-04, EC-12, EC-14, EC-15 |
| OI | OI-4, OI-5, OI-6, OI-11, OI-21, OI-22, OI-26, OI-31, OI-33, OI-43, OI-45 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| F-1 | List scheduled interviews showing candidate name, interviewer, scheduled start time, status (date range TBD OI-4) | FR-018 |
| F-2 | Check-in only for a candidate with an interview on the current day | FR-019 |
| F-3 | Photo mandatory; captured by camera or uploaded as a file | FR-020 |
| F-4 | Check-in time = server time at submission; never editable | FR-021 |
| F-5 | One check-in per candidate per day; all that day's eligible interviews become `CHECKED_IN` | FR-022 |
| F-6 | Check-in allowed for an interview already in `NO_SHOW`; status → `CHECKED_IN` | FR-023 |

---

## 3. Data

### 3.1 Entities Owned
**ENT-05 CheckIn** — created by this module only.

| Field | Source |
|---|---|
| checkInId | System |
| candidateId | Request |
| checkInDate | Server date (office time zone) |
| checkedInAt | Server time at submission (FR-021) |
| photo | Request file (camera image or upload) |
| receptionistId | Authenticated user |

Uniqueness: one ENT-05 per (`candidateId`, `checkInDate`) — BR-10.

### 3.2 Entities Updated
| Entity | Field | Change |
|---|---|---|
| ENT-03 Interview | status | `SCHEDULED` → `CHECKED_IN` (T-1); `NO_SHOW` → `CHECKED_IN` (T-3), for every interview of the candidate on `checkInDate` in those statuses |

### 3.3 Entities Read
| Entity | Purpose |
|---|---|
| ENT-03 Interview | Build list; determine eligibility (VAL-11) |
| ENT-02 Candidate | Display name in list |
| ENT-01 User | Interviewer shown in list (display field depends on OI-31); receptionist role check |

---

## 4. Workflows

### REC-WF-01 — View scheduled interviews
| Item | Detail |
|---|---|
| Trigger | Receptionist opens the reception screen |
| Actor | Receptionist |
| Preconditions | Authenticated with role `RECEPTIONIST` |
| Refs | FR-018, PERM-12 |

**Main flow**
1. Receptionist opens the reception screen.
2. System returns interviews (REC-API-01) for the current day. Viewing other dates: **TBD (OI-4)**.
3. Each row shows candidate name, interviewer, scheduled start time and status (AC-018.1), and whether the candidate is already checked in today.
4. Rows whose candidate is eligible (VAL-11) show a "Check in" action.

**Alternate flow A1 — Search**: search by name / phone **TBD (OI-43)**.

**Exception**: caller not Receptionist → **ERR-03**.

---

### REC-WF-02 — Check in a candidate
| Item | Detail |
|---|---|
| Trigger | Receptionist selects "Check in" for a candidate |
| Actor | Receptionist |
| Preconditions | Candidate has at least one interview today in `SCHEDULED` or `NO_SHOW`; candidate not yet checked in today |
| Refs | FR-019, FR-020, FR-021, FR-022, FR-023, BR-09, BR-10, BR-11 |

**Main flow**
1. Receptionist selects the candidate's row.
2. System opens the photo step.
3. Receptionist captures a photo with the device camera.
4. Receptionist submits (REC-API-02) with candidate id and photo.
5. System validates role (PERM-13), VAL-11 and VAL-12.
6. System creates ENT-05 with `checkedInAt` = server time and `checkInDate` = server date.
7. System sets every interview of the candidate on that date with status `SCHEDULED` or `NO_SHOW` to `CHECKED_IN` (FR-022, FR-023).
8. System raises **EVT-04 CandidateCheckedIn** with candidate id, check-in id and affected interview ids.
9. System returns the check-in record and the affected interviews.

**Alternate flow A1 — Camera unavailable (EC-14)**
- 3a. Receptionist uploads an image file instead.
- Continue at step 4.

**Alternate flow A2 — Late arrival after No-Show (EC-02, FR-023)**
- Precondition: the interview is `NO_SHOW`.
- Steps 1–9 are identical; at step 7 the interview moves `NO_SHOW` → `CHECKED_IN` (T-3).
- Latest time of day this is allowed: **TBD (OI-6)**.

**Alternate flow A3 — Several rounds today (EC-12)**
- At step 7, all of the candidate's interviews today in `SCHEDULED` / `NO_SHOW` become `CHECKED_IN` in one operation.
- Later rounds do not require a second check-in (AC-022.3) and are not marked No-Show (AC-022.2, enforced by MOD-09).

**Exception flows**
- E1. No photo provided (EC-15) → **ERR-02** (VAL-12); nothing saved.
- E2. Photo file type / size invalid → **ERR-02** (VAL-12); limits **TBD (OI-22)**.
- E3. Candidate has no interview today, or none in `SCHEDULED` / `NO_SHOW` (EC-04) → **ERR-09 NOT_ELIGIBLE_FOR_CHECK_IN**.
- E4. Candidate already checked in today → **ERR-05 DUPLICATE** (BR-10).
- E5. Request contains a check-in time → rejected with **ERR-02**; server time is always used (FR-021).
- E6. Caller not Receptionist → **ERR-03**.
- E7. Wrong candidate checked in by mistake → undo / correction **TBD (OI-45)**.
- E8. Photo replacement after check-in → **TBD (OI-5)**.

**Postconditions**: one ENT-05 for the candidate today; affected interviews `CHECKED_IN`; EVT-04 raised → MOD-08 notifies each affected interviewer (FR-038); MOD-09 skips No-Show for these interviews; MOD-06 enables Start (FR-025); MOD-10 can compute wait time (FR-044).

---

### REC-WF-03 — View candidate photo
| Item | Detail |
|---|---|
| Trigger | Receptionist opens a checked-in candidate's photo |
| Refs | PERM-19 |

**Main flow**: Receptionist requests the photo (REC-API-03); system returns the image.

Access for TA and Interviewer: **TBD (OI-26)**. Until decided, only the Receptionist role has access.

---

## 5. Validations

| ID | Field / check | Rule | Enforced at | Error |
|---|---|---|---|---|
| VAL-11 | Check-in eligibility | Candidate has ≥ 1 interview on the current date in `SCHEDULED` or `NO_SHOW` | REC-API-02 | ERR-09 |
| VAL-12 | Photo | Mandatory; one image. File types, size limit **TBD (OI-22)** | REC-API-02 | ERR-02 |
| (BR-10) | One check-in per day | No existing ENT-05 for (`candidateId`, today) | REC-API-02 | ERR-05 |
| (FR-021) | Check-in time | Never accepted from client | REC-API-02 | ERR-02 if supplied |

---

## 6. Business Rules

| ID | Rule | Application in this module |
|---|---|---|
| BR-09 | Photo mandatory; check-in time system-generated and not editable | VAL-12; server timestamp; no update endpoint for time |
| BR-10 | One check-in per candidate per day covers all rounds that day | Uniqueness on (`candidateId`, date); bulk status change in REC-WF-02 step 7 |
| BR-11 | Only candidates with an interview that day can be checked in | VAL-11 / ERR-09 |
| BR-17 | No-Show may be reverted by late check-in | REC-WF-02 A2 |
| BR-22 | Single office time zone | "Today" and `checkedInAt` in office time zone |

---

## 7. API Requirements

Conventions per `00-module-index-and-conventions.md` §7. All endpoints: role **RECEPTIONIST** only (others → ERR-03), except where noted for OI-26.

### REC-API-01 — List interviews for reception
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/reception/interviews` |
| Role | RECEPTIONIST |
| FR | FR-018, FR-019 |

Query: `date` (defaults to today; other dates **TBD OI-4**). Search parameters **TBD (OI-43)**; pagination **TBD (OI-33)**.

Response `200`:
```json
{
  "items": [
    {
      "interviewId": "int-5001",
      "candidate": { "candidateId": "cand-1001", "name": "Asha Rao" },
      "interviewer": { "userId": "user-2001" },
      "scheduledDate": "2026-12-20",
      "scheduledStartTime": "10:00",
      "status": "SCHEDULED",
      "candidateCheckedInToday": false,
      "checkInEligible": true
    }
  ],
  "total": 1
}
```
Interviewer display field depends on **OI-31**.

Errors: ERR-01, ERR-03.

### REC-API-02 — Check in candidate
| Item | Value |
|---|---|
| Method & path | `POST /api/v1/reception/check-ins` |
| Role | RECEPTIONIST |
| FR | FR-019, FR-020, FR-021, FR-022, FR-023 |
| Content | Multipart form: `candidateId` (text), `photo` (image file) |

Response `201 Created`:
```json
{
  "checkInId": "chk-7001",
  "candidateId": "cand-1001",
  "checkInDate": "2026-12-20",
  "checkedInAt": "2026-12-20T09:50:12",
  "receptionistId": "user-3001",
  "affectedInterviews": [
    { "interviewId": "int-5001", "scheduledStartTime": "10:00", "previousStatus": "SCHEDULED", "status": "CHECKED_IN" },
    { "interviewId": "int-5002", "scheduledStartTime": "14:00", "previousStatus": "SCHEDULED", "status": "CHECKED_IN" }
  ]
}
```

Not eligible `409` (ERR-09):
```json
{
  "error": {
    "code": "ERR-09",
    "name": "NOT_ELIGIBLE_FOR_CHECK_IN",
    "message": "This candidate has no interview scheduled for today."
  }
}
```

Missing photo `400` (ERR-02):
```json
{
  "error": {
    "code": "ERR-02",
    "name": "VALIDATION_ERROR",
    "message": "A photo is required to check in.",
    "fields": [ { "field": "photo", "rule": "VAL-12", "message": "Photo is mandatory." } ]
  }
}
```

Errors: ERR-01, ERR-02 (VAL-12, client-supplied time), ERR-03, ERR-04 (candidate not found), ERR-05 (already checked in today), ERR-09.

### REC-API-03 — Get check-in photo
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/reception/check-ins/{checkInId}/photo` |
| Role | RECEPTIONIST (TA / INTERVIEWER **TBD OI-26**) |
| FR | FR-020, PERM-19 |

Response `200`: image binary. After retention deletion (MOD-11): `404` ERR-04.

Errors: ERR-01, ERR-03, ERR-04.

### Not provided (by requirement)
| Endpoint | Reason |
|---|---|
| Update / delete check-in time | FR-021, BR-09 |
| Check-in without a scheduled interview | FR-019, BR-11 |
| Check-out | OI-11 |

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-01 AUTH | Session, Receptionist role check |
| Module | MOD-03 CAN | Candidate name |
| Module | MOD-04 SCH | Interviews to list and update |
| Module | MOD-06 EXE | Start requires `CHECKED_IN` (FR-025) |
| Module | MOD-09 NSH | Produces `NO_SHOW` that late check-in reverts; must not mark checked-in candidates |
| Module | MOD-11 RET | Deletes photos after 6 months |
| Event out | EVT-04 CandidateCheckedIn | MOD-08 (FR-038), MOD-09, MOD-10 (FR-044) |
| External | Reception device camera or file system | Photo capture / upload (NFR-07) |

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria (restated)
| ID | Criterion |
|---|---|
| AC-018.1 | The list shows candidate name, interviewer, scheduled start time and status. |
| AC-019.1 | Given a candidate with an interview today, when the Receptionist checks them in, then check-in succeeds. |
| AC-019.2 | Given a candidate with no interview today, no check-in action is available. |
| AC-020.1 | Given no photo, the check-in cannot be submitted. |
| AC-020.2 | Given a camera-captured photo, check-in can be submitted. |
| AC-020.3 | Given an uploaded photo file, check-in can be submitted. |
| AC-021.1 | On check-in, the stored time equals the server time at submission. |
| AC-021.2 | No user can edit the check-in time. |
| AC-022.1 | Given rounds at 10:00 and 14:00, when checked in at 09:50, then both interviews become **Checked-In**. |
| AC-022.2 | The 14:00 interview is not marked No-Show. |
| AC-022.3 | No second check-in is requested for that candidate that day. |
| AC-023.1 | Given an interview auto-marked No-Show, when the Receptionist checks the candidate in, then status becomes **Checked-In**. |

### 9.2 Module-Level Acceptance Criteria
| ID | Given | When | Then | Ref |
|---|---|---|---|---|
| REC-AC-01 | A TA or Interviewer session | It calls REC-API-01 or REC-API-02 | `403` ERR-03; no data changes | PERM-12, PERM-13 |
| REC-AC-02 | A check-in request without `photo` | Submitted | `400` ERR-02, rule VAL-12; no ENT-05 created; statuses unchanged | VAL-12 |
| REC-AC-03 | A candidate with interviews only on other days | REC-API-02 called | `409` ERR-09 | VAL-11, EC-04 |
| REC-AC-04 | A candidate already checked in today | REC-API-02 called again | `409` ERR-05; original `checkedInAt` unchanged | BR-10 |
| REC-AC-05 | A request including a `checkedInAt` value | Submitted | `400` ERR-02; server time is the only source | FR-021 |
| REC-AC-06 | A successful check-in | — | EVT-04 raised once, listing all affected interview ids | FR-022 |
| REC-AC-07 | Candidate has rounds today in `SCHEDULED` and `NO_SHOW` | Checked in | Both become `CHECKED_IN` | FR-022, FR-023 |
| REC-AC-08 | Candidate has a round today already `COMPLETED` and a later one `SCHEDULED` | Checked in (first time today) | Only the `SCHEDULED` round changes | FR-022 |
| REC-AC-09 | REC-API-01 response rows | Candidate is eligible | `checkInEligible: true`; otherwise false and no check-in action shown | AC-019.2 |

---

## 10. Edge Cases

| ID | Scenario | Behaviour in this module |
|---|---|---|
| EC-01 | Arrives within 15 min after start | Normal check-in (status still `SCHEDULED`) |
| EC-02 | Arrives after No-Show | REC-WF-02 A2; `NO_SHOW` → `CHECKED_IN` |
| EC-04 | Walk-in / wrong date | No action shown; API returns ERR-09 |
| EC-12 | Several rounds same day | One check-in; all eligible rounds `CHECKED_IN` |
| EC-14 | Camera unavailable | Upload file (A1) |
| EC-15 | No photo at all | Check-in blocked (ERR-02) |
| REC-EC-01 | Check-in and No-Show job run at the same moment | Either order gives `CHECKED_IN`: if job runs first, late check-in reverts it (FR-023) |
| REC-EC-02 | Wrong candidate checked in | **TBD (OI-45)** |
| REC-EC-03 | Photo blurry / needs retake after check-in | **TBD (OI-5)** |
| REC-EC-04 | Candidate refuses to be photographed | Check-in cannot complete (BR-09); consent policy **TBD (OI-21)** |
| REC-EC-05 | Interview rescheduled to today after candidate already checked in today | **TBD (OI-44)**, see MOD-04 |

---

## 11. Open Items

| ID | Question | Source |
|---|---|---|
| OI-4 | Receptionist list: today only or other dates? | SRS |
| OI-5 | Retake / replace photo after check-in? | SRS |
| OI-6 | Latest time a No-Show candidate can still be checked in | SRS |
| OI-11 | Check-out time required? | SRS |
| OI-21 | Data-protection law and photo consent | SRS |
| OI-22 | Photo file types, size, camera device | SRS |
| OI-26 | Who besides the Receptionist can view the photo? | SRS |
| OI-31 | Display name for users | Conventions |
| OI-33 | Pagination, sorting, search | Conventions |
| OI-44 | Status of an interview rescheduled into a day with existing check-in | MOD-04 |
| **OI-43** | Should the Receptionist be able to search candidates (by name / phone) in the reception list? | New (MOD-05) |
| **OI-45** | Can an erroneous check-in (wrong candidate) be undone, and by whom? | New (MOD-05) |

---

## 12. Traceability Matrix

| FR | Workflow | API | VAL | BR | PERM | Acceptance Criteria |
|---|---|---|---|---|---|---|
| FR-018 | REC-WF-01 | REC-API-01 | — | BR-22 | PERM-12 | AC-018.1, REC-AC-01 |
| FR-019 | REC-WF-02 (E3) | REC-API-01, REC-API-02 | VAL-11 | BR-11 | PERM-13 | AC-019.1, AC-019.2, REC-AC-03, REC-AC-09 |
| FR-020 | REC-WF-02 (A1, E1, E2), REC-WF-03 | REC-API-02, REC-API-03 | VAL-12 | BR-09 | PERM-13, PERM-19 | AC-020.1–020.3, REC-AC-02 |
| FR-021 | REC-WF-02 (step 6, E5) | REC-API-02 | — | BR-09 | PERM-13 | AC-021.1, AC-021.2, REC-AC-05 |
| FR-022 | REC-WF-02 (step 7, A3) | REC-API-02 | — | BR-10 | PERM-13 | AC-022.1–022.3, REC-AC-04, -06, -07, -08 |
| FR-023 | REC-WF-02 (A2) | REC-API-02 | VAL-11 | BR-17 | PERM-13 | AC-023.1, REC-AC-07 |
