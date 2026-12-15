# MOD-11 — Data Retention (RET)
# Interview Tracking System — Module Specification

| Field | Value |
|---|---|
| Module ID / Code | MOD-11 / RET |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 §5.11 · Conventions: `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Automatically and permanently deletes candidate personal data and candidate photos 6 months after the retention start point (FR-046, BR-21, NFR-08, D-30). Owns **JOB-04 Retention purge**.

### 1.2 Actors
| Actor | Role |
|---|---|
| System (JOB-04) | Performs all deletion |
| TA, Interviewer, Receptionist | No action in this module. Manual deletion by TA is **TBD (OI-3)** and is not part of this module |

### 1.3 In Scope
- Identifying candidates whose 6-month retention period has passed
- Permanently deleting their personal data (ENT-02) and resume
- Permanently deleting their check-in photos (ENT-05)
- Making deleted data unretrievable through every API

### 1.4 Out of Scope
- Manual deletion of candidates (OI-3)
- Deleting user accounts (ENT-01)
- Retention of any data other than candidate data and photos, unless decided under OI-15

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-046 |
| BR | BR-04, BR-21 |
| NFR | NFR-08, NFR-13 (pending), NFR-16 (pending) |
| OI | OI-15, OI-21, OI-24, OI-60, OI-67, OI-68, OI-69 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| F-1 | Periodic purge job (JOB-04) — frequency TBD (OI-60) | FR-046 |
| F-2 | Select candidates past 6 months from retention start point (start point TBD, OI-15) | FR-046 |
| F-3 | Delete candidate personal data and resume file | FR-046 |
| F-4 | Delete check-in photo files | FR-046 |
| F-5 | Ensure deleted data cannot be retrieved by any API (ERR-04) | AC-046.1 |
| F-6 | Handle interview / check-in records that referenced the candidate (TBD, OI-15) | FR-046 |

---

## 3. Data

### 3.1 Data Deleted (approved)
| Entity | Fields / files deleted | Ref |
|---|---|---|
| ENT-02 Candidate | name, email, phone, position, resume file | FR-046, D-30 |
| ENT-05 CheckIn | photo file | FR-046, D-30 |

### 3.2 Data Whose Treatment Is TBD
| Entity | Question | OI |
|---|---|---|
| ENT-02 Candidate | Delete the whole record, or keep an anonymised record (identifier only) | OI-15 |
| ENT-03 Interview | Delete, keep with candidate link removed, or keep as is | OI-15 |
| ENT-04 Extension | Follows ENT-03 decision | OI-15 |
| ENT-05 CheckIn | Keep `checkedInAt` (used for wait time, FR-044) without photo, or delete the record | OI-15 |
| ENT-06 NotificationLog | Notifications may contain the candidate name (FR-035). Include in deletion? | OI-67 |
| Backups | Is deletion required in backups, and by when? | OI-68 (with OI-24) |

### 3.3 Retention Start Point
6 months counted from: **TBD (OI-15)** — e.g. candidate creation date, last interview date, or last check-in date. ENT-02 `createdAt` is the only date currently defined on the candidate.

---

## 4. Workflows

### RET-WF-01 — Scheduled Retention Purge (JOB-04)
| Item | Detail |
|---|---|
| Trigger | JOB-04 run (frequency TBD, OI-60) |
| Preconditions | Retention start point defined (OI-15) |
| Main flow | 1. Job starts. 2. System selects candidates where `retentionStart + 6 months ≤ now` (office time zone, BR-22). 3. For each selected candidate: 3a. Delete resume file. 3b. Delete photo file of every CheckIn for that candidate. 3c. Delete personal fields of ENT-02 (name, email, phone, position). 3d. Apply the OI-15 decision to linked Interview, Extension and CheckIn records. 4. Record the run (count processed / failed). 5. Job ends. |
| Alternate A1 — none eligible | 2a. No candidates selected → job ends with count 0. |
| Alternate A2 — candidate has upcoming or unfinished interview | 2b. Behaviour **TBD (OI-69)**: purge anyway, skip until interviews are finished, or other. |
| Exception E1 — partial failure for one candidate | 3x. If any step fails for a candidate, that candidate is not reported as purged and is selected again on the next run. Other candidates continue. Required so that NFR-08 "permanently deleted" is eventually met. |
| Exception E2 — job does not run | Missed candidates are picked up at the next run because selection is by date, not by run. |
| Postconditions | Selected candidates' personal data and photos are not retrievable (AC-046.1). |
| Events raised | None defined. |

### RET-WF-02 — Access After Deletion
| Item | Detail |
|---|---|
| Trigger | Any user requests a deleted candidate, resume, or photo via any module API |
| Main flow | 1. Request received. 2. Data no longer exists → ERR-04 NOT_FOUND. |
| Alternate A1 — interview list showing a purged candidate | Display depends on OI-15 (e.g. interview hidden, or shown without candidate details). |
| Postconditions | No personal data returned. |

### RET-WF-03 — Re-adding a Purged Candidate
| Item | Detail |
|---|---|
| Trigger | TA creates a candidate with the email / phone of a purged candidate |
| Main flow | 1. MOD-03 duplicate check (BR-04, VAL-02, VAL-03) runs against existing candidates. 2. Purged personal data no longer exists, so no duplicate is found. 3. Candidate is created as new. |
| Note | Consequence of deletion, not a new rule. |

---

## 5. Validations

No SRS VAL-xx rule applies (module accepts no user input). Job-level checks:

| Check | Behaviour |
|---|---|
| Candidate eligible only when `retentionStart + 6 months ≤ now` | Candidates not yet due are never deleted |
| A candidate is reported purged only if all its deletion steps succeed | Otherwise retried next run (RET-WF-01 E1) |

---

## 6. Business Rules Applied

| BR | How it applies |
|---|---|
| BR-21 | Candidate data and photos deleted after 6 months |
| BR-04 | Uniqueness check applies to existing candidates only, so purged email/phone can be reused (RET-WF-03) |
| BR-22 | 6-month calculation uses the office time zone |

---

## 7. API Requirements

**No user-facing API.** Retention is performed only by JOB-04; no role can trigger, configure or view it through an endpoint (no such permission exists in SRS §3.1).

### RET-API-01 — Effect on other modules' APIs
| Item | Detail |
|---|---|
| Requirement | Every endpoint in MOD-03, MOD-04, MOD-05, MOD-06, MOD-10 that returns candidate data shall return **ERR-04 NOT_FOUND** for a purged candidate, resume or photo, and shall never return purged personal fields. |
| FR | FR-046, AC-046.1 |

Example — request for a purged candidate's photo:
```json
{
  "error": {
    "code": "ERR-04",
    "name": "NOT_FOUND",
    "message": "The requested resource does not exist."
  }
}
```

### RET-API-02 — JOB-04 internal interface (non-HTTP)
| Item | Detail |
|---|---|
| Input | Current time; retention start point rule (OI-15); 6-month period (BR-21) |
| Output (run record) | `{ "runAt": "2026-12-15T02:00:00", "eligible": 12, "purged": 12, "failed": 0 }` |
| Who can read the run record | **TBD (OI-60)** — no role currently has this permission |

---

## 8. Dependencies

| Type | Item | Why |
|---|---|---|
| Module | MOD-03 CAN | Owns ENT-02 Candidate and resume |
| Module | MOD-05 REC | Owns ENT-05 CheckIn and photo |
| Module | MOD-04 SCH / MOD-06 EXE / MOD-07 OVT | Own ENT-03 / ENT-04 referencing the candidate (OI-15) |
| Module | MOD-08 NOT | NotificationLog may hold candidate name (OI-67) |
| Module | MOD-10 ANL | Historic figures may change after deletion (OI-15) |
| Job | JOB-04 | Owned here |
| NFR | NFR-08 | Permanent deletion |
| NFR | NFR-13, NFR-16 | Data-protection law and backups (pending OI-21, OI-24) |

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria
| ID | Criterion |
|---|---|
| AC-046.1 | Given a candidate whose retention period has passed, the candidate's personal data and photo are no longer retrievable. |

### 9.2 Module Acceptance Criteria
| ID | Criterion | Ref |
|---|---|---|
| RET-AC-01 | Given a candidate whose retention start + 6 months is before the job run, when JOB-04 runs, then name, email, phone, position and resume are deleted. | RET-WF-01 |
| RET-AC-02 | Given the same candidate has check-ins with photos, when JOB-04 runs, then every photo file is deleted. | RET-WF-01 |
| RET-AC-03 | Given a candidate whose retention start + 6 months is after the job run, when JOB-04 runs, then none of its data is deleted. | §5 |
| RET-AC-04 | Given a purged candidate, when any user requests the candidate, resume or photo through any API, then ERR-04 is returned and no personal field is included. | RET-API-01 |
| RET-AC-05 | Given deletion of one candidate fails, when JOB-04 completes, then other eligible candidates are still purged and the failed one is purged on a later run. | RET-WF-01 E1 |
| RET-AC-06 | Given JOB-04 did not run on its scheduled time, when it next runs, then all candidates that became due in between are purged. | RET-WF-01 E2 |
| RET-AC-07 | Given a candidate was purged, when a TA creates a candidate with the same email or phone, then it is not blocked as a duplicate. | RET-WF-03, BR-04 |
| RET-AC-08 | No API endpoint allows any role to trigger, configure or bypass retention. | RET-API-01 |

---

## 10. Edge Cases

| ID | Scenario | Behaviour | Ref |
|---|---|---|---|
| RET-EC-01 | Candidate due for deletion has a future or in-progress interview | TBD | OI-69 |
| RET-EC-02 | Candidate due for deletion appears in analytics periods | Effect TBD | OI-15 |
| RET-EC-03 | Interviewer's notification emails already sent contain candidate name | Sent emails cannot be recalled; log treatment TBD | OI-67 |
| RET-EC-04 | Data exists in backups | TBD | OI-68, OI-24 |
| RET-EC-05 | Purged candidate returns and is re-added | Allowed as new candidate | RET-WF-03 |
| RET-EC-06 | Job fails mid-way | Retried next run | RET-WF-01 E1 |

---

## 11. Open Items

| ID | Question | Status |
|---|---|---|
| OI-3 | Can TA delete a candidate manually? | From SRS |
| OI-15 | Retention start point; effect on interview, check-in records and analytics | From SRS |
| OI-21 | Applicable data-protection law | From SRS |
| OI-24 | Backup and recovery | From SRS |
| **OI-60** | Retention purge job frequency (and who, if anyone, can view the job run record) | **New** |
| **OI-67** | Do notification logs that contain the candidate's name fall under the 6-month deletion? | **New** |
| **OI-68** | Must candidate data and photos also be deleted from backups, and within what time? | **New** |
| **OI-69** | What happens if a candidate reaches the 6-month point while having an upcoming or unfinished interview? | **New** |

---

## 12. Traceability Matrix

| FR / NFR | Workflows | APIs | BR | AC |
|---|---|---|---|---|
| FR-046 | RET-WF-01, RET-WF-02 | RET-API-01, RET-API-02 | BR-21, BR-22 | AC-046.1, RET-AC-01 – RET-AC-06, RET-AC-08 |
| NFR-08 | RET-WF-01 (E1, E2) | RET-API-01 | BR-21 | RET-AC-01, RET-AC-02, RET-AC-05, RET-AC-06 |
| BR-04 (consequence) | RET-WF-03 | — | BR-04 | RET-AC-07 |
