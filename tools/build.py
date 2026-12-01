#!/usr/bin/env python3
"""Build index.html from the sources in tools/src.
skate_tpl.html is the game; five large blocks are kept as separate files and pasted in at their markers:
  //@TR -> blk_TR.js   //@RA -> blk_RA.js   //@SK -> blk_SK2.js   //@W -> blk_W.js   //@T -> blk_T.js
Everything else (trams, trees, tank, pedestrians, walking, sound, crossings...) lives inside skate_tpl.html itself.
Usage: python3 tools/build.py   (from the repo root). Then check the module parses:
  node --check /tmp/sk.mjs"""
import re, os
R = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(R, 'src')
s = open(os.path.join(S, 'skate_tpl.html')).read()
W = open(os.path.join(S, 'blk_W.js')).read().replace("localStorage.setItem('olp2-w',w)", "localStorage.setItem('skh-w',w)")
for k, f in [('//@TR', 'TR'), ('//@RA', 'RA'), ('//@SK', 'SK2'), ('//@W', 'W'), ('//@T', 'T')]:
    s = s.replace(k, W if f == 'W' else open(os.path.join(S, f'blk_{f}.js')).read())
open(os.path.join(R, '..', 'index.html'), 'w').write(s)
open('/tmp/sk.mjs', 'w').write(re.findall(r'<script type="module">(.*?)</script>', s, re.S)[0])
print('built index.html', len(s) // 1024, 'KB')
