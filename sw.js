/* Magic Bakery Service Worker — safe update strategy
 * Bump CACHE_VERSION on every deploy so old shells are evicted cleanly.
 * - HTML / navigation requests: Network-First (never serves stale trapped HTML),
 *   falling back to cached shell when offline.
 * - Static local assets (CSS/JS/WebP/PNG/SVG/audio): Stale-While-Revalidate.
 * - Third-party API calls (ViaCEP, WhatsApp, Google Fonts): bypass or soft cache.
 */
const CACHE_VERSION = 'mb-f293113d';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/styles.min.css',
  './assets/app.min.js?v=f293113d',
  './assets/three.min.js',
  './assets/vendor/gsap.min.js',
  './assets/vendor/CustomEase.min.js',
  './assets/vendor/ScrollTrigger.min.js',
  './assets/vendor/SplitText.min.js',
  './assets/vendor/lenis.min.js',
  './assets/webp/logo-magic-160.webp',
  './assets/webp/logo-magic.webp',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-cake.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never cache ViaCEP or external APIs / WhatsApp / videos
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.mp4')) return;

  // Navigation / HTML: Network-First so updates appear immediately
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Static local assets: Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
