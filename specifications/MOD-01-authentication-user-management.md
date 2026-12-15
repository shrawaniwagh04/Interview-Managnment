# MOD-01 — Authentication & User Management (AUTH)

| Field | Value |
|---|---|
| Module ID | MOD-01 |
| Code | AUTH |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 · conventions in `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Authenticates every user with email and password, enforces role-based access for all modules, and lets TA users create user accounts with exactly one role.

### 1.2 Actors
| Actor | Interaction |
|---|---|
| TA Team | Logs in; creates user accounts for all roles; lists interviewers for scheduling |
| Interviewer | Logs in |
| Receptionist | Logs in |
| System | Validates sessions and permissions on every request |

### 1.3 In Scope
- Email + password login (FR-001)
- Session enforcement on every page and API (FR-001, NFR-01)
- Role-based access control for all modules (FR-002, NFR-02, NFR-03)
- User account creation by TA (FR-003)
- Exactly one role per user (FR-004)
- Listing users by role (interviewer selection for MOD-04, FR-009)

### 1.4 Out of Scope (approved)
- SSO (D-2) · self sign-up (D-5) · Admin / TA Manager roles (D-1) · multi-role users (D-4)

### 1.5 Undecided (TBD)
- Logout (OI-34) · password reset (OI-17) · password policy, session timeout, lockout (OI-23) · account deactivation (OI-3) · display name (OI-31) · user list for TA (OI-35) · role home screens (OI-36) · email case sensitivity (OI-37) · session mechanism (OI-32)

### 1.6 SRS References
| Type | IDs |
|---|---|
| FR | FR-001, FR-002, FR-003, FR-004 |
| BR | BR-01, BR-02, BR-03 |
| VAL | VAL-17, VAL-18, VAL-19 |
| PERM | PERM-01, PERM-02 (and enforcement of PERM-01 – PERM-19 for all modules) |
| NFR | NFR-01, NFR-02, NFR-03, NFR-15 (pending) |
| EC | EC-19, EC-20 |
| OI | OI-3, OI-17, OI-23, OI-31, OI-32, OI-34, OI-35, OI-36, OI-37 |

---

## 2. Functionality

| # | Feature | Description | FR |
|---|---|---|---|
| F-1 | Login | User enters email and password; on success a session is established and the user is routed to their role's home screen | FR-001 |
| F-2 | Session enforcement | Any request without a valid session is refused; UI redirects to login | FR-001, NFR-01 |
| F-3 | Current user | Returns the logged-in user's identity and role so the UI can show only permitted functions | FR-001, FR-002 |
| F-4 | Role-based access control | Every request is checked against the permission matrix (SRS §3.1) on the server | FR-002, NFR-02 |
| F-5 | Ownership check | Interviewer can access only interviews where they are the assigned interviewer | FR-002, NFR-03 |
| F-6 | Create user account | TA creates an account with email, password and exactly one role | FR-003, FR-004 |
| F-7 | List users by role | TA retrieves Interviewer accounts to assign interviews | FR-003, FR-009 |

---

## 3. Data

| Entity | Usage | Fields |
|---|---|---|
| ENT-01 User | **Owned** | userId, email, password, role, displayName (TBD OI-31), active (TBD OI-3), createdBy, createdAt |

Rules on data:
- `email` is the login identifier and must be unique across users (VAL-17). Case sensitivity TBD (OI-37).
- `password` is never returned by any API. Storage standard TBD (NFR-15, OI-23).
- `role` ∈ {`TA`, `INTERVIEWER`, `RECEPTIONIST`}; exactly one (BR-02, VAL-18).

### 3.1 Bootstrap of the first TA account
Because only TA users create accounts (BR-03) and there is no self sign-up, the very first TA account must exist before anyone can log in. How the first TA account is created is **TBD (OI-32 — technical design sign-off)**.

---

## 4. Workflows

### AUTH-WF-01 — Login
| Item | Detail |
|---|---|
| Trigger | User opens the application without a valid session, or submits the login form |
| Actor | Any user (TA, Interviewer, Receptionist) |
| Preconditions | User account exists |
| FR | FR-001 |

**Main flow**
1. User opens the application.
2. System detects no valid session and shows the login screen (AC-001.3).
3. Login screen shows email and password fields only — no SSO option (AC-001.4), no sign-up option (AC-003.2).
4. User enters email and password and submits.
5. System validates both fields are present (ERR-02 if not).
6. System verifies credentials.
7. System establishes a session (mechanism TBD, OI-32).
8. System returns the user's identity and role.
9. UI routes the user to their role's home screen (screens TBD, OI-36) (AC-001.1).

**Alternate / exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| A1 | Email or password empty | Login refused; field error shown (ERR-02). No credential check performed. |
| A2 | Email not registered or password wrong | Login refused with one generic message that does not reveal which field was wrong (ERR-01) (AC-001.2). |
| A3 | Account deactivated | **TBD (OI-3)** |
| A4 | Repeated failed attempts | Lockout / throttling **TBD (OI-23)** |
| A5 | User forgot password | Reset flow **TBD (OI-17)** |

**Postconditions:** valid session exists for the user; no data changed.

---

### AUTH-WF-02 — Request authorization (every request)
| Item | Detail |
|---|---|
| Trigger | Any page or API request after login |
| Actor | System |
| FR | FR-001, FR-002 · NFR-01, NFR-02, NFR-03 |

**Main flow**
1. Request arrives.
2. System checks for a valid session. If missing / invalid → ERR-01 (UI redirects to login, AC-001.3).
3. System resolves the user's role.
4. System checks the requested action against the permission matrix (SRS §3.1). If not permitted → ERR-03 (AC-002.1).
5. If the action targets a specific interview and the user's role is INTERVIEWER, system checks `interview.interviewerId == user.userId`. If not → ERR-03 (AC-002.2, NFR-03).
6. Request is passed to the owning module.

**Exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| E1 | Interviewer or Receptionist opens analytics URL directly | ERR-03; no data returned (EC-19, AC-002.3) |
| E2 | Interviewer opens another interviewer's interview URL directly | ERR-03; no data returned (EC-20) |
| E3 | Session expires mid-use | ERR-01; redirect to login. Timeout value TBD (OI-23) |

**Postconditions:** refused requests change no data (AC-002.1).

#### 4.1 Permission enforcement map
This module enforces the following permissions; the owning module defines the action.

| PERM | Enforced on | Owning module |
|---|---|---|
| PERM-01 | AUTH-API-01 | MOD-01 |
| PERM-02 | AUTH-API-03, AUTH-API-04 | MOD-01 |
| PERM-03 | SET-API-* | MOD-02 |
| PERM-04, PERM-05 | CAN-API-* | MOD-03 |
| PERM-06 – PERM-10 | SCH-API-* | MOD-04 |
| PERM-11, PERM-14 | EXE-API-* | MOD-06 |
| PERM-12, PERM-13, PERM-19 | REC-API-* | MOD-05 |
| PERM-15, PERM-16 | OVT-API-*, MOD-08 | MOD-07, MOD-08 |
| PERM-17, PERM-18 | ANL-API-* | MOD-10 |

---

### AUTH-WF-03 — Create user account
| Item | Detail |
|---|---|
| Trigger | TA opens "Create user" and submits |
| Actor | TA |
| Preconditions | TA is logged in |
| FR | FR-003, FR-004 |

**Main flow**
1. TA opens the create-user form (only available to TA, AC-003.3).
2. Form shows: email, password, role (single selection of TA / Interviewer / Receptionist). Display name only if OI-31 approves it.
3. TA fills in the fields and submits.
4. System validates email present and well-formed (VAL-17), role exactly one of the three (VAL-18), password present (VAL-19; policy TBD OI-23).
5. System checks email is not already used by another user (VAL-17).
6. System creates the user with `createdBy` = TA.
7. System confirms creation; the new user can log in (AC-003.1).

**Alternate / exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| A1 | Any field invalid / missing | Not created; field errors shown (ERR-02) |
| A2 | Zero or more than one role selected | Not created (ERR-02, VAL-18) (AC-004.1) |
| A3 | Email already used by a user | Not created (ERR-05) |
| A4 | Non-TA user calls the function | Refused (ERR-03) (AC-003.3) |
| A5 | How the new user receives their credentials | **TBD (OI-17 / OI-23)** — no notification to users is approved |

**Postconditions:** new ENT-01 User exists with exactly one role.

---

### AUTH-WF-04 — List interviewers for assignment
| Item | Detail |
|---|---|
| Trigger | TA opens the interviewer selector while scheduling or reassigning (MOD-04) |
| Actor | TA |
| FR | FR-009, FR-013 (consumer) · FR-003 |

**Main flow**
1. MOD-04 requests users with role INTERVIEWER.
2. System returns the list (userId, email, displayName if OI-31 approved).
3. TA selects exactly one interviewer.

**Notes:** Whether deactivated interviewers are excluded depends on OI-3. A general user-management list for TA is TBD (OI-35).

---

## 5. Validations

| VAL | Field / action | Rule | Enforced at | Error |
|---|---|---|---|---|
| VAL-17 | User email | Mandatory; valid email format; unique among users | AUTH-WF-03 step 4–5; AUTH-API-03 | ERR-02 (format/missing), ERR-05 (duplicate) |
| VAL-18 | User role | Exactly one of TA, INTERVIEWER, RECEPTIONIST | AUTH-WF-03 step 4; AUTH-API-03 | ERR-02 |
| VAL-19 | User password | Mandatory; policy **TBD (OI-23)** | AUTH-WF-03 step 4; AUTH-API-03 | ERR-02 |
| — | Login email / password | Both mandatory | AUTH-WF-01 step 5; AUTH-API-01 | ERR-02 |

---

## 6. Business Rules

| BR | Rule | Application in this module |
|---|---|---|
| BR-01 | Exactly three roles exist | Role enum limited to TA, INTERVIEWER, RECEPTIONIST; no other value accepted |
| BR-02 | Each user has exactly one role | Single-value role field; VAL-18 |
| BR-03 | Only TA users create user accounts and manage settings | AUTH-API-03 and AUTH-API-04 restricted to TA; no sign-up endpoint exists |

---

## 7. API Requirements

Conventions, envelope and error codes: `00-module-index-and-conventions.md` §7.

### AUTH-API-01 — Log in
| Item | Value |
|---|---|
| Method & path | `POST /api/v1/auth/login` |
| Role | Public (unauthenticated) |
| FR | FR-001 |

Request:
```json
{ "email": "ta.user@example.com", "password": "••••••••" }
```
Response `200`:
```json
{
  "user": { "userId": "u-101", "email": "ta.user@example.com", "role": "TA" },
  "session": "<mechanism TBD — OI-32>"
}
```
Errors: `ERR-02` missing email/password · `ERR-01` invalid credentials (generic message).

### AUTH-API-02 — Get current user
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/auth/me` |
| Role | Any authenticated user |
| FR | FR-001, FR-002 |

