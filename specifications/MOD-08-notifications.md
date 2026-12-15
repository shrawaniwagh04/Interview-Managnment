# MOD-08 — Notifications (NOT)
# Interview Tracking System — Module Specification

| Field | Value |
|---|---|
| Module ID | MOD-08 |
| Code | NOT |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent documents | `SRS.md` v1.0, `00-module-index-and-conventions.md` v1.0 |
| Status | Specification only — no implementation |

---

## 1. Overview

### 1.1 Purpose
Delivers every system notification to the assigned Interviewer by **email and browser push**: interview scheduled, rescheduled, reassigned (to and from), candidate arrived, and overtime alerts raised by MOD-07. Candidates never receive notifications.

### 1.2 Actors
| Actor | Role in this module |
|---|---|
| Interviewer | Only recipient of notifications; registers their browser for push |
| System | Converts domain events into notifications and sends them |

### 1.3 In Scope
- Notification types and the events that trigger them
- Delivery on both channels: email (DEP-1) and browser push (DEP-2)
- Browser push subscription registration for Interviewers
- Delivery logging (ENT-06)

### 1.4 Out of Scope
- Deciding **when** overtime alerts are due → MOD-07
- Notifications to TA, Receptionist or candidates (BR-19, FR-039, D-23)
- In-app notification inbox (channels approved are email and browser push only, D-13)
- Notifications on cancellation (no cancellation exists, FR-015)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-035, FR-036, FR-037, FR-038, FR-039; delivery for FR-029, FR-032, FR-033, FR-034 |
| BR | BR-19 |
| PERM | PERM-16 |
| NFR | NFR-01, NFR-02, NFR-04, NFR-05, NFR-06 |
| DEP | DEP-1 (email), DEP-2 (browser push) |
| EC | EC-05, EC-18, EC-21 |
| OI | OI-3, OI-19, OI-32, OI-50, OI-59 |

---

## 2. Functionality

| # | Feature | FR |
|---|---|---|
| NOT-F-01 | Notify interviewer when an interview is scheduled for them | FR-035 |
| NOT-F-02 | Notify interviewer when their interview is rescheduled | FR-036 |
| NOT-F-03 | Notify the new interviewer on reassignment | FR-037 (AC-037.1) |
| NOT-F-04 | Notify the previous interviewer on reassignment | FR-037 (AC-037.2) |
| NOT-F-05 | Notify interviewer(s) when the candidate checks in | FR-038 |
| NOT-F-06 | Deliver overtime alerts raised by MOD-07 | FR-029, FR-032, FR-033, FR-034 |
| NOT-F-07 | Send every notification by both email and browser push | FR-034, NFR-06 |
| NOT-F-08 | Never send any notification to a candidate | FR-039 |
| NOT-F-09 | Interviewer registers / removes browser push subscription | NFR-06, DEP-2 |

---

## 3. Data

### 3.1 Entities Used
| Entity | Access | Fields |
|---|---|---|
| ENT-06 NotificationLog | Create / Read | all |
| ENT-07 PushSubscription | Create / Delete / Read | all |
| ENT-01 User | Read | `userId`, `email`, `role` of recipient |
| ENT-03 Interview | Read | `interviewerId`, `scheduledDate`, `scheduledStartTime`, `plannedDurationMin`, `currentEndAt`, `extensionsUsed` |
| ENT-02 Candidate | Read | `name` (never `email` / `phone` as a recipient) |

### 3.2 Notification Type Enum

