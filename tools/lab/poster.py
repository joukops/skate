#!/usr/bin/env python3
"""Bird poster (A1 portrait): python3 tools/lab/poster.py OUT_BASENAME [renders_dir]  -> OUT.jpg and OUT.pdf
Lays out the pictures made by poster.js. Every bird with a render gets a cell, so new species join by adding them to ORDER
(birds missing from ORDER come last)."""
import glob, json, os, subprocess, sys, tempfile
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__)); out = os.path.abspath(sys.argv[1]); src = sys.argv[2] if len(sys.argv) > 2 else os.path.join(R, 'out/poster')
ORDER = '''swan cangoo gragoo bargoo mallar teal tufduc goldeneye eider goosan rebmer grebe coot cormor greher bhgul comgul hergul lbbgul gbbgul comter caster
 oyster redsha comsan rinplo rocpig woopig grswoo hoocro jackda magpie jay starli blackb fieldf redwin robin wheate piefly whiwag gretit blutit houspa chaffi
 grefin goldfi bullfi barswa comswi'''.split()
MALE = set('eider goosan rebmer goldeneye tufduc mallar teal blackb houspa wheate piefly chaffi grefin bullfi grswoo'.split())
J = {os.path.basename(f)[:-5]: json.load(open(f)) for f in glob.glob(os.path.join(src, '*.json'))}
SP = {s['key']: s for s in json.load(open(os.path.join(R, '../../refs/species.json')))['species'] if s['key'] in J}
keys = sorted(SP, key=lambda k: ORDER.index(k) if k in ORDER else 999)
W, H, M = 2480, 3508, 60; cols = 3 if len(keys) < 30 else 4; rows = -(-(len(keys) + 1) // cols)
cw, ch = (W - 2 * M) / cols, (H - 2 * M) / rows; bw, bh, gap = cw - 36, ch - 84, 22
tmp = tempfile.mkdtemp(); cells = []
for k in keys:
    ims = []
    for n, mpp in zip(('side', '45', '45up'), J[k]['mpp']):
        a = Image.open(f'{src}/{k}_{n}.png'); ims.append((a.crop(a.getbbox()), mpp))
    wm = sum(a.width * m for a, m in ims); hm = max(a.height * m for a, m in ims); f = min((bw - 2 * gap) / wm, bh / hm)   # one scale for all three views
    h = '<div class="w">'
    for i, (a, m) in enumerate(ims):
        w2, h2 = round(a.width * m * f * 2), round(a.height * m * f * 2); a.resize((w2, h2), Image.LANCZOS).save(f'{tmp}/{k}{i}.png'); h += f'<img src="{k}{i}.png" style="width:{w2/2}px">' + ('</div>' if i == 1 else '')
    s = SP[k]; pose = J[k]['pose']
    cells.append(f'<div class="c {pose}"><div class="b">{h}</div><div class="n"><b>{s["fi"].capitalize()}</b><span>{s["en"][0].upper()+s["en"][1:]}{", male" if k in MALE else ""}</span><i>{s["sci"]}</i></div></div>')
html = f'''<!DOCTYPE html><meta charset="utf-8"><style>@page{{margin:0}}*{{box-sizing:border-box;margin:0}}
body{{width:{W}px;height:{H}px;padding:{M}px;background:#bccace;color:#14262e;font-family:Inter,sans-serif;display:grid;grid-template-columns:repeat({cols},1fr);grid-template-rows:repeat({rows},{ch}px)}}
.t{{padding:14px 18px 30px;display:flex;flex-direction:column;justify-content:space-between}}h1{{font:700 62px/.98 "Inter Display",Inter;letter-spacing:-.03em}}.t p{{font-size:19px;line-height:1.4}}
.c{{padding:8px 18px 0;display:flex;flex-direction:column}}.b{{height:{bh}px;display:flex;justify-content:center;align-items:flex-end;gap:{gap}px}}.fly .b{{align-items:center}}
.w{{display:flex;align-items:inherit;gap:{gap}px}}.swim .w{{border-bottom:2px solid #6f8f9b}}img{{display:block}}.n{{padding-top:10px;text-align:center;line-height:1.3}}.n b{{display:block;font-size:22px}}.n span{{font-size:16px}}.n i{{font-size:16px;margin-left:9px;color:#3f555e}}
</style><div class="t"><h1>Birds of<br>Skate Helsinki</h1><p>{len(keys)} species as they look in the game,<br>from the side, at 45°, and at 45° seen from above.<br>Each bird is sized to fit, not to a common scale.</p></div>{"".join(cells)}'''
open(f'{tmp}/p.html', 'w').write(html)
js = f'''const{{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch(),p=await b.newPage({{viewport:{{width:{W},height:{H}}},deviceScaleFactor:2}});await p.goto('file://{tmp}/p.html');
await p.screenshot({{path:{json.dumps(out + '.jpg')},type:'jpeg',quality:93}});await p.pdf({{path:{json.dumps(out + '.pdf')},width:'594mm',height:'841mm',scale:594/25.4*96/{W},printBackground:true}});await b.close()}})()'''
subprocess.run(['node', '-e', js], check=True); print(out, len(keys), 'birds', f'{cols}x{rows}')
