import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT || 4000),
  dataDir: process.env.DATA_DIR || path.join(root, 'data'),
  // Single office time zone (BR-20 / BR-22). Defaults to the server's zone.
  officeTimezone: process.env.OFFICE_TIMEZONE || '',
  // OI-8 placeholder: office end-of-day for auto-close (JOB-03).
  endOfDayTime: process.env.END_OF_DAY_TIME || '23:59',
  // Session lifetime (OI-23 placeholder).
  sessionHours: Number(process.env.SESSION_HOURS || 12),
  // Background sweep interval (JOB-01..04).
  sweepSeconds: Number(process.env.SWEEP_SECONDS || 15),
  // Upload limits (OI-16 / OI-22 placeholders).
  maxPhotoBytes: Number(process.env.MAX_PHOTO_BYTES || 5 * 1024 * 1024),
  maxResumeBytes: Number(process.env.MAX_RESUME_BYTES || 10 * 1024 * 1024),
  resumeRequired: process.env.RESUME_REQUIRED === 'true',
  // Signed file link lifetime.
  fileLinkMinutes: 5,
  // Email (DEP-1). If SMTP_HOST is unset, emails are written to data/mail.log.
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Interview Tracking <no-reply@example.com>',
  },
  vapidSubject: process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
  // First TA account (bootstrap, OI-32).
  bootstrapTa: {
    email: process.env.BOOTSTRAP_TA_EMAIL || 'ta@example.com',
    password: process.env.BOOTSTRAP_TA_PASSWORD || 'ChangeMe123!',
  },
};
