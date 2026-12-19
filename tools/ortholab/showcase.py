"""Copy a few lab tiles (2026 / 2021 / result / masks) to data/ortholab for ortholab.html. Run after lab.py --debug on them.
usage (repo root): python3 tools/ortholab/showcase.py "name:i,j" ... ; "name:@area" makes a whole-island mosaic (20 cm/px) of an AREAS entry"""
import sys, os, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from common import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); OUT = os.path.join(ROOT, 'data', 'ortholab'); os.makedirs(OUT, exist_ok=True)
man = {'tiles': []}
for a in sys.argv[1:]:
    name, ij = a.split(':'); e = {'name': name}
    if ij.startswith('@'):
        T = [t for t in tiles_of(ij[1:]) if os.path.exists(f'{WORK}/raw/2026_5cm/{t[0]}_{t[1]}.jpg')]; s = 512
        I0 = min(t[0] for t in T); J0 = min(t[1] for t in T); W = (max(t[0] for t in T) - I0 + 1) * s; H = (max(t[1] for t in T) - J0 + 1) * s
        for k, src in (('raw26', '{W}/raw/2026_5cm/{n}.jpg'), ('raw21', '{W}/raw/2021_5cm/{n}.jpg'), ('out', '{W}/out/{n}.jpg'), ('mask', '{W}/dbg/{n}_mask.jpg')):
            mos = np.zeros((H, W, 3), np.uint8)
            for i, j in T:
                n = f'{i}_{j}'; f = src.format(W=WORK, n=n)
                if not os.path.exists(f): f = f'{WORK}/raw/2026_5cm/{n}.jpg'   # water-only tiles: the photo itself
                y, x = (j - J0) * s, (i - I0) * s; mos[y:y + s, x:x + s] = cv2.resize(cv2.imread(f), (s, s), interpolation=cv2.INTER_AREA)
            f = f'all_{ij[1:]}_{k}.jpg'; cv2.imwrite(os.path.join(OUT, f), mos, [cv2.IMWRITE_JPEG_QUALITY, 80]); e[k] = 'data/ortholab/' + f
        man['tiles'].append(e); continue
    i, j = map(int, ij.split(',')); n = f'{i}_{j}'
    for k, src in (('raw26', f'{WORK}/raw/2026_5cm/{n}.jpg'), ('raw21', f'{WORK}/raw/2021_5cm/{n}.jpg'), ('out', f'{WORK}/out/{n}.jpg'), ('mask', f'{WORK}/dbg/{n}_mask.jpg')):
        im = cv2.imread(src); f = f'{n}_{k}.jpg'
        cv2.imwrite(os.path.join(OUT, f), im, [cv2.IMWRITE_JPEG_QUALITY, 72]); e[k] = 'data/ortholab/' + f
    man['tiles'].append(e)
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print('showcase', len(man['tiles']))
