# Interview Tracking System — Requirement Specification

| Field | Value |
|---|---|
| Document type | Business & Functional Requirement Specification |
| Version | 0.2 |
| Date | 2026-12-15 |
| Status | Requirements confirmed by stakeholder; open items listed in Section 10 |

> **Note:** Every requirement in this document was confirmed by the stakeholder. Nothing here is assumed. Anything not yet confirmed is listed under **Section 10 – Open Items** and must be resolved before design.

---

## 1. Purpose & Scope

### 1.1 Purpose
A web system that manages in-person candidate interviews at a single office. The TA Team schedules interviews, the Receptionist checks the candidate in with a photo, and the Interviewer runs the interview within its planned time, receiving overtime alerts and extending at most twice. The TA Team also gets a dashboard, scheduling analytics and TA-wise statistics.

### 1.2 In Scope
- User account management (by TA Team)
- Candidate management
- Interview scheduling, rescheduling and interviewer reassignment
- Reception check-in with mandatory photo
- Interview start/end tracking, overtime alerts and extensions (max 2)
- Automatic No-Show and automatic day-end closure
- Email and browser-push notifications to interviewers
- Dashboard, scheduling analytics and TA-wise statistics (TA Team only)
- 6-month automatic data deletion

### 1.3 Explicitly Out of Scope (confirmed)
| Item | Confirmation |
|---|---|
| Admin role / TA Manager role | Only 3 roles exist |
| SSO login | Email + password only |
| Virtual / hybrid interviews | In-person only |
| Panel interviews (multiple interviewers in one interview) | One interviewer per interview |
| Meeting room / location management | Not required |
| Cancelling an interview | Not required |
| Change history on interviews | Not required |
| Interview outcome / feedback | Not recorded |
| Candidate notifications | Not required |
| Walk-in / unscheduled candidate check-in | Not allowed |
| Analytics export | On-screen only |
| Multiple offices / time zones | One office, one time zone |
| Candidate experience / notes fields | Not required |

---

## 2. Business Objectives

| ID | Objective |
|---|---|
| BO-1 | Manage all interview scheduling in one system. |
| BO-2 | Keep interviews within their planned time through overtime alerts and a hard limit of 2 extensions. |
| BO-3 | Verify candidate identity on arrival with a mandatory photo at check-in. |
| BO-4 | Give the TA Team visibility into scheduling volume, no-shows, overtime and wait times. |
| BO-5 | Give the TA Team per-TA scheduling statistics. |

---

## 3. User Roles

The system has **exactly three roles**. Each user has **exactly one role** (no multi-role users).

| Role | Responsibilities |
|---|---|
| **TA Team** | Creates user accounts for all roles; manages system settings; adds candidates; schedules and reschedules interviews; reassigns interviewers; views dashboard, analytics and TA-wise statistics. |
| **Interviewer** | Views **only their own** interviews; starts and ends interviews; receives notifications and overtime alerts; extends interviews (max 2 times). |
| **Receptionist** | Views scheduled interviews; checks candidates in; captures/uploads candidate photo. |

### 3.1 Role–Permission Matrix

| Capability | TA Team | Interviewer | Receptionist |
|---|:-:|:-:|:-:|
| Create / manage user accounts | ✅ | ❌ | ❌ |
| Manage system settings | ✅ | ❌ | ❌ |
| Add candidate | ✅ | ❌ | ❌ |
| Schedule interview | ✅ | ❌ | ❌ |
| Reschedule interview | ✅ | ❌ | ❌ |
| Change interviewer | ✅ | ❌ | ❌ |
| View interviews | ✅ All | Own only | Scheduled interviews |
| Check in candidate + photo | ❌ | ❌ | ✅ |
| Start / end interview | ❌ | ✅ (own) | ❌ |
| Extend interview | ❌ | ✅ (own) | ❌ |
| Receive overtime alerts | ❌ | ✅ | ❌ |
| View dashboard & analytics | ✅ | ❌ | ❌ |
| View TA-wise statistics (all TAs) | ✅ | ❌ | ❌ |

---

## 4. Functional Requirements

### 4.1 Authentication & User Management
| ID | Requirement |
|---|---|
| FR-AUTH-1 | Users log in with **email and password**. |
| FR-AUTH-2 | User accounts are created by the **TA Team**. No self sign-up. |
| FR-AUTH-3 | Each account is assigned exactly one role: TA Team, Interviewer or Receptionist. |
| FR-AUTH-4 | Access to screens and data is restricted by role as per Section 3.1. |

