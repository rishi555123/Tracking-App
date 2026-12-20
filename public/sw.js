// Keeps the app opening offline. Your data itself is cached by Firestore.
const CACHE = 'prep-tracker-v2';
const SHELL = [
  '/', '/index.html', '/manifest.json', '/icon-192.png', '/icon-512.png',
  '/css/base.css', '/css/auth.css', '/css/app.css', '/css/admin.css',
  '/js/main.js', '/js/config.js',
  '/js/core/utils.js', '/js/core/state.js', '/js/core/firebase.js', '/js/core/store.js',
  '/js/ui/sheets.js', '/js/ui/icons.js',
  '/js/features/tasks.js', '/js/features/timer.js', '/js/features/task-form.js', '/js/features/log-sheet.js',
  '/js/features/views.js', '/js/features/auth.js', '/js/features/help.js', '/js/features/admin.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Network first (so updates show up), cache when offline.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/__/')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('/index.html')))
  );
});
