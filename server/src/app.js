import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import fs from 'node:fs';
import { db, one, all, run, tx } from './db.js';
import { config } from './config.js';
import { ApiError, fail, Validator, isUuid, isEmail } from './errors.js';
import {
  uuid, getSetting, verifyPassword, createSession, sessionUser, deleteSession, createUser,
  sniffMime, PHOTO_TYPES, RESUME_TYPES, storeFile, removeStoredObject, signedFileUrl, resolveSignedFile,
} from './services.js';
import { notify, NT, vapidPublicKey } from './notifications.js';
import { nowIso, localDate, localTime, localToDate, addMinutes, isValidDate, isValidTime } from './time.js';

const ROLES = ['TA', 'INTERVIEWER', 'RECEPTIONIST'];
const STATUSES = ['SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW', 'AUTO_CLOSED'];

// ---------------- helpers ----------------
const h = (fn) => (req, res, next) => {
  try {
    const r = fn(req, res);
    if (r && typeof r.then === 'function') r.catch(next);
  } catch (e) { next(e); }
};

function auth(...roles) {
  return (req, res, next) => {
    const user = sessionUser(req.cookies?.sid);
    if (!user) return next(new ApiError('UNAUTHENTICATED', 'Please log in'));
    if (roles.length && !roles.includes(user.role)) return next(new ApiError('FORBIDDEN', 'You do not have access to this function'));
    req.user = user;
    next();
  };
}

/** Rejects unknown JSON properties (ERR-02). */
function onlyKeys(body, allowed) {
  const v = new Validator('Request contains fields that are not allowed');
  for (const k of Object.keys(body || {})) if (!allowed.includes(k)) v.add(k, 'unknown', 'Field is not allowed');
  v.throwIfAny();
}

function paging(q) {
  const page = Math.max(1, parseInt(q.page ?? '1', 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(q.pageSize ?? '25', 10) || 25));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

const pathId = (id, what = 'id') => {
  if (!isUuid(id)) fail('VALIDATION_ERROR', `Invalid ${what}`, { fields: [{ field: what, rule: 'uuid', message: 'Must be a valid id' }] });
  return id;
};

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: Math.max(config.maxPhotoBytes, config.maxResumeBytes), files: 1 } });

// ---------------- view mappers ----------------
const INTERVIEW_SELECT = `
  SELECT i.*, c.name AS candidate_name, c.position AS candidate_position, c.purged_at AS candidate_purged_at,
         iu.email AS interviewer_email, su.email AS scheduled_by_email
  FROM interviews i
  JOIN candidates c ON c.id = i.candidate_id
  JOIN users iu ON iu.id = i.interviewer_id
  JOIN users su ON su.id = i.scheduled_by_id`;

const extensionsOf = (id) =>
  all('SELECT sequence, minutes, created_at FROM extensions WHERE interview_id = ? ORDER BY sequence', id)
    .map((e) => ({ sequence: e.sequence, minutes: e.minutes, createdAt: e.created_at }));

const isOvertime = (r) => r.status === 'IN_PROGRESS' && Date.now() > new Date(r.current_end_at).getTime();

function taView(r, withExtensions = false) {
  const v = {
    interviewId: r.id,
    candidate: { candidateId: r.candidate_id, name: r.candidate_name },
    interviewer: { userId: r.interviewer_id, email: r.interviewer_email },
    scheduledBy: { userId: r.scheduled_by_id, email: r.scheduled_by_email },
    scheduledDate: r.scheduled_date_local,
    scheduledStartTime: r.scheduled_time_local,
    plannedDurationMin: r.planned_duration_min,
    status: r.status,
    actualStartAt: r.actual_start_at,
    plannedEndAt: r.planned_end_at,
    currentEndAt: r.current_end_at,
    extensionsUsed: r.extensions_used,
    actualEndAt: r.actual_end_at,
    autoClosedFlag: !!r.auto_closed_flag,
    isOvertime: isOvertime(r),
    rescheduleCount: r.reschedule_count,
    version: r.version,
  };
  if (withExtensions) v.extensions = extensionsOf(r.id);
  return v;
}

function interviewerView(r) {
  const ci = one('SELECT checked_in_at FROM check_ins WHERE candidate_id = ? AND check_in_date = ?', r.candidate_id, r.scheduled_date_local);
  return {
    interviewId: r.id,
    candidate: { name: r.candidate_name, position: r.candidate_position },
    checkedInAt: ci?.checked_in_at ?? null,
    scheduledDate: r.scheduled_date_local,
    scheduledStartTime: r.scheduled_time_local,
    plannedDurationMin: r.planned_duration_min,
    status: r.status,
    actualStartAt: r.actual_start_at,
    plannedEndAt: r.planned_end_at,
    currentEndAt: r.current_end_at,
    extensionsUsed: r.extensions_used,
    extensionsRemaining: getSetting('extension.maxCount') - r.extensions_used,
    extensions: extensionsOf(r.id),
    isOvertime: isOvertime(r),
    actualEndAt: r.actual_end_at,
    autoClosedFlag: !!r.auto_closed_flag,
  };
}

const getInterviewRow = (id) => one(`${INTERVIEW_SELECT} WHERE i.id = ?`, id);

function candidateCheckIn(candidateId, date) {
  return one('SELECT * FROM check_ins WHERE candidate_id = ? AND check_in_date = ?', candidateId, date);
}

/** Double-booking check (FR-011). OI-42 placeholder: overlap of [start, start+duration) with active interviews. */
function findConflicts(interviewerId, startIso, endIso, excludeId = '') {
  return all(`SELECT id, scheduled_date_local, scheduled_time_local, planned_duration_min FROM interviews
              WHERE interviewer_id = ? AND id <> ? AND status IN ('SCHEDULED','CHECKED_IN','IN_PROGRESS')
                AND scheduled_start_at < ? AND scheduled_end_at > ?`, interviewerId, excludeId, endIso, startIso)
    .map((c) => ({ interviewId: c.id, scheduledDate: c.scheduled_date_local, scheduledStartTime: c.scheduled_time_local, plannedDurationMin: c.planned_duration_min }));
}

