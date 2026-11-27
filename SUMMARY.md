# Nusantara Sky Run — Three.js rebuild summary (final-polish round)

Previous build `fc4746b` was the shaped-geometry plane rebuild: harness 29/29,
keyboard 10/10, dossier SHA-256
`fa96efb5ecae23b26495f2dddec61d436b257601efb7879c77255f438637e7c4`. The
rematch verdict was 3–1 in Three.js's favour, with ring-pass the one shot still
held by Canvas because its aircraft read head-on. This round restages **only**
that shot's camera into a level side profile and makes the landing `HOLD SINK`
cue legible. Everything else — the rebuilt plane mesh, coral annulus and single
diamond marker, calm sea, volcano, sun glare, flight model, scoring, three
planes, missions, HUD v10 and landing staging — is unchanged. Hero and cockpit
screenshots are byte-identical to `fc4746b`. The Canvas repo was not written to;
no bundle/check/submit/push, no GitHub repo, no `~/.makefun` access, no CDN, no
new dependencies, no AI-generated assets.

## What changed this round

| File | Change |
| --- | --- |
| `game/src/shots.js` | Ring-pass branch only: after the untouched flown staging, set `state.camera = { profile: true, distance: 26.1, side: 76.49, lift: 2.23, look: { x: t.x - 10, y: t.y, z: t.z } }`. This puts the rig ~70 m out to the aircraft's right and ~25 m behind it, aimed just left of the gate. No change to `flyUntil`, heading, roll, score, ring or clock. |
| `game/src/render.js` | Import the vector helpers; add `profileCamera()` to build the staged rig's position/axes/focal point; use it in `draw()` only when `state.camera.profile` is set and the mode is not cockpit. The HUD receives the same camera, so the diamond stays over the real gate. All other shots keep `makeCamera()`. |
| `game/src/hud.js` | `landingGuide()`: the FLARE chip grows from 152×34 to 176×50 and darkens from `0.78` to `0.88` alpha so it also backs `HOLD SINK 2–5 M/S`; that line goes from 10 px `rgba(CREAM,0.9)` to 11 px full `rgb(CREAM)`. FLARE, ILS, crosshair and needles are untouched. |
| `screenshots/3-ring-pass.jpg` | Re-captured with the new side-profile rig. |
| `screenshots/4-landing.jpg` | Re-captured with the widened chip. |
| `screenshots/1-hero.jpg`, `screenshots/2-cockpit.jpg` | Not re-staged; re-capture produced identical bytes. |
| `FINAL-POLISH-BRIEF.md`, `SUMMARY.md` | Brief and this summary committed for provenance, as in earlier rounds. |

## How the plane is built now

All geometry is generated locally in `game/src/render.js`; no model is loaded.

| Part | Geometry |
| --- | --- |
| Fuselage | One `LatheGeometry` (14 radial segments) from a 14-station `(z, radius)` profile: tapered tail cone, a barrel from z=-2.8 to 4.1 that is ~3× its 2.36 diameter, and a tapered nose. Smooth Lambert shading lets golden-hour light model the form. |
| Shading / livery | A custom non-indexed `BufferGeometry` ribbon follows the lathe radius for the warm tan belly; two more ribbons are coral flank stripes. Both use `computeVertexNormals()` so each facet shades independently. Paint selection still tints both body materials and the coral accent. |
| Wings | Custom `BufferGeometry` thin solids: tapered, swept planform with slight dihedral, root x=0.45 buried inside the barrel, tip x=7.25. The outer 1.1 units are separate coral-tip panels; roots are cream. |
| Tail | A smaller tapered, dihedral `BufferGeometry` stabiliser with coral tip caps, plus a thin swept vertical fin built from two stacked `BufferGeometry` panels: cream base and coral tip. The fin rises ~1.36 above the fuselage top and its top is swept ~1.05 aft — proportional, never a rectangular slab. |
| Prop | A coral `ConeGeometry` spinner and two slim, slightly twisted two-sided `BufferGeometry` blades (translucent dark, 0.55 alpha), so the nose stays visible. Prop rotation is unchanged. |
| Canopy | Upper `SphereGeometry` hemisphere, scaled 1 × 0.70 × 1.55 and tinted dark teal, with a slim coral `TorusGeometry` rim — reads as a crewed aircraft from the chase and side views. |
| Gear | Shown only on final approach: slim tapered cylinders and round wheels. |

The old cylinder/box/cone stack is gone, and adding no module keeps the game at
exactly 14 browser requests.

## Concentric-circle fix

The circles were later course gates viewed through the active gate, not a HUD
artefact. `render.js` draws only the active gate; the HUD's single coral diamond
26 px above the projected ring remains the marker. The new side-profile shot
still shows one annulus and one diamond.

## Screenshots

All four re-captured from the deterministic seeded autopilot
(`?shot=…&seed=20261126`) at 1280×720, JPEG quality 92. Every page load made
**14 requests**, all local; **zero external URLs**, **zero console errors or
warnings**.

