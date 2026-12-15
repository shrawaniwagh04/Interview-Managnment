# MOD-02 — System Settings (SET)

| Field | Value |
|---|---|
| Module ID | MOD-02 |
| Code | SET |
| Version | 1.0 (Draft) |
| Date | 2026-12-15 |
| Parent | `SRS.md` v1.0 · conventions in `00-module-index-and-conventions.md` |
| Status | Specification only — no implementation. **Scope of editable settings is undecided (OI-2).** |

---

## 1. Overview

### 1.1 Purpose
Gives TA users a single place to view and manage system settings (FR-005), and provides those values to the modules that use them.

### 1.2 Actors
| Actor | Interaction |
|---|---|
| TA Team | Views and (if OI-2 allows) changes settings |
| System (other modules) | Reads setting values |

### 1.3 Scope Status
The approved decisions state that the TA Team manages settings (D-5), but every value supplied so far is a fixed value (D-10, D-11, D-18, D-22). **Which values, if any, are editable is TBD (OI-2).** Until OI-2 is resolved:
- All values in §3.1 are **fixed** and the module operates **read-only**.
- SET-WF-02 and SET-API-02 are specified so that they are ready if OI-2 approves editable keys, but are **inactive**.

### 1.4 Out of Scope
- Settings for any role other than TA (BR-03)
- Per-user preferences (not requested)

### 1.5 SRS References
| Type | IDs |
|---|---|
| FR | FR-005 |
| BR | BR-03 (and source of values for BR-05, BR-13, BR-15, BR-16, BR-18) |
| PERM | PERM-03 |
| NFR | NFR-02 |
| EC | — |
| OI | OI-2, OI-8, OI-38 |

---

## 2. Functionality

| # | Feature | Description | FR |
|---|---|---|---|
| F-1 | View settings | TA opens the settings area and sees all setting values | FR-005 |
| F-2 | Update setting | TA changes an editable setting — **active only for keys approved under OI-2** | FR-005 |
| F-3 | Provide values | Other modules read current values | FR-005 (consumers: FR-010, FR-030, FR-031, FR-033, FR-040, FR-028) |
| F-4 | Restrict access | Only TA can open or call settings functions | FR-005, AC-005.1 |

---

## 3. Data

| Entity | Usage | Fields |
|---|---|---|
| ENT-08 Setting | **Owned** | key, value, updatedBy, updatedAt |
| ENT-01 User | Read (role check, updatedBy) | userId, role |

### 3.1 Setting Catalogue

| Key | Current value | Source | Used by | Editable? |
|---|---|---|---|---|
| `interview.durationOptionsMin` | [30, 45, 60] | BR-05, D-18 | MOD-04 (FR-010) | **TBD (OI-2)** — fixed until decided |
| `extension.optionsMin` | [10, 15, 30] | BR-13, D-10 | MOD-07 (FR-030) | **TBD (OI-2)** — fixed until decided |
| `extension.maxCount` | 2 | BR-13, brief | MOD-07 (FR-031) | **TBD (OI-2)** — fixed until decided |
| `alert.repeatIntervalMin` | 10 | BR-15, D-11 | MOD-07 (FR-033) | **TBD (OI-2)** — fixed until decided |
| `noShow.graceMin` | 15 | BR-16, D-22 | MOD-09 (FR-040) | **TBD (OI-2)** — fixed until decided |
| `autoClose.endOfDayTime` | **TBD (OI-8)** | BR-18, D-26 | MOD-06 (FR-028) | **TBD (OI-2)** |

No other keys are approved.

---

## 4. Workflows

### SET-WF-01 — View settings
| Item | Detail |
|---|---|
| Trigger | TA opens the settings area |
| Actor | TA |
| Preconditions | TA logged in |
| FR | FR-005 |

**Main flow**
1. TA selects Settings.
2. System checks role is TA (AUTH-WF-02).
3. System returns all keys from §3.1 with their current values and an `editable` indicator (false for all until OI-2).
4. UI shows the values; non-editable values are shown read-only.

**Exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| E1 | Interviewer or Receptionist opens settings | Refused (ERR-03) (AC-005.1) |

**Postconditions:** no data changed.

---

### SET-WF-02 — Update a setting *(inactive until OI-2)*
| Item | Detail |
|---|---|
| Trigger | TA changes an editable setting and saves |
| Actor | TA |
| Preconditions | TA logged in; key approved as editable under OI-2 |
| FR | FR-005 |

**Main flow**
1. TA edits the value of an editable key.
2. TA saves.
3. System checks role is TA.
4. System checks the key is editable.
5. System validates the value against the rule approved for that key under OI-2.
6. System stores the value with `updatedBy` and `updatedAt`.
7. Modules use the new value from that point. Whether it also applies to interviews already scheduled or in progress is **TBD (OI-38)**.

**Exception flows**
| ID | Condition | Behaviour |
|---|---|---|
| E1 | Non-TA user | ERR-03 |
| E2 | Key not editable (including all keys until OI-2 is resolved) | ERR-03 — no change |
| E3 | Unknown key | ERR-04 |
| E4 | Invalid value | ERR-02 — validation rules per key TBD (OI-2) |

**Postconditions:** setting updated; previous value not retained (no change history is approved — D-21 covers interviews; settings history not requested).

---

### SET-WF-03 — Module reads a setting
| Item | Detail |
|---|---|
| Trigger | A consuming module needs a value (e.g. MOD-09 calculating No-Show time) |
| Actor | System |
| FR | FR-005 |

**Main flow**
1. Consuming module requests a key.
2. System returns the current value from §3.1.

This is an internal interaction; no external API is required for it.

---

## 5. Validations

| Rule | Applies to | Detail | Error |
|---|---|---|---|
| Role = TA | SET-API-01, SET-API-02 | PERM-03 | ERR-03 |
| Key editable | SET-API-02 | Only keys approved under OI-2 | ERR-03 |
| Value rules per key | SET-API-02 | **TBD (OI-2)** — e.g. allowed ranges for durations / intervals not decided | ERR-02 |

No SRS VAL-xx rule belongs to this module.

---

## 6. Business Rules

| BR | Rule | Application |
|---|---|---|
| BR-03 | Only TA users manage settings | SET-API-01/02 restricted to TA |
| BR-05 | Duration is 30, 45, 60 | Value of `interview.durationOptionsMin` |
| BR-13 | Extension 10, 15, 30; max 2 | Values of `extension.optionsMin`, `extension.maxCount` |
| BR-15 | Repeat alert every 10 min | Value of `alert.repeatIntervalMin` |
| BR-16 | No-Show after 15 min | Value of `noShow.graceMin` |
| BR-18 | Auto-close at end of day | Value of `autoClose.endOfDayTime` (TBD OI-8) |

If OI-2 makes any of these editable, the BR text becomes "default value", and the SRS must be updated accordingly.

---

## 7. API Requirements

### SET-API-01 — Get settings
| Item | Value |
|---|---|
| Method & path | `GET /api/v1/settings` |
| Role | TA |
| FR | FR-005 |

Response `200`:
```json
{
  "items": [
    { "key": "interview.durationOptionsMin", "value": [30, 45, 60], "editable": false },
    { "key": "extension.optionsMin", "value": [10, 15, 30], "editable": false },
    { "key": "extension.maxCount", "value": 2, "editable": false },
    { "key": "alert.repeatIntervalMin", "value": 10, "editable": false },
    { "key": "noShow.graceMin", "value": 15, "editable": false },
    { "key": "autoClose.endOfDayTime", "value": null, "editable": false }
  ],
  "total": 6
}
```
`autoClose.endOfDayTime` is `null` until OI-8 is resolved.
Errors: `ERR-01` · `ERR-03` caller not TA.

