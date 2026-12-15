# MOD-03 — Candidate Management (CAN)

| Field | Value |
|---|---|
| Module ID | MOD-03 |
| Code | CAN |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 · conventions in `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Lets TA users create candidate records with the approved fields, blocks duplicate candidates by email or phone, and provides candidate records to scheduling (one candidate can have many interviews).

### 1.2 Actors
| Actor | Interaction |
|---|---|
| TA Team | Creates, searches and views candidates; retrieves resume |
| System | Enforces uniqueness; provides candidate data to MOD-04, MOD-05, MOD-08, MOD-10; data deleted by MOD-11 |

The candidate does not use the system.

### 1.3 In Scope
- Create candidate with name, email, phone, position, resume (FR-006)
- Block duplicates by email or phone (FR-007)
- Multiple interviews per candidate (FR-008)
- Candidate search and selection for scheduling (consumer FR-009)
- Candidate details with interview summary (FR-007 message, FR-008)

### 1.4 Out of Scope (approved)
- Experience / notes fields (D-25) · candidate notifications (D-23) · interview outcome (D-27) · candidate login

### 1.5 Undecided (TBD)
- Edit / delete candidate (OI-3) · resume mandatory / types / size (OI-16) · name / phone format, position list (OI-29) · email case (OI-37) · resume access by roles other than TA (OI-39) · retention effect (OI-15) · search / pagination (OI-33)

### 1.6 SRS References
| Type | IDs |
|---|---|
| FR | FR-006, FR-007, FR-008 (and supports FR-009) |
| BR | BR-04, BR-21 (via MOD-11) |
| VAL | VAL-01, VAL-02, VAL-03, VAL-04, VAL-05 |
| PERM | PERM-04, PERM-05 |
| NFR | NFR-08 (via MOD-11), NFR-14 (pending) |
| EC | EC-13 |
| OI | OI-3, OI-15, OI-16, OI-29, OI-33, OI-37, OI-39 |

---

## 2. Functionality

| # | Feature | Description | FR |
|---|---|---|---|
| F-1 | Create candidate | TA enters name, email, phone, position and uploads resume | FR-006 |
| F-2 | Duplicate block | Creation blocked if email or phone matches an existing candidate; existing record identified | FR-007 |
| F-3 | Search / select candidate | TA finds an existing candidate to schedule an interview | FR-009 (consumer), FR-008 |
| F-4 | View candidate | TA sees candidate details and the list of the candidate's interviews | FR-007, FR-008 |
| F-5 | Retrieve resume | TA downloads / views the uploaded resume | FR-006 |
| F-6 | Edit / delete candidate | **TBD (OI-3)** — not specified | — |

---

## 3. Data

| Entity | Usage | Fields |
|---|---|---|
| ENT-02 Candidate | **Owned** | candidateId, name, email, phone, position, resume, createdBy, createdAt |
| ENT-03 Interview | Read (summary on candidate details) | interviewId, scheduledDate, scheduledStartTime, interviewerId, status |
| ENT-01 User | Read | createdBy (TA) |

Data rules:
- `email` and `phone` are each unique across all candidates (BR-04).
- Only the fields above exist; no experience or notes fields (AC-006.3).
- Personal data and the resume are deleted by MOD-11 after 6 months (FR-046); start point and effect on interview records TBD (OI-15).

---

## 4. Workflows

### CAN-WF-01 — Create candidate
| Item | Detail |
|---|---|
| Trigger | TA opens "Add candidate" and submits |
| Actor | TA |
| Preconditions | TA logged in |
| FR | FR-006, FR-007 |

**Main flow**
1. TA opens the Add-candidate form.
2. Form shows exactly: name, email, phone, position applied for, resume upload (AC-006.3).
3. TA completes the fields, attaches the resume and submits.
4. System checks role is TA (PERM-04).
5. System validates VAL-01 (name), VAL-02 (email format), VAL-03 (phone), VAL-04 (position), VAL-05 (resume — rules TBD OI-16).
6. System checks email against existing candidates (VAL-02 uniqueness).
7. System checks phone against existing candidates (VAL-03 uniqueness).
8. System stores the candidate with `createdBy` = TA and `createdAt` = server time.
9. System confirms creation (AC-006.1); TA can proceed to schedule an interview (MOD-04).

**Alternate / exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| A1 | A mandatory field is missing or invalid | Not created; each failing field shown (ERR-02) (AC-006.2) |
| A2 | Email already exists on a candidate | Not created; message identifies the existing candidate (ERR-05) (AC-007.1) |
| A3 | Phone already exists on a candidate | Not created; message identifies the existing candidate (ERR-05) (AC-007.2) |
| A4 | Email matches candidate X and phone matches candidate Y | Not created; both existing records identified (ERR-05) |
| A5 | Resume missing | Behaviour depends on OI-16 (mandatory or optional) |
| A6 | Resume wrong type / too large | **TBD (OI-16)** — ERR-02 once rules are decided |
| A7 | Non-TA caller | ERR-03 |

**Postconditions:** one new ENT-02 Candidate; no interview is created by this workflow.

---

### CAN-WF-02 — Use existing candidate after duplicate block
| Item | Detail |
|---|---|
| Trigger | CAN-WF-01 ends in A2, A3 or A4 |
| Actor | TA |
| FR | FR-007, FR-008 |

**Main flow**
1. System shows the duplicate message with the existing candidate's identifier, name, email and phone.
2. TA opens the existing candidate (CAN-WF-03).
3. TA schedules a new interview for that candidate in MOD-04 (FR-008).

**Note:** Correcting the existing record's details (e.g. new phone) requires edit, which is **TBD (OI-3)**.

---

### CAN-WF-03 — Search and view candidate
| Item | Detail |
|---|---|
| Trigger | TA searches for a candidate, or selects a candidate while scheduling |
| Actor | TA |
| FR | FR-008, FR-009 (consumer) |

**Main flow**
1. TA enters a search term.
2. System returns matching candidates (fields searched and pagination TBD, OI-33).
3. TA opens a candidate.
4. System returns candidate details and a summary of all the candidate's interviews (date, time, interviewer, status) (AC-008.1).

**Exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| E1 | Candidate not found / already deleted by retention | ERR-04 |
| E2 | Non-TA caller | ERR-03 |

---

### CAN-WF-04 — Retrieve resume
| Item | Detail |
|---|---|
| Trigger | TA selects the resume on the candidate details |
| Actor | TA (other roles TBD, OI-39) |
| FR | FR-006 |

**Main flow**
1. TA requests the resume.
2. System checks role (TA; others TBD OI-39).
3. System returns the file.

**Exception flows:** no resume stored (if optional per OI-16) or deleted by retention → ERR-04.

---

## 5. Validations

| VAL | Field | Rule | Enforced at | Error |
|---|---|---|---|---|
| VAL-01 | name | Mandatory. Max length **TBD (OI-29)** | CAN-WF-01 step 5; CAN-API-01 | ERR-02 |
| VAL-02 | email | Mandatory; valid email format; unique across candidates. Case handling **TBD (OI-37)** | CAN-WF-01 steps 5–6; CAN-API-01 | ERR-02 (missing/format), ERR-05 (duplicate) |
| VAL-03 | phone | Mandatory; unique across candidates. Format / length / normalisation for comparison **TBD (OI-29)** | CAN-WF-01 steps 5, 7; CAN-API-01 | ERR-02, ERR-05 |
| VAL-04 | position | Mandatory. Free text or list **TBD (OI-29)** | CAN-WF-01 step 5; CAN-API-01 | ERR-02 |
| VAL-05 | resume | Mandatory / optional, file types, max size **TBD (OI-16)** | CAN-WF-01 step 5; CAN-API-01 | ERR-02 |

All failing fields are reported in one response (`fields[]` in the error envelope).

---

## 6. Business Rules

| BR | Rule | Application |
|---|---|---|
| BR-04 | A candidate's email and phone must each be unique across candidates | CAN-WF-01 steps 6–7; uniqueness also holds under simultaneous submissions |
| BR-21 | Candidate data and photos are deleted after 6 months | Executed by MOD-11 on ENT-02 data |
| — (D-8 / FR-008) | A candidate can have multiple interviews | No limit on interviews per candidate in this module |

---

## 7. API Requirements

### CAN-API-01 — Create candidate
| Item | Value |
|---|---|
| Method & path | `POST /api/v1/candidates` |
| Role | TA |
| Content type | multipart form (fields + resume file) |
| FR | FR-006, FR-007 |

Request fields:
| Field | Type | Rule |
|---|---|---|
| name | string | VAL-01 |
| email | string | VAL-02 |
| phone | string | VAL-03 |
| position | string | VAL-04 |
| resume | file | VAL-05 (TBD OI-16) |

Response `201`:
```json
{
  "candidateId": "c-3001",
  "name": "Asha Rao",
  "email": "asha.rao@example.com",
  "phone": "+91 98xxxxxx10",
  "position": "Backend Engineer",
  "resume": { "fileName": "asha_rao_cv.pdf" },
  "createdBy": "u-101",
  "createdAt": "2026-12-15T10:20:00"
}
```
Errors: `ERR-01` · `ERR-03` caller not TA · `ERR-02` VAL-01–VAL-05 · `ERR-05` duplicate.

Example `ERR-05`:
```json
{
  "error": {
    "code": "ERR-05", "name": "DUPLICATE",
    "message": "A candidate with this email or phone already exists",
    "fields": [ { "field": "email", "rule": "VAL-02", "message": "Email already used" } ],
    "existing": [ { "candidateId": "c-2988", "name": "Asha Rao", "email": "asha.rao@example.com", "phone": "+91 98xxxxxx10" } ]
  }
}
```

### CAN-API-02 — Search candidates
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/candidates?query={text}` |
| Role | TA |
| FR | FR-009 (candidate selection), FR-008 |

