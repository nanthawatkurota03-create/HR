const CACHE = 'leave-app-v11';
const SHELL = ['./', './index.html', './card.html', './hr/index.html', './hr/balance.html', './manifest.json', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // เรียก API (Apps Script) ไม่ต้อง cache
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // ไฟล์ของแอป: network first, ถ้าออฟไลน์ใช้ cache
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then(r => {
          if (r) return r;
          const path = url.pathname;
          if (/\/hr\/(?:index\.html)?$/.test(path)) return caches.match('./hr/index.html');
          if (/\/hr\/balance\.html$/.test(path)) return caches.match('./hr/balance.html');
          return caches.match('./index.html');
        }))
    );
    return;
  }

  // ฟอนต์ภายนอก: cache first
  e.respondWith(
    caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => r))
  );
});
