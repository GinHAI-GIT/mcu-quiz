const CACHE = 'mcu-quiz-v22';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './assets/qimg/int0-c587c2.png',
  './assets/qimg/int1-df186a.png',
  './assets/qimg/int1-8e8110.png',
  './assets/qimg/test6-q1.png',
  './assets/qimg/test6-q2.png',
  './assets/qimg/test6-q3.png',
  './assets/qimg/test6-q4.png',
  './assets/qimg/test6-q5.png',
  './assets/qimg/test5-q4.png',
  './assets/qimg/test5-q7.png',
  './assets/qimg/test5-q8.png',
  './assets/qimg/test5-q9.png',
  './assets/qimg/test5-q10.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 版本号永远走网络，保证「检查更新」拿到的是最新值
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  const isDoc = req.mode === 'navigate' || req.destination === 'document';

  if (isDoc) {
    // 页面在联网时取最新版，断网时回退到缓存
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((cached) => cached || caches.match('./index.html'))
            .then((cached) => cached || caches.match('./'))
        )
    );
  } else {
    // 图标、清单等静态文件：缓存优先
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
      )
    );
  }
});