| Type ID | `type` value | Trigger | Recipient | FR |
|---|---|---|---|---|
| NT-01 | `INTERVIEW_SCHEDULED` | EVT-01 | Assigned interviewer | FR-035 |
| NT-02 | `INTERVIEW_RESCHEDULED` | EVT-02 | Assigned interviewer | FR-036 |
| NT-03 | `INTERVIEW_ASSIGNED` | EVT-03 | New interviewer | FR-037 |
| NT-04 | `INTERVIEW_UNASSIGNED` | EVT-03 | Previous interviewer | FR-037 |
| NT-05 | `CANDIDATE_ARRIVED` | EVT-04 | Interviewer of each of the candidate's interviews that day | FR-038 |
| NT-06 | `OVERTIME_PLANNED_END` | EVT-09 | Assigned interviewer | FR-029 |
| NT-07 | `OVERTIME_EXTENSION_1_END` | EVT-09 | Assigned interviewer | FR-032 |
| NT-08 | `OVERTIME_EXTENSION_2_END` | EVT-09 | Assigned interviewer | FR-032 |
| NT-09 | `OVERTIME_REPEAT` | EVT-09 | Assigned interviewer | FR-033 |

### 3.3 Message Content per Type

Only fields stated in approved acceptance criteria are marked **Approved**. All other content fields, and all message wording, subject lines and templates, are **TBD (OI-59)**.

| Type | Approved content fields | Content fields TBD (OI-59) |
|---|---|---|
| NT-01 `INTERVIEW_SCHEDULED` | candidate name, date, time, duration (AC-035.1) | position |
| NT-02 `INTERVIEW_RESCHEDULED` | new date, new time (AC-036.1) | candidate name, previous date/time, duration |
| NT-03 `INTERVIEW_ASSIGNED` | (assignment notice — AC-037.1) | candidate name, date, time, duration |
| NT-04 `INTERVIEW_UNASSIGNED` | (no-longer-assigned notice — AC-037.2) | candidate name, date, time |
| NT-05 `CANDIDATE_ARRIVED` | (arrival notice — AC-038.1) | candidate name, check-in time, scheduled start |
| NT-06 `OVERTIME_PLANNED_END` | (alert — AC-029.1) | candidate name, planned end time, extensions remaining |
| NT-07 `OVERTIME_EXTENSION_1_END` | (alert — AC-032.1) | candidate name, current end time, extensions remaining |
| NT-08 `OVERTIME_EXTENSION_2_END` | (alert — FR-032) | candidate name, current end time, "no extensions remaining" |
| NT-09 `OVERTIME_REPEAT` | (alert — AC-033.1) | candidate name, minutes over time |

Sender email address: **TBD (OI-59)**.

---

## 4. Workflows

### NOT-WF-01 — Register Browser Push Subscription
| Item | Detail |
|---|---|
| Trigger | Interviewer allows browser notifications |
| Preconditions | Authenticated; role `INTERVIEWER`; browser supports push (DEP-2) |
| FR | FR-034, NFR-06 |

**Main flow**
1. Browser asks the Interviewer for notification permission.
2. Interviewer grants permission.
3. Client sends the browser-provided subscription to NOT-API-01.
4. System stores ENT-07 against the Interviewer.

**Alternate / exception flows**
- **A1 – Permission denied / push blocked:** no subscription stored; the Interviewer still receives every notification by email (EC-21).
- **A2 – Interviewer uses several browsers:** one ENT-07 per browser; push is sent to each.
- **E1 – Caller is TA or Receptionist:** **ERR-03 FORBIDDEN** (only Interviewers receive notifications, BR-19).

---

### NOT-WF-02 — Event-Driven Interview Notifications (NT-01 to NT-05)
| Item | Detail |
|---|---|
| Trigger | EVT-01, EVT-02, EVT-03 or EVT-04 |
| Actor | System |
| FR | FR-035, FR-036, FR-037, FR-038 |

**Main flow**
1. MOD-08 receives the event.
2. System determines type and recipient(s):

| Event | Type(s) | Recipient(s) |
|---|---|---|
| EVT-01 InterviewScheduled | NT-01 | `interviewerId` |
| EVT-02 InterviewRescheduled | NT-02 | `interviewerId` |
| EVT-03 InterviewReassigned | NT-03 + NT-04 | new interviewer + previous interviewer |
| EVT-04 CandidateCheckedIn | NT-05 | interviewer of each of the candidate's interviews that day — one notification per interview |

3. System builds the message with the fields in §3.3.
4. System sends the message by **email** to the recipient's account email and by **browser push** to each of the recipient's ENT-07 subscriptions (NOT-WF-04).
5. System writes one ENT-06 per channel per recipient.

