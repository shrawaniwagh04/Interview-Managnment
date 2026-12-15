# MOD-07 — Overtime Alerts & Extensions (OVT)
# Interview Tracking System — Module Specification

| Field | Value |
|---|---|
| Module ID | MOD-07 |
| Code | OVT |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent documents | `SRS.md` v1.0, `00-module-index-and-conventions.md` v1.0 |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Keeps interviews within their planned time. The system alerts the assigned Interviewer when an interview reaches its planned end time and when each extension ends. The Interviewer may extend an In-Progress interview by 10, 15 or 30 minutes, at most twice. After the 2nd extension expires, the alert repeats every 10 minutes until the interview is ended or auto-closed.

### 1.2 Actors
| Actor | Role in this module |
|---|---|
| Interviewer | Extends own In-Progress interview; receives alerts |
| System (JOB-02) | Determines when alerts are due and raises EVT-09 |

### 1.3 In Scope
- Extension of an In-Progress interview (10 / 15 / 30 min, max 2)
- Calculation of `currentEndAt`
- Alert schedule: planned end, 1st extension end, 2nd extension end, repeat every 10 minutes after 2nd extension end
- Stopping alerts when an interview ends or is auto-closed

### 1.4 Out of Scope
- Delivery of alerts by email / browser push → MOD-08
- Start / End / auto-close → MOD-06
- Alerts to TA, Receptionist or candidate (BR-19)
- Pre-end warnings (D-12: alert at end time only)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-029, FR-030, FR-031, FR-032, FR-033, FR-034 |
| BR | BR-13, BR-14, BR-15, BR-19 |
| VAL | VAL-15, VAL-16 |
| PERM | PERM-15, PERM-16 |
| NFR | NFR-02, NFR-03, NFR-04, NFR-05, NFR-06 |
| EC | EC-07, EC-08, EC-16, EC-17, EC-21, EC-22 |
| OI | OI-2, OI-10, OI-19, OI-55, OI-56, OI-58 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| OVT-F-01 | One alert when an In-Progress interview reaches its planned end time | FR-029 |
| OVT-F-02 | Interviewer extends an In-Progress interview by 10, 15 or 30 minutes | FR-030 |
| OVT-F-03 | Maximum two extensions per interview; Extend unavailable after the 2nd | FR-031 |
| OVT-F-04 | Number of extensions used is visible to the Interviewer | FR-031 (AC-031.3) |
| OVT-F-05 | One alert at the end of the 1st extension and one at the end of the 2nd | FR-032 |
| OVT-F-06 | After the 2nd extension expires, alert every 10 minutes until ended or auto-closed | FR-033 |
| OVT-F-07 | Alerts go only to the assigned Interviewer, by email and browser push (via MOD-08) | FR-034 |

---

## 3. Data

### 3.1 Entities Used
| Entity | Access | Fields |
|---|---|---|
| ENT-03 Interview | Read / Write | Write: `currentEndAt`, `extensionsUsed`. Read: `status`, `interviewerId`, `plannedEndAt`, `actualStartAt` |
| ENT-04 Extension | Create / Read | `sequence`, `minutes`, `createdBy`, `createdAt` |
| ENT-06 NotificationLog | Read (via MOD-08) | To confirm which alerts were sent |

### 3.2 Calculation Rules
| Value | Rule | Ref |
|---|---|---|
| `currentEndAt` after extension | previous `currentEndAt` + `minutes` (not "now + minutes") | AC-030.2 |
| `extensionsUsed` | count of ENT-04 records for the interview; 0, 1 or 2 | BR-13 |
| `extensionsRemaining` | 2 − `extensionsUsed` | AC-031.3 |
| `isOvertime` | `status = IN_PROGRESS` and server now > `currentEndAt` | SRS §4.1 |

