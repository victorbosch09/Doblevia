const CACHE = 'dv-v15';
const SHELL = ['/', '/index.html', '/styles.css', '/app.js', '/learn.js', '/extras.js', '/content/bank-1.js', '/content/bank-2.js', '/content/exam-1.js', '/content/exam-2.js', '/content/exam-3.js', '/content/catalog.js', '/content/cp-1.js', '/content/cp-2.js', '/content/dr.js', '/content/sj.js', '/content/fd-1.js', '/content/fd-2.js','/content/dr-2.js','/content/dr-3.js','/content/sj-2.js', '/content/te-1.js', '/content/te-2.js', '/content/id-1.js', '/content/id-2.js','/content/da-1.js','/content/da-2.js','/content/dp-1.js','/content/dp-2.js', '/content/di-1.js', '/content/di-2.js', '/icons/icon-192.png', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Network first so new content always arrives; cache only as offline fallback.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('/')))
  );
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Doble Vía', {
    body: d.body || '¡Es hora de estudiar!',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: d.tag || 'dv-reminder',
    data: { url: d.url || '/' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.navigate(target).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
