# MOD-10 — Dashboard & Analytics (ANL)
# Interview Tracking System — Module Specification

| Field | Value |
|---|---|
| Module ID / Code | MOD-10 / ANL |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 §5.10 · Conventions: `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Gives TA users a dashboard, interview scheduling analytics and TA-wise scheduling statistics, computed from data produced by MOD-04, MOD-05, MOD-06, MOD-07 and MOD-09.

### 1.2 Actors
| Actor | Access |
|---|---|
| TA | Full read access to all analytics, for all TAs (BR-20) |
| Interviewer | None (PERM-17) |
| Receptionist | None (PERM-17) |

### 1.3 In Scope
- Interviews scheduled count, per TA and per period (FR-041)
- Status breakdown (FR-042)
- Overtime and extension usage (FR-043)
- Candidate wait time (FR-044)
- TA-wise view of the above (FR-016, FR-041)
- Dashboard screen (widgets TBD, OI-14)

### 1.4 Out of Scope
- Any export / download (FR-045, D-29)
- Analytics for Interviewer or Receptionist roles
- Interview outcome metrics (D-27)
- Cancellation metrics (cancellation does not exist, FR-015)

### 1.5 Pending Confirmation
The metric set (FR-041 – FR-044) was recorded from the answer "accept recommended options" and is pending confirmation **(OI-1)**. Periods and filters are **TBD (OI-13)**. Dashboard widgets are **TBD (OI-14)**.

### 1.6 SRS References
| Type | IDs |
|---|---|
| FR | FR-016, FR-041, FR-042, FR-043, FR-044, FR-045 |
| BR | BR-13, BR-16, BR-18, BR-20, BR-22 |
| PERM | PERM-17, PERM-18 |
| NFR | NFR-02, NFR-04, NFR-10 (pending) |
| EC | EC-19 |
| OI | OI-1, OI-12, OI-13, OI-14, OI-15, OI-27, OI-28, OI-61 – OI-66 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| F-1 | Count interviews scheduled, total and per TA, for a period | FR-041, FR-016 |
| F-2 | Status breakdown: Completed, No-Show, Auto-Closed, and reschedules | FR-042 |
| F-3 | Overtime count and extension distribution (0 / 1 / 2) | FR-043 |
| F-4 | Candidate wait time (check-in → start) | FR-044 |
| F-5 | TA-wise statistics table: F-1 and F-2 per TA user | FR-041, FR-042, FR-016 |
| F-6 | Dashboard screen showing analytics (widgets TBD) | §5.10 (OI-14) |
| F-7 | On-screen only; no export | FR-045 |
| F-8 | Access restricted to TA role | FR-002, BR-20 |

---

## 3. Data

MOD-10 **owns no entities**. It only reads.

| Entity | Fields read | Purpose |
|---|---|---|
| ENT-01 User | userId, email, role, displayName (OI-31) | Identify TA users for TA-wise stats |
| ENT-03 Interview | interviewId, scheduledById, scheduledDate, scheduledStartTime, plannedDurationMin, status, actualStartAt, plannedEndAt, currentEndAt, actualEndAt, extensionsUsed, autoClosedFlag, rescheduleCount, candidateId | All metrics |
| ENT-04 Extension | interviewId, sequence, minutes | Extension minutes (if shown) |
| ENT-05 CheckIn | candidateId, checkInDate, checkedInAt | Wait time |

Events consumed (EVT-01 – EVT-08, EVT-10) may be used to keep figures current; how figures are refreshed is **TBD (OI-66)**.

---

## 4. Metric Definitions

All metrics are computed over a **scope**: a period (TBD, OI-13) and optional filters (TBD, OI-13). All dates and times use the single office time zone (NFR-04, BR-22).

### ANL-M-01 — Interviews Scheduled (FR-041)
| Item | Definition |
|---|---|
| Formula | `COUNT(Interview)` in scope |
| Grouping | Total; per TA by `scheduledById`; per period bucket (day / week / month — TBD, OI-13) |
| Statuses counted | All statuses |
| Date used to place an interview in a period | **TBD (OI-61)**: the date it was scheduled (creation) **or** its `scheduledDate` |
| TA attribution | `scheduledById` (FR-016). Attribution when another TA reschedules / reassigns: **TBD (OI-27)** |

### ANL-M-02 — Status Breakdown (FR-042)
| Item | Definition |
|---|---|
| Completed | `COUNT(Interview WHERE status = COMPLETED)` |
| No-Show | `COUNT(Interview WHERE status = NO_SHOW)` |
| Auto-Closed | `COUNT(Interview WHERE status = AUTO_CLOSED)` |
| Reschedules | Based on `rescheduleCount`; counting rule (total reschedule actions vs. interviews rescheduled at least once) **TBD (OI-12)** |
| Note | Counts are by **current** status. An interview marked No-Show and later checked in (FR-023) is no longer No-Show. Whether "ever No-Show" should also be counted: **TBD (OI-62)** |
| Other statuses | SCHEDULED, CHECKED_IN, IN_PROGRESS are not part of FR-042; showing them is **TBD (OI-14)** |

### ANL-M-03 — Overtime Count (FR-043)
| Item | Definition |
|---|---|
| Population | Interviews with `actualStartAt` set (status IN_PROGRESS, COMPLETED or AUTO_CLOSED) |
| Ran into overtime | **TBD (OI-63)** — two candidate definitions: **(a)** `actualEndAt > plannedEndAt` (went past planned duration), or **(b)** `actualEndAt > currentEndAt` (went past planned duration plus extensions). For IN_PROGRESS interviews, `now` replaces `actualEndAt` |
| Auto-Closed interviews | Their `actualEndAt` is the auto-close time, not a real end. Inclusion in overtime: **TBD (OI-65)** |
| Aggregation | Count; average / median / max overtime minutes **TBD (OI-64)** |

### ANL-M-04 — Extension Distribution (FR-043)
| Item | Definition |
|---|---|
| Population | Interviews with `actualStartAt` set |
| Formula | `COUNT(Interview) GROUP BY extensionsUsed` → buckets 0, 1, 2 (BR-13) |
| Extension minutes | `SUM(Extension.minutes)` per interview — display **TBD (OI-14)** |

### ANL-M-05 — Candidate Wait Time (FR-044)
| Item | Definition |
|---|---|
| Formula (per interview) | `Interview.actualStartAt − CheckIn.checkedInAt`, where CheckIn matches `candidateId` and `checkInDate = date(actualStartAt)` |
| Population | Interviews with both `actualStartAt` and a matching CheckIn |
| Example | Check-in 09:50, start 10:05 → 15 min (AC-044.1) |
| Early start | If started before scheduled time (FR-026) the value is still check-in → start |
| Multiple rounds same day | One check-in covers all rounds (BR-10). Which round(s) are measured: **TBD (OI-28)** |
| Aggregation | **TBD (OI-64)** (average / median / max) |

### ANL-M-06 — TA-wise Statistics (FR-041, FR-042, FR-016)
For each TA user (ENT-01 role TA): ANL-M-01 and ANL-M-02 restricted to `scheduledById = TA`. Whether ANL-M-03 – ANL-M-05 are also broken down per TA: **TBD (OI-1)**. Every TA sees every TA's row (BR-20).

---

## 5. Workflows

### ANL-WF-01 — View Analytics
| Item | Detail |
|---|---|
| Trigger | TA opens the analytics screen |
| Preconditions | Authenticated; role = TA |
| Main flow | 1. TA opens analytics. 2. System applies the default scope (default period TBD, OI-13). 3. System computes ANL-M-01 – ANL-M-05 for the scope. 4. System displays results on screen. |
| Alternate A1 — change scope | 2a. TA selects a different period / filter (options TBD, OI-13). 2b. System recomputes and redisplays. |
| Alternate A2 — no data | 3a. No interviews in scope → all counts show 0; wait-time and overtime aggregates show "no data". |
| Exception E1 — not TA | 1a. Interviewer / Receptionist requests the screen or API → refused with ERR-03 (AC-002.3, EC-19). |
| Exception E2 — invalid scope | 2a. Malformed scope parameter → ERR-02; no results shown. |
| Postconditions | No data changed (read-only). |
| Events raised | None |

### ANL-WF-02 — View TA-wise Statistics
| Item | Detail |
|---|---|
| Trigger | TA opens TA-wise statistics |
| Preconditions | Authenticated; role = TA |
| Main flow | 1. System lists every TA user. 2. For each, computes ANL-M-06 for the scope. 3. Displays one row per TA, including TAs with zero interviews. |
| Alternate A1 | Scope change as ANL-WF-01 A1. |
| Exception E1 | Non-TA → ERR-03. |
| Postconditions | Read-only. |

### ANL-WF-03 — View Dashboard
| Item | Detail |
|---|---|
| Trigger | TA logs in (dashboard as TA home screen — TBD, OI-14) or opens dashboard |
| Preconditions | Authenticated; role = TA |
| Main flow | 1. System loads dashboard widgets (TBD, OI-14). 2. Displays them. 3. Refresh behaviour TBD (OI-66). |
| Exception E1 | Non-TA → ERR-03. |
| Postconditions | Read-only. |

### ANL-WF-04 — Attempt Export
| Item | Detail |
|---|---|
| Trigger | Any user looks for export |
| Main flow | No export control is shown and no export endpoint exists (FR-045). |

---

## 6. Validations

No SRS VAL-xx rule applies to this module (it creates no data). Request-level checks:

| Check | Behaviour | Ref |
|---|---|---|
| Caller role = TA | Otherwise ERR-03 | PERM-17, NFR-02 |
| Scope parameters well-formed (ISO 8601 dates, known filter keys) | Otherwise ERR-02. Exact parameters TBD | OI-13 |

---

## 7. Business Rules Applied

| BR | How it applies |
|---|---|
| BR-20 | Only TA can view; each TA sees all TAs' statistics |
| BR-13 | Extension buckets are limited to 0, 1, 2 |
| BR-16 | No-Show counts come from MOD-09's automatic marking |
| BR-18 | Auto-Closed interviews are a separate status in the breakdown |
| BR-22 | All period boundaries use the office time zone |

---

## 8. API Requirements

All endpoints: role **TA** only; read-only; `GET`; JSON. Scope query parameters (`from`, `to`, `groupBy`, filters) are **placeholders pending OI-13**.

### ANL-API-01 — Analytics Summary
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/analytics/summary` |
| Role | TA |
| FR | FR-041, FR-042, FR-043, FR-044 |
| Request | `?from=2026-12-01&to=2026-12-31` (TBD, OI-13) |
| Errors | ERR-01, ERR-02, ERR-03 |

