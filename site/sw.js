/* sw-config:start */
const SW_CACHE = 'taller-libros-v7';
const SW_PRECACHE = [
  '/',
  '/index.html',
  '/core.mjs',
  '/i18n.mjs',
  '/404.html',
  '/favicon.svg',
  '/favicon.ico',
  '/manifest.webmanifest',
  '/manifest.en.webmanifest',
  '/fonts/bodoni-moda-latin.woff2',
  '/fonts/bodoni-moda-italic-latin.woff2',
  '/fonts/eb-garamond-latin.woff2',
  '/fonts/eb-garamond-italic-latin.woff2',
  '/fonts/jost-latin.woff2',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png'
];
/* sw-config:end */

const offlineResponse = () => new Response('Sin conexión', {
  status: 503,
  headers: { 'Content-Type': 'text/plain; charset=utf-8' }
});

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SW_CACHE)
      .then(cache => cache.addAll(SW_PRECACHE.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('taller-libros-') && key !== SW_CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SW_CACHE)
              .then(cache => cache.put('/index.html', copy))
              .catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match('/index.html')
            .then(hit => hit || caches.match('/'))
            .then(hit => hit || offlineResponse())
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req)
      .then(hit => {
        if (hit) return hit;
        return fetch(req)
          .then(res => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(SW_CACHE)
                .then(cache => cache.put(req, copy))
                .catch(() => {});
            }
            return res;
          })
          .catch(() => offlineResponse());
      })
  );
});