### 4.2 Candidate Management (TA Team)
| ID | Requirement |
|---|---|
| FR-CAN-1 | TA captures: **name, email, phone, position applied for, resume (upload)**. |
| FR-CAN-2 | If the email **or** phone already exists, the system **blocks** creation; the TA must use the existing candidate record. |
| FR-CAN-3 | A candidate can have **multiple interviews (rounds)**. |

### 4.3 Interview Scheduling (TA Team)
| ID | Requirement |
|---|---|
| FR-SCH-1 | TA schedules an interview with: candidate, **one** interviewer, date, start time, and planned duration. |
| FR-SCH-2 | Planned duration is chosen per interview from **30 / 45 / 60 minutes**. |
| FR-SCH-3 | If the interviewer already has an overlapping interview, the system shows a **warning but allows** saving. |
| FR-SCH-4 | TA can **reschedule** an interview (change date/time). |
| FR-SCH-5 | TA can **change the interviewer** of an interview. |
| FR-SCH-6 | TA can reschedule an interview that is in **No-Show** status. |
| FR-SCH-7 | The TA who schedules an interview is recorded against it (for TA-wise statistics). |
| FR-SCH-8 | Cancelling an interview is **not** supported. |
| FR-SCH-9 | Change history is **not** maintained. |

### 4.4 Reception & Check-In (Receptionist)
| ID | Requirement |
|---|---|
| FR-REC-1 | Receptionist views scheduled interviews. |
| FR-REC-2 | Receptionist checks in a candidate who has a scheduled interview. |
| FR-REC-3 | A **photo is mandatory** for check-in, captured via camera or uploaded. Check-in cannot be completed without it. |
| FR-REC-4 | Check-in time is **recorded automatically by the system** and cannot be edited. |
| FR-REC-5 | **One check-in per candidate per day** covers all of that candidate's rounds on that day. |
| FR-REC-6 | Candidates without a scheduled interview (walk-ins / wrong date) **cannot be checked in**; the TA must schedule them first. |
| FR-REC-7 | A candidate already auto-marked **No-Show can still be checked in**; the status reverts to Checked-In. |
| FR-REC-8 | On check-in, the assigned interviewer is notified that the candidate has arrived. |

### 4.5 Interview Execution (Interviewer)
| ID | Requirement |
|---|---|
| FR-INT-1 | Interviewer sees **only their own** interviews. |
| FR-INT-2 | Interviewer **manually starts** the interview. |
| FR-INT-3 | Start is allowed **only after the candidate is checked in** (mandatory). |
| FR-INT-4 | Start is allowed **before the scheduled time** if the candidate is checked in. |
| FR-INT-5 | Interviewer **manually ends** the interview. |
| FR-INT-6 | If the interviewer does not end the interview, the system **auto-closes it at end of day and flags it**. |

### 4.6 Overtime Alerts & Extensions (Interviewer)
| ID | Requirement |
|---|---|
| FR-OT-1 | An alert is sent **once** when the interview reaches its planned end time. |
| FR-OT-2 | The interviewer can extend an ongoing interview by choosing **10, 15 or 30 minutes**. |
| FR-OT-3 | An interview can be extended **a maximum of 2 times**. After the 2nd extension, the Extend option is unavailable. |
| FR-OT-4 | An alert is sent **once** when the 1st extension ends, and **once** when the 2nd extension ends. |
| FR-OT-5 | After the 2nd extension has expired, the alert **repeats every 10 minutes** until the interviewer ends the interview (or the day-end auto-close occurs). |
| FR-OT-6 | Alerts go **only to the interviewer**. |
| FR-OT-7 | Alert channels: **email and browser push notification**. |
| FR-OT-8 | Overtime and extension data feed into analytics. |

### 4.7 Notifications
All notifications go to the **interviewer only**, via **email and browser push**.

| ID | Event |
|---|---|
| FR-NOT-1 | Interview scheduled for them |
| FR-NOT-2 | Their interview rescheduled |
| FR-NOT-3 | Interview reassigned to/from them |
| FR-NOT-4 | Candidate checked in |
| FR-NOT-5 | Overtime alerts (per Section 4.6) |

Candidates receive **no** notifications from the system.

### 4.8 No-Show Handling
| ID | Requirement |
|---|---|
| FR-NS-1 | If no check-in has been recorded **15 minutes after the scheduled start time**, the system automatically marks the interview **No-Show**. |
| FR-NS-2 | A No-Show can be reverted by a late check-in (FR-REC-7). |
| FR-NS-3 | A No-Show interview can be rescheduled by the TA (FR-SCH-6). |

