# Species reference library and realism workflow

Every plant and bird in the game is built and checked the same way: photos, model, report, budget check, benchmark, push.

| File | What it is |
|---|---|
| `species.json` | every species: key, Finnish / English / scientific name, the seasons that matter, how the lab builds it |
| `<key>.json` | the photo manifest: per season up to 50 photos with URL, licence, credit, date, place and view label |
| `cache/` | the photos themselves (not in git; `python3 tools/lab/fetch.py --download <key>` re-creates them) |
| `budgets.json` | triangles per detail level and draw calls each species may use |
| `scores.csv` | one line per report run: version, species, season, score and its parts, triangles |
| `../bench/log.csv` | frame benchmark per version from fixed camera spots |

Photos are iNaturalist research-grade observations under Creative Commons licences, nearest places first (Finland, then the
Nordic and Baltic countries, then northern Europe). They are reference only and never shipped. Credits are in each manifest.

## One round for a species
```
python3 tools/lab/fetch.py koivu                 # photos for every season (first time only; ~10 min a season for trees)
python3 tools/treelab.py                         # rebuild the lab page after changing model code
python3 -m http.server 8777 &                    # repo root
LABQ=month=7 node tools/lab/render.js koivu 8 0,1,2      # 8 individuals, near/mid/far, WebGPU
python3 tools/lab/report.py koivu --season summer --note "what changed"   # exit code 2 = over budget
python3 tools/build.py && node tools/bench/bench.js --note "what changed" # in-game cost, WebGPU Ultra
```
`report.py` explains each number at the top of the file. `tools/lab/out/<key>/report.jpg` shows photos, renders and numbers.

## What was learnt setting it up (2026-12-19)
- iNaturalist photos are mostly close-ups. About 1 in 100 tree photos shows a free-standing tree whose outline can be cut
  out (sky method in report.py); the fetch tool therefore looks through ~1600 photos a season for trees and marks the
  good ones `usable`. Expect 10-20 usable outlines a season, the other photos are bark, leaves, flowers, crowns.
- Free-standing trees are open-grown: broader and lower-crowned than forest trees. Treat the photo spread as the park form.
- For trees only the crown is compared (bare-trunk rows are dropped on both sides), because photos hide the lower trunk.
- Birds cut out well with IS-Net. Side views standing are compared now; swimming and flying poses need their own renders.
- Photos scored against other photos of the same species reach 80-90, not 100: that is the ceiling of this measure.
- DINO weights are not reachable from the workspace (huggingface.co, dl.fbaipublicfiles.com blocked); CLIP is used alone.
