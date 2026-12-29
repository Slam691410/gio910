/* GIO910 RCOS v8.5.3 Zero-Trust Unified Ecosystem — Resilient Offline-First Service Worker */
const CACHE_NAME = 'gio910-rcos-v854-organisasi-20261226';
const PRECACHE = ['https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/organisasi.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/portal.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rcos.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/investasi.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/gerai.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/karir.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/parameter.html', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/ekosistem.html', 'https://raw.githack.com/Slam691410/gio910/main/site/manifest.webmanifest', 'https://raw.githack.com/Slam691410/gio910/main/site/manifest.json', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/assets/index.htmlkai-config.js', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/assets/index.htmltailwind.css', 'https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/assets/index.htmlkai-theme.css'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/api/index.html')) return;
  event.respondWith(
    fetch(req).then((resp) => {
      if (resp && resp.status === 200 && resp.type === 'basic') {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html') || caches.match('https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html')))
  );
});
