#!/usr/bin/env python3
"""The reference photo beside the lab views of nbshot.js, trimmed: python3 tools/lab/nbsheet.py out.jpg KEY[:sex] ..."""
import sys, os, json
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import nbspecs
H = int(os.environ.get('H', 420)); V = os.environ.get('VIEWS', 'side,front,back,head').split(','); tag = os.environ.get('TAG', ''); rows = []
for a in sys.argv[2:]:
    k, _, s = a.partition(':'); s = s or 'M'; n = {**nbspecs.S, **nbspecs.O, **nbspecs.R}[k]['photo']; b = json.load(open('/tmp/lab/tr/%s.json' % n))['box']; im = Image.open('/tmp/lab/tr/%s.rgb.png' % n).convert('RGB').crop(b); C = [im]
    for v in V:
        q = Image.open('/tmp/lab/nb/%s_%s%s_%s.png' % (k, s, tag, v)); q = q.crop(q.getchannel('A').point(lambda t: 255 * (t > 40)).getbbox()); o = Image.new('RGB', q.size, (150, 154, 158)); o.paste(q, (0, 0), q); C.append(o)
    C = [c.resize((max(1, round(c.width * H / c.height)), H), Image.LANCZOS) if c.width * H / c.height < 700 else c.resize((700, max(1, round(c.height * 700 / c.width))), Image.LANCZOS) for c in C]
    r = Image.new('RGB', (sum(c.width + 6 for c in C), H), (150, 154, 158)); x = 0
    for c in C: r.paste(c, (x, (H - c.height) // 2)); x += c.width + 6
    ImageDraw.Draw(r).text((4, 4), a, fill=(255, 255, 0)); rows.append(r)
o = Image.new('RGB', (max(r.width for r in rows), sum(r.height + 6 for r in rows)), (90, 90, 90)); y = 0
for r in rows: o.paste(r, (0, y)); y += r.height + 6
o.save(sys.argv[1], quality=90); print(o.size)
