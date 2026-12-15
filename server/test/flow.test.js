import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'its-test-'));
process.env.DATA_DIR = tmp;

const { createApp } = await import('../src/app.js');
const { seedSettings, ensureBootstrapTa } = await import('../src/services.js');
const { runNoShow, runOvertimeAlerts, runAutoClose, runRetention } = await import('../src/jobs.js');
const { run, one, all } = await import('../src/db.js');
const { localDate, addMinutes } = await import('../src/time.js');

seedSettings();
ensureBootstrapTa();

let server, base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});
after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

// Minimal JPEG / PDF headers (type is sniffed from content).
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
const PDF = Buffer.from('%PDF-1.4\n%test\n');

async function login(email, password) {
  const r = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  assert.equal(r.status, 200);
  const sid = r.headers.get('set-cookie').match(/sid=([^;]+)/)[1];
  return async (method, p, body, form) => {
    const headers = { cookie: `sid=${sid}` };
    let payload;
    if (form) payload = form;
    else if (body !== undefined) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(`${base}${p}`, { method, headers, body: payload });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
}

const futureSlot = (minsAhead) => {
  const d = new Date(Date.now() + minsAhead * 60000);
  d.setSeconds(0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return { scheduledDate: localDate(d), scheduledStartTime: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
};

let ta, intA, intB, rec, intAId, intBId, candId;

test('MOD-01: TA creates users; roles enforced', async () => {
  const anon = await fetch(`${base}/auth/me`);
  assert.equal(anon.status, 401);
  const bad = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'ta@example.com', password: 'nope' }) });
  assert.equal((await bad.json()).error.code, 'ERR-01');

  ta = await login('ta@example.com', 'ChangeMe123!');
  for (const [email, role] of [['a@example.com', 'INTERVIEWER'], ['b@example.com', 'INTERVIEWER'], ['rec@example.com', 'RECEPTIONIST']]) {
    const r = await ta('POST', '/users', { email, password: 'Password1!', role });
    assert.equal(r.status, 201, JSON.stringify(r.body));
  }
  const dup = await ta('POST', '/users', { email: 'A@example.com', password: 'Password1!', role: 'TA' });
  assert.equal(dup.body.error.code, 'ERR-05');
  const badRole = await ta('POST', '/users', { email: 'x@example.com', password: 'Password1!', role: ['TA', 'INTERVIEWER'] });
  assert.equal(badRole.body.error.code, 'ERR-02');

  intA = await login('a@example.com', 'Password1!');
  intB = await login('b@example.com', 'Password1!');
  rec = await login('rec@example.com', 'Password1!');
  intAId = (await intA('GET', '/auth/me')).body.userId;
  intBId = (await intB('GET', '/auth/me')).body.userId;

  assert.equal((await intA('GET', '/analytics/summary?from=2026-01-01&to=2026-12-31')).body.error.code, 'ERR-03');
  assert.equal((await rec('POST', '/users', { email: 'z@example.com', password: 'Password1!', role: 'TA' })).status, 403);
  assert.equal((await rec('GET', '/settings')).status, 403);
});

test('MOD-02: settings readable by TA, not editable', async () => {
  const s = await ta('GET', '/settings');
  assert.equal(s.body.total, 6);
  assert.ok(s.body.items.every((i) => i.editable === false));
  assert.equal((await ta('PUT', '/settings/noShow.graceMin', { value: 20 })).status, 403);
  assert.equal((await ta('PUT', '/settings/unknown', { value: 1 })).status, 404);
});

test('MOD-03: candidate create, duplicate blocked (TS-10), resume link', async () => {
  const f = new FormData();
  f.set('name', 'Asha Rao'); f.set('email', 'asha@example.com'); f.set('phone', '+91 98000 00010'); f.set('position', 'Backend Engineer');
  f.set('resume', new Blob([PDF]), 'asha.pdf');
  const r = await ta('POST', '/candidates', undefined, f);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  candId = r.body.candidateId;
  assert.equal(r.body.phone, '+919800000010');

  const d = new FormData();
  d.set('name', 'Other'); d.set('email', 'other@example.com'); d.set('phone', '+919800000010'); d.set('position', 'QA');
  const dup = await ta('POST', '/candidates', undefined, d);
  assert.equal(dup.body.error.code, 'ERR-05');
  assert.equal(dup.body.error.existing[0].candidateId, candId);

  const link = await ta('GET', `/candidates/${candId}/resume`);
  assert.equal(link.status, 200);
  const file = await fetch(`${base.replace('/api/v1', '')}${link.body.url}`);
  assert.equal(file.status, 200);
  assert.equal((await ta('GET', '/candidates?query=Asha')).body.total, 1);
});

