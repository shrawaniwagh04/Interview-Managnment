# Interview Tracking System

Implementation of the module specifications in `specifications/MOD-01` … `MOD-11`, following the API paths, error codes (ERR-01…11) and data rules in `API-CONTRACTS.md` / `DATABASE-SCHEMA.md`.

- `server/` — Node.js 24 + Express REST API (`/api/v1`), SQLite via the built-in `node:sqlite`, background jobs in-process
- `web/` — React 19 + Vite single-page app (TA, Receptionist, Interviewer screens)

No Docker, database server or Redis is needed.

## Run

```bash
npm run install:all     # install server + web dependencies
npm run build           # build the web app (served by the API server)
npm run seed            # optional: demo users, candidates and interviews today
npm start               # http://localhost:4000
```

For development, run `npm run dev:api` and `npm run dev:web`, then open http://localhost:5173. Vite proxies `/api` to port 4000.

Tests: `npm test` (an API flow covering MOD-01…MOD-11, with simulated time for the jobs).

### Logins

| Role | Email | Password |
|---|---|---|
| TA (created automatically on first start) | `ta@example.com` | `ChangeMe123!` |
| Interviewer (seed) | `interviewer1@example.com`, `interviewer2@example.com` | `Password123!` |
| Receptionist (seed) | `reception@example.com` | `Password123!` |

Set `BOOTSTRAP_TA_EMAIL` / `BOOTSTRAP_TA_PASSWORD` before the first start to choose the first TA account.

## Configuration (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 4000 | HTTP port |
| `OFFICE_TIMEZONE` | server zone | Single office time zone, e.g. `Asia/Kolkata` |
| `END_OF_DAY_TIME` | `23:59` | Day-end auto-close time (OI-8) |
| `DATA_DIR` | `server/data` | Database, uploaded files, `mail.log` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | — | Email delivery. Without `SMTP_HOST`, emails are written to `data/mail.log` |
| `VAPID_SUBJECT` | `mailto:admin@example.com` | Web Push contact. VAPID keys are generated on first start and stored in the DB |
| `SWEEP_SECONDS` | 15 | How often background jobs run |
| `MAX_PHOTO_BYTES`, `MAX_RESUME_BYTES`, `RESUME_REQUIRED` | 5 MB, 10 MB, false | Upload rules (OI-16, OI-22) |

Browser push needs a secure origin, either `localhost` or HTTPS.

## What is implemented, by module

| Module | Implemented |
|---|---|
| MOD-01 Auth & users | Email + password login (cookie session), `GET /auth/me`, logout, TA creates users with exactly one role, interviewer list, role checks on every endpoint, interviewer ownership checks |
| MOD-02 Settings | Six settings seeded, TA read-only view; `PUT /settings/{key}` returns ERR-03 (C-3) |
| MOD-03 Candidates | Create with resume upload (type checked from file content), duplicate email/phone blocked with link to the existing record, search, details with rounds, resume via short-lived signed link |
| MOD-04 Scheduling | Schedule (30/45/60), double-booking warning ERR-07 with confirm-and-save, reschedule (Scheduled / No-Show), change interviewer (Scheduled), optimistic `version`; no cancel, no history |
| MOD-05 Reception | Today's list, check-in with camera capture or upload (photo mandatory), server-set time, one check-in per candidate per day covering all rounds, No-Show → Checked-In, walk-ins refused (ERR-09), photo via signed link |
| MOD-06 Execution | Own interviews only, Start only when Checked-In (early start allowed; planned end from actual start), End, day-end auto-close + flag |
| MOD-07 Overtime | Extend 10/15/30 from the previous end, max 2 (ERR-08, atomic), one alert per end time, repeat every 10 min after the 2nd extension until ended / auto-closed |
| MOD-08 Notifications | Email + Web Push to the interviewer only for scheduled, rescheduled, assigned/unassigned, candidate arrived and all overtime alerts; delivery log with de-duplication; expired push subscriptions removed |
| MOD-09 No-Show | Automatic at start + 15 min without check-in; never for a candidate already checked in that day |
| MOD-10 Analytics | TA-only dashboard (today by status, over-time list, waiting candidates, upcoming), summary, TA-wise statistics, scheduled trend (day/week/month), overtime & extension distribution, wait time; on-screen only |
| MOD-11 Retention | Hourly purge of candidates 6 months after creation: personal fields cleared, resume + check-in photos deleted, APIs return ERR-04, email/phone reusable |

## Placeholder choices for open items

These are working defaults where the specs say TBD. Each is a single place in the code.

| OI | Choice |
|---|---|
| OI-4 | Reception sees today only |
| OI-8 | End of day = `END_OF_DAY_TIME` (23:59) |
| OI-10 / OI-56 | Extension allowed any time while in progress; the alert follows the current end |
| OI-12 | Analytics shows both total reschedules and the number of interviews rescheduled |
| OI-15 / OI-69 | 6 months from candidate creation; interview rows kept (anonymised) for analytics; purge postponed while the candidate has an open interview today or later |
| OI-25 | Scheduling in the past is rejected |
| OI-34 | Logout provided |
| OI-42 | Overlap = time ranges intersect, among Scheduled / Checked-In / In-Progress interviews |
| OI-44 | A round added or moved to a day the candidate is already checked in becomes Checked-In |
| OI-52 | Interviewer screen shows one day at a time (default today) with a date picker |
| OI-55 | Live countdown shown on the interviewer screen |
| OI-58 | Extension end already in the past → alert sent on the next job run |
| OI-61 / OI-63 / OI-64 / OI-65 | Period by interview date; overtime = past planned end; average / median / max; auto-closed counted separately |

## Deliberate simplifications versus ARCHITECTURE / SECURITY-DESIGN

These were skipped on request:
- NestJS / Prisma / PostgreSQL / Redis / BullMQ / S3 → Express, SQLite and the local file system.
- No CSRF token, rate limiting, audit log table, transactional outbox, or EXIF stripping of photos.
- Sessions use an `HttpOnly`, `SameSite=Strict` cookie.
