// Service worker: receives Web Push for interviewers (MOD-08).
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'Interview Tracking', body: event.data?.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || 'Interview Tracking', {
    body: data.body || '',
    tag: `${data.type}:${data.interviewId}`,
    renotify: true,
    data: { url: data.interviewId ? `/interviewer?focus=${data.interviewId}` : '/interviewer' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(clients.matchAll({ type: 'window' }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate(url); return c.focus(); }
    return clients.openWindow(url);
  }));
});