let iv1, iv2;
test('MOD-04: schedule, conflict warning (TS-11), reschedule, reassign', async () => {
  const s1 = futureSlot(60);
  const r1 = await ta('POST', '/interviews', { candidateId: candId, interviewerId: intAId, ...s1, plannedDurationMin: 45 });
  assert.equal(r1.status, 201, JSON.stringify(r1.body));
  iv1 = r1.body.interviewId;
  assert.equal(r1.body.status, 'SCHEDULED');

  const bad = await ta('POST', '/interviews', { candidateId: candId, interviewerId: intAId, ...s1, plannedDurationMin: 50 });
  assert.equal(bad.body.error.code, 'ERR-02');

  const conflict = await ta('POST', '/interviews', { candidateId: candId, interviewerId: intAId, ...s1, plannedDurationMin: 30 });
  assert.equal(conflict.body.error.code, 'ERR-07');
  assert.equal(conflict.body.error.conflicts[0].interviewId, iv1);
  const ack = await ta('POST', '/interviews', { candidateId: candId, interviewerId: intAId, ...s1, plannedDurationMin: 30, acknowledgeConflict: true });
  assert.equal(ack.status, 201);
  iv2 = ack.body.interviewId;

  const re = await ta('PATCH', `/interviews/${iv2}/schedule`, { ...futureSlot(180), acknowledgeConflict: true });
  assert.equal(re.status, 200, JSON.stringify(re.body));
  assert.equal(re.body.rescheduleCount, 1);

  const ra = await ta('PATCH', `/interviews/${iv2}/interviewer`, { interviewerId: intBId, acknowledgeConflict: true });
  assert.equal(ra.status, 200, JSON.stringify(ra.body));
  assert.equal(ra.body.previousInterviewerId, intAId);

  // Notifications logged: interviewer only (NT-01..04)
  const types = all('SELECT type, recipient_user_id FROM notification_logs WHERE channel = ?', 'EMAIL');
  assert.ok(types.some((t) => t.type === 'INTERVIEW_ASSIGNED' && t.recipient_user_id === intBId));
  assert.ok(types.some((t) => t.type === 'INTERVIEW_UNASSIGNED' && t.recipient_user_id === intAId));
});

test('MOD-06/NFR-03: interviewer sees only own; cannot start before check-in (TS-08, TS-12)', async () => {
  const mine = await intA('GET', '/interviewer/interviews');
  assert.ok(mine.body.items.every((i) => i.interviewId !== iv2));
  assert.equal((await intA('GET', `/interviewer/interviews/${iv2}`)).status, 403);
  const st = await intA('POST', `/interviews/${iv1}/start`, {});
  assert.equal(st.body.error.code, 'ERR-06');
});

test('MOD-05: check-in requires photo, covers all rounds today (TS-06), one per day', async () => {
  // Move iv2 to today too (later) so both rounds are today.
  const later = futureSlot(240);
  if (later.scheduledDate === localDate()) await ta('PATCH', `/interviews/${iv2}/schedule`, { ...later, acknowledgeConflict: true });

  const noPhoto = new FormData(); noPhoto.set('candidateId', candId);
  assert.equal((await rec('POST', '/reception/check-ins', undefined, noPhoto)).body.error.code, 'ERR-02');

  const timeField = new FormData(); timeField.set('candidateId', candId); timeField.set('checkedInAt', '2020-01-01T00:00:00Z'); timeField.set('photo', new Blob([JPEG]), 'p.jpg');
  assert.equal((await rec('POST', '/reception/check-ins', undefined, timeField)).body.error.code, 'ERR-02');

  const list = await rec('GET', '/reception/interviews');
  assert.ok(list.body.items.some((i) => i.interviewId === iv1 && i.checkInEligible));

  const f = new FormData(); f.set('candidateId', candId); f.set('photo', new Blob([JPEG]), 'p.jpg');
  const ci = await rec('POST', '/reception/check-ins', undefined, f);
  assert.equal(ci.status, 201, JSON.stringify(ci.body));
  assert.ok(ci.body.affectedInterviews.some((a) => a.interviewId === iv1));

  const again = new FormData(); again.set('candidateId', candId); again.set('photo', new Blob([JPEG]), 'p.jpg');
  assert.equal((await rec('POST', '/reception/check-ins', undefined, again)).body.error.code, 'ERR-05');

  const photo = await rec('GET', `/reception/check-ins/${ci.body.checkInId}/photo`);
  assert.equal(photo.status, 200);
  assert.ok(one("SELECT 1 FROM notification_logs WHERE type = 'CANDIDATE_ARRIVED' AND recipient_user_id = ?", intAId));
});

