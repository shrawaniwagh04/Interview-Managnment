import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, one, run, all } from './db.js';
import { config } from './config.js';
import { nowIso } from './time.js';
import { fail } from './errors.js';

export const uuid = () => crypto.randomUUID();

// ---------- kv / secrets ----------
export function kvGet(key, create) {
  const row = one('SELECT value FROM kv WHERE key = ?', key);
  if (row) return JSON.parse(row.value);
  if (!create) return null;
  const v = create();
  run('INSERT INTO kv(key, value) VALUES (?, ?)', key, JSON.stringify(v));
  return v;
}
const fileSecret = () => kvGet('fileLinkSecret', () => crypto.randomBytes(32).toString('hex'));

// ---------- MOD-02 settings ----------
export const SETTING_DEFAULTS = {
  'interview.durationOptionsMin': [30, 45, 60],
  'extension.optionsMin': [10, 15, 30],
  'extension.maxCount': 2,
  'alert.repeatIntervalMin': 10,
  'noShow.graceMin': 15,
  'autoClose.endOfDayTime': null,
};

export function seedSettings() {
  for (const [key, value] of Object.entries(SETTING_DEFAULTS)) {
    const v = key === 'autoClose.endOfDayTime' ? config.endOfDayTime : value;
    run('INSERT OR IGNORE INTO settings(key, value, editable, updated_at) VALUES (?, ?, 0, ?)', key, JSON.stringify(v), nowIso());
  }
}

export function getSetting(key) {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? JSON.parse(row.value) : SETTING_DEFAULTS[key];
}

// ---------- MOD-01 passwords & sessions ----------
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}
export function verifyPassword(pw, stored) {
  const [, saltHex, hashHex] = String(stored).split('$');
  if (!saltHex || !hashHex) return false;
  const h = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64);
  return crypto.timingSafeEqual(h, Buffer.from(hashHex, 'hex'));
}
export function createSession(userId) {
  const id = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + config.sessionHours * 3600e3).toISOString();
  run('INSERT INTO sessions(id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)', id, userId, nowIso(), expires);
  return { id, expires };
}
export function sessionUser(sid) {
  if (!sid) return null;
  return one(
    `SELECT u.id, u.email, u.role, u.is_active FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > ? AND u.is_active = 1`, sid, nowIso());
}
export const deleteSession = (sid) => run('DELETE FROM sessions WHERE id = ?', sid);

export function createUser({ email, password, role, createdBy }) {
  const id = uuid();
  run('INSERT INTO users(id, email, password_hash, role, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id, email.trim(), hashPassword(password), role, createdBy ?? null, nowIso());
  return one('SELECT id, email, role, created_by, created_at FROM users WHERE id = ?', id);
}

export function ensureBootstrapTa() {
  const n = one("SELECT COUNT(*) AS n FROM users WHERE role = 'TA'").n;
  if (n === 0) {
    createUser({ ...config.bootstrapTa, role: 'TA', createdBy: null });
    console.log(`[bootstrap] Created first TA account ${config.bootstrapTa.email}`);
  }
}

// ---------- Files (resume / photo) ----------
const filesDir = path.join(config.dataDir, 'files');
fs.mkdirSync(filesDir, { recursive: true });

/** Detects type from content (magic bytes), not from the extension. */
export function sniffMime(buf) {
  if (!buf || buf.length < 4) return null;
  const h = buf.subarray(0, 12);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'image/jpeg';
  if (h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (h.toString('ascii', 0, 4) === 'RIFF' && h.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (h.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf';
  if (h[0] === 0x50 && h[1] === 0x4b && h[2] === 0x03 && h[3] === 0x04)
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (h.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) return 'application/msword';
  return null;
}
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const RESUME_TYPES = ['application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

export function storeFile({ buffer, kind, mime, originalName, userId }) {
  const id = uuid();
  const d = new Date();
  const key = `${kind === 'PHOTO' ? 'photos' : 'resumes'}/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${id}`;
  const full = path.join(filesDir, key);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buffer);
  run(`INSERT INTO files(id, kind, storage_key, mime_type, size_bytes, sha256, original_file_name, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, kind, key, mime, buffer.length, crypto.createHash('sha256').update(buffer).digest('hex'),
    originalName ?? null, userId, nowIso());
  return { id, key };
}
export function removeStoredObject(key) {
  try { fs.unlinkSync(path.join(filesDir, key)); return true; } catch { return false; }
}
export function deleteFile(fileId) {
  const f = one('SELECT storage_key FROM files WHERE id = ?', fileId);
  if (!f) return false;
  removeStoredObject(f.storage_key);
  run('DELETE FROM files WHERE id = ?', fileId);
  return true;
}

/** Short-lived signed link (CAN-API-04, REC-API-03). */
export function signedFileUrl(fileId) {
  const exp = Date.now() + config.fileLinkMinutes * 60e3;
  const sig = crypto.createHmac('sha256', fileSecret()).update(`${fileId}.${exp}`).digest('base64url');
  return { url: `/api/v1/files/${fileId}?exp=${exp}&sig=${sig}`, expiresAt: new Date(exp).toISOString() };
}
export function resolveSignedFile(fileId, exp, sig) {
  const expected = crypto.createHmac('sha256', fileSecret()).update(`${fileId}.${exp}`).digest('base64url');
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) fail('FORBIDDEN', 'Invalid link');
  if (Number(exp) < Date.now()) fail('FORBIDDEN', 'Link expired');
  const f = one('SELECT * FROM files WHERE id = ?', fileId);
  if (!f) fail('NOT_FOUND', 'File not found');
  return { ...f, path: path.join(filesDir, f.storage_key) };
}

export { all };
