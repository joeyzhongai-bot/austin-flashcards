const CACHE_NAME = 'austin-fc-pwa-v13';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './meta.js',
  './diagrams.js',
  './app.js',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-512.png',
  './data/english.json',
  './data/chinese.json',
  './data/math.json',
  './data/science.json',
  './data/ss.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('austin-fc-pwa-') && k !== CACHE_NAME).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then(hit => hit || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
