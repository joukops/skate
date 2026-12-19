"""The game's own city model (data/tiles LOD2 buildings, data/terrain.bin): rasterised building masks for a lab window,
so the ground textures line up with the 3D buildings exactly as the game draws them."""
import os, json, gzip, struct, numpy as np, cv2
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
_TER = None
def terrain():
    global _TER
    if _TER is None:
        b = gzip.open(os.path.join(ROOT, 'data/terrain.bin')).read(); hl = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + hl])
        H = np.frombuffer(b, np.int16, h['nx'] * h['nz'], 4 + hl).reshape(h['nz'], h['nx']).astype(np.float32) * h['unit']
        _TER = (h, H)
    return _TER
def ground(x, z):
    h, H = terrain(); fi = np.clip((x - h['x0']) / h['cs'], 0, h['nx'] - 1.001); fj = np.clip((z - h['z0']) / h['cs'], 0, h['nz'] - 1.001)
    i = fi.astype(int); j = fj.astype(int); a = fi - i; c = fj - j
    return (H[j, i] * (1 - a) * (1 - c) + H[j, i + 1] * a * (1 - c) + H[j + 1, i] * (1 - a) * c + H[j + 1, i + 1] * a * c)
def tris(bbox, dirs=('tiles',)):
    """all model triangles touching bbox=(x0,z0,x1,z1): array (n,3,3) of x,y,z"""
    out = []
    for d in dirs:
        ix = json.load(open(os.path.join(ROOT, 'data', d, 'index.json')))
        for t in ix['tiles']:
            bb = t.get('bbox')
            if bb and (bb[2] < bbox[0] or bb[0] > bbox[2] or bb[3] < bbox[1] or bb[1] > bbox[3]): continue
            b = open(os.path.join(ROOT, 'data', d, t['file']), 'rb').read(); hl = struct.unpack('<I', b[:4])[0]
            head = json.loads(bytes(c for c in b[4:4 + hl] if c)); base = 4 + hl
            for p in head['prims']:
                P = np.frombuffer(b, np.int16, p['n'] * 3, base + p['pos']).reshape(-1, 3).astype(np.float32) / 10
                P[:, 0] += head['ox']; P[:, 2] += head['oz']
                I = np.frombuffer(b, np.uint32 if p.get('i32') else np.uint16, p['ni'], base + p['idx']).reshape(-1, 3)
                T = P[I]; c = T.mean(1)
                k = (c[:, 0] > bbox[0] - 30) & (c[:, 0] < bbox[2] + 30) & (c[:, 2] > bbox[1] - 30) & (c[:, 2] < bbox[3] + 30)
                if k.any(): out.append(T[k])
    return np.concatenate(out) if out else np.zeros((0, 3, 3), np.float32)
def raster(T, win, px, lean=(0., 0.), what='all'):
    """mask (uint8 0/255) of the triangles' top view in window win=(x0,z0) with px metres per pixel and size from 'shape'.
    lean: photo displacement in metres per metre of height above ground (x,z) - roofs drawn where the photo shows them."""
    x0, z0, W, H = win
    m = np.zeros((H, W), np.uint8)
    if not len(T): return m
    g = ground(T[:, :, 0], T[:, :, 2]); hgt = np.maximum(0, T[:, :, 1] - g)
    X = (T[:, :, 0] + hgt * lean[0] - x0) / px; Z = (T[:, :, 2] + hgt * lean[1] - z0) / px
    if what == 'high': keep = hgt.max(1) > 1.6
    else: keep = np.ones(len(T), bool)
    pts = np.round(np.stack([X, Z], -1)[keep] * 4).astype(np.int32)
    for p in pts: cv2.fillConvexPoly(m, p, 255, lineType=cv2.LINE_8, shift=2)
    return m
