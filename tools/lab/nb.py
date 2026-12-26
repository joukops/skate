#!/usr/bin/env python3
"""From key points on a reference photo to a bird spec (the 21 birds of 2026-12-25, tools/src/blk_NB.js).
  python3 tools/lab/nb.py view KEY SEASON INDEX [--flip]     # gridded photo: read points off it by the labels -> /tmp/lab/tr/KEY_ID.png
  python3 tools/lab/nb.py col NAME x,y x,y ...                # the photo's colours there (linear, median of a small disc)
  python3 tools/lab/nb.py build [KEY ...]                     # trace.py fit + tools/lab/nbspecs.py -> tools/src/blk_ND.js
All points in nbspecs.py are pixels of the (flipped) large photo, so outline, wing, colour patches and eye come from ONE picture."""
import sys, os, json, subprocess, re
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); T = '/tmp/lab/tr'; OUT = os.path.join(H, '..', 'src', 'blk_ND.js')


def lin(c): return [round(float(v), 4) for v in np.where(np.asarray(c) / 255 > .04045, ((np.asarray(c) / 255 + .055) / 1.055) ** 2.4, np.asarray(c) / 255 / 12.92)]


def col(name, pts, r=4):
    a = np.asarray(Image.open(os.path.join(T, name + '.rgb.png')).convert('RGB'))
    return [lin(np.median(a[max(0, int(y) - r):int(y) + r + 1, max(0, int(x) - r):int(x) + r + 1].reshape(-1, 3), 0)) for x, y in pts]


def num(v):
    s = ('%.4f' % v).rstrip('0').rstrip('.'); s = s.replace('-0.', '-.') if s.startswith('-0.') else s[1:] if s.startswith('0.') else s
    return '0' if s in ('', '-', '-0') else s


def js(v):
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float, np.floating, np.integer)): return num(float(v))
    if isinstance(v, str): return json.dumps(v)
    if v is None: return 'null'
    if isinstance(v, dict): return '{' + ','.join((k if re.match(r'^[A-Za-z_]\w*$', k) else json.dumps(k)) + ':' + js(q) for k, q in v.items()) + '}'
    return '[' + ','.join(js(q) for q in v) + ']'


def side(S, m4):
    """the plumage's drawing steps, their points turned from photo pixels to 1e-4 m"""
    name = S['photo']
    def op(q):
        q = list(q); C = lambda v: col(name, [v[1:]])[0] if isinstance(v, (list, tuple)) and v and v[0] == '@' else v
        q = [C(v) for v in q]
        if q[0] == 'p': q[3] = m4(q[3])
        elif q[0] == 'l': q[3] = m4(q[3])
        elif q[0] == 'c': q[2], q[3] = m4(q[2:4])
        elif q[0] == 'f': q[1] = m4(q[1])
        return q
    sd = {}
    for q, v in S['side'].items():
        if q == 'ang': sd[q] = [[a[0], *[m4([a[1], 0])[0], m4([a[2], 0])[0]], *a[3:]] for a in v]
        elif q == 'angs': sd[q] = {sx_: [[a[0], *[m4([a[1], 0])[0], m4([a[2], 0])[0]], *a[3:]] for a in v2] for sx_, v2 in v.items()}
        elif q == 'round': sd[q] = [{**a, 'x0': m4([a['x0'], 0])[0], 'x1': m4([a['x1'], 0])[0]} for a in v]
        else: sd[q] = [op(z) for z in v]
    return sd


