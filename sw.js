/* Výkazy ROZUM – aplikace uložená v telefonu, aby se otevřela i bez signálu.
   Při každé změně aplikace zvyš VERZE, telefony si pak stáhnou novou verzi. */
const VERZE = 'vykazy-2026-12-30l';
const SOUBORY = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-l-180.png', 'icon-l-192.png', 'icon-l-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERZE).then(c => c.addAll(SOUBORY.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('vykazy-') && x !== VERZE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;                       // zápisy jdou vždy přímo na server
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (u.pathname.includes('/finance/')) return;       // ROZUM Finance má vlastní sw.js
    // otevření aplikace: hned to, co je v zařízení, nová podoba se stáhne na pozadí na příště (okno o nové verzi hlídá aplikace sama)
    // ostatní soubory: nejdřív ze sítě; bez signálu nebo při slabém signálu (4 s) uložené
    const zeSite = fetch(r).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(VERZE).then(c => c.put(r.mode === 'navigate' ? 'index.html' : r, k)); }
      return res;
    });
    const ulozena = () => caches.open(VERZE).then(c => r.mode === 'navigate' ? c.match('index.html') : c.match(r, { ignoreSearch: true }));
    if (r.mode === 'navigate') { e.respondWith(ulozena().then(x => { if (x) { zeSite.catch(() => {}); return x; } return zeSite; })); e.waitUntil(zeSite.catch(() => {})); return; }
    e.respondWith(Promise.race([zeSite, new Promise((_, ne) => setTimeout(() => ne(new Error('pomalé')), 4000))])
      .catch(() => ulozena().then(x => x || zeSite)));
    e.waitUntil(zeSite.catch(() => {}));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => {
      const k = res.clone(); caches.open(VERZE).then(c => c.put(r, k)); return res;
    })));
  }
});
