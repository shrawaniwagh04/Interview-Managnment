# Software Requirements Specification (SRS)
# Interview Tracking System

| Field | Value |
|---|---|
| Document | Software Requirements Specification |
| Product | Interview Tracking System |
| Version | 1.0 (Draft for sign-off) |
| Date | 2026-12-15 |
| Source | `requirement.md` v0.2 — approved decisions D-1 to D-35 |
| Status | Approved requirements only. Undecided items are marked **TBD** and tracked in Section 11. |

---

## Table of Contents
1. Introduction
2. Overall Description
3. User Roles & Permissions
4. Interview Status Model
5. Functional Requirements (FR) with Acceptance Criteria
6. Business Rules (BR)
7. Validations (VAL)
8. Non-Functional Requirements (NFR)
9. Edge Cases (EC)
10. Traceability Matrix
11. Open Items (TBD)
12. Sign-off

---

## 1. Introduction

### 1.1 Purpose
This document specifies the software requirements for the Interview Tracking System. It is the reference for design, development, testing and acceptance. **No implementation is covered here.**

### 1.2 Scope
The system manages in-person interviews at a single office:
- The **TA Team** manages user accounts, candidates and interview schedules, and views analytics.
- The **Receptionist** checks candidates in with a mandatory photo.
- The **Interviewer** starts and ends interviews, receives overtime alerts, and may extend an interview at most twice.

### 1.3 Out of Scope (approved)
Admin / TA Manager roles; SSO; multi-role users; virtual or hybrid interviews; panel interviews; meeting room / location management; interview cancellation; change history; interview outcome or feedback; candidate notifications; walk-in check-in; analytics export; multiple offices or time zones; candidate experience / notes fields.

### 1.4 Definitions

| Term | Definition |
|---|---|
| TA | Talent Acquisition team member |
| Candidate | Person being interviewed; does not use the system |
| Interview | One scheduled session (round) between one candidate and one interviewer |
| Round | One of possibly several interviews for the same candidate |
| Planned end time | Actual start time + planned duration |
| Current end time | Planned end time + sum of approved extensions |
| Overtime | An In-Progress interview whose current end time has passed |
| Extension | Additional 10, 15 or 30 minutes added by the interviewer |
| Check-in | Receptionist's record of a candidate's arrival, with photo and system time |
| No-Show | Status set automatically when no check-in exists 15 minutes after scheduled start |
| Auto-Closed | Status set when an In-Progress interview is not ended by end of day |
| TBD | Not yet decided by the stakeholder; see Section 11 |

### 1.5 Conventions
- **FR-xxx** Functional Requirement · **BR-xx** Business Rule · **VAL-xx** Validation · **NFR-xx** Non-Functional Requirement · **EC-xx** Edge Case · **AC-xxx.n** Acceptance Criterion for FR-xxx · **OI-xx** Open Item · **D-xx** approved decision in `requirement.md` §9.
- "Shall" denotes a mandatory requirement.

---

## 2. Overall Description

### 2.1 Product Perspective
A standalone, web-based application used internally at one office. Not integrated with any ATS, HRMS, calendar or SSO provider (none were requested).

### 2.2 User Classes

| Role | Description | Count |
|---|---|---|
| TA Team | Schedules interviews, manages users and settings, views analytics | TBD (OI-18) |
| Interviewer | Conducts interviews | TBD (OI-18) |
| Receptionist | Checks candidates in at the front desk | TBD (OI-18) |

### 2.3 Operating Environment
- Web browser access. Supported browsers and devices: **TBD (OI-20)**.
- Reception device must support camera capture **or** file upload (D-15).
- Interviewer device/browser must support browser push notifications (D-13).
- One office, one time zone (D-35).

### 2.4 External Dependencies
| ID | Dependency | Purpose |
|---|---|---|
| DEP-1 | Email delivery service | Interviewer notifications and alerts (D-13, D-23) |
| DEP-2 | Browser push notification support | Interviewer notifications and alerts (D-13) |

### 2.5 Constraints
- In-person interviews only (D-7).
- Email + password authentication only (D-2).
- Exactly three roles; one role per user (D-1, D-4).
- Candidate data and photos deleted after 6 months (D-30).

---

## 3. User Roles & Permissions

### 3.1 Permission Matrix

