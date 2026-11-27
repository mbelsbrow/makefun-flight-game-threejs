# Nusantara Sky Run — Three.js rebuild summary (plane-rebuild round)

Previous build `793f457` was a fixed-head Three.js entry (harness 29/29,
keyboard 10/10, dossier SHA-256
`c35f0a253c2912cfc28ce3060679a1a566855989b612e1cf5c1338bdd0fc789b`). The
rematch verdict was 2–2: the Canvas build won hero and ring-pass, Three.js won
cockpit and landing narrowly. The only weakness identified was the aircraft
mesh, so this round rebuilds the mesh from shaped geometry and removes the
concentric-circle marker inside the target ring. Everything else — world,
coral ring look, HUD v10, flight model, scoring, three planes, missions, landing
staging, cockpit framing and the 3/4 chase camera — is unchanged. The Canvas
repo was not written to; no bundle/check/submit/push, no GitHub repo, no
`~/.makefun` access, no CDN, no new dependencies, no AI-generated assets.

## How the plane is built now

All geometry is generated locally in `game/src/render.js`; no model is loaded.

| Part | Geometry |
| --- | --- |
| Fuselage | One `LatheGeometry` (14 radial segments) from a 14-station `(z, radius)` profile: tapered tail cone, a barrel from z=-2.8 to 4.1 that is ~3× its 2.36 diameter, and a tapered nose. Smooth Lambert shading lets golden-hour light model the form. |
| Shading / livery | A custom non-indexed `BufferGeometry` ribbon follows the lathe radius for the warm tan belly; two more ribbons are coral flank stripes. Both use `computeVertexNormals()` so each facet shades independently. Paint selection still tints both body materials and the coral accent. |
| Wings | Custom `BufferGeometry` thin solids: tapered, swept planform with slight dihedral, root x=0.45 buried inside the barrel, tip x=7.25. The outer 1.1 units are separate coral-tip panels; roots are cream. |
| Tail | A smaller tapered, dihedral `BufferGeometry` stabiliser with coral tip caps, plus a thin swept vertical fin built from two stacked `BufferGeometry` panels: cream base and coral tip. The fin rises ~1.36 above the fuselage top and its top is swept ~1.05 aft — proportional, never a rectangular slab. |
| Prop | A coral `ConeGeometry` spinner and two slim, slightly twisted two-sided `BufferGeometry` blades (translucent dark, 0.55 alpha), so the nose stays visible. Prop rotation is unchanged. |
| Canopy | Upper `SphereGeometry` hemisphere, scaled 1 × 0.70 × 1.55 and tinted dark teal, with a slim coral `TorusGeometry` rim — reads as a crewed aircraft from the 3/4 chase view. |
| Gear | Shown only on final approach: slim tapered cylinders and round wheels. |

The old cylinder/box/cone stack (wing-bar wing, tall orange fin slab, box keel
and spine, oversized prop) is gone. No extra module was added, so the game
still makes exactly 14 browser requests.

## Concentric-circle fix

The circles were not a HUD artefact: they were the later course gates viewed
through the active gate. Probe of the pre-fix staged shots: hero ring 4 projects
at (626,437) while rings 5/6/7 land at (645,431), (656,423), (654,415);
cockpit ring 3 at (589,414) with rings 4/5/6/7 at (587,409), (591,406),
(596,400), (593,394). `render.js` now draws only the active gate; the HUD's
single coral diamond 26 px above the projected ring remains the marker. Pixel
maps of all three ring shots show one annulus and one diamond, with no inner
rings. The ring meshes, colours and glow were otherwise untouched.

## Screenshots

All four re-captured from the deterministic seeded autopilot
(`?shot=…&seed=20261126`) at 1280×720, JPEG quality 92. Every page load made
**14 requests**, all local; **zero external URLs**, **zero console errors or
warnings**.

| File | Bytes | Staged state (unchanged from `793f457`) |
| --- | --- | --- |
| `screenshots/1-hero.jpg` | 107,895 | ring 4/8, 195 m, 113 kt, score 2456, 01:15, 3/4 chase. |
| `screenshots/2-cockpit.jpg` | 109,033 | ring 3/8, 235 m, 112 kt, score 1756, 01:19, cockpit. |
| `screenshots/3-ring-pass.jpg` | 104,910 | ring 2/8, 247 m, 114 kt, score 1093, 01:20, 3/4 chase. |
| `screenshots/4-landing.jpg` | 100,615 | ring 8/8, 23 m, 92 kt, score 5511, 00:51, FLARE armed. |

All four are ≤256 KiB. `grep -rnE 'https?://' game/` returns no matches.

## Dossier determinism

Two independent `MAKEFUN_OUTPUT_DIR` runs of `node main.ts` produced
byte-identical `dossier.json` files (`cmp` passed, 663,767 bytes each).

**New SHA-256:** `fa96efb5ecae23b26495f2dddec61d436b257601efb7879c77255f438637e7c4`

## Verification

- **Functional harness: 29/29 PASS** in real Chrome/WebGL — pill geometry,
  live ALT/SPD/HEADING, diamond on the projected next ring, real gate crossings,
  pause, crash respawn, three distinct planes, eight rings → `SAFE` landing
  (score 7740), 14 requests, `external: []`, zero console errors/warnings.
- **Real-keyboard harness: 10/10 PASS** — `D`, `S`, `Shift`, `P`, `C`, `R`,
  full autopilot landing, restart after landing, no console errors/warnings.
- **Syntax:** `node --check` passed on `main.ts`, `serve.ts`, all 11
  `game/src/*.js` and `game/vendor/three.min.js`.
- Chrome/WebGL: 1280×720 `#scene`, 14 local requests per shot, no external URL,
  no console output.

## Per-shot plane readability QA

Direct image display is unavailable to this model, so QA used live projection
of named airframe points, color sampling of the real JPEGs, and a temporary
plane-only render on black (outside the repo) for silhouette reading.

| Shot | Plane / fin / fuselage / marker notes |
| --- | --- |
| `1-hero.jpg` | Wing tips project at x=307 and x=707 (400 px span vs 408 px before), nose (533,461), tail (454,503), body centre (505,476) — screen size preserved. Fin tip (465,418) is 47 px lower than the old slab (460,371), so it reads as a short swept tail, not a billboard. Canopy glass sample 364 dark-teal pixels; fuselage sample 1,181 cream pixels; fin-tip sample 198 coral pixels; both wing tips coral. Isolated silhouette shows a tapered body, bubble, two tapered wings and a small fin. One ring annulus + one diamond; inner rings gone. |
| `2-cockpit.jpg` | Plane correctly hidden by cockpit framing; no mesh change to the view. Marker crop shows a single coral annulus around (589,414) and one dark-backed coral diamond above it — no concentric circles. HUD instruments, pillars and hint row unchanged. |
| `3-ring-pass.jpg` | Wing tips x=283→694 (411 px), nose (499,472), tail (516,485), body (505,476); fin tip (511,405) is 48 px lower than the old fin (510,357) and still clearly present. Cream tapered fuselage and coral tips read as a plane before gate 3; no concentric inner circles, only the diamond above the big gate. |
| `4-landing.jpg` | Plane smaller in frame as before (wing tips 573→699), fin tip (623,459) proportional, coral tip and cream body visible over the deck. Locked staging preserved: aim (634,435), FLARE armed, ILS, runway markings and superstructure framing unchanged. |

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
