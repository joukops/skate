#!/usr/bin/env python3
"""Outline tracer for the one-skin birds (tools/src/blk_EI.js, blk_SK.js): turns a side-on reference photo into rib tables.

  python3 tools/lab/trace.py view KEY SEASON ID|INDEX [--flip]     # fetch the large photo, cut the bird out, write a gridded picture
  python3 tools/lab/trace.py fit NAME --pts tail=x,y N0=x,y C0=x,y N1=x,y C1=x,y bill=x,y [wl=y] --len METRES [options]

view writes /tmp/lab/tr/NAME.png (NAME = KEY_ID) with a labelled grid: read the key points off it BY THE LABELS (the picture is zoomed;
fit draws the typed points on NAME_fit.png, check them there).
  tail  tail tip                         bill  bill tip
  N0    where the hindneck leaves the back (the saddle)      C0  where the fore-neck leaves the breast
  N1    where the hindneck meets the back of the head         C1  where the fore-neck meets the throat
  br    breast front at the waterline (swimming birds whose cut-out includes a bow wave: replaces wl)
  --sx X0,F  the body is turned towards the camera (legs and head at true scale, body too short): stretch all left of x=X0 by F;
           key points stay in the photo's own coordinates
  bl      land birds: the belly line by hand, x,y;x,y;... from the tail to C0 (legs and shadow spoil the cut-out there)
  hb, ht  optional hand-drawn lower / upper head outline as x,y;x,y;... from C1 / N1 to the bill tip (when the cut-out is wrong there)
  wl    the waterline's y (swimming birds; the hull below it is a template), leave out for standing birds
Extra points @name=x,y are printed in body and head coordinates (eye, edges of colour patches).
--len is the real distance in metres from the tail tip to the bill tip in that photo's posture.
fit prints the body and head rib tables ([Tx,Ty,Bx,By,half width,m,pu,pl], metres, x forward, y up from the waterline or the
belly line; head ribs in head coordinates) and the neutral posture (hx, hy, ph), and writes NAME_fit.png: ribs over the photo.
Options: --wb body half width / half depth (1.35 ducks, 1.0 perching birds), --wh head half width / half depth (.9),
--bill U,W0,W1 bill base as a fraction of head length and half widths (m) at base and tip, --hwmax cap on the head's half width (m), --nb/--nh rib counts."""
import sys, os, json, argparse, urllib.request
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
T = '/tmp/lab/tr'; os.makedirs(T, exist_ok=True)