| ID | Permission | TA Team | Interviewer | Receptionist |
|---|---|:-:|:-:|:-:|
| PERM-01 | Log in | ✅ | ✅ | ✅ |
| PERM-02 | Create user accounts (any role) | ✅ | ❌ | ❌ |
| PERM-03 | Manage system settings (scope TBD, OI-2) | ✅ | ❌ | ❌ |
| PERM-04 | Create candidate | ✅ | ❌ | ❌ |
| PERM-05 | Edit / delete candidate | TBD (OI-3) | ❌ | ❌ |
| PERM-06 | Schedule interview | ✅ | ❌ | ❌ |
| PERM-07 | Reschedule interview | ✅ | ❌ | ❌ |
| PERM-08 | Change interviewer | ✅ | ❌ | ❌ |
| PERM-09 | Cancel interview | ❌ | ❌ | ❌ |
| PERM-10 | View all interviews | ✅ | ❌ | ❌ |
| PERM-11 | View own assigned interviews | — | ✅ | — |
| PERM-12 | View scheduled interviews for check-in (date range TBD, OI-4) | ❌ | ❌ | ✅ |
| PERM-13 | Check in candidate (with photo) | ❌ | ❌ | ✅ |
| PERM-14 | Start / end own interview | ❌ | ✅ | ❌ |
| PERM-15 | Extend own interview | ❌ | ✅ | ❌ |
| PERM-16 | Receive notifications & overtime alerts | ❌ | ✅ | ❌ |
| PERM-17 | View dashboard, analytics, TA-wise statistics (all TAs) | ✅ | ❌ | ❌ |
| PERM-18 | Export analytics | ❌ | ❌ | ❌ |
| PERM-19 | View candidate photo | TBD (OI-26) | TBD (OI-26) | ✅ |

---

## 4. Interview Status Model

### 4.1 Statuses

| Status | Meaning |
|---|---|
| Scheduled | Created or rescheduled; candidate not yet checked in |
| Checked-In | Candidate checked in for the day; interview not started |
| In Progress | Started by interviewer. **Overtime** is a condition of this status when current end time has passed |
| Completed | Ended by the interviewer |
| No-Show | No check-in 15 minutes after scheduled start |
| Auto-Closed | Not ended by interviewer by end of day; flagged |

### 4.2 Allowed Transitions

| # | From | To | Trigger | Actor |
|---|---|---|---|---|
| T-1 | Scheduled | Checked-In | Candidate checked in | Receptionist |
| T-2 | Scheduled | No-Show | 15 min after scheduled start, no check-in | System |
| T-3 | No-Show | Checked-In | Late check-in | Receptionist |
| T-4 | No-Show | Scheduled | Reschedule | TA |
| T-5 | Scheduled | Scheduled | Reschedule / change interviewer | TA |
| T-6 | Checked-In | In Progress | Start | Interviewer |
| T-7 | In Progress | Completed | End | Interviewer |
| T-8 | In Progress | Auto-Closed | End of day reached (time TBD, OI-8) | System |

Reschedule / reassignment of Checked-In or In-Progress interviews: **TBD (OI-7)**.

```
 Scheduled ──T1──► Checked-In ──T6──► In Progress ──T7──► Completed
   │  ▲  ▲               ▲               │
   │  │  └─T5 (self)     │               └──T8──► Auto-Closed
   │  └────T4────┐      T3
   └────T2────► No-Show ─┘
```

---

## 5. Functional Requirements

Each FR lists its approved source decision (D-xx) and acceptance criteria (AC) in Given / When / Then form.

### 5.1 Authentication & User Management

#### FR-001 — Email and password login
All users shall log in with email and password. *(D-2)*
- **AC-001.1** Given an active account, when valid email and password are entered, then the user is logged in and lands on their role's home screen.
- **AC-001.2** Given invalid credentials, when login is attempted, then access is denied and an error is shown.
- **AC-001.3** Given no authenticated session, when any page is requested, then the user is redirected to login.
- **AC-001.4** No SSO option is shown on the login screen.

#### FR-002 — Role-based access
The system shall restrict every screen and action to the permissions in Section 3.1. *(D-1, D-3, D-6)*
- **AC-002.1** Given a user of role R, when they attempt an action not permitted to R, then the action is refused and no data changes.
- **AC-002.2** Given an Interviewer, when they request an interview not assigned to them, then access is refused.
- **AC-002.3** Given an Interviewer or Receptionist, when they request the dashboard or analytics, then access is refused.

#### FR-003 — TA creates user accounts
A TA user shall create accounts for TA, Interviewer and Receptionist users. There is no self sign-up. *(D-5)*
- **AC-003.1** Given a TA, when they create an account with email, password and role, then the new user can log in.
- **AC-003.2** The login screen offers no sign-up option.
- **AC-003.3** Given an Interviewer or Receptionist, the account-creation function is not available.

#### FR-004 — Single role per user
Each user account shall have exactly one role. *(D-4)*
- **AC-004.1** When creating an account, exactly one role must be selected; zero or multiple roles are rejected.