function assertActiveInterviewer(v, interviewerId, field = 'interviewerId') {
  if (!v.check(isUuid(interviewerId), field, 'VAL-07', 'Select exactly one interviewer')) return null;
  const u = one('SELECT id FROM users WHERE id = ? AND role = ? AND is_active = 1', interviewerId, 'INTERVIEWER');
  v.check(!!u, field, 'VAL-07', 'Interviewer not found');
  return u;
}

function validateSchedule(v, body) {
  const okDate = v.check(isValidDate(body.scheduledDate), 'scheduledDate', 'VAL-08', 'Enter a valid date (YYYY-MM-DD)');
  const okTime = v.check(isValidTime(body.scheduledStartTime), 'scheduledStartTime', 'VAL-08', 'Enter a valid time (HH:mm)');
  if (okDate && okTime) {
    const start = localToDate(body.scheduledDate, body.scheduledStartTime);
    // OI-25 placeholder: interviews cannot be scheduled in the past.
    v.check(start.getTime() > Date.now(), 'scheduledStartTime', 'VAL-08', 'Scheduled time must be in the future');
    return start;
  }
  return null;
}

// ---------------- app ----------------
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  const api = express.Router();

  // ---- Ops ----
  api.get('/health/live', (req, res) => res.json({ status: 'ok' }));
  api.get('/health/ready', h((req, res) => { one('SELECT 1 AS ok'); res.json({ status: 'ok', checks: { database: 'ok' } }); }));

  // ================= MOD-01 Authentication & Users =================
  api.post('/auth/login', h((req, res) => {
    const { email, password } = req.body || {};
    const v = new Validator('Email and password are required');
    v.check(isEmail(email), 'email', 'VAL-17', 'Enter a valid email address');
    v.check(typeof password === 'string' && password.length > 0, 'password', 'VAL-19', 'Enter your password');
    v.throwIfAny();
    const u = one('SELECT * FROM users WHERE email = ? COLLATE NOCASE', email.trim());
    if (!u || !u.is_active || !verifyPassword(password, u.password_hash)) fail('UNAUTHENTICATED', 'Email or password is incorrect');
    const s = createSession(u.id);
    res.cookie('sid', s.id, { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/', expires: new Date(s.expires) });
    res.json({ user: { userId: u.id, email: u.email, role: u.role } });
  }));

  api.post('/auth/logout', h((req, res) => {
    if (req.cookies?.sid) deleteSession(req.cookies.sid);
    res.clearCookie('sid', { path: '/' });
    res.status(204).end();
  }));

  api.get('/auth/me', auth(), (req, res) => res.json({ userId: req.user.id, email: req.user.email, role: req.user.role }));

  api.post('/users', auth('TA'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['email', 'password', 'role']);
    const v = new Validator('User could not be created');
    v.check(isEmail(b.email), 'email', 'VAL-17', 'Enter a valid email address');
    v.check(typeof b.password === 'string' && b.password.length >= 8, 'password', 'VAL-19', 'Password must be at least 8 characters');
    v.check(typeof b.role === 'string' && ROLES.includes(b.role), 'role', 'VAL-18', 'Select exactly one role');
    v.throwIfAny();
    if (one('SELECT 1 FROM users WHERE email = ? COLLATE NOCASE', b.email.trim()))
      fail('DUPLICATE', 'A user with this email already exists', { fields: [{ field: 'email', rule: 'VAL-17', message: 'Email already used' }] });
    const u = createUser({ email: b.email, password: b.password, role: b.role, createdBy: req.user.id });
    res.status(201).json({ userId: u.id, email: u.email, role: u.role, createdBy: u.created_by, createdAt: u.created_at });
  }));

  api.get('/users', auth('TA'), h((req, res) => {
    if (req.query.role !== 'INTERVIEWER')
      fail('VALIDATION_ERROR', 'Only role=INTERVIEWER is supported', { fields: [{ field: 'role', rule: 'OI-35', message: 'role must be INTERVIEWER' }] });
    const { page, pageSize, offset } = paging(req.query);
    const total = one("SELECT COUNT(*) AS n FROM users WHERE role = 'INTERVIEWER' AND is_active = 1").n;
    const items = all("SELECT id, email, role FROM users WHERE role = 'INTERVIEWER' AND is_active = 1 ORDER BY email LIMIT ? OFFSET ?", pageSize, offset)
      .map((u) => ({ userId: u.id, email: u.email, role: u.role }));
    res.json({ items, total, page, pageSize });
  }));

  // ================= MOD-02 Settings =================
  api.get('/settings', auth('TA'), h((req, res) => {
    const items = all('SELECT key, value, editable FROM settings ORDER BY rowid').map((s) => ({ key: s.key, value: JSON.parse(s.value), editable: !!s.editable }));
    res.json({ items, total: items.length });
  }));

  api.put('/settings/:key', auth('TA'), h((req, res) => {
    const s = one('SELECT * FROM settings WHERE key = ?', req.params.key);
    if (!s) fail('NOT_FOUND', 'Unknown setting');
    // C-3 / OI-2: every key is read-only until editable values are decided.
    if (!s.editable) fail('FORBIDDEN', 'This setting is not editable');
    fail('FORBIDDEN', 'Setting updates are not enabled');
  }));

  // ================= MOD-03 Candidates =================
  api.post('/candidates', auth('TA'), upload.single('resume'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['name', 'email', 'phone', 'position']);
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    const email = typeof b.email === 'string' ? b.email.trim() : '';
    const phone = typeof b.phone === 'string' ? b.phone.replace(/[\s\-().]/g, '') : '';
    const position = typeof b.position === 'string' ? b.position.trim() : '';
    const v = new Validator('Candidate could not be created');
    v.check(name.length > 0 && name.length <= 200, 'name', 'VAL-01', 'Enter the candidate name');
    v.check(isEmail(email), 'email', 'VAL-02', 'Enter a valid email address');
    v.check(/^\+?\d{7,15}$/.test(phone), 'phone', 'VAL-03', 'Enter a valid phone number');
    v.check(position.length > 0 && position.length <= 200, 'position', 'VAL-04', 'Enter the position applied for');
    let mime = null;
    if (req.file) {
      mime = sniffMime(req.file.buffer);
      v.check(RESUME_TYPES.includes(mime), 'resume', 'VAL-05', 'Resume must be a PDF or Word document');
      v.check(req.file.size <= config.maxResumeBytes, 'resume', 'VAL-05', 'Resume is too large');
    } else if (config.resumeRequired) v.add('resume', 'VAL-05', 'Resume is required');
    v.throwIfAny();

    // FR-007 / BR-3: block if email OR phone already exists.
    const existing = all('SELECT id, name, email, phone FROM candidates WHERE purged_at IS NULL AND (email = ? COLLATE NOCASE OR phone = ?)', email, phone);
    if (existing.length) {
      const fields = [];
      if (existing.some((e) => e.email.toLowerCase() === email.toLowerCase())) fields.push({ field: 'email', rule: 'VAL-02', message: 'Email already used' });
      if (existing.some((e) => e.phone === phone)) fields.push({ field: 'phone', rule: 'VAL-03', message: 'Phone already used' });
      fail('DUPLICATE', 'A candidate with this email or phone already exists', { fields, existing: existing.map((e) => ({ candidateId: e.id, name: e.name })) });
    }

    const id = uuid();
    const now = new Date();
    const purgeAfter = new Date(now); purgeAfter.setMonth(purgeAfter.getMonth() + 6); // FR-046 (start point OI-15: creation)
    tx(() => {
      let fileId = null;
      if (req.file) {
        const f = storeFile({ buffer: req.file.buffer, kind: 'RESUME', mime, originalName: req.file.originalname, userId: req.user.id });
        fileId = f.id;
      }
      run(`INSERT INTO candidates(id, name, email, phone, position, resume_file_id, created_by, created_at, purge_after)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, id, name, email, phone, position, fileId, req.user.id, now.toISOString(), purgeAfter.toISOString());
    });
    res.status(201).json(candidateDetail(id, false));
  }));

  function candidateDetail(id, withInterviews = true) {
    const c = one('SELECT * FROM candidates WHERE id = ? AND purged_at IS NULL', id);
    if (!c) fail('NOT_FOUND', 'Candidate not found');
    const f = c.resume_file_id ? one('SELECT original_file_name, size_bytes FROM files WHERE id = ?', c.resume_file_id) : null;
    const out = {
      candidateId: c.id, name: c.name, email: c.email, phone: c.phone, position: c.position,
      resume: f ? { fileName: f.original_file_name, sizeBytes: f.size_bytes } : null,
      createdBy: c.created_by, createdAt: c.created_at,
    };
    if (withInterviews) {
      out.interviews = all(`${INTERVIEW_SELECT} WHERE i.candidate_id = ? ORDER BY i.scheduled_start_at`, id).map((r) => taView(r));
    }
    return out;
  }

  api.get('/candidates', auth('TA'), h((req, res) => {
    const q = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    if (q && q.length < 2) fail('VALIDATION_ERROR', 'Search needs at least 2 characters', { fields: [{ field: 'query', rule: 'min', message: 'At least 2 characters' }] });
    const { page, pageSize, offset } = paging(req.query);
    const like = `%${q.replace(/[%_]/g, '')}%`;
    const where = q ? 'purged_at IS NULL AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)' : 'purged_at IS NULL';
    const params = q ? [like, like, like] : [];
    const total = one(`SELECT COUNT(*) AS n FROM candidates WHERE ${where}`, ...params).n;
    const items = all(`SELECT id, name, email, phone, position FROM candidates WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, ...params, pageSize, offset)
      .map((c) => ({ candidateId: c.id, name: c.name, email: c.email, phone: c.phone, position: c.position }));
    res.json({ items, total, page, pageSize });
  }));

  api.get('/candidates/:id', auth('TA'), h((req, res) => res.json(candidateDetail(pathId(req.params.id, 'candidateId')))));

  api.get('/candidates/:id/resume', auth('TA'), h((req, res) => {
    const c = one('SELECT resume_file_id FROM candidates WHERE id = ? AND purged_at IS NULL', pathId(req.params.id, 'candidateId'));
    if (!c || !c.resume_file_id) fail('NOT_FOUND', 'Resume not found');
    const f = one('SELECT original_file_name FROM files WHERE id = ?', c.resume_file_id);
    res.json({ ...signedFileUrl(c.resume_file_id), fileName: f?.original_file_name ?? null });
  }));

  // Signed file download (resume / photo); the link itself is the authorisation.
  api.get('/files/:id', h((req, res) => {
    const f = resolveSignedFile(req.params.id, req.query.exp, req.query.sig);
    if (!fs.existsSync(f.path)) fail('NOT_FOUND', 'File not found');
    res.setHeader('Content-Type', f.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (f.kind === 'RESUME') res.setHeader('Content-Disposition', `attachment; filename="${(f.original_file_name || 'resume').replace(/[^\w.\- ]/g, '_')}"`);
    fs.createReadStream(f.path).pipe(res);
  }));

  // ================= MOD-04 Interview Scheduling =================
  api.post('/interviews', auth('TA'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['candidateId', 'interviewerId', 'scheduledDate', 'scheduledStartTime', 'plannedDurationMin', 'acknowledgeConflict']);
    const v = new Validator('Interview could not be scheduled');
    if (v.check(isUuid(b.candidateId), 'candidateId', 'VAL-06', 'Select a candidate')) {
      v.check(!!one('SELECT 1 FROM candidates WHERE id = ? AND purged_at IS NULL', b.candidateId), 'candidateId', 'VAL-06', 'Candidate not found');
    }
    assertActiveInterviewer(v, b.interviewerId);
    const start = validateSchedule(v, b);
    v.check(getSetting('interview.durationOptionsMin').includes(b.plannedDurationMin), 'plannedDurationMin', 'VAL-09', 'Duration must be 30, 45 or 60 minutes');
    v.check(b.acknowledgeConflict === undefined || typeof b.acknowledgeConflict === 'boolean', 'acknowledgeConflict', 'type', 'Must be true or false');
    v.throwIfAny();

    const startIso = start.toISOString();
    const endIso = addMinutes(startIso, b.plannedDurationMin);
    const conflicts = findConflicts(b.interviewerId, startIso, endIso);
    if (conflicts.length && b.acknowledgeConflict !== true)
      fail('INTERVIEWER_CONFLICT', 'The interviewer already has an interview at this time.', { conflicts });

    const id = uuid();
    const now = nowIso();
    // OI-44 placeholder: one check-in covers all rounds that day, so a round added after check-in starts CHECKED_IN.
    const status = candidateCheckIn(b.candidateId, b.scheduledDate) ? 'CHECKED_IN' : 'SCHEDULED';
    run(`INSERT INTO interviews(id, candidate_id, interviewer_id, scheduled_by_id, scheduled_start_at, scheduled_end_at,
           scheduled_date_local, scheduled_time_local, planned_duration_min, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, b.candidateId, b.interviewerId, req.user.id, startIso, endIso, b.scheduledDate, b.scheduledStartTime, b.plannedDurationMin, status, now, now);
    notify({ type: NT.INTERVIEW_SCHEDULED, interviewId: id, recipientId: b.interviewerId }); // FR-035
    res.status(201).json(taView(getInterviewRow(id), true));
  }));

  api.get('/interviews', auth('TA'), h((req, res) => {
    const q = req.query;
    const v = new Validator('Invalid filter');
    const where = ['1=1'];
    const params = [];
    if (q.dateFrom !== undefined && v.check(isValidDate(q.dateFrom), 'dateFrom', 'date', 'Invalid date')) { where.push('i.scheduled_date_local >= ?'); params.push(q.dateFrom); }
    if (q.dateTo !== undefined && v.check(isValidDate(q.dateTo), 'dateTo', 'date', 'Invalid date')) { where.push('i.scheduled_date_local <= ?'); params.push(q.dateTo); }
    const statuses = [].concat(q.status ?? []).flatMap((s) => String(s).split(',')).filter(Boolean);
    if (statuses.length && v.check(statuses.every((s) => STATUSES.includes(s)), 'status', 'enum', 'Unknown status')) {
      where.push(`i.status IN (${statuses.map(() => '?').join(',')})`); params.push(...statuses);
    }
    for (const [k, col] of [['interviewerId', 'i.interviewer_id'], ['candidateId', 'i.candidate_id'], ['scheduledById', 'i.scheduled_by_id']]) {
      if (q[k] !== undefined && v.check(isUuid(q[k]), k, 'uuid', 'Invalid id')) { where.push(`${col} = ?`); params.push(q[k]); }
    }
    const sort = q.sort === 'scheduledStart:desc' ? 'DESC' : 'ASC';
    v.throwIfAny();
    const { page, pageSize, offset } = paging(q);
    const w = where.join(' AND ');
    const total = one(`SELECT COUNT(*) AS n FROM interviews i WHERE ${w}`, ...params).n;
    const items = all(`${INTERVIEW_SELECT} WHERE ${w} ORDER BY i.scheduled_start_at ${sort} LIMIT ? OFFSET ?`, ...params, pageSize, offset).map((r) => taView(r));
    res.json({ items, total, page, pageSize });
  }));

  api.get('/interviews/:id', auth('TA'), h((req, res) => {
    const r = getInterviewRow(pathId(req.params.id, 'interviewId'));
    if (!r) fail('NOT_FOUND', 'Interview not found');
    res.json(taView(r, true));
  }));

  api.patch('/interviews/:id/schedule', auth('TA'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['scheduledDate', 'scheduledStartTime', 'acknowledgeConflict', 'version']);
    const id = pathId(req.params.id, 'interviewId');
    const v = new Validator('Interview could not be rescheduled');
    const start = validateSchedule(v, b);
    v.check(b.version === undefined || Number.isInteger(b.version), 'version', 'type', 'Invalid version');
    v.throwIfAny();
    const r = getInterviewRow(id);
    if (!r) fail('NOT_FOUND', 'Interview not found');
    // FR-012 / FR-014; C-1: not after check-in or start.
    if (!['SCHEDULED', 'NO_SHOW'].includes(r.status)) fail('INVALID_STATE', 'Only scheduled or no-show interviews can be rescheduled.');
    if (b.version !== undefined && b.version !== r.version) fail('INVALID_STATE', 'The interview was changed by someone else. Reload and try again.');
    const startIso = start.toISOString();
    const endIso = addMinutes(startIso, r.planned_duration_min);
    const conflicts = findConflicts(r.interviewer_id, startIso, endIso, id);
    if (conflicts.length && b.acknowledgeConflict !== true)
      fail('INTERVIEWER_CONFLICT', 'The interviewer already has an interview at this time.', { conflicts });
    const newStatus = candidateCheckIn(r.candidate_id, b.scheduledDate) ? 'CHECKED_IN' : 'SCHEDULED';
    const upd = run(`UPDATE interviews SET scheduled_start_at = ?, scheduled_end_at = ?, scheduled_date_local = ?, scheduled_time_local = ?,
                       status = ?, reschedule_count = reschedule_count + 1, version = version + 1, updated_at = ?
                     WHERE id = ? AND version = ? AND status IN ('SCHEDULED','NO_SHOW')`,
      startIso, endIso, b.scheduledDate, b.scheduledStartTime, newStatus, nowIso(), id, r.version);
    if (upd.changes === 0) fail('INVALID_STATE', 'The interview was changed by someone else. Reload and try again.');
    notify({ type: NT.INTERVIEW_RESCHEDULED, interviewId: id, recipientId: r.interviewer_id }); // FR-036
    const n = getInterviewRow(id);
    res.json({ ...taView(n, true), interviewId: id, scheduledDate: n.scheduled_date_local, scheduledStartTime: n.scheduled_time_local, status: n.status, rescheduleCount: n.reschedule_count, version: n.version });
  }));

  api.patch('/interviews/:id/interviewer', auth('TA'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['interviewerId', 'acknowledgeConflict', 'version']);
    const id = pathId(req.params.id, 'interviewId');
    const v = new Validator('Interviewer could not be changed');
    assertActiveInterviewer(v, b.interviewerId);
    v.throwIfAny();
    const r = getInterviewRow(id);
    if (!r) fail('NOT_FOUND', 'Interview not found');
    if (r.interviewer_id === b.interviewerId)
      fail('VALIDATION_ERROR', 'Interviewer could not be changed', { fields: [{ field: 'interviewerId', rule: 'VAL-07', message: 'Select a different interviewer' }] });
    if (r.status !== 'SCHEDULED') fail('INVALID_STATE', 'Only scheduled interviews can be reassigned.'); // C-1, C-2
    if (b.version !== undefined && b.version !== r.version) fail('INVALID_STATE', 'The interview was changed by someone else. Reload and try again.');
    const conflicts = findConflicts(b.interviewerId, r.scheduled_start_at, r.scheduled_end_at, id);
    if (conflicts.length && b.acknowledgeConflict !== true)
      fail('INTERVIEWER_CONFLICT', 'The interviewer already has an interview at this time.', { conflicts });
    const upd = run(`UPDATE interviews SET interviewer_id = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ? AND status = 'SCHEDULED'`,
      b.interviewerId, nowIso(), id, r.version);
    if (upd.changes === 0) fail('INVALID_STATE', 'The interview was changed by someone else. Reload and try again.');
    notify({ type: NT.INTERVIEW_ASSIGNED, interviewId: id, recipientId: b.interviewerId });   // FR-037 new
    notify({ type: NT.INTERVIEW_UNASSIGNED, interviewId: id, recipientId: r.interviewer_id }); // FR-037 previous
    const n = getInterviewRow(id);
    res.json({ ...taView(n, true), interviewerId: n.interviewer_id, previousInterviewerId: r.interviewer_id });
  }));

  // ================= MOD-05 Reception & Check-In =================
  api.get('/reception/interviews', auth('RECEPTIONIST'), h((req, res) => {
    const today = localDate();
    if (req.query.date !== undefined && req.query.date !== today)
      fail('VALIDATION_ERROR', 'Only today can be viewed', { fields: [{ field: 'date', rule: 'OI-4', message: 'Only today is available' }] });
    const { page, pageSize, offset } = paging({ pageSize: 100, ...req.query });
    const where = `i.scheduled_date_local = ? AND c.purged_at IS NULL`;
    const total = one(`SELECT COUNT(*) AS n FROM interviews i JOIN candidates c ON c.id = i.candidate_id WHERE ${where}`, today).n;
    const items = all(`${INTERVIEW_SELECT} WHERE ${where} ORDER BY i.scheduled_start_at LIMIT ? OFFSET ?`, today, pageSize, offset).map((r) => {
      const ci = candidateCheckIn(r.candidate_id, today);
      return {
        interviewId: r.id,
        candidate: { candidateId: r.candidate_id, name: r.candidate_name },
        interviewer: { userId: r.interviewer_id, email: r.interviewer_email },
        scheduledDate: r.scheduled_date_local,
        scheduledStartTime: r.scheduled_time_local,
        status: r.status,
        candidateCheckedInToday: !!ci,
        checkInId: ci?.id ?? null,
        checkedInAt: ci?.checked_in_at ?? null,
        checkInEligible: !ci && ['SCHEDULED', 'NO_SHOW'].includes(r.status),
      };
    });
    res.json({ items, total, page, pageSize });
  }));

  api.post('/reception/check-ins', auth('RECEPTIONIST'), upload.single('photo'), h((req, res) => {
    const b = req.body || {};
    // FR-021: check-in time is server-generated; any client time field is rejected.
    onlyKeys(b, ['candidateId']);
    const v = new Validator('A photo is required to check in.');
    v.check(isUuid(b.candidateId), 'candidateId', 'uuid', 'Select a candidate');
    let mime = null;
    if (!req.file) v.add('photo', 'VAL-12', 'Photo is mandatory.');
    else {
      mime = sniffMime(req.file.buffer);
      v.check(PHOTO_TYPES.includes(mime), 'photo', 'VAL-12', 'Photo must be a JPEG, PNG or WebP image.');
      v.check(req.file.size <= config.maxPhotoBytes, 'photo', 'VAL-12', 'Photo is too large.');
    }
    v.throwIfAny();
    const cand = one('SELECT id FROM candidates WHERE id = ? AND purged_at IS NULL', b.candidateId);
    if (!cand) fail('NOT_FOUND', 'Candidate not found');
    const today = localDate();
    if (candidateCheckIn(b.candidateId, today)) fail('DUPLICATE', 'This candidate has already been checked in today.');

    let storedKey = null;
    let result;
    try {
      result = tx(() => {
        const eligible = all(`SELECT id, scheduled_time_local, status, interviewer_id FROM interviews
                              WHERE candidate_id = ? AND scheduled_date_local = ? AND status IN ('SCHEDULED','NO_SHOW')
                              ORDER BY scheduled_start_at`, b.candidateId, today);
        if (!eligible.length) fail('NOT_ELIGIBLE_FOR_CHECK_IN', 'This candidate has no interview scheduled for today.');
        const f = storeFile({ buffer: req.file.buffer, kind: 'PHOTO', mime, userId: req.user.id });
        storedKey = f.key;
        const checkInId = uuid();
        const at = nowIso();
        run(`INSERT INTO check_ins(id, candidate_id, check_in_date, checked_in_at, photo_file_id, receptionist_id) VALUES (?, ?, ?, ?, ?, ?)`,
          checkInId, b.candidateId, today, at, f.id, req.user.id);
        const affected = [];
        for (const iv of eligible) {
          // FR-022 all rounds today; FR-023 No-Show reverts to Checked-In.
          const u = run(`UPDATE interviews SET status = 'CHECKED_IN', version = version + 1, updated_at = ? WHERE id = ? AND status IN ('SCHEDULED','NO_SHOW')`, at, iv.id);
          if (u.changes) affected.push({ interviewId: iv.id, scheduledStartTime: iv.scheduled_time_local, previousStatus: iv.status, status: 'CHECKED_IN', interviewerId: iv.interviewer_id });
        }
        return { checkInId, at, affected };
      });
    } catch (e) {
      if (storedKey) removeStoredObject(storedKey);
      if (String(e.message).includes('UNIQUE')) fail('DUPLICATE', 'This candidate has already been checked in today.');
      throw e;
    }
    for (const a of result.affected) {
      notify({ type: NT.CANDIDATE_ARRIVED, interviewId: a.interviewId, recipientId: a.interviewerId, extra: { checkedInAt: result.at } }); // FR-038
    }
    res.status(201).json({
      checkInId: result.checkInId, candidateId: b.candidateId, checkInDate: today, checkedInAt: result.at, receptionistId: req.user.id,
      affectedInterviews: result.affected.map(({ interviewerId, ...a }) => a),
    });
  }));

  api.get('/reception/check-ins/:id/photo', auth('RECEPTIONIST'), h((req, res) => {
    const ci = one('SELECT photo_file_id FROM check_ins WHERE id = ?', pathId(req.params.id, 'checkInId'));
    if (!ci) fail('NOT_FOUND', 'Check-in not found');
    res.json(signedFileUrl(ci.photo_file_id));
  }));

  // ================= MOD-06 Interview Execution =================
  function ownInterview(req) {
    const r = getInterviewRow(pathId(req.params.id, 'interviewId'));
    if (!r) fail('NOT_FOUND', 'Interview not found');
    if (r.interviewer_id !== req.user.id) fail('FORBIDDEN', 'This interview is not assigned to you'); // NFR-03
    return r;
  }

  api.get('/interviewer/interviews', auth('INTERVIEWER'), h((req, res) => {
    const where = ['i.interviewer_id = ?'];
    const params = [req.user.id];
    if (req.query.date !== undefined) {
      if (!isValidDate(req.query.date)) fail('VALIDATION_ERROR', 'Invalid date', { fields: [{ field: 'date', rule: 'date', message: 'Invalid date' }] });
      where.push('i.scheduled_date_local = ?'); params.push(req.query.date);
    }
    const { page, pageSize, offset } = paging(req.query);
    const w = where.join(' AND ');
    const total = one(`SELECT COUNT(*) AS n FROM interviews i WHERE ${w}`, ...params).n;
    const items = all(`${INTERVIEW_SELECT} WHERE ${w} ORDER BY i.scheduled_start_at LIMIT ? OFFSET ?`, ...params, pageSize, offset).map(interviewerView);
    res.json({ items, total, page, pageSize });
  }));

  api.get('/interviewer/interviews/:id', auth('INTERVIEWER'), h((req, res) => res.json(interviewerView(ownInterview(req)))));

  api.post('/interviews/:id/start', auth('INTERVIEWER'), h((req, res) => {
    onlyKeys(req.body, []);
    const r = ownInterview(req);
    if (r.status !== 'CHECKED_IN') {
      fail('INVALID_STATE', ['SCHEDULED', 'NO_SHOW'].includes(r.status)
        ? 'Interview cannot be started: candidate has not checked in.'
        : 'Interview cannot be started in its current status.');
    }
    const start = nowIso();
    const planned = addMinutes(start, r.planned_duration_min); // FR-026: planned end from actual start
    const u = run(`UPDATE interviews SET status = 'IN_PROGRESS', actual_start_at = ?, planned_end_at = ?, current_end_at = ?, version = version + 1, updated_at = ?
                   WHERE id = ? AND interviewer_id = ? AND status = 'CHECKED_IN'`, start, planned, planned, start, r.id, req.user.id);
    if (!u.changes) fail('INVALID_STATE', 'Interview cannot be started in its current status.');
    res.json(interviewerView(getInterviewRow(r.id)));
  }));

  api.post('/interviews/:id/end', auth('INTERVIEWER'), h((req, res) => {
    onlyKeys(req.body, []);
    const r = ownInterview(req);
    const now = nowIso();
    const u = run(`UPDATE interviews SET status = 'COMPLETED', actual_end_at = ?, version = version + 1, updated_at = ?
                   WHERE id = ? AND interviewer_id = ? AND status = 'IN_PROGRESS'`, now, now, r.id, req.user.id);
    if (!u.changes) fail('INVALID_STATE', 'Only an interview in progress can be ended.');
    res.json(interviewerView(getInterviewRow(r.id)));
  }));

  // ================= MOD-07 Extensions =================
  api.post('/interviews/:id/extensions', auth('INTERVIEWER'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['minutes']);
    const id = pathId(req.params.id, 'interviewId');
    if (!getSetting('extension.optionsMin').includes(b.minutes))
      fail('VALIDATION_ERROR', 'Extension must be 10, 15 or 30 minutes.', { fields: [{ field: 'minutes', rule: 'VAL-15', message: 'Extension must be 10, 15 or 30 minutes.' }] });
    const r = ownInterview(req);
    if (r.status !== 'IN_PROGRESS') fail('INVALID_STATE', 'Only an interview in progress can be extended.');
    const max = getSetting('extension.maxCount');
    if (r.extensions_used >= max) fail('EXTENSION_LIMIT_REACHED', 'This interview has already been extended twice.');
    tx(() => {
      const cur = one('SELECT extensions_used, current_end_at FROM interviews WHERE id = ?', id);
      // AC-030.2: new end = previous current end + minutes (atomic, max 2: BR-14).
      const u = run(`UPDATE interviews SET extensions_used = extensions_used + 1, current_end_at = ?, version = version + 1, updated_at = ?
                     WHERE id = ? AND interviewer_id = ? AND status = 'IN_PROGRESS' AND extensions_used = ? AND extensions_used < ?`,
        addMinutes(cur.current_end_at, b.minutes), nowIso(), id, req.user.id, cur.extensions_used, max);
      if (!u.changes) fail('EXTENSION_LIMIT_REACHED', 'This interview has already been extended twice.');
      run('INSERT INTO extensions(id, interview_id, sequence, minutes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        uuid(), id, cur.extensions_used + 1, b.minutes, req.user.id, nowIso());
    });
    res.status(201).json(interviewerView(getInterviewRow(id)));
  }));

  // ================= MOD-08 Push subscriptions =================
  api.get('/notifications/vapid-public-key', auth('INTERVIEWER'), (req, res) => res.json({ publicKey: vapidPublicKey }));

  api.post('/notifications/push-subscriptions', auth('INTERVIEWER'), h((req, res) => {
    const b = req.body || {};
    onlyKeys(b, ['endpointDetails']);
    const d = b.endpointDetails || {};
    const v = new Validator('Invalid push subscription');
    v.check(typeof d.endpoint === 'string' && d.endpoint.startsWith('https://') && d.endpoint.length <= 2048, 'endpointDetails.endpoint', 'url', 'Invalid endpoint');
    v.check(typeof d.keys?.p256dh === 'string' && /^[\w-]+=*$/.test(d.keys.p256dh), 'endpointDetails.keys.p256dh', 'base64url', 'Invalid key');
    v.check(typeof d.keys?.auth === 'string' && /^[\w-]+=*$/.test(d.keys.auth), 'endpointDetails.keys.auth', 'base64url', 'Invalid key');
    v.throwIfAny();
    const existing = one('SELECT * FROM push_subscriptions WHERE endpoint = ?', d.endpoint);
    if (existing) {
      if (existing.user_id !== req.user.id) {
        // Same browser, different interviewer now: move the subscription.
        run('UPDATE push_subscriptions SET user_id = ?, p256dh_key = ?, auth_key = ? WHERE id = ?', req.user.id, d.keys.p256dh, d.keys.auth, existing.id);
      }
      return res.status(200).json({ subscriptionId: existing.id, createdAt: existing.created_at });
    }
    const id = uuid();
    const now = nowIso();
    run('INSERT INTO push_subscriptions(id, user_id, endpoint, p256dh_key, auth_key, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id, req.user.id, d.endpoint, d.keys.p256dh, d.keys.auth, String(req.headers['user-agent'] || '').slice(0, 300), now);
    res.status(201).json({ subscriptionId: id, createdAt: now });
  }));

  api.delete('/notifications/push-subscriptions/:id', auth('INTERVIEWER'), h((req, res) => {
    const s = one('SELECT * FROM push_subscriptions WHERE id = ?', pathId(req.params.id, 'subscriptionId'));
    if (!s) fail('NOT_FOUND', 'Subscription not found');
    if (s.user_id !== req.user.id) fail('FORBIDDEN', 'Not your subscription');
    run('DELETE FROM push_subscriptions WHERE id = ?', s.id);
    res.status(204).end();
  }));

  // ================= MOD-10 Dashboard & Analytics =================
  function scope(q, withGroupBy = false) {
    const v = new Validator('Invalid date range');
    v.check(isValidDate(q.from), 'from', 'date', "'from' must be a date (YYYY-MM-DD)");
    v.check(isValidDate(q.to), 'to', 'date', "'to' must be a date (YYYY-MM-DD)");
    if (isValidDate(q.from) && isValidDate(q.to)) v.check(q.from <= q.to, 'to', 'range', "'to' must be on or after 'from'");
    if (withGroupBy) v.check(['day', 'week', 'month'].includes(q.groupBy ?? 'day'), 'groupBy', 'enum', 'groupBy must be day, week or month');
    v.throwIfAny();
    return { from: q.from, to: q.to, groupBy: q.groupBy ?? 'day' };
  }
  // OI-61 placeholder: interviews are placed in a period by their scheduled (interview) date.
  const IN_SCOPE = 'i.scheduled_date_local BETWEEN ? AND ?';

  function statusBreakdown(extraWhere = '', ...p) {
    const r = one(`SELECT
        SUM(i.status = 'COMPLETED') AS completed, SUM(i.status = 'NO_SHOW') AS noShow, SUM(i.status = 'AUTO_CLOSED') AS autoClosed,
        SUM(i.status = 'SCHEDULED') AS scheduled, SUM(i.status = 'CHECKED_IN') AS checkedIn, SUM(i.status = 'IN_PROGRESS') AS inProgress,
        COALESCE(SUM(i.reschedule_count), 0) AS reschedules, SUM(i.reschedule_count > 0) AS rescheduledInterviews, COUNT(*) AS total
      FROM interviews i WHERE ${IN_SCOPE} ${extraWhere}`, ...p);
    const n = (x) => x ?? 0;
    return {
      total: n(r.total),
      breakdown: {
        completed: n(r.completed), noShow: n(r.noShow), autoClosed: n(r.autoClosed),
        reschedules: n(r.reschedules), rescheduledInterviews: n(r.rescheduledInterviews),
        scheduled: n(r.scheduled), checkedIn: n(r.checkedIn), inProgress: n(r.inProgress),
      },
    };
  }

  const stats = (vals) => {
    if (!vals.length) return { average: null, median: null, max: null };
    const s = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    const r1 = (x) => Math.round(x * 10) / 10;
    return { average: r1(s.reduce((a, b) => a + b, 0) / s.length), median: r1(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2), max: r1(s[s.length - 1]) };
  };

  function overtimeData(sc) {
    const rows = all(`SELECT status, planned_end_at, current_end_at, actual_end_at, extensions_used FROM interviews i
                      WHERE ${IN_SCOPE} AND i.actual_start_at IS NOT NULL`, sc.from, sc.to);
    const now = Date.now();
    const overMins = [];
    const dist = { 0: 0, 1: 0, 2: 0 };
    let autoClosedOver = 0;
    for (const r of rows) {
      dist[r.extensions_used]++;
      // OI-63 placeholder: overtime = ran past planned end. OI-65: auto-closed counted separately.
      const end = r.actual_end_at ? new Date(r.actual_end_at).getTime() : now;
      const over = (end - new Date(r.planned_end_at).getTime()) / 60000;
      if (over > 0) {
        if (r.status === 'AUTO_CLOSED') autoClosedOver++;
        else overMins.push(over);
      }
    }
    return {
      startedInterviews: rows.length,
      overtimeCount: overMins.length,
      overtimeDefinition: 'Ran past planned end time (planned duration); auto-closed interviews excluded',
      autoClosedOvertimeCount: autoClosedOver,
      extensionDistribution: dist,
      extensionMinutesTotal: one(`SELECT COALESCE(SUM(e.minutes),0) AS m FROM extensions e JOIN interviews i ON i.id = e.interview_id WHERE ${IN_SCOPE}`, sc.from, sc.to).m,
      overtimeMinutes: stats(overMins),
    };
  }

  function waitData(sc) {
    // ANL-M-05: actual start − check-in time, every round measured (OI-28 placeholder).
    const rows = all(`SELECT i.actual_start_at, ci.checked_in_at FROM interviews i
                      JOIN check_ins ci ON ci.candidate_id = i.candidate_id AND ci.check_in_date = i.scheduled_date_local
                      WHERE ${IN_SCOPE} AND i.actual_start_at IS NOT NULL`, sc.from, sc.to);
    const mins = rows.map((r) => Math.max(0, (new Date(r.actual_start_at) - new Date(r.checked_in_at)) / 60000));
    return { measuredInterviews: mins.length, minutes: stats(mins), multiRoundRule: 'All rounds measured from the day\'s single check-in' };
  }

  api.get('/analytics/summary', auth('TA'), h((req, res) => {
    const sc = scope(req.query);
    const sb = statusBreakdown('', sc.from, sc.to);
    const ot = overtimeData(sc);
    const wt = waitData(sc);
    res.json({
      scope: { from: sc.from, to: sc.to },
      interviewsScheduled: sb.total,
      statusBreakdown: sb.breakdown,
      overtime: { count: ot.overtimeCount, definition: ot.overtimeDefinition, minutes: ot.overtimeMinutes },
      extensions: { zero: ot.extensionDistribution[0], one: ot.extensionDistribution[1], two: ot.extensionDistribution[2] },
      waitTime: wt.minutes,
    });
  }));

  api.get('/analytics/ta-statistics', auth('TA'), h((req, res) => {
    const sc = scope(req.query);
    const tas = all("SELECT id, email FROM users WHERE role = 'TA' ORDER BY email");
    const items = tas.map((t) => {
      const sb = statusBreakdown('AND i.scheduled_by_id = ?', sc.from, sc.to, t.id);
      return { taUserId: t.id, taEmail: t.email, interviewsScheduled: sb.total, statusBreakdown: sb.breakdown };
    });
    res.json({ scope: { from: sc.from, to: sc.to }, items, total: items.length });
  }));

  api.get('/analytics/scheduled-trend', auth('TA'), h((req, res) => {
    const sc = scope(req.query, true);
    const rows = all(`SELECT scheduled_date_local AS d, COUNT(*) AS n FROM interviews i WHERE ${IN_SCOPE} GROUP BY d ORDER BY d`, sc.from, sc.to);
    const buckets = new Map();
    for (const r of rows) {
      const [y, m, dd] = r.d.split('-').map(Number);
      let key = r.d;
      if (sc.groupBy === 'month') key = `${r.d.slice(0, 7)}-01`;
      if (sc.groupBy === 'week') { const dt = new Date(y, m - 1, dd); dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7)); key = localDate(dt); }
      buckets.set(key, (buckets.get(key) ?? 0) + r.n);
    }
    const items = [...buckets].map(([periodStart, count]) => ({ periodStart, count }));
    res.json({ groupBy: sc.groupBy, items, total: items.length });
  }));

  api.get('/analytics/overtime-extensions', auth('TA'), h((req, res) => res.json(overtimeData(scope(req.query)))));
  api.get('/analytics/wait-time', auth('TA'), h((req, res) => res.json(waitData(scope(req.query)))));

  api.get('/dashboard', auth('TA'), h((req, res) => {
    const today = localDate();
    const sb = statusBreakdown('', today, today);
    const live = all(`${INTERVIEW_SELECT} WHERE i.status = 'IN_PROGRESS' ORDER BY i.current_end_at`).map((r) => taView(r));
    const waiting = all(`${INTERVIEW_SELECT} WHERE i.status = 'CHECKED_IN' AND i.scheduled_date_local = ? ORDER BY i.scheduled_start_at`, today).map((r) => taView(r));
    const upcoming = all(`${INTERVIEW_SELECT} WHERE i.status = 'SCHEDULED' AND i.scheduled_start_at >= ? ORDER BY i.scheduled_start_at LIMIT 10`, nowIso()).map((r) => taView(r));
    res.json({
      date: today,
      today: { total: sb.total, byStatus: sb.breakdown },
      inProgress: live,
      overtimeNow: live.filter((x) => x.isOvertime),
      waitingCandidates: waiting,
      upcoming,
    });
  }));

  app.use('/api/v1', api);
  app.use('/api', (req, res) => res.status(404).json(new ApiError('NOT_FOUND', 'Endpoint not found').toJSON()));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError) return res.status(err.status).json(err.toJSON());
    if (err instanceof multer.MulterError) {
      const e = new ApiError('VALIDATION_ERROR', 'Upload rejected', { fields: [{ field: err.field || 'file', rule: 'upload', message: err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message }] });
      return res.status(400).json(e.toJSON());
    }
    if (err?.type === 'entity.parse.failed') return res.status(400).json(new ApiError('VALIDATION_ERROR', 'Malformed JSON').toJSON());
    if (String(err?.message).includes('INVALID_TRANSITION')) return res.status(409).json(new ApiError('INVALID_STATE', 'Action not allowed in the current status').toJSON());
    console.error(err);
    res.status(500).json(new ApiError('INTERNAL_ERROR', 'Something went wrong').toJSON());
  });

  return app;
}

export { db, localTime };