def build(key, S):
    name = S['photo']; F = os.path.join(T, name + '_fit.json'); pts = dict(S['pts']); args = [sys.executable, os.path.join(H, 'trace.py'), 'fit', name, '--len', str(S['len']), '--pts']
    P = lambda s: ';'.join('%g,%g' % (s[i], s[i + 1]) for i in range(0, len(s), 2))
    args += ['%s=%s' % (k, P(v) if not (k == 'bl' and len(v) == 2) else P(v) + ';' + P(v)) for k, v in pts.items()] + S.get('opt', '').split()
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode: print(key, r.stderr[-600:]); raise SystemExit(1)
    fit = json.load(open(F)); sc = fit['scale']; x0 = -.17; tx = pts['tail'][0]; sx = re.search(r'--sx ([\d.]+),([\d.]+)', S.get('opt', ''))
    m = re.search(r'--x0 (-?[\d.]+)', S.get('opt', '')); x0 = float(m.group(1)) if m else x0
    fx = lambda x: x
    if sx:
        X0, f = float(sx.group(1)), float(sx.group(2)); sh = round(X0 * (f - 1)); fx = lambda x: x + sh if x >= X0 else X0 + sh - (X0 - x) * f
    # y base: trace.py measures up from the waterline or the lowest belly point; find it from the fit (rib 0's top is the tail point)
    body = fit['body']; head = fit['head']
    base = S['base'] if 'base' in S else None
    if base is None:
        base = pts['br'][1] if 'br' in pts else pts['wl'][0] if 'wl' in pts else fit.get('base')
    m4 = lambda p: [round(((fx(p[i]) - fx(tx)) * sc + x0) * 1e4) if i % 2 == 0 else round((base - p[i]) * sc * 1e4) for i in range(len(p))]
    N = fit['neutral']; c, s = np.cos(N['ph']), np.sin(N['ph'])
    def hd(p): X, Y = m4(p); X, Y = X * 1e-4 - N['hx'], Y * 1e-4 - N['hy']; return X * c + Y * s, -X * s + Y * c
    for i, w in (S.get('bw') or {}).items(): body[int(i)][4] = w      # half widths by hand (tail, rump)
    for i, w in (S.get('hw') or {}).items(): head[int(i)][4] = w
    r0 = body[0]; ym = (r0[1] + r0[3]) / 2; body.insert(0, [r0[0] - .006 * S['len'], ym + .0004, r0[0] - .006 * S['len'], ym - .0004, r0[4] * .55, *r0[5:]])   # the tail's end closed
    e = S['eye']; eu, ev = hd(e['at']); er = e.get('r', 0) * sc
    L = S['len']; ys = [q for r in body for q in (r[1], r[3])]; o = {'L': L, 'k': S.get('k', {'M': 1}), 'fan': len(body) - 7 if S.get('nf', 6) == 6 else S['fan'], 'NN': S.get('NN', 4), 'body': [[round(v, 4) for v in r] for r in body], 'head': [[round(v, 4) for v in r] for r in head],
         'neutral': {k: round(v, 4) for k, v in N.items()}, 'eye': {'M': [eu, ev, er, e.get('col', '#0b0705'), e.get('pupil', 1)]}}
    for q in ('neck', 'swim', 'poses', 'extras', 'pu', 'res', 'seg', 'puffV', 'uw', 'land', 'tilt', 'lift', 'pr'):
        if q in S: o[q] = S[q]
    if 'wing' in S:
        w = S['wing']; o['wing'] = {'top': m4(w['top']), 'bot': m4(w['bot']), **({'th': w['th']} if 'th' in w else {})}
        A = np.array(o['wing']['top'] + o['wing']['bot'], float).reshape(-1, 2) * 1e-4; mn = A.min(0) - .004 * L / .18; mx = A.max(0) + .004 * L / .18; o['wb'] = [round(v, 4) for v in (*mn, *(mx - mn))]
    if 'rib' in S: o['rib'] = [{**q, 'p': m4(q['p'])} for q in S['rib']]
    b = S['bill']; o['bl'] = {'top': m4(b['top']), 'low': m4(b['low']), 'gape': m4(b['gape']), 'tip': m4(b.get('tip', pts['bill']))}
    # the side picture's frame
    c2 = np.cos(N['ph']); xs = [q for r in body for q in (r[0], r[2])] + [N['hx'] + h[0] * c - h[1] * s for h in head]; yy = ys + [N['hy'] + h[0] * s + h[1] * c for h in head] + [N['hy'] + h[2] * s + h[3] * c for h in head]
    W, Hh = 1400, 1024; mg = .02 * L; k = min(W / (max(xs) - min(xs) + 2 * mg), Hh / (max(yy) - min(yy) + 2 * mg)); o['sd'] = {'x0': round(min(xs) - mg, 4), 'y0': round(min(yy) - mg, 4), 'k': round(k, 1)}
    o['side'] = side(S, m4)
    if 'legs' in S:
        l = dict(S['legs']); hx, hy = m4(l.pop('hip')); fx_, fy = m4(l.pop('foot')); o['legs'] = {'hx': hx * 1e-4, 'hy': hy * 1e-4, 'gy': round(-fy * 1e-4, 4), **l}
    return 'NB.%s=%s;' % (key, js(o)), r.stdout.strip().split('\n')[-1]


