"""Island ground-texture lab: one 102.4 m tile -> shadow-free, tree-free ground photo in the 2021 summer look.
usage: python3 lab.py i,j [i,j ...] [--debug]
Inputs: raw orthophotos from fetch.py ($OLAB/raw/<year>/<i>_<j>.jpg), the game's city model (model.py), zones.json.
Outputs: $OLAB/out/<i>_<j>.jpg (2048 px, 5 cm), $OLAB/out/<i>_<j>_canopy.png (tree crowns seen in the photos, 10 cm),
         with --debug a panel $OLAB/dbg/<i>_<j>.jpg (2026 / 2021 / masks / chosen year / result).
Method (per pixel):
  1. every year is lined up with 2026 already (WMS orthos agree within ~10 cm on the ground);
  2. tree crowns (green + rough texture in summer, dark-green conifers in spring), shadows (darker than the same spot in the
     other years and than its sunlit surroundings), buildings (the game's own 3D model) and changes since each year are found;
  3. each spot takes the year that sees bare ground best (2026 preferred: leaves off, newest paths; only 2026 near the new bridges);
  4. any shadow left is lifted with the local sunlit/shadow ratio; colours are matched locally to the 2021 summer photo;
  5. ground no year sees (under spruces, under roofs) is grown from nearby ground: smooth colour plus real photo detail patches."""
import sys, os, json, math, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
from common import *
import model
cv2.setNumThreads(4)
M = 128                       # margin pixels around the tile (taken from neighbour tiles)
F32 = np.float32
LEAF_OFF = {'2026_5cm', '2019_5cm'}
PREF = {'2026_5cm': 1.0, '2019_5cm': .80, '2021_5cm': .82, '2022_5cm': .74, '2023_5cm': .72, '2024_5cm': .72, '2025_5cm': .74}
TARGET = '2021_5cm'           # the colour look (summer green)
SAMPLE = '--sample' in sys.argv
LUTF = os.path.join(WORK, 'lut.npy')
SUNFIX = json.load(open(os.path.join(WORK, 'sun.json'))) if os.path.exists(os.path.join(WORK, 'sun.json')) else {}
LUT = np.load(LUTF) if os.path.exists(LUTF) and '--lut' in sys.argv else None   # the 2021 grade came out grey: the 2021 photo's open ground is grey-magenta; its green is in crowns and lawns
ZONES = json.load(open(os.path.join(os.path.dirname(__file__), 'zones.json')))

def load(y, i, j):
    """tile with margins from neighbours (reflected where a neighbour is missing); uint8 BGR"""
    W = PX + 2 * M; out = np.zeros((W, W, 3), np.uint8); have = np.zeros((W, W), bool)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            f = f'{WORK}/raw/{y}/{i + di}_{j + dj}.jpg'
            if not os.path.exists(f): continue
            im = cv2.imread(f)
            if im is None: continue
            # placement of neighbour (di,dj): its pixel (u,v) -> window (M + di*PX + u, M + dj*PX + v)
            x0, y0 = M + di * PX, M + dj * PX
            a0, b0 = max(0, x0), max(0, y0); a1, b1 = min(W, x0 + PX), min(W, y0 + PX)
            if a1 <= a0 or b1 <= b0: continue
            out[b0:b1, a0:a1] = im[b0 - y0:b1 - y0, a0 - x0:a1 - x0]; have[b0:b1, a0:a1] = True
    if not have.all():
        c = out[M:M + PX, M:M + PX]; out = cv2.copyMakeBorder(c, M, M, M, M, cv2.BORDER_REFLECT)
    return out

