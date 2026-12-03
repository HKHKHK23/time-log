/* Offline shell. Each file is answered from the cache at once, and refreshed from the network in the
   background, so a new version shows up the next time the app is opened. */
var CACHE = 'tt-shell-v2';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    /* 'reload' skips the browser's own HTTP cache, which could hand back the previous version */
    return c.addAll(FILES.map(function (f) { return new Request(f, {cache: 'reload'}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  var key = url.origin + url.pathname; /* one cache entry per file, whatever the query string */
  var work = caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      var fresh = fetch(key, {cache: 'no-cache'}).then(function (r) {
        if (r && r.ok && !r.redirected) return c.put(key, r.clone()).then(function () { return r; });
        return r;
      }).catch(function () { return hit; });
      return {hit: hit, fresh: fresh};
    });
  });
  e.waitUntil(work.then(function (w) { return w.fresh; }));
  e.respondWith(work.then(function (w) { return w.hit || w.fresh; }));
});
