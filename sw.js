// Service worker: la app abre y funciona sin señal en el gimnasio.
// Archivos propios: primero la red (para recibir actualizaciones), si no hay señal, la copia guardada.
// Las llamadas a Supabase no se guardan en caché.
const CACHE = 'azzurro-v7';
const DEMOS = 'azzurro-demos-v1'; // GIF de ejercicios: se guardan recién cuando el jugador abre uno
const SHELL = ['./', './index.html', './data.js', './rutina.js', './demos.js', './config.js', './manifest.json',
  './icons/app-icon-192.png', './icons/app-icon-512.png', './icons/favicon.ico', './icons/escudo-transparente.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DEMOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/demos\/[^/]+\.gif$/.test(u.pathname)) {
    e.respondWith(caches.open(DEMOS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
