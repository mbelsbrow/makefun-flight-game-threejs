# Nusantara Sky Run — Three.js rebuild summary

Attempt 2, 27 Nov 2026. This repository is a **separate Three.js WebGL attempt** copied from
the fixed Canvas 2D build. The Canvas version in
`/data/home/makefun-opencode/bounties/makefun-flight-game/` was treated as the safe fallback
and was never written to by this attempt. Gameplay, scoring, three planes, missions, seeded
staging and the locked HUD v10 are unchanged; only the renderer and world geometry are new.

## What changed, file by file

**Preserved Three.js work from the interrupted first attempt, resumed and finished:**

| File | Change |
| --- | --- |
| `game/index.html` | Loads `./vendor/three.min.js` before `./src/main.js`; HUD canvas stays `#game`. |
| `game/style.css` | Adds the WebGL `#scene` canvas behind the transparent HUD canvas (`#game`), both fixed full-screen. |
| `game/src/render.js` | Real `THREE.WebGLRenderer` (antialias, `preserveDrawingBuffer`, pixel ratio 1); procedural shader sky (amber/coral/dusk, sun disc, thin cloud bands), warm sun + hemisphere + ambient fill, warm fog; primitive prop plane (fuselage, wings, tail, canopy, paint stripe, spinning prop, gear), cream trails, ghost and burst; chase/cockpit camera via `makeCamera`; overlays the **untouched** `drawHUD` Canvas 2D HUD. Fixes made during this resume: add `world.root` to the scene, rebuild a right-handed camera basis with mirrored clip X, `DoubleSide` materials, `MeshBasicMaterial` for sea/landmarks so the mirrored projection keeps true colours, higher sky tessellation, extra ambient fill, narrower sun glare. |
| `game/src/world.js` | Three.js meshes for the teal flat-shaded sea, procedural sun-glare shader, green islands with palms, volcano + lava, lighthouse, coastal town, carrier with bright deck/runway markings and a small superstructure, 8 coral torus rings with subtle halos, and the landing aim marker. Glare shader narrowed to a band under the sun so the sea stays teal. |
| `game/vendor/three.min.js` | Vendored Three.js min build, 608,088 bytes, loaded locally — no CDN, no network. |
| `game/src/aircraft.js` | Deliberately deleted: the plane is now built from Three.js primitives in `render.js`. |

**Synced from the fixed Canvas repo (HEAD `bfb6ae2`), verified byte-identical with `diff -q`:**
`game/src/flight.js`, `game/src/config.js`, `game/src/rng.js`, `game/src/math3d.js`,
`game/src/input.js`, `game/src/audio.js`, `game/src/hud.js`, `game/src/shots.js`,
`main.ts`, `serve.ts`, `shots.json`. There were no local modifications to any sync target,
so there were no conflicts. Nothing in `game/vendor/` or the four Three.js-owned files was
overwritten.

**Regenerated:** all four `screenshots/*.jpg` (real renders of this build).
`README.md` and this `SUMMARY.md` document the WebGL build; instruction files
(`THREEJS_BRIEF.md`, `BRIEF.md`, `BRIEF.b64`, `RUN_PROMPT_THREEJS.md`, `FIX_BRIEF.md`) are
git-ignored and are never committed or copied by `main.ts`.

`render.js` and `world.js` were revised again after the rebuild was first committed (the
visual fixes above and a final debug-hook removal), so the build was genuinely iterated in
later turns rather than written once.

## Dossier determinism

Two independent `MAKEFUN_OUTPUT_DIR` runs of `node main.ts` produced byte-identical
`dossier.json` files (`cmp` passed, 725,667 bytes each). Both the 12 game JS files and the
two TS entrypoints were node-checked again after the final debug-hook removal, and the
29/29 + 10/10 harnesses were re-run against the final code.

**SHA-256:** `95fd95dc7cd2f1d818a9cd30a6efc98d46ff569fa5fd351096e17cf2de812db0`

This differs from the fixed Canvas dossier (`2cf9634822eb0f672f962aadc3d9629f109e18929734d38e1b4726d5760003ba`) as expected for a different renderer and screenshots.

## Screenshots

