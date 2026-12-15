// Background jobs, run as one periodic sweep (idempotent; safe to run late or repeatedly).
// JOB-01 No-Show (MOD-09) · JOB-02 Overtime alerts (MOD-07) · JOB-03 Day-end auto-close (MOD-06) · JOB-04 Retention (MOD-11)
import { all, one, run, tx } from './db.js';
import { getSetting, uuid, kvGet, removeStoredObject } from './services.js';
import { notify, NT } from './notifications.js';
import { localDate, localToDate } from './time.js';
import { config } from './config.js';

const MIN = 60000;

/** JOB-01: no check-in by scheduled start + grace → NO_SHOW (FR-040). */
export function runNoShow(now = new Date()) {
  const grace = getSetting('noShow.graceMin');
  const cutoff = new Date(now.getTime() - grace * MIN).toISOString();
  const due = all(`SELECT id, candidate_id, scheduled_date_local, version FROM interviews
                   WHERE status = 'SCHEDULED' AND scheduled_start_at <= ?`, cutoff);
  let marked = 0;
  for (const iv of due) {
    // AC-040.3: candidate already checked in that day (another round) → never No-Show.
    const ci = one('SELECT 1 FROM check_ins WHERE candidate_id = ? AND check_in_date = ?', iv.candidate_id, iv.scheduled_date_local);
    if (ci) continue;
    const r = run(`UPDATE interviews SET status = 'NO_SHOW', version = version + 1, updated_at = ?
                   WHERE id = ? AND status = 'SCHEDULED'`, now.toISOString(), iv.id);
    marked += r.changes; // EVT-10 — no notification is sent for No-Show (NSH-AC-06)
  }
  return marked;
}

/** JOB-02: alert once per end time; repeat every N min after 2nd extension end (FR-029, FR-032, FR-033). */
export function runOvertimeAlerts(now = new Date()) {
  const repeatMin = getSetting('alert.repeatIntervalMin');
  const nowIso = now.toISOString();
  const rows = all(`SELECT id, interviewer_id, extensions_used, current_end_at FROM interviews
                    WHERE status = 'IN_PROGRESS' AND current_end_at <= ?`, nowIso);
  let sent = 0;
  for (const iv of rows) {
    const type = [NT.OVERTIME_PLANNED_END, NT.OVERTIME_EXTENSION_1_END, NT.OVERTIME_EXTENSION_2_END][iv.extensions_used];
    // One alert per end time: key includes the extension count (BR-14/BR-15).
    if (notify({ type, interviewId: iv.id, recipientId: iv.interviewer_id, dedupeBase: `${type}:${iv.id}:${iv.extensions_used}` })) sent++;

    if (iv.extensions_used === 2) {
      const over = now.getTime() - new Date(iv.current_end_at).getTime();
      const n = Math.floor(over / (repeatMin * MIN));
      if (n >= 1) {
        // Only the latest due repeat is sent (no bursts after downtime).
        if (notify({ type: NT.OVERTIME_REPEAT, interviewId: iv.id, recipientId: iv.interviewer_id,
          dedupeBase: `${NT.OVERTIME_REPEAT}:${iv.id}:${n}`, extra: { minutesOver: n * repeatMin } })) sent++;
      }
    }
  }
  return sent;
}

/** JOB-03: interviews not ended by end of day → AUTO_CLOSED + flagged (FR-028). */
export function runAutoClose(now = new Date()) {
  const eod = getSetting('autoClose.endOfDayTime') || config.endOfDayTime;
  const rows = all(`SELECT id, actual_start_at FROM interviews WHERE status = 'IN_PROGRESS'`);
  let closed = 0;
  for (const iv of rows) {
    const closeAt = localToDate(localDate(iv.actual_start_at), eod);
    if (now < closeAt && localDate(now) === localDate(iv.actual_start_at)) continue;
    const endAt = closeAt.toISOString() >= iv.actual_start_at ? closeAt.toISOString() : now.toISOString();
    const r = run(`UPDATE interviews SET status = 'AUTO_CLOSED', auto_closed_flag = 1, actual_end_at = ?,
                   version = version + 1, updated_at = ? WHERE id = ? AND status = 'IN_PROGRESS'`,
      endAt, now.toISOString(), iv.id);
    closed += r.changes; // no further alerts: JOB-02 only considers IN_PROGRESS
  }
  return closed;
}

/** JOB-04: purge candidate personal data and photos 6 months after creation (FR-046). */
export function runRetention(now = new Date()) {
  const nowIso = now.toISOString();
  const today = localDate(now);
  const runId = uuid();
  run('INSERT INTO retention_runs(id, started_at) VALUES (?, ?)', runId, nowIso);
  const due = all('SELECT id, resume_file_id FROM candidates WHERE purged_at IS NULL AND purge_after <= ?', nowIso);
  let purged = 0, filesDeleted = 0, errors = 0;
  for (const c of due) {
    // OI-69 placeholder: postpone while the candidate has an upcoming / unfinished interview.
    const active = one(`SELECT 1 FROM interviews WHERE candidate_id = ? AND
      (status = 'IN_PROGRESS' OR (status IN ('SCHEDULED','CHECKED_IN') AND scheduled_date_local >= ?))`, c.id, today);
    if (active) continue;
    try {
      const keys = tx(() => {
        const photos = all(`SELECT f.id, f.storage_key FROM check_ins ci JOIN files f ON f.id = ci.photo_file_id WHERE ci.candidate_id = ?`, c.id);
        run('DELETE FROM check_ins WHERE candidate_id = ?', c.id);
        const resume = c.resume_file_id ? one('SELECT id, storage_key FROM files WHERE id = ?', c.resume_file_id) : null;
        run(`UPDATE candidates SET name = NULL, email = NULL, phone = NULL, position = NULL, resume_file_id = NULL, purged_at = ? WHERE id = ?`, nowIso, c.id);
        const fl = [...photos, ...(resume ? [resume] : [])];
        for (const f of fl) run('DELETE FROM files WHERE id = ?', f.id);
        return fl.map((f) => f.storage_key);
      });
      for (const k of keys) if (removeStoredObject(k)) filesDeleted++;
      purged++;
    } catch (e) {
      errors++; // retried on the next run (RET-AC-05)
      console.error('[retention] failed for candidate', c.id, e.message);
    }
  }
  run('UPDATE retention_runs SET finished_at = ?, candidates_purged = ?, files_deleted = ?, errors = ? WHERE id = ?',
    new Date().toISOString(), purged, filesDeleted, errors, runId);
  return purged;
}

export function sweep(now = new Date()) {
  const out = {};
  for (const [name, fn] of [['noShow', runNoShow], ['autoClose', runAutoClose], ['overtime', runOvertimeAlerts]]) {
    try { out[name] = fn(now); } catch (e) { console.error(`[job:${name}]`, e); }
  }
  // Retention: at most once per hour (OI-60 placeholder).
  const last = kvGet('lastRetentionRun');
  if (!last || now.getTime() - new Date(last).getTime() >= 3600e3) {
    try {
      out.retention = runRetention(now);
      run('INSERT OR REPLACE INTO kv(key, value) VALUES (?, ?)', 'lastRetentionRun', JSON.stringify(now.toISOString()));
    } catch (e) { console.error('[job:retention]', e); }
  }
  return out;
}

export function startScheduler() {
  sweep();
  return setInterval(() => sweep(), config.sweepSeconds * 1000);
}