### 3.3 Alert Types (raised as EVT-09, delivered by MOD-08)
| Alert type | When | Count | FR |
|---|---|---|---|
| `OVERTIME_PLANNED_END` | at `plannedEndAt` | once | FR-029 |
| `OVERTIME_EXTENSION_1_END` | at `currentEndAt` after 1st extension | once | FR-032 |
| `OVERTIME_EXTENSION_2_END` | at `currentEndAt` after 2nd extension | once | FR-032 |
| `OVERTIME_REPEAT` | 2nd extension end + 10, +20, +30 … min | until ended / auto-closed | FR-033 |

---

## 4. Alert Timeline

### 4.1 Rules
1. On Start (EVT-05): schedule one `OVERTIME_PLANNED_END` alert at `plannedEndAt`.
2. Before any extension: after the planned-end alert, **no further alerts** are sent (AC-029.3), even if the interview keeps running, until it is extended or ends / is auto-closed.
3. On 1st extension (EVT-08, sequence 1): schedule one `OVERTIME_EXTENSION_1_END` alert at the new `currentEndAt`. After it fires, no further alerts until the 2nd extension or end.
4. On 2nd extension (EVT-08, sequence 2): schedule one `OVERTIME_EXTENSION_2_END` alert at the new `currentEndAt`.
5. After `OVERTIME_EXTENSION_2_END` fires: schedule `OVERTIME_REPEAT` every 10 minutes after the 2nd extension end time.
6. On End (EVT-06) or Auto-Close (EVT-07): cancel every pending alert for the interview; nothing is sent afterwards.
7. An alert is sent only if, at its due time, the interview is still `IN_PROGRESS`.

### 4.2 Timeline Diagram
```
 Start          Planned end          Ext 1 end           Ext 2 end      +10      +20      +30
   │                 │                   │                   │           │        │        │
   ├──── duration ───┤◄─ 10/15/30 min ──►┤◄─ 10/15/30 min ──►┤           │        │        │
   │                 ▼                   ▼                   ▼           ▼        ▼        ▼
   │        PLANNED_END alert   EXT_1_END alert     EXT_2_END alert   REPEAT   REPEAT   REPEAT …
   │          (once)               (once)              (once)        (every 10 min until End
   │                                                                   or day-end auto-close)
```

### 4.3 Worked Examples

**Example A — ended on time (no alert)**
| Time | Event | Alert |
|---|---|---|
| 10:00 | Started; 45 min → `plannedEndAt` 10:45 | — |
| 10:40 | Ended | — |
| | **Result:** no alert sent (AC-029.2) | |

**Example B — overtime, never extended**
| Time | Event | Alert |
|---|---|---|
| 10:00 | Started; 45 min → 10:45 | — |
| 10:45 | Planned end reached | `OVERTIME_PLANNED_END` |
| 10:55, 11:05 … | Still running, not extended | none (AC-029.3) |
| 11:20 | Ended | — |
| | **Result:** exactly 1 alert | |

**Example C — two extensions, then repeat alerts**
| Time | Event | `currentEndAt` | Alert |
|---|---|---|---|
| 10:00 | Started; 45 min | 10:45 | — |
| 10:45 | Planned end | 10:45 | `OVERTIME_PLANNED_END` |
| 10:47 | Extension 1: +15 min (from 10:45) | 11:00 | — |
| 11:00 | Ext 1 end | 11:00 | `OVERTIME_EXTENSION_1_END` |
| 11:02 | Extension 2: +30 min (from 11:00) | 11:30 | — |
| 11:30 | Ext 2 end | 11:30 | `OVERTIME_EXTENSION_2_END` |
| 11:40 | | | `OVERTIME_REPEAT` |
| 11:50 | | | `OVERTIME_REPEAT` |
| 11:55 | Ended | | — |
| 12:00 | | | none (cancelled) |
| | **Result:** 5 alerts; Extend unavailable after 11:02 | | |

**Example D — one extension only**
| Time | Event | `currentEndAt` | Alert |
|---|---|---|---|
| 14:00 | Started; 30 min | 14:30 | — |
| 14:30 | Planned end | 14:30 | `OVERTIME_PLANNED_END` |
| 14:31 | Extension 1: +10 min | 14:40 | — |
| 14:40 | Ext 1 end | 14:40 | `OVERTIME_EXTENSION_1_END` |
| 14:50 | Still running, no 2nd extension | 14:40 | none |
| 14:52 | Ended | | — |
| | **Result:** 2 alerts | | |