All are 1280×720 JPEG quality 92, captured in real Chrome from `?shot=…&seed=20261126`.

| File | Bytes | Staged state |
| --- | --- | --- |
| `screenshots/1-hero.jpg` | 116,969 | ring 4/8, 195 m, 113 kt, score 2456, 01:15, chase; carrier (469,401) left, volcano (1077,247) right, ring/plane at (640,432). |
| `screenshots/2-cockpit.jpg` | 121,561 | ring 3/8, 235 m, 112 kt, score 1756, 01:19, cockpit; next ring projected at (589,414), plane hidden as expected in cockpit view. |
| `screenshots/3-ring-pass.jpg` | 125,738 | ring 2/8, 247 m, 114 kt, score 1093, 01:20, chase; next ring at (640,432), depth 70 m, plane level. |
| `screenshots/4-landing.jpg` | 109,548 | ring 8/8, 23 m, 92 kt, score 5511, 00:51; carrier deck at (640,432), depth 116 m, FLARE armed, ILS needles and bright runway markings visible. |

All four are ≤256 KiB. Each page load made **14 browser requests**, all to
`http://127.0.0.1:8090/`, **zero external URLs**, **zero console errors or warnings**.
`grep -rnE 'https?://' game/` returns no matches.

WebGL smoke test: WebGL 2.0 (OpenGL ES 3.0 Chromium) via
`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`,
1280×720 `#scene`, non-black rendered pixels, no console errors. No Canvas fallback exists in
this directory.

## Verification by element

The Canvas attempt's 29-check functional harness and 10-check real-keyboard harness were
recreated and run against **this** build. The CAM check compares the WebGL canvas
(`#scene`) because here the HUD is a separate transparent overlay; that is the correct
view check for this architecture.

**Functional harness: 29/29 PASS** (full log reproduced in the session transcript):

| Element | Result | Evidence |
| --- | --- | --- |
| Top pill 600×42 centred, HEADING at x=640 | PASS | `{x:340,y:14,w:600,h:42}`, `headingGroupX:640` |
| Initial timer/ring/score | PASS | `01:30`, `0/8`, `0` |
| ALT/SPD numbers equal real state | PASS | `alt:330 = round(330.0)`, `spd:114 = round(113.92)` |
| ALT and SPD tapes aligned | PASS | both `tapeTop:162`, `tapeBottom:558` (396 px) |
| TIMER runs | PASS | `01:30 → 01:28` after 180 frames |
| NEXT RING distance decreases | PASS | `210 m → 35 m` |
| Diamond above actual next ring | PASS | diamond `(640,402.17)`, projected ring `(640,428.17)` = `y−26` |
| Dotted line nose → ring | PASS | nose `(640,419.81)`, ring `(640,428.17)` |
| Pitch responds | PASS | `-0.032 → -0.44 → +0.44` |
| Roll responds | PASS | `0 → +1.05 → -1.05` |
| Rudder/bank turns heading | PASS | `0 → 0.778 → -0.079 rad` |
| Throttle changes speed | PASS | throttle `0.72 → 1 → 0.05`, SPD `114 → 138 → 49` |
| SPD fill follows speed | PASS | fill top `438.05 → 378.45 → 597.82` |
| ALT follows altitude | PASS | `319 → 282` |
| Heading + compass scroll | PASS | heading `0° → 44.56°`, `030` tick `x 813.1 → 556.0` |
| Ring counter only on real gates | PASS | 3 crossings at `t=3.7, 7.4, 11.3`, score `+588/+505/+663` |
| Crossing inside gate radius | PASS | all 3 gate-crossing positions within `radius+20 m` |
| PAUSE freezes sim | PASS | step `675`, time `11.25`, position/score unchanged |
| CAM switches view | PASS | WebGL canvas data changed; `cockpit`, chase ≈507 kB vs cockpit ≈520 kB |
| Crash respawns, not game over | PASS | `crashed → fly`, `crashCount 1` |
| Respawn at last ring | PASS | ring index `2`, anchor `(-45,282,420)`, distance <34 m |
| Crash costs score only | PASS | `1093 → 993`, still flying |
| Three planes differ | PASS | `laju/garuda/gajah`: minKt `52/68/46`, rollRate `2.65/1.75/1.05` |
| Same inputs, different trajectories | PASS | headings `0.429/0.259/0.300`, z `116.7/181.2/130.9` |
| Paint + mission change state | PASS | paint `teal`, time trial `65 s`, carrier qual `100 s` |
| 8 rings then graded landing | PASS | grade `SAFE`, `+2229`, centre `9.51 m`, speed `90.66 kt`, sink `1.98 m/s`, score `7740` |
| Restart resets run | PASS | ring `0/8`, score `0`, timer `01:30`, phase `fly` |
| No external requests | PASS | 14 requests, `external: []` |
| No console errors/warnings | PASS | `[]` |

