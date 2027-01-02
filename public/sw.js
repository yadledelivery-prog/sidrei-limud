// מטמון: האפליקציה נטענת מהרשת עם גיבוי מקומי; טקסטים שנפתחו נשמרים לקריאה בלי רשת
const APP = 'app-v32', TXT = 'text-v1', CORE = ['./', 'app.js', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'call.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(CORE.map(x => new Request(x, { cache: 'reload' }))))); self.skipWaiting() });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== APP && x !== TXT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const own = u.origin === location.origin, txt = u.hostname === 'www.sefaria.org' && /\/api\/(v3\/texts|shape)\//.test(u.pathname), lib = own && /\/pdf-[\d.]+\//.test(u.pathname), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !txt && !font) return;
  e.respondWith((async () => {
    const c = await caches.open(txt || lib ? TXT : APP), hit = await c.match(r, { ignoreSearch: own });
    if ((txt || font || lib) && hit) return hit;
    try { const n = await (own ? fetch(r.url, { cache: 'no-cache' }) : fetch(r)); if (n.ok) c.put(r, n.clone()); return n } catch (x) { if (hit) return hit; throw x }
  })());
});
self.addEventListener('notificationclick', e => { e.notification.close(); const D = e.notification.data || '', go = typeof D === 'string' ? D : D[e.action] || D.go || ''; e.waitUntil((async () => { const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), c = l.find(x => x.url.startsWith(self.registration.scope)); if (c) { await c.focus(); if (go) c.postMessage({ go }) } else await self.clients.openWindow(self.registration.scope + go) })()) });