**Alternate flows**
- **A1 – No-Show interview rescheduled (FR-014):** EVT-02 → NT-02, same as any reschedule.
- **A2 – Late check-in after No-Show (FR-023):** EVT-04 → NT-05, same as any check-in.
- **A3 – Reschedule and reassignment saved together:** both events are processed; new interviewer receives NT-03, previous interviewer NT-04, and NT-02 goes to the interviewer assigned after the save.
- **A4 – Recipient account inactive:** depends on deactivation, **TBD (OI-3)**.

**Exception flows**
- **E1 – Recipient is not role `INTERVIEWER`:** notification not sent (NOT-AC-03).
- **E2 – Delivery fails:** NOT-WF-05.

---

### NOT-WF-03 — Overtime Alert Delivery (NT-06 to NT-09)
| Item | Detail |
|---|---|
| Trigger | EVT-09 OvertimeAlertDue from MOD-07 |
| Actor | System |
| FR | FR-029, FR-032, FR-033, FR-034 |

**Main flow**
1. MOD-08 receives EVT-09 with `interviewId`, `alertType`, `recipientUserId`, `currentEndAt`, `extensionsUsed`, `dueAt`.
2. System maps `alertType` to NT-06 / NT-07 / NT-08 / NT-09.
3. System sends by email and browser push to `recipientUserId` only (AC-034.1, AC-034.2).
4. System writes ENT-06 per channel.

**Notes**
- MOD-08 does not decide timing; it sends each EVT-09 it receives. MOD-07 guarantees no EVT-09 after End or Auto-Close.
- Delivery latency target: **TBD (OI-19)**, NFR-05.

---

### NOT-WF-04 — Channel Delivery
| Item | Detail |
|---|---|
| Trigger | Any notification built in NOT-WF-02 or NOT-WF-03 |
| FR / NFR | FR-034, NFR-06 |

**Main flow**
1. **Email:** send to ENT-01 `email` of the recipient via DEP-1.
2. **Browser push:** send to every ENT-07 of the recipient via DEP-2.
3. Record ENT-06 with `channel`, `triggerAt`, `sentAt`, `deliveryStatus`.

**Alternate flows**
- **A1 – No push subscription:** email only; ENT-06 for push is not created (EC-21).
- **A2 – Push endpoint no longer valid (browser reports it expired):** the ENT-07 is removed; email unaffected.

---

### NOT-WF-05 — Delivery Failure
| Item | Detail |
|---|---|
| Trigger | DEP-1 or DEP-2 reports a failure |

**Main flow**
1. ENT-06 `deliveryStatus` = `FAILED`.
2. Failure on one channel does not block the other channel.
3. Retry count, interval and any escalation: **TBD (OI-50)**.

---

### NOT-WF-06 — Remove Push Subscription
| Item | Detail |
|---|---|
| Trigger | Interviewer disables notifications in that browser, or logs out of it |
| Preconditions | Authenticated; role `INTERVIEWER`; subscription belongs to caller |

**Main flow**
1. Client calls NOT-API-02.
2. System deletes the ENT-07.
3. Email delivery continues unchanged.

**Exception flows:** subscription of another user → **ERR-03**; not found → **ERR-04**.

---

## 5. Validations

| Rule | Applied at | Enforcement | Ref |
|---|---|---|---|
| Recipient role must be `INTERVIEWER` | NOT-WF-02, NOT-WF-03 | Notification discarded otherwise | BR-19 |
| Candidate email / phone never used as a recipient | NOT-WF-02, NOT-WF-03, NOT-WF-04 | No code path addresses ENT-02 contact fields | FR-039 |
| Push subscription only for role `INTERVIEWER`, owned by caller | NOT-API-01, NOT-API-02 | ERR-03 otherwise | NFR-02 |
| Push subscription body present and well-formed | NOT-API-01 | ERR-02 otherwise | — |

No SRS VAL-xx rule belongs to this module.

---

