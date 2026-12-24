/* ROZUM Finance – přihlašovací stránka uložená v zařízení, aby se aplikace otevřela i bez signálu.
   Žádná data tu nejsou, ta si drží aplikace sama. Při změně souborů zvyš VERZE. */
const VERZE = 'finance-2026-12-24a', PISMA = 'finance-pisma';
const SOUBORY = ['./', 'config.js', 'manifest.webmanifest?v=2', 'icon-180.png?v=2', 'icon-192.png?v=2', 'icon-512.png?v=2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERZE).then(c => c.addAll(SOUBORY.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Výkazy běží na stejné adrese, jejich uložené soubory se nesmí smazat
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('finance-') && x !== VERZE && x !== PISMA).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;                       // dotazy na data jdou vždy přímo na Google
  if (u.origin === location.origin) {
    // nejdřív nová verze ze sítě; bez signálu nebo když síť do 3 vteřin neodpoví, uložená
    const ulozena = () => caches.open(VERZE).then(c => c.match(r, { ignoreSearch: true })).then(x => x || (r.mode === 'navigate' ? caches.open(VERZE).then(c => c.match('./')) : undefined));
    const sit = fetch(r).then(res => { if (res.ok && !res.redirected) { const k = res.clone(), z = caches.open(VERZE).then(c => c.put(r.mode === 'navigate' ? './' : r, k)); try { e.waitUntil(z); } catch (x) { /* odpověď už odešla */ } } return res; });
    // adresa skriptu a ikony: hned uložené, na pozadí se obnoví
    if (r.mode !== 'navigate') { e.respondWith(ulozena().then(x => { if (x) { sit.catch(() => {}); return x; } return sit; })); return; }
    e.respondWith(new Promise((ok, ne) => {
      const cas = setTimeout(() => ulozena().then(x => x && ok(x)), 3000);
      sit.then(x => { clearTimeout(cas); ok(x); }, x => { clearTimeout(cas); ulozena().then(y => y ? ok(y) : ne(x), () => ne(x)); });
    }));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com')
    e.respondWith(caches.open(PISMA).then(c => c.match(r).then(x => x || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
});
