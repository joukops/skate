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

## Photo screening (2026-12-25, owner: only good photos may shape a model)
`fetch.py` scores every bird photo before it is used: sharpness of the bird itself (Laplacian on the cut-out), size in pixels, over-exposure, and
CLIP prompts for blurry, hidden behind twigs or grass, silhouette, captive or stuffed, screenshot. Rejected photos never reach the manifest; the
counts are kept in `screened`, the quality in `q` (best first). A model is traced from ONE truly side-on photo; the other ~20-35 whole views
of the contact sheet settle colours, proportions and postures.

## Drawn birds (blk_NB.js)
```
python3 tools/lab/nb.py view KEY spring INDEX [--flip]   # large photo with a grid: read the key points off it
# write or change the entry in tools/lab/nbspecs.py
python3 tools/lab/nb.py build KEY && python3 tools/treelab.py
node tools/lab/nbshot.js KEY KEY:F && python3 tools/lab/nbsheet.py /tmp/lab/s.jpg KEY KEY:F   # photo beside side, front, back and head views
```
nbspecs.py: `S` whole birds, `R` older birds traced again (keep the game's legs), `O` plumage only, on an old shape. Extend colour polygons well past the back's
outline, or the spine stays bare; keep long streaks away from the spine and the breast front, where they smear into boxes and rosettes.
Tail half widths (`bw`) must grow evenly over ribs 0 to 6, or the tail gets a step. Give `tp` (back line) by hand when grass or wing tips are in the
outline. Check the front view of the face: side-view colours are stretched there.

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

## Bird poster
`node tools/lab/poster.js` renders every bird from the side, at 45 degrees, and at 45 degrees from 45 degrees above (about 14 s a bird with three running at once: `poster.js OUTDIR KEY,KEY:F`, `:F` = the female; without keys the 14 clearly different females come along);
`python3 tools/lab/poster.py OUT` lays them out as an A1 poster, OUT.jpg and OUT.pdf. New birds in `species.json` join by themselves.

### Interactive version
`node tools/lab/birdpage_export.js SITE/birds [KEY,KEY]` writes every bird (males, females, the eider duckling) as a frozen model, about 5 s each;
`python3 tools/lab/birdpage.py SITE v0.NNN` writes SITE/index.html from `tools/lab/birdpage.html`. The page draws with the game's renderer
(WebGPU, WebGL 2 as fallback) and keeps one comment per species in its own store: notes/<key> = {text, species, model, at}.

## Birds: shape rules the builder applies, and what to look at (2026-12-20)
Jouko reviewed all 29 birds four times and judged shape first. Nearly every remark was one of six mistakes that many
birds shared, so `birdModel` now prevents them and the lab shows them:

| Mistake | What the builder does now | Opt out / tune |
|---|---|---|
| Collar or step where the neck meets the head (the neck's end ring as wide as the head) | adds a last, smaller body section inside the head when the end is wider than 88 % of the head there | `tuck:false` when fitted by hand |
| Forehead and chin drop to the bill in a step | feathered muzzle: two extra head sections taper from the head onto the bill base | `muzzle:false`, or `muzzle:t` for where it ends |
| Pale eye without a pupil | black pupil on any iris that is not dark | `eye.pupil:false` |
| Eye ring half sunk in the head | `eye.ringFit:true` lays the ring on the head surface | |
| Eye sunk, covered, or too high on the head | LINT line when the eye sits above 84 % of the head's height or is sunk deeper than .85 | place it after photos |
| Saw-tooth colour edges (cap, cheek spot, lores) | none: write patterns with `sm()` blends about one vertex spacing wide, never hard thresholds | finer mesh (`pnu`, `pnv`) for thin lines |

`render.js` prints the builder's `LINT` lines and writes `head_side.png` and `head_34.png` for every bird. Look at both
before showing a bird: nape and throat run into the body without a ledge, the head is wider than the neck where they
meet, the bill grows out of the feathers, the whole eye is visible and sits where the photos have it (ducks: on the edge
of the cap, not on the crown), and the head outline is the species' own (goldeneye: peak behind the eye; swan: knob).
Check each of Jouko's remarks against the reference photos, then show the bird on the full sheet with the others.
Heads are built at full mesh resolution on every near model (`lo` > .5), because that is where the eye goes first.
Lab renders must be a multiple of 32 px wide (640, 896, 1600): other sizes come back empty.

## Birds: postures and movement, checked from video (owner's rule 2026-12-20)
Every bird built or rebuilt goes through this as part of the round, after the shape: find video of the species (Wikimedia Commons
`filemime:webm` search; frame-by-frame stills with ffmpeg; numbers from studies where there are any) and check each state the
species really has, its pose AND its movement, with natural variation (speed above all) per individual and over time:
| State | Check |
|---|---|
| sleeping | head turned back into the scapulars or sunk in the shoulders, one leg drawn up (gulls, waders) or afloat, eyes shut; slow breathing |
| standing / neutral | body angle, neck length shown, weight on both feet; idle looks about, preening, shaking, stretching |
| alert | neck stretched up, sleeked feathers, head still then quick turns; alarm calls; the distance at which it flees |
| walking / feeding | gait rate and stride, head bob (pigeons, waders) or none (gulls), pecking or probing rhythm |
| swimming, slow and fast | how low it floats, the pull of each stroke, the bow wave; fast: neck forward, body lower, a surge per stroke |
| take-off / landing | run on water (cormorant, swan, eider), jump (gulls, crows), braking flare, feet down |
| flying | `flapPose` in tools/src/blk_FL.js: FLAP entry (beat rate, downstroke share, stroke depth, wrist fold, heave, glide habits) set from video; `node tools/lab/flight.js` pose sheet |
| special | species' own hunting or display flight, e.g. hover-fishing ("flying on the spot" into the wind, tail spread, then a plunge): common tern, Caspian tern, also black-headed gull at times; dip-feeding gulls; diving from the surface (cormorant, goosander, eider, grebe); the swallows' and swifts' hawking |
Write in the species' notes which videos were used and which states were checked; a state the species has but the game lacks goes in WORKLOG Open.

## What was learnt setting it up (2026-12-19)
- iNaturalist photos are mostly close-ups. About 1 in 100 tree photos shows a free-standing tree whose outline can be cut
  out (sky method in report.py); the fetch tool therefore looks through ~1600 photos a season for trees and marks the
  good ones `usable`. Expect 10-20 usable outlines a season, the other photos are bark, leaves, flowers, crowns.
- Free-standing trees are open-grown: broader and lower-crowned than forest trees. Treat the photo spread as the park form.
- For trees only the crown is compared (bare-trunk rows are dropped on both sides), because photos hide the lower trunk.
- Birds cut out well with IS-Net. Side views standing are compared now; swimming and flying poses need their own renders.
- Photos scored against other photos of the same species reach 80-90, not 100: that is the ceiling of this measure.
- DINO weights are not reachable from the workspace (huggingface.co, dl.fbaipublicfiles.com blocked); CLIP is used alone.


## Posture audit

`python3 tools/lab/posture.py out.jpg KEY [KEY...]` (after `render.js KEY`): the mean silhouette of the photo cut-outs that match the model best (green) under the model's outline (red), and the head's position along the bird in photos and in the model. Run it for every new or changed bird before showing it: a head further forward or higher than the photos' means the neck is too stretched for a bird at ease. Fix with `birdHeadSet` (waders: opt `set`) or the duck opts `headBack`/`headUp`.