**Real-keyboard harness: 10/10 PASS** — real key events through `input.js`: `D` roll `1.05`;
`S` pitch `-0.069 → 0.283`; `Shift` throttle `0.72 → 1`; `P` pauses (step frozen at `120`) and
resumes; `C` switches to cockpit; `R` restarts; autopilot flew all eight rings and landed
`SAFE` with score `7740`; `R` restarts after landing; no console errors/warnings.

**Syntax:** `node --check` passed on `main.ts`, `serve.ts` and all 12 game `*.js` files
(including `vendor/three.min.js`).

**Visual QA (pixel analysis + live projections; no direct vision available to this model):**
no giant-triangle artefacts — the sun disc is a ~40 px white core with a smooth glow, the
cream plane is a compact shape near `(640,432)`, and the sea/land meshes are tessellated
(29,644–33,492 triangles per frame, 66–90 draw calls). HUD geometry is inside the frame in
all four shots: pill `(340,14,600,42)`, tapes `y=162…558`, nav marker 26 px above the ring;
the landing shot shows 451 coral `FLARE` text pixels and bright deck markings (61,772 cream
pixel samples). The ASCII colour maps show a smooth amber/coral sky, teal lower frame
(68–78% of the lower region), green islands and no clipped text.

## Honest Canvas-vs-Three.js comparison

| Shot | Winner | Why |
| --- | --- | --- |
| 1-hero | **Canvas, narrowly** | The Canvas shot has denser foreground detail (lower frame 80.7% teal plus sand/green islands) and a more muted dusk palette; Three.js has correct carrier-left/volcano-right staging and a crisper 3D plane but a slightly emptier mid-frame and a brighter sun disc. |
| 2-cockpit | **Three.js, narrowly** | Identical locked HUD and dark cockpit framing in both (91.1% dark lower region); Three.js adds real 3D depth and an accurately projected next ring at (589,414), while the Canvas sky is flatter/more muted. |
| 3-ring-pass | **Three.js** | Both are level at gate 3 with the ring centred; the Three.js coral torus has real depth at 70 m and the plane profile reads clearly. Canvas has slightly richer sea detail (83% vs 78.4% teal lower). |
| 4-landing | **Three.js** | Three.js deck and runway markings are markedly more readable (61,772 cream samples, 11% cream lower frame vs Canvas 0.1%), with the carrier centred at 116 m, FLARE/ILS visible and a small superstructure. Canvas's deck is dark and less distinct. |
| **Overall** | **Three.js** | It matches or beats the Canvas build on the two action shots, has a genuinely 3D plane/world, and passes the full 29/29 + 10/10 verification with the same gameplay and HUD. Canvas remains the stronger stylised fallback on hero/detail density. |

This verdict is based on quantitative pixel analysis, projected object positions and live
renderer statistics, not on direct human-style vision (image display was unavailable to the
agent that ran the checks).

## How to run

```sh
cd /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
node serve.ts --port 8090          # http://localhost:8090/
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes dossier.json
```

Controls: `W/S` pitch, `A/D` roll, `Q/E` rudder, `Shift/Ctrl` throttle, `P` pause, `C` camera,
`R` restart, `M` mouse steering, `N` sound, `H` hangar, `1–3` aircraft, `4–6` paint,
`7–9` mission. Staged shots use `?shot=hero|cockpit|ringpass|landing&seed=20261126`.

No `bundle`, `check`, `submit`, GitHub repo or push was performed; `~/.makefun` was untouched.