Response `200`:
```json
{
  "items": [ { "candidateId": "c-3001", "name": "Asha Rao", "email": "asha.rao@example.com", "phone": "+91 98xxxxxx10", "position": "Backend Engineer" } ],
  "total": 1
}
```
Searchable fields, sorting and pagination **TBD (OI-33)**.
Errors: `ERR-01` · `ERR-03`.

### CAN-API-03 — Get candidate details
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/candidates/{candidateId}` |
| Role | TA |
| FR | FR-007, FR-008 |

Response `200`:
```json
{
  "candidateId": "c-3001",
  "name": "Asha Rao",
  "email": "asha.rao@example.com",
  "phone": "+91 98xxxxxx10",
  "position": "Backend Engineer",
  "resume": { "fileName": "asha_rao_cv.pdf" },
  "interviews": [
    { "interviewId": "i-501", "scheduledDate": "2026-12-18", "scheduledStartTime": "10:00", "interviewerId": "u-205", "status": "SCHEDULED" },
    { "interviewId": "i-502", "scheduledDate": "2026-12-18", "scheduledStartTime": "14:00", "interviewerId": "u-207", "status": "SCHEDULED" }
  ]
}
```
Errors: `ERR-01` · `ERR-03` · `ERR-04`.

### CAN-API-04 — Get resume
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/candidates/{candidateId}/resume` |
| Role | TA (others **TBD OI-39**) |
| FR | FR-006 |

