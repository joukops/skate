/* Skate Helsinki offline cache: map data, textures and the three.js library are kept in Cache Storage.
   Data and libraries: served from the cache at once, refreshed in the background for the next visit.
   The page itself: network first, so updates show up right away; the cache is the fallback offline. */
const C = 'skh-v1';   /* the page is always revalidated (no-cache), so a new version shows on the next load instead of after GitHub's 10-minute cache */
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url);
  const data = u.origin === location.origin && /\/data\/|\/vendor\//.test(u.pathname), lib = /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  const page = u.origin === location.origin && (u.pathname.endsWith('/') || u.pathname.endsWith('.html'));
  /* small lists that change (stations, birds, sounds): network first, the cache only offline */
  if (data && /\.json$/.test(u.pathname)) { e.respondWith(fetch(r.url, {cache: 'no-cache'}).then(res => { if (res.ok) caches.open(C).then(c => c.put(u.origin + u.pathname, res.clone())); return res }).catch(() => caches.match(u.origin + u.pathname))); return }
  if (data || lib) e.respondWith(caches.open(C).then(async c => {
    const key = u.origin + u.pathname, hit = await c.match(key);
    const net = fetch(r.url, {cache: 'no-cache', mode: lib ? 'cors' : 'same-origin'}).then(res => { if (res.ok) c.put(key, res.clone()); return res }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit } return net }));
  else if (page) e.respondWith(fetch(r.url, {cache: 'no-cache'}).then(res => { if (res.ok) caches.open(C).then(c => c.put(u.origin + u.pathname, res.clone())); return res }).catch(() => caches.match(u.origin + u.pathname)));
});
