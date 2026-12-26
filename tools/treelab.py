#!/usr/bin/env python3
"""Tree lab: a small page that builds the game's trees (the same code, pulled out of tools/src) and shows them one by one.
Usage: python3 tools/treelab.py  -> writes treelab.html at the repo root. Serve the repo root and open
treelab.html?sp=kuusi&v=0&d=28&h=6&far=0 (species key, variant, camera distance, camera height, 1 = far version)
or treelab.html?all=1 for a line-up of every species. The page uses three.js r170 WebGL (MeshStandardMaterial)."""
import os, re
R = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(R, 'src')
tpl = open(os.path.join(S, 'skate_tpl.html')).read().split('\n')
a = next(i for i, l in enumerate(tpl) if l.startswith('let treeMeshes=null'))
b = next(i for i, l in enumerate(tpl) if l.startswith('function treeXf('))
tree = '\n'.join(tpl[a:b])
tr = '\n'.join(open(os.path.join(S, 'blk_TR.js')).read().split('\n')[:10])
pl = open(os.path.join(S, 'blk_PL.js')).read(); pl = pl[pl.index('//@PLMODELS'):pl.index('//@PLMODELS END')]
import json
a2 = next(i for i, l in enumerate(tpl) if l.startswith('const CROW={mats:null}')); b2 = next(i for i, l in enumerate(tpl) if l.startswith('const CROWS={list:[]'))
birds = '\n'.join(tpl[a2:b2]) + '\n' + open(os.path.join(S, 'blk_CO.js')).read() + '\n' + open(os.path.join(S, 'blk_FL.js')).read() + '\n' + open(os.path.join(S, 'blk_EI.js')).read() + '\n' + open(os.path.join(S, 'blk_OS.js')).read() + '\nconst CROWS={list:[]};   /* the lab has no city flock; blk_NB.js hangs its cast on it */\n' + open(os.path.join(S, 'blk_NB.js')).read() + '\n' + open(os.path.join(S, 'blk_ND.js')).read()
species = [s for s in json.load(open(os.path.join(R, '..', 'refs', 'species.json')))['species'] if s.get('lab')]
LAB = open(os.path.join(R, 'treelab_tpl.html')).read()
out = LAB.replace('//@TREES', tr + '\n' + tree + '\n' + pl).replace('//@BIRDS', birds).replace('/*@SPECIES*/[]', json.dumps(species, ensure_ascii=False))
open(os.path.join(R, '..', 'treelab.html'), 'w').write(out)
print('treelab.html', len(out) // 1024, 'KB')