Response (illustrative):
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

### ANL-API-02 — TA-wise Statistics
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/analytics/ta-statistics` |
| Role | TA |
| FR | FR-041, FR-042, FR-016 |
| Request | Same scope parameters as ANL-API-01 |
| Errors | ERR-01, ERR-02, ERR-03 |

```json
{
  "scope": { "from": "2026-12-01", "to": "2026-12-31" },
  "items": [
    { "taUserId": "u-11", "taEmail": "ta1@example.com",
      "interviewsScheduled": 70,
      "statusBreakdown": { "completed": 55, "noShow": 5, "autoClosed": 2, "reschedules": 8 } },
    { "taUserId": "u-12", "taEmail": "ta2@example.com",
      "interviewsScheduled": 0,
      "statusBreakdown": { "completed": 0, "noShow": 0, "autoClosed": 0, "reschedules": 0 } }
  ],
  "total": 2
}
```

### ANL-API-03 — Interviews Scheduled Over Time
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/analytics/scheduled-trend` |
| Role | TA |
| FR | FR-041 |
| Request | Scope + `groupBy=day|week|month` (TBD, OI-13) |
| Errors | ERR-01, ERR-02, ERR-03 |

```json
{ "groupBy": "week",
  "items": [ { "periodStart": "2026-12-07", "count": 31 }, { "periodStart": "2026-12-14", "count": 28 } ],
  "total": 2 }
```