| File | Bytes | SHA-256 | Staged state |
| --- | --- | --- | --- |
| `screenshots/1-hero.jpg` | 107,895 | `17561f6674f8806995edabd8e70ef57da95273f4dffa3e8b4fdfc6d3ac584c13` | ring 4/8, 195 m, 113 kt, score 2456, 01:15, 3/4 chase — byte-identical to `fc4746b`. |
| `screenshots/2-cockpit.jpg` | 109,033 | `6b5802d4ecb304b1f3986a89184073f52acc52c43e0bf16dd9660db8b6350d9d` | ring 3/8, 235 m, 112 kt, score 1756, 01:19, cockpit — byte-identical to `fc4746b`. |
| `screenshots/3-ring-pass.jpg` | 87,952 | `a19cc08839530717a34e7163d09f19330650346184be44b4d0af5c19f36852f4` | ring 2/8, 247 m, 114 kt, score 1093, 01:20, NEXT RING 47m, side-profile rig. |
| `screenshots/4-landing.jpg` | 100,589 | `d544b3de86f9bedbd119f34bbd8cbf690db467ec77ec471ea2faacdfb5bcc8fa` | ring 8/8, 23 m, 92 kt, score 5511, 00:51, FLARE armed. |

All four are ≤256 KiB. `grep -rnE 'https?://' game/` returns no matches.

## Dossier determinism

Two independent `MAKEFUN_OUTPUT_DIR` runs of `node main.ts` produced
byte-identical `dossier.json` files (`cmp` passed, 642,898 bytes each).

**New SHA-256:** `15901cb6a93902098e3bd4fb64f42adac2bdb477ca2072d8c340d7c1e503b746`

## Verification

- **Functional harness: 29/29 PASS** in real Chrome/WebGL — pill geometry,
  live ALT/SPD/HEADING, diamond on the projected next ring, real gate crossings,
  pause, crash respawn, three distinct planes, eight rings → `SAFE` landing
  (score 7740), 14 requests, `external: []`, zero console errors/warnings.
- **Real-keyboard harness: 10/10 PASS** — `D`, `S`, `Shift`, `P`, `C`, `R`,
  full autopilot landing, restart after landing, no console errors/warnings.
- **Syntax:** `node --check` passed on `main.ts`, `serve.ts`, all
  `game/src/*.js` and `game/vendor/three.min.js`.
- **Flight-model differential:** 40 runs × 900 random-control steps against
  `fc4746b`'s `flight.js` with a shared world — 0 mismatches.
- Chrome/WebGL: 1280×720 `#scene`, 14 local requests per shot, no external URL,
  no console output.

## Per-shot visual QA

Direct image display is unavailable to this model, so QA used live
`window.__game.project()` geometry, projection of named airframe points, and
JPEG pixel/luminance maps decoded with ffmpeg. The staged HUD readouts were
checked on every capture.

| Shot | What the final screenshot shows |
| --- | --- |
| `1-hero.jpg` | Byte-identical to the previous build. 3/4 chase with the tail towards us; tapered cream fuselage, bubble canopy, short swept fin and coral wing tips clearly readable. Coral gate 4 ahead with one annulus and one diamond; volcano right, carrier left, calm teal sea and sun glare intact. |
| `2-cockpit.jpg` | Byte-identical to the previous build. Pilot view with pillars, locked HUD v10 instruments and the hint row unchanged; one coral annulus with a single diamond marker, no concentric gates. |
| `3-ring-pass.jpg` | **Side profile achieved.** The rig is 70.4° off the flight direction: nose (367,414), tail (236,400), canopy (321,395), fin tip (252,379), wings (291,399) and (346,407). The fuselage spans 131 px horizontally with only ~14 px of vertical slope (~6°), so the length reads level rather than head-on; wings and tail are separate and readable. The clean coral annulus is centred at (679,440) with ~100 px horizontal and ~135 px vertical radius, and the single diamond sits at (679,414). The nose points along a near-horizontal line into the gate; because the required moment is fixed at 47 m out, the plane reads as approaching the ring rather than already inside it. Sea, volcano, sun glare and all five HUD values are unchanged. |
| `4-landing.jpg` | **HOLD SINK legible.** The widened dark chip spans x=552–728, y=310–360 and backs both lines: in the sink-text strip (y=347–360) the old image had mean luminance 175 with light text on bright sky; the new one has mean 85, 766 dark-background pixels and 205 bright glyph pixels. FLARE stays bright coral (507 coral pixels on the chip) and the ILS strip is unchanged (cream 60→62, coral 1017→1016 — JPEG noise only). Ring 8/8, ALT 23 m, SPD 92 kt, deck, markings and the plane on the centreline are unchanged. |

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

Round log: `/data/home/makefun-opencode/bounties/opencode-threejs-final-polish.log`
(entries marked `threejs final-polish round`).

No `bundle`, `check`, `submit`, GitHub repo or push was performed; `~/.makefun`
was untouched.