## 6. Business Rules

| BR | Application in MOD-08 |
|---|---|
| BR-19 | All notifications and alerts go only to the Interviewer, by email and browser push. |
| BR-22 | Dates and times in messages use the single office time zone. |

---

## 7. API Requirements

Conventions: `00-module-index-and-conventions.md` §7. Push protocol details (keys, payload encryption) are part of technical design, **TBD (OI-32)**.

### NOT-API-01 — Register Push Subscription
| Item | Detail |
|---|---|
| Method & path | `POST /api/v1/notifications/push-subscriptions` |
| Role | `INTERVIEWER` |
| FR / NFR | FR-034, NFR-06 |

**Request**
```json
{
  "endpointDetails": { "endpoint": "<browser-provided>", "keys": { "...": "..." } }
}
```

**Response 201**
```json
{ "subscriptionId": "sub-301", "createdAt": "2026-12-16T09:00:04" }
```

**Errors:** ERR-01, ERR-02 (missing / malformed body), ERR-03 (TA or Receptionist).

---

### NOT-API-02 — Remove Push Subscription
| Item | Detail |
|---|---|
| Method & path | `DELETE /api/v1/notifications/push-subscriptions/{subscriptionId}` |
| Role | `INTERVIEWER` (owner only) |

**Response 204** — no body.

**Errors:** ERR-01, ERR-03 (not owner / wrong role), ERR-04.

---

### NOT-INT-01 — Notification Dispatch (internal, no public API)
| Item | Detail |
|---|---|
| Inputs | EVT-01, EVT-02, EVT-03, EVT-04, EVT-09 |
| Output | Email (DEP-1), browser push (DEP-2), ENT-06 records |

**Logical push payload**
```json
{
  "type": "OVERTIME_EXTENSION_1_END",
  "interviewId": "int-1001",
  "title": "<TBD OI-59>",
  "body": "<TBD OI-59>"
}
```

**Logical NotificationLog record**
```json
{
  "notificationId": "ntf-9001",
  "type": "INTERVIEW_SCHEDULED",
  "interviewId": "int-1001",
  "recipientUserId": "usr-21",
  "channel": "EMAIL",
  "triggerAt": "2026-12-15T15:10:00",
  "sentAt": "2026-12-15T15:10:02",
  "deliveryStatus": "SENT"
}
```

There is no API for listing notifications: no in-app inbox is approved (D-13).

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Module | MOD-01 AUTH | Authentication; recipient email and role |
| Module | MOD-04 SCH | Raises EVT-01, EVT-02, EVT-03 |
| Module | MOD-05 REC | Raises EVT-04 |
| Module | MOD-07 OVT | Raises EVT-09 |
| Events consumed | EVT-01, EVT-02, EVT-03, EVT-04, EVT-09 | |
| External | DEP-1 Email delivery service | Email channel |
| External | DEP-2 Browser push support | Push channel |

---

## 9. Acceptance Criteria

### 9.1 SRS Acceptance Criteria
| ID | Criterion |
|---|---|
| AC-035.1 | When an interview is scheduled for Interviewer X, X receives a notification with candidate name, date, time and duration. |
| AC-036.1 | When X's interview is rescheduled, X receives a notification with the new date and time. |
| AC-037.1 | When an interview is reassigned from A to B, B receives an assignment notification. |
| AC-037.2 | A receives a notification that the interview is no longer assigned to them. |
| AC-038.1 | When a candidate is checked in, the Interviewer of each of that candidate's interviews that day is notified. |
| AC-039.1 | No email or message is sent to a candidate address by any action. |
| AC-034.1 | Each alert is delivered by both email and browser push. |
| AC-034.2 | No alert is sent to TA, Receptionist or candidate. |

