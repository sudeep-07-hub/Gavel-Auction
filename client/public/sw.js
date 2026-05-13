const CACHE_NAME = 'gavel-shell-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  // Vite injects bundled CSS and JS into index.html,
  // making it slightly complex to predict filenames for SW cache in dev vs prod,
  // but caching root paths helps ensure the shell works offline.
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching app shell');
        return cache.addAll(ASSETS_TO_CACHE);
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[SW] Clearing old cache');
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Cache-First Strategy for GET requests that are not API calls
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) {
    return; // Let API calls or non-GET requests pass through without caching
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        
        return fetch(event.request).then((networkResponse) => {
          // Optional: dynamically cache subsequent static assets
          return networkResponse;
        }).catch(() => {
          // Optional fallback page
        });
      })
  );
});