### ANL-API-04 — Overtime & Extensions Detail
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/analytics/overtime-extensions` |
| Role | TA |
| FR | FR-043 |
| Errors | ERR-01, ERR-02, ERR-03 |

```json
{ "startedInterviews": 95,
  "overtimeCount": 21,
  "extensionDistribution": { "0": 80, "1": 11, "2": 4 },
  "overtimeMinutes": { "aggregate": "TBD-OI-64" },
  "autoClosedIncluded": "TBD-OI-65" }
```

### ANL-API-05 — Wait Time
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/analytics/wait-time` |
| Role | TA |
| FR | FR-044 |
| Errors | ERR-01, ERR-02, ERR-03 |

```json
{ "measuredInterviews": 90, "aggregate": "TBD-OI-64", "minutes": null, "multiRoundRule": "TBD-OI-28" }
```

### ANL-API-06 — Dashboard
| Item | Detail |
|---|---|
| Method & path | `GET /api/v1/dashboard` |
| Role | TA |
| FR | SRS §5.10 |
| Response | Widget payload — **TBD (OI-14)** |
| Errors | ERR-01, ERR-03 |

### No export endpoint (FR-045)
No endpoint returns CSV, Excel, PDF or any file download. Analytics endpoints return JSON for on-screen rendering only.

