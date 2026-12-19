"""Land/water mask per tile from the city's Maavesi_alueet map (land drawn light green): $OLAB/land/<i>_<j>.png (512 px, 20 cm)
and $OLAB/land.json (land fraction per tile). usage: python3 landmask.py korkeasaari mustikkamaa"""
import sys, os, json, urllib.request, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); from common import *
os.makedirs(f'{WORK}/land', exist_ok=True); frac = {}
for a in sys.argv[1:]:
    for (i, j) in tiles_of(a):
        lo0, la0, lo1, la1 = tile_bbox(i, j)
        u = f'{WMS}?service=WMS&version=1.1.1&request=GetMap&layers=avoindata:Maavesi_alueet&styles=&srs=EPSG:4326&bbox={lo0},{la0},{lo1},{la1}&width=512&height=512&format=image/png'
        im = cv2.imdecode(np.frombuffer(urllib.request.urlopen(u).read(), np.uint8), cv2.IMREAD_COLOR)
        g = ((im[..., 1] > 230) & (im[..., 0] < 200)).astype(np.uint8) * 255      # BGR: green land, light-blue water
        g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))       # outline strokes
        cv2.imwrite(f'{WORK}/land/{i}_{j}.png', g); frac[f'{i}_{j}'] = float((g > 0).mean())
json.dump(frac, open(f'{WORK}/land.json', 'w'))
print(sum(v > .01 for v in frac.values()), 'tiles with land of', len(frac))