def view(a):
    import report as R
    M = json.load(open(os.path.join(R.REFS, a.key + '.json'))); P = [p for p in M['seasons'][a.season] if p.get('usable')]
    p = next((q for q in P if str(q['id']) == a.id), None)
    if p is None: p = [q for q in P if os.path.exists(os.path.join(R.REFS, 'cache', a.key, a.season, '%d.jpg' % q['id'])) and R.subject_mask(os.path.join(R.REFS, 'cache', a.key, a.season, '%d.jpg' % q['id']), 'bird') is not None][int(a.id)]
    name = '%s_%d' % (a.key, p['id']); f = os.path.join(T, name + '.jpg')
    if not os.path.exists(f):
        for size in ('large', 'medium'):
            try: urllib.request.urlretrieve(p['url'].replace('medium.', size + '.'), f); break
            except Exception as e: print('no', size, e)
    im = Image.open(f).convert('RGB')
    if a.flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    from models import cutout
    m = R.clean(cutout(im)); np.save(os.path.join(T, name + '.npy'), m); im.save(os.path.join(T, name + '.rgb.png'))
    ys, xs = np.nonzero(m); x0, x1, y0, y1 = max(0, xs.min() - 20), min(m.shape[1], xs.max() + 20), max(0, ys.min() - 20), min(m.shape[0], ys.max() + 20)
    json.dump({'box': [int(x0), int(y0), int(x1), int(y1)], 'credit': p['credit'], 'id': p['id']}, open(os.path.join(T, name + '.json'), 'w'))
    Z = max(1, min(6, 1800 // (x1 - x0))); c = np.asarray(im)[y0:y1, x0:x1].copy(); mm = m[y0:y1, x0:x1]; c[~mm] = c[~mm] // 3 + 40
    g = Image.fromarray(c).resize(((x1 - x0) * Z, (y1 - y0) * Z), Image.LANCZOS); D = ImageDraw.Draw(g)
    st = 50 if (x1 - x0) > 500 else 20
    for x in range((x0 // st + 1) * st, x1, st): D.line(((x - x0) * Z, 0, (x - x0) * Z, g.height), fill=(255, 255, 0) if x % (st * 5) == 0 else (120, 120, 60)); D.text(((x - x0) * Z + 2, 2), str(x), fill=(255, 255, 0))
    for y in range((y0 // st + 1) * st, y1, st): D.line((0, (y - y0) * Z, g.width, (y - y0) * Z), fill=(255, 255, 0) if y % (st * 5) == 0 else (120, 120, 60)); D.text((2, (y - y0) * Z + 2), str(y), fill=(255, 255, 0))
    g.save(os.path.join(T, name + '.png')); print(name, 'size', im.size, 'bird box', x0, y0, x1, y1, 'zoom', Z, 'grid', st)


def smooth(P, s):
    from scipy.ndimage import gaussian_filter1d
    return np.stack([gaussian_filter1d(P[:, 0], s, mode='nearest'), gaussian_filter1d(P[:, 1], s, mode='nearest')], 1)


def resample(P, fr):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.asarray(fr) * d[-1]
    return np.stack([np.interp(t, d, P[:, 0]), np.interp(t, d, P[:, 1])], 1)


def fit(a):
    from skimage import measure
    m = np.load(os.path.join(T, a.name + '.npy')); K = {}; TH = min(.004, .011 * a.len)   # thinnest rib: 4 mm, less on a small bird
    for s in a.pts:
        k, v = s.split('='); K[k] = [[float(q) for q in w.split(',')] for w in v.split(';')] if ';' in v else [float(q) for q in v.split(',')]
    a._src = None
    if a.sx:   # the body was turned towards the camera: stretch everything left of X0 by F (mask, picture, typed points)
        X0, F = a.sx; sh = int(round(X0 * (F - 1))); tx = lambda x: x + sh if x >= X0 else X0 + sh - (X0 - x) * F; a._tx = tx
        xn = np.arange(m.shape[1] + sh); a._src = np.clip(np.round(np.where(xn >= X0 + sh, xn - sh, X0 - (X0 + sh - xn) / F)).astype(int), 0, m.shape[1] - 1); m = m[:, a._src]
        for k, v in K.items(): K[k] = [[tx(q[0]), q[1]] for q in v] if isinstance(v[0], list) else [tx(v[0]), v[1]]
    C = max(measure.find_contours(np.pad(m, 1).astype(float), .5), key=len)[:, ::-1] - 1   # x,y closed outline
    near = lambda p: int(np.argmin(np.hypot(C[:, 0] - p[0], C[:, 1] - p[1])))
    def path(p, q, over):   # along the outline from p to q, the way that passes higher (over) or lower
        i, j = near(p), near(q); A = C[i:j + 1] if i <= j else np.r_[C[i:], C[:j + 1]]; B = (C[j:i + 1] if j <= i else np.r_[C[j:], C[:i + 1]])[::-1]
        if over is None: return A if len(A) <= len(B) else B
        return A if (A[:, 1].mean() < B[:, 1].mean()) == over else B
    def poly0(p, Q, q):   # tp = the back line by hand, from the tail to N0 (wing tips, curls or cover spoil the cut-out there)
        from scipy.interpolate import PchipInterpolator
        Q = np.array([p] + (Q if isinstance(Q[0], list) else [Q]) + [q], float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; u = np.linspace(0, d[-1], 200); return np.stack([PchipInterpolator(d, Q[:, 0])(u), PchipInterpolator(d, Q[:, 1])(u)], 1)
    sc = a.len / np.hypot(K['bill'][0] - K['tail'][0], K['bill'][1] - K['tail'][1]); wl = K['wl'][0] if 'wl' in K else None
    sg = max(1.2, .004 / sc)
    top = smooth(poly0(K['tail'], K['tp'], K['N0']) if 'tp' in K else path(K['tail'], K['N0'], None), sg)   # the short way: over the back; bot = path(K['tail'], K['C0'], False)
    if 'br' in K:   # swimming, breast front given (bow wave or reflection in the cut-out): hull template up to it, then a bulging arc to C0
        t = np.linspace(0, 1, 60); L = K['br'][0] - K['tail'][0]; D = a.draft * L; wl = K['br'][1]
        hull = np.stack([K['tail'][0] + t * L, wl + D * np.sin(np.pi * t ** .8) ** .7 * (1 - .25 * t ** 6)], 1); hull[0, 1] = K['tail'][1]
        if 'bt' in K:   # the underside of a tail held clear of the water, by hand, down to where the bird meets the water
            Q = np.array([K['tail']] + (K['bt'] if isinstance(K['bt'][0], list) else [K['bt']]), float); u = np.clip((hull[:, 0] - Q[-1, 0]) / (L - Q[-1, 0] + K['tail'][0]), 0, 1)
            hull[:, 1] = np.where(hull[:, 0] < Q[-1, 0], np.interp(hull[:, 0], Q[:, 0], Q[:, 1]), np.maximum(Q[-1, 1], wl) * 0 + Q[-1, 1] + (wl + D * np.sin(np.pi * np.clip(u, 0, 1) ** .7) ** .7 * (1 - .25 * u ** 6) - Q[-1, 1]) * np.clip(u * 5, 0, 1))
        p0, p1 = np.array(K['br']), np.array(K['C0']); d = p1 - p0; nrm = np.array([-d[1], d[0]]); nrm = nrm if nrm[0] > 0 else -nrm
        t = np.linspace(0, 1, 30)[:, None]; arc = p0 + d * t + nrm * a.bulge * np.sin(np.pi * t ** .8)
        bot = np.r_[hull[:-1], arc]
    elif wl is not None:   # swimming: below the waterline the hull is a template; the breast above it is the photo's
        fr = bot[bot[:, 1] < wl - 1]; xb = fr[fr[:, 0] > K['N0'][0] - 5][:, 0]; xb = xb.max() if len(xb) else K['C0'][0]
        i0 = int(np.argmax(bot[:, 0] >= xb - 1)); t = np.linspace(0, 1, 60); L = xb - K['tail'][0]; D = a.draft * L
        hull = np.stack([K['tail'][0] + t * L, wl + D * np.sin(np.pi * t ** .8) ** .7 * (1 - .25 * t ** 6)], 1); hull[0, 1] = K['tail'][1]
        up = bot[i0:]; up = up[np.argmax(up[:, 1] < wl - 1):] if (up[:, 1] < wl - 1).any() else up[-2:]
        bot = np.r_[hull[:-1], [[xb + a.draft * L * .06, wl]], up]
    else:   # a bird on land: the belly line is given by hand (bl=x,y;x,y;... from the tail to C0), the legs cut the outline
        Q = np.array([K['tail']] + K['bl'] + [K['C0']], float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]
        from scipy.interpolate import PchipInterpolator
        u = np.linspace(0, d[-1], 160); bot = np.stack([PchipInterpolator(d, Q[:, 0])(u), PchipInterpolator(d, Q[:, 1])(u)], 1)
    bot = smooth(bot, sg)
    base = wl if wl is not None else max(top[:, 1].max(), bot[:, 1].max())
    W = lambda P: np.stack([(P[:, 0] - K['tail'][0]) * sc + a.x0, (base - P[:, 1]) * sc], 1)   # metres: x forward from x0, y up
    tw, bw = W(top), W(bot); xf = tw[-1, 0] - a.fan; R = []
    cols = np.interp(np.linspace(0, 1, a.nb) ** 1.0, [0, .04, .1, 1], [tw[0, 0] + .001, tw[0, 0] + (xf - tw[0, 0]) * .03, tw[0, 0] + (xf - tw[0, 0]) * .1, xf])
    for x in cols:
        it = np.argmax(tw[:, 0] >= x); ib = np.argmax(bw[:, 0] >= x); ty, by = tw[it, 1], bw[ib, 1]
        if ty - by < TH: mid = (ty + by) / 2; ty, by = mid + TH / 2, mid - TH / 2
        R.append([x, ty, x, by])
    it = np.argmax(tw[:, 0] >= xf); ib = np.argmax(bw[:, 0] >= xf); ft = resample(tw[it:], np.linspace(0, 1, a.nf + 1)[1:]); fb = resample(bw[ib:], np.linspace(0, 1, a.nf + 1)[1:])
    for tt, bb in zip(ft, fb): R.append([tt[0], tt[1], bb[0], bb[1]])
    R = np.array(R); hd = np.hypot(R[:, 0] - R[:, 2], R[:, 1] - R[:, 3]) / 2; n = len(R)
    wk = np.interp(np.arange(n), [0, 1, 3, n - a.nf - 1, n - 1], [.5, .75, 1, 1, a.wneck / max(a.wb, 1e-6) if a.wneck else .8])
    body = [[*r, max(TH, h * a.wb * k), .47, 2.2, 2.2 + (.6 * np.sin(np.pi * min(1, max(0, (i - (n - a.nf - 2)) / (a.nf + 1)))) if a.wb > 1.15 else 0)] for i, (r, h, k) in enumerate(zip(R, hd, wk))]
    # head
    ht = smooth(path(K['N1'], K['bill'], None), max(1, sg * .6)); hb = smooth(path(K['C1'], K['bill'], None), max(1, sg * .6))
    def poly(Q):   # a hand-given outline (px): densify and round it
        Q = np.array(Q, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; t = np.linspace(0, d[-1], int(d[-1]) + 2); return smooth(np.stack([np.interp(t, d, Q[:, 0]), np.interp(t, d, Q[:, 1])], 1), 2.5)
    if 'hb' in K: hb = poly(K['hb'])
    if 'ht' in K: ht = poly(K['ht'])
    rear = (np.array(K['N1']) + np.array(K['C1'])) / 2; ax = np.array(K['bill']) - rear; ph = np.arctan2(-ax[1], ax[0]) if a.ph is None else a.ph; c, s = np.cos(ph), np.sin(ph)
    def HW(P): X = (P[:, 0] - K['tail'][0]) * sc + a.x0; Y = (base - P[:, 1]) * sc; return np.stack([X * c + Y * s, -X * s + Y * c], 1)
    A, B = HW(ht), HW(hb); o = np.array([min(A[:, 0].min(), B[:, 0].min()), B[:, 1].min()]); A -= o; B -= o
    fr = np.linspace(0, 1, a.nh) ** .9; HA = resample(A, fr); HL = max(A[:, 0].max(), B[:, 0].max())
    # behind the crown's peak the ribs fan round the back of the head (B creeps forward from the throat); ahead of it they are columns
    ipk = int(np.argmax(HA[:, 1])); us = HA[ipk, 0] + .12 * (HL - HA[ipk, 0]); i1 = int(np.argmax(HA[:, 0] >= us)); bu0 = B[0, 0]; bs = np.maximum.accumulate(B[:, 0]); HB = []
    for i, p in enumerate(HA):
        u = bu0 + (max(us, bu0 + .004) - bu0) * (i / max(i1, 1)) ** 1.3 if i < i1 else max(p[0], bu0 + .004)
        HB.append([min(u, B[-1, 0]), float(np.interp(u, bs, B[:, 1]))])
    HB = np.array(HB); HB[-1] = HA[-1] - [0, min(.0025, .018 * HL)]
    bu, w0, w1 = a.bill; head = []
    for i, (p, q) in enumerate(zip(HA, HB)):
        u = (p[0] + q[0]) / 2 / HL; h = np.hypot(p[0] - q[0], p[1] - q[1]) / 2; w = h * a.wh
        if u > bu - .12: f = min(1, (u - (bu - .12)) / .12); w = w * (1 - f) + (w0 + (w1 - w0) * min(1, max(0, (u - bu) / (1 - bu)))) * f
        w = min(w, a.hwmax)
        if i == len(HA) - 1: w = min(w, w1 * .5)
        head.append([p[0], p[1], q[0], q[1], max(min(.0012, .008 * HL), w), .45, 2, 2.1])
    hx = o[0] * c - o[1] * s; hy = o[0] * s + o[1] * c
    f4 = lambda v: ('%.4f' % v).replace('0.', '.').rstrip('0').rstrip('.') if abs(v) >= .00005 else '0'
    js = lambda Rr: '[\n' + ',\n'.join('  [' + ','.join(f4(v) for v in r) + ']' for r in Rr) + ']'
    out = {'body': body, 'head': [list(map(float, r)) for r in head], 'neutral': {'hx': float(hx), 'hy': float(hy), 'ph': float(ph)}, 'HL': float(HL), 'scale': sc, 'base': float(base)}
    json.dump(out, open(os.path.join(T, a.name + '_fit.json'), 'w'))
    print('body:' + js(body)); print('head:' + js(head)); print('neutral: hx:%s,hy:%s,ph:%s   head length %.4f  m/px %.5f' % (f4(hx), f4(hy), f4(ph), HL, sc))
    for k, v in K.items():   # extra points named @something: print where they are on the bird (eye, edges of colour patches)
        if k.startswith('@'):
            X = (v[0] - K['tail'][0]) * sc + a.x0; Y = (base - v[1]) * sc; dx, dy = X - hx, Y - hy; print('%s body x,y %s,%s  head u,v %s,%s' % (k, f4(X), f4(Y), f4(dx * c + dy * s), f4(-dx * s + dy * c)))
    # picture: ribs over the photo
    J = json.load(open(os.path.join(T, a.name + '.json'))); x0, y0, x1, y1 = J['box']; Z = max(1, min(6, 1800 // (x1 - x0)))
    im = Image.open(os.path.join(T, a.name + '.rgb.png'))
    if a._src is not None: im = Image.fromarray(np.asarray(im)[:, a._src]); x0, x1 = int(a._tx(x0)), int(a._tx(x1)); Z = max(1, min(6, 1800 // (x1 - x0)))
    im = im.crop((x0, y0, x1, y1 + int(a.draft * (x1 - x0)) + 10)); g = im.resize((im.width * Z, im.height * Z), Image.LANCZOS); D = ImageDraw.Draw(g)
    px = lambda X, Y: (((X - a.x0) / sc + K['tail'][0] - x0) * Z, (base - Y / sc - y0) * Z)
    for r in body: D.line((*px(r[0], r[1]), *px(r[2], r[3])), fill=(255, 60, 60), width=2)
    for r in head:
        P1 = (hx + r[0] * c - r[1] * s, hy + r[0] * s + r[1] * c); P2 = (hx + r[2] * c - r[3] * s, hy + r[2] * s + r[3] * c); D.line((*px(*P1), *px(*P2)), fill=(60, 255, 255), width=2)
    for k, v in K.items():   # the key points as typed, to check them against the picture
        if isinstance(v[0], list) or len(v) < 2: continue
        X, Y = (v[0] - x0) * Z, (v[1] - y0) * Z; D.ellipse((X - 4, Y - 4, X + 4, Y + 4), outline=(255, 255, 0), width=2); D.text((X + 6, Y - 12), k, fill=(255, 255, 0))
    g.save(os.path.join(T, a.name + '_fit.png'))


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd')
    v = sp.add_parser('view'); v.add_argument('key'); v.add_argument('season'); v.add_argument('id'); v.add_argument('--flip', action='store_true')
    f = sp.add_parser('fit'); f.add_argument('name'); f.add_argument('--pts', nargs='+'); f.add_argument('--len', type=float, required=True)
    f.add_argument('--wb', type=float, default=1.35); f.add_argument('--wh', type=float, default=.9); f.add_argument('--wneck', type=float, default=0)
    f.add_argument('--bill', type=lambda s: [float(q) for q in s.split(',')], default=[.72, .009, .006])
    f.add_argument('--nb', type=int, default=10); f.add_argument('--nf', type=int, default=6); f.add_argument('--nh', type=int, default=18)
    f.add_argument('--fan', type=float, default=.03); f.add_argument('--draft', type=float, default=.19); f.add_argument('--x0', type=float, default=-.17); f.add_argument('--ph', type=float, default=None); f.add_argument('--bulge', type=float, default=.14); f.add_argument('--hwmax', type=float, default=1)
    f.add_argument('--sx', type=lambda s: [float(q) for q in s.split(',')], default=None)
    a = ap.parse_args(); view(a) if a.cmd == 'view' else fit(a)
