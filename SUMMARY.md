# Nusantara Sky Run — Three.js rebuild summary (plane-fix round)

HEAD `cb03451` was the pre-fix Three.js build (harness 29/29, keyboard 10/10,
dossier SHA-256 `95fd95dc7cd2f1d818a9cd30a6efc98d46ff569fa5fd351096e17cf2de812db0`).
This round applies fixes 1–6 from `FIX-BRIEF.md` and leaves section 7 untouched:
HUD v10 layout, flight model, scoring, three planes, missions, hero true chase,
ring-pass before gate 3 and landing staging are all unchanged. The Canvas repo
was not written to, bundled, checked or submitted; no CDN, dependencies or
AI-generated image assets were added. The Canvas screenshots were **not** read —
the direct Canvas comparison remains with the coordinator; all comparisons here
are against this repo's own pre-fix screenshots from `HEAD`.

## What changed, file by file

| File | Change |
| --- | --- |
| `game/src/math3d.js` | Chase camera now sits 0.21 × boom (4.83 m / **11.86°**) off-axis and 1.6 m above the aircraft, giving a 3/4 rear view while still looking along the next-ring sight line. The sight line still centres the ring; the plane moves left/lower in frame so its body is visible. The landing boom keeps `side: 0` so its framing is unchanged. Cockpit camera untouched. |
| `game/src/render.js` | Plane model rebuilt for readability: longer/deeper cream fuselage, shaded keel, tapered tail cone + coral tip, taller coral tail fin, coral wing tips/stripes/spine, smaller translucent prop blades and coral spinner. Paint selection is preserved but warmed (`×0.92`) so the body reads cream, not all-white. The 3D best-lap ghost line was removed entirely (no concentric-circle artefact); the HUD's dotted nose-to-ring line remains the only guide. |
| `game/src/world.js` | Rings are unlit exact coral `#FF6B4A` with a thin additive coral halo (no gold/cream emissive wash). Final approach ring is thin coral instead of the white arch. Sea is one calm teal (`#0E6670`) with soft, sparse glints only inside the sun band — no per-cell three-tone checker. Small teal deck-edge blocks removed. |
| `game/src/hud.js` | Cockpit windscreen pillars slimmed from 11 px near-black bars to 6 px `rgba(28,36,44,0.44→0.14)`. `FLARE` now sits on a dark rounded chip with a coral outline and a less severe pulse, so it reads over palms/arch. HUD v10 geometry/layout unchanged. |
| `game/src/shots.js` | Landing camera explicitly sets `side: 0`, preserving the deck/runway/ILS/FLARE framing and superstructure size from the locked staging. Hero and ring-pass use the shared 3/4 chase offset. |
| `.gitignore` | Ignores the newly supplied `FIX-BRIEF.md` (instruction file, never committed). |
| `screenshots/*.jpg` | All four staged shots re-captured from the real seeded build at 1280×720, JPEG quality 92. |
| `SUMMARY.md` | This fix-round record. |

## Screenshots

All four are 1280×720 JPEG quality 92, from `?shot=…&seed=20261126` (seeded
autopilot, real Chrome/WebGL). Each page load made **14 requests**, all to
`http://127.0.0.1:8090/`; **zero external URLs**, **zero console errors or warnings**.

| File | Bytes | Staged state |
| --- | --- | --- |
| `screenshots/1-hero.jpg` | 108,409 | ring 4/8, 195 m, 113 kt, score 2456, 01:15, 3/4 chase; plane centre (505,476), ring centre (626,437), carrier left, volcano right. |
| `screenshots/2-cockpit.jpg` | 109,908 | ring 3/8, 235 m, 112 kt, score 1756, 01:19, cockpit; ring (589,414), plane hidden as expected. |
| `screenshots/3-ring-pass.jpg` | 106,584 | ring 2/8, 247 m, 114 kt, score 1093, 01:20, 3/4 chase; roll 0, ring (596,447) depth 70 m, plane level before gate 3. |
| `screenshots/4-landing.jpg` | 100,867 | ring 8/8, 23 m, 92 kt, score 5511, 00:51; deck centreline, ILS + FLARE armed, side=0 boom 72/lift 12, superstructure unchanged. |

All four are ≤256 KiB. `grep -rnE 'https?://' game/` returns no matches.

## Dossier determinism

Two independent `MAKEFUN_OUTPUT_DIR` runs of `node main.ts` produced byte-identical
`dossier.json` files (`cmp` passed, 663,695 bytes each).