Response `200`:
```json
{ "userId": "u-101", "email": "ta.user@example.com", "role": "TA" }
```
Errors: `ERR-01` no / invalid session.

### AUTH-API-03 — Create user
| Item | Value |
|---|---|
| Method & path | `POST /api/v1/users` |
| Role | TA |
| FR | FR-003, FR-004 |

Request:
```json
{ "email": "interviewer.one@example.com", "password": "••••••••", "role": "INTERVIEWER" }
```
Response `201`:
```json
{
  "userId": "u-205",
  "email": "interviewer.one@example.com",
  "role": "INTERVIEWER",
  "createdBy": "u-101",
  "createdAt": "2026-12-15T10:05:00"
}
```
Errors: `ERR-01` · `ERR-03` caller not TA · `ERR-02` VAL-17 / VAL-18 / VAL-19 failure · `ERR-05` email already exists.

Example `ERR-02`:
```json
{
  "error": {
    "code": "ERR-02", "name": "VALIDATION_ERROR",
    "message": "User could not be created",
    "fields": [ { "field": "role", "rule": "VAL-18", "message": "Select exactly one role" } ]
  }
}
```

### AUTH-API-04 — List users by role
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/users?role=INTERVIEWER` |
| Role | TA |
| FR | FR-009, FR-013 (interviewer selection) · FR-003 |

Response `200`:
```json
{
  "items": [
    { "userId": "u-205", "email": "interviewer.one@example.com", "role": "INTERVIEWER" }
  ],
  "total": 1
}
```
Errors: `ERR-01` · `ERR-03` caller not TA · `ERR-02` invalid role value.
Notes: listing roles other than INTERVIEWER is **TBD (OI-35)**. Pagination TBD (OI-33).

### Not specified (TBD)
| Function | OI |
|---|---|
| Log out | OI-34 |
| Password reset / change | OI-17 |
| Deactivate / edit user | OI-3 |

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Consumed by | All modules (MOD-02 – MOD-11) | Session validation and role / ownership checks (AUTH-WF-02) |
| Consumed by | MOD-04 Interview Scheduling | Interviewer list (AUTH-API-04) for FR-009 / FR-013 |
| Consumed by | MOD-08 Notifications | Interviewer email address (ENT-01.email) |
| Depends on | MOD-04 data (ENT-03.interviewerId) | Ownership check for Interviewer (NFR-03) |
| External | None approved | SSO excluded (D-2) |
| Events | None raised | — |
| Jobs | None | — |

---

## 9. Acceptance Criteria

### 9.1 SRS acceptance criteria
| ID | Criterion |
|---|---|
| AC-001.1 | Given an active account, when valid email and password are entered, then the user is logged in and lands on their role's home screen. |
| AC-001.2 | Given invalid credentials, when login is attempted, then access is denied and an error is shown. |
| AC-001.3 | Given no authenticated session, when any page is requested, then the user is redirected to login. |
| AC-001.4 | No SSO option is shown on the login screen. |
| AC-002.1 | Given a user of role R, when they attempt an action not permitted to R, then the action is refused and no data changes. |
| AC-002.2 | Given an Interviewer, when they request an interview not assigned to them, then access is refused. |
| AC-002.3 | Given an Interviewer or Receptionist, when they request the dashboard or analytics, then access is refused. |
| AC-003.1 | Given a TA, when they create an account with email, password and role, then the new user can log in. |
| AC-003.2 | The login screen offers no sign-up option. |
| AC-003.3 | Given an Interviewer or Receptionist, the account-creation function is not available. |
| AC-004.1 | When creating an account, exactly one role must be selected; zero or multiple roles are rejected. |

### 9.2 Module acceptance criteria
| ID | Criterion | Ref |
|---|---|---|
| AUTH-AC-01 | Given a wrong password for an existing email, when AUTH-API-01 is called, then `401 ERR-01` is returned with the same message as for an unknown email. | AUTH-API-01, AC-001.2 |
| AUTH-AC-02 | Given an empty email, when AUTH-API-01 is called, then `400 ERR-02` is returned and no credential check is made. | AUTH-API-01 |
| AUTH-AC-03 | Given any API other than AUTH-API-01 is called without a session, then `401 ERR-01` is returned. | AUTH-WF-02, NFR-01 |
| AUTH-AC-04 | Given a Receptionist session, when AUTH-API-03 is called, then `403 ERR-03` is returned and no user is created. | AUTH-API-03, AC-003.3 |
| AUTH-AC-05 | Given a user with email E exists, when a TA creates another user with email E, then `409 ERR-05` is returned. | VAL-17 |
| AUTH-AC-06 | Given a TA submits role `"ADMIN"`, when AUTH-API-03 is called, then `400 ERR-02` (VAL-18) is returned. | BR-01 |
| AUTH-AC-07 | Given a role array with two values, when AUTH-API-03 is called, then `400 ERR-02` (VAL-18) is returned. | BR-02, AC-004.1 |
| AUTH-AC-08 | No API response ever contains a password field. | ENT-01 rules |
| AUTH-AC-09 | Given an Interviewer session, when an interview of another interviewer is requested through any module API, then `403 ERR-03` is returned and no interview data is in the response. | AUTH-WF-02, NFR-03, EC-20 |
| AUTH-AC-10 | Given a TA session, when AUTH-API-04 is called with `role=INTERVIEWER`, then only users with role INTERVIEWER are returned. | AUTH-API-04 |
| AUTH-AC-11 | Given an Interviewer session, when AUTH-API-02 is called, then the response role is `INTERVIEWER`. | AUTH-API-02 |

---

## 10. Edge Cases

| EC | Scenario | Behaviour in this module |
|---|---|---|
| EC-19 | Interviewer or Receptionist opens analytics URL directly | ERR-03 via AUTH-WF-02 |
| EC-20 | Interviewer opens another interviewer's interview directly | ERR-03 via ownership check |
| — | TA attempts to give a user two roles | Rejected (VAL-18) |
| — | Two TAs create a user with the same email at the same moment | Only one succeeds; the other receives ERR-05 (VAL-17 uniqueness) |
| — | Same email in different letter case | **TBD (OI-37)** |

---

## 11. Open Items

| OI | Question | Impact |
|---|---|---|
| OI-3 | Can a TA deactivate user accounts? | Login A3; interviewer list |
| OI-17 | Password reset flow | AUTH-WF-01 A5; new-user credentials (AUTH-WF-03 A5) |
| OI-23 | Password policy, session timeout, lockout | VAL-19; AUTH-WF-01 A4; AUTH-WF-02 E3 |
| OI-31 | Display name on user accounts | ENT-01; AUTH-API-03/04 |
| OI-32 | Session mechanism; creation of the first TA account (bootstrap) | AUTH-API-01; §3.1 |
| OI-34 | Is a logout function required? | API list |
| OI-35 | Can TA view / list all user accounts (beyond selecting interviewers)? | AUTH-API-04 scope |
| OI-36 | Which screen is each role's home after login? | AUTH-WF-01 step 9 |
| OI-37 | Is email matching case-insensitive for login and uniqueness (users and candidates)? | VAL-17, VAL-02 |

---

## 12. Traceability Matrix

| FR | Workflows | APIs | VAL | BR | PERM / NFR | Acceptance criteria |
|---|---|---|---|---|---|---|
| FR-001 | AUTH-WF-01, AUTH-WF-02 | AUTH-API-01, AUTH-API-02 | login fields | — | PERM-01, NFR-01 | AC-001.1–AC-001.4, AUTH-AC-01, -02, -03, -11 |
| FR-002 | AUTH-WF-02 | all module APIs (enforcement) | — | BR-01 | PERM-01–19, NFR-02, NFR-03 | AC-002.1–AC-002.3, AUTH-AC-04, -09 |
| FR-003 | AUTH-WF-03, AUTH-WF-04 | AUTH-API-03, AUTH-API-04 | VAL-17, VAL-19 | BR-03 | PERM-02 | AC-003.1–AC-003.3, AUTH-AC-04, -05, -08, -10 |
| FR-004 | AUTH-WF-03 | AUTH-API-03 | VAL-18 | BR-01, BR-02 | — | AC-004.1, AUTH-AC-06, -07 |
