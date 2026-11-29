// Aerial orthophotos of the game area, from the City of Helsinki / HSY open WMS services (CC BY 4.0).
// Writes data/ortho/coarse.jpg (the whole map, ~3 m per pixel) and data/ortho/t_<i>_<j>.jpg
// (512 m tiles at 1024 px, 0.5 m per pixel) plus data/ortho/index.json. The game lays them on the ground.
import fs from 'node:fs';
const BB = { s: 60.1610, w: 24.9300, n: 60.2125, e: 25.0450 };
const LAT0 = 60.1850, LON0 = 24.9760, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110540;
const PJ = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const UN = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];
const OUT = 'data/ortho'; fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { console.log(...a); fs.appendFileSync('data/ortho-log.txt', a.join(' ') + '\n') };
fs.writeFileSync('data/ortho-log.txt', new Date().toISOString() + '\n');

const SERVICES = [
  'https://kartta.hel.fi/ws/geoserver/avoindata/wms',
  'https://kartta.hsy.fi/geoserver/wms',
  'https://kartta.hsy.fi/geoserver/taustakartat_ja_aluejaot/wms',
];
async function pickLayer() {
  for (const url of SERVICES) {
    try {
      const r = await fetch(url + '?service=WMS&version=1.1.1&request=GetCapabilities');
      if (!r.ok) { log('caps', url, r.status); continue }
      const x = await r.text();
      const names = [...x.matchAll(/<Name>([^<]+)<\/Name>/g)].map(m => m[1]);
      const cands = names.filter(n => /orto/i.test(n) && !/vaara|false|vv_/i.test(n))
        .map(n => ({ n, y: +((n.match(/(19|20)\d\d/) || [0])[0]) })).filter(c => c.y >= 2015).sort((a, b) => b.y - a.y);
      log('service', url, 'ortho layers:', cands.slice(0, 8).map(c => c.n).join(', '));
      if (cands.length) return { url, layer: cands[0].n };
    } catch (e) { log('caps fail', url, e.message) }
  }
  throw new Error('no orthophoto layer found');
}
async function getMap(S, lat0, lon0, lat1, lon1, w, h, file) {
  const q = `service=WMS&version=1.1.1&request=GetMap&layers=${encodeURIComponent(S.layer)}&styles=&srs=EPSG:4326&bbox=${lon0},${lat0},${lon1},${lat1}&width=${w}&height=${h}&format=image/jpeg`;
  for (let a = 0; a < 4; a++) {
    try {
      const r = await fetch(S.url + '?' + q);
      const ct = r.headers.get('content-type') || '';
      if (r.ok && /jpeg|jpg/.test(ct)) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2000) { fs.writeFileSync(file, b); return b.length } }
      log('getmap', r.status, ct, file);
    } catch (e) { log('getmap fail', e.message) }
    await new Promise(r => setTimeout(r, 2000 * (a + 1)));
  }
  return 0;
}
const S = await pickLayer();
log('using', S.url, S.layer);
const [x0, z1] = PJ(BB.s, BB.w), [x1, z0] = PJ(BB.n, BB.e);   // local metres: x east, z south
/* the whole map, coarse: shown everywhere outside the sharp tiles */
const CW = 2048, CH = Math.round(CW * (z1 - z0) / (x1 - x0));
await getMap(S, BB.s, BB.w, BB.n, BB.e, CW, CH, OUT + '/coarse.jpg');
/* 512 m tiles at 0.5 m per pixel */
const TS = 512, PX = 1024, tiles = [];
const i0 = Math.floor(x0 / TS), i1 = Math.ceil(x1 / TS), j0 = Math.floor(z0 / TS), j1 = Math.ceil(z1 / TS);
let bytes = 0;
for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
  const tx = i * TS, tz = j * TS, [la1, lo0] = UN(tx, tz), [la0, lo1] = UN(tx + TS, tz + TS), f = `t_${i}_${j}.jpg`;
  const n = await getMap(S, la0, lo0, la1, lo1, PX, PX, OUT + '/' + f);
  if (n) { tiles.push({ f, x0: tx, z0: tz, size: TS }); bytes += n }
}
fs.writeFileSync(OUT + '/index.json', JSON.stringify({ generated: new Date().toISOString(), source: 'Orthophotos: City of Helsinki / HSY, CC BY 4.0 (' + S.layer + ')',
  coarse: { f: 'coarse.jpg', x0, z0, w: x1 - x0, h: z1 - z0 }, tile: TS, px: PX, tiles }));
log('tiles', tiles.length, 'MB', (bytes / 1e6).toFixed(1));