Response `200`: the resume file.
Errors: `ERR-01` · `ERR-03` · `ERR-04` (no resume / deleted).

### Not specified (TBD)
| Function | OI |
|---|---|
| Edit candidate | OI-3 |
| Delete candidate (manual) | OI-3 |

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Depends on | MOD-01 AUTH | Session, TA role check |
| Depends on | MOD-04 SCH (read) | Interview summary on candidate details |
| Consumed by | MOD-04 Interview Scheduling | Candidate selection (FR-009) |
| Consumed by | MOD-05 Reception & Check-In | Candidate name shown in check-in list; CheckIn linked to candidate |
| Consumed by | MOD-08 Notifications | Candidate name in interviewer notifications (FR-035) |
| Consumed by | MOD-10 Analytics | Position (if filters approved, OI-13) |
| Consumed by | MOD-11 Data Retention | Deletion of candidate data and resume |
| External | File storage for resumes | Storage design TBD (OI-32) |
| Events | None raised | — |

---

## 9. Acceptance Criteria

### 9.1 SRS acceptance criteria
| ID | Criterion |
|---|---|
| AC-006.1 | Given all mandatory fields are valid (VAL-01…VAL-05), when the TA saves, then the candidate is created. |
| AC-006.2 | Given any mandatory field missing or invalid, when the TA saves, then the record is not created and the field error is shown. |
| AC-006.3 | No fields for experience or notes are present. |
| AC-007.1 | Given a candidate with email E exists, when a TA creates a candidate with email E, then creation is blocked with a message identifying the existing record. |
| AC-007.2 | Same as AC-007.1 for phone number. |
| AC-008.1 | Given a candidate with an existing interview, when the TA schedules another interview for them, then both interviews exist for that candidate. |