### 4.9 Dashboard, Analytics & TA-wise Statistics (TA Team only)
| ID | Requirement |
|---|---|
| FR-ANL-1 | Visible **only to the TA Team**. Every TA user sees statistics for **all** TAs. |
| FR-ANL-2 | Number of interviews scheduled, per TA and per period. |
| FR-ANL-3 | Status breakdown: Completed, No-Show, Rescheduled, Auto-closed. |
| FR-ANL-4 | Overtime and extension usage. |
| FR-ANL-5 | Candidate wait time (check-in → interview start). |
| FR-ANL-6 | Analytics are **on-screen only**; no export. |

### 4.10 Data Retention
| ID | Requirement |
|---|---|
| FR-RET-1 | Candidate data and photos are **automatically deleted after 6 months**. |

---

## 5. Business Rules

| ID | Rule |
|---|---|
| BR-1 | Only three roles exist; each user has exactly one role. |
| BR-2 | Only the TA Team creates user accounts and manages settings. |
| BR-3 | Duplicate candidates (same email or phone) are blocked. |
| BR-4 | Each interview has exactly one interviewer. |
| BR-5 | Planned duration is 30, 45 or 60 minutes. |
| BR-6 | Interviewer double-booking triggers a warning, not a block. |
| BR-7 | Interviews cannot be cancelled; they can only be rescheduled or reassigned. |
| BR-8 | A photo is mandatory for check-in. |
| BR-9 | Check-in time is system-generated and not editable. |
| BR-10 | One check-in per candidate per day covers all rounds that day. |
| BR-11 | Only candidates with a scheduled interview can be checked in. |
| BR-12 | An interview cannot be started until the candidate is checked in. |
| BR-13 | An interview may be started before its scheduled time if the candidate is checked in. |
| BR-14 | An interview can be extended at most twice; each extension is 10, 15 or 30 minutes. |
| BR-15 | One alert per end time (planned, 1st ext, 2nd ext); repeating every 10 minutes only after the 2nd extension expires. |
| BR-16 | No check-in within 15 minutes after scheduled start → automatic No-Show. |
| BR-17 | A No-Show can be reverted by late check-in or rescheduled by TA. |
| BR-18 | Interviews not ended by the interviewer are auto-closed at end of day and flagged. |
| BR-19 | Candidate data and photos are deleted after 6 months. |
| BR-20 | Single office, single time zone. |

### 5.1 Interview Status Lifecycle

```
                 ┌──────────── Reschedule (TA) ─────────────┐
                 ▼                                          │
 Scheduled ──► Checked-In ──► In Progress ──► Completed     │
     │             ▲              │                         │
     │             │              ├──► Overtime ──► Extended (×1, ×2)
     │      late check-in         │                         │
     │             │              └──► Auto-closed (day end, flagged)
     │             │                                        │
     └── 15 min, no check-in ──► No-Show ───────────────────┘
```

---

## 6. Edge Cases (resolved)

| ID | Scenario | Confirmed Handling |
|---|---|---|
| EC-1 | Candidate arrives late, within 15 min | Normal check-in. |
| EC-2 | Candidate arrives > 15 min late (already No-Show) | Receptionist can still check in; status reverts to Checked-In. |
| EC-3 | Candidate never arrives | Auto No-Show at 15 min; TA can reschedule. |
| EC-4 | Walk-in / wrong date | Cannot check in; TA must schedule first. |
| EC-5 | Interviewer unavailable | TA changes the interviewer; interviewers notified. |
| EC-6 | Interviewer double-booked | Warning shown to TA; save allowed. |
| EC-7 | Interviewer attempts a 3rd extension | Not allowed. |
| EC-8 | Interview continues after 2nd extension | Alert every 10 min until ended. |
| EC-9 | Interviewer never clicks End | Auto-closed at end of day and flagged. |
| EC-10 | Candidate checked in early, interviewer ready early | Interviewer may start before scheduled time. |
| EC-11 | Interviewer tries to start before check-in | Not allowed. |
| EC-12 | Candidate has multiple rounds same day | One check-in covers all rounds. |
| EC-13 | TA adds an existing candidate (same email/phone) | Blocked. |
| EC-14 | No photo available | Check-in cannot be completed. |

---

## 7. Constraints

- One office, one time zone.
- In-person interviews only.
- Email + password authentication only.
- Reception must be able to capture (camera) or upload a photo — a photo is mandatory.
- Overtime alerts require email delivery and browser push notifications.
- Candidate data and photos must be purged after 6 months.

---

## 8. Non-Functional Requirements

No non-functional targets have been confirmed yet. The items below need stakeholder values before they become requirements — see Section 10.