### 5.2 System Settings

#### FR-005 — TA manages settings
TA users shall manage system settings. *(D-5)* The list of editable settings is **TBD (OI-2)**. Until OI-2 is resolved, the values in BR-05, BR-13, BR-15 and BR-16 are fixed.
- **AC-005.1** Only TA users can open the settings area.

### 5.3 Candidate Management

#### FR-006 — Create candidate
A TA shall create a candidate with: name, email, phone, position applied for, and resume upload. *(D-25)*
- **AC-006.1** Given all mandatory fields are valid (VAL-01…VAL-05), when the TA saves, then the candidate is created.
- **AC-006.2** Given any mandatory field missing or invalid, when the TA saves, then the record is not created and the field error is shown.
- **AC-006.3** No fields for experience or notes are present.

#### FR-007 — Block duplicate candidates
The system shall block creation of a candidate whose email or phone already exists. *(D-31)*
- **AC-007.1** Given a candidate with email E exists, when a TA creates a candidate with email E, then creation is blocked with a message identifying the existing record.
- **AC-007.2** Same as AC-007.1 for phone number.

#### FR-008 — Multiple rounds per candidate
A candidate shall be able to have more than one interview. *(D-8)*
- **AC-008.1** Given a candidate with an existing interview, when the TA schedules another interview for them, then both interviews exist for that candidate.

### 5.4 Interview Scheduling

#### FR-009 — Schedule interview
A TA shall schedule an interview by selecting an existing candidate, one interviewer, a date, a start time and a planned duration. *(D-8, D-18)*
- **AC-009.1** Given valid inputs (VAL-06…VAL-09), when saved, then an interview is created with status **Scheduled**.
- **AC-009.2** Only one interviewer can be selected.
- **AC-009.3** No room / location or meeting-link field is present. *(D-20)*

#### FR-010 — Planned duration options
Planned duration shall be selected from 30, 45 or 60 minutes. *(D-18)*
- **AC-010.1** The duration control offers exactly 30, 45, 60 minutes.

#### FR-011 — Interviewer double-booking warning
When the selected interviewer has an overlapping interview, the system shall warn the TA but allow saving. *(D-19)*
- **AC-011.1** Given interviewer X has an interview 10:00–11:00, when a TA schedules X for 10:30, then a warning naming the conflicting interview is shown.
- **AC-011.2** When the TA confirms, then the interview is saved.

#### FR-012 — Reschedule interview
A TA shall change the date and/or start time of an interview. *(D-21)*
- **AC-012.1** Given a Scheduled interview, when the TA saves a new date/time, then the interview shows the new date/time and status remains **Scheduled**.
- **AC-012.2** The previous date/time is not retained as history. *(D-21)*
- **AC-012.3** The reschedule is counted for analytics (counting method TBD, OI-12).

#### FR-013 — Change interviewer
A TA shall reassign an interview to a different interviewer. *(D-21)*
- **AC-013.1** Given a Scheduled interview with interviewer A, when the TA selects interviewer B, then the interview is assigned to B and is no longer visible to A.
- **AC-013.2** FR-011 applies to interviewer B.

#### FR-014 — Reschedule a No-Show
A TA shall reschedule an interview in **No-Show** status; on save it returns to **Scheduled**. *(D-33)*
- **AC-014.1** Given a No-Show interview, when the TA saves a new date/time, then status becomes **Scheduled**.

#### FR-015 — No cancellation
The system shall not provide any function to cancel an interview. *(D-21)*
- **AC-015.1** No cancel action exists for any role.

#### FR-016 — Record scheduling TA
The system shall record the TA user who scheduled each interview, for TA-wise statistics. *(D-6)*
- **AC-016.1** Given TA T schedules an interview, then the interview is attributed to T in TA-wise statistics.
- Attribution when a different TA reschedules: **TBD (OI-27)**.

#### FR-017 — TA views all interviews
A TA shall view all interviews. *(D-6)*
- **AC-017.1** Given interviews created by any TA, when a TA opens the interview list, then all interviews are listed.

### 5.5 Reception & Check-In

#### FR-018 — Receptionist interview list
The Receptionist shall view scheduled interviews for check-in. *(Brief)* Date range shown: **TBD (OI-4)**.
- **AC-018.1** The list shows candidate name, interviewer, scheduled start time and status.

#### FR-019 — Check in scheduled candidates only
The Receptionist shall check in only a candidate with an interview on the current day. *(D-24)*
- **AC-019.1** Given a candidate with an interview today, when the Receptionist checks them in, then check-in succeeds.
- **AC-019.2** Given a candidate with no interview today, no check-in action is available.

