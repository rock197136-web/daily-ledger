const CACHE = 'everyday-ledger-v17';
const SCOPE = new URL(self.registration.scope);
const SHELL = new URL('index.html', SCOPE);
const ASSETS = [SHELL.href, './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, SCOPE), {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('everyday-ledger-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== SCOPE.origin) return;
  const appNavigation = request.mode === 'navigate' && (url.pathname === SCOPE.pathname || url.pathname === SHELL.pathname);
  event.respondWith(caches.open(CACHE).then(cache => cache.match(appNavigation ? SHELL.href : request)).then(cached => cached || fetch(request)));
});