def gblur(a, s):
    """gaussian blur with sigma s pixels; wide ones done at reduced size"""
    if s < 6: return cv2.GaussianBlur(a, (0, 0), s)
    k = int(min(8, s // 3)); h, w = a.shape[:2]
    small = cv2.resize(a, (w // k, h // k), interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), s / k)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)

def nconv(v, w, s):
    """normalised convolution: weighted local mean of v (HxW or HxWxC) with weights w"""
    if v.ndim == 3:
        num = gblur(v * w[..., None], s); den = gblur(w, s)[..., None]
    else:
        num = gblur(v * w, s); den = gblur(w, s)
    return num / np.maximum(den, 1e-4), den

def sig(x, c, wdt): return 1 / (1 + np.exp(-(x - c) / wdt))

def zone_mask(x0, z0, W, px):
    """areas that must come from 2026 only (new bridge landings, the new tram embankment)"""
    m = np.zeros((W, W), np.uint8)
    for P in ZONES['only2026']:
        pts = np.array([[(PJ(la, lo)[0] - x0) / px, (PJ(la, lo)[1] - z0) / px] for la, lo in P], np.float32)
        cv2.fillPoly(m, [np.round(pts * 4).astype(np.int32)], 255, shift=2)
    return cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), 40)

def process(i, j, debug=False):
    t0 = __import__('time').time()
    W = PX + 2 * M; px = TS / PX; x0, z0 = i * TS - M * px, j * TS - M * px
    years = [y for y in YEARS if os.path.exists(f'{WORK}/raw/{y}/{i}_{j}.jpg')]
    I = {y: load(y, i, j).astype(F32) / 255 for y in years}
    # --- per-year features
    L, EXG, TEX, C = {}, {}, {}, {}
    for y in years:
        b, g, r = cv2.split(I[y]); s = b + g + r + 1e-3
        L[y] = s / 3; EXG[y] = (2 * g - r - b) / s
        m1 = gblur(L[y], 6); v = gblur(L[y] * L[y], 6) - m1 * m1
        TEX[y] = np.sqrt(np.maximum(v, 0)) / (m1 + .03)
    ref = I['2026_5cm']
    # global gains to 2026 so luminances compare across years
    LN = {}
    for y in years:
        k = np.median(L['2026_5cm'][::7, ::7]) / max(1e-3, np.median(L[y][::7, ::7])); LN[y] = L[y] * k
    # tree crowns: summer = green and rough; spring = dark green rough (conifers)
    for y in years:
        if y in LEAF_OFF:
            c = sig(EXG[y], .04, .012) * sig(TEX[y], .08, .03) * sig(.45 - LN[y], 0, .04)
        else:
            c = np.maximum(sig(EXG[y], .045, .015) * sig(TEX[y], .12, .035),
                           sig(TEX[y], .30, .06) * sig(.28 - LN[y], 0, .04) * sig(EXG[y], 0, .02))
        c = cv2.morphologyEx(c, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
        c = gblur(c, 4); C[y] = np.clip((c - .3) / .4, 0, 1)
    # buildings from the game's model (+40 cm)
    T = model.tris((x0, z0, x0 + W * px, z0 + W * px))
    B = model.raster(T, (x0, z0, W, W), px, what='high')
    B = cv2.dilate(B, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))).astype(F32) / 255
    # shadows: darker than the same spot in the other years (2nd brightest non-crown view) and than sunlit surroundings
    stackL = np.stack([np.where(C[y] < .5, LN[y], 0) for y in years])
    srt = np.sort(stackL, 0); refL = np.minimum(srt[-1], 1.25 * srt[-2]) if len(years) > 2 else srt[-1]
    refL = np.maximum(refL, gblur(refL, 3)) + .01
    S = {}; GB = {}
    for y in years:
        wl = sig(LN[y] - gblur(LN[y], 30), 0, .03)
        lit, _ = nconv(LN[y], wl, 60); lit2, _ = nconv(LN[y], wl, 240); lit = np.maximum(lit, .9 * lit2)
        s1 = np.clip((.80 - LN[y] / refL) / .32, 0, 1)
        s2 = np.clip((.72 - LN[y] / (lit + .01)) / .3, 0, 1)
        # shadows are lit by the blue sky only: bluer than the sunlit ground around them (dark soil, asphalt are not)
        b, g, r = cv2.split(I[y]); br = b / (L[y] + 1e-3); brl, _ = nconv(br, wl, 60)
        gb = sig(cv2.GaussianBlur(br - brl, (0, 0), 3), .02, .015); GB[y] = gb
        S[y] = np.clip(np.maximum(s1 * (.35 + .65 * gb), s2 * gb), 0, 1)
        S[y] = cv2.GaussianBlur(S[y], (0, 0), 1.2)
        S[y] = S[y] * sig(gblur(S[y], 8), .3, .07)
        t = np.clip((S[y] - .15) / .45, 0, 1); S[y] = t * t * (3 - 2 * t)
    # cast shadows must be attached to something that casts them: walking toward the sun from a shadow pixel stays in shadow
    # until a building (the game's model), a tree crown seen in any year or a dark crown reaches it. Dark soil, flower beds,
    # asphalt patches in the open are not shadows. The sun direction of each photo is found from the model's buildings.
    summer = [y for y in years if y not in LEAF_OFF]
    persist = np.sort(np.stack([C[y] for y in summer]), 0)[-3] if len(summer) >= 3 else np.max(np.stack([C[y] for y in years]), 0)
    canopy_any = np.maximum(persist, C['2026_5cm'])   # trees there in 3+ summers, or spring conifers
    Bh = model.raster(T, (x0, z0, W, W), px, what='high').astype(F32) / 255
    q = 4; Wi = W // q; pad = 128; Wq = Wi + 2 * pad      # 25 m beyond the window: casters of long shadows may stand outside it
    occ_i = cv2.resize(np.maximum(Bh, np.clip(canopy_any * 1.5, 0, 1)), (Wi, Wi), interpolation=cv2.INTER_AREA) > .3
    Tb = model.tris((x0 - pad * q * px, z0 - pad * q * px, x0 + (W + pad * q) * px, z0 + (W + pad * q) * px))
    occ = model.raster(Tb, (x0 - pad * q * px, z0 - pad * q * px, Wq, Wq), q * px, what='high') > 0
    occ[pad:pad + Wi, pad:pad + Wi] |= occ_i
    occ = cv2.dilate(occ.astype(np.uint8), np.ones((3, 3), np.uint8))
    if os.environ.get('PDBG'):
        p=(1766,473); print('C',{y[:4]:round(float(C[y][p]),2) for y in years},'persist',float(persist[p]),'EXG26',float(EXG['2026_5cm'][p]),'TEX',float(TEX['2026_5cm'][p]),'LN',float(LN['2026_5cm'][p]))
    SUN = {}; SUNEST = {}
    def attach(sb, az):
        R0 = cv2.getRotationMatrix2D((Wq / 2, Wq / 2), az, 1.0)
        Sr = cv2.warpAffine(sb, R0, (Wq, Wq)); Or = cv2.warpAffine(occ, R0, (Wq, Wq)); P = Or.copy()
        for r in range(1, Wq): P[r] |= Sr[r] & P[r - 1]
        return cv2.warpAffine(P, cv2.invertAffineTransform(R0), (Wq, Wq))
    for y in years:
        sq = cv2.resize(S[y], (Wi, Wi), interpolation=cv2.INTER_AREA); sb = np.ones((Wq, Wq), np.uint8); sb[pad:pad + Wi, pad:pad + Wi] = sq > .35
        # sun direction: the one that attaches the most shadow to its casters, minus what the opposite direction attaches
        inner = np.zeros((Wq, Wq), np.uint8); inner[pad:pad + Wi, pad:pad + Wi] = 1; sbi = sb & inner
        tot = int(sbi.sum(dtype=np.int64)) + 1; sc = {}
        for az in range(84, 282, 8):
            sc[az] = (int((attach(sb, az) & sbi).sum(dtype=np.int64)) - int((attach(sb, az + 180) & sbi).sum(dtype=np.int64))) / tot
        az = max(sc, key=sc.get); SUN[y] = az if sc[az] > .03 else None
        SUNEST[y] = (az, sc[az])
        if SUNFIX.get(y) is not None: az = SUNFIX[y]; SUN[y] = az
        if os.environ.get("SUNDBG"): print(y, {k: round(v, 3) for k, v in sc.items()}, "occ", occ.mean(), "sb", sb.mean())
        P = attach(sb, az if SUN[y] is not None else 180)[pad:pad + Wi, pad:pad + Wi]
        # big sky-blue shadow areas stay even unattached (their caster may be missing from the model)
        sbw = sb[pad:pad + Wi, pad:pad + Wi]; n, lab_, st, _ = cv2.connectedComponentsWithStats(sbw, connectivity=8)
        gq = cv2.resize(GB[y], (Wi, Wi), interpolation=cv2.INTER_AREA)
        if n > 1:
            gm = np.bincount(lab_.ravel(), gq.ravel(), n) / np.maximum(np.bincount(lab_.ravel(), None, n), 1)
            big = (st[:, cv2.CC_STAT_AREA] > 625) & (gm > .5); big[0] = False
            P = P | big[lab_].astype(np.uint8)
        P = cv2.resize(cv2.dilate(P, np.ones((5, 5), np.uint8)).astype(F32), (W, W), interpolation=cv2.INTER_LINEAR)
        P = cv2.GaussianBlur(P, (0, 0), 6)
        if SUN[y] is None: P = np.maximum(P, .5)
        if os.environ.get('PDBG') and y=='2026_5cm':
            pass
        S[y] = S[y] * np.clip(P * 1.5, 0, 1)
    Z = zone_mask(x0, z0, W, px)
    def shadow_ratio(y):
        """sun+sky / sky ratio per colour channel in linear light: the same for every material on level ground, so one value
        per photo. Measured across shadow edges: the same ground 1.5 m inside and outside each edge (75th percentile)."""
        im = I[y] ** 2.2; s = cv2.GaussianBlur(S[y], (0, 0), 3); gx = cv2.Sobel(s, cv2.CV_32F, 1, 0, ksize=3); gz = cv2.Sobel(s, cv2.CV_32F, 0, 1, ksize=3)
        gm = np.hypot(gx, gz); ok = (gm > .25) & (C[y] < .2) & (B < .1)
        yy, xx = np.nonzero(ok[::3, ::3]); yy *= 3; xx *= 3
        dflt = np.array([4.5, 5.5, 6.5], F32)
        if len(yy) < 200: return dflt
        n = np.stack([gx[yy, xx], gz[yy, xx]], 1) / gm[yy, xx, None]; d = 30
        ya = np.clip((yy - n[:, 1] * d).astype(int), 0, W - 1); xa = np.clip((xx - n[:, 0] * d).astype(int), 0, W - 1)
        yb = np.clip((yy + n[:, 1] * d).astype(int), 0, W - 1); xb = np.clip((xx + n[:, 0] * d).astype(int), 0, W - 1)
        keep = (S[y][ya, xa] < .1) & (S[y][yb, xb] > .9) & (C[y][ya, xa] < .2) & (C[y][yb, xb] < .2)
        sm = cv2.blur(im, (5, 5)); lit = sm[ya, xa][keep]; sh = sm[yb, xb][keep]
        keep2 = lit.max(1) < .85 ** 2.2          # leave out sunlit ground that the camera clipped
        lit, sh = lit[keep2], sh[keep2]
        if len(lit) < 100: return dflt
        r = np.percentile(lit / (sh + .002), 75, 0)
        return np.clip(r, 1.5, 20).astype(F32)
    KR = {}
    def relight(y):
        lin = I[y] ** 2.2; s = S[y]; KR[y] = k = shadow_ratio(y)
        # per-colour gain only where the shadow is sky-blue; elsewhere (maybe dark soil taken for shadow) brightness only
        g = cv2.GaussianBlur(GB[y], (0, 0), 8)[..., None]; kk = g * k[None, None, :] + (1 - g) * k.mean()
        out = lin * (1 + (kk - 1) * s[..., None])
        # cap: a lifted shadow may not come out brighter than the sunlit ground around it (stops bright blotches and white
        # halos where the shadow mask runs onto light ground): local sunlit mean + 1.5 sd within ~4 m, per pixel luminance
        lum = lambda a: a[..., 0] * .0722 + a[..., 1] * .7152 + a[..., 2] * .2126
        l0 = lum(lin); wl = ((1 - s) ** 4) * (C[y] < .3) * (B < .1)
        m1, den = nconv(l0, wl, 80); m2, _ = nconv(l0 * l0, wl, 80)
        g1 = np.percentile(l0[wl > .5], 85) if (wl > .5).any() else .3
        cap = np.where(den > .05, m1 + 1.5 * np.sqrt(np.maximum(m2 - m1 * m1, 0)), g1)
        lo = lum(out); f = np.clip(cap / np.maximum(lo, 1e-4), 0, 1)
        out = out * (1 - s * (1 - f))[..., None]
        # colour: a lifted shadow takes most of its hue from the sunlit ground around it (stops teal and pink casts)
        lo = lum(out)[..., None] + 1e-4; rr = out / lo
        rn, _ = nconv(lin / (l0[..., None] + 1e-4), wl, 80)
        out = lo * (rr * (1 - .6 * s[..., None]) + rn * .6 * s[..., None])
        # soft shoulder instead of a hard clip: lifted bright concrete keeps its texture
        out = np.where(out > .7, .7 + (1 - .7) * (1 - np.exp(-(out - .7) / .3)), out)
        return np.clip(out, 0, 1) ** (1 / 2.2)
    os.makedirs(f'{WORK}/sun', exist_ok=True); json.dump(SUNEST, open(f'{WORK}/sun/{i}_{j}.json', 'w'))
    # --- v2: one picture (leaf-off 2026: newest paths, bridges, least foliage), the other years only help find crowns and shadows
    Y0 = '2026_5cm'
    R26 = relight(Y0)
    # LUT samples: 2026 (relit) vs 2021 (relit) colour pairs on unchanged, clear ground (same structure in both photos)
    if SAMPLE:
        R21 = relight(TARGET)
        def nb(a): return cv2.GaussianBlur(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), (0, 0), 10)
        g0, g1 = nb(R26), nb(R21); m0 = gblur(g0, 40); m1 = gblur(g1, 40)
        cov = gblur(g0 * g1, 40) - m0 * m1; v0 = gblur(g0 * g0, 40) - m0 * m0; v1 = gblur(g1 * g1, 40) - m1 * m1
        ncc = cov / np.sqrt(np.maximum(v0 * v1, 1e-8)); flat = (v0 < 2e-4) & (v1 < 2e-4)
        ok = ((ncc > .6) | flat) & (C[Y0] < .1) & (C[TARGET] < .1) & (S[Y0] < .2) & (S[TARGET] < .2) & (B < .05) & (Z < .05)
        ok[:M] = ok[-M:] = False; ok[:, :M] = ok[:, -M:] = False
        yy, xx = np.nonzero(ok[::4, ::4]); yy *= 4; xx *= 4
        if len(yy) > 30000: k = np.random.default_rng(i * 100 + j).choice(len(yy), 30000, replace=False); yy, xx = yy[k], xx[k]
        sm0 = cv2.GaussianBlur(R26, (0, 0), 12); sm1 = cv2.GaussianBlur(R21, (0, 0), 12)   # material colours, not texture
        os.makedirs(f'{WORK}/lutsamp', exist_ok=True)
        np.savez_compressed(f'{WORK}/lutsamp/{i}_{j}.npz', a=sm0[yy, xx].astype(np.float16), b=sm1[yy, xx].astype(np.float16))
        print(f'{i}_{j}: {len(yy)} colour pairs', flush=True)
        return
    # holes: evergreen crowns in the leaf-off photo (the game draws its own trees there) and the model's buildings
    nsum = sum((C[y] > .5).astype(F32) for y in summer)
    CE = C[Y0] * np.clip(gblur(nsum, 6) - 1, 0, 1)          # evergreen crowns: green in spring AND crowned in 2+ summers (not artificial turf)
    hole = np.maximum(CE, B)
    # deep shadow in woods (within 3 m of crowns): too little light under the trees to lift cleanly, grow forest floor instead
    nearc = cv2.dilate((CE > .5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (161, 161))).astype(F32)
    hole = np.maximum(hole, nearc * np.clip((S[Y0] - .15) / .25, 0, 1))
    hole = np.maximum(hole, nearc * np.clip((.2 - L[Y0]) / .06, 0, 1))     # dark crown edges and trunks in the woods
    hole = cv2.morphologyEx(hole, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
    hole = cv2.GaussianBlur(cv2.dilate(hole, np.ones((15, 15), np.uint8)), (0, 0), 3)
    # --- trees for the game: crowns seen from above. Evergreen = green in the leaf-off 2026 photo; leafy = crown in 3+ summers only
    try:
        from skimage.feature import peak_local_max
        trees = []; q2 = 4; Wq2 = W // q2; mq = q2 * px
        cc = (cv2.resize(C[Y0], (Wq2, Wq2), interpolation=cv2.INTER_AREA) > .5) & (cv2.resize(nsum, (Wq2, Wq2), interpolation=cv2.INTER_AREA) >= 2)
        cd = (cv2.resize(persist, (Wq2, Wq2), interpolation=cv2.INTER_AREA) > .5) & ~cv2.dilate(cc.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
        bq = cv2.resize(B, (Wq2, Wq2), interpolation=cv2.INTER_AREA) > .5
        l26 = cv2.resize(L[Y0], (Wq2, Wq2), interpolation=cv2.INTER_AREA)
        for kind, m in ((0, cc & ~bq), (1, cd & ~bq)):
            m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            dt = cv2.distanceTransform(m, cv2.DIST_L2, 5) * mq
            sc_ = cv2.GaussianBlur(dt, (0, 0), 2)
            pk = peak_local_max(sc_, min_distance=8, threshold_abs=.55, exclude_border=False)
            for (py, pxx) in pk:
                if not (M // q2 <= py < (M + PX) // q2 and M // q2 <= pxx < (M + PX) // q2): continue
                r = float(np.clip(dt[py, pxx] * 1.15, .5, 7.5))
                x = x0 + (pxx + .5) * mq; z = z0 + (py + .5) * mq
                lum = float(l26[max(0, py - 3):py + 4, max(0, pxx - 3):pxx + 4].mean())
                trees.append([round(x, 2), round(z, 2), round(r, 2), kind if r >= 1.1 else 2, round(lum, 3)])
        # thin out overlaps (big first)
        trees.sort(key=lambda t: -t[2]); keep = []
        for t in trees:
            if all((t[0] - k[0]) ** 2 + (t[1] - k[1]) ** 2 > (.55 * (t[2] + k[2])) ** 2 for k in keep): keep.append(t)
        os.makedirs(f'{WORK}/trees', exist_ok=True); json.dump(keep, open(f'{WORK}/trees/{i}_{j}.json', 'w'))
    except Exception as e: print('trees failed', i, j, e)
    comp = fill(R26, hole, SH=S[Y0])
    if LUT is not None:
        low = cv2.GaussianBlur(comp, (0, 0), 12); comp = np.clip(apply_lut(low) + (comp - low), 0, 1)
    comp = summer_look(comp, I, C, S, years, B)
    # walkways: even and shadow-free (all photos vote where paving is; OSM helps where mapped)
    PM = path_mask(I, S, C, Bh, years, osm_paths(x0, z0, W, px))
    comp, PD = clean_paths(comp, PM, S[Y0], np.maximum(C[Y0], CE))
    # roofs back where the game's buildings stand (the game puts these pixels on its roofs; the ground there is never seen)
    Bm = cv2.erode((Bh > .5).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(F32)
    Bm = cv2.GaussianBlur(Bm, (0, 0), 1)[..., None]
    sr = cv2.GaussianBlur(S[Y0], (0, 0), 3)[..., None]; rg = R26.mean(2, keepdims=True)
    roof = R26 * (1 - .75 * sr) + rg * .75 * sr        # lifted tree shadows on roofs keep their light but not the sky-blue/pink cast
    comp = comp * (1 - Bm) + roof * Bm
    # tree crowns for the game: seen in summer years (max over leaf-on years) + spring conifers
    can = np.max(np.stack([C[y] for y in years if y not in LEAF_OFF] or [C['2026_5cm']]), 0) * (1 - B)
    out = comp[M:M + PX, M:M + PX]
    # water stays as photographed (the game draws its own sea; shallows show the photo through it)
    lf = f'{WORK}/land/{i}_{j}.png'
    if os.path.exists(lf):
        lm = cv2.imread(lf, 0); lm = cv2.dilate(lm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
        lm = cv2.GaussianBlur(cv2.resize(lm, (PX, PX), interpolation=cv2.INTER_LINEAR).astype(F32) / 255, (0, 0), 20)[..., None]
        out = out * lm + I[Y0][M:M + PX, M:M + PX] * (1 - lm)
    os.makedirs(f'{WORK}/out', exist_ok=True)
    cv2.imwrite(f'{WORK}/out/{i}_{j}.jpg', (out * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    cv2.imwrite(f'{WORK}/out/{i}_{j}_canopy.png', cv2.resize((can[M:M + PX, M:M + PX] * 255).astype(np.uint8), (PX // 2, PX // 2), interpolation=cv2.INTER_AREA))
    if debug:
        os.makedirs(f'{WORK}/dbg', exist_ok=True)
        cs = lambda a: a[M:M + PX, M:M + PX]
        mk = np.dstack([np.maximum(B * .6, PM), C['2026_5cm'], S['2026_5cm']])
        cv2.imwrite(f'{WORK}/dbg/{i}_{j}_mask.jpg', (cs(np.maximum(mk * .75, 0) + I['2026_5cm'] * .35).clip(0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 80])
        pan = [I['2026_5cm'], I[TARGET], mk, R26, comp]
        pan = [cv2.resize(cs(p), (720, 720), interpolation=cv2.INTER_AREA) for p in pan]
        cv2.imwrite(f'{WORK}/dbg/{i}_{j}.jpg', (np.hstack(pan) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(f'{i}_{j}: sun '+str(SUN)+' ratios '+' '.join(f'{y[:4]}:'+','.join(f'{v:.1f}' for v in KR[y]) for y in KR)+f' {__import__("time").time() - t0:.0f} s, years {len(years)}, hole {hole[M:-M, M:-M].mean():.2f}', flush=True)

# ---------------- walkways: found in all the photos, rebuilt even and shadow-free ----------------
_OSM = None
OSMW = {'footway': 2.5, 'path': 1.5, 'cycleway': 2.5, 'pedestrian': 4, 'steps': 2, 'service': 4, 'track': 3, 'living_street': 5,
        'residential': 6, 'unclassified': 5, 'tertiary': 7}
def osm_paths(x0, z0, W, px):
    """OpenStreetMap walkways and small roads drawn at their usual width (a prior: the zoo's paths are only partly mapped)"""
    global _OSM
    if _OSM is None:
        import gzip
        d = json.load(gzip.open(os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'osm-ways.json.gz')))['elements']
        _OSM = []
        for e in d:
            h = e.get('tags', {}).get('highway')
            if e.get('type') != 'way' or h not in OSMW or 'geometry' not in e: continue
            _OSM.append((OSMW[h], np.array([PJ(g['lat'], g['lon']) for g in e['geometry']], np.float32)))
    m = np.zeros((W, W), np.uint8); x1, z1 = x0 + W * px, z0 + W * px
    for wd, P in _OSM:
        if P[:, 0].max() < x0 - 10 or P[:, 0].min() > x1 + 10 or P[:, 1].max() < z0 - 10 or P[:, 1].min() > z1 + 10: continue
        q = np.round(np.stack([(P[:, 0] - x0) / px, (P[:, 1] - z0) / px], 1) * 4).astype(np.int32)
        cv2.polylines(m, [q], False, 255, max(1, int(wd / px)), cv2.LINE_8, 2)
    return m.astype(F32) / 255

def path_mask(I, S, C, Bh, years, osm):
    """paving (asphalt, concrete, stone, compacted gravel): grey, smooth, mid-light ground. Voted over every photo where the spot is
    neither in shadow nor under a crown, so walkways hidden by summer leaves are found in spring and those in spring shadow in summer."""
    vote = 0; vis = 0
    for y in years:
        lab = cv2.cvtColor(I[y], cv2.COLOR_BGR2Lab); Lc, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
        ch = np.hypot(cv2.GaussianBlur(a, (0, 0), 4), cv2.GaussianBlur(b, (0, 0), 4))
        m1 = gblur(Lc, 10); sd = np.sqrt(np.maximum(gblur(Lc * Lc, 10) - m1 * m1, 0))
        pave = (ch < 9) & (m1 > 38) & (m1 < 90) & (sd < 7)
        v = (S[y] < .2) & (C[y] < .3)
        vote = vote + (pave & v); vis = vis + v
    fr = vote / np.maximum(vis, 1)
    P = ((fr > .55) | ((fr > .3) & (osm > .5))) & (vis >= 2) | ((osm > .5) & (vis < 2))
    P &= Bh < .5
    P = cv2.morphologyEx(P.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))   # across shadow/crown gaps
    P = cv2.morphologyEx(P, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(P, connectivity=8)
    keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] > 15 / (.05 * .05)
    return keep[lab].astype(F32) * (Bh < .5)

def clean_paths(img, P, S, C, seed=7):
    """walkway surface = an even local colour from its clean, sunlit parts + fine texture. The fine texture is kept where the
    path is clean; where a shadow, a crown, a branch shadow or a stain was, noise with the path's own grain is put in."""
    Ps = cv2.GaussianBlur(P, (0, 0), 2)
    low = gblur(img, 10); lum = lambda a: a.mean(2)
    clean0 = P * (1 - np.clip(S * 4, 0, 1)) * (1 - np.clip(C * 3, 0, 1))
    f1, d1 = nconv(low, clean0, 30); f2, d2 = nconv(low, clean0, 160); d1, d2 = d1[..., 0], d2[..., 0]
    ref = np.where((d1 > .05)[..., None], .5 * f1 + .5 * f2, f2)
    if (clean0 > .5).any():
        g = np.median(low[clean0 > .5], 0); ref = np.where((d2 > .01)[..., None], ref, g)
    # dark/light blotches that the shadow mask missed: branch shadows in spring, leaf litter, wet spots
    dev = np.abs(lum(cv2.GaussianBlur(img, (0, 0), 3)) - lum(ref))
    dirty = np.clip(np.maximum.reduce([S * 4, C * 3, (dev - .04) / .05]), 0, 1)
    dirty = cv2.GaussianBlur(cv2.dilate(dirty, np.ones((7, 7), np.uint8)), (0, 0), 2)
    clean = P * (1 - dirty)
    # the even colour: what the clean path looks like within ~1.5 m, eased toward ~8 m so a walkway keeps one tone
    e1, d1 = nconv(low, clean, 30); e2, d2 = nconv(low, clean, 160); d1, d2 = d1[..., 0], d2[..., 0]
    even = np.where((d1 > .08)[..., None], .6 * e1 + .4 * e2, np.where((d2 > .01)[..., None], e2, ref))
    hp = img - low
    amp = np.minimum(np.sqrt(nconv(lum(hp) ** 2, clean, 60)[0] + 1e-6), .03)[..., None] * .6   # asphalt is smooth at 5 cm
    rng = np.random.default_rng(seed); nz = rng.standard_normal(img.shape[:2]).astype(F32)
    nz = cv2.GaussianBlur(nz, (0, 0), .7) + .25 * cv2.GaussianBlur(nz, (0, 0), 2); nz /= nz.std() + 1e-6
    grain = nz[..., None] * amp * np.array([.97, 1, 1.02], F32)
    tex = hp * (1 - dirty[..., None]) + grain * dirty[..., None]
    out = np.clip(even + tex, 0, 1)
    return img * (1 - Ps[..., None]) + out * Ps[..., None], dirty * P

GREEN = float(os.environ.get('OLAB_GREEN', '1'))
def summer_look(img, I, C, S, years, B):
    """the summer-green look: spring-brown grass, meadow, moss and litter turned to their summer colours (from 2021 lawns),
    strongest where a summer photo shows green ground at that spot; paving, gravel, sand and rock stay as they are."""
    low = cv2.GaussianBlur(img, (0, 0), 6)
    b, g, r = cv2.split(low); mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); L = (r + g + b) / 3
    sat = (mx - mn) / (mx + 1e-3)
    warm = sig(r - b, .03, .015) * sig(g - b, .015, .015)                # olive / brown, not grey or blue
    veg = warm * sig(sat, .12, .03) * sig(.55 - L, 0, .05) * sig(L - .12, 0, .03)
    # summer evidence: green open ground (not crown, not shadow) in any summer photo, spread 3 m
    ev = np.zeros_like(L)
    for y in years:
        if y in LEAF_OFF: continue
        bb, gg, rr = cv2.split(I[y]); e = (2 * gg - rr - bb) / (rr + gg + bb + 1e-3)
        ev = np.maximum(ev, sig(e, .045, .015) * (1 - C[y]) * (1 - S[y]))
    ev = gblur(ev, 60)
    w = np.clip(veg * (.45 + .55 * np.clip(ev * 1.6, 0, 1)) * (1 - B) * GREEN, 0, 1)
    w = cv2.GaussianBlur(w, (0, 0), 3)
    lab = cv2.cvtColor(img.astype(F32), cv2.COLOR_BGR2Lab)
    tgt = cv2.cvtColor(np.array([[[.363, .452, .401]]], F32), cv2.COLOR_BGR2Lab)[0, 0]   # 2021 summer lawn
    src = cv2.cvtColor(np.array([[[.419, .473, .484]]], F32), cv2.COLOR_BGR2Lab)[0, 0]   # the same lawns in 2026
    d = tgt - src
    lab[..., 1] += w * d[1] * 1.25; lab[..., 2] += w * d[2] * .8; lab[..., 0] += w * d[0]
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_Lab2BGR), 0, 1)

def apply_lut(img):
    """the 2021 summer look: 3D colour table (BGR in, BGR out), trilinear"""
    n = LUT.shape[0]; p = np.clip(img, 0, 1) * (n - 1); i0 = np.floor(p).astype(np.int32); i0 = np.minimum(i0, n - 2); f = p - i0
    out = np.zeros_like(img)
    for db in (0, 1):
        for dg in (0, 1):
            for dr in (0, 1):
                w = (f[..., 0] if db else 1 - f[..., 0]) * (f[..., 1] if dg else 1 - f[..., 1]) * (f[..., 2] if dr else 1 - f[..., 2])
                out += w[..., None] * LUT[i0[..., 0] + db, i0[..., 1] + dg, i0[..., 2] + dr]
    return np.clip(out, 0, 1)

def fit_lut(n=17):
    """fit the colour table from all saved 2026->2021 pairs: splat target colours into a grid, smooth, keep identity where empty"""
    import glob
    A = []; Bt = []
    for f in glob.glob(f'{WORK}/lutsamp/*.npz'):
        d = np.load(f); A.append(d['a'].astype(F32)); Bt.append(d['b'].astype(F32))
    A = np.concatenate(A); Bt = np.concatenate(Bt); print('pairs', len(A))
    idx = np.clip(np.round(A * (n - 1)).astype(int), 0, n - 1)
    acc = np.zeros((n, n, n, 3), np.float64); cnt = np.zeros((n, n, n), np.float64)
    np.add.at(acc, (idx[:, 0], idx[:, 1], idx[:, 2]), Bt); np.add.at(cnt, (idx[:, 0], idx[:, 1], idx[:, 2]), 1)
    from scipy.ndimage import gaussian_filter
    accs = np.stack([gaussian_filter(acc[..., c], 1.0) for c in range(3)], -1); cnts = gaussian_filter(cnt, 1.0)
    g = np.stack(np.meshgrid(*[np.linspace(0, 1, n)] * 3, indexing='ij'), -1)
    mean = accs / np.maximum(cnts, 1e-9)[..., None]
    w = np.clip(cnts / 40, 0, 1)[..., None]
    # where no samples: identity shifted by the average offset of the populated cells nearby (big smooth fallback)
    off = np.stack([gaussian_filter((acc[..., c] - cnt * g[..., c]), 3) for c in range(3)], -1) / np.maximum(gaussian_filter(cnt, 3), 1e-9)[..., None]
    wf = np.clip(gaussian_filter(cnt, 3) / 5, 0, 1)[..., None]
    fb = g + off * wf
    L = (w * mean + (1 - w) * fb).astype(F32)
    np.save(LUTF, L); print('lut saved', LUTF)

def fill(img, hole, seed=1234, SH=None):
    """grow ground into the holes: a smooth colour estimate (push-pull from seen, sunlit ground) plus the texture of real
    ground patches from nearby (3.2 m, each picked to fit the colour where it goes), overlapped with smooth windows."""
    W = img.shape[0]; wk = np.clip(1 - 2 * hole, 0, 1) ** 2 * ((np.clip(1 - 3 * SH, 0, 1)) if SH is not None else 1)   # sunlit open ground only
    lv = [(img * wk[..., None], wk)]
    while lv[-1][1].shape[0] > 16:
        a, b = lv[-1]; lv.append((cv2.pyrDown(a), cv2.pyrDown(b)))
    a, b = lv[-1]; up = a / np.maximum(b, 1e-4)[..., None]
    for a, b in reversed(lv[:-1]):
        up = cv2.resize(up, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_LINEAR)
        k = np.clip(b * 4, 0, 1)[..., None]; up = k * (a / np.maximum(b, 1e-4)[..., None]) + (1 - k) * up
    smooth = gblur(up, 40)
    P = 64; st = P // 2; win = np.outer(np.hanning(P + 2)[1:-1], np.hanning(P + 2)[1:-1]).astype(F32)
    lum = img.mean(2); good = (hole < .02) & ((SH < .15) if SH is not None else True) & (lum > .2)   # sunlit, not dark crown remnants
    ok = cv2.erode(good.astype(np.uint8), np.ones((P + 1, P + 1), np.uint8), anchor=(0, 0))[:W - P, :W - P]
    oy, ox = np.nonzero(ok[::6, ::6]); oy *= 6; ox *= 6
    if len(oy) < 20: return img * (1 - hole[..., None]) + smooth * hole[..., None]
    rng = np.random.default_rng(seed)
    lowd = gblur(img, 12)
    tex = np.zeros_like(img); acc = np.zeros((W, W), F32)
    for yy in range(-st, W, st):
        for xx in range(-st, W, st):
            y0, x0_ = max(0, yy), max(0, xx); y1, x1 = min(W, yy + P), min(W, xx + P)
            if hole[y0:y1, x0_:x1].max() < .02: continue
            cy, cx = (y0 + y1) // 2, (x0_ + x1) // 2
            d2 = (oy - yy) ** 2 + (ox - xx) ** 2; near = np.argpartition(d2, min(400, len(d2) - 1))[:400]
            cand = rng.choice(near, min(40, len(near)), replace=False)
            # fit: the donor's own smooth colour close to the colour wanted here
            e = np.abs(lowd[oy[cand] + P // 2, ox[cand] + P // 2] - smooth[cy, cx]).sum(1) + rng.random(len(cand)) * .03
            k = cand[np.argmin(e)]
            dy0, dx0 = oy[k] + (y0 - yy), ox[k] + (x0_ - xx)
            d = img[dy0:dy0 + (y1 - y0), dx0:dx0 + (x1 - x0_)] - lowd[dy0:dy0 + (y1 - y0), dx0:dx0 + (x1 - x0_)]
            ww = win[y0 - yy:y1 - yy, x0_ - xx:x1 - xx]
            tex[y0:y1, x0_:x1] += d * ww[..., None]; acc[y0:y1, x0_:x1] += ww
    tex /= np.maximum(acc, 1e-3)[..., None]
    filled = np.clip(smooth + tex * .9, 0, 1)
    return img * (1 - hole[..., None]) + filled * hole[..., None]

if __name__ == '__main__':
    if '--fit' in sys.argv: fit_lut(); sys.exit()
    dbg = '--debug' in sys.argv
    for a in sys.argv[1:]:
        if ',' in a: process(*map(int, a.split(',')), debug=dbg)