test('MOD-06/07: early start, extensions (max 2), alert timeline (TS-01..04)', async () => {
  const st = await intA('POST', `/interviews/${iv1}/start`, {});
  assert.equal(st.status, 200, JSON.stringify(st.body));
  assert.equal(st.body.status, 'IN_PROGRESS');
  assert.equal(st.body.plannedEndAt, addMinutes(st.body.actualStartAt, 45));

  // Time-travel: pretend planned end was reached.
  const past = new Date(Date.now() - 60000).toISOString();
  run('UPDATE interviews SET planned_end_at = ?, current_end_at = ? WHERE id = ?', past, past, iv1);
  const cnt = (t) => one('SELECT COUNT(*) AS n FROM notification_logs WHERE interview_id = ? AND type = ? AND channel = ?', iv1, t, 'EMAIL').n;
  runOvertimeAlerts(); runOvertimeAlerts();
  assert.equal(cnt('OVERTIME_PLANNED_END'), 1, 'exactly one planned-end alert');

  assert.equal((await intA('POST', `/interviews/${iv1}/extensions`, { minutes: 20 })).body.error.code, 'ERR-02');
  const e1 = await intA('POST', `/interviews/${iv1}/extensions`, { minutes: 15 });
  assert.equal(e1.status, 201, JSON.stringify(e1.body));
  assert.equal(e1.body.currentEndAt, addMinutes(past, 15)); // AC-030.2: from previous end
  runOvertimeAlerts();
  assert.equal(cnt('OVERTIME_EXTENSION_1_END'), 0);

  // ext 1 end reached
  const p2 = new Date(Date.now() - 1000).toISOString();
  run('UPDATE interviews SET current_end_at = ? WHERE id = ?', p2, iv1);
  runOvertimeAlerts(); runOvertimeAlerts();
  assert.equal(cnt('OVERTIME_EXTENSION_1_END'), 1);

  const e2 = await intA('POST', `/interviews/${iv1}/extensions`, { minutes: 10 });
  assert.equal(e2.body.extensionsRemaining, 0);
  assert.equal((await intA('POST', `/interviews/${iv1}/extensions`, { minutes: 10 })).body.error.code, 'ERR-08'); // TS-03

  const p3 = new Date(Date.now() - 1000).toISOString();
  run('UPDATE interviews SET current_end_at = ? WHERE id = ?', p3, iv1);
  runOvertimeAlerts();
  assert.equal(cnt('OVERTIME_EXTENSION_2_END'), 1);
  runOvertimeAlerts(new Date(Date.now() + 10.5 * 60000));
  runOvertimeAlerts(new Date(Date.now() + 15 * 60000));
  assert.equal(cnt('OVERTIME_REPEAT'), 1);
  runOvertimeAlerts(new Date(Date.now() + 21 * 60000));
  assert.equal(cnt('OVERTIME_REPEAT'), 2);

  const end = await intA('POST', `/interviews/${iv1}/end`, {});
  assert.equal(end.body.status, 'COMPLETED');
  runOvertimeAlerts(new Date(Date.now() + 31 * 60000));
  assert.equal(cnt('OVERTIME_REPEAT'), 2, 'no alerts after end (TS-04)');
});

