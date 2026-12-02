// Offline support. Same-origin files are network-first (updates show right away), with the cache as a fallback offline.
// When you add, rename or remove a file in css/, js/ or icons/: update SHELL and bump CACHE (tests/smoke.py checks SHELL).
const CACHE = 'flip-v20';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/core.js',
  'js/flip.js',
  'js/sound.js',
  'js/wake.js',
  'js/log.js',
  'js/timer.js',
  'js/render.js',
  'js/ui.js',
  'js/stats.js',
  'js/subjects.js',
  'js/notes.js',
  'js/exams.js',
  'js/sync.js',
  'js/settings.js',
  'js/boot.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  // never cache Supabase / CDN calls or anything that isn't a GET
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