### 9.2 Module acceptance criteria
| ID | Criterion | Ref |
|---|---|---|
| CAN-AC-01 | Given valid fields, when CAN-API-01 is called by a TA, then `201` is returned with a candidateId and `createdBy` = that TA. | CAN-API-01 |
| CAN-AC-02 | Given name and phone are both missing, when CAN-API-01 is called, then `400 ERR-02` lists both fields. | VAL-01, VAL-03 |
| CAN-AC-03 | Given email `not-an-email`, when CAN-API-01 is called, then `400 ERR-02` with rule VAL-02. | VAL-02 |
| CAN-AC-04 | Given an existing candidate with phone P, when CAN-API-01 is called with phone P and a new email, then `409 ERR-05` and the existing candidate is listed. | AC-007.2 |
| CAN-AC-05 | Given email matches candidate X and phone matches candidate Y, when CAN-API-01 is called, then `409 ERR-05` lists both X and Y. | CAN-WF-01 A4 |
| CAN-AC-06 | Given two TAs submit the same new email at the same time, then exactly one candidate is created and the other request receives `409 ERR-05`. | BR-04 |
| CAN-AC-07 | Given an Interviewer or Receptionist session, when any CAN-API is called, then `403 ERR-03`. | PERM-04 |
| CAN-AC-08 | Given a request including an `experience` or `notes` field, then those fields are not stored or returned. | AC-006.3 |
| CAN-AC-09 | Given a candidate with two interviews, when CAN-API-03 is called, then both interviews appear in `interviews`. | AC-008.1 |
| CAN-AC-10 | Given a candidate deleted by retention, when CAN-API-03 is called, then `404 ERR-04`. | FR-046 |

---

## 10. Edge Cases

| EC | Scenario | Behaviour |
|---|---|---|
| EC-13 | TA adds a candidate whose email or phone already exists | Blocked (ERR-05); existing record identified |
| — | Email matches one candidate and phone matches another | Blocked; both identified (CAN-WF-01 A4) |
| — | Same email in different letter case | **TBD (OI-37)** |
| — | Same phone written in different formats (spaces, country code) | **TBD (OI-29)** |
| — | Returning candidate after their data was deleted by retention | Whether a new record is allowed depends on OI-15 |
| — | Existing candidate's phone has changed | Edit is TBD (OI-3); until then the TA cannot correct it |

---

## 11. Open Items

| OI | Question | Impact |
|---|---|---|
| OI-3 | Can the TA edit or delete a candidate record? | F-6; CAN-WF-02 note |
| OI-15 | Retention start point; effect on interview records | Deleted-candidate behaviour |
| OI-16 | Resume mandatory? file types and size | VAL-05; CAN-WF-01 A5, A6 |
| OI-29 | Name / phone format and length; position free text or list | VAL-01, VAL-03, VAL-04 |
| OI-33 | Search fields, sorting, pagination | CAN-API-02 |
| OI-37 | Is email matching case-insensitive? | VAL-02 |
| OI-39 | Who can view / download the candidate resume (TA only? Interviewer?) | CAN-API-04 |

---

## 12. Traceability Matrix

| FR | Workflows | APIs | VAL | BR | PERM | Acceptance criteria |
|---|---|---|---|---|---|---|
| FR-006 | CAN-WF-01, CAN-WF-04 | CAN-API-01, CAN-API-04 | VAL-01 – VAL-05 | — | PERM-04 | AC-006.1–AC-006.3, CAN-AC-01, -02, -03, -07, -08 |
| FR-007 | CAN-WF-01, CAN-WF-02 | CAN-API-01, CAN-API-03 | VAL-02, VAL-03 | BR-04 | PERM-04 | AC-007.1, AC-007.2, CAN-AC-04, -05, -06 |
| FR-008 | CAN-WF-02, CAN-WF-03 | CAN-API-02, CAN-API-03 | — | — | PERM-04 | AC-008.1, CAN-AC-09 |
| FR-009 (support) | CAN-WF-03 | CAN-API-02 | — | — | PERM-06 | (see MOD-04) |
| FR-046 (support) | — | CAN-API-03 (404 after deletion) | — | BR-21 | — | CAN-AC-10 |
