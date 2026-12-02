/* Lunchpad service worker. Scope is this folder only.
 * menu.enc is network-first (cache: no-store) so a new menu never sticks while online.
 * The shell is cache-first. Bump CACHE when index.html, app.js, styles, or icons change.
 * Only lunchpad- caches are deleted; other apps on this origin keep theirs.
 */
const PREFIX = 'lunchpad-';
const CACHE = PREFIX + 'shell-v1';
const DATA_CACHE = PREFIX + 'data';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pin-gate.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE && k !== DATA_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/tools/')) return;
  if (url.pathname.endsWith('/menu.enc')) {
    const key = new Request(url.origin + url.pathname);
    e.respondWith(fetch(req, { cache: 'no-store' }).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(DATA_CACHE).then((c) => c.put(key, copy))); }
      return r;
    }).catch(() => caches.open(DATA_CACHE).then((c) => c.match(key)).then((hit) => hit || Response.error())));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit ||
    fetch(req).then((r) => {
      if (r.ok && r.type === 'basic') c.put(req, r.clone());
      return r;
    }).catch(() => (req.mode === 'navigate' ? c.match('./index.html') : Response.error()))
  )));
});
