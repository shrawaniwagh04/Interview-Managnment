import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

fs.mkdirSync(config.dataDir, { recursive: true });

export const db = new DatabaseSync(process.env.DB_FILE || path.join(config.dataDir, 'its.sqlite'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

// Schema follows the module specs' entities (ENT-01..08) with DB-level invariants.
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('TA','INTERVIEWER','RECEPTIONIST')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('RESUME','PHOTO')),
  storage_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  sha256 TEXT NOT NULL,
  original_file_name TEXT,
  uploaded_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE COLLATE NOCASE,
  phone TEXT UNIQUE,
  position TEXT,
  resume_file_id TEXT UNIQUE REFERENCES files(id),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  purge_after TEXT NOT NULL,
  purged_at TEXT,
  CHECK (purged_at IS NOT NULL OR (name IS NOT NULL AND email IS NOT NULL AND phone IS NOT NULL AND position IS NOT NULL)),
  CHECK (purged_at IS NULL OR (name IS NULL AND email IS NULL AND phone IS NULL AND position IS NULL AND resume_file_id IS NULL))
);

CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id),
  interviewer_id TEXT NOT NULL REFERENCES users(id),
  scheduled_by_id TEXT NOT NULL REFERENCES users(id),
  scheduled_start_at TEXT NOT NULL,
  scheduled_end_at TEXT NOT NULL,
  scheduled_date_local TEXT NOT NULL,
  scheduled_time_local TEXT NOT NULL,
  planned_duration_min INTEGER NOT NULL CHECK (planned_duration_min IN (30,45,60)),
  status TEXT NOT NULL DEFAULT 'SCHEDULED'
    CHECK (status IN ('SCHEDULED','CHECKED_IN','IN_PROGRESS','COMPLETED','NO_SHOW','AUTO_CLOSED')),
  actual_start_at TEXT,
  planned_end_at TEXT,
  current_end_at TEXT,
  extensions_used INTEGER NOT NULL DEFAULT 0 CHECK (extensions_used BETWEEN 0 AND 2),
  actual_end_at TEXT,
  auto_closed_flag INTEGER NOT NULL DEFAULT 0,
  reschedule_count INTEGER NOT NULL DEFAULT 0 CHECK (reschedule_count >= 0),
  version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (auto_closed_flag = (status = 'AUTO_CLOSED')),
  CHECK (status NOT IN ('IN_PROGRESS','COMPLETED','AUTO_CLOSED') OR (actual_start_at IS NOT NULL AND planned_end_at IS NOT NULL AND current_end_at IS NOT NULL)),
  CHECK (status NOT IN ('COMPLETED','AUTO_CLOSED') OR actual_end_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS ix_int_interviewer_start ON interviews(interviewer_id, scheduled_start_at);
CREATE INDEX IF NOT EXISTS ix_int_date_status ON interviews(scheduled_date_local, status);
CREATE INDEX IF NOT EXISTS ix_int_candidate_date ON interviews(candidate_id, scheduled_date_local);
CREATE INDEX IF NOT EXISTS ix_int_status ON interviews(status);

-- State machine guard (SRS T-1..T-8)
CREATE TRIGGER IF NOT EXISTS trg_int_transition BEFORE UPDATE OF status ON interviews
WHEN OLD.status <> NEW.status AND NOT (
  (OLD.status = 'SCHEDULED'   AND NEW.status IN ('CHECKED_IN','NO_SHOW')) OR
  (OLD.status = 'NO_SHOW'     AND NEW.status IN ('CHECKED_IN','SCHEDULED')) OR
  (OLD.status = 'CHECKED_IN'  AND NEW.status = 'IN_PROGRESS') OR
  (OLD.status = 'IN_PROGRESS' AND NEW.status IN ('COMPLETED','AUTO_CLOSED'))
)
BEGIN SELECT RAISE(ABORT, 'INVALID_TRANSITION'); END;

CREATE TABLE IF NOT EXISTS extensions (
  id TEXT PRIMARY KEY,
  interview_id TEXT NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL CHECK (sequence IN (1,2)),
  minutes INTEGER NOT NULL CHECK (minutes IN (10,15,30)),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE (interview_id, sequence)
);

CREATE TABLE IF NOT EXISTS check_ins (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id),
  check_in_date TEXT NOT NULL,
  checked_in_at TEXT NOT NULL,
  photo_file_id TEXT NOT NULL UNIQUE REFERENCES files(id),
  receptionist_id TEXT NOT NULL REFERENCES users(id),
  UNIQUE (candidate_id, check_in_date)
);
CREATE TRIGGER IF NOT EXISTS trg_checkin_immutable BEFORE UPDATE OF checked_in_at, check_in_date ON check_ins
BEGIN SELECT RAISE(ABORT, 'CHECKIN_IMMUTABLE'); END;

CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  interview_id TEXT NOT NULL REFERENCES interviews(id),
  recipient_user_id TEXT NOT NULL REFERENCES users(id),
  channel TEXT NOT NULL CHECK (channel IN ('EMAIL','PUSH')),
  dedupe_key TEXT NOT NULL UNIQUE,
  trigger_at TEXT NOT NULL,
  sent_at TEXT,
  delivery_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (delivery_status IN ('PENDING','SENT','FAILED')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh_key TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  last_success_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  editable INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT REFERENCES users(id),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS retention_runs (
  id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  candidates_purged INTEGER NOT NULL DEFAULT 0,
  files_deleted INTEGER NOT NULL DEFAULT 0,
  errors INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);

/** Runs fn inside a write transaction; rolls back on throw. */
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

export const one = (sql, ...p) => db.prepare(sql).get(...p);
export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
