'use strict';
// Mudar a versÃ£o a cada publicaÃ§Ã£o.
const CACHE = 'fox-v65';
const ARQUIVOS = ['./', 'index.html', 'style.css', 'cena.js', 'personagem.js', 'fox.js', 'weather.js', 'news.js', 'cidade.js', 'app.js', 'outfit.woff2', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // O endereÃ§o Ã© dividido com os outros projetos: sÃ³ apaga caches do Fox.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('fox-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(r => r || fetch(e.request)));
});