SKB = None
def skb():
    """the one-skin birds of blk_OS.js and blk_EI.js-free: ribs, neutral posture and eye of every SKB entry, read by running the file's tables in node"""
    global SKB
    if SKB is None:
        js_ = open(os.path.join(H, '..', 'src', 'blk_OS.js')).read() + "\n;console.log(JSON.stringify(Object.fromEntries(Object.entries(SKB).map(([k,S])=>[k,{body:S.body,head:S.head,fan:S.fan,N:S.pose.neutral,eye:S.eye.M||S.eye,len:S.len}]))))"
        r = subprocess.run(['node', '-e', 'const window=globalThis,self=globalThis;const THREE={};' + js_], capture_output=True, text=True)
        if r.returncode: print(r.stderr[-800:]); raise SystemExit(1)
        SKB = json.loads(r.stdout.strip().split('\n')[-1])
    return SKB


def over(key, S):
    """drawn plumage for an older one-skin bird (SKB in blk_OS.js): its shape, postures and legs stay, only the paint and the wing sheet are new.
    The entry's points are pixels of the photo; named landmarks (tail, N0, C0, N1, C1, crown, eye, bill, br, t3, b3) tie the photo to the model,
    a thin-plate spline between them carries every other point over."""
    from scipy.interpolate import RBFInterpolator
    B = skb()[S.get('ribs', key)]; N = B['N']; c, s = np.cos(N['ph']), np.sin(N['ph']); hd = lambda u, v: (N['hx'] + u * c - v * s, N['hy'] + u * s + v * c); b, h = B['body'], B['head']; P = S.get('pts', {}); L = []
    T = [(r[0], r[1]) for r in b]; D = [(r[2], r[3]) for r in b]; top = [hd(r[0], r[1]) for r in h]
    M = dict(tail=(b[0][0], (b[0][1] + b[0][3]) / 2), N0=T[-1], C0=D[-1], N1=hd(*h[0][:2]), C1=hd(*h[0][2:4]), crown=max(top, key=lambda q: q[1]), eye=hd(*B['eye'][:2]), bill=hd((h[-1][0] + h[-1][2]) / 2, (h[-1][1] + h[-1][3]) / 2), br=max(D, key=lambda q: q[0]))
    for k, m in M.items():
        if k in P: L.append((*P[k], *m))
    for nm, line in (('t3', T), ('b3', D)):       # the back and belly lines at 1/4, 1/2 and 3/4 of the way from the tail to N0 (pixels: y only)
        if nm in P:
            xs = [q[0] for q in line[:B['fan'] + 2]]; ys_ = [q[1] for q in line[:B['fan'] + 2]]
            for f, y in zip((.25, .5, .75), P[nm]):
                if y is not None: x = b[0][0] + (T[-1][0] - b[0][0]) * f; L.append((P['tail'][0] + (P['N0'][0] - P['tail'][0]) * f, y, x, float(np.interp(x, xs, ys_))))
    if 'wt' in S:                                 # the water line in the photo (model height 0) under the body
        for f in (.2, .5, .8): L.append((P['tail'][0] + (P['br'][0] - P['tail'][0]) * f, S['wt'], M['tail'][0] + (M['br'][0] - M['tail'][0]) * f, 0))
    for q in S.get('ties', []): L.append(tuple(q))
    if S.get('mm'): L = [(m[0] * 1e3, -m[1] * 1e3, *m) for m in M.values()]     # points given straight in the model's millimetres (x forward, y DOWN)
    A = np.array(L, float); mu, sg = A[:, :2].mean(0), np.ptp(A[:, 0]); F = RBFInterpolator((A[:, :2] - mu) / sg, A[:, 2:], kernel='thin_plate_spline', smoothing=S.get('smooth', 2e-4)); res = np.abs(F((A[:, :2] - mu) / sg) - A[:, 2:]).max()
    m4 = lambda p: [round(float(v) * 1e4) for v in F((np.array(p, float).reshape(-1, 2) - mu) / sg).ravel()]
    sc = np.hypot(A[:, 2].max() - A[:, 2].min(), 0) / np.ptp(A[:, 0]); o = {}; allx = [q[0] for q in T + D + top + [hd(r[2], r[3]) for r in h]]; ally = [q[1] for q in T + D + top + [hd(r[2], r[3]) for r in h]]; Ln = max(allx) - min(allx)
    if 'wing' in S:
        w = S['wing']; o['wing'] = {'top': m4(w['top']), 'bot': m4(w['bot']), **({'th': w['th']} if 'th' in w else {})}
        A = np.array(o['wing']['top'] + o['wing']['bot'], float).reshape(-1, 2) * 1e-4; mn = A.min(0) - .02 * Ln; mx = A.max(0) + .02 * Ln; o['wb'] = [round(float(v), 4) for v in (*mn, *(mx - mn))]
    if 'rib' in S: o['rib'] = [{**q, 'p': m4(q['p'])} for q in S['rib']]
    q = S['bill']; o['bl'] = {'top': m4(q['top']), 'low': m4(q['low']), 'gape': m4(q['gape']), 'tip': m4(q['tip'] if 'tip' in q else P['bill'])}
    mg = .02 * Ln; o['sd'] = {'x0': round(min(allx) - mg, 4), 'y0': round(min(ally) - mg, 4), 'k': round(min(1400 / (Ln + 2 * mg), 1024 / (max(ally) - min(ally) + 2 * mg)), 1)}
    o['side'] = side(S, m4); o.update(S.get('set', {}))
    return 'NBO("%s",%s);' % (key, js(o)), 'mm/px %.3f, worst landmark %.1f mm' % (sc * 1e3, res * 1e3)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'view': subprocess.run([sys.executable, os.path.join(H, 'trace.py')] + a, check=True)
    elif a[0] == 'col':
        P = [tuple(float(v) for v in s.split(',')) for s in a[2:]]
        for p, c in zip(P, col(a[1], P)): print(p, c)
    else:
        import nbspecs; old = {}
        if os.path.exists(OUT):
            for l in open(OUT):
                m = re.match(r'NB\.(\w+)=|NB[OR]\("(\w+)"', l)
                if m: old[m.group(1) or m.group(2)] = l.strip()
        ALL = {**nbspecs.S, **nbspecs.O, **nbspecs.R}
        for k in (a[1:] or list(ALL)):
            old[k], msg = (over if k in nbspecs.O else build)(k, ALL[k]); print(k, msg)
            if k in nbspecs.R: old[k] = 'NBR("%s",%s);' % (k, old[k].split('=', 1)[1][:-1])
        open(OUT, 'w').write('/* GENERATED by tools/lab/nb.py from tools/lab/nbspecs.py: do not edit by hand */\n' + '\n'.join(old[k] for k in ALL if k in old) + '\n')
