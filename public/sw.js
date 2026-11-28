// v1 has no service worker. This file exists only for phones that ran v2: their
// browser checks v2's worker for an update, gets this file, and it removes the
// worker and its cached files, so v1 loads from the network as it always did.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) await caches.delete(key);
      await self.registration.unregister();
    })(),
  ),
);
