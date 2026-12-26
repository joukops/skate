#!/usr/bin/env python3
"""Reference library: credited photos per species per season, from iNaturalist (research grade, Creative Commons).
  python3 tools/lab/fetch.py koivu bhgul            # build/refresh refs/<key>.json and download the photos
  python3 tools/lab/fetch.py --all --missing        # every species in refs/species.json that has no manifest yet
  python3 tools/lab/fetch.py --download koivu       # only (re)download the photos a manifest lists
What is kept where:
  refs/species.json     the species list (key, names, seasons that matter, how the lab builds the model)
  refs/<key>.json       the manifest: for each season up to 50 photos with URL, licence, credit, date, place, view label;
                        'usable' marks whole-subject photos whose cut-out passed the checks (the report measures those).
                        About 30 of the 50 are whole-subject views picked from a pool of ~600, the rest close-ups.
  refs/cache/<key>/<season>/<photo id>.jpg   the photos themselves (500 px), NOT in git; any session re-creates them
                        with --download, so every session works from the same set.
Photos are reference only and are never shipped with the game. Nearest places first: Finland, then the Nordic and Baltic
countries (same seasons), then the rest of northern Europe (flagged 'wide': the season there runs earlier or later).
View labels come from CLIP (tools/lab/models.py), so the report can pick whole-subject photos for outlines and close-ups
for texture and colour."""
import os, sys, json, time, shutil, urllib.request, urllib.parse, collections, concurrent.futures
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import models, report
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); REFS = os.path.join(R, 'refs'); CACHE = os.path.join(REFS, 'cache')
SP = json.load(open(os.path.join(REFS, 'species.json')))
UA = {'User-Agent': 'species-reference-fetch/1.0 (python urllib)'}
TIERS = [('finland', {'place_id': 7020}), ('nordic', {'swlat': 54.5, 'swlng': 4, 'nelat': 71, 'nelng': 32}), ('wide', {'swlat': 48, 'swlng': -11, 'nelat': 72, 'nelng': 45})]
LIC = 'cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa'
VIEWS = {
 'tree': [('whole', 'a photo of one whole tree standing alone, seen from far away, with its full crown and trunk'), ('stand', 'a photo of a forest or a landscape with many trees'),
          ('crown', 'a photo looking up into the branches and crown of a tree'), ('leaf', 'a close-up photo of leaves or needles on a twig'),
          ('bark', 'a close-up photo of tree bark or a trunk'), ('flower', 'a close-up photo of flowers, catkins, cones, berries or fruit on a tree'),
          ('young', 'a photo of a small seedling or sapling on the ground'), ('other', 'a photo of a hand holding a leaf, or a leaf on the ground')],
 'plant': [('whole', 'a photo of a whole plant or a clump of plants from a few metres away'), ('stand', 'a photo of a wide landscape with vegetation'),
           ('leaf', 'a close-up photo of a single leaf or frond'), ('flower', 'a close-up photo of a flower, seed head or fruit'), ('other', 'a photo of a hand holding a plant part')],
 'bird': [('side', 'a photo of a bird standing or perched, the whole bird seen from the side'), ('swim', 'a photo of a bird swimming on water'),
          ('fly', 'a photo of a bird flying with spread wings'), ('flock', 'a photo of many birds, a flock, or small distant birds'),
          ('head', 'a close-up portrait photo of the head of a bird'), ('chick', 'a photo of a chick or a downy young bird'), ('nest', 'a photo of a nest with eggs'),
          ('other', 'a photo of a dead bird, a feather or footprints')]}
VIEWS['shrub'] = [('whole', 'a photo of one whole bush or shrub seen from a few metres away')] + VIEWS['tree'][1:]
WANT = {'tree': ['whole', 'whole', 'whole', 'crown', 'leaf', 'bark', 'flower', 'stand'], 'shrub': ['whole', 'whole', 'whole', 'leaf', 'flower', 'crown', 'stand'],
        'plant': ['whole', 'whole', 'leaf', 'flower', 'stand'], 'bird': ['side', 'side', 'side', 'swim', 'fly', 'head', 'flock', 'chick']}


def get(url, tries=4):
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(2 + 3 * k)


def api(path, **q):
    time.sleep(1.1)   # iNaturalist asks for at most ~60 requests a minute
    return json.loads(get('https://api.inaturalist.org/v1/' + path + '?' + urllib.parse.urlencode(q)))


def taxon(s):
    if s.get('taxon'): return s['taxon']
    r = api('taxa', q=s['sci'], rank='species,genus', per_page=5)['results']
    r = [t for t in r if t['name'].lower() == s['sci'].lower()] or r
    return r[0]['id']


