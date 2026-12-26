#!/usr/bin/env python3
"""Interactive bird poster: python3 tools/lab/birdpage.py SITE_DIR VERSION  -> SITE_DIR/index.html
SITE_DIR/birds/ holds the models from birdpage_export.js. The page (tools/lab/birdpage.html) gets the species that have a model there.
Comments live in the published page's own store, one document per species: notes/<key> = {text, species, model, at}."""
import json, os, sys
R = os.path.dirname(os.path.abspath(__file__)); site, ver = sys.argv[1:3]
have = {f[:-5] for f in os.listdir(os.path.join(site, 'birds')) if f.endswith('.json')}; B = {}
for s in json.load(open(os.path.join(R, '../../refs/species.json')))['species']:
    sx = [x for x in 'MFD' if f"{s['key']}_{x}" in have]
    if sx: B[s['key']] = dict(fi=s['fi'][0].upper() + s['fi'][1:], en=s['en'][0].upper() + s['en'][1:], sci=s['sci'], s=''.join(sx), **({'fly': 1} if s['lab'].get('pose') == 'fly' else {}))
h = open(os.path.join(R, 'birdpage.html')).read().replace('/*@BIRDS*/{}', json.dumps(B, ensure_ascii=False).replace('<', '\\u003c')).replace('__VER__', ver)
import re
lost = set(B) - set(' '.join(re.findall(r"',\s*'([a-z ]+)'\]", h)).split())
if lost: print('NOT UNDER ANY TAB (add to GROUPS in birdpage.html):', *lost)
open(os.path.join(site, 'index.html'), 'w').write(h); print(len(B), 'species', len(have), 'models')