#### FR-020 — Mandatory candidate photo
Check-in shall require a photo captured by camera or uploaded as a file. *(D-15)*
- **AC-020.1** Given no photo, the check-in cannot be submitted.
- **AC-020.2** Given a camera-captured photo, check-in can be submitted.
- **AC-020.3** Given an uploaded photo file, check-in can be submitted.
- Replacing the photo after check-in: **TBD (OI-5)**.

#### FR-021 — System-recorded check-in time
Check-in time shall be recorded automatically by the system and shall not be editable. *(D-16)*
- **AC-021.1** On check-in, the stored time equals the server time at submission.
- **AC-021.2** No user can edit the check-in time.

#### FR-022 — One check-in per candidate per day
A single check-in shall apply to all of the candidate's interviews on that day. *(D-17)*
- **AC-022.1** Given a candidate with rounds at 10:00 and 14:00, when checked in at 09:50, then both interviews become **Checked-In**.
- **AC-022.2** The 14:00 interview is not marked No-Show (BR-10).
- **AC-022.3** No second check-in is requested for that candidate that day.

#### FR-023 — Late check-in after No-Show
The Receptionist shall be able to check in a candidate whose interview is **No-Show**; status changes to **Checked-In**. *(D-32)* Latest time this is allowed: **TBD (OI-6)**.
- **AC-023.1** Given an interview auto-marked No-Show, when the Receptionist checks the candidate in, then status becomes **Checked-In**.

### 5.6 Interview Execution

#### FR-024 — Interviewer views own interviews
An Interviewer shall view only interviews assigned to them. *(D-3)*
- **AC-024.1** The Interviewer's list contains only their assigned interviews.

#### FR-025 — Start interview (manual, check-in required)
The Interviewer shall start an interview manually, only when the candidate is **Checked-In**. *(D-9, D-14)*
- **AC-025.1** Given status **Checked-In**, when the Interviewer clicks Start, then status becomes **In Progress** and the actual start time is recorded.
- **AC-025.2** Given status **Scheduled** or **No-Show**, the Start action is unavailable.

#### FR-026 — Early start
The Interviewer shall be able to start before the scheduled start time if the candidate is checked in. *(D-34)*
- **AC-026.1** Given a 10:00 interview, Checked-In at 09:40, when the Interviewer starts at 09:45, then the interview starts and planned end time is 09:45 + duration.

#### FR-027 — End interview (manual)
The Interviewer shall end an In-Progress interview manually. *(D-9)*
- **AC-027.1** Given status **In Progress**, when the Interviewer clicks End, then status becomes **Completed**, actual end time is recorded and all pending alerts for it stop.

#### FR-028 — Auto-close at end of day
An interview still **In Progress** at end of day shall be set to **Auto-Closed** and flagged. *(D-26)* "End of day" time: **TBD (OI-8)**.
- **AC-028.1** Given an In-Progress interview at end of day, then status becomes **Auto-Closed**, the interview is flagged, and alerts stop.
- **AC-028.2** Auto-Closed interviews are distinguishable in the TA interview list and analytics.

### 5.7 Overtime Alerts & Extensions

#### FR-029 — Alert at planned end time
The system shall send one alert to the Interviewer when an In-Progress interview reaches its planned end time. *(D-12)*
- **AC-029.1** Given an interview started 10:00 with 45 min, not ended, then exactly one alert is sent at 10:45.
- **AC-029.2** Given the interview ends before 10:45, no alert is sent.
- **AC-029.3** No repeat alert is sent before an extension or before the 2nd extension expires.

#### FR-030 — Extend interview
The Interviewer shall extend an In-Progress interview by choosing 10, 15 or 30 minutes. *(D-10)* Whether extension is allowed before planned end time: **TBD (OI-10)**.
- **AC-030.1** The extension control offers exactly 10, 15, 30 minutes.
- **AC-030.2** Given current end time 10:45, when the Interviewer extends by 15, then current end time becomes 11:00.

#### FR-031 — Maximum two extensions
An interview shall be extended no more than two times. *(Brief)*
- **AC-031.1** Given 0 or 1 extensions used, the Extend action is available.
- **AC-031.2** Given 2 extensions used, the Extend action is unavailable, and any attempt is refused.
- **AC-031.3** The number of extensions used is visible to the Interviewer.

#### FR-032 — Alert at each extension end
The system shall send one alert when the 1st extension ends and one when the 2nd extension ends. *(D-12)*
- **AC-032.1** Given one 10-min extension to 10:55, then exactly one alert is sent at 10:55.