def candidates(tid, months, pool):
    """a wide pool of photo records (no downloads yet), nearest region first"""
    out = []; seen = set(); per = collections.Counter()
    for tier, where in TIERS:
        for page in range(1, 9):
            r = api('observations', taxon_id=tid, quality_grade='research', photo_license=LIC, month=','.join(map(str, months)), per_page=200, page=page,
                    order_by='votes', photos='true', **where)
            for o in r['results']:
                if o['id'] in seen: continue
                seen.add(o['id']); u = (o.get('user') or {}).get('login', '?')
                if per[u] >= 12: continue
                for ph in o.get('photos', [])[:3]:
                    if not ph.get('license_code') or 'open-data' not in (ph.get('url') or ''): continue
                    per[u] += 1
                    out.append({'id': ph['id'], 'url': ph['url'].replace('/square.', '/medium.'), 'licence': ph['license_code'], 'credit': ph.get('attribution', ''),
                                'obs': o['id'], 'date': o.get('observed_on'), 'place': o.get('place_guess'), 'region': tier})
            if len(r['results']) < 200 or len(out) >= pool: break
        if len(out) >= pool: break
    return out[:pool]


def fetch_many(P, d, size):
    """download in parallel; returns the records whose file is there"""
    os.makedirs(d, exist_ok=True)
    def one(p):
        f = os.path.join(d, '%d.jpg' % p['id'])
        if os.path.exists(f) and os.path.getsize(f) > 1500: return p
        try: open(f, 'wb').write(get(p['url'].replace('/medium.', '/%s.' % size), tries=2)); return p
        except Exception: return None
    with concurrent.futures.ThreadPoolExecutor(8) as ex: return [p for p in ex.map(one, P) if p]


def download(key, season, P): return fetch_many(P, os.path.join(CACHE, key, season), 'medium')


def label(d, kind, P):
    ims = []; keep = []
    for p in P:
        try: ims.append(models.pad_square(Image.open(os.path.join(d, '%d.jpg' % p['id'])))); keep.append(p)
        except Exception: pass
    if not keep: return []
    pr = models.zero_shot(models.embed_images(ims), [v[1] for v in VIEWS[kind]])
    for p, row in zip(keep, pr):
        i = int(row.argmax()); p['view'] = VIEWS[kind][i][0]; p['view_p'] = round(float(row[i]), 2); p['_w'] = float(row[0]); p['_pv'] = {v[0]: float(x) for v, x in zip(VIEWS[kind], row)}
    return keep


def usable(key, season, kind, p):
    """a whole-subject photo is usable for outline checks when IS-Net cuts out one subject that lies inside the frame
    and CLIP still reads the cut-out as the whole subject (not a trunk, a twig in a hand, a label)"""
    return report.subject_mask(os.path.join(CACHE, key, season, '%d.jpg' % p['id']), kind) is not None


# ---------- quality screening (Jouko 2026-12-25: only good photos may shape a model) ----------
QP = ['a sharp, well lit wildlife photo of a bird in full side view', 'a blurry, out of focus or grainy photo of a bird', 'a photo of a bird partly hidden behind branches, leaves or grass',
      'a photo of a bird seen from the front or from behind', 'a dark silhouette of a bird against a bright sky', 'a photo of a stuffed, dead or caged bird', 'a drawing, a screenshot or a photo of a camera display']


def laplace_sharp(g, m=None):
    """fine detail inside the subject, relative to its own contrast (a soft or upscaled photo scores low at the same exposure)"""
    from scipy import ndimage
    L = ndimage.laplace(ndimage.gaussian_filter(g, .7)); w = m if m is not None and m.sum() > 200 else np.ones(g.shape, bool)
    if m is not None and m.sum() > 200: w = ndimage.binary_erosion(m, iterations=2); w = w if w.sum() > 200 else m
    return float(L[w].std() / (g[w].std() + 12))


def screen(path, mask=None):
    """quality of one photo: q in 0..1 and the reason when it must not be used. Sharpness on the bird itself, its size in pixels, exposure
    (clipped highlights, crushed shadows), and how CLIP reads the picture (clear side view against blur, cover, silhouette, captive)."""
    im = Image.open(path).convert('RGB'); g = np.asarray(im.convert('L'), np.float32); m = mask if mask is not None else None; w = m if m is not None else np.ones(g.shape, bool)
    sh = laplace_sharp(g, m); px = float(np.sqrt(w.sum())); v = g[w]; clip = float((v > 251).mean()); crush = float((v < 6).mean()); pr = models.zero_shot(models.embed_images([models.pad_square(im)]), QP)[0]
    q = min(1, sh / .30) * .4 + min(1, px / 170) * .25 + float(pr[0]) * .35 - min(.3, clip * 2) - min(.2, max(0, crush - .35))
    why = 'soft' if sh < .09 else 'small' if m is not None and px < 70 else 'overexposed' if clip > .14 else 'silhouette' if pr[4] > .45 else 'captive' if pr[5] + pr[6] > .5 else 'hidden' if pr[2] > .6 else 'blurry' if pr[1] > .8 else None
    if m is not None and why is None and q < .3: why = 'low quality'
    return round(max(0, q), 3), why


