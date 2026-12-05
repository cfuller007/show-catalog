/* Keeps the catalog working with no connection.
   Bump CACHE (here and in index.html) when you replace an image under the same file name. */
const CACHE = 'show-catalog-v1';
const SHELL = ['./', 'index.html', 'catalog.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('show-catalog-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const isImage = /\/img\//.test(new URL(req.url).pathname);
    const fresh = () => fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    if (hit) {
      // Answer from the device at once; refresh the app files in the background for next launch.
      if (!isImage) e.waitUntil(fresh().catch(() => {}));
      return hit;
    }
    try { return await fresh(); }
    catch (err) { return (await cache.match('index.html')) || Response.error(); }
  })());
});