### SET-API-02 — Update setting *(inactive until OI-2)*
| Item | Value |
|---|---|
| Method & path | `PUT /api/v1/settings/{key}` |
| Role | TA |
| FR | FR-005 |

Request:
```json
{ "value": 15 }
```
Response `200`:
```json
{ "key": "noShow.graceMin", "value": 15, "editable": true, "updatedBy": "u-101", "updatedAt": "2026-12-15T11:00:00" }
```
Errors: `ERR-01` · `ERR-03` caller not TA or key not editable · `ERR-04` unknown key · `ERR-02` invalid value.

---

## 8. Dependencies

| Type | Dependency | Purpose |
|---|---|---|
| Depends on | MOD-01 AUTH | Session and TA role check |
| Consumed by | MOD-04 Interview Scheduling | Duration options (FR-010) |
| Consumed by | MOD-06 Interview Execution | End-of-day time for JOB-03 (FR-028) |
| Consumed by | MOD-07 Overtime Alerts & Extensions | Extension options, max count, repeat interval (FR-030, FR-031, FR-033) |
| Consumed by | MOD-09 No-Show Handling | Grace minutes for JOB-01 (FR-040) |
| Events | None raised | Notification of changes to other modules TBD with OI-38 |
| External | None | — |

---

## 9. Acceptance Criteria

### 9.1 SRS acceptance criteria
| ID | Criterion |
|---|---|
| AC-005.1 | Only TA users can open the settings area. |

### 9.2 Module acceptance criteria
| ID | Criterion | Ref |
|---|---|---|
| SET-AC-01 | Given a TA session, when SET-API-01 is called, then all six keys in §3.1 are returned with their current values. | SET-API-01 |
| SET-AC-02 | Given an Interviewer or Receptionist session, when SET-API-01 or SET-API-02 is called, then `403 ERR-03` is returned. | AC-005.1, PERM-03 |
| SET-AC-03 | Given OI-2 is unresolved, when a TA calls SET-API-02 for any key, then `403 ERR-03` is returned and the value is unchanged. | §1.3 |
| SET-AC-04 | Given OI-2 is unresolved, every key in SET-API-01 has `editable: false`. | §1.3 |
| SET-AC-05 | Given a TA calls SET-API-02 with an unknown key, then `404 ERR-04` is returned. | SET-API-02 |
| SET-AC-06 | Given the values in §3.1, then MOD-04 offers exactly 30/45/60, MOD-07 offers exactly 10/15/30 with max 2, MOD-07 repeats every 10 min, and MOD-09 uses 15 min. | BR-05, BR-13, BR-15, BR-16 |

---

## 10. Edge Cases

| Scenario | Behaviour |
|---|---|
| End-of-day time not yet decided (OI-8) | `autoClose.endOfDayTime` is `null`; JOB-03 cannot be finalised until decided |
| A setting is changed while interviews are scheduled / in progress | **TBD (OI-38)** |
| Two TAs update the same key at the same time | Last save wins (no history approved). Concurrency handling beyond this is a design decision under OI-32 |

---

## 11. Open Items

| OI | Question | Impact |
|---|---|---|
| OI-2 | Which settings can the TA change, or are all values fixed? | Whole module: SET-WF-02, SET-API-02, editable flags |
| OI-8 | Definition of "end of day" for auto-close | `autoClose.endOfDayTime` |
| OI-38 | If a setting changes, does it apply to interviews already scheduled or in progress? | SET-WF-02 step 7 |

---

## 12. Traceability Matrix

| FR | Workflows | APIs | Validations | BR | PERM | Acceptance criteria |
|---|---|---|---|---|---|---|
| FR-005 | SET-WF-01, SET-WF-02, SET-WF-03 | SET-API-01, SET-API-02 | Role = TA; key editable; value rules (TBD OI-2) | BR-03, BR-05, BR-13, BR-15, BR-16, BR-18 | PERM-03 | AC-005.1, SET-AC-01 – SET-AC-06 |
