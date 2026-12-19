"""Put the lab's island tiles into the game: data/orthohd/<i>_<j>.jpg + index.json (5 cm Korkeasaari/Hylkysaari, 10 cm Mustikkamaa),
and paste the same ground, scaled down, into the 50 cm tiles (data/ortho/t_*.jpg) and the 3 m overview (coarse.jpg) so every
distance shows the same shadow-free summer ground. Originals of the 50 cm files are kept once in $OLAB/ortho_orig.
usage (repo root): python3 tools/ortholab/export.py"""
import sys, os, json, glob, shutil, datetime, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); from common import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); D = os.path.join(ROOT, 'data')
HD = os.path.join(D, 'orthohd'); os.makedirs(HD, exist_ok=True)
land = json.load(open(f'{WORK}/land.json'))
kork = set(tiles_of('korkeasaari'))
tiles = []
for f in sorted(glob.glob(f'{WORK}/out/*_*.jpg')):
    n = os.path.basename(f)[:-4]
    if not n.replace('_', '').replace('-', '').isdigit(): continue
    i, j = map(int, n.split('_'))
    if land.get(n, 0) <= .01: continue
    im = cv2.imread(f); px = 2048 if (i, j) in kork else 1024
    if px != im.shape[0]: im = cv2.resize(im, (px, px), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(HD, n + '.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 80, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
    tiles.append({'f': n + '.jpg', 'x0': round(i * TS, 3), 'z0': round(j * TS, 3), 'px': px})
json.dump({'generated': datetime.datetime.utcnow().isoformat() + 'Z', 'tile': TS,
           'source': 'Orthophotos 2019-2026: City of Helsinki, CC BY 4.0; processed in tools/ortholab (crowns and shadows removed, 2021 summer colours)',
           'tiles': tiles}, open(os.path.join(HD, 'index.json'), 'w'))
print('hd tiles', len(tiles), 'MB', round(sum(os.path.getsize(os.path.join(HD, t['f'])) for t in tiles) / 1e6, 1))
# --- paste into the 50 cm tiles and the coarse overview
O = os.path.join(D, 'ortho'); keep = f'{WORK}/ortho_orig'; os.makedirs(keep, exist_ok=True)
ix = json.load(open(os.path.join(O, 'index.json')))
def orig(name):
    k = os.path.join(keep, name)
    if not os.path.exists(k): shutil.copy(os.path.join(O, name), k)
    return cv2.imread(k)
def paste(dst, x0, z0, mpp):
    """paste every lab tile into image dst whose pixel (0,0) is at (x0,z0), mpp metres per pixel"""
    H, W = dst.shape[:2]; n = 0
    for t in tiles:
        a = (t['x0'] - x0) / mpp; b = (t['z0'] - z0) / mpp; s = TS / mpp
        if a > W or b > H or a + s < 0 or b + s < 0: continue
        src = cv2.imread(os.path.join(WORK, 'out', t['f']))
        sz = max(1, int(round(s))); sm = cv2.resize(src, (sz, sz), interpolation=cv2.INTER_AREA)
        ia, ib = int(round(a)), int(round(b))
        ya, yb = max(0, ib), min(H, ib + sz); xa, xb = max(0, ia), min(W, ia + sz)
        if ya >= yb or xa >= xb: continue
        dst[ya:yb, xa:xb] = sm[ya - ib:yb - ib, xa - ia:xb - ia]; n += 1
    return n
for q in ix['tiles']:
    x0, z0, size = q['x0'], q['z0'], q['size']
    if not any(t['x0'] < x0 + size and t['x0'] + TS > x0 and t['z0'] < z0 + size and t['z0'] + TS > z0 for t in tiles): continue
    im = orig(q['f']); mpp = size / im.shape[0]
    if paste(im, x0, z0, mpp): cv2.imwrite(os.path.join(O, q['f']), im, [cv2.IMWRITE_JPEG_QUALITY, 88]); print('patched', q['f'])
c = ix['coarse']; im = orig(c['f']); mpp = c['w'] / im.shape[1]
if paste(im, c['x0'], c['z0'], mpp): cv2.imwrite(os.path.join(O, c['f']), im, [cv2.IMWRITE_JPEG_QUALITY, 90]); print('patched', c['f'])
# --- trees seen in the photos (lab.py writes $OLAB/trees/<i>_<j>.json: x, z, crown radius, kind 0 evergreen / 1 leafy / 2 bush, 2026 brightness)
T = []
for t in tiles:
    f = f"{WORK}/trees/{t['f'][:-4]}.json"
    if os.path.exists(f): T += json.load(open(f))
json.dump({'generated': datetime.datetime.utcnow().isoformat() + 'Z', 'source': 'crowns in Helsinki orthophotos 2019-2026 (CC BY 4.0), tools/ortholab', 'trees': T},
          open(os.path.join(D, 'islandtrees.json'), 'w'), separators=(',', ':'))
print('trees', len(T))
