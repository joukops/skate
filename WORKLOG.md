# Skate Helsinki: work log and hand-over notes

This file is the memory between work sessions. Anyone (or any new Claude session) picking up the work should read it
first, then `git log --oneline | head -40` for the latest changes. Keep it up to date: when an item is finished, move it
to "Done recently"; when something new is asked, add it to "Open".

Last updated: 2026-12-19.

---

## 1. How the game is built

- **Live game:** https://joukops.github.io/skate/ (GitHub Pages, branch `main`, file `index.html`).
- **Tested on:** the owner's Samsung Galaxy Tab, Chrome, WebGPU. Frame rate there is the main constraint.
- **Engine:** three.js r170 (`three.webgpu.js` from the CDN), WebGPU renderer with WebGL 2 fallback, TSL node materials.
  Add `#gl=webgl` to the URL to force WebGL (very slow to load on the tablet; not recommended).

### Source files (edit these, never `index.html` directly)
- `tools/src/skate_tpl.html`: the whole game, except five blocks pasted in at build time.
- `tools/src/blk_TR.js` (`//@TR`), `blk_RA.js` (`//@RA`), `blk_SK2.js` (`//@SK`, the player rider, ride types,
  looks guy/girl, pedestrian `person()`), `blk_W.js` (`//@W`, renderer, sky, clouds, weather, clock, sunset),
  `blk_T.js` (`//@T`), `blk_CO.js` (`//@CO`, seabirds), `blk_SC.js` (`//@SC`, spotting scope and tripod).
- **Everything else is inside `skate_tpl.html`**: trams and stops, passengers, trees, Öljysäiliö 468 (the tank),
  pedestrians, walking, car, sound, crossings and traffic lights, lamps, loading, quality, culling.
- `tools/src/old/`: stale copies kept for history. **Do not edit or build from them.**

### Build and check
```
python3 tools/build.py        # writes index.html and /tmp/sk.mjs
node --check /tmp/sk.mjs      # syntax check of the game module
git add -A && git commit -m "..." && git pull --rebase && git push
```
Commit messages end with the attribution lines used throughout the history.

(In the Claude workspace the working copies have lived at `/home/claude/skate_tpl.html` and `/tmp/blk_*.js` with
`/tmp/hk/build.py`; `/tmp` does not survive a workspace reset, so `tools/src` + `tools/build.py` in the repo are the
source of truth. Copy changes back into `tools/src` before every commit.)

### Data pipelines (GitHub Actions, all in concurrency group `map-data`; a newer queued run cancels a pending one)
| Workflow | Script | Output |
|---|---|---|
| `city-model.yml` | `tools/osm.mjs`, `tools/city.mjs` | `data/osm-*.json.gz`, buildings |
| `tiles.yml` | `tools/tiles.mjs` | `data/terrain.bin`, `data/tiles/` textured LOD2 buildings, `data/bridges/` |
| `facades.yml` | `tools/facades.mjs` | `data/facades/` (Mapillary street photos; needs repo secret `MAPILLARY_TOKEN`) |
| `textures.yml` | `tools/ortho.mjs`, `tools/cc0.mjs` | `data/ortho/` aerial photos, `data/tex/cc0/` CC0 textures |
| (local, no workflow) | `tools/ortholab/*.py` | `data/orthohd/` 5 cm island ground, patched `data/ortho/t_*` + `coarse.jpg`, `data/islandtrees.json`, `data/ortholab/` (see Done 2026-12-19 'Island ground'). A `textures.yml` rerun overwrites the patched `data/ortho` tiles: re-run `tools/ortholab/export.py` after it. |
| `mesh.yml`, `colmap.yml`, `mvs.yml`, `mapillary.yml` | experiments | photogrammetry mesh (opt-in `#mesh`) |

Dispatch by REST (the GraphQL `gh workflow run` does not work in the Claude workspace):
`gh api -X POST repos/joukops/skate/actions/workflows/<file>/dispatches -f ref=main`

Map bounding box (same in the template, osm.mjs, city.mjs, tiles.mjs, ortho.mjs):
`BB = {s:60.1610, w:24.9300, n:60.2125, e:25.0450}`. Local metres: `x` east, `z` south, origin `LAT0=60.1850, LON0=24.9760`.

