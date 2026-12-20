// Service worker : l'appli fonctionne hors-ligne. Incrémente VERSION à chaque mise à jour des fichiers.
const VERSION = 'sks-v2';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/nav.js', 'js/gamelib.js', 'js/views/shared.js', 'js/views/wizard.js', 'js/views/game.js', 'js/views/results.js', 'js/views/stats.js', 'js/views/home.js', 'js/ui.js', 'js/icons.js', 'js/avatars.js', 'js/data.js', 'js/scoring.js', 'js/stats.js',
  'js/store.js', 'js/cloud.js', 'js/firebase-config.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Firebase / Google : réseau direct

  // Réseau d'abord (pour recevoir les mises à jour), cache en secours hors-ligne.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html'))),
  );
});