### 9.2 Module Acceptance Criteria
| ID | Criterion |
|---|---|
| NOT-AC-01 | Given Interviewer X has one push subscription, when EVT-01 is raised for X's interview, then X receives one email and one push, and two ENT-06 records (EMAIL, PUSH) exist with type `INTERVIEW_SCHEDULED`. |
| NOT-AC-02 | Given Interviewer X has no push subscription, when any notification is sent to X, then X receives the email and no push is attempted. |
| NOT-AC-03 | Given any event, no notification is ever addressed to a TA, Receptionist, or candidate email / phone. |
| NOT-AC-04 | Given a candidate with two interviews today with interviewers A and B, when checked in, then A and B each receive one `CANDIDATE_ARRIVED` notification. |
| NOT-AC-05 | Given a reassignment from A to B, then B receives `INTERVIEW_ASSIGNED` and A receives `INTERVIEW_UNASSIGNED`. |
| NOT-AC-06 | Given an EVT-09 of type `OVERTIME_REPEAT`, then the recipient receives it on both channels with type `OVERTIME_REPEAT`. |
| NOT-AC-07 | Given the email service fails for one notification, then the push for the same notification is still sent and the email ENT-06 is `FAILED`. |
| NOT-AC-08 | Given a TA calls NOT-API-01, then ERR-03 is returned and no ENT-07 is created. |
| NOT-AC-09 | Given Interviewer A calls NOT-API-02 on B's subscription, then ERR-03 is returned and the subscription remains. |
| NOT-AC-10 | Given a late check-in after No-Show, then `CANDIDATE_ARRIVED` is sent to the interviewer. |

---

## 10. Edge Cases

| EC | Scenario | Handling in MOD-08 |
|---|---|---|
| EC-05 | Interviewer unavailable; TA changes interviewer | NT-03 to new, NT-04 to previous |
| EC-18 | Interview reassigned A → B | NT-03 to B, NT-04 to A |
| EC-21 | Browser push blocked | Email still delivered (NOT-WF-01 A1, NOT-WF-04 A1) |

---

## 11. Open Items

| ID | Question | Impact |
|---|---|---|
| OI-3 | Can user accounts be deactivated? Notifications to inactive users? | NOT-WF-02 A4 |
| OI-19 | Notification / alert delivery latency target | NOT-WF-03 |
| OI-32 | Push protocol and technical design | NOT-API-01 |
| **OI-50** | Notification delivery failure: retry policy (count, interval, escalation) | NOT-WF-05, ENT-06 |
| **OI-59** | Notification content fields not stated in acceptance criteria, message wording / subject lines / templates, and sender email address | §3.3 |

---

## 12. Traceability Matrix

| FR | Workflow | API / Internal | Type(s) | BR | PERM | Acceptance Criteria | EC |
|---|---|---|---|---|---|---|---|
| FR-035 | NOT-WF-02, NOT-WF-04 | NOT-INT-01 | NT-01 | BR-19 | PERM-16 | AC-035.1, NOT-AC-01 | — |
| FR-036 | NOT-WF-02, NOT-WF-04 | NOT-INT-01 | NT-02 | BR-19 | PERM-16 | AC-036.1 | — |
| FR-037 | NOT-WF-02, NOT-WF-04 | NOT-INT-01 | NT-03, NT-04 | BR-19 | PERM-16 | AC-037.1, AC-037.2, NOT-AC-05 | EC-05, EC-18 |
| FR-038 | NOT-WF-02, NOT-WF-04 | NOT-INT-01 | NT-05 | BR-19 | PERM-16 | AC-038.1, NOT-AC-04, NOT-AC-10 | — |
| FR-039 | NOT-WF-02, NOT-WF-03 | — | — | BR-19 | — | AC-039.1, NOT-AC-03 | — |
| FR-029, FR-032, FR-033 | NOT-WF-03, NOT-WF-04 | NOT-INT-01 | NT-06 – NT-09 | BR-19 | PERM-16 | NOT-AC-06 | — |
| FR-034 | NOT-WF-01, NOT-WF-04, NOT-WF-05, NOT-WF-06 | NOT-API-01, NOT-API-02 | all | BR-19 | PERM-16 | AC-034.1, AC-034.2, NOT-AC-01, NOT-AC-02, NOT-AC-07, NOT-AC-08, NOT-AC-09 | EC-21 |
