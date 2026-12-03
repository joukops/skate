// The archipelago seen from the play area (Suomenlinna, Vallisaari, Kuninkaansaari, Santahamina, Lonna, Pihlajasaari...):
// island outlines, buildings and wooded areas from OpenStreetMap, plus a coarse aerial photo of the same area.
// Writes data/islands.json.gz (local metres, same origin as the game) and data/ortho/islands.jpg.
import fs from 'node:fs'; import zlib from 'node:zlib';
const LAT0 = 60.1850, LON0 = 24.9760, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110540;
const PJ = (lat, lon) => [+((lon - LON0) * KX).toFixed(1), +(-(lat - LAT0) * KZ).toFixed(1)];
/* south and east of the game map (the map's own islands, like Korkeasaari, are already in it) */
const BOX = { s: 60.115, w: 24.900, n: 60.1640, e: 25.110 };
const EP = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const log = (...a) => { console.log(...a); fs.appendFileSync('data/islands-log.txt', a.join(' ') + '\n') };
fs.writeFileSync('data/islands-log.txt', new Date().toISOString() + '\n');
async function op(q) {
  for (let round = 0; round < 3; round++) for (const url of EP) {
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'skate-helsinki (github.com/joukops/skate)' } });
      if (!r.ok) { log('http', r.status, url); continue }
      const j = await r.json(); if (j.elements) return j.elements;
    } catch (e) { log('fail', url, e.message) }
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error('overpass failed');
}
const bb = `${BOX.s},${BOX.w},${BOX.n},${BOX.e}`;
const q = `[out:json][timeout:180];(
  way["place"~"^(island|islet)$"](${bb}); relation["place"~"^(island|islet)$"](${bb});
  way["natural"="coastline"](${bb});
  way["building"](${bb});
  way["natural"~"^(wood|scrub)$"](${bb}); way["landuse"~"^(forest|grass|meadow)$"](${bb});
  way["man_made"~"^(lighthouse|tower)$"](${bb}); node["man_made"="lighthouse"](${bb});
);out tags geom;`;
const els = await op(q);
log('elements', els.length);
const ring = g => { const P = g.filter(Boolean).map(p => PJ(p.lat, p.lon)); return P.length > 2 ? simplify(P, 1.2) : null };
function simplify(P, tol) { // Douglas-Peucker (a closed ring is split in two halves: with both ends at one point every distance would be zero)
  if (P.length < 4) return P;
  if (Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < .01) { const m = P.length >> 1; return simplify(P.slice(0, m + 1), tol).concat(simplify(P.slice(m), tol).slice(1)) } const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, az] = P[a], [bx, bz] = P[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / L; if (d > md) { md = d; mi = i } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]) } }
  return P.filter((_, i) => keep[i]);
}
const out = { islands: [], coast: [], buildings: [], woods: [], towers: [] };
for (const e of els) {
  const t = e.tags || {};
  if (e.type === 'relation' && /island|islet/.test(t.place || '')) {
    for (const m of e.members || []) if (m.role === 'outer' && m.geometry) { const r = ring(m.geometry); if (r) out.coast.push(r) }   // outer pieces, joined in the game
    continue;
  }
  if (!e.geometry) { if (e.type === 'node' && t.man_made === 'lighthouse') out.towers.push([...PJ(e.lat, e.lon), 18]); continue }
  const r = ring(e.geometry); if (!r) continue;
  if (/island|islet/.test(t.place || '')) out.islands.push({ n: t.name || '', P: r });
  else if (t.natural === 'coastline') out.coast.push(r);
  else if (t.building) { const lv = parseFloat(t['building:levels']) || 0, h = parseFloat(t.height) || (lv ? lv * 3.2 + 1 : (t.building === 'church' ? 16 : 7)); out.buildings.push({ P: r, h: Math.min(60, h), roof: t['roof:shape'] || '' }) }
  else if (/tower|lighthouse/.test(t.man_made || '')) out.towers.push([r[0][0], r[0][1], parseFloat(t.height) || 15]);
  else out.woods.push(r);
}
/* sea marks (buoys and beacons) in the waters seen and sailed from the game: the archipelago box plus the map's own waters */
out.buoys = [];
try {
  const sb = `${BOX.s},${BOX.w},60.195,${BOX.e}`;
  const sm = await op(`[out:json][timeout:120];(node["seamark:type"~"buoy|beacon"](${sb}););out;`);
  for (const e of sm) { const t = e.tags || {}, ty = t['seamark:type'] || '', k = ty.replace(/^(buoy|beacon)_/, '');
    out.buoys.push({ x: PJ(e.lat, e.lon)[0], z: PJ(e.lat, e.lon)[1], t: ty, cat: t[`seamark:${ty}:category`] || '', col: t[`seamark:${ty}:colour`] || '', pat: t[`seamark:${ty}:colour_pattern`] || '', shape: t[`seamark:${ty}:shape`] || '', top: t['seamark:topmark:shape'] || '', light: t['seamark:light:colour'] || '', name: t['seamark:name'] || t.name || '' }) }
  log('sea marks', out.buoys.length);
} catch (e) { log('sea marks failed', e.message) }
fs.writeFileSync('data/islands.json.gz', zlib.gzipSync(JSON.stringify({ generated: new Date().toISOString(), box: BOX, ...out })));
log('islands', out.islands.length, 'coast pieces', out.coast.length, 'buildings', out.buildings.length, 'woods', out.woods.length);

/* coarse aerial photo of the same box (~4 m per pixel), same open WMS as tools/ortho.mjs */
try {
  const ix = JSON.parse(fs.readFileSync('data/ortho/index.json', 'utf8')); const m = (ix.source || '').match(/\(([^)]+)\)/); const layer = m && m[1];
  const urls = ['https://kartta.hel.fi/ws/geoserver/avoindata/wms', 'https://kartta.hsy.fi/geoserver/wms'];
  const [x0, z1] = PJ(BOX.s, BOX.w), [x1, z0] = PJ(BOX.n, BOX.e), W = 3072, H = Math.round(W * (z1 - z0) / (x1 - x0));
  for (const u of urls) {
    if (!layer) break;
    const r = await fetch(`${u}?service=WMS&version=1.1.1&request=GetMap&layers=${encodeURIComponent(layer)}&styles=&srs=EPSG:4326&bbox=${BOX.w},${BOX.s},${BOX.e},${BOX.n}&width=${W}&height=${H}&format=image/jpeg`);
    if (r.ok && /jpe?g/.test(r.headers.get('content-type') || '')) { fs.writeFileSync('data/ortho/islands.jpg', Buffer.from(await r.arrayBuffer()));
      const j = JSON.parse(fs.readFileSync('data/islands.json.gz').length ? zlib.gunzipSync(fs.readFileSync('data/islands.json.gz')).toString() : '{}'); j.photo = { f: 'islands.jpg', x0, z0, w: x1 - x0, h: z1 - z0 };
      fs.writeFileSync('data/islands.json.gz', zlib.gzipSync(JSON.stringify(j))); log('photo ok', W, H); break }
    log('photo fail', u, r.status);
  }
} catch (e) { log('photo error', e.message) }
