// Free (CC0) surface textures from ambientCG, one per kind of surface the map data names
// (asphalt, paving stones, concrete, gravel, grass, ...). Writes data/tex/cc0/<kind>_{c,n,r}.jpg and index.json.
// The game picks the texture for each road, path, plaza and lawn from its OpenStreetMap surface tag.
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const OUT = 'data/tex/cc0'; fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { console.log(...a); fs.appendFileSync('data/cc0-log.txt', a.join(' ') + '\n') };
fs.writeFileSync('data/cc0-log.txt', new Date().toISOString() + '\n');
/* kind: search words, tried in order (the first hit with a 1K JPG download is used) */
const KINDS = {
  road: ['asphalt'], side: ['asphalt fine', 'asphalt'], cycle: ['asphalt smooth', 'asphalt'],
  stone: ['paving stones', 'pavingstones'], tiles: ['tiles concrete', 'concrete tiles'], concrete: ['concrete'],
  gravel: ['gravel'], grass: ['grass'], ground: ['ground forest', 'ground'], sand: ['sand'], rock: ['rock'],
  wood: ['wood planks', 'planks'], cobble: ['cobblestone', 'cobble'],
};
const found = {};
const links = j => { const out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (typeof o.downloadLink === 'string' && /1K-JPG/i.test(o.downloadLink + (o.attribute || ''))) out.push(o.downloadLink); for (const k in o) walk(o[k]) }; walk(j); return out };
for (const [kind, words] of Object.entries(KINDS)) {
  let done = false;
  for (const q of words) {
    if (done) break;
    try {
      const u = `https://ambientcg.com/api/v2/full_json?type=Material&q=${encodeURIComponent(q)}&limit=8&include=downloadData&sort=Popular`;
      const j = await (await fetch(u)).json();
      for (const a of j.foundAssets || []) {
        const L = links(a); if (!L.length) continue;
        const zip = '/tmp/cc0.zip'; const r = await fetch(L[0]); if (!r.ok) continue;
        fs.writeFileSync(zip, Buffer.from(await r.arrayBuffer())); fs.rmSync('/tmp/cc0', { recursive: true, force: true });
        execSync(`unzip -q -o ${zip} -d /tmp/cc0`);
        const files = fs.readdirSync('/tmp/cc0'), pick = re => files.find(f => re.test(f));
        const c = pick(/_Color\.jpe?g$/i), n = pick(/_NormalGL\.jpe?g$/i), rr = pick(/_Roughness\.jpe?g$/i);
        if (!c) continue;
        fs.copyFileSync('/tmp/cc0/' + c, `${OUT}/${kind}_c.jpg`); if (n) fs.copyFileSync('/tmp/cc0/' + n, `${OUT}/${kind}_n.jpg`); if (rr) fs.copyFileSync('/tmp/cc0/' + rr, `${OUT}/${kind}_r.jpg`);
        found[kind] = { asset: a.assetId, n: !!n, r: !!rr, size: a.dimensionX ? [a.dimensionX, a.dimensionY] : null };
        log(kind, '<-', a.assetId, q); done = true; break;
      }
    } catch (e) { log('fail', kind, q, e.message) }
  }
  if (!done) log('none for', kind);
}
fs.writeFileSync(OUT + '/index.json', JSON.stringify({ generated: new Date().toISOString(), source: 'ambientCG.com, CC0', kinds: found }, null, 1));