#### FR-033 — Repeating alert after 2nd extension
After the 2nd extension expires, the system shall alert the Interviewer every 10 minutes until the interview is ended or auto-closed. *(D-11)*
- **AC-033.1** Given the 2nd extension ends at 11:30 and the interview is not ended, then alerts are sent at 11:30, 11:40, 11:50, … 
- **AC-033.2** When the Interviewer ends the interview at 11:45, then no alert is sent at 11:50 or later.

#### FR-034 — Alert recipients and channels
Overtime alerts shall be sent only to the assigned Interviewer, by email and browser push. *(D-11, D-13)*
- **AC-034.1** Each alert is delivered by both email and browser push.
- **AC-034.2** No alert is sent to TA, Receptionist or candidate.

### 5.8 Notifications

All notifications go to the Interviewer by email and browser push. *(D-13, D-23)*

#### FR-035 — Interview scheduled notification
- **AC-035.1** When an interview is scheduled for Interviewer X, X receives a notification with candidate name, date, time and duration.

#### FR-036 — Interview rescheduled notification
- **AC-036.1** When X's interview is rescheduled, X receives a notification with the new date and time.

#### FR-037 — Interviewer changed notification
- **AC-037.1** When an interview is reassigned from A to B, B receives an assignment notification.
- **AC-037.2** A receives a notification that the interview is no longer assigned to them.

#### FR-038 — Candidate arrived notification
- **AC-038.1** When a candidate is checked in, the Interviewer of each of that candidate's interviews that day is notified.

#### FR-039 — No candidate notifications
The system shall not send any notification to candidates. *(D-23)*
- **AC-039.1** No email or message is sent to a candidate address by any action.

### 5.9 No-Show Handling

#### FR-040 — Automatic No-Show
The system shall set an interview to **No-Show** when the candidate has not checked in by 15 minutes after the scheduled start time. *(D-22)*
- **AC-040.1** Given a 10:00 interview with no check-in, at 10:15 status becomes **No-Show**.
- **AC-040.2** Given check-in at 10:14, status does not become No-Show.
- **AC-040.3** Given the candidate already checked in earlier that day for another round, the interview is not marked No-Show.

### 5.10 Dashboard, Analytics & TA-wise Statistics

All items visible to TA users only; each TA sees data for all TAs. *(D-6)* Metric set per D-28 is pending confirmation **(OI-1)**. Periods and filters: **TBD (OI-13)**. Dashboard widgets: **TBD (OI-14)**.

#### FR-041 — Interviews scheduled count
Number of interviews scheduled, per TA and per period.
- **AC-041.1** Given TA T scheduled N interviews in a period, T's count shows N for that period.

#### FR-042 — Status breakdown
Counts of Completed, No-Show, Auto-Closed interviews, and reschedules.
- **AC-042.1** Counts match the number of interviews in each status for the selected scope.

#### FR-043 — Overtime & extension usage
Number of interviews that ran into overtime, and distribution of extensions used (0 / 1 / 2).
- **AC-043.1** An interview with 2 extensions is counted under "2 extensions".

#### FR-044 — Candidate wait time
Wait time = actual start time − check-in time.
- **AC-044.1** Given check-in 09:50 and start 10:05, wait time is 15 minutes.
- For multiple rounds on one day, which round's start is used: **TBD (OI-28)**.

#### FR-045 — No export
Analytics shall be on-screen only. *(D-29)*
- **AC-045.1** No export or download action is available.

### 5.11 Data Retention

#### FR-046 — Automatic deletion after 6 months
Candidate data and photos shall be deleted automatically after 6 months. *(D-30)* Start point of the 6 months and effect on interview records / analytics: **TBD (OI-15)**.
- **AC-046.1** Given a candidate whose retention period has passed, the candidate's personal data and photo are no longer retrievable.

---

## 6. Business Rules