---

## 9. Dependencies

| Type | Item | Why |
|---|---|---|
| Module | MOD-01 AUTH | Authentication, role check, TA user list |
| Module | MOD-04 SCH | Interviews, `scheduledById`, `rescheduleCount` |
| Module | MOD-05 REC | Check-in times |
| Module | MOD-06 EXE | Start / end times, Completed / Auto-Closed |
| Module | MOD-07 OVT | Extensions, current end time |
| Module | MOD-09 NSH | No-Show status |
| Module | MOD-11 RET | Deleted candidate data may affect figures (OI-15) |
| Events | EVT-01 – EVT-08, EVT-10 | Data changes feeding analytics |
| External | None | |

---

## 10. Acceptance Criteria

### 10.1 SRS Acceptance Criteria
| ID | Criterion |
|---|---|
| AC-002.3 | Given an Interviewer or Receptionist, when they request the dashboard or analytics, then access is refused. |
| AC-016.1 | Given TA T schedules an interview, then the interview is attributed to T in TA-wise statistics. |
| AC-041.1 | Given TA T scheduled N interviews in a period, T's count shows N for that period. |
| AC-042.1 | Counts match the number of interviews in each status for the selected scope. |
| AC-043.1 | An interview with 2 extensions is counted under "2 extensions". |
| AC-044.1 | Given check-in 09:50 and start 10:05, wait time is 15 minutes. |
| AC-045.1 | No export or download action is available. |

### 10.2 Module Acceptance Criteria
| ID | Criterion | Ref |
|---|---|---|
| ANL-AC-01 | Given a user with role INTERVIEWER, when they call any `/api/v1/analytics/*` or `/api/v1/dashboard` endpoint, then ERR-03 is returned and no data is included. | FR-002, PERM-17 |
| ANL-AC-02 | Given a user with role RECEPTIONIST, same as ANL-AC-01. | FR-002, PERM-17 |
| ANL-AC-03 | Given TAs T1 (5 interviews) and T2 (0 interviews) in scope, when TA-wise statistics are requested, then both T1 (5) and T2 (0) are listed. | ANL-WF-02 |
| ANL-AC-04 | Given TA T1, when T1 opens TA-wise statistics, then rows for all TAs (not only T1) are shown. | BR-20 |
| ANL-AC-05 | Given 3 interviews started with 0, 1 and 2 extensions, then the distribution is {0:1, 1:1, 2:1}. | ANL-M-04 |
| ANL-AC-06 | Given an interview marked No-Show and later checked in, then it is not counted under No-Show (current-status rule; pending OI-62). | ANL-M-02 |
| ANL-AC-07 | Given an Auto-Closed interview, then it is counted under Auto-Closed and not under Completed. | ANL-M-02, BR-18 |
| ANL-AC-08 | Given a scope with no interviews, then counts are 0 and aggregates show "no data"; no error is returned. | ANL-WF-01 A2 |
| ANL-AC-09 | Given a malformed date in scope parameters, then ERR-02 is returned. | ANL-WF-01 E2 |
| ANL-AC-10 | Given any analytics response, then its content type is JSON and no file download is offered. | FR-045 |
| ANL-AC-11 | Given an interview started 23:50 on day D whose check-in was on day D, then period bucketing uses office-time-zone dates. | NFR-04, BR-22 |