def build(s, only=None, n=None, pool=None):
    key = s['key']; kind = s['kind']; pool = pool or (1600 if kind in ('tree', 'shrub') else 420); n = n or SP['per_season']; mf = os.path.join(REFS, key + '.json')
    M = json.load(open(mf)) if os.path.exists(mf) else {'key': key, 'sci': s['sci'], 'seasons': {}}
    M['taxon'] = tid = M.get('taxon') or taxon(s); M['source'] = 'iNaturalist research-grade observations, Creative Commons photos; reference only, not shipped'
    for season in s['seasons']:
        if only and season != only: continue
        tmp = os.path.join(CACHE, key, season, 'pool'); C = candidates(tid, SP['seasons'][season], pool); C = fetch_many(C, tmp, 'small'); C = label(tmp, kind, C)
        # whole-subject candidates: every photo that reads at least partly as the whole subject, best first (the top label alone
        # leaves too few for dark birds, which CLIP often files under other views)
        pose = s.get('lab', {}).get('pose') or VIEWS[kind][0][0]   # birds only seen swimming (or only flying) in the game are compared with photos of swimming (flying) birds: lab.pose 'swim' / 'fly'
        report.POSE = pose
        if pose != VIEWS[kind][0][0]:
            for p in C: p['_w'] = p['_pv'][pose]
        whole = sorted([p for p in C if p['view'] == pose or p['_w'] > .15], key=lambda p: -p['_w'])[:240 if kind != 'bird' else 150]; P = []; nw = int(n * .6); rej = collections.Counter()
        for i in range(0, len(whole), 16):   # whole-subject photos: the best-looking first, kept only when the cut-out works
            for p in download(key, season, whole[i:i + 16]):
                if kind != 'bird':
                    if len(P) < nw and usable(key, season, kind, p): p['usable'] = True; P.append(p)
                    continue
                f = os.path.join(CACHE, key, season, '%d.jpg' % p['id']); why = screen(f)[1]   # cheap look first: no cut-out for a photo that fails already
                if why: rej[why] += 1; continue
                m = report.subject_mask(f, kind)
                if m is None: rej['no clean cut-out'] += 1; continue
                p['q'], why = screen(f, m)
                if why: rej[why] += 1; continue
                p['usable'] = True; P.append(p)
            if len(P) >= (nw if kind != 'bird' else int(nw * 1.35)): break   # birds: a third more than needed, then the best by quality
        if kind == 'bird': P = sorted(P, key=lambda p: -p['q'])[:nw]
        got = {p['id'] for p in P}; rest = choose(kind, [p for p in C if p['view'] not in ((pose, 'other') if kind != 'bird' else ('other', 'nest', 'chick')) and p['id'] not in got], (n - len(P)) * (2 if kind == 'bird' else 1)); rest = download(key, season, rest)
        if kind == 'bird':   # the close-ups are screened too
            ok = []
            for p in rest:
                p['q'], why = screen(os.path.join(CACHE, key, season, '%d.jpg' % p['id']))
                if why in ('soft', 'blurry', 'captive', 'silhouette'): rej[why] += 1
                else: ok.append(p)
            rest = ok[:n - len(P)]; M.setdefault('screened', {})[season] = dict(rej)
        P += rest
        for p in P: p.pop('_w', None); p.pop('_pv', None)
        P.sort(key=lambda p: (not p.get('usable'), -p.get('q', 0), p['view'], -p['view_p']))
        keep = {'%d.jpg' % p['id'] for p in P} | {'%d.mask.png' % p['id'] for p in P}; d = os.path.join(CACHE, key, season)
        for f in os.listdir(d):
            if f not in keep and os.path.isfile(os.path.join(d, f)): os.remove(os.path.join(d, f))
        shutil.rmtree(tmp, ignore_errors=True)
        M['seasons'][season] = P
        print('%s %s: %d photos from a pool of %d (%d usable whole views; %s)' % (key, season, len(P), len(C), sum(1 for p in P if p.get('usable')),
              ', '.join('%s %d' % kv for kv in collections.Counter(p['view'] for p in P).most_common()) + ('; screened out: ' + ', '.join('%s %d' % kv for kv in rej.most_common()) if rej else '')), flush=True)
        json.dump(M, open(mf, 'w'), ensure_ascii=False, indent=1)
    return M


def choose(kind, P, n):
    by = collections.defaultdict(list)
    for p in sorted(P, key=lambda p: -p['view_p']): by[p['view']].append(p)
    out = []
    while len(out) < n and any(by.values()):
        for v in list(by):
            if by[v] and len(out) < n: out.append(by[v].pop(0))
    return out


if __name__ == '__main__':
    a = sys.argv[1:]; S = {s['key']: s for s in SP['species']}
    season = a[a.index('--season') + 1] if '--season' in a else None
    keys = [k for k in a if k in S]
    if '--all' in a: keys = [k for k in S if not ('--missing' in a and os.path.exists(os.path.join(REFS, k + '.json')))]
    for k in keys:
        if '--download' in a:
            M = json.load(open(os.path.join(REFS, k + '.json')))
            for se, P in M['seasons'].items(): print(k, se, len(download(k, se, P)))
        else: build(S[k], season)
