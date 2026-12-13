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
LAB = open(os.path.join(R, 'treelab_tpl.html')).read()
out = LAB.replace('//@TREES', tr + '\n' + tree + '\n' + pl)
open(os.path.join(R, '..', 'treelab.html'), 'w').write(out)
print('treelab.html', len(out) // 1024, 'KB')