**Example E — repeat alerts until day-end auto-close**
| Time | Event | Alert |
|---|---|---|
| 16:00 | Started; 60 min → 17:00 | — |
| 17:00 | Planned end | `OVERTIME_PLANNED_END` |
| 17:05 | Ext 1 +30 → 17:30 | — |
| 17:30 | Ext 1 end | `OVERTIME_EXTENSION_1_END` |
| 17:31 | Ext 2 +30 → 18:00 | — |
| 18:00 | Ext 2 end | `OVERTIME_EXTENSION_2_END` |
| 18:10, 18:20, … | Not ended | `OVERTIME_REPEAT` each |
| End of day (TBD OI-8) | JOB-03 auto-closes (MOD-06) | repeats stop (EC-22) |

**Example F — extension before planned end (only if OI-10 allows)**
Started 10:00, 45 min. Extended at 10:30 by +15 → `currentEndAt` 11:00. Whether the 10:45 `OVERTIME_PLANNED_END` alert is still sent is **TBD (OI-56)**.

**Example G — late extension whose result is already past**
Started 10:00, 45 min. Alert at 10:45. Interviewer extends at 11:05 by +10. By AC-030.2 the new `currentEndAt` = 10:55, already in the past. Whether the `OVERTIME_EXTENSION_1_END` alert fires immediately, or the extension is calculated from the current time, is **TBD (OI-58)**.

---

## 5. Workflows

### OVT-WF-01 — Schedule Planned-End Alert
| Item | Detail |
|---|---|
| Trigger | EVT-05 InterviewStarted (from MOD-06) |
| FR | FR-029 |

**Main flow**
1. MOD-07 receives EVT-05 with `interviewId` and `plannedEndAt`.
2. JOB-02 records one due alert of type `OVERTIME_PLANNED_END` at `plannedEndAt`.

**Postconditions:** exactly one planned-end alert pending.

---

### OVT-WF-02 — Dispatch Due Alert (JOB-02)
| Item | Detail |
|---|---|
| Trigger | A pending alert's due time is reached |
| Actor | System |
| FR | FR-029, FR-032, FR-033, FR-034 |

**Main flow**
1. JOB-02 finds the pending alert.
2. System re-reads the interview. If `status ≠ IN_PROGRESS`, the alert is discarded (rule 7).
3. System raises **EVT-09 OvertimeAlertDue** with `interviewId`, `alertType`, `recipientUserId` = `interviewerId`, `currentEndAt`, `extensionsUsed`.
4. MOD-08 delivers by email and browser push (FR-034).
5. If `alertType` is `OVERTIME_EXTENSION_2_END` or `OVERTIME_REPEAT`, JOB-02 records the next `OVERTIME_REPEAT` at due time + 10 min.

**Exception flows**
- **E1 – Interview reassigned before the alert is due:** recipient is the interviewer assigned at the due time. Whether reassignment of an In-Progress interview is allowed is **TBD (OI-7)**.
- **E2 – Job runs late:** tolerance **TBD (OI-19)**, NFR-05.

---

### OVT-WF-03 — Extend Interview
| Item | Detail |
|---|---|
| Trigger | Interviewer selects **Extend** and a duration |
| Preconditions | Authenticated; role `INTERVIEWER`; caller is assigned interviewer; `status = IN_PROGRESS`; `extensionsUsed < 2` |
| FR / BR | FR-030, FR-031, BR-13 |

**Main flow**
1. Interviewer opens Extend; the system offers exactly 10, 15, 30 minutes (AC-030.1) and shows extensions used / remaining (AC-031.3).
2. Interviewer selects a duration and confirms.
3. System validates VAL-15 and VAL-16.
4. System creates ENT-04 with `sequence` = `extensionsUsed + 1`.
5. System sets `currentEndAt` = previous `currentEndAt` + minutes; `extensionsUsed` += 1.
6. System raises **EVT-08 InterviewExtended**.
7. JOB-02 records one due alert at the new `currentEndAt` of type `OVERTIME_EXTENSION_1_END` (sequence 1) or `OVERTIME_EXTENSION_2_END` (sequence 2).
8. System returns the updated interview. If `extensionsUsed = 2`, Extend is no longer offered.

