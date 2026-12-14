/* ElectroHub Offline-First Service Worker */
const CACHE_VERSION = '__EH_CACHE_VERSION__';
const CACHE_NAME = `electrohub-${CACHE_VERSION}`;
const PRECACHE_URLS = __EH_PRECACHE_URLS__;

const FONT_ORIGINS = new Set([
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('electrohub-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(request, cacheKey) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(cacheKey || request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(cacheKey || request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  return new Response('', { status: 503, statusText: 'Offline' });
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  // Precache requests and module requests can differ in Origin headers.
  // Content-hashed files on this origin always represent the same bytes.
  const path = new URL(request.url).pathname;
  const isHashedBundle = /^\/assets\/[^/]+-[\w-]{8,}\.(?:m?js|css)$/.test(path);
  const cached = await cache.match(request, { ignoreVary: isHashedBundle });
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache Google Fonts stylesheets & font files so UI typography works offline
  if (FONT_ORIGINS.has(url.origin)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // API responses can belong to a signed-in user and must stay out of the offline cache.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  // App navigation (HTML): serve cached shell immediately so DNS/network hiccups never block startup
  const isAppNavigation =
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    (request.mode === 'navigate' && !/\.[a-z0-9]+$/i.test(url.pathname));
  if (isAppNavigation) {
    event.respondWith(staleWhileRevalidate(request, '/index.html'));
    return;
  }

  // Immutable hashed Vite assets
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Same-origin data & PWA assets (content.js, manifest, icons)
  event.respondWith(staleWhileRevalidate(request, url.pathname));
});
