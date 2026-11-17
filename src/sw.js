// Service worker: lets the app start without a network (decision 0013).
// vite.config.ts copies this file to dist/sw.js and fills in the ASSETS list
// with the files of that build, so a new build is a new worker. A new worker waits
// until every tab is closed, so an update never lands in the middle of a session.
const CACHE = 'wortsprint-shell';
const ASSETS = __ASSETS__;

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS))));

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      // Drop the files of older builds. Fonts fetched on demand are kept.
      const cache = await caches.open(CACHE);
      const keep = new Set(ASSETS.map((a) => new URL(a, self.registration.scope).href));
      for (const req of await cache.keys()) if (!keep.has(req.url) && !/\.woff2?$/.test(req.url)) await cache.delete(req);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Word lists are kept in IndexedDB by the app. A copy here would be a second
  // place where old content could stick, so these always go to the network.
  if (url.pathname.includes('/collections/')) return;

  if (e.request.mode === 'navigate') {
    // The page itself: fresh when online, the saved copy when offline or after 3 s on a dead connection.
    const saved = caches.match('./', { cacheName: CACHE });
    const fresh = fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./', copy));
      }
      return res;
    });
    const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(() => saved);
    e.respondWith(Promise.race([fresh, slow.then((hit) => hit ?? fresh)]).catch(() => saved.then((hit) => hit ?? Response.error())));
    return;
  }

  // Build files carry a content hash in their name and never change: cache first.
  e.respondWith(
    caches.match(e.request, { cacheName: CACHE }).then(
      (hit) =>
        hit ??
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        }),
    ),
  );
});
