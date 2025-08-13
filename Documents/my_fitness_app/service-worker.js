const CACHE_NAME = 'my-fitness-app-cache-v2';
const urlsToCache = [
  '/',
  '/app.html',
  '/manifest.json',
  '/icon-192x192.png', // Assuming you have this icon
  'https://cdn.jsdelivr.net/npm/chart.js' // Caching the external library
];

// 1. Intercept the 'install' event to precache assets
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('Service Worker: Installation complete');
        return self.skipWaiting(); // Activate the new service worker immediately
      })
  );
});

// 2. Intercept the 'activate' event to manage old caches
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
    .then(() => {
        console.log('Service Worker: Activation complete');
        return self.clients.claim(); // Take control of all open clients
    })
  );
});

// 3. Intercept the 'fetch' event to serve files
self.addEventListener('fetch', event => {
  // We only want to cache GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    // Strategy: Cache first, then network
    caches.match(event.request)
      .then(cachedResponse => {
        // If the resource is in the cache, return it
        if (cachedResponse) {
          console.log('Service Worker: Returning from cache:', event.request.url);
          return cachedResponse;
        }

        // If the resource is not in the cache, fetch it from the network
        console.log('Service Worker: Fetching from network:', event.request.url);
        return fetch(event.request)
          .then(networkResponse => {
            // Clone the response because it's a one-time-use stream
            const responseToCache = networkResponse.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                // Cache the new resource for future use
                console.log('Service Worker: Caching new resource:', event.request.url);
                cache.put(event.request, responseToCache);
              });

            return networkResponse;
          })
          .catch(error => {
            console.error('Service Worker: Fetch failed:', error);
            // Here you could return a fallback page if the fetch fails
            // For example: return caches.match('/offline.html');
          });
      })
  );
});