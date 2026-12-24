// Service worker: simpan fail permainan supaya boleh main tanpa internet.
// Cuba rangkaian dahulu (supaya versi baharu dimuat turun), guna simpanan jika luar talian.
const CACHE = 'dunia-payad-v10';
const FILES = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './js/config.js', './js/noise.js', './js/blocks.js', './js/world.js', './js/mesher.js',
  './js/renderer.js', './js/player.js', './js/audio.js', './js/buildings.js', './js/daynight.js', './js/mobs.js', './js/quran-data.js', './js/hafazan.js', './fonts/noto-naskh-arabic.woff2', './js/i18n.js', './js/storage.js', './js/ui.js', './js/robotbuild.js', './js/main.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
