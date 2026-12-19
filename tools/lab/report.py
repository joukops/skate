#!/usr/bin/env python3
"""Realism report for one species: lab renders against the reference photos.
  node tools/lab/render.js koivu 8 0,1,2        # renders first (WebGPU)
  python3 tools/lab/report.py koivu [--season summer] [--note "what changed"]
Writes tools/lab/out/<key>/report.json and report.jpg, appends one line to refs/scores.csv, and exits with code 2 when the
model is over its triangle or draw-call budget (refs/budgets.json).

What is measured (photos = the whole-subject photos of that season, cut out of their background by IS-Net; renders = the
lab's specimens, which carry their own see-through background):
  shape    outline numbers per image: height/width, how much of the bounding box and of the convex hull is filled, edge
           raggedness, see-through holes, height of the widest point, centre of mass. For each: where the renders' middle
           value sits in the photos' spread (in-range = inside the photos' 10-90 % band), and whether the renders vary as
           much from one individual to the next as the photos do (spread ratio).
  outline  each render's outline laid over each photo's outline at the same size (best of mirrored / not): overlap (IoU) with
           its 5 closest photos, next to the same number for photo against photo. Real against real is the ceiling.
  colour   colour of the subject's own pixels in Lab: distance of the average colour (dE) and overlap of the hue/chroma
           histogram with the photos', next to photo against photos.
  ai       CLIP ViT-B/32 on the cut-outs over grey: similarity to the photos' centre, whether CLIP names the right species
           among all species of that kind. (A photo-or-render question was tried and dropped: on cut-outs CLIP calls real
           photos renders too.)
The score (0-100) is each part's render value relative to the photo-against-photo value, weighted shape 25, outline 25,
colour 20, ai 30. Photos against themselves score about 100 by construction."""
import os, sys, json, csv, datetime, subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import ConvexHull
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import models
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); REFS = os.path.join(R, 'refs'); OUT = os.path.join(R, 'tools', 'lab', 'out')
SP = json.load(open(os.path.join(REFS, 'species.json'))); BYKEY = {s['key']: s for s in SP['species']}
GREY = (124, 116, 104); WHOLE = {'tree': ['whole'], 'shrub': ['whole'], 'plant': ['whole'], 'bird': ['side']}


