// Офлайн-режим: ресурсы из кэша, страница сначала из сети, чтобы обновления приходили сразу. VERSION ставит сборка.
const VERSION = '86c1b42dc9';
const PREFIX = 'chocohr-', CACHE = PREFIX + VERSION;
const FILES = ['./', 'index.html', 'dist/app.js', 'dist/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') { e.respondWith(fetch(request).catch(async () => (await caches.open(CACHE)).match('index.html'))); return; }
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(request, { ignoreSearch: true })) ?? fetch(request)));
});
