const CACHE_NAME = 'austin-fc-pwa-v15.1';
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
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(path =>
      new Request(new URL(path, self.registration.scope), { cache: 'reload' })
    ))).then(() => self.skipWaiting())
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
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      return await fetch(req);
    } catch (e) {
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