# ---------- masks ----------
def sky_mask(rgb):
    """Trees stand in clutter, where a salient-object model only finds the trunk. A tree that stands free against the sky
    can be cut out by colour instead: everything that is not sky, above the line where ground and other greenery fill the
    frame, joined to the middle of the picture."""
    x = rgb.astype(np.int16); r, g, b = x[..., 0], x[..., 1], x[..., 2]; mx = x.max(2); mn = x.min(2)
    sky = ((b >= r - 4) & (b >= g - 12) & (mx > 105)) | ((mn > 185) & (mx - mn < 40))
    sky = ndimage.binary_opening(sky, iterations=1); H, W = sky.shape
    if sky.mean() < .12: return None
    non = ~sky; rowfill = ndimage.uniform_filter1d(non.mean(1), max(3, H // 40))
    full = np.where(rowfill > .82)[0]; full = full[full > H * .45]; gl = full.min() if len(full) else H   # ground line
    if gl < H * .68: return None            # sky must show beside the tree most of the way down, or the outline is not the tree's own
    m = non.copy(); m[gl:] = False; lab, n = ndimage.label(m)
    if n == 0: return None
    cx = slice(int(W * .3), int(W * .7)); cnt = np.bincount(lab[:, cx].ravel(), minlength=n + 1); cnt[0] = 0; k = int(cnt.argmax()); c = lab == k
    ys = np.where(c.any(1))[0]
    if ys.max() < gl - 3 or ys.min() < 2: return None     # must stand on the ground line and not run out of the top
    return c.astype(np.float32)


def photo_mask(path):
    mp = path[:-4] + '.mask.png'
    if os.path.exists(mp): return np.asarray(Image.open(mp), np.float32) / 255
    m = models.cutout(Image.open(path)); Image.fromarray((m * 255).astype(np.uint8)).save(mp); return m


CUTP = {'tree': ['one whole tree with its crown and trunk', 'a bare tree trunk or a piece of bark', 'a twig with leaves', 'a group of several trees or a hedge', 'a sign, a label, a hand, a building or another object', 'a patch of grass or ground'],
        'bird': ['one whole bird', 'a group of birds', 'the head of a bird', 'a stone, a post, a sign or another object'],
        'plant': ['one whole plant or a clump of plants', 'a single leaf', 'a sign, a label, a hand or another object']}
CUTP['shrub'] = ['one whole bush'] + CUTP['tree'][1:]


POSE = None   # the species' lab.pose ('swim', 'fly'); set by fetch.py and by main()


def subject_mask(path, kind):
    """the photo's subject as a boolean mask, or None when no clean whole subject can be cut out. Tries IS-Net and, for
    trees and bushes, the sky method; CLIP then has to read the cut-out as the whole subject. Result cached beside the photo."""
    mp = path[:-4] + '.mask.png'
    if os.path.exists(mp): m = np.asarray(Image.open(mp)); return (m > 127) if m.max() > 0 else None
    rgb = np.asarray(Image.open(path).convert('RGB')); cand = [clean(models.cutout(Image.fromarray(rgb)))]
    if kind in ('tree', 'shrub'):
        sm = sky_mask(rgb); cand.append(clean(sm) if sm is not None else None)
    best = None; bp = -1
    for i, c in enumerate(cand):
        if c is None: continue
        pr = models.zero_shot(models.embed_images([cutimg(rgb, c)]), CUTP[kind])[0]
        ok = pr.argmax() == 0 or (i == 1 and pr.argmax() in (0, 2, 3))   # a sky cut-out of a free-standing tree may read as 'several trees'
        if kind == 'bird':   # CLIP files most cut-outs of dark birds under 'head', so for birds it only vetoes objects and groups; the photo's view label and the shape test below do the rest
            ok = pr[3] < .25 and pr[1] < .3
        if ok and kind == 'bird':
            # a bird cut out together with its perch (post, fence, bicycle rack) or with spread wings is no outline reference: a standing
            # bird alone is a compact blob (fills most of its convex hull) and not much taller than long
            ys, xs = np.nonzero(c); hh = ys.max() - ys.min() + 1; ww = xs.max() - xs.min() + 1
            from scipy.spatial import ConvexHull
            pts = np.stack([xs, ys], 1)[::max(1, len(xs) // 4000)]; hull = ConvexHull(pts).volume
            ok = c.sum() / max(hull, 1) > .52 and .3 < hh / ww < 1.45 if POSE != 'fly' else c.sum() / max(hull, 1) > .18   # flying birds: spread wings wanted
        if ok and pr[0] + i > bp: best, bp = c, float(pr[0]) + i
    Image.fromarray(((best if best is not None else np.zeros(rgb.shape[:2], bool)) * 255).astype(np.uint8)).save(mp)
    return best


def clean(m):
    """largest connected piece of the mask; None when the cut-out is not a usable whole subject"""
    b = m > .5; lab, n = ndimage.label(b)
    if n == 0: return None
    sizes = ndimage.sum(b, lab, range(1, n + 1)); k = int(np.argmax(sizes)) + 1; c = lab == k
    H, W = c.shape; fr = c.sum() / (H * W)
    if fr < .02 or fr > .8 or sizes[k - 1] < .7 * b.sum(): return None
    edge = [c[0].mean(), c[-1].mean(), c[:, 0].mean(), c[:, -1].mean()]
    if sum(e > .25 for e in edge) >= 2 or max(edge[0], edge[2], edge[3]) > .6: return None   # subject runs out of the frame
    return c


def bbox(c):
    ys, xs = np.where(c); return ys.min(), ys.max() + 1, xs.min(), xs.max() + 1


def shape_stats(c):
    y0, y1, x0, x1 = bbox(c); c = c[y0:y1, x0:x1]; h, w = c.shape; area = c.sum()
    er = ndimage.binary_erosion(c); edge = c & ~er; ys, xs = np.where(edge)
    try: hull = ConvexHull(np.c_[xs, ys]); harea, hper = hull.volume, hull.area
    except Exception: harea, hper = area, edge.sum()
    filled = ndimage.binary_fill_holes(c); rows = c.sum(1) / h; yy = (np.arange(h) + .5) / h
    prof = np.array([rows[int(i * h / 16):max(int(i * h / 16) + 1, int((i + 1) * h / 16))].mean() for i in range(16)])
    return {'aspect': h / w, 'box_fill': area / (h * w), 'hull_fill': min(1, area / max(harea, 1)), 'ragged': edge.sum() / max(hper, 1),
            'holes': 1 - area / filled.sum(), 'widest_at': 1 - yy[int(np.argmax(ndimage.uniform_filter1d(rows, max(1, h // 12))))],
            'mass_at': 1 - float((yy * rows).sum() / rows.sum()), 'top_width': float(prof[:4].mean() / max(prof.max(), 1e-6)),
            'base_width': float(prof[-4:].mean() / max(prof.max(), 1e-6))}, prof


def norm_mask(c, S=64):
    y0, y1, x0, x1 = bbox(c); c = c[y0:y1, x0:x1]; h, w = c.shape; s = S / max(h, w)
    im = Image.fromarray((c * 255).astype(np.uint8)).resize((max(1, round(w * s)), max(1, round(h * s))), Image.BILINEAR)
    o = Image.new('L', (S, S), 0); o.paste(im, ((S - im.size[0]) // 2, S - im.size[1])); return np.asarray(o) > 127


def iou(a, b): return (a & b).sum() / max((a | b).sum(), 1)


def iou2(a, b): return max(iou(a, b), iou(a[:, ::-1], b))


# ---------- colour ----------
def rgb2lab(rgb):
    x = rgb.astype(np.float32) / 255; x = np.where(x > .04045, ((x + .055) / 1.055) ** 2.4, x / 12.92)
    M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]], np.float32); xyz = x @ M.T / np.array([.9505, 1, 1.089], np.float32)
    f = np.where(xyz > .008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116); return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)


def colour(rgb, c):
    px = rgb[ndimage.binary_erosion(c, iterations=2)]
    if len(px) < 50: px = rgb[c]
    if len(px) > 20000: px = px[np.random.default_rng(0).choice(len(px), 20000, replace=False)]
    lab = rgb2lab(px); h, _, _ = np.histogram2d(lab[:, 1], lab[:, 2], bins=16, range=[[-60, 60], [-60, 60]])
    return lab.mean(0), h / h.sum()


# ---------- loading ----------
def cutimg(rgb, c, S=256):
    y0, y1, x0, x1 = bbox(c); im = Image.fromarray(rgb[y0:y1, x0:x1]); a = Image.fromarray((c[y0:y1, x0:x1] * 255).astype(np.uint8))
    s = S * .92 / max(im.size); im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.BICUBIC); a = a.resize(im.size, Image.BILINEAR)
    o = Image.new('RGB', (S, S), GREY); o.paste(im, ((S - im.size[0]) // 2, (S - im.size[1]) // 2), a); return o


def load_photos(key, season, kind):
    M = json.load(open(os.path.join(REFS, key + '.json'))); P = [p for p in M['seasons'].get(season, []) if p.get('usable')]; out = []
    for p in P:
        f = os.path.join(REFS, 'cache', key, season, '%d.jpg' % p['id'])
        if not os.path.exists(f): continue
        c = subject_mask(f, kind)
        if c is None: continue
        out.append({'id': p['id'], 'rgb': np.asarray(Image.open(f).convert('RGB')), 'mask': c, 'credit': p['credit']})
    return out, len(P)


def load_renders(key, lod=0):
    J = json.load(open(os.path.join(OUT, key, 'renders.json'))); out = []
    for r in J['renders']:
        if r['lod'] != lod: continue
        a = np.asarray(Image.open(os.path.join(OUT, key, r['file'])).convert('RGBA')); c = a[..., 3] > 127
        if c.sum() < 30: continue
        out.append({'id': r['file'], 'rgb': np.ascontiguousarray(a[..., :3]), 'mask': c, 'meta': r})
    return out, J


def crown_only(c):
    """trees: photos lose the lower trunk behind undergrowth, so bare-trunk rows are dropped from photos and renders alike"""
    w = c.sum(1); mx = w.max(); ys = np.where(w > 0)[0]; y = ys.max()
    while y > ys.min() and w[y] < .15 * mx: y -= 1
    c = c.copy(); c[y + 1:] = False; return c


def measure(items, kind):
    for it in items:
        if kind == 'tree': it['mask'] = crown_only(it['mask'])
        it['stats'], it['prof'] = shape_stats(it['mask']); it['nm'] = norm_mask(it['mask']); it['lab'], it['hist'] = colour(it['rgb'], it['mask']); it['cut'] = cutimg(it['rgb'], it['mask'])
    E = models.embed_images([it['cut'] for it in items])
    for it, e in zip(items, E): it['emb'] = e


def top_mean(v, k=5): v = np.sort(np.asarray(v))[::-1]; return float(v[:k].mean())


def compare(Rn, Ph, s):
    kind = s['kind']; rep = {}
    # shape
    sh = {}; inr = []; spread = []
    for k in Ph[0]['stats']:
        p = np.array([x['stats'][k] for x in Ph]); r = np.array([x['stats'][k] for x in Rn]); lo, hi = np.percentile(p, [10, 90]); sd = max((hi - lo) / 2.56, 1e-6)
        sh[k] = {'photos': round(float(np.median(p)), 3), 'p10': round(float(lo), 3), 'p90': round(float(hi), 3), 'renders': round(float(np.median(r)), 3),
                 'z': round(float((np.median(r) - np.median(p)) / sd), 2), 'in_range': round(float(((r >= lo) & (r <= hi)).mean()), 2),
                 'spread_ratio': round(float(r.std() / max(p.std(), 1e-6)), 2)}
        inr.append(sh[k]['in_range']); spread.append(min(1.5, sh[k]['spread_ratio']))
    rep['shape'] = {'stats': sh, 'in_range': round(float(np.mean(inr)), 2), 'spread_ratio': round(float(np.mean(spread)), 2)}
    # outline
    rp = np.mean([top_mean([iou2(r['nm'], p['nm']) for p in Ph]) for r in Rn]); pp = np.mean([top_mean([iou2(a['nm'], b['nm']) for b in Ph if b is not a]) for a in Ph])
    rep['outline'] = {'render_vs_photos': round(float(rp), 3), 'photo_vs_photos': round(float(pp), 3)}
    # colour
    pl = np.array([p['lab'] for p in Ph]); rl = np.array([r['lab'] for r in Rn]); de = float(np.linalg.norm(np.median(rl, 0) - np.median(pl, 0)))
    pde = float(np.median([np.linalg.norm(p - np.median(pl, 0)) for p in pl])); pool = np.mean([p['hist'] for p in Ph], 0)
    hr = float(np.mean([np.minimum(r['hist'], pool).sum() for r in Rn]))
    hp = float(np.mean([np.minimum(a['hist'], np.mean([b['hist'] for b in Ph if b is not a], 0)).sum() for a in Ph]))
    rep['colour'] = {'render_lab': [round(float(v), 1) for v in np.median(rl, 0)], 'photo_lab': [round(float(v), 1) for v in np.median(pl, 0)], 'dE': round(de, 1), 'photo_dE': round(pde, 1),
                     'hist_render': round(hr, 3), 'hist_photo': round(hp, 3), 'lightness_spread_ratio': round(float(rl[:, 0].std() / max(pl[:, 0].std(), 1e-6)), 2)}
    # ai
    PE = np.array([p['emb'] for p in Ph]); RE = np.array([r['emb'] for r in Rn]); cen = PE.mean(0); cen /= np.linalg.norm(cen)
    loo = []
    for i in range(len(PE)):
        c = np.delete(PE, i, 0).mean(0); loo.append(float(PE[i] @ c / np.linalg.norm(c)))
    same = [x for x in SP['species'] if x['kind'] == kind or (kind in ('tree', 'shrub') and x['kind'] in ('tree', 'shrub'))]; names = list(dict.fromkeys(x['en'] for x in same))
    T = ['a photo of a %s' % n for n in names]; ix = names.index(s['en']); zr = models.zero_shot(RE, T); zp = models.zero_shot(PE, T)
    real = ['a photograph of a real %s' % s['en'], 'a computer-generated 3D render of a %s' % s['en']]; qr = models.zero_shot(RE, real)[:, 0]; qp = models.zero_shot(PE, real)[:, 0]
    guess = names[int(zr.mean(0).argmax())]
    rep['ai'] = {'sim_render': round(float((RE @ cen).mean()), 3), 'sim_photo': round(float(np.mean(loo)), 3), 'species_render': round(float(zr[:, ix].mean()), 2), 'species_photo': round(float(zp[:, ix].mean()), 2),
                 'render_read_as': guess, 'photo_like_render': round(float(qr.mean()), 2), 'photo_like_photo': round(float(qp.mean()), 2)}
    q = lambda a, b: float(np.clip(a / max(b, 1e-6), 0, 1))
    simq = float(np.clip((rep['ai']['sim_render'] - .5) / max(rep['ai']['sim_photo'] - .5, 1e-6), 0, 1))
    parts = {'shape': rep['shape']['in_range'], 'outline': q(rp, pp), 'colour': .5 * q(hr, hp) + .5 * float(np.clip(1 - (de - pde) / 30, 0, 1)),
             'ai': .65 * simq + .35 * q(rep['ai']['species_render'], rep['ai']['species_photo'])}
    rep['parts'] = {k: round(100 * v) for k, v in parts.items()}; rep['score'] = round(25 * parts['shape'] + 25 * parts['outline'] + 20 * parts['colour'] + 30 * parts['ai'])
    return rep


def budget(key, J):
    B = json.load(open(os.path.join(REFS, 'budgets.json'))).get(key); used = {}
    for r in J['renders']:
        n = ['near', 'mid', 'far'][r['lod']]; used[n] = max(used.get(n, 0), r['tris']); used['draws_' + n] = max(used.get('draws_' + n, 0), r['draws'])
    over = [] if not B else ['%s %d > %d' % (k, used[k], B[k]) for k in B if k in used and used[k] > B[k]]
    return {'used': used, 'budget': B, 'over': over}


def sheet(key, s, season, Ph, Rn, rep, bud, path, note):
    n = 8; T = 150; W = n * T + 20; H = 2 * T + 420; im = Image.new('RGB', (W, H), (250, 250, 248)); d = ImageDraw.Draw(im)
    d.text((10, 6), '%s / %s (%s)   season: %s   score %d / 100   %s' % (s['fi'], s['en'], s['sci'], season, rep['score'], note or ''), fill=(0, 0, 0))
    d.text((10, 24), 'reference photos (cut out, %d usable whole views)' % len(Ph), fill=(60, 60, 60))
    for i, p in enumerate(Ph[:n]): im.paste(p['cut'].resize((T, T)), (10 + i * T, 40))
    d.text((10, 44 + T), 'lab renders, WebGPU (%d individuals)' % len(Rn), fill=(60, 60, 60))
    for i, r in enumerate(Rn[:n]): im.paste(r['cut'].resize((T, T)), (10 + i * T, 60 + T))
    y = 70 + 2 * T; L = []
    L.append('PARTS  shape %(shape)d   outline %(outline)d   colour %(colour)d   ai %(ai)d   (photos against photos = 100)' % rep['parts'])
    o = rep['outline']; c = rep['colour']; a = rep['ai']
    L.append('outline overlap: render vs photos %.2f, photo vs photos %.2f' % (o['render_vs_photos'], o['photo_vs_photos']))
    L.append('colour: render Lab %s, photos Lab %s, dE %.1f (photos differ by %.1f); hue overlap %.2f vs %.2f; lightness spread x%.2f' % (c['render_lab'], c['photo_lab'], c['dE'], c['photo_dE'], c['hist_render'], c['hist_photo'], c['lightness_spread_ratio']))
    L.append('CLIP: similarity %.3f (photos %.3f); named as this species %.0f%% (photos %.0f%%), read as "%s"' % (a['sim_render'], a['sim_photo'], 100 * a['species_render'], 100 * a['species_photo'], a['render_read_as']))
    L.append('shape (render middle value | photos 10%-middle-90% | individuals in range | variety vs photos):')
    for k, v in rep['shape']['stats'].items(): L.append('   %-11s %6.2f | %5.2f  %5.2f  %5.2f | %3.0f%% | x%.2f %s' % (k, v['renders'], v['p10'], v['photos'], v['p90'], 100 * v['in_range'], v['spread_ratio'], '' if abs(v['z']) < 1.3 else ('  <-- too high' if v['z'] > 0 else '  <-- too low')))
    u = bud['used']; L.append('triangles near/mid/far: %s / %s / %s   draw calls: %s   budget: %s   %s' % (u.get('near', '-'), u.get('mid', '-'), u.get('far', '-'), u.get('draws_near', '-'), json.dumps(bud['budget']) if bud['budget'] else 'none set', 'OVER BUDGET: ' + '; '.join(bud['over']) if bud['over'] else 'within budget'))
    for i, t in enumerate(L): d.text((10, y + i * 17), t, fill=(160, 0, 0) if 'OVER' in t else (0, 0, 0))
    im.save(path, quality=90)


if __name__ == '__main__':
    a = sys.argv[1:]; key = a[0]; s = BYKEY[key]; season = a[a.index('--season') + 1] if '--season' in a else 'summer'; note = a[a.index('--note') + 1] if '--note' in a else ''
    POSE = s.get('lab', {}).get('pose')
    Ph, nwhole = load_photos(key, season, s['kind']); Rn, J = load_renders(key)
    if len(Ph) < 4: print('only %d usable whole-subject photos of %d for %s %s: fetch more' % (len(Ph), nwhole, key, season)); sys.exit(1)
    measure(Ph, s['kind']); measure(Rn, s['kind']); rep = compare(Rn, Ph, s); bud = budget(key, J); rep.update({'key': key, 'season': season, 'photos_used': len(Ph), 'photos_whole': nwhole, 'renders': len(Rn), 'budget': bud, 'note': note})
    if '--self' in a:   # sanity check: half of the photos scored against the other half
        h = len(Ph) // 2; print('photos vs photos score:', compare(Ph[:h], Ph[h:], s)['score'], compare(Ph[h:], Ph[:h], s)['score'])
    os.makedirs(os.path.join(OUT, key), exist_ok=True); json.dump(rep, open(os.path.join(OUT, key, 'report.json'), 'w'), indent=1)
    sheet(key, s, season, Ph, Rn, rep, bud, os.path.join(OUT, key, 'report.jpg'), note)
    ver = 'v0.%d' % (int(subprocess.run(['git', '-C', R, 'rev-list', '--count', 'HEAD'], capture_output=True, text=True).stdout.strip() or 0) + 1)
    f = os.path.join(REFS, 'scores.csv'); new = not os.path.exists(f); u = bud['used']
    with open(f, 'a', newline='') as fh:
        w = csv.writer(fh)
        if new: w.writerow(['date', 'version', 'species', 'season', 'score', 'shape', 'outline', 'colour', 'ai', 'photos', 'tris_near', 'tris_mid', 'tris_far', 'draws', 'note'])
        w.writerow([datetime.date.today().isoformat(), ver, key, season, rep['score'], *[rep['parts'][k] for k in ('shape', 'outline', 'colour', 'ai')], len(Ph), u.get('near', ''), u.get('mid', ''), u.get('far', ''), u.get('draws_near', ''), note])
    print('%s %s: score %d %s; %d photos; %s' % (key, season, rep['score'], rep['parts'], len(Ph), 'OVER BUDGET ' + '; '.join(bud['over']) if bud['over'] else 'within budget'))
    sys.exit(2 if bud['over'] else 0)