**Alternate flows**
- **A1 – Extending before planned end:** allowed or not **TBD (OI-10)**; alert effect **TBD (OI-56)**.
- **A2 – Extending when the computed end is already past:** **TBD (OI-58)**.

**Exception flows**
- **E1 – Duration not 10 / 15 / 30:** **ERR-02 VALIDATION_ERROR** (VAL-15).
- **E2 – 2 extensions already used:** **ERR-08 EXTENSION_LIMIT_REACHED** (EC-07).
- **E3 – Status not `IN_PROGRESS`:** **ERR-06 INVALID_STATE**.
- **E4 – Caller not the assigned interviewer:** **ERR-03 FORBIDDEN**.
- **E5 – Two extension requests at the same time:** at most one succeeds per remaining slot; the total never exceeds 2 (OVT-AC-04).

**Postconditions:** `extensionsUsed` ∈ {1, 2}; `currentEndAt` updated; one new end-of-extension alert pending.

---

### OVT-WF-04 — Stop Alerts on End or Auto-Close
| Item | Detail |
|---|---|
| Trigger | EVT-06 InterviewEnded or EVT-07 InterviewAutoClosed (from MOD-06) |
| FR | FR-027 (AC-027.1), FR-028 (AC-028.1), FR-033 (AC-033.2) |

**Main flow**
1. MOD-07 receives the event.
2. JOB-02 removes all pending alerts for the interview, including repeat alerts.

**Postconditions:** no alert is sent for that interview afterwards (EC-17, EC-22).

---

## 6. Validations

| VAL | Applied at | Enforcement |
|---|---|---|
| VAL-15 | OVT-API-01 | `minutes` ∈ {10, 15, 30}; otherwise ERR-02. UI offers only these values. |
| VAL-16 | OVT-API-01 | `extensionsUsed < 2`, `status = IN_PROGRESS`, caller = `interviewerId`; otherwise ERR-08 / ERR-06 / ERR-03. Enforced atomically so concurrent requests cannot exceed 2. |
| (FR-021 pattern) | OVT-API-01 | Extension time and resulting `currentEndAt` are server-calculated; client-supplied end times are ignored. |

---

## 7. Business Rules

| BR | Application in MOD-07 |
|---|---|
| BR-13 | Extension of 10, 15 or 30 min; max 2; only by the assigned interviewer. |
| BR-14 | One alert each at planned end, 1st extension end, 2nd extension end. |
| BR-15 | After the 2nd extension expires, repeat every 10 min until ended or auto-closed. |
| BR-19 | Alerts go to the Interviewer only, via email and browser push. |

Values 10/15/30, max 2 and 10-minute repeat are fixed until OI-2 decides whether any are settings.

---

## 8. API Requirements

Conventions: `00-module-index-and-conventions.md` §7.

### OVT-API-01 — Extend Interview
| Item | Detail |
|---|---|
| Method & path | `POST /api/v1/interviews/{interviewId}/extensions` |
| Role | `INTERVIEWER` (assigned only) |
| FR | FR-030, FR-031 |

**Request**
```json
{ "minutes": 15 }
```

**Response 201**
```json
{
  "interviewId": "int-1001",
  "status": "IN_PROGRESS",
  "plannedEndAt": "2026-12-16T10:45:00",
  "currentEndAt": "2026-12-16T11:00:00",
  "extensionsUsed": 1,
  "extensionsRemaining": 1,
  "extensions": [
    { "sequence": 1, "minutes": 15, "createdAt": "2026-12-16T10:47:10" }
  ],
  "isOvertime": false
}
```

