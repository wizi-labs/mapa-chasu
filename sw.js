// Офлайн для «Мапи часу».
// Свої файли: спершу мережа (щоб оновлення приходили самі), без мережі — з кешу.
// Шрифт Google: з кешу. Binance і TradingView не кешуються — ціни мають бути живі.
const V = 'mapa-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) { e.respondWith(networkFirst(r)); return; }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(cacheFirst(r)); return; }
});

async function networkFirst(r) {
  const c = await caches.open(V);
  try {
    const res = await Promise.race([
      fetch(r),
      new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 5000)),
    ]);
    if (res.ok) c.put(r, res.clone());
    return res;
  } catch (err) {
    return (await c.match(r, { ignoreSearch: true }))
      || (r.mode === 'navigate' && await c.match('./index.html'))
      || Response.error();
  }
}

async function cacheFirst(r) {
  const c = await caches.open(V);
  const hit = await c.match(r);
  if (hit) return hit;
  try { const res = await fetch(r); c.put(r, res.clone()); return res; }
  catch (err) { return Response.error(); }
}
