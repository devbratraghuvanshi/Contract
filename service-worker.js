const CACHE_NAME = `contract-study-companion-v1`;
const APP_SHELL = [
  `./`,
  `./index.html`,
  `./manifest.webmanifest`,
  `./icons/icon-192.png`,
  `./icons/icon-512.png`
];

self.addEventListener(`install`, function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(APP_SHELL);
      })
      .then(function() {
        return self.skipWaiting();
      })
  );
});

self.addEventListener(`activate`, function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(cacheNames) {
        return Promise.all(cacheNames
          .filter(function(cacheName) {
            return cacheName.startsWith(`contract-study-companion-`) && cacheName !== CACHE_NAME;
          })
          .map(function(cacheName) {
            return caches.delete(cacheName);
          }));
      })
      .then(function() {
        return self.clients.claim();
      })
  );
});

self.addEventListener(`fetch`, function(event) {
  const request = event.request;
  if (request.method !== `GET` || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === `navigate`) {
    event.respondWith(
      fetch(request)
        .then(function(response) {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function(cache) {
              return cache.put(request, copy);
            });
          }
          return response;
        })
        .catch(async function() {
          return await caches.match(request) || await caches.match(`./index.html`);
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function(cachedResponse) {
      if (cachedResponse) return cachedResponse;
      return fetch(request).then(function(response) {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            return cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
