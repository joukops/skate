"""Copy a few lab tiles (2026 / 2021 / result / masks) to data/ortholab for ortholab.html. Run after lab.py --debug on them.
usage (repo root): python3 tools/ortholab/showcase.py "name:i,j" ..."""
import sys, os, json, cv2
sys.path.insert(0, os.path.dirname(__file__)); from common import *
ROOT = os.path.join(os.path.dirname(__file__), '..', '..'); OUT = os.path.join(ROOT, 'data', 'ortholab'); os.makedirs(OUT, exist_ok=True)
man = {'tiles': []}
for a in sys.argv[1:]:
    name, ij = a.split(':'); i, j = map(int, ij.split(',')); n = f'{i}_{j}'; e = {'name': name}
    for k, src in (('raw26', f'{WORK}/raw/2026_5cm/{n}.jpg'), ('raw21', f'{WORK}/raw/2021_5cm/{n}.jpg'), ('out', f'{WORK}/out/{n}.jpg'), ('mask', f'{WORK}/dbg/{n}_mask.jpg')):
        im = cv2.imread(src); f = f'{n}_{k}.jpg'
        cv2.imwrite(os.path.join(OUT, f), im, [cv2.IMWRITE_JPEG_QUALITY, 72]); e[k] = 'data/ortholab/' + f
    man['tiles'].append(e)
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print('showcase', len(man['tiles']))