| ID | Rule | Source |
|---|---|---|
| BR-01 | Exactly three roles exist: TA Team, Interviewer, Receptionist. | D-1 |
| BR-02 | Each user has exactly one role. | D-4 |
| BR-03 | Only TA users create user accounts and manage settings. | D-5 |
| BR-04 | A candidate's email and phone must each be unique across candidates. | D-31 |
| BR-05 | Planned duration is one of 30, 45, 60 minutes. | D-18 |
| BR-06 | Each interview has exactly one interviewer. | D-8 |
| BR-07 | Interviewer double-booking produces a warning, not a block. | D-19 |
| BR-08 | Interviews cannot be cancelled; only rescheduled or reassigned. | D-21 |
| BR-09 | A photo is mandatory for check-in; check-in time is system-generated and not editable. | D-15, D-16 |
| BR-10 | One check-in per candidate per day covers all of that candidate's interviews that day. | D-17 |
| BR-11 | Only candidates with an interview that day can be checked in. | D-24 |
| BR-12 | An interview can be started only when Checked-In, and may start before scheduled time. | D-14, D-34 |
| BR-13 | Each extension is 10, 15 or 30 minutes; at most 2 extensions per interview; only by the assigned interviewer. | Brief, D-10 |
| BR-14 | One alert at planned end, one at 1st extension end, one at 2nd extension end. | D-12 |
| BR-15 | After the 2nd extension expires, alerts repeat every 10 minutes until ended or auto-closed. | D-11 |
| BR-16 | No check-in 15 minutes after scheduled start → No-Show. | D-22 |
| BR-17 | A No-Show may be reverted by late check-in, or rescheduled by a TA. | D-32, D-33 |
| BR-18 | An In-Progress interview not ended by end of day is Auto-Closed and flagged. | D-26 |
| BR-19 | Alerts and notifications go to the Interviewer only, by email and browser push. | D-13, D-23 |
| BR-20 | Dashboard and analytics are visible to TA users only; every TA sees all TAs' statistics. | D-6 |
| BR-21 | Candidate data and photos are deleted after 6 months. | D-30 |
| BR-22 | All times use the single office time zone. | D-35 |

---

## 7. Validations

| ID | Field / Action | Rule | Error behaviour | Ref |
|---|---|---|---|---|
| VAL-01 | Candidate name | Mandatory. Max length **TBD (OI-29)** | Block save; field error | FR-006 |
| VAL-02 | Candidate email | Mandatory; valid email format; unique | Block save; field error / duplicate message | FR-006, FR-007 |
| VAL-03 | Candidate phone | Mandatory; unique. Format/length **TBD (OI-29)** | Block save; field error / duplicate message | FR-006, FR-007 |
| VAL-04 | Position applied for | Mandatory. Free text or list **TBD (OI-29)** | Block save | FR-006 |
| VAL-05 | Resume | Mandatory/optional, file types, max size **TBD (OI-16)** | Block save | FR-006 |
| VAL-06 | Interview candidate | Mandatory; must be an existing candidate | Block save | FR-009 |
| VAL-07 | Interview interviewer | Mandatory; exactly one; must be a user with Interviewer role | Block save | FR-009 |
| VAL-08 | Interview date & start time | Mandatory. Past date/time allowed? **TBD (OI-25)** | Block save | FR-009, FR-012 |
| VAL-09 | Planned duration | Mandatory; ∈ {30, 45, 60} | Block save | FR-010 |
| VAL-10 | Interviewer overlap | Overlap with another interview of same interviewer | Warning; save allowed on confirm | FR-011 |
| VAL-11 | Check-in eligibility | Candidate has an interview today | Check-in action unavailable | FR-019 |
| VAL-12 | Check-in photo | Mandatory. File types, size limit **TBD (OI-22)** | Block check-in | FR-020 |
| VAL-13 | Start interview | Status must be Checked-In; user must be the assigned interviewer | Action unavailable / refused | FR-025 |
| VAL-14 | End interview | Status must be In Progress; user must be the assigned interviewer | Action unavailable / refused | FR-027 |
| VAL-15 | Extension value | ∈ {10, 15, 30} | Refused | FR-030 |
| VAL-16 | Extension count | Extensions used < 2; status In Progress; assigned interviewer | Action unavailable / refused | FR-031 |
| VAL-17 | User account email | Mandatory; valid format; unique (used as login) | Block save | FR-003 |
| VAL-18 | User account role | Exactly one of TA, Interviewer, Receptionist | Block save | FR-004 |
| VAL-19 | User password | Mandatory. Policy **TBD (OI-23)** | Block save | FR-003 |

---

## 8. Non-Functional Requirements

### 8.1 Approved NFRs (derived directly from approved decisions)

| ID | Category | Requirement | Source |
|---|---|---|---|
| NFR-01 | Security – Authentication | Every function requires an authenticated session established by email + password. | D-2 |
| NFR-02 | Security – Authorization | Permissions in Section 3.1 are enforced on every request, not only hidden in the UI. | D-1, D-3, D-6 |
| NFR-03 | Data isolation | An Interviewer can never retrieve data for interviews not assigned to them. | D-3 |
| NFR-04 | Time | All dates and times are stored and shown in the single office time zone. System-generated times (check-in, start, end, alerts, No-Show) use server time. | D-16, D-35 |
| NFR-05 | Scheduled processing | The system runs time-based processing without user action: No-Show at +15 min, alerts at end times, 10-min repeat alerts, day-end auto-close. Tolerance **TBD (OI-19)**. | D-11, D-12, D-22, D-26 |
| NFR-06 | Notification channels | Notifications and alerts are delivered by email and browser push. | D-13 |
| NFR-07 | Reception capture | Reception screen supports both camera capture and file upload of the candidate photo. | D-15 |
| NFR-08 | Data retention | Candidate personal data and photos are automatically and permanently deleted after 6 months. | D-30 |

