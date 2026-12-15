// Single office time zone (BR-20): applied before anything computes dates.
if (process.env.OFFICE_TIMEZONE) process.env.TZ = process.env.OFFICE_TIMEZONE;

const path = await import('node:path');
const fs = await import('node:fs');
const express = (await import('express')).default;
const { config } = await import('./config.js');
const { createApp } = await import('./app.js');
const { seedSettings, ensureBootstrapTa } = await import('./services.js');
const { startScheduler } = await import('./jobs.js');

seedSettings();
ensureBootstrapTa();

const app = createApp();

// Serve the built React app if present.
const webDist = path.resolve(import.meta.dirname, '../../web/dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(webDist, 'index.html')));
}

app.listen(config.port, () => {
  console.log(`Interview Tracking System API on http://localhost:${config.port} (TZ ${Intl.DateTimeFormat().resolvedOptions().timeZone})`);
});
startScheduler();