**Errors**
| Code | Condition | Example message |
|---|---|---|
| ERR-01 | Not authenticated | — |
| ERR-02 | `minutes` missing or not 10 / 15 / 30 | "Extension must be 10, 15 or 30 minutes." |
| ERR-03 | Not the assigned interviewer / wrong role | — |
| ERR-04 | Interview not found | — |
| ERR-06 | Status not `IN_PROGRESS` | "Only an interview in progress can be extended." |
| ERR-08 | 2 extensions already used | "This interview has already been extended twice." |

```json
{ "error": { "code": "ERR-08", "name": "EXTENSION_LIMIT_REACHED",
  "message": "This interview has already been extended twice." } }
```

### Extension visibility
`extensionsUsed`, `extensionsRemaining`, `currentEndAt` and `isOvertime` are returned on the interviewer's interview list and detail (EXE-API-01, EXE-API-02 in MOD-06). Live countdown / timer display: **TBD (OI-55)**.

### OVT-JOB-02 — Overtime Alert Dispatch (internal, no public API)
| Item | Detail |
|---|---|
| Job | JOB-02 |
| Inputs | EVT-05, EVT-06, EVT-07, EVT-08 |
| Output | EVT-09 OvertimeAlertDue → MOD-08 |
| EVT-09 payload | `interviewId`, `alertType`, `recipientUserId`, `currentEndAt`, `extensionsUsed`, `dueAt` |
| FR | FR-029, FR-032, FR-033, FR-034 |

---

## 9. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-01 AUTH | Authentication, role check |
| Module | MOD-06 EXE | Raises EVT-05 / EVT-06 / EVT-07; sets initial `plannedEndAt` / `currentEndAt` |
| Module | MOD-08 NOT | Delivers EVT-09 alerts by email and browser push |
| Module | MOD-10 ANL | Consumes EVT-08 and interview data for overtime / extension statistics (FR-043) |
| Module | MOD-02 SET | Only if OI-2 makes extension values or repeat interval configurable |
| Events consumed | EVT-05, EVT-06, EVT-07 | |
| Events raised | EVT-08, EVT-09 | |
| Job owned | JOB-02 | |
| External | DEP-1, DEP-2 (via MOD-08) | |

---

## 10. Acceptance Criteria

### 10.1 SRS Acceptance Criteria
| ID | Criterion |
|---|---|
| AC-029.1 | Given an interview started 10:00 with 45 min, not ended, then exactly one alert is sent at 10:45. |
| AC-029.2 | Given the interview ends before 10:45, no alert is sent. |
| AC-029.3 | No repeat alert is sent before an extension or before the 2nd extension expires. |
| AC-030.1 | The extension control offers exactly 10, 15, 30 minutes. |
| AC-030.2 | Given current end time 10:45, when the Interviewer extends by 15, then current end time becomes 11:00. |
| AC-031.1 | Given 0 or 1 extensions used, the Extend action is available. |
| AC-031.2 | Given 2 extensions used, the Extend action is unavailable, and any attempt is refused. |
| AC-031.3 | The number of extensions used is visible to the Interviewer. |
| AC-032.1 | Given one 10-min extension to 10:55, then exactly one alert is sent at 10:55. |
| AC-033.1 | Given the 2nd extension ends at 11:30 and the interview is not ended, then alerts are sent at 11:30, 11:40, 11:50, … |
| AC-033.2 | When the Interviewer ends the interview at 11:45, then no alert is sent at 11:50 or later. |
| AC-034.1 | Each alert is delivered by both email and browser push. |
| AC-034.2 | No alert is sent to TA, Receptionist or candidate. |