| Area | Status |
|---|---|
| Expected volume (users, interviews/day) | Open |
| Performance / page-load targets | Open |
| Alert delivery time | Open |
| Availability / uptime | Open |
| Devices & browsers supported | Open |
| Password policy & session timeout | Open |
| Photo file types & size limits | Open |
| Applicable data-protection law & photo consent | Open |
| Backup & recovery | Open |
| Accessibility standard | Open |

---

## 9. Decisions Log

| # | Question | Decision |
|---|---|---|
| 1 | Roles beyond TA / Interviewer / Receptionist | None |
| 2 | Login | Email + password |
| 3 | Interviewer visibility | Own interviews only |
| 4 | Multiple roles per user | No |
| 5 | Who manages accounts & settings | TA Team |
| 6 | Who sees dashboard / analytics | TA Team only (all TAs' stats) |
| 7 | Interview mode | In-person only |
| 8 | Interviewers / rounds | 1 interviewer per interview; many rounds per candidate |
| 9 | Who starts / ends interview | Interviewer manually |
| 10 | Extension length | Interviewer chooses 10 / 15 / 30 min |
| 11 | After 2nd extension expires | Keep alerting interviewer, every 10 min |
| 12 | Alert timing | Once per end time; repeat only after 2nd extension |
| 13 | Alert channels | Email + browser push |
| 14 | Check-in before start | Mandatory |
| 15 | Photo | Mandatory |
| 16 | Check-in time editable | No — system time |
| 17 | Check-in for multiple rounds same day | One per day |
| 18 | Planned duration | TA picks 30 / 45 / 60 min |
| 19 | Interviewer double-booking | Warn, allow |
| 20 | Rooms / location | Not managed |
| 21 | TA changes allowed | Reschedule, change interviewer (no cancel, no history) |
| 22 | No-show | Auto after 15 min |
| 23 | Notifications | Interviewer: new/changed interview, candidate arrived |
| 24 | Walk-ins | Cannot check in |
| 25 | Candidate fields | Name, email, phone, position, resume |
| 26 | Interview never ended | Auto-close at day end, flagged |
| 27 | Interview outcome | Not recorded |
| 28 | Analytics metrics | Scheduled count, status breakdown, overtime & extensions, wait time ¹ |
| 29 | Export | None |
| 30 | Retention | 6 months auto-delete |
| 31 | Duplicate candidates | Blocked |
| 32 | Check-in after No-Show | Allowed, reverts status |
| 33 | Reschedule No-Show | Allowed |
| 34 | Early start | Allowed if checked in |
| 35 | Locations | One office, one time zone |

¹ Stakeholder answered "accept recommended options"; recorded as all four listed metrics. Please confirm.

---

## 10. Open Items (still need a decision)

### Functional
| # | Question |
|---|---|
| OI-1 | Analytics metrics: confirm all four metrics in decision #28 are wanted. |
| OI-2 | Which system settings can the TA Team change (durations, extension options, grace period, alert interval), or are these fixed values? |
| OI-3 | Can the TA edit or delete a candidate record? Can a TA deactivate user accounts? |
| OI-4 | Which interviews can the Receptionist see — today only, or other dates too? |
| OI-5 | Can the receptionist retake / replace a photo after check-in? |
| OI-6 | Until what time can a No-Show candidate still be checked in (any time that day)? |
| OI-7 | Can an interview be rescheduled or reassigned after check-in or after it has started? |
| OI-8 | What is "end of day" for auto-close (a fixed time, e.g. 23:59, or office closing time)? |
| OI-9 | Can an Auto-closed interview's end time be corrected afterwards, and by whom? |
| OI-10 | Can the interviewer extend before the planned end time, or only after the alert? |
| OI-11 | Is a check-out time required? |
| OI-12 | How is "Rescheduled" counted in analytics (number of reschedule actions, or interviews rescheduled at least once)? |
| OI-13 | What time periods and filters should analytics offer (day/week/month, date range, interviewer, position)? |
| OI-14 | Which dashboard widgets should the TA see (e.g. today's interviews by status, live overtime list)? |
| OI-15 | Should the 6-month retention also delete interview records, or only candidate personal data and photos? From when is 6 months counted? |
| OI-16 | Resume upload: is it mandatory? Allowed file types and size? |
| OI-17 | Password reset flow (forgot password)? |

### Non-functional
| # | Question |
|---|---|
| OI-18 | Expected number of users and interviews per day? |
| OI-19 | Required alert delivery time and page-load times? |
| OI-20 | Which devices/browsers (reception tablet, desktop, mobile)? |
| OI-21 | Which data-protection law applies, and is candidate consent for the photo required? |
| OI-22 | Photo file types, size limit, and camera device at reception? |
| OI-23 | Password policy and session timeout? |
| OI-24 | Availability, backup and recovery expectations? |
