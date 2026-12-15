# MOD-09 — No-Show Handling (NSH)

| Field | Value |
|---|---|
| Module ID / Code | MOD-09 / NSH |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0, `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Automatically marks an interview `NO_SHOW` when the candidate has not checked in by 15 minutes after the scheduled start time. Owns scheduled job **JOB-01**. Reversal of a No-Show (late check-in, reschedule) is performed by MOD-05 and MOD-04 and is documented here as dependent behaviour.

### 1.2 Actors
| Actor | Role in module |
|---|---|
| System (JOB-01) | Evaluates and sets `NO_SHOW` |
| Receptionist (via MOD-05) | Reverts `NO_SHOW` by late check-in |
| TA (via MOD-04) | Reschedules a `NO_SHOW` interview |

There is no user-initiated action in this module.

### 1.3 In Scope
- Planning a No-Show evaluation for each interview at scheduled start + 15 minutes
- Re-planning after reschedule
- Evaluating and setting `NO_SHOW`
- Raising EVT-10

### 1.4 Out of Scope
- Manual No-Show marking by any user (D-22: automatic)
- Notifications on No-Show (not in approved notification list D-23 / FR-035–FR-039)
- Late check-in (MOD-05, FR-023) and reschedule (MOD-04, FR-014)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-040 (owned); FR-014, FR-023 (dependent behaviour) |
| BR | BR-10, BR-16, BR-17, BR-22 |
| VAL | — (no user input) |
| PERM | — (system only) |
| NFR | NFR-04, NFR-05 |
| EC | EC-01, EC-02, EC-03, EC-12 |
| OI | OI-2, OI-6, OI-19, OI-25, OI-44, OI-47 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| F-1 | For every interview, plan an evaluation at `scheduledDate` + `scheduledStartTime` + 15 min (office time zone) | FR-040 |
| F-2 | At evaluation time, if status is `SCHEDULED` and the candidate has no check-in for `scheduledDate`, set `NO_SHOW` | FR-040, BR-16 |
| F-3 | Do not mark interviews whose candidate checked in earlier that day for another round | FR-040 (AC-040.3), BR-10 |
| F-4 | Replace the planned evaluation when the interview is rescheduled | FR-014, FR-040 |
| F-5 | Raise EVT-10 InterviewMarkedNoShow | FR-040 |

The 15-minute grace period is fixed by D-22. Whether TA can change it is **TBD (OI-2)**.

---

## 3. Data

### 3.1 Entities Updated
| Entity | Field | Change |
|---|---|---|
| ENT-03 Interview | status | `SCHEDULED` → `NO_SHOW` (T-2) only |

### 3.2 Entities Read
| Entity | Purpose |
|---|---|
| ENT-03 Interview | `status`, `scheduledDate`, `scheduledStartTime`, `candidateId` |
| ENT-05 CheckIn | Existence of check-in for (`candidateId`, `scheduledDate`) |
| ENT-08 Setting | Grace period, only if made configurable (OI-2) |

### 3.3 Internal Planning Record (logical)
| Field | Meaning |
|---|---|
| interviewId | Interview to evaluate |
| evaluateAt | `scheduledDate` + `scheduledStartTime` + 15 min |
| state | `PENDING` \| `DONE` \| `SUPERSEDED` |

This describes required behaviour only; how it is stored or scheduled is a technical design decision.

---

## 4. Workflows

### NSH-WF-01 — Plan No-Show evaluation
| Item | Detail |
|---|---|
| Trigger | EVT-01 InterviewScheduled |
| Refs | FR-040 |

**Main flow**
1. Receive EVT-01 with interview id, scheduled date and start time.
2. Compute `evaluateAt` = scheduled start + 15 min.
3. Create a `PENDING` evaluation for the interview.

**Exception**: `evaluateAt` already in the past when the interview is created → behaviour **TBD (OI-25)**.

---

### NSH-WF-02 — Re-plan after reschedule
| Item | Detail |
|---|---|
| Trigger | EVT-02 InterviewRescheduled |
| Refs | FR-012, FR-014, FR-040 |

**Main flow**
1. Receive EVT-02 with the new scheduled date and start time.
2. Mark any `PENDING` evaluation for the interview `SUPERSEDED`.
3. Create a new `PENDING` evaluation at new start + 15 min.

Applies equally to interviews rescheduled from `SCHEDULED` and from `NO_SHOW` (FR-014): a rescheduled No-Show can become `NO_SHOW` again if the candidate again does not arrive.

---

### NSH-WF-03 — Evaluate No-Show (JOB-01)
| Item | Detail |
|---|---|
| Trigger | `evaluateAt` reached for a `PENDING` evaluation |
| Actor | System |
| Refs | FR-040, BR-10, BR-16 |

**Main flow**
1. Load the interview.
2. If status ≠ `SCHEDULED` → mark evaluation `DONE`; stop (no change).
3. Check for an ENT-05 CheckIn for (`candidateId`, `scheduledDate`).
4. If a check-in exists → mark evaluation `DONE`; stop (AC-040.3).
5. Otherwise set status `NO_SHOW` (T-2). The status check and update are a single atomic step so a concurrent check-in is never lost.
6. Raise **EVT-10 InterviewMarkedNoShow**.
7. Mark evaluation `DONE`.

**Alternate flow A1 — Check-in races with evaluation (REC-EC-01)**
- If check-in commits first → step 2 or 4 stops evaluation; status stays `CHECKED_IN`.
- If evaluation commits first → status `NO_SHOW`; the check-in then reverts it to `CHECKED_IN` via MOD-05 (FR-023).
- Final status is `CHECKED_IN` in both orders.

**Alternate flow A2 — Evaluation runs late (e.g. system downtime)**
- Allowed delay after `evaluateAt` is **TBD (OI-19)** per NFR-05.
- Whether overdue evaluations run on recovery: **TBD (OI-47)**.

**Postconditions**: interview `NO_SHOW` or unchanged; EVT-10 raised only when status changed.

---

### NSH-WF-04 — No-Show reversal (dependent, performed elsewhere)
| Path | Performed by | Result |
|---|---|---|
| Late check-in | MOD-05 REC-WF-02 A2 (FR-023) | `NO_SHOW` → `CHECKED_IN`; no new evaluation needed |
| Reschedule | MOD-04 SCH-WF-02 (FR-014) | `NO_SHOW` → `SCHEDULED`; NSH-WF-02 plans a new evaluation |

Latest time a late check-in is allowed: **TBD (OI-6)**.

---

## 5. Validations

No user input. Internal consistency checks:

| ID | Check | Where |
|---|---|---|
| NSH-CHK-01 | Only `SCHEDULED` interviews may become `NO_SHOW` | NSH-WF-03 step 2 |
| NSH-CHK-02 | A candidate checked in on the interview's date is never marked `NO_SHOW` | NSH-WF-03 step 4 |
| NSH-CHK-03 | Only the latest planned evaluation for an interview may act | NSH-WF-02 step 2 |

---

## 6. Business Rules

| ID | Rule | Application in this module |
|---|---|---|
| BR-10 | One check-in per day covers all rounds | NSH-WF-03 step 3 uses check-in by candidate and date, not by interview |
| BR-16 | No check-in 15 min after scheduled start → No-Show | NSH-WF-01, NSH-WF-03 |
| BR-17 | No-Show reversible by late check-in or reschedule | NSH-WF-04 (via MOD-05, MOD-04) |
| BR-22 | Single office time zone | `evaluateAt` computed in office time zone |

---

## 7. API Requirements

This module exposes **no external API**. No user can mark or unmark No-Show directly (D-22). The `NO_SHOW` status is visible through:

| Consumer | Endpoint |
|---|---|
| TA | SCH-API-02, SCH-API-03 (MOD-04) |
| Receptionist | REC-API-01 (MOD-05) |
| Interviewer | Interviewer list (MOD-06) |
| Analytics | MOD-10 |

### NSH-API-01 — Internal interface: event consumption
| Item | Value |
|---|---|
| Type | Internal (not exposed over HTTP) |
| Consumes | EVT-01 InterviewScheduled, EVT-02 InterviewRescheduled |
| Produces | EVT-10 InterviewMarkedNoShow |

EVT-10 payload (logical):
```json
{
  "event": "EVT-10",
  "name": "InterviewMarkedNoShow",
  "interviewId": "int-5001",
  "candidateId": "cand-1001",
  "interviewerId": "user-2001",
  "scheduledById": "user-0101",
  "scheduledDate": "2026-12-20",
  "scheduledStartTime": "10:00",
  "markedAt": "2026-12-20T10:15:00"
}
```

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-04 SCH | Source of EVT-01, EVT-02; reschedule of No-Show |
| Module | MOD-05 REC | Check-in records; late check-in reversal |
| Module | MOD-02 SET | Grace period, if configurable (OI-2) |
| Module | MOD-10 ANL | Consumes EVT-10 for status breakdown (FR-042) |
| Job | JOB-01 | Owned by this module |
| NFR | NFR-05 | Time-based processing without user action |
| External | — | None |

MOD-08 does **not** consume EVT-10: no No-Show notification is approved (D-23).

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria (restated)
| ID | Criterion |
|---|---|
| AC-040.1 | Given a 10:00 interview with no check-in, at 10:15 status becomes **No-Show**. |
| AC-040.2 | Given check-in at 10:14, status does not become No-Show. |
| AC-040.3 | Given the candidate already checked in earlier that day for another round, the interview is not marked No-Show. |
| AC-022.2 | (from FR-022) A later round on a day the candidate is checked in is not marked No-Show. |
| AC-014.1 | (from FR-014) A rescheduled No-Show becomes **Scheduled**. |
| AC-023.1 | (from FR-023) A late check-in turns **No-Show** into **Checked-In**. |

### 9.2 Module-Level Acceptance Criteria
| ID | Given | When | Then | Ref |
|---|---|---|---|---|
| NSH-AC-01 | An interview is created for 2026-12-20 10:00 | — | A pending evaluation exists for 2026-12-20 10:15 | NSH-WF-01 |
| NSH-AC-02 | Interview 10:00 rescheduled to 11:30 | — | 10:15 evaluation superseded; new evaluation at 11:45; nothing happens at 10:15 | NSH-WF-02 |
| NSH-AC-03 | Interview rescheduled from `NO_SHOW` to next day 09:00; no check-in next day | 09:15 next day | Status becomes `NO_SHOW` again | FR-014, FR-040 |
| NSH-AC-04 | Status is `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED` or `AUTO_CLOSED` at evaluation time | Evaluation runs | No change; no EVT-10 | NSH-CHK-01 |
| NSH-AC-05 | Interview marked `NO_SHOW` | — | EVT-10 raised exactly once | NSH-WF-03 |
| NSH-AC-06 | Interview marked `NO_SHOW` | — | No email or push notification sent to anyone | D-23 |
| NSH-AC-07 | Check-in and evaluation occur at the same moment | Both complete | Final status `CHECKED_IN` | NSH-WF-03 A1 |
| NSH-AC-08 | Any user session | Attempts to set or clear `NO_SHOW` directly | No such capability exists | §7 |

---

## 10. Edge Cases

| ID | Scenario | Behaviour |
|---|---|---|
| EC-01 | Candidate checks in at 10:14 for 10:00 interview | Not No-Show |
| EC-02 | Candidate arrives after No-Show | MOD-05 reverts to `CHECKED_IN` |
| EC-03 | Candidate never arrives | `NO_SHOW` at +15 min; TA may reschedule |
| EC-12 | Several rounds same day, checked in for the first | Later rounds not marked No-Show |
| NSH-EC-01 | Candidate checked in for 10:00 round but never shows again; 14:00 round remains `CHECKED_IN` | Not No-Show (check-in is per day). No other rule applies |
| NSH-EC-02 | Candidate has 10:00 and 14:00 rounds, arrives at 13:50 | 10:00 round already `NO_SHOW`; check-in reverts it and sets 14:00 round `CHECKED_IN` (MOD-05 FR-022, FR-023) |
| NSH-EC-03 | Interview created with start time already more than 15 min past | **TBD (OI-25)** |
| NSH-EC-04 | Evaluation missed due to downtime | **TBD (OI-47)**; tolerance **TBD (OI-19)** |
| NSH-EC-05 | Interview rescheduled into a day with an existing check-in | Depends on **OI-44** (MOD-04); if status stays `SCHEDULED`, NSH-WF-03 step 4 still prevents No-Show |

---

## 11. Open Items

| ID | Question | Source |
|---|---|---|
| OI-2 | Is the 15-minute grace period configurable by TA? | SRS |
| OI-6 | Latest time a No-Show candidate can still be checked in | SRS |
| OI-19 | Timing tolerance for scheduled processing | SRS |
| OI-25 | Scheduling in the past / within the grace window | SRS |
| OI-44 | Status of interview rescheduled into a day with existing check-in | MOD-04 |
| **OI-47** | If a No-Show evaluation is missed (e.g. downtime), should it run on recovery, and is there a cut-off? | New (MOD-09) |

---

## 12. Traceability Matrix

| FR | Workflow | API / Interface | Check | BR | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-040 | NSH-WF-01, NSH-WF-02, NSH-WF-03 | NSH-API-01 (EVT-01, EVT-02 in; EVT-10 out) | NSH-CHK-01–03 | BR-10, BR-16, BR-22 | AC-040.1–040.3, AC-022.2, NSH-AC-01–08 |
| FR-014 (dependent) | NSH-WF-02, NSH-WF-04 | NSH-API-01 | NSH-CHK-03 | BR-17 | AC-014.1, NSH-AC-03 |
| FR-023 (dependent) | NSH-WF-04 | — | — | BR-17 | AC-023.1, NSH-AC-07 |