### 8.2 NFRs Pending Stakeholder Values

These are required for a complete SRS but have **no approved values**. They must not be designed against until resolved.

| ID | Category | Needed decision | OI |
|---|---|---|---|
| NFR-09 | Capacity | Number of users and interviews per day | OI-18 |
| NFR-10 | Performance | Page-load / response time targets | OI-19 |
| NFR-11 | Alert latency | Max delay between trigger time and alert delivery | OI-19 |
| NFR-12 | Compatibility | Supported browsers and devices | OI-20 |
| NFR-13 | Privacy / compliance | Applicable data-protection law; photo consent | OI-21 |
| NFR-14 | File handling | Photo and resume file types and size limits | OI-16, OI-22 |
| NFR-15 | Security – credentials | Password policy, password storage standard, session timeout, password reset | OI-17, OI-23 |
| NFR-16 | Availability & recovery | Uptime, backup frequency, recovery objectives | OI-24 |
| NFR-17 | Accessibility | Accessibility standard, if any | OI-30 |

---

## 9. Edge Cases

| ID | Scenario | Expected behaviour | Ref |
|---|---|---|---|
| EC-01 | Candidate arrives within 15 min after start | Normal check-in; not No-Show | FR-040 |
| EC-02 | Candidate arrives after being marked No-Show | Check-in allowed; status → Checked-In | FR-023 |
| EC-03 | Candidate never arrives | No-Show at +15 min; TA may reschedule | FR-040, FR-014 |
| EC-04 | Walk-in / wrong-date candidate | Check-in not possible; TA must schedule | FR-019 |
| EC-05 | Interviewer unavailable | TA changes interviewer; both notified | FR-013, FR-037 |
| EC-06 | Interviewer double-booked | Warning; save allowed | FR-011 |
| EC-07 | Interviewer tries a 3rd extension | Refused | FR-031 |
| EC-08 | Interview continues after 2nd extension | Alerts every 10 min | FR-033 |
| EC-09 | Interviewer never clicks End | Auto-Closed at end of day; flagged | FR-028 |
| EC-10 | Candidate checked in early; interviewer ready | Early start allowed | FR-026 |
| EC-11 | Interviewer tries to start before check-in | Refused | FR-025 |
| EC-12 | Candidate has several rounds the same day | One check-in; all rounds Checked-In; later rounds not No-Show | FR-022 |
| EC-13 | TA adds candidate with existing email or phone | Blocked | FR-007 |
| EC-14 | Camera unavailable at reception | Upload a photo file instead | FR-020 |
| EC-15 | No photo available at all | Check-in cannot be completed | FR-020 |
| EC-16 | Interview ended before planned end time | Completed; no alert sent | FR-029 |
| EC-17 | Interview ended between repeat alerts | No further alerts | FR-033 |
| EC-18 | Interview reassigned A → B | Only B sees it; A and B notified | FR-013, FR-037 |
| EC-19 | Interviewer or Receptionist opens analytics URL directly | Refused | FR-002 |
| EC-20 | Interviewer opens another interviewer's interview directly | Refused | FR-002, NFR-03 |
| EC-21 | Browser push blocked by interviewer's browser | Email still delivered | FR-034 |
| EC-22 | Interview still In Progress when day ends during repeat alerts | Auto-Closed; alerts stop | FR-028, FR-033 |

---

## 10. Traceability Matrix

