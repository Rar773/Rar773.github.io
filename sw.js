// InstantNews service worker: shows HIGH ALERT notifications (web push). It caches nothing.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'InstantNews', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'InstantNews', {
    body: d.body || '', icon: '/apple-touch-icon.png', badge: '/favicon-96.png', tag: d.tag || 'in-alert', renotify: true,
    data: { url: d.url || 'https://instantnews24.net/news.html' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/news.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.location.origin) && 'focus' in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