---

## 11. Edge Cases

| ID | Scenario | Behaviour | Ref |
|---|---|---|---|
| EC-19 | Interviewer or Receptionist opens analytics URL directly | Refused (ERR-03) | FR-002 |
| ANL-EC-01 | No-Show later checked in | Counted by current status (OI-62) | ANL-M-02 |
| ANL-EC-02 | Interview rescheduled from one period to another | Period placement per OI-61 | ANL-M-01 |
| ANL-EC-03 | Interview rescheduled / reassigned by a different TA | Attribution TBD | OI-27 |
| ANL-EC-04 | Auto-Closed interview's end time is artificial | Overtime inclusion TBD | OI-65 |
| ANL-EC-05 | Candidate with 3 rounds, one check-in | Wait-time rule TBD | OI-28 |
| ANL-EC-06 | Candidate data deleted after 6 months | Effect on historic counts TBD | OI-15 |
| ANL-EC-07 | Interview still IN_PROGRESS when analytics viewed | Counted in started population; overtime uses `now` | ANL-M-03 |

---

## 12. Open Items

| ID | Question | Status |
|---|---|---|
| OI-1 | Confirm the four metrics | From SRS |
| OI-12 | How reschedules are counted | From SRS |
| OI-13 | Periods and filters | From SRS |
| OI-14 | Dashboard widgets | From SRS |
| OI-15 | Retention effect on analytics | From SRS |
| OI-27 | TA attribution after reschedule / reassign by another TA | From SRS |
| OI-28 | Wait time for multiple rounds | From SRS |
| **OI-61** | Which date places an interview in a period for "interviews scheduled": the date it was scheduled, or the interview date? | **New** |
| **OI-62** | Status breakdown: current status only, or also count interviews that were ever No-Show? | **New** |
| **OI-63** | Analytics definition of "ran into overtime": past planned end, or past planned end + extensions? | **New** |
| **OI-64** | Aggregation for wait time and overtime minutes (average, median, max)? | **New** |
| **OI-65** | Include Auto-Closed interviews in overtime / duration metrics? | **New** |
| **OI-66** | Dashboard / analytics refresh: live updates or on page load? | **New** |

---

## 13. Traceability Matrix

| FR | Workflows | APIs | Metrics | BR | AC |
|---|---|---|---|---|---|
| FR-002 (analytics part) | ANL-WF-01 E1, ANL-WF-02 E1, ANL-WF-03 E1 | All (ERR-03) | — | BR-20 | AC-002.3, ANL-AC-01, ANL-AC-02 |
| FR-016 | ANL-WF-02 | ANL-API-02 | ANL-M-01, ANL-M-06 | BR-20 | AC-016.1, ANL-AC-03, ANL-AC-04 |
| FR-041 | ANL-WF-01, ANL-WF-02 | ANL-API-01, 02, 03 | ANL-M-01, ANL-M-06 | BR-20, BR-22 | AC-041.1, ANL-AC-03, ANL-AC-11 |
| FR-042 | ANL-WF-01, ANL-WF-02 | ANL-API-01, 02 | ANL-M-02, ANL-M-06 | BR-16, BR-18 | AC-042.1, ANL-AC-06, ANL-AC-07 |
| FR-043 | ANL-WF-01 | ANL-API-01, 04 | ANL-M-03, ANL-M-04 | BR-13 | AC-043.1, ANL-AC-05 |
| FR-044 | ANL-WF-01 | ANL-API-01, 05 | ANL-M-05 | BR-10 | AC-044.1 |
| FR-045 | ANL-WF-04 | (none — no export) | — | — | AC-045.1, ANL-AC-10 |
| §5.10 Dashboard | ANL-WF-03 | ANL-API-06 | TBD (OI-14) | BR-20 | ANL-AC-01, ANL-AC-02 |
