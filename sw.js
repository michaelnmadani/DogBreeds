/* Breed Finder service worker: makes the app installable and usable
   offline. Network-first, so a new deploy is picked up straight away;
   the cache is only used when the network is unavailable. Photos come
   from other sites and are not cached here. */
const CACHE = 'breed-finder-v4';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'fonts/fredoka.woff2', 'fonts/nunito.woff2',
  'js/vendor/capacitor.js', 'js/art.js', 'js/data/dogs.js', 'js/data/cats.js', 'js/engine.js', 'js/saved.js', 'js/photos.js', 'js/share.js', 'js/app.js',
  'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          // Pages are stored without their query, so an old ?pet=…&a=… link
          // doesn't leave its answers in the cache
          const key = request.mode === 'navigate' ? request.url.split('?')[0] : request;
          caches.open(CACHE).then(cache => cache.put(key, copy));
        }
        return response;
      })
      // Offline: serve the cached file, or the app shell for navigations
      .catch(() => caches.match(request, { ignoreSearch: request.mode === 'navigate' }).then(hit => hit || caches.match('index.html')))
  );
});