| Decision (requirement.md §9) | FR | BR / VAL / NFR |
|---|---|---|
| D-1 Three roles only | FR-002 | BR-01, NFR-02 |
| D-2 Email + password | FR-001 | NFR-01 |
| D-3 Interviewer sees own only | FR-024 | NFR-03 |
| D-4 One role per user | FR-004 | BR-02, VAL-18 |
| D-5 TA manages accounts & settings | FR-003, FR-005 | BR-03 |
| D-6 Analytics: TA only, all TAs | FR-016, FR-017, FR-041–FR-045 | BR-20 |
| D-7 In-person only | §1.3 | §2.5 |
| D-8 One interviewer; many rounds | FR-008, FR-009 | BR-06 |
| D-9 Manual start / end | FR-025, FR-027 | — |
| D-10 Extension 10/15/30 | FR-030 | BR-13, VAL-15 |
| D-11 Repeat alerts after 2nd ext | FR-033 | BR-15 |
| D-12 One alert per end time | FR-029, FR-032 | BR-14 |
| D-13 Email + browser push | FR-034 | BR-19, NFR-06 |
| D-14 Check-in mandatory before start | FR-025 | BR-12, VAL-13 |
| D-15 Photo mandatory | FR-020 | BR-09, VAL-12, NFR-07 |
| D-16 Check-in time system-only | FR-021 | BR-09 |
| D-17 One check-in per day | FR-022 | BR-10 |
| D-18 Duration 30/45/60 | FR-010 | BR-05, VAL-09 |
| D-19 Double-booking warning | FR-011 | BR-07, VAL-10 |
| D-20 No rooms | FR-009 | — |
| D-21 Reschedule, reassign; no cancel/history | FR-012, FR-013, FR-015 | BR-08 |
| D-22 Auto No-Show 15 min | FR-040 | BR-16 |
| D-23 Interviewer notifications | FR-035–FR-039 | BR-19 |
| D-24 No walk-ins | FR-019 | BR-11, VAL-11 |
| D-25 Candidate fields | FR-006 | VAL-01–VAL-05 |
| D-26 Day-end auto-close | FR-028 | BR-18 |
| D-27 No outcome | §1.3 | — |
| D-28 Analytics metrics | FR-041–FR-044 | — |
| D-29 No export | FR-045 | — |
| D-30 6-month retention | FR-046 | BR-21, NFR-08 |
| D-31 Block duplicates | FR-007 | BR-04, VAL-02, VAL-03 |
| D-32 Late check-in after No-Show | FR-023 | BR-17 |
| D-33 Reschedule No-Show | FR-014 | BR-17 |
| D-34 Early start | FR-026 | BR-12 |
| D-35 One office / time zone | — | BR-22, NFR-04 |
| Brief: max 2 extensions | FR-031 | BR-13, VAL-16 |

---

## 11. Open Items (TBD)

OI-1 to OI-24 are carried over from `requirement.md` §10. OI-25 to OI-30 were identified while writing this SRS.

| ID | Question | Affects |
|---|---|---|
| OI-1 | Confirm all four analytics metrics (D-28) | FR-041–FR-044 |
| OI-2 | Which settings can TA change, or are values fixed? | FR-005 |
| OI-3 | Can TA edit / delete candidates? Deactivate users? | PERM-05, FR-003 |
| OI-4 | Receptionist list: today only or other dates? | FR-018 |
| OI-5 | Can photo be retaken / replaced after check-in? | FR-020 |
| OI-6 | Latest time a No-Show candidate can still be checked in | FR-023 |
| OI-7 | Reschedule / reassign after check-in or start? | FR-012, FR-013, §4.2 |
| OI-8 | Definition of "end of day" for auto-close | FR-028 |
| OI-9 | Can an Auto-Closed end time be corrected, and by whom? | FR-028 |
| OI-10 | Extend before planned end time, or only after alert? | FR-030 |
| OI-11 | Is a check-out time required? | §5.5 |
| OI-12 | How "Rescheduled" is counted in analytics | FR-012, FR-042 |
| OI-13 | Analytics periods and filters | §5.10 |
| OI-14 | Dashboard widgets | §5.10 |
| OI-15 | Retention: start point; effect on interview records and analytics | FR-046 |
| OI-16 | Resume: mandatory? file types and size | VAL-05, NFR-14 |
| OI-17 | Password reset flow | NFR-15 |
| OI-18 | Number of users and interviews per day | NFR-09 |
| OI-19 | Performance and alert-latency targets | NFR-05, NFR-10, NFR-11 |
| OI-20 | Supported browsers and devices | NFR-12 |
| OI-21 | Data-protection law and photo consent | NFR-13 |
| OI-22 | Photo file types, size, reception camera device | VAL-12, NFR-14 |
| OI-23 | Password policy and session timeout | VAL-19, NFR-15 |
| OI-24 | Availability, backup, recovery | NFR-16 |
| OI-25 | Can interviews be scheduled / rescheduled to a past date or time? | VAL-08 |
| OI-26 | Who can view the candidate photo (TA? Interviewer?) | PERM-19 |
| OI-27 | TA-wise attribution when another TA reschedules or reassigns | FR-016 |
| OI-28 | Wait time for multiple same-day rounds: which round is measured? | FR-044 |
| OI-29 | Name / phone format and length; position free text or list | VAL-01, VAL-03, VAL-04 |
| OI-30 | Accessibility standard required? | NFR-17 |

---

## 12. Sign-off

| Role | Name | Signature | Date |
|---|---|---|---|
| Business Owner | | | |
| TA Team Representative | | | |
| Technical Lead | | | |
| QA Lead | | | |