test('MOD-09: No-Show at +15 (TS-05), late check-in reverts (TS-07), reschedule No-Show', async () => {
  const f = new FormData();
  f.set('name', 'Ravi'); f.set('email', 'ravi@example.com'); f.set('phone', '9800000011'); f.set('position', 'QA');
  const c = (await ta('POST', '/candidates', undefined, f)).body.candidateId;
  const r = await ta('POST', '/interviews', { candidateId: c, interviewerId: intBId, ...futureSlot(30), plannedDurationMin: 30, acknowledgeConflict: true });
  const id = r.body.interviewId;
  const startAt = one('SELECT scheduled_start_at FROM interviews WHERE id = ?', id).scheduled_start_at;
  runNoShow(new Date(new Date(startAt).getTime() + 14 * 60000));
  assert.equal(one('SELECT status FROM interviews WHERE id = ?', id).status, 'SCHEDULED');
  runNoShow(new Date(new Date(startAt).getTime() + 15 * 60000));
  assert.equal(one('SELECT status FROM interviews WHERE id = ?', id).status, 'NO_SHOW');

  if (r.body.scheduledDate === localDate()) {
    const ci = new FormData(); ci.set('candidateId', c); ci.set('photo', new Blob([JPEG]), 'p.jpg');
    const res = await rec('POST', '/reception/check-ins', undefined, ci);
    assert.equal(res.status, 201);
    assert.equal(res.body.affectedInterviews[0].previousStatus, 'NO_SHOW');
    assert.equal(one('SELECT status FROM interviews WHERE id = ?', id).status, 'CHECKED_IN');
  }
});

test('MOD-06: day-end auto-close flags interview (TS-09)', async () => {
  const f = new FormData();
  f.set('name', 'Meera'); f.set('email', 'meera@example.com'); f.set('phone', '9800000012'); f.set('position', 'PM');
  const c = (await ta('POST', '/candidates', undefined, f)).body.candidateId;
  const id = (await ta('POST', '/interviews', { candidateId: c, interviewerId: intBId, ...futureSlot(20), plannedDurationMin: 30, acknowledgeConflict: true })).body.interviewId;
  const yesterday = new Date(Date.now() - 86400e3).toISOString();
  run("UPDATE interviews SET status = 'CHECKED_IN' WHERE id = ?", id);
  run("UPDATE interviews SET status = 'IN_PROGRESS', actual_start_at = ?, planned_end_at = ?, current_end_at = ? WHERE id = ?", yesterday, yesterday, yesterday, id);
  runAutoClose();
  const row = one('SELECT status, auto_closed_flag, actual_end_at FROM interviews WHERE id = ?', id);
  assert.equal(row.status, 'AUTO_CLOSED');
  assert.equal(row.auto_closed_flag, 1);
});

test('MOD-10: analytics TA-only and computed', async () => {
  const from = localDate(new Date(Date.now() - 3 * 86400e3));
  const to = localDate(new Date(Date.now() + 7 * 86400e3));
  const s = await ta('GET', `/analytics/summary?from=${from}&to=${to}`);
  assert.equal(s.status, 200, JSON.stringify(s.body));
  assert.ok(s.body.interviewsScheduled >= 3);
  assert.equal(s.body.statusBreakdown.completed, 1);
  assert.equal(s.body.extensions.two, 1);
  const tas = await ta('GET', `/analytics/ta-statistics?from=${from}&to=${to}`);
  assert.equal(tas.body.items.length, 1);
  assert.equal((await ta('GET', `/analytics/summary?from=${to}&to=${from}`)).body.error.code, 'ERR-02');
  assert.equal((await ta('GET', `/analytics/scheduled-trend?from=${from}&to=${to}&groupBy=week`)).status, 200);
  assert.equal((await ta('GET', '/dashboard')).status, 200);
});

test('MOD-11: retention purges personal data and photos (TS-13)', async () => {
  run('UPDATE candidates SET purge_after = ? WHERE id = ?', new Date(Date.now() - 1000).toISOString(), candId);
  // OI-69 placeholder: open rounds today postpone the purge.
  runRetention();
  assert.equal(one('SELECT purged_at FROM candidates WHERE id = ?', candId).purged_at, null);
  run("UPDATE interviews SET scheduled_date_local = '2020-01-01' WHERE candidate_id = ?", candId);
  runRetention();
  const c = one('SELECT * FROM candidates WHERE id = ?', candId);
  assert.ok(c.purged_at);
  assert.equal(c.name, null);
  assert.equal(one('SELECT COUNT(*) AS n FROM check_ins WHERE candidate_id = ?', candId).n, 0);
  assert.equal((await ta('GET', `/candidates/${candId}`)).body.error.code, 'ERR-04');
  // RET-AC-07: same email can be reused afterwards
  const f = new FormData();
  f.set('name', 'Asha Rao'); f.set('email', 'asha@example.com'); f.set('phone', '+919800000010'); f.set('position', 'Backend Engineer');
  assert.equal((await ta('POST', '/candidates', undefined, f)).status, 201);
});
