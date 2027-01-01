/* Výkazy ROZUM – aplikace uložená v telefonu, aby se otevřela i bez signálu.
   Při každé změně aplikace zvyš VERZE, telefony si pak stáhnou novou verzi. */
const VERZE = 'vykazy-2027-01-01d';
const PISMA = 'rozumak-pisma-1';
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
    // všechno vlastní (stránka, config.js, ikony): hned to, co je v zařízení; nová podoba se stáhne na pozadí na příště
    // (okno o nové verzi hlídá aplikace sama). Na síť se čeká, jen když soubor v zařízení ještě není.
    if (u.pathname.endsWith('/sw.js')) return;            // kontrola nové verze jde vždy na síť
    const zeSite = fetch(r).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(VERZE).then(c => c.put(r.mode === 'navigate' ? 'index.html' : new Request(u.origin + u.pathname), k)); }
      return res;
    });
    if (r.cache === 'no-store' || r.cache === 'reload') { e.respondWith(zeSite); return; }   // aplikace si výslovně řekla o čerstvý soubor
    const ulozena = () => caches.open(VERZE).then(c => r.mode === 'navigate' ? c.match('index.html') : c.match(r, { ignoreSearch: true }));
    e.respondWith(ulozena().then(x => { if (x) { zeSite.catch(() => {}); return x; } return zeSite; }));
    e.waitUntil(zeSite.catch(() => {}));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    // písma se drží zvlášť, aby je nová verze aplikace nemazala a nestahovala znovu
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => {
      const k = res.clone(); caches.open(PISMA).then(c => c.put(r, k)); return res;
    })));
  }
});