### Rules that must not be broken
- The Mapillary token lives **only** in the repo secret `MAPILLARY_TOKEN`. Never put it in code, logs or chat.
- No copyrighted artwork: the tram stop ad screens use plain title cards made by us, not cropped film posters.
- API keys are repo secrets only, never in code or chat: `MAPILLARY_TOKEN`, `FREESOUND_API_KEY`, `XENOCANTO_API_KEY`
  (shared with the owner's lajintunnistus app); `DIGITRANSIT_API_KEY` will come later.
- Owner's working rules: build, commit and push after each item; README play line shows only
  `Play: https://joukops.github.io/skate/ (v0.NNN)` (build.py writes it); keep this WORKLOG updated with every push.
- Birds: 50 species since 2026-12-25 (the owner asked for them; the old "no new bird models" rule is off). Feet of birds and every object must never sink into the ground.
- Shadows option 2 (separate static and moving-object shadow maps): owner chose it 2026-12-19 (built in v0.342, SUNS). Moving things must always cast shadows.
- Animations (owner's rule 2026-12-20): before making or redoing ANY animation (walking, flying, swimming, riding, people, vehicles),
  look for video of the real thing and design from it (frame-by-frame stills plus measured numbers from studies). Wikimedia Commons
  search with `filemime:webm` finds videos; upload.wikimedia.org returns 429 fast, so wait ~75 s between fetches and send a
  descriptive User-Agent + Referer; the transcoded 480p file works. Say in the hand-over which videos were used.
  And give every animation natural variation (owner 2026-12-20), in speed especially: per individual and drifting over time
  (birds: `flySpd` for flight speed, `b.fv` in flapPose for beat rate, depth, fold, heave, size, beat-to-beat jitter).
  Birds (owner 2026-12-20): part of every bird's build round is checking from video its postures and movement when sleeping,
  standing/neutral, alert, swimming slow and fast, taking off/landing, flying, and its special behaviour (e.g. terns' hover-fishing):
  checklist in refs/README.md.
- Credits shown in the game: OpenStreetMap contributors; Helsinki 3D and aerial photos © City of Helsinki, CC BY 4.0;
  textures ambientCG (CC0).

### Debug switches (add to the URL after `#`, combine with `&`)
- `fps`: frame rate, draw calls, triangles, resolution, view range, plus the heaviest visible object groups.
- `noortho`: turn the aerial photos off.
- `nohd`: turn the 5 cm island ground layer (data/orthohd) off.
- `gl=webgl`: force WebGL.
- `q=fast|high|ultra`: quality preset.
- `test`, `real`: test harness modes (synthetic map / real data).
- GPU A/B switches (v0.30x, shown on the fps panel): `nologz` (no logarithmic depth buffer, near plane .3; lets mobile GPUs do early-Z), `pcf` (plain PCF shadows instead of PCFSoft), `noshadow`, `noleafsh` (leaf/needle cards cast solid shadows again, as before v0.341), `oneshadow` (the old single 160 m shadow map instead of the three-map SUNS set, v0.342), `norefl` (no sea reflection), `res=1` (fixed render scale).
- `stereo` / `nostereo`: side-by-side 3D for a cardboard divider on or off (also the '3D' switch at the top of the screen).
- `bench`: frame benchmark on the device: after Start the camera visits four fixed spots (Korkeasaari, Kalasatama, islet, Mustikkamaa; 12 s each) and a table of fps (average and slowest 5%), draw calls, triangles, resolution and view range stays on screen. Same spots as `tools/bench/bench.js` (headless: draw calls and triangles only).

### Testing
- **Headless profiling that works:** serve the repo (`python3 -m http.server 8777`), route `cdn.jsdelivr.net/npm/three@0.170.0/*`
  to a local `npm pack three@0.170.0` copy, and in the local three.webgpu.js make `WebGPURenderer.render` draw into an
  off-screen RenderTarget when `self.__OFF` is set (set it from `addInitScript`). Presenting the canvas destroys the WebGPU
  device in headless Chromium the moment the first menu frame shows. Then profile behind the start menu (`#test` draws the
  world there): hook `renderer.backend.draw` and count per camera (main / ortho = shadow / far 420 = reflection).
- **WebGPU headless (owner's rule 2026-12-13: test like the tablet, WebGPU Ultra):** local `npm pack three@0.170.0`, patch
  `Renderer.render()` in build/three.webgpu.js to draw into `this.__ort` (a RenderTarget, width rounded UP to a multiple of 64:
  readRenderTargetPixelsAsync returns zeros unless bytesPerRow is 256-aligned) when `self.__OFF`; launch chromium with
  `--enable-unsafe-webgpu --enable-features=Vulkan --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader`, route the jsdelivr
  three URLs to the local copy, read the RT back and tone-map/gamma it in JS for a PNG. `#test&q=ultra` loads in ~145 s; each frame
  then takes ~1 min at 448x336 and the browser is OOM-killed after a handful of frames: keep runs to a few frames.
- Headless Chrome with SwiftShader can only handle the small synthetic map (`#test`) quickly (about 15 s).
  The full real map takes 10 to 25 minutes headless and often crashes, so **don't wait on it**; push and ask the
  owner for a screenshot (with `#fps` when frame rate matters).
- Playwright works in the workspace for real-time checks of the synthetic map (see the loading test pattern).
- **WebGPU Ultra headless (default for checks, Jouko 2026-12-13):** chromium flags `--enable-unsafe-webgpu --enable-features=Vulkan
  --use-vulkan=swiftshader --use-webgpu-adapter=swiftshader`; route three.webgpu.js to a local `npm pack three@0.170.0` copy whose
  `Renderer.render` draws into `self.__RT` (HalfFloat RenderTarget; Float32 is not blendable) when `self.__OFF` and no target is set;
  read it back with `readRenderTargetPixelsAsync`, apply ACES + exposure + sRGB in JS for a PNG. `#test&real&q=ultra` loads in ~110 s;
  set `window.__CAM`, hide `#menu`, wait ~20 s per view. One view per browser launch (memory).
- **Species workflow (2026-12-19, owner's request: maximum realism at a usable tablet frame rate):** every plant and bird goes
  photos -> model -> report -> budget check -> benchmark -> push. Read `refs/README.md`. Tools: `tools/lab/fetch.py` (reference
  photos per species per season into `refs/<key>.json`, photos cached outside git), `tools/treelab.py` (the lab page now holds
  trees, plants AND birds: the template bird block + all of blk_CO.js; `treelab.html?one=<key>` shows one individual),
  `tools/lab/render.js` (WebGPU specimens with see-through background + triangle/draw counts), `tools/lab/report.py` (realism
  score against the photos; exit code 2 when over `refs/budgets.json`), `tools/lab/budgets.py`, `tools/bench/bench.js`
  (real map, WebGPU Ultra, fixed spots korkeasaari / kalasatama / islet / mustikkamaa -> `bench/log.csv`).
  Models (CLIP ViT-B/32 ONNX, IS-Net) download to /opt/labmodels via `python3 tools/lab/models.py`; needs `pip install scipy regex`.
- **Sea lab:** `python3 tools/sealab.py` -> sealab.html: the game's sea shader (copied from tools/src at build) on open water, WebGPU,
  weather presets; headless shots with `node tools/sealab/shot.js` (seconds, unlike the full map). Pass another checkout's path to build a before page.
- **Tree lab:** `python3 tools/treelab.py` writes `treelab.html` (repo root, also live at joukops.github.io/skate/treelab.html) from
  the game's own tree code (tools/src, from `let treeMeshes` to `treeXf`) plus `tools/treelab_tpl.html` (WebGPU, orbit camera).
  `treelab.html?sp=kuusi&v=0` one tree, `&row=1` all variants, `&far=2` near and far versions, `?all=1` every species,
  `&glb=URL&name=..&node=..&H=..` a ready-made glTF model next to ours. Lighting copies the game's sunny preset (sun 8.6,
  exposure .56, hemi .32, sky environment x2.2), so colours compare with the game. Headless: serve the repo, route the three CDN to a local
  `npm pack three@0.170.0`, launch chromium with `--use-angle=swiftshader`, wait for `window.READY` (a few seconds). Rebuild
  treelab.html whenever tree code changes.
  The lab uses WebGPURenderer like the game (`&gl=webgl` forces its WebGL2 backend). Test in WebGPU like the owner's tablet:
  `node tools/treelab/gshot.js out.png "sp=kuusi&far=3&d=50" 900 600` (swiftshader WebGPU flags; `&off=1` renders to a HalfFloat
  RenderTarget whose width is padded to a multiple of 32 px, since WebGPU readback rows must be 256-byte aligned, then does ACES +
  sRGB in JS onto a 2D canvas; WebGPU readback is top-down, WebGL bottom-up). tools/treelab/shot.js is the plain-canvas version.
- The test hook `window.__T` exposes `scene`, `renderer`, `setLook`, `setWeather`, `Pl`, `TRAMS`, `errs()`, `G`, `T`, etc.

---

Owner's test device: **Galaxy Tab S10+**, Chrome, WebGPU, Ultra quality.

## 2. Open (in priority order, as of 2026-12-11 evening)

0. **Rebuild every species with the species workflow** (thread 'Rebuild all species from reference photos', 2026-12-19). Owner: 50
   reference photos per species per season, rebuild all plants, trees and birds from scratch (more per-plant variety, less for
   animals), stay inside the triangle budgets, show the trial first. New species asked for: mustikka and puolukka (placed
   realistically, with the island-ground thread's vegetation map), plus räyskä, tylli, tervapääsky, haarapääsky (behaviour
   drafts on branch claude/new-species-draft, never rendered). State: tools built; photos fetched for koivu and bhgul (summer);
   trial on birch in the lab only (score 63 -> 71, see refs/scores.csv; not shipped); gull baseline 78 (too long and level, no individual variety).
   Waiting for the owner's view on the trial before the full rebuild. Known limits are in refs/README.md.

1. **Check on the tablet** (none of it seen on the real map; headless real-map runs lose the emulated GPU):
   the frame-rate changes below (ask for a `#fps` screenshot and compare with 7 to 11 fps / ~6.6k draws), the lighter, denser
   spruces, swimming/wading at a real low shore (seabed(), wadeOK(), swimAnim(), SWIMY) with the new swim/wade/splash sounds,
   the one-page start menu, the menu prewarm (PREW), and whether the tree flicker is gone (shadow texel snapping, SUNQ).
2. **Frame rate.** Done: far copies of big tiles, shadows within 42 m, reduced reflections, small objects capped at 600 m,
   terrain occlusion; then (this round) passengers out, reflection reuses the frame's shadow map, small things beyond 30 m left
   out of the reflection, empty instanced meshes hidden (emptyInst). Not done: building-behind-building occlusion, merging city
   blocks. Shadow option 2 only after asking.
   Profiling (2026-12-12, headless, Korkeasaari start spot, Ultra): draws per frame view 1232 / reflection 1141 / shadow 360
   before this round, 659 / 653 / 370 after. The '9 extra cameras' of the first run did not show up again (only view, shadow,
   reflection and the sky-light PMREM exist). How to profile: see 'Headless profiling' in section 1.
   Fixed-camera comparison (window.__CAM=[351,14,881,700,4,650,60], Korkeasaari looking over the water), draws per frame
   view/shadow/reflection: v0.286 873/395/434 (1702), v0.295 354/184/175 (713). Headless frames in 8 s: 28 -> 254.
   Next if the tablet is still slow: GPU side (resolution, leaf-card overdraw, shader cost), player model (~50 meshes).
3. Trees (thread 'Make Finnish trees more realistic'): spruce, pine and birch redone after reference photos (see Done); other
   species only got the colour fix; owner chose (2026-12-13) to keep our own trees. Candidates that were shown: Poly Haven CC0 fir_tree_01 (3 trees, 0.5-4.2M tris each) and pine_tree_01 (4-7M tris), real
   modelled needles, far too heavy to draw directly; only usable baked into billboards/impostors. Comparison shown to the
   owner 2026-12-13 (project files trees/polyhaven_vs_ours.jpg); waiting for their choice. No other CC0 realistic trees found
   on allowed hosts (Quaternius/Kenney are stylised).
4. Radio France now-playing IDs unknown for FIP Pop, Hip-Hop, Sacré Français, Cultes and Piano Zen.
5. Older items still unverified: Korkeasaari plaza black tiles, Hanasaari small bridge fall-through.

### Deferred (owner said later)
- Stream map areas on demand instead of loading everything.
- Suomenlinna, Kuninkaansaari, Vallisaari (needs a map extension).
- Bark photos for paju, tuomi, tammi, jalava, poppeli (owner will send).
- Ready-made tree models from the web.

---

## 3. Done recently (newest first)
- 2026-12-26: **Common gull and lesser black-backed gull traced again** (owner: common gull "head is too big", "proportions changed for the worse"; lesser black-backed
  gull "there is no such large red circle" round the eye; "check photos for both"). Common gull: from the level, side-on photo 252378608 instead of an upright one. Lesser
  black-backed gull: its own shape at last, photo 139797738 (Högsåra), eye after the close-up 705251489: pale iris, small pupil, a thin orange-red lid ring right at the
  eye's edge. The gulls' eyes were half sunk into the head, so the ring stood far out from them: `tilt` + `lift=.12` on comgul, lbbgul and hergul.
- 2026-12-26: **Cormorant and Caspian tern redone** (owner: "head size is too small compared to body"; "beak is too large compared to body"; "generally larger than kalatiira").
  Cormorant: `SKB.cormor` head table about 1.45x longer and 1.6x deeper in the skull, bill about 1.1x, neck a little thicker, eye, face paint (`O['cormor']`) and the carried fish moved
  with it; measured on photos 217366189 and 409191639 (head with bill = .30 of the standing height). The flying cormorant is still the old model. Caspian tern: traced from
  its own photo 146371567 (`R['caster']`), exposed bill 7 cm and about 2 cm deep. Size: the standing bird was enlarged 1.58x on top of its real size (0.79 m long); now .52 m
  beside the common tern's .36 m. The flying one (common tern's build enlarged in `caspMake`) is .51 m long, 1.38 m across the wings, with a slimmer, shorter bill.
- 2026-12-26: **27 older birds redone with drawn plumage** (owner: the older birds looked too simple beside the 21 new ones; sparrow, great tit, robin,
  wheatear and blackbird had ball heads badly joined to the body). `tools/lab/nbspecs.py` now has three tables: `S` = whole birds made by `nbMake`
  (new here: houspa, gretit, robin, blackb, magpie, jackda, each traced from its own photo), `R` = older land birds and the goldeneye traced again, written as
  `NBR(key,{..})`, which takes the old `SKB` entry's place and keeps the game's legs and flight handles (bhgul comgul hergul lbbgul gbbgul comter caster oyster
  comsan rinplo redsha wheate hoocro rocpig goldeneye), `O` = new plumage on an unchanged shape, `NBO` (goosan tufduc grebe swan cormor). The eider keeps its approved
  shape and got finer feather edges (`eidFeathersM`). Common swift and barn swallow are only seen flying and keep their old models. Spec extras: `tilt` / `lift` (the eye
  lies in the slope of the skin), `pr` (how far the head sinks at rest: small when the photo already shows a hunched bird). Lesser black-backed gull = herring gull's
  shape at first (both have their own photos since). Old for all: birds in the air and far away.
  `self.__OLDBIRDS=1` / `__OLDPAINT=1` in the lab show the old looks where they still exist.
- 2026-12-25: **from 29 to 50 bird species.** 21 new ones: mallard, teal, coot, red-breasted merganser, barnacle / Canada / greylag goose, grey
  heron, white wagtail, wood pigeon, starling, fieldfare, redwing, blue tit, chaffinch, greenfinch, goldfinch, bullfinch, pied flycatcher,
  great spotted woodpecker, jay. Model: `blk_NB.js` (//@NB) + generated data `blk_ND.js` (//@ND, from `tools/lab/nbspecs.py` by
  `tools/lab/nb.py`, never by hand): one skin with posture morphs as in blk_OS.js, but the plumage is drawn as shapes and single feathers on a
  side-view canvas and laid on the skin, and the folded wing is its own thin sheet. Photos: `fetch.py` screens every photo for sharpness,
  exposure, size, blur, captive birds and birds hidden behind twigs before it may shape a model (refs/README.md).
  In the game: `NBL` / `nbCast` = a rolling cast. At most 14 (Ultra), 9 (high) or 5 (fast) of these birds are about at a time, chosen by habitat
  (ambProbe: water, shore, park, woods, city) and month (migrants away in winter), in real group sizes; a group left behind makes room for another
  species. They sit in CROWS.list, so walking, calls, binoculars and quiz are shared. Swimmers: `nbSwim` (tip-up, dive, rest); wagtail pumps its
  tail; woodpecker climbs, taps and drums on real trunks. Geese graze head down almost
  without a break and herons stand still for long (both from video). They do not fly yet: a disturbed one hops or paddles away.
  Sleeping and grazing postures: `poses` / `extras` in nbspecs.py. The headless WebGPU page runs slowly, so force the cast in tests: `__BIRDS.nb.t=0`.
  Cost, measured in the headless WebGPU Ultra page at the start with 15 of them about: median frame 1,589 -> 1,658 draws, 4.49 -> 4.62 M
  triangles; the heavy frames (with shadows and reflection) up to 2,820 -> 3,056 draws. 1,280 frames without errors, 18 species seen.
  Bug fixed on the way: city gulls had no jaw / tail handles, so `crowsUpdate` threw at the first gull and `try{}catch{}` hid it: every city bird
  after it in the list stood still. The error is now reported once.
- 2026-12-25: 3D stereo fixes from the owner's tablet screenshots (v0.393). (1) Water reflections showed the other eye's part of the
  world: the mirror camera is the eye camera reflected (x flipped), so the eye's off-axis skew (projectionMatrix element 8) must be
  negated for the mirror render; done around ub(frame) in the reflection patch. (2) The right eye cut the rider off at the divider: in
  3D the camera pivot has no 0.45 m over-the-shoulder offset, so the rider sits on both eyes' lines of sight. (3) With 3D off the switch
  covered the first place buttons: on wide screens #tele now starts at +512 px. Test hooks (#test only): window.__MIR, window.__ST.
- 2026-12-25: 3D stereo far pass (owner's tablet showed 11-14 fps in 3D). Beyond the split (75 m x depth, 150 m at the default 2x) the eyes
  differ by ~half a pixel, so that part is drawn ONCE from the centre camera STEREO.C (near = split) into rtF, as wide as both eyes' views
  (W - eye distance); each eye then draws only objects nearer than / crossing the split (eye far = split*1.01) over a 0,0,0,0 clear, and the
  composite does eye + far*(1 - eye alpha), the far picture read at x/(W-ip) (left) and (x-ip)/(W-ip) (right). Per-object class in
  stereoKind() (bounding sphere; instanced meshes by nearest/furthest instance, refreshed on instance changes or 8 m moves); sky, clouds,
  HORIZ far-only. One water mirror per frame for STEREO.C (full near range), shared by the far pass and both eyes via uniforms uS/uO in the
  water's mirror uv. Headless Korkeasaari, WebGPU Ultra: 1936 draws / 9.9M tris -> 1075 / 6.5M, same picture. `#stnofar` turns the far
  pass off (A/B).
- 2026-12-20: STOPPED HERE (owner paused the bird rebuild to save usage). Done on the one-skin method: eider, goldeneye, goosander, tufted
- 2026-12-25: What pulled the one-skin birds' scores down was the shape part: no variety between individuals (spread ratio ~.05),
  legs showing too long (skin sat high on the old legs) and slim bodies. Now: skModel gives each bird its own size (k x .955-1.045) and a
  starting carriage (at ease / upright / looking aside) until something drives it; `land.sink` raised for magpie, pigeon, crow, big gulls,
  common gull (body lower on the legs); swan's back raised (arched wings). Measure with 8 renders: mean of the 21 one-skin birds 86.4
  against 87.6 for the old ones. Print report.json shape.stats to see which outline measure is off before changing a shape.
- 2026-12-25: Goldeneye and great black-backed gull are back on the OLD models too (old 92 and 81-84 against 86 and 79; by eye the new
  drake's bill was too long and its scapular stripes thin, the new gull a level saddle-backed bird against the upright long-winged old
  one). SKB.goldeneye / SKB.gbbgul stay unused. One-skin now: 17 birds (eider, goosander, tufted duck, swan, grebe, bhgul, comgul,
  hergul, lbbgul, comter, caster, cormor, oyster, comsan, rinplo, hoocro, rocpig).
- 2026-12-25: skGull folded wing: darker toward its lower edge with a shadow line under it, paler scapular band, stronger feather rows
  (wing opt `fold` 0..1 scales it, default 1). Applies to every skGull bird (gulls, terns, waders, crow, pigeon).
- 2026-12-25: Caspian tern has its own head ribs (HC in the tern block: bill rings 1.3x longer, deeper mostly upward, 1.4x wider; a
  bill deepened downward makes a chin shelf, upward past k-.2 a forehead bump). skGull wing opt `soft` = width of the folded wing's
  front edge (terns .022: the pale grey used to end in a hard diagonal line across the neck).
- 2026-12-25: Redshank and magpie are back on the OLD models (old 89-91 and 92 against 87 and 85 for the skins; the redshank skin was a
  hunched spindle with a short bill, the magpie's tail plain). Specs SKB.redsha / SKB.magpie stay in blk_OS.js unused; budgets restored
  (also jackdaw, wheatear). One-skin now: 19 birds.
- 2026-12-25: Comparison table of all 23 rebuilt birds (species-lab/one-skin/all_birds_old_vs_new.jpg in the project files; report.py
  with 3 renders, swimmers spring + LABQ=month=5). Mean likeness 87 -> 84 (5 up, 12 down), triangles per bird about halved, draw calls
  halved. Wheatear (86 -> 70) and jackdaw (87 -> 77) went back to their old models (specs SKB.wheate, SKB.jackda stay, unused).
  The score's shape part rewards variety between individuals, which the one-skin birds do not have yet.
- 2026-12-25: City birds as one-skin birds through skOver: hooded crow, jackdaw, magpie, feral pigeon (M = blue-bar, W = chequer; the
  old per-bird colour variety of the pigeons is gone for now). Dark birds: turn the white base into the body colour in `over` with a LOW
  threshold (eSm(.03,.08,c[0])), or a pale line stays along the wing's edge. Great tit, sparrow, blackbird and robin were traced and
  built too but came out worse than the old models (photos half from behind or perched at 45 degrees, tails white, shapes odd): NOT
  hooked in, old models stay; they need true side-on photos and their own tail/wing paint. Checked: in-game WebGPU Ultra picture of
  the crow, errs [].
- 2026-12-25: Shore birds as one-skin birds: oystercatcher, common sandpiper, redshank, ringed plover, wheatear (cock = M, hen = W).
  `skOver(m,key,{sex})` puts the skin over the OLD rigged model: its group, legs, leg rig and handles stay (shoreMake, SGAIT walk,
  flight wings untouched), the old body meshes are hidden, the skin pitches with bodyG about the hip and reads headG (turn = yaw
  morphs, nod = `down`/`up`). Use the same for the city and small birds. skGull got `over(q,c,sex,W,G)` (extra plumage on the body) and
  `extra.down` (pecking posture). Tracer lesson: `--bill U` must be the bill base's real place along the head (plover .72, wheatear .8):
  the head narrows to bill width from there, too small a U makes a blade of a head. mk.py now fills NEUTRAL from the fit. Known weak
  point: a small notch at the nape where the neck's fan ends (redshank, sandpiper), more open in the pecking posture.
  Checked: lab renders of all five; in-game WebGPU Ultra picture of the oystercatchers on the islet, errs [].
- 2026-12-25: Tern slimmed in the spec (the traced bird stood fluffed and half turned: plump, big head, no length behind): rib maps in
  the comter block draw the wing tips and tail out 1.55x, body .88, head .85 with a finer bill. Caspian tern shares it.
- 2026-12-25: Cormorant as a one-skin bird (`SKB.cormor`, `skCorm` = the old cormMake interface: g, piv, headG, tailG, legs). Body ribs
  traced from photo 316781251 turned level by 40 degrees (scratch: rotate picture and mask, then `trace.py fit`); the head is hand-built
  (the photo's neck bend hides the head's rear). Neutral posture = swimming (back awash, neck up, bill tilted up); the posture follows
  the body's pitch: `stand` on the rock, `fast` in the dive's leap, preening through `sleep`. Bronze scales drawn with eidFeather. The
  flying cormorant and the drying wings are still the old parts. Lab: pose key `pitch` turns the body (0 = swimming). REMEMBER: the lab
  page is treelab.html, run tools/treelab.py after every spec change or the lab shows the old bird. Checked: in-game WebGPU Ultra
  pictures perched and swimming, errs [].
- 2026-12-25: Common tern as a one-skin bird (`SKB.comter` through skGull, photo 47647225 mirrored; black cap from two landmarks); the
  Caspian tern (`SKB.caster`) is the same ribs with its own bill colours and legs, scaled by caspMake's group scale: NOT traced from its own
  photo yet (its bill should be much heavier). Islet: the near standing and sitting terns are instanced still skins (skStatic, legs of the
  old model as their own instances); far and flying terns are still the old model. skCity leaves the bird's own head movement off in the
  lab (`__LINT`), so lab pictures show the neutral posture. Checked: in-game WebGPU Ultra picture of a standing tern, errs [].
- 2026-12-25: Common, herring, lesser and great black-backed gull as one-skin birds. `skGull(o)` (blk_OS) makes a gull spec from the traced
  ribs and the photo's landmarks (wing edge curve, wing bend line, primaries, bill base line, eye): see its comment. comgul from photo
  252378608; hergul from 692013074, whose body stood turned towards the camera: new tracer option `--sx X0,F` stretches everything left of
  X0 (legs and head gave the true scale, the body was a quarter short). lbbgul and gbbgul are the herring gull's ribs scaled (.92, 1.2)
  with their own mantle, eye ring and old legs: NOT traced from their own photos yet. Lesson: pick a truly side-on, upright photo; a
  hunched bird gives a head sunk in a collar, a bird turned to the camera gives a short fat body (check head length / body length).
  City: comgul and hergul through skCity. Colony: the big gulls are baked still (`skStatic`: posture into plain geometry), one merged mesh
  a species plus the old legs. FOUND: none of the big gulls ever got a place on the islet (every spot was within 1.4 m of a naurulokki
  nest); the search now falls back to closer and lower spots, so they are there for the first time. Checked: lab WebGPU; in-game WebGPU
  Ultra picture of a herring gull on its nest, errs [].
- 2026-12-25: City black-headed gulls are the one-skin bird too: `skCity(key,{sex})` (blk_OS) wraps skLand in the old birdModel interface the
  city code uses (g, legs, bodyG, headG handle, spec.k); the bird looks about by itself from the mesh's onBeforeRender (fires in r170
  WebGPU). Folded wing painted per texel in body coordinates: covert scales, long-feather lines, white tertial crescent, white primary
  tips, the wing's shadow on the flank. Test hook `__SB.city(code,x,y,z,yaw)` puts a city bird anywhere (city birds only spawn in play
  state, which the headless menu never reaches). Checked: in-game WebGPU Ultra picture, errs [], morphs moving.
- 2026-12-25: Black-headed gull as a one-skin bird, first land bird (`SKB.bhgul`, photo 139765858, summer `M` and winter `W` heads). Land birds:
  `S.land={hip,gy,old}`; `skFit` places the skin over the OLD model's legs (so legRig, colLegPose and the colony's leg instances go on working),
  `skLand(key)` gives a whole standing bird (lab). trace.py: `bl=x,y;...` = belly line by hand for a bird on land (legs and shadow spoil the
  cut-out); the folded wings are painted on the skin and the primaries are the skin's rear point. Postures: alert, relax, sleep (head turned
  back in place over an upright neck: twisting a neck that leans back pinches it), extras `down` (seeking, pecking), `up` (calling), `fly`.
  Colony: the near birds (standing and sitting, up to 40) are ONE InstancedMesh of the skin (`COL.skI`), each bird with its own posture
  through the instance morph texture (`setMorphAt` from the pose of a hidden model `COL.sk0`; three r170 WebGPU reads it when count > 1 at
  build time, so the count stays 40 and unused instances are scaled to zero). `skPut` in colonyUpdate: head yaw b.hy to the yaw morphs,
  pitch to down/up, b.slp to sleep, COL.alarm to alert. A mesh per bird worked too but cost ~40 draw calls in every pass. The old instanced
  near bodies and heads stay built but empty (`self.__OLDBIRDS=1` brings them back). STILL OLD for the gull: far birds, flying birds, swimmers, city gulls, the big gulls.
  Checked: lab WebGPU all postures; in-game WebGPU Ultra pictures of a standing and a sitting colony bird, errs [].
- 2026-12-25: RESUMED the one-skin bird rebuild. Swan and grebe (`SKB.swan`, `SKB.grebe`, hooked in waterMake's one-skin branch). The builder
  got a long-neck mode: `S.neck={r,w,p0,p1,n0,n1,t0,t1}` makes the neck a centre line (Hermite from the neck base to the head, end
  directions n0/n1 and tensions t0/t1, per-pose overrides incl. `thick`) with a thickness profile, and `S.seg[3]` sets the neck's ring
  spacing. trace.py's back path now takes the shorter way round the outline (the swan's went round the belly). skLife: `upend` stretches the
  neck (swan feeding), `court` shakes the head (grebes). Swan 7169 tris, grebe 6961, one draw call each (were 9 and 11). The grebe has no
  scapular shell or tail strip (a plate over the back read as armour); its crest and ruff are part of the head outline.
  Checked: lab WebGPU all postures, in-game WebGPU Ultra pictures of both on the real map, errs []. Open: swan wing arch (busking), grebe
  crest raised in courtship, females share the male skin. Next: gulls, terns, cormorant.
- 2026-12-20: stopped here (owner paused the bird rebuild to save usage). Done on the one-skin method: eider, goldeneye, goosander, tufted
  duck. Next when resumed: swan and grebe, then gulls/terns/cormorant, waders, city and small birds, swift/swallow, then the old-vs-new table
  (old renders must be re-made with `self.__OLDBIRDS=1` or from v0.389; old scores = last line per species in refs/scores.csv).
  Swan notes: best photo refs/swan.json spring usable index 29 (id 660695582), key points tail=235,429 N0=631,417 C0=712,400 N1=639,185
  C1=676,210 bill=766,232 br=704,452, --len .95 --x0 -.42; grebe: spring index 25 with --flip. The builder's neck is a short curve between
  two outlines: a long neck needs a centre line with a thickness profile (add to skKeyRibs: S.neckR) and its own ring density, and
  trace.py's breast fan breaks when the neck base is as wide as the swan's (C0 far ahead of N0): fix both before the swan.
- 2026-12-20: One-skin birds, shared builder (owner approved rebuilding every bird the eider's way). `tools/src/blk_OS.js` (//@OS): a species is
  a spec in `SKB` (body and head rib tables, postures, eye, per-texel paint for each sex, optional canvas pass and add-ons); `skModel(SKB.key,sex)`
  gives the same interface as the eider (m.g, m.pose({alert,fast,relax,yaw,sleep,+extras})), `skLife` drives it on the water. Head-attached add-ons
  (crests, tufts) ride the head through every posture; `extra` adds species postures (goosander `snork`). The ribs come from a photo with
  `tools/lab/trace.py` (view: gridded picture; fit: key points in, rib tables and landmark coordinates out, overlay picture to check): read
  the key points by the grid LABELS, and check the typed points on NAME_fit.png. First birds on it: goldeneye (waterMake gldM/gldF),
  goosander and tufted duck (duckMake), drake and duck each from one traced skin, about 7k tris and one draw call (were 9-12k / 8-9).
  `self.__OLDBIRDS=1` before load brings the old models back for comparison. Sizes are real now (tail to bill tip of the swimming bird:
  goldeneye .36 m, goosander .50, tufted .35); the eider was undersized (.37) and is scaled 1.25. OPEN: swan, grebe and all the other
  birds; female goldeneye/goosander use the drake's skin scaled; gaits and flight not touched.
- 2026-12-20: Eider chest rounder in every pose (owner: "the front of the chest has this edge"): one more breast rib so the breast stays
  full up to the fore-neck instead of a straight slope from waterline to chin, blunter cross-sections at the front, scapular shell starts
  behind the neck base (its front edge drew a line across the breast side), fast pose keeps the mantle flat (`flat`, `dT` in EID_POSE).
  From here on this thread rebuilds the other birds with the same one-skin method (owner said yes 2026-12-20), ducks first.
- 2026-12-20: Eider rebuilt from scratch (owner asked; the patched BSPEC.duck eider is retired for adults, ducklings 'eidD' still use
  it). All of it is in `tools/src/blk_EI.js` (//@EI): one skin from tail tip to bill nail, defined by side-view ribs [top x,y, bottom x,y,
  half width, squareness] (`EID_BODY`, `EID_HEAD`, measured on the owner's photos: head depth .58 of length, flat rear crown, vertical nape
  flush with the hindneck, forehead and bill one line), neck = a Hermite between breast and head so no pose can make a notch or overhang.
  Postures are morph targets from the same rib maker (`EID_POSE`, `EID_MORPH`: alert, fast, relax, yaw left/right, stand, sleep);
  `m.pose({alert,fast,relax,stand,yaw,sleep})`, `m.stand(up,ph,amp,step)` shows the legs for walking ashore. Plumage is painted per texel
  into a 1024 atlas per sex (`eidPaintM`, `eidPaintF`; female feathers drawn one by one, `eidFeathersF`), not vertex colours. About 7.4k
  tris and ONE draw call per swimming bird (was 15k / 7). In game: `eiderLife` (pose from swim state, own pace and head turns per bird) and
  `eiderAshore` (some haul out on the islet rocks: climb, stand, lie down and sleep, back to the water when the player comes near).
  Lab: `SPECIMEN(0)` drake, `SPECIMEN(2)` female, `self.__EIDPOSE={alert:1}` before the page builds poses it. Tested WebGPU Ultra in the lab
  and on the real map (islet bench: no errors). Pictures: species-lab/eider-scratch/. OPEN: walk and swim motion not yet checked against
  video (Commons refused the downloads, 429), no flying eider yet, female barring should be bolder and wavier, drake tertials read a bit
  like a comb, old eider code in blk_CO (W2.eidM/eidF, EIDCAP/EIDLOBE, WATER.barM/barF) is unused by adults and can go once this is approved.
- 2026-12-20: Flight round 2 (owner: adjust the birds to the improved routine; flight side here, ground/water poses in the species
  thread). Swifts and swallows (AIR) now use flapPose: body + 4 instanced wing parts instead of three baked wing poses; FLAP.comswi
  7.6 Hz (radar), flapping ~25 % of the time, scythe glide with the hands swept back; FLAP.barswa deep beats, wrist flexed hard, half-folded
  swoops on swerves; `airModel(sp,pose)` for the lab poses them the same way. Dip-feeding for black-headed and common gulls over calm
  water (city fliers task 'dip': hang into the wind on deep beats, drop to the surface, up again). Common tern: mostly straight dives from
  the hover (stepped hover 20 %, it is more the Arctic tern's). Videos looked at: Commons "Charran zambullida", "BarnSwallowSlowMo960",
  "Common Tern in Bakkhali ... 01" (most Commons bird videos are far shots; the Helsinki gull slow-motion film stays the best one).
- 2026-12-20 (v0.373): Eider, second look beside the photos (Jouko: head shape and plumage, male and female). Head: the crown was
- 2026-12-20 (v0.374): Eider redone after Jouko's six reference pictures, model and photos side by side first. Head: a long flat-sided wedge (narrower than deep, square nape, crown peak over the rear third, forehead and bill one straight line, level underside), head mesh 1.4x finer (duck opt `hlo`), no filler ball at the bill base (`noFill`), longer muzzle, thin lower mandible. Paint helpers EIDT/EIDCAP/EIDLOBE in blk_CO.js: drake's cap edge from nape through the eye and on under the lobe to a point at the nostril, narrow pointed ochre lobes, white cheek point on the bill side, green nape patch running down the rear neck, peach breast, black flank up to the white back, rump patch higher. Duck: speckled grey-buff head, feather texture with jittered black crescents and chevrons (WATER.barM body, WATER.barF folded wing, coarser). Body higher on the water (deep 1.6, waterline .25/.27). Report 91 (was 88), near model 15.1k tris (budget raised). Not done: the drake's long white sickle tertials.
- 2026-12-20 (v0.375): Eider nape (Jouko: the back of the head bulged out behind the neck; it should run straight on down). Photos: the rear crown drops straight into the hind neck and the neck stands under the rear half of the head. Duck opt `neckTop` replaces the last four body sections: an upright neck column whose rear line is flush with the nape and whose end tapers inside the head; rear head sections pulled in. Report 91.
- 2026-12-20 (v0.378; built as v0.376 before a rebase): Eider nape again (Jouko: no bulge behind the head in a neutral posture). The v0.375 head still ended in a rounded tip that overhung a slanted neck. Now: head raised 2.7 cm (duck opt `headUp`, shifts head, eye, bill and paint together) on an upright neck column (`neckTop`, six sections) whose rear line is the nape's; the head's rear is blunt with a rounded crown corner and encloses the neck top. The head overhangs the neck in FRONT (throat under the eye), not behind. Report 93 (shape 70 to 80).
- 2026-12-20 (v0.379): Ducks at ease (Jouko: the poster poses are ducks swimming with intent; loafing, head and neck sit further back; checked on the photo sets of eider, tufted duck, goosander, goldeneye). birdModel `S.relax {i0,dx,dy,fat}` builds a second body loft with the neck drawn back and down into a full breast and adds it as a morph target; `m.setRelax(0..1)` blends it and moves the head with the neck's end (body mesh kept unmerged: +1 draw call per duck, no triangles). duckRelax() in blk_CO.js drives it from swim speed and state for DUCKS and the eiders/goldeneyes in WATER: quick to come alert, slow to settle, each bird a little differently. swimStep: every swimmer has its own pace (+-20 %) that drifts +-10 %. Lab: `window.__RELAX=1` before load shows the pose.
- 2026-12-20 (v0.380): Waders' walk from video (Jouko: check videos on how all birds walk). Read frame by frame: common sandpiper (Commons "Foeragerende oeverloper-4961816.webm") and redshank ("Redshank.webm"); the oystercatcher and ringed plover clips found were too distant for the legs. Finding: they do not march. A step or two (foot swing ~0.3 s), a stand, a peck, on again; the sandpiper creeps at ~0.1 m/s tipped forward, we had it at 0.45 m/s. SGAIT table in blk_CO.js (v, cadence f, burst, pause, nod per species) drives the walk state and legRigPose; each bird has its own pace (b.vk +-20 %, drifting). STILL TO DO: city birds (crow, jackdaw, magpie, pigeon, sparrow, blackbird) only stand and hop aside, they have no walk at all; videos listed in /tmp/lab/vid/dl.py (Bonte kraai in de sneeuw-4961645, Kauw in de sneeuw-4961695, Magpie looking for food, Eurasian magpie running in slow motion, Голуби на пірсі); a closer oystercatcher and plover clip.
- 2026-12-20 (v0.383): Eider head reworked again and ducks' carriage (Jouko, with four photos of drakes in a neutral position: "the whole head needs a rework... in the resting pose the head/neck is too forward, it should be more on top of the body; probably applies to most birds"). Measured on the side-on photo: the head is DEEP (depth ~0.58 of its length, we had 0.48), the crown flat over the rear 45 %, the nape vertical, forehead and bill one steep straight line (~40 degrees to the level underside); eye a third of the way from the nape, 30 % down. Carriage: the bill tip reaches only 0-10 % of the bird's length past the breast (ours 21 %): the head sits over the breast on a neck that rises from the mantle. Duck opts `headBack` (head, eye, bill, paint and, without neckTop, the neck sections shift back) and `neckN`; eider .045, tufted duck .032, goldeneye .03, goosander .022; the relaxed morph (v0.379) goes back and down from there. EIDT/EIDCAP follow the new profile. Reports: eider 90, tufted duck 78, goosander 88, goldeneye 92 (photo sets mix postures). Draw budgets +1 for the unmerged body mesh.
- 2026-12-20 (v0.384): Eider nape and hindneck (Jouko: "the back of the head does not extrude backwards that much... a deep steep notch in the back behind the neck"). On his side-on photo the rear of the head runs straight down into a short hindneck that meets the mantle about a third of a head depth lower; there is no overhang and no gap. Ours: the head cap stood .012 behind the neck and the body loft dipped .045 between mantle and neck (inside of the bend). Fix: the mantle stays level to the neck, the bend sits lower and sharper, and the neck column's rear radius grows toward its base so the fold of the loft lies inside the body; head's first two sections smaller and further forward (rounded rear crown, flush with the neck); green confined to the nape. Tool for this kind of job: a side-outline simulator (CatmullRom centre line + top/bottom offsets, as mkLoft does) shows folds and overhangs in a second, before any render.
- 2026-12-20 (v0.385): City birds walk and hop (Jouko: "check videos on how all birds walk and adjust animations", with natural variation, in speed especially). Until now they stood still and only hopped aside. From Commons video: a hooded crow at food ("Сіра ворона.webm") takes slow deliberate steps, about .4 s a step and a quarter of its length; foraging jackdaws ("Kauw in de duinen voor konijnenhol") hold the body level, probe for a second at a time and move only a step or two between pecks; a blackbird ("Amselmännchen Futtersuche.webm") covers a third of a metre in a third of a second in low bounds, then freezes upright. `CGAIT` + `cityWalk()` in skate_tpl.html: crow, jackdaw, magpie and pigeon WALK on the jointed leg rig (legRig; the old crowModel got joint data and a longer feathered thigh; legRigPose stride limit is now per rig, `smax`), pigeons with the head held and thrust once a step (small, the neck is not rigged); sparrow, great tit and robin HOP in short series; the blackbird runs in bounds and stops. All stay within 2.5 m of where they were put, avoid water, buildings and steps over 12 cm, stop when the player is near, peck at the ground in pauses (body tips about the hips), and each bird has its own pace that drifts. Jointed legs are hidden beyond 40 m (binoculars excepted) to save draw calls; groundTop is re-probed only every 40 cm of walking. Lab: `RIGWALK(kind,phase,{v,f,smax})` now takes hoocro, magpie, jackda, rocpig. NOT from good video yet (clips were too distant or rate-limited): pigeon, magpie and sparrow numbers; the city gulls still only stand.
- 2026-12-20 (v0.386): Posture audit and waders' heads (Jouko: "adjust the models based on this improved routine"; "the head should be more on top of the body, this probably applies to most birds"). New tool `python3 tools/lab/posture.py out.jpg KEY...`: for each bird the mean silhouette of its best-matching photo cut-outs (green) under the model's outline (red), plus where the head sits along the bird in photos and model. Result over 26 birds: the model's head is as far or further forward than the photos' in almost every species; gulls, goldeneye, blackbird, cormorant match; worst are swan (.72 photos vs .87 model), goosander, the four waders, Caspian and common tern, great tit, pigeon, magpie. Fixed here: the waders. Side by side with the photos the models carried the head on a thin stalk of neck; real standing sandpipers, redshanks, oystercatchers and ringed plovers hold it ON the shoulders with no neck showing. `birdHeadSet(S,{dx,dy,n,fat,top})` in skate_tpl.html moves head, eye, bill and head paint back and down and lets the last body sections follow, fuller at the sides and breast only (a fatter top stood up as a ruff); BSPEC.wader opt `set`. Reports: sandpiper 88 to 91, oystercatcher 92 to 93, redshank 91 (a stronger setting dropped it to 86, so it keeps more neck), ringed plover 88. TODO from the audit: swan (neck should rise from further back, head over the breast), terns, goosander, great tit, pigeon, magpie.
- 2026-12-20 (v0.387): Swan carriage, from the posture audit (worst head position of all birds). Beside the photo cut-outs the model held a nearly straight neck leaning forward with a level bill; mute swans at ease carry a clear S (the middle of the neck well behind the breast line) and the bill pointing down some 20-25 degrees. Neck mid sections moved back up to .028, head, eye, bill and paint .022 back, rear crown lowered so the tilted head still flows into the nape, and a resting head pitch `SWANP` (-.38) added to every swimming state (and to the lab model). Report 87 (shape 67 to 69).
- 2026-12-20 (v0.389): Goosander carriage, from the posture audit: in the photo cut-outs of swimming birds the head sits low, directly over the breast on a short neck; ours stood higher and further forward. Duck opts headBack .022 to .036 and headUp -.008 (the tuft follows). Report 87 (unchanged within noise; the photo set mixes postures). Looked at and left alone: great tit (photo set is mostly odd angles and fledglings), pigeon and magpie (close enough), Caspian tern (its neck is too thin and the head too high for a bird at rest, but its model is shared with the flight code: to do together with the flight thread).
- 2026-12-20 (v0.393): Trees with the species workflow, first: Scots pine. Reference photos for all four seasons (refs/manty.json, 200 photos, 100 usable whole trees; pines photograph far better than birches). Baseline report 81: the crowns were all one shape (variety a quarter to a half of the photos'), too flat (crown height/width .71, photos 1.16), too dark and too green (Lab 19,-12,5 against 28,-4,4), and CLIP read them as juniper. Now five characters picked by the variant number, each with its own dice for depth, width, tiers and gaps: tall oval, old umbrella, narrow forest pine, one-sided, deep crown with low limbs; pads a little taller; needle tint greyer and lighter (#66735f). Reports: summer 85 (colour 63 to 79), winter 82, spring 80, autumn in scores.csv. Near triangles 5.7-7.5k per tree (were 5.4-6.2k; budget raised to 7500; mid and far LODs unchanged). Seen in the lab and NOT fixed: the upper (orange-bark) trunk piece renders pale and slightly offset from the lower piece on some variants (S.split / photoHi); check in the game before touching. Spruce photos not fetched yet (the fetch and the benchmark cannot run together). STOPPED HERE (Jouko paused the Skate work 2026-12-20 to save usage). To resume: `python3 tools/lab/fetch.py kuusi`, baseline report, rebuild spruce the same way; then birch in winter/spring/autumn, the other trees, shrubs and plants (none of them has photos yet: refs/species.json lists 25 non-bird species, only manty, koivu, mustikka, puolukka have manifests).
  too low, now high and domed over the rear with a full nape; bill a fifth longer; eye and cap edge raised with it; green nape patch
  larger with a white line through it; drake's bill lighter olive-yellow. Drake body: salmon-buff breast, soft edges to the black
  belly and stern, round white patch on the side of the rump. Duck: closely barred all over. Bars a centimetre apart moire as vertex
  colours, so `waterMake('eidF')` swaps her feather material for a clone whose map has six irregular wavy dark bars a tile drawn
  over the feather texture (`WATER.barM`, one more material, no more triangles); body vertex colour is plain warm brown; the folded
  wing panel is finer (48x12) with soft dark-centre / buff-fringe bars (`W2.eidFPanel`); head darker, lobes thinner and greyer.
- 2026-12-26 (v0.432): Oak crown opened up (it read as a dense dark mass up close). clumps() takes a 6th argument `open`: leaf cards
  only at the outer twig ends (not along the inner branch), tighter bunches (spread .6, was 1.2), more twigs a clump, inner leaf shell
  .28 of the clump (was .42); the oak uses it with 42 cards a unit (was 48). Triangles as before (v0 5924). Bench (banner-aware):
  Kalasatama 7.88M, 0 errors. The lab views are mostly of the shaded side, so the crown still looks dark there; judge it in game.
- 2026-12-26 (v0.431): Drawn leaves, round two (Jouko: yes to fixing the oak, then aspen, alder, willow, conifer barks). Oak spray
  thinned (4-5 larger leaves a shoot tip, few shaded ones) and oakBark() redrawn as wandering, forking furrows with a pale lip over
  streaked ridges (the block rows read as planks). New lfAspen (round, blunt teeth, three veins, long stalk), lfAlder (broad end out,
  notched tip, parallel veins), lfWillow (goat willow: broad oval, 15 % pale undersides); lfStalked() sets leaves on stalks round a
  shoot; aspenTex/alderTex/willowTex via `cardTex`. Pine and spruce bark are already photos (data/tex): left alone. Triangles
  unchanged. Bench (banner-aware): May Mustikkamaa 6.73M, 0 errors. Known: the oak crown is still dense up close; that is the number
  of cards in the crown, not the picture. Sheet: species-lab/leaves_bark_round2.jpg. Still on the generic leaf: elm, poplar, bird
  cherry, bushes.
- 2026-12-26 (v0.429): Leaves and bark drawn per species (Jouko: use the birds' drawn-feather idea on the trees), first three:
  birch, oak, rowan. skate_tpl.html between /*@LEAFTEX*/ marks: lfBirch/lfOak/lfRowan draw ONE leaf from its half-width profile
  (after refs/<key>.json "leaf" close-ups), lfSpray() sets them on forking twigs for a round crown card (oakTex, rowanTex), birchTex
  hangs them on strands. 1024 px on Ultra, 512 otherwise; shaded leaves first, lit ones over them. A species adds `cardTex`; the
  crown's inner leaf shell uses the same picture. Same cards, same alphaTest: triangle counts unchanged (lab: 3080/5916/2840).
  Oak bark: oakBark() (ridges cracked into blocks, lichen specks), envMapIntensity .25 (the trunk mirrored the sky blue-grey).
  Rowan berries (blk_PL.js plBerryC): a dome of ~54 berries with highlight and calyx star on forking stalks, mid greys so the sun
  does not bleach them pink, no sky reflection, slight glow; they show July-November, flowers in May. Lab: `fov=` and `cx=` for a
  long lens; treelab.py defines CROWS (the lab broke with blk_NB.js). Bench (banner-aware), 0 errors: May Kalasatama 7.31M,
  September Mustikkamaa 6.95M. Known: the oak crown reads as dense dark masses up close; the berry bunch's two crossed cards shade
  differently. Sheet: project files species-lab/leaves_bark_before_after.jpg. Next candidates: aspen, alder, willow, elm leaves;
  pine and spruce bark.
- 2026-12-25 (v0.426): Raspberry, rugosa rose, shrub willow against their summer photos (refs/vadelma.json 4 whole thickets,
  refs/ruusu.json 21 whole shrubs, refs/pensaspaju.json 0 whole but 12 stand views; summer only). Raspberry: lighter yellow-green
  (#74a03e), leafy from the ground. Rose: BUSHDEF `rose:true`, a rounder mound (rx 1.5, ry .75); roseBits()/roseTex() add small
  cards on the outside as B.fr: magenta flowers June-July, flowers and hips in August, orange-red hips September-October; none in
  May (the default month), so look with `#month=6`. In the lab the flowers are still few and small against the photos. Shrub willow:
  the dome already matched. Bench (banner-aware), 0 errors: July Mustikkamaa 6.73M (run on the build before the last flower count
  and size change), May Kalasatama 7.87M.
- 2026-12-25 (v0.425): Ferns from photos (refs/kotkansiipi.json spring+summer, refs/hiirenporras.json summer; ferns photograph well,
  ~30 usable whole plants a season; the other seasons are not fetched yet). Ostrich fern: in May a tight upright shuttlecock (fronds
  at 75-85 degrees, hardly arching, #93bd42), from June an open funnel of longer fronds (1-1.5 m) whose tips arch over to level
  (#79a848); last year's fertile fronds stand in the middle all year (2-4 narrow stiff cards, browned through the vertex colour).
  Lady fern: 5-9 fronds, spreading at 45-65 degrees. Lab: `?plants=1&x=-2&ty=.5&tz=5.5&d=9&h=1.8`. Bench (banner-aware), 0 errors:
  Mustikkamaa 6.76M, Korkeasaari 4.69M (the low state).
- 2026-12-25 (v0.424): Reed and club-rush from photos (refs/jarviruoko.json, refs/jarvikaisla.json; these photograph well, 20-30
  usable stand views per season). Reed (blk_SH.js reedSeason/reedTex): winter = golden straw with large drooping grey-brown plumes,
  darker than the stalks; April-June the old plumes are weathered pale, new shoots fresh green and low in May; summer grass green
  (#648a44..., was olive) with five leaves a stem; new plumes full size from September. Club-rush (rushTex, SHK.rush, capacity 1000):
  dark blue-green leafless stems with a small bunch of brown spikelets under the tip (May-September), bleached and bent in winter;
  clumps (SHK.rushP, ~3300 on the map) stand in open water at most ~2 m deep just outside a reed bed's water edge, in patches
  (vnoise2 > .52). Both meshes share the card geometry and sway. Bench (banner-aware), 0 errors: May Korkeasaari 7.18M, Kalasatama
  7.71M, islet 6.96M, Mustikkamaa 6.69M; January Mustikkamaa 7.32M (counts flip between two states, see above). Not seen in game:
  tools/ortholab/gameshot.js returned no frame today ("Device was destroyed" in its log, cause not looked into), so the reed bed is
  checked as textures and by the bench only. Ask Jouko how the reed edge looks on the tablet.
- 2026-12-25 (v0.423): Shrubs. (1) Bushes get the tree crowns' colour lift (they stood nearly black beside the trees: x.6 against the
  trees' ~x1.5) and 34 cards (22 on mobile) instead of 18. (2) shrubGeo(): hazel, shrub willow and raspberry on their own stems
  (BUSHDEF entries with `sh:{n,H,R,arch,droop,from,cs,nc,r}`, after the hazel's winter photos, refs/pahkina.json: a stool of thin
  stems fanning out); in winter they stand as bare stems with twig cards. iNaturalist gives 0-1 whole hazel shrubs per season, so the
  shape is from stand and crown photos, not scored. (3) Bush LOD: beyond 90 m (Ultra; 65 high, 45 fast) only the leafy core is drawn,
  scaled up by B.fk; bare bushes keep their cards (their core is hidden). (4) blk_PL.js: rhododendron core and medium core are a shell
  of its own leaves (was a solid dark lump), far lilac/rhododendron domes use coreBlob's smooth normals and a soft flower mottle
  (were flat-shaded gems with whole pink triangles), lady fern fronds rise at 50-70 degrees. (5) blk_SH.js reedSeason(): the reed
  texture follows the month (all straw December-April, short new shoots among the straw in May, green from June, purple-brown plumes
  from August, tan in autumn); from known phenology, photos not fetched yet. Lab: `?bush=1` and `?plants=1` take `x`, `ty`, `tz`
  (the orbit target was fixed at y=8, which is why bush close-ups showed sky). Bench (banner-aware), 0 errors: May Kalasatama 8.03M,
  islet 7.79M, Mustikkamaa 6.67M (with the reed change), January Mustikkamaa 6.57M (v0.422: 6.88M). Korkeasaari was not measured
  with the LOD (I killed that run by mistake); the counts flip between two states from run to run, so compare with care.
- 2026-12-25 (v0.422): Juniper from photos (refs/kataja.json, 200 photos; usable whole shrubs winter 12, spring 5, summer 8). Three
  BUSHDEF entries replace the one blob: a narrow flame with a pointed top, a broad cone (both `jun:<height>`: juniperCards() sets small
  upright needle sprays on a surface of revolution widest a third up, over a needle shell shaped the same way) and a low mound.
  Grey-green #5a7462/#56705c at 1.25 (the other bushes stay at .6). Bushes are picked at random over BUSHDEF, so junipers are now
  3 of 9 kinds (were 1 of 7): watch that they do not look too common. Bench (banner-aware): May Korkeasaari 7.65M, Kalasatama 7.83M,
  islet 6.89M triangles (before trimming in v0.420: 7.97M and 8.33M), January Mustikkamaa; 0 errors; the May Mustikkamaa run was cut
  off by my own timeout. Still generic: the other bushes (dark and sparse in the lab view `?bush=1`).
- 2026-12-25 (v0.421): Bushes: the juniper (BUSHDEF `ever:true`) keeps its needles in winter (v0.418 made every bush bare) and wears the
  needle texture; bush cores are shells of leaves like the trees' (were solid lumps). Tree lab: `?bush=1&month=N` shows the BUSHDEF row.
  Checked in the WebGPU lab in May and January only (no game benchmark: the photo fetch was running and the two do not fit in memory).
  The bushes are still generic blobs, dark and sparse in the lab: the shrub species (juniper, lilac, hazel, raspberry, rose, shrub
  willow) are next in the species workflow.
- 2026-12-25 (v0.420): Bird cherry: fuller crown from the same clump generator, five characters (was two clumps). refs/tuomi.json has
  winter and spring only and 1 usable whole tree, so the shape follows the species' known habit, not photos: redo when photos come
  (also its white flower racemes in late May, not built). Triangle check: Kalasatama rose from 7.77M (v0.394) to 8.33M (v0.420 before
  trimming; the bird thread's changes are in that too), so the rebuilt crowns were trimmed: fewer leaf cards (alder and aspen 84 -> 66,
  oak 58 -> 48 per unit) and one twig per inner branch in `lite` clumps. Near triangles now alder 6.3k, aspen 4.2k, oak 5.9k (v0 each);
  budgets lowered to match. The headless counts flip between a ~4.6M and a ~8M state from run to run (known), so the before/after
  could not be measured at one spot: after trimming Kalasatama came up in the low state (4.69M, 0 errors), Korkeasaari was cut off by
  my timeout. Full bench before trimming: 4 spots, 0 errors. Tablet fps for the tree changes still unknown: ask Jouko for `#bench`.
- 2026-12-25 (v0.419): Rowan and goat willow rebuilt with the species workflow (refs/pihlaja.json, refs/paju.json; usable whole trees:
  rowan 8 over four seasons, willow winter+spring 15+, summer 1), same seeded clump generators, five characters each. Rowan: forks low
  (trunk h 3.4), branches rise in a vase to a rounded crown nearly as wide as high (was 4-5 tufts on a 6 m pole), hanging leaf cards,
  TBARE lighter. Willow: four stems, rounded twiggy crown about as wide as high, 6-8.6 m (was three clumps). Too few whole-tree photos
  for report scores; judged against the photo sheets. Near triangles: rowan 2.5-3.0k, willow 3.6k. Poplar (refs/poppeli.json): pools
  of 17-70 photos, no whole trees; elm likewise: both wait for another photo source. Commons thumbnails answered 429 (robot policy)
  for 14 of 16 downloads even at 75 s spacing; Finna's API is behind a challenge page. Bench (banner-aware): 4 spots, 0 errors.
- 2026-12-25 (v0.418): Oak rebuilt with the species workflow (refs/tammi.json, 200 photos; usable whole trees winter 15, spring 7,
  summer 2, autumn 3). From the winter photos: short stout trunk, heavy limbs leaving it at different heights (trunk h 9.5 tapering to
  r1 .2 inside the crown, so clumps() spreads the limb roots; clumps(...,limbK) thickens limbs, 2.1 for the oak), a dome about as wide
  as high from three rings of clumps plus top and centre, five characters by variant. Bark base #746c60 (was #4f4a43, read as black).
  Winter score 83 (colour 97). Near 6.3-7.0k triangles (budget 7200). Bushes (BUSHDEF) follow the month like the trees (bare twigs,
  October colour); only benchmarked for errors in January, their look is unseen: the tree lab has no bush view. Far crowns scale 1.26/1.16
  of the cores' box (were 1.12/1.1) since the cores shrank. Elm (refs/jalava.json): 2 usable whole trees in 194 photos, winter pool only
  71 photos; the elm waits for another photo source (ask Jouko). Bench (banner-aware): May 4 spots, January Mustikkamaa, 0 errors
  (before the rebase). bench.js hangs after its last spot: a second bench chained after it starts only once the first is killed.
- 2026-12-25 (v0.417): Alder and aspen rebuilt with the species workflow (refs/leppa.json, refs/haapa.json, 200 photos each). The winter
  sets show the branching (25 and 23 usable whole trees); leafed whole trees are scarce on iNaturalist (alder summer 2, autumn 4; aspen
  summer 5, autumn 7), so leaf colour and density rest on few photos: ask Jouko for photos or another source if he is not happy.
  Both crowns are now generated like the pine's: tiers of clumps along the stem from a seeded generator, five characters by variant.
  Alder: one straight stem to the tip (trunk h 17.5, r1 .05), level side branches from a quarter of the height, cone to egg 0.5-0.7 as
  wide as high (was four tufts on a 13 m pole). Aspen: bare pale stem for half the height, open round-topped oval in the upper half,
  leaf #7f9069 (was #6f9a45, far too saturated: a* -30 against -7 in the photos). clumps(list,n,airy,lite): `lite` = fewer inner branches
  and twigs and the leaf cards spread wider round the twig ends, so many clumps read as one loose crown; clump cores are icosahedron
  detail 1 (80 triangles, were 320: every clump tree got lighter, oak 5084 -> 4284). Winter twig texture thinner; TBARE alder and aspen,
  lighter default. Triangles near: alder 5.6-7.4k (budget 7500, was 3.4k), aspen 3.1-6.1k (budget 6300, was 2.9k). Scores: alder
  winter 83 (colour 95), aspen winter 79, aspen summer 64 on 5 photos. Bench (banner-aware): 4 spots, 0 errors (before the rebase).
  render.js shows a bare stem tip above the crown on one alder individual; the game-like lab view (gshot v=0..4) does not.
- 2026-12-25 (v0.408): The dark faceted blobs in leafy crowns (Jouko's v0.393 screenshots) reproduced in the tree lab on the alder
  (`sp=leppa&d=30` and from below at `d=7`): they were the crowns' solid cores. clumps() gave each clump an ellipsoid half its
  size, coreBlob() shaded it face by face, and the leaf cards did not cover it, least of all from below. Now: coreBlob() has the
  ellipsoid's smooth normals; clump cores are .42/.4 of the clump (were .5/.48); and the broadleaves' core material is a shell of
  leaves (leaf texture, alphaTest .5, double-sided, a little emissive) instead of a solid, so what shows between the cards reads as
  inner foliage. Checked on birch, aspen, oak, elm, poplar, bird cherry, willow, rowan and alder in the lab. Conifer cores unchanged.
  Bark photos data/tex leppa, haapa, manty, pihlaja: brightness trend up the photo removed and top and bottom blended (the alder's
  top was 111 against 68 at the bottom, a band every repeat up the trunk). Bench (banner-aware): 4 spots, 0 errors (before the
  rebase onto the cormorant/tern commits). Next for the alder: its crown is four separate tufts on a pole; photos not fetched yet.
- 2026-12-25 (v0.405): Trees follow the month (`#month=N`, May by default; until now only plants and birds did). `treeSeason(S)` in
  skate_tpl.html: broadleaves are bare from November to April (leaf cards get `twigTex()`, a light twig texture tinted by TBARE; the
  solid crown core is scaled to nothing; near, medium and far share the colour), summer colours May to August (a yellower May tint
  scored worse against the spring photos, so May stays), 30 % toward autumn in September, TAUT colours in October (`own`: used as
  measured, without the lift for dark greens). Conifers and the dead pine unchanged. Birch photos for winter, spring, autumn added
  (refs/koivu.json; usable whole trees 30, 19, 26; spring and autumn sets mix bare and leafed trees, so their colour means are only a
  rough guide). Birch scores: winter colour 25 -> 85 (total 71, the outline measure does not suit bare twigs), spring 80, autumn 77.
  Only the birch has season photos so far: the other species' TAUT/TBARE colours are first guesses, to be checked as each is rebuilt.
  Known: the far crown of a bare tree is still a solid blob (in twig colour); bushes do not change yet.
  Also: clumps() with hanging leaves (rowan, others with airy=true) had its solid core at the clump centre while the leaves hang from
  the twig ends down, so the core's top stood bare as a dark faceted lump (one kind of the blobs in Jouko's v0.393 screenshots);
  the core is now smaller and a third of the clump height lower. bench.js `--hash month=1` passes any game switch.
  Bench (banner-aware): May 4 spots, Mustikkamaa in January and October, 0 errors (before the rebase onto the gull/tern commits).
- 2026-12-25 (v0.402): Norway spruce rebuilt with the species workflow. Photos for four seasons (refs/kuusi.json, 200 photos; usable whole
  trees: winter 24, spring 16, autumn 16, summer only 5, and several are open-grown or other spruce species). Against them the old
  model was too slender (crown aspect 2.5 vs 1.0-1.5), too smooth in outline and too blue-green and dark. spruceTree(): crown width per
  variant `wide` 1.2-1.75 (was .9-1.12), straight cone profile with the longest boughs at the base (the mid-crown bulge is gone and the
  droop no longer grows with bough length, which had pulled the lowest boughs in), more variation in bough length, slightly wider whorl
  spacing, wider sprays; needle texture and card tint olive (leaf #46523a). Triangles 6.5-7.7k near (was 7.4-8.3k). Scores: autumn 84 -> 92,
  winter 77 -> 83, spring 80 -> 85, summer 80 (5 photos). The shape score moves +-5 between builds because spruceTree uses Math.random.
  Still off: widest point sits at 17 % of crown height (photos: at the base), no see-through gaps. Bench (banner-aware): 4 spots, 0 errors,
  run before the rebase onto the gull/stereo commits.
- 2026-12-25 (v0.395): bench.js now also reads the game's red banner (#diag) at each spot and reports it as a `BANNER ...` error. The game
  catches many errors itself (try/catch around each update, GPU validation errors) and only shows them there, so every earlier
  "0 errors" benchmark was blind to them: the shore birds' `m.rig` mistake (species thread, v0.380) passed five benchmarks that way.
  Run with the v0.394 shore fix: 4 spots, no console errors, no banner. Spruce needles as long streaks and dark faceted blobs in
  leafy crowns in the same screenshots: the tree lab draws the spruce correctly at near, mid and far detail, so these are most likely
  the shared instance buffer of v0.394's point (2) (cards or far crowns drawn with another mesh's matrices); waiting for Jouko's
  tablet view of v0.394+ before touching the tree code for it.
- 2026-12-25 (v0.394): The red error banner at Korkeasaari (Jouko's v0.393 screenshots). (1) "shore: m is not defined": shoreUpdate used
  `m.rig` for `b.m.rig` in the walking code, so the first shore bird within 160 m stopped the update of all of them. (2) "Instance range
  ... requires a larger buffer": three r170 caches the built shader WITH its instance buffer by material + geometry layout and adds the
  mesh's id only when count > 1 at the first draw. The birds share one material set, so meshes first drawn with one bird shared a buffer
  (drawn at another species' places; past its size WebGPU drops the frame). blk_W.js now gives every InstancedMesh its own cache entry
  (renderer._nodes.getForRenderCacheKey), so per-mesh customProgramCacheKey tricks are no longer needed for new ones. WebGPU Ultra headless
  at Korkeasaari: meshes on a wrong buffer 163 -> 0, no errors; the exact GPU message reproduced in a two-mesh page and gone with the fix.
  Quick check for undefined names after a build: eslint `no-undef` on /tmp/sk.mjs.
- 2026-12-20 (v0.372): Great crested grebe's breeding head after spring photos (Jouko: "more of a hairdo"). The ruff is now part of
  the head loft (rear sections deep and wide, hanging over the top of the neck; the two half-sphere discs are gone), orange-chestnut
  behind the white face, darker to a black rim at the rear and lower edge. Crest: 14 flattened black spikes in two tufts off the
  hind crown, fanned from raised to swept back, one merged mesh. Black crown from the forehead, dark line from the eye to the gape.
- 2026-12-20 (v0.371): Eider heads redone for both sexes after photos (Jouko: "with the same scrutiny" as the goldeneye). Shape: one
  long wedge, crown peaking over the rear third, forehead and bill in one straight line to the tip, underside nearly level; eye a
  third of the way down. The bill starts further back (`billX0`), is deeper and broader at the base, droops (`gapeDrop`) and has a
  shallower lower mandible (`billLow`); duck bills now end rounded, not square. `EIDLOBE` paints the bill's two lobes on the head
  mesh, up the forehead almost to the eye, with the cheek's feather point under them. Drake: black cap with its lower edge through
  the eye, white wedge up the nape, pale green nape patches, olive bill with a pale nail (`C.nail` keeps the duck builder from
  painting the tip black). Female: speckled per vertex (sine bars moired on the mesh), paler face, grey bill and lobes. ALL BIRDS:
  bill material roughness .38 -> .7 and envMapIntensity .12: with the full sky reflection every dark bill read as pale blue glass;
  bills are meshed at the head's resolution; the bill-base filler sphere is smaller (it poked out under the eider's chin).
- 2026-12-20 (v0.370): Jouko's fifth review ("head details need more attention, as long as the frame rate holds"). HEAD MESH: every
  near model (lo > .5) now builds its head at full resolution whatever its body `lo` (`S.hlo` overrides); far and colony models keep
  theirs. Adds about 2,000 triangles to each duck, wader, grebe, swan, cormorant and Caspian tern (budgets raised). Goldeneye head
  redone after photos: a tall triangle with the apex mid-head a little behind the eye, straight forehead slope onto the bill, eye
  high near the forehead line, nape lowered over the neck end; the drake's black back now runs up the hindneck to the head.
  Oystercatcher eye ring orange-red. Soft pattern edges (`CSM/CBX/CMX` helpers above WCOL) on ringed plover, sandpiper, wheatear and
  grebe heads. Gulls: neck slimmer just under the head (no shoulder at the nape); the red gonys spot is an oval on each side of the
  lower mandible (bill colour functions now get a third argument `sa`: 0 at the cutting edge, 1 on the ridge or keel).
- 2026-12-20 (v0.369): Sea stripes and grid gone (Jouko: "stripes or gridlike patterns" on the sea). Causes found in the sea lab:
  (1) the ripple normal map (waterNormals, blk_T.js) was 56 wave trains with a few long strong ones, tiled every 8.5 m and 3.3 m on
  the same axes, so its repeat showed as a fine grid mid-distance and as radial streaks from a low eye; (2) gusts/slicks sampled that
  same map stretched to 640/377 m, which made banded patches; (3) the four analytic swell trains alias into bands and moire far out.
  Fix: waterNormals is now 360 trains over 2.5-40 per tile (built per axis, a few ms, slopes scaled to the old strength); new
  seaNoise() (128 px value noise, 3 fields) drives gusts, wave groups (each swell train's height drifts in ~50 m patches) and a 4.5 m
  wobble of the ripple coordinates; the two chop layers and the glitter layer are each turned an odd angle (slopes turned back);
  each swell train fades out once a pixel covers ~5-20% of its wavelength (fp); crest light is broken up by the chop. Cost: 2 extra
  texture reads per water pixel. New tool: `python3 tools/sealab.py [othercheckout out.html]` -> sealab.html (the game's own sea
  shader on open water, WebGPU) and `node tools/sealab/shot.js out.png "cam=x,y,z,lx,ly,lz,fov&wx=sunny|partly|sunset|cloudy&mirror=0" w h [page]`.
- 2026-12-20 (v0.368): Jouko's fourth review, checked against photos, and the bird workflow changed so new birds get these right.
  Fixed: swan lores and goldeneye cheek spot blended (no saw-tooth); great tit's eye now in the black cap above the white cheek;
  eider eye lower, on the cap edge; goldeneye head peaked behind the eye (rear-high triangle), male's side = white panel with slanting
  black scapular lines, black back and stern (`W2.gldPanel`, wing panel mesh 48x20 via `pnu/pnv`, quads split along the lines,
  `noCov`); grebe: slender neck (13 mm at the top) under a head twice as deep with its ruff; swan: back of the head rounded over the
  neck end (no ledge at the nape). Builder rules in `birdModel`: AUTO TUCK adds a smaller last body section inside the head when the
  neck's end ring is wider than 88 % of the head (`tuck:false` to opt out; swan is fitted by hand), `LINT()` warnings for a high or
  sunk eye and a missing muzzle (collected in `__BIRDLINT` when `__LINT` is set; the lab sets it). Lab: `SPECIMEN(i,{head:true})`
  frames the head (group named `birdhead`); `render.js` writes `head_side.png` / `head_34.png` for birds and prints LINT lines.
  Checklist and rule table: refs/README.md "Birds: shape rules". Bird budgets raised to the current counts (muzzle, pupil and tuck
  add 1-2 % triangles; pupil adds a draw on pale-eyed birds; goldeneye male 10k for the fine wing panel).
- 2026-12-20 (v0.367): Jouko's third review, all checked against photos. (1) MUZZLE, every bird: birdModel appends two head sections
  that taper from the last head section to the bill's own cross-section at t=.07-.22 (longer when the step is bigger), and closes the
  end from both sides; the bill-base filler sphere is smaller. The forehead and chin now run into the bill; before, the head ended in
  a blunt open ring with the bill stuck on below. `S.muzzle=false` switches it off, a number sets the start t. (2) Eyes: a black
  pupil sphere on any iris brighter than .12 (jackdaw, gulls, pigeon, goldeneye, oystercatcher, cormorant...; `eye.pupil=false` to
  suppress); `ringFit` now on for gulls and waders (oystercatcher's ring was half sunk). (3) Colour edges: per-vertex hard thresholds
  saw-tooth along the mesh; blend over about one vertex spacing instead (tern cap +-.005, eider head). Still hard-edged: swan lores,
  goldeneye cheek spot, grebe head. (4) Ducks: neck end ring tucked inside the head (was a collar), tufted duck and eider bills deeper
  with `billTaperH`. Lab gotcha: `SPECIMEN` renders come out empty when the size is not a multiple of 32 px (700 and 900 fail; 640, 896, 1600 work).
- 2026-12-19 (v0.366): Jouko's second review. Gull necks: the body loft's end ring was wider than the head and stood out as a jagged
  collar at the nape and throat; the last neck section in `gull()` now tucks inside the head (all gulls and both terns). Rule for
  every bird: the last body section must be smaller than the head around it. Blackbird male: `eye.ringFit` lays the orbital ring on
  the head surface (normal from HEAD.zAt), so the yellow ring shows all the way round. Swan eye: r .006, sink .6 (was sunk out of sight).
  Lab note: a blocky dark stripe down the breast in close-ups is the head's shadow at lab shadow-map resolution, not geometry.
- 2026-12-19 (v0.365): four birds reshaped after Jouko's review of the all-birds sheet, each checked against the reference photos.
  Mustarastas (85): one flowing thrush shape; `pass({shape:R=>...})` hook edits the robin sections before scaling (thick neck sections
  run into a smaller, flatter head; longer rear body; deeper orange bill; full eye ring via eye sink .62). Kyhmyjoutsen (86): black knob
  is its own ellipsoid on top of the bill base (on headG), black lores wedge and bill base, deeper bill; the two collar spheres at the
  neck base are gone (more loft sections instead) and the back of the head wraps the neck top (no slit at the nape). Meriharakka (93):
  `BSPEC.wader({thickNeck:true})` joins head and body. Telkkä (92): own tall triangular head sections, wedge bill
  (`billTaperH`), `eye` option in BSPEC.duck. Lab: `SPECIMEN(i,{cf:[fx,fy]})` centres a close-up on a fraction of the model's box.
- 2026-12-19: 3D stereo for a cardboard divider (thread 'Build stereo cardboard-divider mode'). Switch: the '3D' slider at the top of
  the game screen, Pause > 3D stereo (with Eye distance 6.3 cm, Depth 2x, Screen width sliders), start menu row, or `#stereo`
  (`#nostereo` forces off); saved in localStorage `skh-stereo`. Method: the screen is a window; each eye camera = game camera moved
  ±0.063*depth/2 m sideways with an off-axis frustum (setViewOffset) whose centre sits half an eye distance from the divider, so far
  things are one eye distance apart on the glass (parallel eyes, no toe-in). Eyes render into two half-width HalfFloat MSAA targets
  (STEREO.rtL/rtR) and a QuadMesh composites them with renderOutput (ACES + sRGB) straight to the canvas. Screen width: Tab S10+/S9+
  detected as 26.7 cm (12.4", 2800x1752), Ultra 14.6" as 28.6 cm, else guessed from CSS px. Frame rate: half the width per eye, so each
  eye's frustum culls ~half the scene; one shadow pass per frame (autoUpdate off for the right eye); world matrices updated once
  (render wrapper treats STEREO.L like camera); water reflection per eye at the eye target's size (RB._updateResolution patch, its
  camera.far/still-skip now per camera C). Adaptive resolution/view range still apply. In stereo the HUD texts, map, clock and bird
  mark are hidden; a black 4 px line marks the centre. Code: STEREO settings in blk_W.js (after resize), stereoRender/stereoUi in the
  template just before the frame loop. `node tools/bench/bench.js <spot> --stereo` benchmarks it.
- 2026-12-19: Cormorant, tern, wheatear; four new birds (thread 'Rebuild all species'). Cormorant: the lab now renders the standing
  pose the game uses (piv .72), 86; thighs run up into the belly, thicker tented tail. Common tern 76 -> 86: deep + posture
  (plumper, breast a little raised, low on short legs; cap line follows S.hshift); the colony's flying tern takes flyLevel/shoulder/fish
  tip from its own spec SF0. Wheatear 84 -> 85 (shape 65 -> 85): small-bird carriage. Oystercatcher 92, sandpiper 88, redshank 89
  left as they are; shore-bird draw budgets raised to 19 (jointed walking legs). New, from the islet thread's draft
  (claude/new-species-draft), reworked on today's main: tylli (shore kind 'rinplo': run, stop dead, quick peck), räyskä (CASP: standing
  and flying model, patrol/hover/plunge/rest, flapPose with FLAP.caster), tervapääsky and haarapääsky (AIR: instanced, three baked wing
  poses; shorter notched swift tail, thin swallow streamers; airModel(sp,pose) for the lab). Voices via BVOICE (recordings exist).
  Workflow: lab.pose "fly" picks flying photos (report.POSE relaxes the compact-outline rule), lab.el sets the camera elevation.
- 2026-12-19: Grebe and mute swan after photos of swimming birds (thread 'Rebuild all species'). waterMake: grebe with a higher,
  rounder back, thicker lower neck, browner back, floating higher (waterline .42); swan with a high rounded back rising to the rear,
  wings arched over it, cocked tail (lneck tailRest), slimmer upper neck, a shorter head with the bill as long as the rest of the
  head, orange-red bill with a smaller black knob, waterline .27. Reports (spring, swimming): grebe 76 -> 83, swan 82 -> 84.
- 2026-12-19: Ducks after photos of swimming birds (thread 'Rebuild all species'). Workflow: a species with lab.pose "swim" in
  refs/species.json gets its whole-subject photos from the "swim" view (fetch.py), and the lab cuts the render at the maker's waterline
  (r.wl; SPECIMEN(i,{whole:true}) keeps the underwater part), so report.py compares like with like; spring photos (breeding
  plumage, the game's default month). BSPEC.duck options headS (head larger about the neck top), len (body shorter behind the
  breast), deep (higher back, wings ride up; via birdCarriage); head colour patterns stay in unscaled coordinates. Tufted duck,
  eider, goldeneye: compact, high-backed, bigger heads, floating higher (waterline fractions .3/.3/.32, goosander .36); male tufted
  duck has white flanks over the lower wing. Lab shows two males to one female. Reports (spring, swimming): goosan 85 -> 89,
  tufduc 77 -> 83, eider 79 -> 87, goldeneye 92 (the old standing-photo numbers for these were not comparable).
- 2026-12-19: Small birds after the photos (thread 'Rebuild all species'). birdCarriage posture gained `crouch` (that share of the
  tarsus hidden: body lower on bent legs) and `tail` (how much of the pitch the tail follows). BSPEC.robin(O) applies ROBC (plumper,
  wings over the tail, crouch .4, tented thicker tail); BSPEC.robin({raw:true}) is the plain shape that pass() (great tit, sparrow,
  blackbird) and BSPEC.wheat scale from; pass({car:{deep,wst,crouch,pitch,tail}}) applies the carriage after scaling. Blackbird
  pitched forward to horizontal with the tail in line; great tit darker with a dark tail and white outer edges; sparrow greyer-buff,
  male with a broad chestnut head side, black lores and bib, stronger back streaks; houspa/blackb take {male:true|false} (lab: two
  males to one female). Reports (summer, 30 photos each): robin 84 -> 90, gretit 76 -> 82, houspa 72 -> 82, blackb 69 -> 86.
- 2026-12-19: Jackdaw, magpie, feral pigeon after the photos (thread 'Rebuild all species'). The gulls' carriage code is now a shared
  helper birdCarriage(S,{deep,wst,posture,nk}) above BSPEC (plumper middle body, folded wing drawn out over the tail, body tilted up
  about the hip with the head kept level); gull() calls it. BSPEC.jackda/magpie wrap corvid() with it (corvid() itself, which the
  flight thread's crow flier uses, is unchanged); jackdaw tail a little shorter and tented. BSPEC.rocpig(O): same carriage, tented
  tail, darker, and O.vary = the individual: blue-bar (half), chequered wing coverts (a third) or dark birds, each a bit paler/darker,
  plumper/slimmer, more/less upright; city pigeons get a random one. Reports (summer, 30 photos each): jackda 74 -> 86,
  magpie 81 -> 93, rocpig 73 -> 84. Triangles unchanged.
- 2026-12-19: Island walkways and roofs (thread 'Island ground photos'). lab.py path_mask(): paving = grey, smooth, mid-light ground,
  voted over all 7 photo years where the spot is neither shadowed nor under a crown (spring shows paths under summer leaves, summer
  those in spring shadow), plus OSM highway lines as a prior (osm_paths); closed across gaps, small bits dropped. clean_paths(): the
  walkway gets an even tone from its clean sunlit parts (~1.5 m eased to ~8 m) plus the fine texture where clean, and noise with the
  path's own grain where a shadow, crown, branch shadow or stain was. Roofs: the photo's roof pixels are kept in data/orthohd inside the
  game model's buildings (that ground is never seen), and buildTiles' roofHD() puts the 5 cm photo on upward faces 2-30 m above ground
  wherever the 5 cm layer is loaded (the old roof atlas was 256 px per tile). Lifted shadows now take their hue from the sunlit ground
  round them (no teal/pink casts). Tests: gameshot.js now teleports the player under the camera (window.__tp) and waits until the 5 cm
  canvas has recentred and loaded (window.__OHD); without that wait the ground looked blurry and roofs bare (stale canvas, not a bug).
  gameshot now applies the game's ACES + exposure. WebGPU Ultra headless: 0 errors, roofs and walkways seen.
- 2026-12-19 (v0.342): Sun shadows from three maps (SUNS in blk_W.js; owner chose 'near cascade + cache' = shadow option 2).
  near: 40 m box reaching 12 m ahead of the view, 2048 -> 2 cm texels. Its still casters go into a cache RT (NC) redrawn only when the
  box has moved 3 m / the view turned / the sun stepped / a cached caster moved / every 150 frames; each frame the cache depth is copied
  in (renderer.copyTextureToTexture, depth32float) and the moving things are drawn over it. still: 160 m box (2048 mobile, 4096
  desktop), still things only, redrawn after 8 m / sun step / a still caster moved / every 150 frames; still things now cast shadows to
  70 m (was 42). mov: 160 m box at 1024, moving things whose shadow is not wholly inside the near box, every frame. 'Moving' = world
  matrix (or instance matrices) changed on 3 checks in a row (shMv); single changes only ask for a redraw. Shading: near map inside
  its box (smoothstep blend at 80-96% of the half-size), else min(still, mov); 4 hardware-filtered compare taps (1 for mov) instead of
  PCFSoft's 16. Own SunPart.setupShadow samples depth only (three's samples a colour texture too: 3 maps went past WebGPU's 16
  textures per shader). Own drawWith() replaces three's updateShadow (its module-level shadow material is made in its setupShadow).
  Headless WebGPU Ultra (#test, Korkeasaari start): shadow work per frame 171 draws / 260k tris vs 227 / 514k with #oneshadow; of the
  near map's ~137 draws, ~110 are the player rig (next cheap win: a merged shadow proxy for the player). SUNS.why/ncRedraws count redraws.
- 2026-12-19: Island ground (thread 'Island ground photos'). Korkeasaari, Hylkysaari, Mustikkamaa ground redone from the City of
  Helsinki orthophotos (kartta.hel.fi WMS Ortoilmakuva_<year>_5cm, CC BY 4.0) without trees, tree shadows or building shadows.
  Lab in `tools/ortholab/` (fetch.py -> landmask.py -> lab.py -> export.py; showcase.py (sample tiles + whole-island mosaics `name:@area`) + `ortholab.html` before/after viewer;
  gameshot.js = WebGPU Ultra headless screenshot). Work files in $OLAB (default /tmp/olab, re-fetch ~10 min, 1300 photos).
  Method: the leaf-off 2026 photo is the only picture (newest bridge landings, paths visible under bare trees); 2019, 2021-2025
  only help find crowns and shadows. Shadows must attach to a caster toward the sun (game model buildings, crowns); lifted in
  linear light with one sun/sky ratio per photo measured across shadow edges, capped at the local sunlit level. Evergreen
  crowns (green in 2026 and crowned in 2+ summers), model buildings and deep forest shadow are filled from nearby sunlit ground
  (smooth colour + high-pass texture patches). 'summer_look' greens vegetated ground toward the 2021 lawn colour. Water kept.
  Game: blk_OH.js (//@OH) keeps a 4096 px canvas of 204.8 m round the player from data/orthohd (Korkeasaari 2048 px per 102.4 m
  tile = 5 cm, others 10 cm) and orthoMat blends it over the 0.5 m photo (less procedural grain/cover there). data/islandtrees.json
  (9.6k crowns: evergreen/leafy/bush, radius) replaces the random trees inside the three island boxes. Tested WebGPU Ultra headless:
  0 errors, 5453 photo trees planted. Known limits: filled ground under spruces is soft, some bare deciduous branch lines remain,
  teal artificial turf patch at Mustikkamaa, fill stripes inside building footprints (hidden by the buildings).
- 2026-12-19 (birds first, Jouko: trees and plants after the birds). Hooded crow (crowModel): the report's photos showed a bulkier bird
  held tilted with long black wings; body sections deepened, GREY darker, folded wing outline stretched to near the tail tip and lower
  on the flank, tail tented, stouter tarsi, and at the end of crowModel everything on bodyG is turned .26 rad about the hip (head kept
  level, tail rest angle kept in tI). Score 72 -> 83. Great black-backed gull heavier/blacker/pinker legs (84), lesser black-backed 82.
  Shore birds (oystercatcher, redshank, sandpiper, wheatear) walk with bending legs: legRig()/legRigPose() in blk_CO.js give a live
  birdModel (S.jointed) the same heel joint and gait as the colony gulls; lab `RIGWALK(kind,phase)`.
  Workflow fix (tools/lab): bird reference photos were often cut out with their perch (bike racks, fences, posts) and CLIP files dark
  birds' cut-outs under "head". Now whole-bird candidates are ranked by the side-view probability, and a bird cut-out must be a
  compact blob (area/convex hull > .52, height/length .3-1.45) and not read as an object or a group. Crow: 30 usable photos, was 5 bad
  ones. The five gull sets were fetched with the old rule (some perches in them); refetch when next touched.
- 2026-12-19 (mustikka and puolukka, Jouko: "build plant models for mustikka and lingonberry and place them in realistic manner"):
  blk_PL.js kinds 3 and 4 (PLK), ground plants like the ferns (leaves only, near + medium detail, nothing far: beyond ~58 m the ground
  texture carries it). A patch (berryModel) is a few flat canopy tiles plus upright sprig cards, 116 / 96 triangles near, 32 medium;
  texture plBerryShrubC is painted in the month's own colours (plSeason: bilberry fresh green in May, berries July-August, red in
  September-October, bare green twigs in winter; lingonberry evergreen, pink bells in June, red berries August-October).
  Placement in plantsPlace by tree species from the tree hash (woods only: 3+ trees within 9 m): bilberry under spruces (and some under
  birches and pines), lingonberry under pines and dead pines; ~1300 + ~1600 patches on the map. The island-ground thread has no
  vegetation-class map (its data are ground photos and crown positions), so the trees decide. Reports are weak (56 and 49): the
  reference photos are close-ups of sprigs, the model is a carpet patch seen from standing height; only 24 and 40 summer photos passed.
  Seen in the game only in two rough headless shots (Mustikkamaa wood): needs Jouko's eyes on the tablet.
  Test hook: `__benchGo([x,y,z,lookx,looky,lookz,fov])` now also takes a custom camera (teleports the player there).
- 2026-12-19 (gulls, continued): the same `deep` + `posture` body for kalalokki (score 75 -> 93) and harmaalokki (76 -> 94; lbbgul and
  gbbgul inherit it, no photos fetched for those yet). `vary:n` in gull() makes individuals differ (size +-6 %, plumpness, how upright,
  neck drawn in or stretched, mantle tone); used by the city gulls, the islet's big gulls and the lab (species.json make uses `vary:i+1`).
  Colony black-headed gulls are instances of one bake, so they vary by instance scale (b.sz, b.ft). refs/comgul.json and refs/hergul.json
  hold the 50 summer photos each (19 and 10 usable whole views).
- 2026-12-19 (black-headed gull body, species workflow): the report said the standing gull was too long, flat and leggy (shape 19/100).
  gull() takes two new options, used by BSPEC.bhgul so far: `deep:[side,top,bottom]` (plumper middle body sections, all variants) and
  `posture:{pitch,drop,tib}` (standing carriage: body, wings, tail and under-tail rotated up at the breast about the hip, lowered on the
  legs, shorter bare tibia; the head stays level on the moved neck point). Posture is skipped for `noWings` (flying, far) unless
  `stand:true`, and for `level:true` (sitting and swimming colony birds; COL.neckS is their neck point). City gulls afloat are levelled
  by rotation (spec.pitchUp). Score 78 -> 93 (shape 80), same triangles. Individuals are still identical (variety is the next step);
  comgul/hergul/comter do not use the options yet.
- 2026-12-19 (walking legs; Jouko: "make sure it bends naturally when the bird walks... analyze video"): the gait was read frame by frame
  (25 fps) from a Commons video of a black-headed gull walking side-on ("Juveniele kokmeeuw-4961784.webm"). One step takes ~0.3 s; a foot
  is planted ~60 % of the cycle while the tarsus sweeps from ~30 degrees ahead to ~30 behind with the leg straight; at lift-off the heel
  rises and the toes peel off and fold; the heel flexes hard and the foot swings through lifted (up to ~45 % of the tarsus length) and far
  forward, the tarsus near horizontal; then it stretches down and the toes spread just before landing. In the game: birdModel's leg skin
  is two pieces meeting on a ring at the heel (userData.lp 'lo'/'up', toes 'ft'; merged as before unless S.jointed) and it records the
  joints in legs[i].userData.leg (ankle A, heel H, hidden knee K). blk_CO.js: colLegBuild() bakes the three pieces per leg (plus a ball
  in the heel) and colLegPose() poses them by two-bone IK from the knee (heel bends backward, the hidden knee gives up to 20 % extra
  reach and comes forward in the swing), feet planted with no slip (stride = speed x stance time; walk 1.7 cycles/s, seek 1.25), toes
  kept above the rock. The sleeping bird's tucked leg now only shows its feathered thigh. Colony gulls only so far (8 leg draws instead
  of 4); the shore birds' legs still slide (blk_CO ~line 733) and should move to colLegPose when those species are rebuilt.
  Lab: `WALK(phase,{wm,sleep,az,size,c,r})` in treelab.html?one=bhgul renders the colony gull at any phase of the step (same code).
- 2026-12-19 (v0.346): Silver birch rebuilt with the species workflow (birchCrown, birchTex in the template, before clumps()). The stem
  runs to the top (trunk h 19), 13-15 steep branches arch out and droop, and the leaves are hanging-twig curtain cards (a drawn
  256x512 texture of pendulous twigs with small leaves) instead of round leaf blobs; no solid core (two slivers inside the stem keep
  the core mesh alive), `env` returned for the far crown. Score 63 -> 76 (photos against photos 82-91); near 3080-3824 tris
  (budget 4100), mid 440, far 92. Leaf colour '#7f8c70' (the old green was far too vivid against the photos). TREEDEF fields new:
  cardTex, midKeep, midSc, midScY (midCards can now scale width and height separately). LODK.koivu refitted by eye and by average
  crown colour in the lab (near 55,86,50 / mid 53,77,43 / far 52,85,54). TREEDEF_EXTRA's multi-stem birch still uses clumps().
  FIX found on the way: medium-detail trees had NO TRUNK whenever near trees of the same species were on screen (all species):
  mid.wood shared the near trunk's material, so WebGPU drew it with the near mesh's instance buffer. It has its own material now.
  In-game: bench at Mustikkamaa, no errors; not yet seen on the tablet. Still to do for birch: seasons (bare in winter, yellow in
  autumn, light green in May), downy birch form for wet ground.
- 2026-12-19: Bird flight redone + city fliers (Jouko: redo the flying animations after video; flying crows and gulls elsewhere
  without tanking fps). New `tools/src/blk_FL.js` (`//@FL`): one wingbeat model for every flying bird, `flapPose(sp,b,h,mode)` with
  per-species `FLAP` numbers from radar/field studies (Bruderer et al. 2010; Pennycuick) and a slow-motion Commons film of Helsinki gulls:
  gulls 2.8-3.4 Hz, tern 3.3, cormorant 5.1, crow 3.9, waders 5-11; downstroke ~55 % of the cycle, the hand lagging the arm (a wave out
  along the wing), wrist flexed and hand swept back on the upstroke (hard in crows), twist, body heave (big in terns); modes flap,
  climb, take, land, hover, glide, soar, flex (fast glide, hands back), dive; flap-gliding spells per species (`flapGlide`). `wingQ`/`wingSet`
  turn a pose into arm/hand rotations. Colony gulls, terns, cormorants (take-off run, glide in, braking flare) and shore birds use it; the
  colony and tern flying bodies are levelled (`flyLevel`: body axis tail-to-breast horizontal, they flew 14 degrees nose-up).
  City fliers: a pool round the player (ultra 6 crows, 5 herring, 4 common, 5 black-headed gulls; fewer on lower quality), each species
  one instanced body (noLegs far bake) + 4 instanced wing parts (<=28 draw calls, a few thousand triangles). Gulls keep to water and
  shores, flap-glide, circle up soaring, black-headed gulls in loose groups; crows cross land on steady beats, sometimes pairs. They keep
  above a 12 m grid of building tops (`flyGrid`, from BLD) and trees. Sitting crows/gulls you come at fast (or walk right up to) fly up and
  away (`flyLaunch` from crowsUpdate); when a sitter is placed, sometimes a flier comes in and lands there (`flyMaybeLand`). Flying hooded
  crow: `BSPEC.corvid` (exposed for this) with grey/black colours. Lab: `node tools/lab/flight.js SPECIES "mode:phase,..." out.png az el`
  draws pose sheets in WebGPU (treelab.html now also holds blk_FL.js; `window.FLIGHT`). Debug: `window.__FLY`.
- 2026-12-19 (v0.344-345): Bird legs (Jouko: the kink at the gull's "knee" looked unnatural; check the other birds). Photos of standing
  gulls show one nearly straight stalk with a small knob at the heel; ours was three mismatched cylinders bent 40 degrees. birdModel
  legs are now one continuous skin along a curve (foot -> heel -> bare tibia -> inside the belly), tarsus 3.5 degrees back
  (LG.back, default .06 of its length), tibia 11 degrees forward (LG.fwd, default .2 rad), heel swelling x1.34, same triangles.
  The feathered thigh lies along the tibia round the skin; gulls show more bare red tibia (tib .03) and a small white belly-feather tuft (was a leg-coloured tube). Crow (own
  model): leg feathers taper onto the tarsus, small heel knob. Checked in the lab in WebGPU for bhgul, hergul, comter, oyster,
  cormor, robin, rocpig, hoocro; in-game at the islet no errors (bench). Not yet seen in-game close up: colony gulls' sheared legs
  (colLegs) and walking, where the heel should flex more than standing.
- 2026-12-19 (v0.341): Shadows, two fixes (thread 'Research sharper, smoother shadows'). (1) Leaf and needle cards now cast shadows
  through their texture holes (leafShadows(): material.shadowNode that discards texels under alphaTest). three r170's WebGPU shadow
  pass draws every caster with one plain override material that ignores alphaTest, so each card shadowed as a solid rectangle and
  tree shadows were flat blobs; now they are dappled. Rescans every 5 s for new cards; `#noleafsh` A/B switch. (2) Shadow-box texel
  snapping used a fixed 84 m / map size; on Ultra the box is 160 m, so it moved in half texels and edges still crawled. Now one real
  texel. Checked in WebGPU Ultra headless (mobile emulation, 2048 map): 65 materials get the node, no errors, dappled shadows seen.
  Bigger options (near cascade, cached static map = option 2) reported to Jouko, waiting on his choice.
- 2026-12-19: Species workflow built (see Testing and refs/README.md). Only game change: the `#bench` device benchmark (BENCH, benchStep). Trial on silver birch in the
  lab only (not shipped): crown clumps widened and leaf colour greyed ('#8a9f63'), same triangles: score 63 -> 71, but it looks
  patchy; the clump builder cannot reach the photos (hanging branchlets, one continuous crown), so birch needs a new builder.
  Baselines: birch 63, black-headed gull 78 (shape 20: too long and level, wing tips far past the tail, every bird identical).
- 2026-12-13 (6): Scope backpack (Jouko): harness on the torso (scHarness: padded shoulder straps over the shoulders and down the
  chest, chest strap with buckle, waist webbing to the bottom of the legs, two cradles), pushed out over the overshirt (SCHX/SCHZ*).
  Tripod sits closer and straighter on the back. Take-off is now part of the set-up timeline (TSA=1.5): unclip the chest strap
  (both hands, 0-.45 s), slip the left strap off (hL turned about the top of the back), swing the pack round the right shoulder
  (scSwing, pivot SCPIV) while the left hand reaches for it; then the old sequence (lift, legs, set down, head). Pack-up runs it
  backwards, so the pack goes back on. Checked in WebGPU Ultra: carried view with straps OK; take-off frames shot but not yet
  reviewed when pushed. Open: check the swing on the tablet (pack may brush the arm), strap colours look light in the headless
  read-back only (tone mapping of the harness, not the game).
- 2026-12-13 (5): Bird quiz in binoculars/scope (Jouko): 'Tell answer' now marks the answer bird in the view (pulsing amber
  ring + Finnish/English name, 3 s, follows the bird: birdMark/birdMarkUpdate, drawn right after the render while the narrow
  camera is set). The button then reads 'Next bird in view' (or 'Show it again' with one species): each press names and marks
  the next species seen in the view. binoSaw() now also takes the bird's position (crows/pigeons etc., colony centre, cormorants).
  Checked headless in WebGPU Ultra (two fake sightings: second press switched to the second species, ring at its spot).
- 2026-12-13 (4): Spotting scope round 2 (Jouko, tablet feedback): on foot no slope force (you no longer slide down a slope
  standing still; Pl.v snaps to 0 under .05 m/s). Tripod now carried folded on the back (scope tipped up along the column).
  Two buttons beside the binoculars: set up / pack up (tripod icon, Y) and look (scope icon, T). Set-up animation (TSET 6.1 s,
  scTripodAt(t), scHandsAt(t)): reach over the shoulder, swing it round the right side to the front, hold it by the head while each
  leg's two twist locks open and its sections slide out to the length that leg needs, set it down while spreading the legs (feet
  never below groundTop), level the head, step back. Pack-up plays it backwards (walks you to the set-up spot first, only within
  2.2 m). Arms by two-bone IK (scArm: shoulder quaternion + elbow hinge, elbow pole out/down), body stoops/crouches as far as the
  lower hand must reach (scReach). Rig signs (measured): torso.rotation.x > 0 leans BACK, hip.rotation.x > 0 swings the thigh
  forward, face looks to -z. The pose overrides are undone at the start of the next frame (scopePre restores SCOPE.poseSave) so
  walkAnim's easing does not build on them. Hinge height = your standing eye height - .2 m - eye-above-hinge, so you stoop to the
  eyepiece; look (only within 2.2 m) walks you round the tripod (waypoint beside it) to the stand spot found by solving the stoop
  (scEyeSolve: binary search on the bend so the eye meets the eyecup), stoops 1.1 s while the camera moves to the eyecup looking
  into the eyepiece (third and first person alike), then the round field opens from a small bright disc (scCircle). Look again or
  move the stick: the disc closes and you straighten up. While looking, the stand spot follows the aim round the tripod. The tripod is
  solid (scopeHit in blocked()). The stick is taken over while the scope moves you (SCIN in updatePlayer). Test hooks: window.__SC
  (rig, SCOPE, scopeSetup, scopeLook, TSET), window.__SCNOCAM (no camera blend, for side-view shots).
- 2026-12-13: Spruces darker at every distance (owner's Mustikkamaa screenshot: far spruce cones pale mint, lighter than the
  broadleaves). The full spruce itself was too light (lighter than alder in the lab), mostly from sky reflection on the up-facing
  sprays: spruce cards roughness 1, envMapIntensity .45, colour (.55,.62,.55) (was 1.05,1.08,1.05); far crown factor 3 -> 1.6 and
  LODK refitted. Now spruce near ~(32,57,41) vs alder (30,49,36) in the lab, far within ~15%.
- 2026-12-13: Garden and woodland plants (tools/src/blk_PL.js, marker //@PL; build.py pastes it): lilac (syreeni), rhododendron,
  ferns (ostrich + lady/male fern), and rowan flower corymbs / berry bunches (rowanFruit, tree mesh `fr`, near + mid). Seasons from
  MONTH(): lilac, rhododendron and rowan bloom from late May (early on purpose, owner's wish) through June; rowan berries yellow
  July, orange-red Aug-Nov, few dark Dec-Jan; ferns light green May, yellowing Sep, brown Oct-Nov, gone Dec-Apr. Three detail
  steps (near models / midCards subset / far blobs for shrubs). Placed at park/garden edges (lilac clumps and hedge rows),
  rhododendron groups under park trees, Mustikkamaa + Korkeasaari by the paths, fern patches under trees in all woods.
  Shrubs collide (addCol). Instance capacities kept <= 1000 (three r170: up to 1000 instance matrices go in a 64 KB uniform
  buffer sized by capacity; more = invalid bind group, black frame in WebGPU). Lab: treelab.html?plants=1&month=N, sp=pihlaja for
  the fruit. References: /mnt project files plants/.
  FIX (owner): plants stood on tram tracks; plantsPlace now skips nearTram(x,z,4.5) and Hylkysaari's building, like the trees. TODO: check in-game views in WebGPU Ultra (/tmp gameshot recipe:
  patched Renderer.render to a HalfFloat RT), frame cost; console shows 4x 'uv/normal not found' warnings (check if from PL).
- 2026-12-13: WebGPU bug found with the WebGPU tree lab: three r170's WebGPURenderer draws an InstancedMesh with count 0 as ONE
  instance (slot 0; getInstanceCount uses count>1?count:1). Every empty tree/bush mesh (each species x variant x near/mid/far)
  drew a stray stale tree, and in the lab they piled up at the origin into a mixed-species blob. placeTrees now sets
  visible=count>0 for tree and bush meshes. Any other InstancedMesh that can reach count 0 needs the same.
- 2026-12-13 (islet 5): Shore birds (blk_CO.js: BSPEC.wader + WCOL, BSPEC.wheat from the robin, SHORE, shoreUpdate): meriharakka pair
- 2026-12-13 (islet 6): Water birds (blk_CO.js WATER/waterUpdate, BSPEC.lneck): haahka drake party + ducks with a duckling creche (months 4-6), telkkä pair, silkkiuikku pair with head-shaking courtship, kyhmyjoutsen pair upending (thicker neck). Ground birds livelier: standing/sitting gulls and terns turn now and then, partners and loafers walk short hops and peck (b.wk, b.peck), shore birds look about (head saccades). Bobbing toned down: the sea mesh is flat, so rideSwell heaves at most +4 mm / -18 mm and tilts at 45% of the swell slope. swimStep now takes a species profile (SWIMSP: gull, duck, goo, eider, grebe, swan, corm, chick): eased arcs (slow turns for swans), weave while paddling, zig-zag foraging, stroke surge (swan glides), loafing spells per species, personal spacing via SWIMMERS (eiders raft close, swans keep apart), ducklings dart and bunch on the mother. Tested headless in WebGPU (swiftshader): no errors.
- 2026-12-13 (islet 7): Islet relief: LUOTOF gets seeded detail inland (fades in over 1.5 m from the shore, at most ~15 cm): heights pulled part way to an 18 cm staircase (uneven shelves), low ledges along the WSW-ENE foliation, cracks along the grain and cross joints. Nests only on flat-enough rock (colFlat: slope and ledge test, relaxed in tiers until the count is met); nests and eggs tilt half the slope, sitters 35%. Near standing gulls: body baked without legs (Bn) plus one instanced mesh per leg (COL.legG, colLegs): each leg sheared so the webbed foot lies on the rock, stretched/bent to reach it, body nearly upright (8% of slope). Sleep: partners and loafers doze on one leg (b.slp, b.slLeg; head on the back), wake on alarm. Tested WebGL (pictures) and WebGPU (no errors).
- 2026-12-13 (islet 8): Naurulokki walk (colLegs, walking block in colUpdate): two gaits after Fujita 2006 (black-headed gulls head-bob only in the slow 'seeking' walk): b.wm 'walk' .15 m/s, 2 Hz two-step cycle, no head bob; 'seek' .09 m/s, 1.4 Hz, head down, thrust-and-hold head bob once per step, stops to pick. Turns on the spot before walking. Legs skew fore-aft about the hip (CLV.k), swing foot lifted 13 mm, stance foot still on the rock, each foot sheared to the slope where it lands. Waddle: roll onto the stance leg (.07 rad), yaw swing .05, body highest mid-stance. Far-LOD stick legs now reach the body (COL.legH from the leg bake).
- 2026-12-13 (islet 9): Floating heights from body shape (floatY: mid-body slice belly..back, frac under water: gulls .28, ducks .35-.4, grebe .5, swan .3, cormorant .6) for colony floaters, city gulls, ducks, water birds, cormorant. Legs (birdModel, all species): tarsus leans back to a heel joint, short bare tibia forward into the thigh. Walk: lift 24 mm, roll .1, yaw .07. Toes never in the rock: near feet lifted by the deepest toe sample (L.tp), far stick-leg birds stand on the highest rock under the toes (b.gyF). Scope: full-detail birds are those inside the view cone (CLV.f/cl), gulls and terns. Swan: feathered collar over the neck-body joint, bigger black knob. Picture-checked 2026-12-19 (WebGL; WebGPU no errors): swan collar and knob, eider waterlines, bent legs with feet on the rock all look right.
- 2026-12-19: PLAN CHANGE (Jouko): all bird species will be rebuilt from scratch in a new reference-photo workflow (target ~50 CC photos per species per season, iNaturalist API works; test and refine the flow first), in a separate thread. So räyskä, tylli, tervapääsky and haarapääsky are NOT on main. A tested-for-syntax draft of them (tylli run-stop-peck, räyskä patrol/hover/plunge/rest, swifts' screaming parties and swallows' low hunts as instanced 3-pose flyers, Xeno-canto voices caster/rinplo/comswi/barswa already in data/birds) is on branch claude/new-species-draft for the rebuild to reuse.
  on the islet, rantasipi (teeters, flicker-and-glide flight), punajalkaviklo (bobs when uneasy, flees first), kivitasku pair (upright,
  bobbing, tail fanning, insect flutters, short low flights). Seasonal (MONTH). Walking steps, probing, flights between shore points
  (islet rim, natural shores from STONES), fleeing by species distance. Voices (voicesUpdate/birdCall/BVOICE): Xeno-canto clips as 3D
  sound from each bird for terns, ducks, shore birds (alarm/flight = more often); binoculars count them (birdBino).
  tools/birds.mjs: new species redsha, rinplo, caster; ONLY=codes (workflow input 'only') fetches just those and merges.
- 2026-12-13: Tree colours matched across detail levels (owner: the swap popped). LODK per species = [mid rgb, far rgb] multipliers,
  fitted in the tree lab (tools/treelab/lodcol.py + lodfit.py, screenshots via tools/treelab/shot.js: average crown colour of near/mid/far at 60 m under the game's sunny light,
  factor *= (near/lod)^2, three passes). Far crowns now within ~3% of the full trees for every species; medium within ~10%
  (spruce/pine medium still a little lighter: their pale trunk shows more through the sparser cards). Measurements are noisy
  (cards are random per load). OWNER RULE (2026-12-13): test everything in WebGPU at Ultra like the tablet; the tree lab is still
  WebGL; moving it to WebGPU (off-screen RenderTarget, read back for screenshots) is the next tree item.
- 2026-12-13 (islet 4): Isokoskelo and tukkasotka (blk_CO.js, BSPEC.duck + DCOL colours, DUCKS). A goosander pair (sometimes an
  extra duck) and one or two tufted pairs off the islet every game, placed anew each game. Crest/tuft as small cone meshes on headG.
  Behaviour: the male follows the female (swimStep with the leader as home), goosanders snorkel then dive smoothly (18-42 s under),
  tufted ducks jump-dive (10-25 s) and sleep with the head on the back; all ride the swell; a swimmer near, or someone running at
  them, makes them swim off, and very close they dive. ducksUpdate is called from the main loop next to cormUpdate.
- 2026-12-13: FIX plain white buildings (Kalasatama, Merihaka, Hakaniemi shore; owner's v0.314 shot). Cause: not a WebGPU material bug;
  the city's textured LOD2 model has no facade photo for ~29% of its triangles (165k of 564k; new blocks and towers), all with the default
  grey 204, which buildTiles batched into one vertex-coloured mesh per 1.2 km square. Now (buildTiles, plainCols, winCanvas): each
  connected building gets a facade colour from PLAINPAL by its position (towers over 40 m: whites/greys only), and the batched material
  multiplies a 4x4 window texture onto walls only (face normal from dFdx/dFdy, u along the wall, v up from the ground aB). Same draw
  calls and triangles; one texture sample more on those meshes. Bridges (buildTiles(D.bridgeGeo)) keep their own colour, no windows.
- 2026-12-13: FIX medium trees white and untextured on the tablet (WebGPU; fine in the WebGL tree lab): their leaf material was a
  .clone() of the near cards' material; now a fresh M({...}) with the same map, alphaTest, colour and emissive. Owner's v0.314
  screenshot at Korkeasaari: 22 fps, 2441 draws, 7.9M tris.
- 2026-12-13 (islet 3): Feather care. Colony gulls (blk_CO.js): spells of preening (head to the back, into the breast or under the
  wing, with nibbling; heads only on the near LOD), ending in a shake (body shiver, fluffed); floaters bathe now and then (dip, roll,
  splashes) then shake. The template birds (crowAnim: gulls, crows, pigeons, small birds) preen and shake the same way.
  Measured the whole colony at ~0.57 M triangles from 30-40 m (was 1.36 M).
- 2026-12-13: Medium-detail trees (owner: the swap from far blobs to full trees was jarring; frame rate first). Per species one
  mid pair (built from variant 0, like far): every 3rd/4th leaf card of the near tree enlarged x1.45-1.6 (midCards), broadleaves
  single-sided + DoubleSide, conifers both faces and a shade darker; trunk + main limbs (clumps() now returns limbs; spruce its
  stem and dark inner cone in the bark mesh). No shadows. Bands: full = nearest NEARN within FULLD, mid = next MIDN within MIDD,
  then far. NEARN ultra/high/fast 260/170/90 -> 130/90/50, FULLD 70/55/38 m (was up to 350 m), MIDN 700/450/260, MIDD 260/200/140 m.
  Tris: spruce near ~7.3k / mid ~2k / far 48; pine 5.4k / 0.8k; birch 3.7k / 0.43k; oak 5.1k / 0.55k. Trees re-placed every
  FULLD*0.3 m of movement (was 28 m). Far crowns slightly smaller (x1.12 instead of 1.32) and far trunks lighter to match. Tree lab:
  `&far=3` shows near / mid / far. Not yet measured on the tablet.
- 2026-12-13 (5): Shores all over the map more varied (tools/src/blk_SH.js, marker //@SH; hooks in the template after SHT,
  in the stones section, orthoMat, the sea shader and distCull). References: Commons photos of Suomenlinna rocks, Mustikkamaa,
  Kruunuvuorenranta (riprap by the oil silos, Varisluodonlahti), Tullisaari, Kaivopuisto (project files shores/shore_refs.jpg).
  shoreTypes() picks a kind per ~4 m pixel of the GMASK grid: OSM wetland=reedbed (75), natural=bare_rock (665), beach/sand,
  else from slope (rise from the waterline), shelter (land share within 70 m) and slow noise. Kind goes to SHT.a (2 m grid, also
  under the water from the nearest land): 0 mud/reed litter, .33 sand, .67 cobbles, 1 smooth granite. Shore strength (natural
  soft ground near the water only; no paths, quays, Korkeasaarenluoto) goes to GMASK.b. Ground shader (shoreGround, inside an
  If so inland ground costs nothing): four shore tiles in the right half of the rock-cover atlas (now 4x2, no new texture
  binding), plus Baltic zonation by height: green film at the waterline, black lichen band 0.15-0.9 m on rock, orange lichen
  spots higher, a driftline of reed litter on soft shores, wet darkening. Sea shallows: bottom tinted by kind (dark stony,
  pale sand, brown silt), the wandering waterline coloured by kind. Common reed (Phragmites) belts: 25k clumps of two crossed
  alpha-tested cards (4 tris), only the nearest <=6500 (ultra) within 240 m drawn, refilled like the stones (reedsUpdate),
  no shadows cast. Riprap: grey blocky stones piled against built non-quay shore walls and up the bank (~2400, existing stone
  instancing). Flat apron quads (Rk/Sd in buildShores) are no longer made when the elevation model exists (the ground slopes
  in and is drawn as shore); raised natural shore faces use the Poly Haven granite photo with wet foot and black band.
  Cost: shoreTypes ~1.6 s at load; triangles +<30k (headless WebGPU Ultra view at Korkeasaari ~9.7M either way).
  Debug: #noshore turns the ground shore shading off; window.SHORE has cls/zone/reed/riprap.
  Headless WebGPU test (Jouko's rule: test like his setup, WebGPU Ultra): see section 1 Testing; one view per browser launch
  (a second far view runs out of memory at ~13 GB).
- 2026-12-13 (4): Red and green lateral sea marks redone after Finnish photos (Commons: "2 lateral and 2 cardinal marks in front
  of Helsinki in winter", "Lateral mark system A green starboard"; Jouko: the regular ones have no cone, a cylinder with
  reflectors near the top). Lateral spars are now the plastic viitta: a plain ~31 cm tube 2.4 m out of the water, rounded
  shoulder, dark cap, a ring of 16 vertical reflector strips under the shoulder, no topmark (OSM also lists none). Lighted
  lateral pillar buoys lose the topmark and get a round pillar. Colours: warm orange-red #d8381f, light green #4cbb57.
  All sea marks now keep smooth per-part normals (were flat-faceted). Cardinal/special marks unchanged (still topmarks).
- 2026-12-13 (islet 2): Kalatiira (BSPEC.comter in the template's gull block: black cap, red bill with black tip, short red legs,
  forked tail with streamers via tail.lenF/wF, long pointed wings WINGS.comter). Terns (TERN in blk_CO.js): 80-90 pairs on scrapes on
  the low flat rock; partners stand by, fish, or are away. Fishing: shoreline patrol 3-7 m up (TERN.shore), hover 5-10 m into the wind,
  step down, plunge, ~1/3 come up with a fish in the bill (swallowed, or carried home to the nest); mob intruders' heads.
  Counts per game: naurulokki 205-235 pairs, kalalokki 3-6, harmaalokki 2-4, selkälokki 1-3, merilokki 1-2.
  Seasons: MONTH() in the template: default the last week of May (Jouko), #month=N for another month, #month=now for the real date.
  Colony April-July; out of season loafers only (fewer in winter); terns May-August. winter() plumage follows MONTH().
  Frame cost: two LODs (up to 30 gulls / 16 terns within 16 m in full, the rest lo .15 without wings, eyes, and with stick legs:
  birdBake opt.far). Eggs drawn only within 45 m. Measured ~1.3 M -> about 0.5-0.7 M triangles for the whole colony.
- 2026-12-13 (3): Spotting scope (Jouko): button beside the binoculars (tripod icon) and key T. A high-end angled scope, 25-60x85
  (olive armour, domed coated 85 mm lens, pulled-out sunshade, knurled focus ring, rotating collar with Arca rail, 45-degree
  eyepiece with zoom ring and twist-up eyecup, peep sight) on a 3-section carbon tripod (twist locks, rubber feet, spider, centre
  column, fluid video head with pan handle). Set up 0.6 m in front of you (falls back closer if that spot is water or a step);
  each leg reaches the drawn ground top (groundTop) at its own length so the head stays level on slopes. It stays standing:
  press again within 2.6 m to look again, farther away to carry it; packed away when you are 150 m off. You leave the eyepiece
  if you move 1.2 m. View = binocular machinery with BINO.scope and BINO.mag (25-60): round field, apparent 64 deg, drag speed
  scales 1/mag, viewD() and bird spotting range scale with mag, tiny tremor, slight dimming above 40x. Vertical zoom slider on
  the right (60x top, 25x bottom, saved in localStorage 'skh-scopemag'), mouse wheel zooms. Test hook window.__SC.
  Model checked headless in a small three.js lab (lab page not kept in the repo); in-game only checked that it sets up and the
  slider works (SwiftShader is too slow to screenshot the narrow view). Not yet seen on the tablet.
- 2026-12-13 (2): Soundscape round 2 (Jouko): city bed x0.55 more within 520 m of Korkeasaari (KORKEA). Loud Spanish speech:
  crowd_1 (Market environment, Oscar de Ávila) and crowd_2 (Mexico City fair) dropped by Freesound id in ambInit and banned in
  sounds.mjs (`used` seeded with 139981, 623605, 537332); crowd/city queries Nordic first and avoid Spanish/Latin American
  places, speech, trains. More variants: city_traffic 6, city_calm 5, crowd 4. New 'tram_far' one-shots (rumble, wheel squeal)
  played at the nearest moving tram 35-260 m away (farTram(), ambx timer 20-60 s). Fetch with the sounds workflow,
  only=city_traffic,city_calm,crowd,tram_far,leaves.
  Fetched 2026-12-13 12:20; four results then left out by id (AMB_BAN in the template, same ids in sounds.mjs `used`):
  crowd_3 São Paulo market (speech), city_traffic_6 pile driver, tram_far_2/_6 (no tram). Now: city_traffic 5, city_calm 5,
  crowd 3 (Finnish Halloween walla, Cologne, French market), tram_far 4 (Turku 1968, Prague, tram stop, Amsterdam Spui).
- 2026-12-13: Korkeasaarenluoto rebuilt from real data (tools/src/blk_CO.js, data/islet/). Heights: the city's 2017 laser hillshades
  (azimuth 315 and 45) solved per pixel for slope and integrated by least squares, scaled to ~3.5 m above sea; 0.5 m grid, embedded as
  LUOTO (2 cm steps, base64). Surface: the 2021 5 cm orthophoto (data/islet/photo.jpg, green slightly grown per Jouko), with a detail
  normal map; under water plain granite. colRockH/colSkirt/colIslF read the grid; the rock runs on under water by distance to land.
  84 boulders traced by hand from the photo (LUOTO.rocks: x,z,radius,kind) as instanced lumpy stones; water ones show above the surface.
  Generic shore stones keep out of the islet box (colInBox). Signs (colSigns): 10 km/h waterway limit on two posts at the NW end, and
  the landing-ban diamond with text plate (1.4.-15.8.). Nests avoid boulders and move each game. WMASK over the islet comes from
  the grid; Hground there returns the grid height; TER.h is pushed 0.6 m under the rock so map ground never shows through.
  Posture on rock: sitters lie along the slope (colSlope) and are lifted out of hollows; standers keep legs upright on the higher foot.
  Nests: nestGeo (3 naurulokki makes: scanty/usual/bulky, plus a big-gull heap), laid along the slope (colLay), tinted per nest;
  2-3 speckled eggs (eggTex) in each, seen when a sitter stands.
  All birds on water (colony floaters, cormorants, the gulls in the bird block): swellAt (3 swell trains to the NE, size from
  cur.wave), rideSwell (pitch/roll with the slope, eased), swimStep (rest head-to-wind and drift, paddle, slow turns, keep off land).
  Disturbance: threat from distance to the islet, approach speed, running, being in the water or on the islet, plus contagion
  (fraction already up); each bird has its own tolerance (sitters highest, some never leave), alarm rises fast and settles slowly.
  Next: terns, ducks, article counts, then the shore and water birds Jouko listed (see project memory).
- 2026-12-13: Seabirds at Korkeasaari and new shore stones (code in tools/src/blk_CO.js, marker //@CO, plus small changes in the template).
  Korkeasaarenluoto (OSM way 1064075592, COLONY in the template): a black-headed gull colony (225 pairs in 2016 per the city's
  nature-reserve decision; common terns up to 90 pairs, 1-3 pairs each of herring, lesser and great black-backed gull). The islet is
  drawn as a granite dome (colRockH, Poly Haven texture) and the terrain there follows it; no trees on it. ~80 nests, one bird of each
  pair sitting (standing now and then), many mates beside them, floaters on the water, ~22 in the air circling, gliding and landing; all
  instanced (about 15 draw calls for the whole colony, shadows only within 70 m). Breeding hoods all year (gull() takes summer:true).
  Alarm: within ~70 m of you birds go up and mob you; calls from the colony (bhgul clips, max 4 at once). Companions: 3 herring,
  2 lesser black-backed (new spec BSPEC.lbbgul, a gull() variant) and 1 great black-backed pair (BSPEC.gbbgul) baked into one mesh.
  Common terns not added (would be a new bird model; ask the owner). birdModel takes lo (detail), sepWings, noWings; wingGeo() builds
  open wings (arm + hand, fingered primaries for cormorants).
  Great cormorant (merimetso, BSPEC.cormor, the owner's exception to "no new birds"): 6 birds (4 on fast) round the islet: swim low
  with the bill up, jump-dive (ripples), 18-48 s under water, sometimes surface with a fish, take off with a run over the water, fly
  low with neck out (separate flight model), land on big stones standing out of the water or the islet shore, stand upright with the
  tail propped and hold the wings out to dry (sometimes waving them), preen, then fly back to the water.
  Half of them (c.roam) live round the islet; the other half turn up wherever you are: once >550 m away and unseen they move next to a
  big stone off a natural shore 80-350 m from you (perches over the whole map: stones standing out of the water, flat top by raycast).
  Shore stones: six shapes (round, blocky with joint planes, slab, long, cleft, tall), four CC0 granite photo textures from Poly Haven
  (data/tex/rocks, sources in SOURCES.txt) with box-projected UVs, per-stone texture shift and tint (instanceColor + 'iuv' instanced
  attribute, refilled in stonesUpdate); stones on the islet whitened by the gulls. Extra stones in the water off gentle shores
  (count from how fast the land rises inland; none off steep or quay shores), pebble to boulder size, on the seabed().
- 2026-12-13: GPU A/B switches for the tablet (nologz, pcf, noshadow, norefl, res=N). Jouko's Korkeasaari #fps shots on v0.300 (15-19 fps, 5-9M tris, adaptive res and view already at their floors) say the tablet is GPU-bound; these switches find which GPU cost to cut. Headless check with nologz&pcf: no errors.
- 2026-12-13: Owner chose to KEEP the procedural trees (no Poly Haven models). Alder, aspen, rowan and oak reshaped (crowns were
  small balls high on bare poles): alder egg-shaped to conical crown down to a third of the height; aspen narrow open crown in
  the upper half; rowan trunk 6 m, open rounded crown from ~4 m with hanging leaves; oak broad deep dome, trunk 6 m.
- 2026-12-13: Background soundscape (Jouko): no trains in the background beds. leaves_1 ("truck passes ... distant train
  whistle") played in every wooded spot incl. Korkeasaari; ambInit now drops any credits.json entry whose title says train/rail/juna
  (AMB_NOT; tram_* files exempt), and the sounds.mjs 'leaves' entry avoids train/truck/traffic/road titles (refetch: sounds
  workflow only=leaves). City bed (city_traffic, city_calm) x0.8 everywhere and down to ~x0.45 away from the core:
  remote = .6*(1-buildings/paving) + .4*distance from CITYC (Railway Square/Kauppatori). Birds and wind unchanged on purpose
  (Jouko: nature was fine; wind must follow the weather). Trams and other placed sounds unchanged.
- 2026-12-13: Foliage too dark, found in the tree lab under the game's lighting (sun 3.6x2.4, exposure .56, ACES): a dark green
  canvas texture times a dark green colour, and see-through texels stored black so the mipmaps blended leaves with black.
  Now: light, near-neutral leaf and needle textures (leafCanvasL, needleCanvasL) tinted by the species colour, see-through texels
  carry the average colour (texA, a DataTexture; also the spruce texture), and dark-leaved species lifted toward birch
  (lift = .85*(.39/luminance)^.6, same lift on the far crowns). Scots pine after Finnish photos: crown in the top third of
  flat tufted pads in loose tiers (clumps(...,'flat'), card normals up), 2.4k -> 5.4k tris. Silver birch: taller (trunk 16 m),
  narrow airy crown down to ~40% of the height, more yellow-green. Far trunks lighter (pine orange-brown). Bushes share the new
  leaf texture (colour x.6).
- 2026-12-13: renders after the frame's own render (shadow map, reflection, mirrors) skip three's whole-scene world-matrix
  update (scene.matrixWorldAutoUpdate off for them, MWF/FRAMEN): updateMatrixWorld 10% -> 6% of frame CPU in the profile.
- 2026-12-12: Norway spruce redone after reference photos of spruces in Finland (iNaturalist, CC BY/CC0: observations
  245212047 Markus Lampinen, 296330841 and 352044129 Pyry Liedes, 366355238 Martin Kalfatovic, 194454121 Teemu Kurppa,
  154126613 Alex Sosnovshchenko, 29580697 and 67037657 CC0; used only as reference, not shipped). Wider crown (R 3.8 -> 5.4 m),
  crown lower to the ground, ragged outline (branch lengths vary, some long), whorls ~0.5 m with smaller branches between, each
  bough three overlapping sprays rolled round it plus two deeper hanging curtains, new needle texture with gaps between shoots.
  Far spruce: four ragged stacked cones sized from the near tree's envelope (S.env), lit like the near boughs. Near tris per
  spruce ~8.6-11k -> ~7.2-8k. Commons API was rate-limiting (429) from the container; iNaturalist API worked.
- 2026-12-12: lodified things (tram sections, parked cars) not drawn at all beyond 1.4 km (lodUpdate, L.gone). Distant water
  reflection also leaves out cars (except the one you drive) and the player unless within 7 m of water (reflAway).
- 2026-12-12: shadow map drawn once a frame instead of twice. three r170 redraws it on every render() call and the water
  reflection is a render nested inside the frame's render, which bumps the render id, so the main pass redrew the whole
  shadow map again after the reflection. Now renderer.render is wrapped to note the frame the sun's shadow camera drew
  (SHF/FRAMEN), and sun.shadow.autoUpdate is off for the rest of that frame (the reflection draws it if it comes first).
- 2026-12-12: draw calls roughly halved in the view and the reflection. Water reflection skipped entirely when no sea is in
  view (seaInView: rays through a 14x9 screen grid to the sea plane; the mirror term fades out via REFLK). Shore stones: one
  near and one far instanced mesh per shape, refilled around/in front of you (stonesUpdate in distCull) instead of 250 m
  blocks (~124 draws per pass). Lamps split in 500 m tiles instead of 200 m (~220 draws per pass). One far-tree mesh per
  species shared by its variants (52 -> 13).
- 2026-12-11: tram and platform passengers removed (frame rate; each person was ~30 meshes). Water reflection reuses the
  frame's shadow map (every render() call redrew the whole shadow pass) and leaves out small still things beyond 30 m
  (REFLSKIP from distCull). Instanced meshes with count 0 hidden (three r170 still draws one instance of them, in every pass).
  Spruces lighter (needle texture, leaf colour) and denser (more shoots, 5 to 7 branches per whorl, closer whorls, wider and
  deeper combs). Swim, wade and splash sounds (layers 'wade', 'swim', one-shot 'splash' on entering the water from a run or jump);
  tools/sounds.mjs takes ONLY=name1,name2 (workflow input `only`) to fetch just those and keep every other sound as it is.
  Fetched: wade_1 (JW_Audio), swim_1 (kyles); splash queries widened after the first try found none.
- Loading: no 3D drawing while loading (no black/blue flashes), fade-in when ready, elapsed seconds on the loading line.
- Aerial photos (Helsinki orthophotos 2026, CC BY 4.0) on ground and streets with CC0 grain close up; zebra stripes
  depth fixed; credits.
- Frame rate: lamps in 200 m tiles; big ground/road meshes cut into 600 m tiles (`splitBig()`); tram stop platforms
  merged per material (`mergeGroup()`); close-up trees only near (`LODN`/`TREEMAX`); plain heads and fewer
  pedestrians; adaptive resolution and view range; `#fps` overlay.
- Fixed the blank light-blue screen (WebGPU shadow map was disposed while in use) and the "Preparing graphics" hang.
- Rider looks guy/girl; running up to 20 km/h with walk-jog-run gait; pedestrians' natural cadence.
- Sunset that progresses with the sun (golden, orange, afterglow, blue hour), streaky clouds.
- Tram stops: info screens sharper, staggered platforms per direction, passengers.
- Öljysäiliö 468: daylight interior (dimmed after feedback), trowelled cement floor, glowing holes, sun spots.

---

## 4. If a session is interrupted
- Anything committed and pushed is safe on GitHub.
- GitHub Actions runs keep going on GitHub even if the Claude session stops; check them with `gh run list`.
- Uncommitted edits in the workspace can be lost. Before continuing: `git status`, `git log -5`, compare
  `tools/src` with any working copies, rebuild with `tools/build.py`, check, commit.
- Then continue from section 2 above.

## Version tag
Builds stamp `__VER__` in the template (bottom-right corner on every screen) as `v0.<commit count + 1> · d.m. HH:MM` (Helsinki time). Ask the user for this tag in screenshots to know which build they ran.

## Start menu (v0.165)
Default start is Korkeasaari (choice saved in localStorage `skh-start`). Nothing is spawned or drawn behind the start menu (except #test); pause menu draws one frame then stops. On first Start a "Preparing the view…" note (#warm) shows for the shader-compile frames.

## v0.166 batch
- Trams: twin-track offset is now a signed sideways distance per point (SD); the old vector jump filter dropped whole stretches at bends, so both directions ran on one (often the left) track. Offline check /tmp/tc/chk.mjs against data/osm-ways.json.gz: wrong-side points 1644 -> 4 (line 11).
- Tram start positions random per game (rnd0).
- Ads: 4 shared screens, random ad per stop, each changes every 15-35 s; 10 classic Pulitzer/Nobel book title cards added.
- Camera no longer swings round when reversing.
- asMe(person): car driver, Wolt and kick-scooter riders wear the player look (styleMe on setLook).
- Board: motors/belt covers moved inboard (were black boxes outside rear wheels); guy shirt hem deeper, hips shallower; shoes .74 and ankles shifted so feet sit on the deck.

## v0.167 batch (21:58)
- LIVE trams: minimal MQTT 3.1.1 client over wss://mqtt.hsl.fi (topic /hfp/v2/journey/ongoing/vp/tram/#, routes 1011/1012/1013). Each real tram on the map part of its line drives one model (4 per line, spares hidden); projection R.proj -> s along line; direction from hdg vs tangent; dwell from drst/speed at a stop. No data for 60 s -> timetable simulation. #nolive disables. Verified the feed from node (/tmp/tc/mq.mjs): 9 vehicles of 11/12/13 live at 21:40.
- Trams solid (tramHit in blocked), bell + braking for anyone ahead (tramYield, stops 3.5 m short), knockDown/knockStep/knockAnim tumble when hit. Tram accel 1.1, brake 1.4 (2.8 emergency) m/s^2; live models move with the same inertia.
- Bridges: tram/light_rail decks rideable by all; hard railing (no lateral exit off a raised deck except at its ends); G keeps the deck you ride over overlapping lanes; wallAt tolerates 0.3 m seams on bridges; path paving on bridges narrowed so it stops short of tram tracks.
- Signal/crossing poles moved out of the tram swept path (trackD > 2.1 m) and made solid (addCol into TH); tram shelter back walls solid.
- Frame rate: shadow map redrawn every 2nd frame (every frame when fast), tablet Ultra shadow map 2048, ~580 tiny static meshes no longer cast shadows.
- Audit tool: /tmp/aud (audit.js, run.py) on real map at localhost:8766/audit.html#test&norender; the headless page often crashes (8 GB box) - one good report in /tmp/aud/report_v1.json (corridor numbers in chat).

## v0.168 (22:25) draw calls
- lodify(root,near,force): far copy merged by material for tram sections (40 m; detailed when aboard/doors moving; signs kept live) and parked Smarts (25 m). Ferry and parked scooters mergeGroup outright; faceHead groups merged. mergeGroup skips hidden/moves subtrees.
- Real-map profile (/tmp/aud/prof.js via run.py, q=fast, main pass only, Korkeasaari): north 1599->1208 draws, west 1656->1080. Remaining big ones: ground tiles (59 draws, 2.1M tris!), LOD2 textured 87 + plain 85, small vertex-coloured bits 77, trees instanced 42+31.
- Next: ground LOD (far tiles coarser), LOD2 plain prims merged with vertex colours, textured LOD2 far atlases.

## v0.169 (22:45)
- FIX: WebGPU "Destroyed texture 2048 used in a submit": shadow map was resized (1024 -> 2048) after creation. Initial size now 2048; on WebGPU applyQuality never resizes once frames have been drawn.
- groundTiles(): ground in 640 m tiles, near (4 m grid) / far (16 m grid + skirt) switched at 820 m in distCull; sea floor >2 m under water dropped; normals from the grid. #oldground = old single mesh.
- Plain-coloured LOD2 parts merged per 1.2 km with vertex colours (not with #mesh).
- Real-map profile (main pass, Korkeasaari): north 1599 -> 1054 draws, 8.3M -> 6.4M tris; west 1656 -> 1076.

## v0.170 (23:58)
- FIX attempt 2 for WebGPU "Destroyed texture 2048 Depth24Plus": shadow mapSize is set once (first applyQuality at startup, sun.shadow.__fixed) and never changed on WebGPU. Likely trigger: a quality button press in the menu after the Paanu cube-camera render (2.5 s after load) had already drawn the shadow map.
- Trees: far version = farTree() (6-sided trunk into a low-poly crown of the real crown size/colour, ~100 tris, no shadow). Detailed trunks only in the near band with the detailed crowns, so no floating crowns anywhere. Real-map tris (fast) 6.4M -> 3.2-3.7M.

## v0.171 (00:10)
- Bridge railings from the LOD3 model: upright faces rasterised into 0.4 m cells (RAILC, railCells, railHit); on a lod3 deck any cell whose face rises >0.35 m above you (and starts <0.9 m above) blocks. Probe on Kruunuvuorensilta: 147/150 sideways probes stopped.
- Rails drawn over paving (polygonOffset + depthPush).
- Note: the WebGPU destroyed-texture banner on 0.169 stayed up while the game rendered fine (28 fps on the bridge).

## v0.172 (00:15)
- Paanu reflection cube rendered with renderer.shadowMap.enabled=false (cube faces made their own shadow nodes that got freed while bound -> likely the recurring destroyed-texture error).
- No paving ribbon on lod3 bridges (the model deck is the surface). Bridge deck heights smoothed over ~10 m after model resampling. Rails on bridges placed on the model surface (DECKALL nearest within 2.5 m).
- Deck ends in mid-air (>1.2 m drop, no continuing deck) are walls.
- Reverse x3: board vback 9 (accel 3.6), walk 3.6, car -15 m/s.
- Ferry: helm vmax 20.8 m/s (75 km/h), autopilot 20.8.
- Trees: NEARN (ultra 260/high 170/fast 90) nearest trees full detail regardless of distance (<350 m), trees behind count 2.5x further; re-placed when the view turns >35 deg.
- Bridge probe (/tmp/aud/probe4.js): no falls through; max step 0.17 m Finkensilta, 0.34 m Kruunuvuorensilta; sideways blocked 113/124 and 366/376.

## v0.173 (00:45)
- ROOT CAUSE of WebGPU "Destroyed texture ... used in a submit": the every-other-frame shadow update (sun.shadow.autoUpdate=false + needsUpdate). Reproduced on the real map with WebGPU swiftshader + mobile UA (/tmp/aud/gpu.py): errors with throttle, none without. Throttle removed. The red banner was also covering the area buttons at the top.

## v0.174 (01:25)
- deckTop(): rails and tram heights on lod3 bridges use the highest model surface within +-0.5 m of the deck height (rails were under the surface at Kruunuvuorensilta Korkeasaari end; trams sank ~0.2 m). Rider G stays on deck heights (deckTop in G made 0.5 m flicker).
- railCells skips faces taller than 4 m with footprint > 3 m (stay cables walled off the deck near the pylon -> stuck).
- Bridge paving ribbon kept where the model covers < 85% of the chain (small Sompasaari bridges had no visible deck).
- Probe: along-centreline blocked 0 (Finkensilta) / 5 single spots (Kruunuvuorensilta).

## v0.175–v0.180 (Dec 3, night)
- Archipelago: islands drawn through the haze, open sea south of the map is sailable, 263 sea marks (lateral/cardinal buoys) from OSM. Data bug fixed in tools/islands.mjs (closed rings collapsed to 2 points, so no island ever rendered); open coastline pieces joined into whole outlines (145 islands).
- Trees: kelo (dead pines), variants per species 4 (mobile) / 5, size skewed to young trees in natural woods, lower branches on some pines and birches.
- Ground: kuntta forest floor (blueberry, lingonberry, moss, needle litter) and rock meadow (granite, lichen, grass, flowers) blended near the camera from an OSM land-use mask (forest = red, open rock/meadow = green; also where the photo is grey).
- Sea: own shader for all levels (4 swell trains, two-scale chop from a 56-component ripple map, gust/slick patches, close-up glitter, sun path, whitecaps with wind). Planar mirror only on ultra (it re-rendered the whole scene).
- Fix: instanced meshes built while empty got a GPU buffer too small for later counts (bushes > 90 -> "requires a larger buffer"); they now start full and empty after the first frame.

## Dec 3, early morning
- Archipelago 3D: tools/isl3d.mjs (+ isl3d.yml) builds data/isl-terrain.bin (8 m grid, main sea datum) and data/isltiles (textured LOD2, MAXGE 11, 86 tiles, 228k tris, 15 MB). Game: island ground is a height grid (16 m on mobile) sloping under water at the shore; Hground uses TI(); LOD2 buildings replace OSM boxes inside tile bboxes; crowns/towers sit on the terrain.
- Big map: open sea drawn south of the map, islands/woods/buildings from a 6 m/px canvas.
- Ferry: wheel and telegraph excluded from mergeGroup (they never turned); upper decks merged separately so hiding them inside works again. KÖKAR bow name moved aft of the flare and angled to the hull.
- Ground covers: 4 variants each (kuntta: blueberry, lingonberry, moss, litter+heather; rock: mixed, granite+lichen, meadow in bloom, moss+crowberry) in a 2x2 atlas each (texture binding limit!), blended by value noise, sampled with grad() to avoid seams.
- Bushes: 8 types (juniper, willow, alder/hazel, raspberry/rose thicket, sapling...). Trees: per-tree width/height stretch and slight lean (free). Mustikkamaa and Korkeasaari denser with more undergrowth; Korkeasaari shore within 260 m of the plaza keeps young, low trees.

## Dec 4 — smart interior and pillars
- Inside of the body is its own lining layer (the side windows were opaque from the seat). Light grey headliner and A-pillars, dark trim.
- Door cut per pixel along the photo outline (no sawtooth edges); black A-pillars and glass surrounds above the waist; plain silver where no photo faces the corner; rear photo re-aligned (was 20 cm low).
- Two seats only: one-piece leather backrest with cloth centre, bolsters, cushion, runners, red buckle. Door cards from the open-door photo; grey speedo hood and passenger tray.
- Lamps: 3D tail lamps (bullet-shaped, round end facing back-out on the rear corners, noses into the flank; clear band on the upper, grey centre on the lower) and 3D headlamps laid on the nose from the front photo outline (high beam, projector with glass, side bulb, inner lobe), wrapping round the corner.
- Seats redone after the single-seat photo: slim leaning-back one-piece backrest, mesh panel, lumbar band, thick tilted cushion. Tyres stand on the highest ground under their footprint (+1.2 cm), no sinking.
- Suspension: sprung body (heave, pitch, roll; ~1.5 Hz, light damping) that lags over bumps and kerbs, squats/dives with throttle and brakes, leans out in turns, rocks on knocks; driver view rides with the body.
- Steering wheel, speedometer (white half-dial 0-160, live needle, seen through the wheel), centre stack (silver-framed vents with round control, radio, hazard strip), rectangular side vents, grey dash pods, gear selector and handbrake from the dash photo.
- A-pillar trims (smooth light grey, dash to headliner, covering the windscreen/side glass strip); door outline now starts behind the A-pillar so the pillar stays with the body; oval rear-view mirror on an arm from a windscreen base; ceiling: mirror-base housing with dome light, two sun visors.
- 3D air vents (centre pair, dash ends turned inward), steering-wheel badge redrawn, speedometer in a round grey housing, plates read SMA-451.
- A-pillars: an even 8 cm band round the corner (table of edges per height), the same edges for the black outside and the light grey trim inside; trims have dark rubber seal edges.
- Side mirrors from the front photo: rounded-oblong housing on a black stem into the window corner. Mirror cameras now reflect the driver's line of sight off each glass (real reflection angle); centre mirror tilted down at the driver; side glasses were hidden inside the housing — fixed; mirror textures 96 px high (192 on ultra). Verified with a test scene: all three show what is behind.
- Side mirror housings traced from the front photo outline (straight inner edge, rising top, round outboard nose).
- Parked cars re-settle on the ground every ~0.5 s when within 60 m (ground detail loads after they are placed); tyres lifted to +1.8 cm over the highest footprint sample.
- Tail lamps: left pair was inside-out (only rims showed) — now double-sided; lower lamp centre lighter. Fuel cap: the photo cap painted out on both sides, a near-black 3D cap on the right rear quarter.
- Side profile retraced from a clean side photo: long raked windscreen (A-pillar ~57 deg from vertical), new pillar band table, door and window outlines, antenna on the pillar, rear-view mirror and ceiling moved back under the new windscreen top; driver eye 10 cm further back. Inner A-pillar trims are solid mouldings standing 6 cm into the cabin. Headlamps only just turn the corner. Mirror cameras use the taught adjustment (side: 15 deg out, horizon mid-glass; centre: straight back), not glass reflection; mirror stems end on the body surface.
- Body outline tables now through a smooth monotone spline (no ripples); pillar table resampled every 4 cm; windscreen mask = everything inside the pillar edges (no dark wedges inside); side glass no longer cut by an old width rule (door lining hid the left trim). Mirrors: 3 renders a frame on Ultra, 2 otherwise, range 140 m. Body roll in turns cut to ~1.7 deg max, better damped. Steering wheel turned the wrong way — fixed. Dash lighter grey; wheel rim diamond-grain leather texture.
- Getting out: the door unlatches, swings open over ~0.8 s with a small bounce at the stop, stays open while the driver swings out and steps away, then is pushed shut with a rebound at the latch.
- Trams stop ~5 m short of a car on the track (checked along the track, curves included); trams waiting at a stop with a car or a standing person on the leg ahead stay there (queue), and when it clears they leave 30 s apart. Stop screens: DISRUPTION: <CAR|PEDESTRIAN|SKATEBOARDER|SCOOTER|CYCLIST> ON TRACK, at <bridge or district>. Trams are solid to the car.
- Physics: car vertical motion is ballistic (g 9.81, semi-implicit Euler substeps); it leaves the ground where the ground drops away faster than gravity (crests, ramps, bumps at speed), no steering or drive in the air, nose drops slowly, landings load the suspension. Board/scooter/walk gravity 15 -> 9.81 with the same jump height; crest launches from 0.8 m/s upward speed. Service worker always revalidates the page (no 10-minute stale version).
- Tram-car collisions: momentum exchange (tram 41 t, smart 885 kg, e 0.25); trams brake at most 2.8 m/s2 and hit a car that appears too close; the car is shoved and slides (0.7 g) and spins. Car into tram: impulse along the contact normal with the tram s motion.
- Car dynamics: single-track model with tyre slip (Cf 30k, Cr 48k N/rad; mu 0.9 / 1.0; throttle eats rear side grip) - understeer at the limit, power oversteer drifts; rigid-box roll over the contact corners (lifts past ~1.25 g or when tripped by a sideways slide into a kerb/wall), rolls onto side/roof, righted after 4 s at rest. Walls/railings/parked cars: impulse with restitution 0.2, friction 0.45 - the car slides along; board and walking use a ring-probed contact normal so railings at any angle are slid along.
- Body: greenhouse wider at the roof, squarer cabin corners (plan exponent 3.6 -> 5.4 above the waist), A-pillars at the cabin corners nearly upright as in the front photo.
- Greenhouse widths re-measured row by row from the front photo (leans in toward the roof); A-pillars stay at the cabin corners so they lean in with it; rear glass as wide as the cabin (rear photo). Side profile unchanged.
- Sounds: CC0 Freesound recordings in data/sfx via the sounds workflow (Helsinki traffic, calm streets, gulls, harbour water, shore waves, Finnish birds and wind, market crowd, Helsinki tram pass-bys, tram interior, bells, doors, crashes, board roll, footsteps). Background layers weighted by a probe of water/vegetation/paving/buildings/tram stops around you, crossfading between variants; pass-bys when trams come close; recorded roll and footsteps follow speed; doors, bells and crashes use the recordings.
- Sky dome no longer fogged (was washing it white). Car sliding along walls continues along the wall when the way is clear.
- Birds: Xeno-canto grade-A workflow (Helsinki > southern Finland > Finland > Nordic > Europe, no ND), 20 common Helsinki species, clips cut only in silences; calls play from 8-45 m around you by habitat (shore, water, city, park, woods, city greenery); bird quiz window (🐦 button) answers in Finnish/English/scientific with typo tolerance, Tell answer, recording details, progress saved on the device.
- Tram: tapping the get-off button again cancels the stop request. First-person view on foot / board / scooter (👁 button, remembered). Car radio: live Finnish stations from radio-browser.info, tuner panel, plays only while in the car, remembered.
- 3D sound: HRTF panners for recorded one-shots (birds, bells, pass-bys following trams, doors, crashes), tram motor and car engine, water beds placed at the nearest water edge, gulls over the water; listener = camera; max 14 at once; distance low-pass.
- Ground textures: the round blobs in the cover textures replaced by ragged speckle patches. Audio guard for non-finite volumes. Bird clips dealt from a shuffled deck per species. Bird fetch: 105 species (Helsinki/southern Finland commonest), 50 clips each, grade A across Helsinki > S Finland > Finland > Nordic > Europe, then grade B from Finland > Nordic > Europe; Opus 40k.
- Crows: procedural hooded crow (lofted body/head, bill with moving lower mandible, folded wings, 12-feather tail, scaled legs; feather-tip texture + normal map, glossy black / matt grey), 2-4 around you on the ground, idle head saccades, breathing, tail flicks, caws from the bird with the bill following the recording loudness, hop away when you come close. Binoculars (🔭): 8x, ~7.5 deg round field, hand shake, looking costs 1/8 the distance for culling and LODs in the view cone. Walking: Shift (or stick to the edge) runs, otherwise walk 1.45 m/s. Ferry port recording trimmed past its spoken intro.
- Sea marks rebuilt after Finnish practice: spar buoys (pole on a ballasted foot, bands by pattern incl. cardinal quadrants, reflective band, topmarks), lighted pillar buoys (float, tapering pillar, railing, lantern, solar panel, topmark), beacons and cairns; each buoy leans its own way (a quarter upright) and rolls/heaves with the wind.
- Shores (v0.248-0.250): clear green shallows with a seabed texture, swash and foam, wet band, granite stones on natural shores, club-rush in coves; wandering natural waterline (points and coves) only on soft shores away from paths/quays.
- Car (v0.250): walk round to the driver's door from anywhere (path round the car's corners), open by the handle, duck in, swing legs in, pull the door shut. Radio: on/off switch, volume slider, tested station list (radio workflow, tools/radio.mjs → data/radio.json) with Helsinki FM frequencies, FIP theme streams and Piano Zen, station on the console display, 3D sound from the console (CORS streams), now playing (artist — song) from Radio France live data. Mirrors draw the sky first.
- Binoculars: 10x, R key, round view; ? button opens the quiz for the species in view (nothing solid in between; any species in view is right; Listen plays the nearest). Trees in view at full detail. Place buttons hidden.
- Birds (v0.252-0.282): crow remodelled to measurements (standing posture, stout blunt bill with nasal bristles, head closed round the bill), general bird builder (tools: /tmp/cv bird.js + bird_specs.js inlined in the template) with common gull, black-headed gull, herring gull, magpie, jackdaw, feral pigeon, robin, great tit, house sparrow, blackbird; placements by habitat (water, shore, roofs, tree branches growing from real trunks, flocks on paving); feet on the drawn ground (ray onto ground, paving, decks and photo meshes); parts merged per material; far birds hidden, near ones cast shadows.
- UI: one top row on wide screens (controls left, place chips scroll right), Suvilahti, bigger bird/binocular/? buttons hidden on the start screen, Girl first; look further up and down.
- Trees: limbs start at the bent trunk's centre.
- Performance: simplified far copies (vertex clustering) of every still mesh over 15k triangles from ~150 m, of parked cars and trams; simple shore stones beyond 60 m; fewer club-rush stems; small still things not beyond 600 m; things behind hills skipped; shadows from still things only within 42 m (moving ones always); water reflection at quarter resolution every other frame within 420 m, sharp every frame within 3 m of the water. Sea ring to the horizon (no bright line). Offline cache fetches data lists fresh.
- v0.285: car rights itself after 3 s on its side or roof; tail lamps all red; Korkeasaari ground height matches the drawn island mesh (TIM); no automatic turning along edges (slide only).
- v0.286: wading and swimming: walk into the sea off low natural shores (seabed slopes ~1:10 from the shore, quays and raised rock shores are deep at once and can't be climbed); chest-deep (~9 m out) you swim breaststroke (prone body, out-sweep and in-sweep of the arms with a breath, heels to the seat, whip kick, glide; treading water when still). Water answers: rings off wading legs, bow wave with speed, droplets from feet breaking the surface, rings off head and hands while swimming, foam after the kick.
  Start menu: two columns on wide screens so everything fits on one page; option groups spaced and separated; world prewarmed behind the menu (start spot drawn unseen 14 times) so Start is quick.
  Reflections: drawn every frame while the view turns or moves (every other frame only when still); full quality to the horizon through the binoculars.
  Shadows: the shadow box moves in whole texels and the sun direction updates in small steps (stops leaf-shadow flicker).
  Spruce rebuilt (spruceTree): whorls ~0.5 m apart, branches sweep down and turn up at the tips, hanging comb curtains, light shoot tips, leader spire, dead twigs under forest-grown crowns; per-variant crown base, width, comb depth. More per-tree variation in size, lean and colour for all species.
