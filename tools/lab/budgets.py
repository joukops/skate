#!/usr/bin/env python3
"""Per-species triangle and draw-call budgets (refs/budgets.json), enforced by tools/lab/report.py (exit code 2 when over).
  python3 tools/lab/budgets.py            # measure every species the lab can build and add a budget where none is set
  python3 tools/lab/budgets.py koivu      # (re)set these species' budgets to what they use now
A budget is what the species used when it was set (v0.340 for the first round): a rebuild must not draw more than the model
it replaces, per detail level (near / mid / far) and in draw calls. Raise one only on purpose, with the benchmark beside it."""
import os, sys, json, subprocess
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); F = os.path.join(R, 'refs', 'budgets.json')
SP = [s for s in json.load(open(os.path.join(R, 'refs', 'species.json')))['species'] if s.get('lab')]; B = json.load(open(F)) if os.path.exists(F) else {}
keys = sys.argv[1:]
for s in SP:
    k = s['key']
    if keys and k not in keys or (not keys and k in B): continue
    lods = '0' if s['lab']['mode'] == 'bird' else '0,1,2'
    r = subprocess.run(['node', os.path.join(R, 'tools', 'lab', 'render.js'), k, '6' if lods != '0' else '1', lods, '/tmp/lab/budget'], capture_output=True, text=True, timeout=600)
    try: J = json.load(open('/tmp/lab/budget/%s/renders.json' % k))
    except Exception: print(k, 'FAILED', r.stdout[-200:], r.stderr[-200:]); continue
    b = {}
    for x in J['renders']:
        n = ['near', 'mid', 'far'][x['lod']]; b[n] = max(b.get(n, 0), x['tris']); b['draws_' + n] = max(b.get('draws_' + n, 0), x['draws'])
    B[k] = b; print(k, b, flush=True); json.dump(B, open(F, 'w'), indent=1)
