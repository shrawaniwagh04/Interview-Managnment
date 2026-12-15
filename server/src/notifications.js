// MOD-08 Notifications: interviewer only (BR-19), by email + browser push (FR-034).
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import webpush from 'web-push';
import { one, all, run } from './db.js';
import { config } from './config.js';
import { kvGet, uuid } from './services.js';
import { nowIso, localTime } from './time.js';

export const NT = {
  INTERVIEW_SCHEDULED: 'INTERVIEW_SCHEDULED',
  INTERVIEW_RESCHEDULED: 'INTERVIEW_RESCHEDULED',
  INTERVIEW_ASSIGNED: 'INTERVIEW_ASSIGNED',
  INTERVIEW_UNASSIGNED: 'INTERVIEW_UNASSIGNED',
  CANDIDATE_ARRIVED: 'CANDIDATE_ARRIVED',
  OVERTIME_PLANNED_END: 'OVERTIME_PLANNED_END',
  OVERTIME_EXTENSION_1_END: 'OVERTIME_EXTENSION_1_END',
  OVERTIME_EXTENSION_2_END: 'OVERTIME_EXTENSION_2_END',
  OVERTIME_REPEAT: 'OVERTIME_REPEAT',
};

const vapid = kvGet('vapidKeys', () => webpush.generateVAPIDKeys());
webpush.setVapidDetails(config.vapidSubject, vapid.publicKey, vapid.privateKey);
export const vapidPublicKey = vapid.publicKey;

const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host, port: config.smtp.port, secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;
const mailLog = path.join(config.dataDir, 'mail.log');

/** Message content per type (MOD-08 §3.3; wording is a placeholder for OI-59). */
function buildMessage(type, iv, extra) {
  const name = iv.candidate_name ?? 'Candidate';
  const when = `${iv.scheduled_date_local} ${iv.scheduled_time_local}`;
  const remaining = 2 - iv.extensions_used;
  switch (type) {
    case NT.INTERVIEW_SCHEDULED:
      return [`Interview scheduled: ${name}`, `You have an interview with ${name} on ${when} (${iv.planned_duration_min} min).`];
    case NT.INTERVIEW_RESCHEDULED:
      return [`Interview rescheduled: ${name}`, `Your interview with ${name} has been moved to ${when} (${iv.planned_duration_min} min).`];
    case NT.INTERVIEW_ASSIGNED:
      return [`Interview assigned to you: ${name}`, `You are now the interviewer for ${name} on ${when} (${iv.planned_duration_min} min).`];
    case NT.INTERVIEW_UNASSIGNED:
      return [`Interview reassigned: ${name}`, `You are no longer the interviewer for ${name} on ${when}.`];
    case NT.CANDIDATE_ARRIVED:
      return [`Candidate arrived: ${name}`, `${name} checked in at ${localTime(extra.checkedInAt)} for the ${iv.scheduled_time_local} interview.`];
    case NT.OVERTIME_PLANNED_END:
      return [`Planned end time reached: ${name}`, `The interview with ${name} reached its planned end time (${localTime(iv.planned_end_at)}). Extensions remaining: ${remaining}.`];
    case NT.OVERTIME_EXTENSION_1_END:
      return [`First extension ended: ${name}`, `The first extension for ${name} ended at ${localTime(iv.current_end_at)}. Extensions remaining: ${remaining}.`];
    case NT.OVERTIME_EXTENSION_2_END:
      return [`Second extension ended: ${name}`, `The second extension for ${name} ended at ${localTime(iv.current_end_at)}. No extensions remaining — please end the interview.`];
    case NT.OVERTIME_REPEAT:
      return [`Interview still running: ${name}`, `The interview with ${name} is ${extra.minutesOver} minutes past its final end time. Please end the interview.`];
    default:
      return [type, type];
  }
}

function interviewForMessage(interviewId) {
  return one(`SELECT i.*, c.name AS candidate_name FROM interviews i JOIN candidates c ON c.id = i.candidate_id WHERE i.id = ?`, interviewId);
}

/**
 * Sends one notification by email and push to an interviewer.
 * dedupeBase makes the send idempotent (one alert per end time, BR-14/15).
 * Returns false if it was already sent.
 */
export function notify({ type, interviewId, recipientId, dedupeBase, extra = {} }) {
  const recipient = one('SELECT id, email, role FROM users WHERE id = ?', recipientId);
  if (!recipient || recipient.role !== 'INTERVIEWER') return false; // NOT-AC-03, FR-039
  const iv = interviewForMessage(interviewId);
  if (!iv) return false;
  const base = dedupeBase ?? `${type}:${interviewId}:${recipientId}:${uuid()}`;
  const now = nowIso();
  const emailLogId = uuid();
  const res = run(`INSERT OR IGNORE INTO notification_logs(id, type, interview_id, recipient_user_id, channel, dedupe_key, trigger_at, created_at)
       VALUES (?, ?, ?, ?, 'EMAIL', ?, ?, ?)`, emailLogId, type, interviewId, recipientId, `${base}:EMAIL`, now, now);
  if (res.changes === 0) return false;

  const [subject, body] = buildMessage(type, iv, extra);
  const subs = all('SELECT * FROM push_subscriptions WHERE user_id = ?', recipientId);
  const pushLogs = subs.map((s) => {
    const id = uuid();
    run(`INSERT OR IGNORE INTO notification_logs(id, type, interview_id, recipient_user_id, channel, dedupe_key, trigger_at, created_at)
         VALUES (?, ?, ?, ?, 'PUSH', ?, ?, ?)`, id, type, interviewId, recipientId, `${base}:PUSH:${s.id}`, now, now);
    return { id, sub: s };
  });

  // Deliver asynchronously; one channel failing does not block the other (NOT-WF-05).
  setImmediate(() => {
    sendEmail(emailLogId, recipient.email, subject, body);
    for (const p of pushLogs) sendPush(p.id, p.sub, { type, interviewId, title: subject, body });
  });
  return true;
}

const markLog = (id, ok, err) =>
  run(`UPDATE notification_logs SET delivery_status = ?, sent_at = ?, attempts = attempts + 1, last_error = ? WHERE id = ?`,
    ok ? 'SENT' : 'FAILED', ok ? nowIso() : null, err ?? null, id);

async function sendEmail(logId, to, subject, text) {
  try {
    if (transporter) {
      await transporter.sendMail({ from: config.smtp.from, to, subject, text });
    } else {
      fs.appendFileSync(mailLog, `[${nowIso()}] To: ${to}\nSubject: ${subject}\n${text}\n\n`);
    }
    markLog(logId, true);
  } catch (e) {
    markLog(logId, false, String(e.code || e.responseCode || 'SEND_FAILED'));
  }
}

async function sendPush(logId, sub, payload) {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh_key, auth: sub.auth_key } },
      JSON.stringify(payload), { TTL: 600 });
    markLog(logId, true);
    run('UPDATE push_subscriptions SET last_success_at = ? WHERE id = ?', nowIso(), sub.id);
  } catch (e) {
    markLog(logId, false, String(e.statusCode || 'PUSH_FAILED'));
    if (e.statusCode === 404 || e.statusCode === 410) run('DELETE FROM push_subscriptions WHERE id = ?', sub.id); // NOT-WF-04 A2
  }
}
