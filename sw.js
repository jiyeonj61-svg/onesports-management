const CACHE_NAME = 'onesports-management-v13-20261217';
const APP_SHELL = [
  '/',
  '/index.html',
  '/assets/styles.css',
  '/assets/common.js',
  '/assets/viewer.js',
  '/assets/brand/wordmark.webp',
  '/assets/fonts/fonts.css',
  '/manifest.webmanifest',
  '/assets/brand/icon-192.png',
  '/assets/brand/icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function shouldUseNetworkFirst(url, request) {
  if (request.mode === 'navigate') return true;
  return ['.html', '.js', '.css', '.json', '.webmanifest'].some((extension) => url.pathname.endsWith(extension));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Personal and authenticated screens must never enter a shared offline cache.
  if (/^\/(members|admin|hq|staff)(\/|\.|$)/.test(url.pathname)
      || url.pathname.includes('member-') || url.pathname.includes('members.js')
      || url.pathname === '/assets/data.js' || url.pathname === '/assets/admin.js'
      || url.pathname === '/assets/admin-entry.js'
      || url.pathname.includes('/assets/integration-')
      || url.pathname === '/config.js' || request.headers.has('authorization')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  if (shouldUseNetworkFirst(url, request)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || (request.mode === 'navigate' ? caches.match('/index.html') : undefined)))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }))
  );
});
