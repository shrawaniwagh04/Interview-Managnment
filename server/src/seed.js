// Demo data: one user per role, two candidates, interviews today (for trying the flow locally).
if (process.env.OFFICE_TIMEZONE) process.env.TZ = process.env.OFFICE_TIMEZONE;
const { one, run } = await import('./db.js');
const { seedSettings, ensureBootstrapTa, createUser, uuid } = await import('./services.js');
const { localDate, localTime, addMinutes } = await import('./time.js');

seedSettings();
ensureBootstrapTa();
const ta = one("SELECT id FROM users WHERE role = 'TA' ORDER BY created_at LIMIT 1");
const user = (email, role) => one('SELECT id FROM users WHERE email = ?', email) ?? createUser({ email, password: 'Password123!', role, createdBy: ta.id });
const i1 = user('interviewer1@example.com', 'INTERVIEWER');
const i2 = user('interviewer2@example.com', 'INTERVIEWER');
user('reception@example.com', 'RECEPTIONIST');

function candidate(name, email, phone, position) {
  const ex = one('SELECT id FROM candidates WHERE email = ?', email);
  if (ex) return ex.id;
  const id = uuid();
  const now = new Date();
  const purge = new Date(now); purge.setMonth(purge.getMonth() + 6);
  run(`INSERT INTO candidates(id, name, email, phone, position, created_by, created_at, purge_after) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id, name, email, phone, position, ta.id, now.toISOString(), purge.toISOString());
  return id;
}
const c1 = candidate('Asha Rao', 'asha.rao@example.com', '+919800000010', 'Backend Engineer');
const c2 = candidate('Vikram Shah', 'vikram.shah@example.com', '+919800000011', 'QA Engineer');

function interview(candidateId, interviewerId, minsFromNow, duration) {
  const d = new Date(Date.now() + minsFromNow * 60000); d.setSeconds(0, 0);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5);
  const start = d.toISOString();
  const now = new Date().toISOString();
  run(`INSERT INTO interviews(id, candidate_id, interviewer_id, scheduled_by_id, scheduled_start_at, scheduled_end_at, scheduled_date_local,
         scheduled_time_local, planned_duration_min, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    uuid(), candidateId, interviewerId, ta.id, start, addMinutes(start, duration), localDate(d), localTime(d), duration, now, now);
}
if (!one('SELECT 1 FROM interviews LIMIT 1')) {
  interview(c1, i1.id, 30, 45);
  interview(c1, i2.id, 120, 30);
  interview(c2, i1.id, 180, 60);
}
console.log(`Seeded. Logins (password Password123!): interviewer1@example.com, interviewer2@example.com, reception@example.com
TA: ${process.env.BOOTSTRAP_TA_EMAIL || 'ta@example.com'} / ${process.env.BOOTSTRAP_TA_PASSWORD ? '(BOOTSTRAP_TA_PASSWORD)' : 'ChangeMe123!'}`);