**New SHA-256:** `c35f0a253c2912cfc28ce3060679a1a566855989b612e1cf5c1338bdd0fc789b`

## Verification

- **Functional harness: 29/29 PASS** (real Chrome, WebGL canvas for CAM). Notable
  evidence: pill `{x:340,y:14,w:600,h:42}`; tapes both `y=162…558`; diamond
  `(585.68,420.16)` = projected ring `y 446.16 − 26`; 3 gate crossings with
  score `+588/+505/+663`; PAUSE step frozen at 675; crash respawn at ring 2;
  three planes `52/68/46 kt` and distinct headings; 8 rings → `SAFE` landing,
  centre 9.51 m, 90.66 kt, sink 1.98 m/s, score 7740; 14 requests, `external: []`,
  `[]` console errors/warnings.
- **Real-keyboard harness: 10/10 PASS** — `D` roll 1.05; `S` pitch −0.069→0.283;
  `Shift` throttle 0.72→1; `P` pause/resume (step frozen at 120); `C` camera;
  `R` restart; autopilot flew 8 rings and landed `SAFE` (score 7740); `R` after
  landing; no console errors/warnings.
- **Syntax:** `node --check` passed on `main.ts`, `serve.ts`, all 11 `game/src/*.js`
  and `game/vendor/three.min.js`.
- WebGL: 1280×720 `#scene`, 14 local requests per load, no external URL, no
  console output.

## Visual QA per shot (pixel analysis + live projections)

Direct image display is unavailable to this model, so QA is quantitative:
ffmpeg RGB sampling of the real JPEGs, live `makeCamera`/`project` values and
colour counts. No Canvas screenshot was read.

| Shot | Evidence |
| --- | --- |
| 1-hero | Camera 11.86° off-axis; plane body (505,476), tail fin (460,373), tail cone (428,517), nose (540,458), wings (303→711) — a fuselage line and fin rather than a wing bar; plane-box coral samples 7,604 vs 322 pre-fix, cream 3,085. Ring annulus: coral 4,361 vs 485 pre-fix, cream 503 vs 3,327 — ring is coral. Sea patch dominated by one teal bucket (4,26,28 ≈ `#0E6670`, 4,320 samples) instead of the old split across seaB/seaC buckets. No ghost line object remains in the scene source. |
| 2-cockpit | Ring annulus coral 5,021 vs 477 pre-fix, cream 120 vs 3,358. Pillar luminance at x=170/174/178 is 103/127/152 vs 68/85/103 pre-fix; at x=1098/1102/1106 it is 94/115/137 vs 62/78/94 — the bars are ~6 px (was ~11 px) and no longer near-black. HUD geometry inside frame. |
| 3-ring-pass | `roll = 0`; plane level at (505,476), ring centred at (596,447), depth 70 m, diamond 26 px above ring and dotted line from nose to ring. Ring annulus coral 97,270 vs 50,227 pre-fix; cream 8,164 vs 44,782. Plane-box coral 8,911 vs 7,232; cream 3,311; fin/nose/wings project as a plane. Sea patch dominated by one teal bucket (5,26,28; 7,220 samples) vs the old multi-tone split. |
| 4-landing | Locked staging preserved: aim (634,435), depth 112 m, FLARE armed, deck markings and ILS visible. Aim ring coral 3,947 vs 2,458 pre-fix and cream 6,698 vs 8,759; deck-edge teal samples 25,850 vs 30,175 after block removal. FLARE chip mean RGB (129,83,64) vs (223,141,101) pre-fix — a dark chip now backs the coral text. No white arch or teal edge blocks remain in source. |

## Honest Canvas-vs-Three.js comparison

This round deliberately did **not** read or modify `makefun-flight-game/`.
The comparison above is against the pre-fix Three.js screenshots only; the
coordinator performs the direct head-to-head visual comparison with the current
Canvas shots.

## How to run

```sh
cd /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
node serve.ts --port 8090          # http://localhost:8090/
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes dossier.json
```

Controls: `W/S` pitch, `A/D` roll, `Q/E` rudder, `Shift/Ctrl` throttle, `P` pause,
`C` camera, `R` restart, `M` mouse steering, `N` sound, `H` hangar, `1–3` aircraft,
`4–6` paint, `7–9` mission. Staged shots use
`?shot=hero|cockpit|ringpass|landing&seed=20261126`.

No `bundle`, `check`, `submit`, GitHub repo or push was performed; `~/.makefun`
was untouched.
