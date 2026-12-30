// Робота без інтернету: усі файли лежать на телефоні. VERSION оновлює tests/version.mjs.
const VERSION = 'c557bb982f';
const FILES = ['./', 'css/app.css', 'js/app.js', 'js/core.js', 'js/data.js', 'js/gl.js', 'js/island.js', 'js/look.js', 'js/models.js', 'js/panels.js', 'js/sheets.js', 'js/store.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png'];
const NAME = 'forma-' + VERSION;
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('forma-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => (await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })) || fetch(r)));
});
