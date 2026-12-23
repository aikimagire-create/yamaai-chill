// オンラインなら最新を取り、オフラインなら保存した分で動かす
const NAME = 'yamaai-chill-5';
const FILES = ['./', 'room.js', 'bgm.mp3', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('yamaai-chill-') && k !== NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (request.method !== 'GET' || (url.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(NAME), saved = await cache.match(request);
    if (font && saved) return saved;
    try {
      const fresh = await fetch(request);
      if (fresh.ok || fresh.type === 'opaque') e.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  })());
});