### 10.2 Module Acceptance Criteria
| ID | Criterion |
|---|---|
| OVT-AC-01 | Given `minutes = 20`, when OVT-API-01 is called, then ERR-02 is returned and `extensionsUsed` is unchanged. |
| OVT-AC-02 | Given `extensionsUsed = 2`, when OVT-API-01 is called, then ERR-08 is returned and no ENT-04 is created. |
| OVT-AC-03 | Given status `CHECKED_IN`, `COMPLETED` or `AUTO_CLOSED`, when OVT-API-01 is called, then ERR-06 is returned. |
| OVT-AC-04 | Given `extensionsUsed = 1` and two extension requests at the same moment, then exactly one succeeds and the other returns ERR-08. |
| OVT-AC-05 | Given Example C (§4.3), then exactly these alerts are sent: 10:45 PLANNED_END, 11:00 EXTENSION_1_END, 11:30 EXTENSION_2_END, 11:40 REPEAT, 11:50 REPEAT — and none at 12:00. |
| OVT-AC-06 | Given Example B, then exactly one alert is sent in total. |
| OVT-AC-07 | Given Example D, then no alert is sent between 14:40 and 14:52. |
| OVT-AC-08 | Given an interview auto-closed by JOB-03 during repeat alerts, then no alert is sent after the auto-close time. |
| OVT-AC-09 | Given Interviewer B calls OVT-API-01 on Interviewer A's interview, then ERR-03 is returned. |
| OVT-AC-10 | Every EVT-09 has `recipientUserId` equal to the interview's assigned interviewer. |
| OVT-AC-11 | Given a successful 2nd extension, the Extend control is no longer shown for that interview. |

---

## 11. Edge Cases

| EC | Scenario | Handling in MOD-07 |
|---|---|---|
| EC-07 | 3rd extension attempt | ERR-08; control hidden (OVT-WF-03 E2) |
| EC-08 | Interview continues after 2nd extension | Repeat every 10 min (OVT-WF-02 step 5) |
| EC-16 | Ended before planned end | Pending alert discarded (OVT-WF-04) |
| EC-17 | Ended between repeat alerts | No further alerts (OVT-WF-04) |
| EC-21 | Browser push blocked | Email still delivered (MOD-08) |
| EC-22 | Day ends during repeat alerts | Alerts stop on EVT-07 (OVT-WF-04) |

---

## 12. Open Items

| ID | Question | Impact |
|---|---|---|
| OI-2 | Are extension options, max count or repeat interval configurable? | §7 fixed values |
| OI-7 | Can an In-Progress interview be reassigned? | Alert recipient (OVT-WF-02 E1) |
| OI-10 | Can the interviewer extend before planned end? | OVT-WF-03 A1 |
| OI-19 | Alert delivery timing tolerance | JOB-02 |
| **OI-55** | Should the interviewer screen show a live timer / remaining time? | Interviewer UI |
| **OI-56** | If extended before planned end (if OI-10 allows), is the planned-end alert still sent? | §4.3 Example F |
| **OI-58** | If an extension's computed end (previous end + minutes) is already in the past, is the alert sent immediately, or is the extension counted from the current time? | §4.3 Example G, OVT-WF-03 A2 |

---

## 13. Traceability Matrix

| FR | Workflow | API / Job | VAL | BR | PERM | Acceptance Criteria | EC |
|---|---|---|---|---|---|---|---|
| FR-029 | OVT-WF-01, OVT-WF-02 | JOB-02 | — | BR-14 | PERM-16 | AC-029.1–AC-029.3, OVT-AC-05, OVT-AC-06 | EC-16 |
| FR-030 | OVT-WF-03 | OVT-API-01 | VAL-15 | BR-13 | PERM-15 | AC-030.1, AC-030.2, OVT-AC-01, OVT-AC-03, OVT-AC-09 | — |
| FR-031 | OVT-WF-03 | OVT-API-01 | VAL-16 | BR-13 | PERM-15 | AC-031.1–AC-031.3, OVT-AC-02, OVT-AC-04, OVT-AC-11 | EC-07 |
| FR-032 | OVT-WF-02, OVT-WF-03 | JOB-02 | — | BR-14 | PERM-16 | AC-032.1, OVT-AC-05, OVT-AC-07 | — |
| FR-033 | OVT-WF-02, OVT-WF-04 | JOB-02 | — | BR-15 | PERM-16 | AC-033.1, AC-033.2, OVT-AC-05, OVT-AC-08 | EC-08, EC-17, EC-22 |
| FR-034 | OVT-WF-02 | JOB-02 → MOD-08 | — | BR-19 | PERM-16 | AC-034.1, AC-034.2, OVT-AC-10 | EC-21 |
