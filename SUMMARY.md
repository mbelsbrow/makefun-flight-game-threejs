# Nusantara Sky Run — Three.js rebuild summary (ring-pass camera fix round)

Previous build `fed5f1a` ("final polish") led Canvas 3–1: Canvas held only the
ring-pass shot because its plane read small and far from the gate. This round
restages **only** that shot's camera so the aircraft is large, level and sitting
in the ring mouth, matching the Canvas composition. The flown moment is
untouched: RING 2/8, NEXT RING 47m, SCORE 1093, ALT 247m, SPD 114kt. Everything
else — the shaped-geometry plane mesh, coral annulus and single diamond, calm
sea, volcano, sun glare, HUD v10, flight model, scoring, three planes, missions
and all other staged shots — is unchanged. Hero, cockpit and landing screenshots
are byte-identical to `fed5f1a`. The Canvas repo was not written to; no
bundle/check/submit/push, no GitHub repo, no `~/.makefun` access, no CDN, no new
dependencies, no AI-generated assets.

## What changed this round

| File | Change |
| --- | --- |
| `game/src/shots.js` | Ring-pass branch only: after the untouched flown staging, set `state.camera = { profile: true, distance: 17.94, side: -2.59, lift: 1.5, look: { x: t.x - 5.7, y: t.y - 5.6, z: t.z + 59.9 }, cx: 583, cy: 392 }`. The boom is 18 m behind and 2.6 m to the aircraft's left, aimed 60 m past the gate; a horizontal lens shift brings the oblique airframe back onto the annulus. No change to `flyUntil`, heading, roll, score, ring or clock. |
| `game/src/render.js` | `profileCamera()` now reads optional `cx`/`cy` from the staged camera spec (defaults `w/2`, `h*0.60`), and `draw()` applies the matching horizontal frustum shift via `projectionMatrix.elements[8] = 1 - 2*cx/w`. For every other camera `cx = w/2`, so `e[8] = 0` and the rendering is bit-for-bit unchanged — confirmed by the three byte-identical screenshots. The HUD receives the same camera, so the diamond stays over the real gate. |
| `screenshots/3-ring-pass.jpg` | Re-captured with the new ring-mouth rig. |
| `screenshots/1-hero.jpg`, `screenshots/2-cockpit.jpg`, `screenshots/4-landing.jpg` | Not re-staged; re-capture produced byte-identical files. |
| `RINGPASS_FIX_BRIEF.md`, `SUMMARY.md` | Brief and this summary committed for provenance, as in earlier rounds. |

## How the plane is built now

All geometry is generated locally in `game/src/render.js`; no model is loaded.
This is unchanged from the previous round.

| Part | Geometry |
| --- | --- |
| Fuselage | One `LatheGeometry` (14 radial segments) from a 14-station `(z, radius)` profile: tapered tail cone, a barrel from z=-2.8 to 4.1 that is ~3× its 2.36 diameter, and a tapered nose. Smooth Lambert shading lets golden-hour light model the form. |
| Shading / livery | A custom non-indexed `BufferGeometry` ribbon follows the lathe radius for the warm tan belly; two more ribbons are coral flank stripes. Both use `computeVertexNormals()` so each facet shades independently. Paint selection still tints both body materials and the coral accent. |
| Wings | Custom `BufferGeometry` thin solids: tapered, swept planform with slight dihedral, root x=0.45 buried inside the barrel, tip x=7.25. The outer 1.1 units are separate coral-tip panels; roots are cream. |
| Tail | A smaller tapered, dihedral `BufferGeometry` stabiliser with coral tip caps, plus a thin swept vertical fin built from two stacked `BufferGeometry` panels: cream base and coral tip. The fin rises ~1.36 above the fuselage top and its top is swept ~1.05 aft — proportional, never a rectangular slab. |
| Prop | A coral `ConeGeometry` spinner and two slim, slightly twisted two-sided `BufferGeometry` blades (translucent dark, 0.55 alpha), so the nose stays visible. Prop rotation is unchanged. |
| Canopy | Upper `SphereGeometry` hemisphere, scaled 1 × 0.70 × 1.55 and tinted dark teal, with a slim coral `TorusGeometry` rim — reads as a crewed aircraft from the chase and side views. |
| Gear | Shown only on final approach: slim tapered cylinders and round wheels. |

The game remains at exactly 14 browser requests.

## Concentric-circle fix

The circles were later course gates viewed through the active gate, not a HUD
artefact. `render.js` draws only the active gate; the HUD's single coral diamond
26 px above the projected ring remains the marker. The new ring-mouth shot still
shows one annulus and one diamond.

## Screenshots

All four re-captured from the deterministic seeded autopilot
(`?shot=…&seed=20261126`) at 1280×720, JPEG quality 92. Every page load made
**14 requests**, all local; **zero external URLs**, **zero console errors or
warnings**.

| File | Bytes | SHA-256 | Staged state |
| --- | --- | --- | --- |
| `screenshots/1-hero.jpg` | 107,895 | `17561f6674f8806995edabd8e70ef57da95273f4dffa3e8b4fdfc6d3ac584c13` | ring 4/8, 195 m, 113 kt, score 2456, 01:15, 3/4 chase — byte-identical to `fed5f1a`. |
| `screenshots/2-cockpit.jpg` | 109,033 | `6b5802d4ecb304b1f3986a89184073f52acc52c43e0bf16dd9660db8b6350d9d` | ring 3/8, 235 m, 112 kt, score 1756, 01:19, cockpit — byte-identical to `fed5f1a`. |
| `screenshots/3-ring-pass.jpg` | 104,738 | `86467777ae18882c2026b449a7c58097459eb0c142327494cfbdbbaa19b5c23b` | ring 2/8, 247 m, 114 kt, score 1093, 01:20, NEXT RING 47m, ring-mouth rig. |
| `screenshots/4-landing.jpg` | 100,589 | `d544b3de86f9bedbd119f34bbd8cbf690db467ec77ec471ea2faacdfb5bcc8fa` | ring 8/8, 23 m, 92 kt, score 5511, 00:51, FLARE armed — byte-identical to `fed5f1a`. |

All four are ≤256 KiB. `grep -rnE 'https?://' game/` returns no matches.

## Dossier determinism

Two independent `MAKEFUN_OUTPUT_DIR` runs of `node main.ts` produced
byte-identical `dossier.json` files (`cmp` passed, 665,835 bytes each). The size
grew by 22,937 bytes over `fed5f1a` solely because the ring-pass JPEG embedded in
the dossier grew by 16,786 bytes (base64 expansion).

**New SHA-256:** `12cf97a9d3d5f89e010745ba8ad7d6a6b8025c5553f6ea2f0a57db6a9dfc6bbe`

## Verification

- **Functional harness: 29/29 PASS** in real Chrome/WebGL — pill geometry,
  live ALT/SPD/HEADING, diamond on the projected next ring, real gate crossings,
  pause, crash respawn, three distinct planes, eight rings → `SAFE` landing
  (score 7740), 14 requests, `external: []`, zero console errors/warnings.
- **Real-keyboard harness: 10/10 PASS** — `D`, `S`, `Shift`, `P`, `C`, `R`,
  full autopilot landing, restart after landing, no console errors/warnings.
- **Syntax:** `node --check` passed on `main.ts`, `serve.ts`, all
  `game/src/*.js` and `game/vendor/three.min.js`.
- Chrome/WebGL: 1280×720 `#scene`, 14 local requests per shot, no external URL,
  no console output; `grep -rnE 'https?://' game/` has no matches.

## Ring-pass pixel geometry vs the Canvas target

QA used live `window.__game.project()` geometry plus JPEG pixel/colour maps
decoded with ffmpeg, because direct image display is unavailable to this model.
Canvas reference numbers are from its committed
`bounties/makefun-flight-game/screenshots/3-ring-pass.jpg`.

| Measured | Canvas target | This build | Verdict |
| --- | --- | --- | --- |
| Plane bounding box | ~330 px wide, level profile | x=434–931, y=355–464 → **497 px wide**, 109 px tall | Exceeds the ≥300 px target; fuselage, wings, fin and tail project as separate points. |
| Fuselage (nose→tail) | long, near-horizontal | nose (631,443), tail (819,464) → **188 px**, slope 0.11 (~6°) | Reads in level side profile, not head-on. |
| Dense cream pixels (JPEG) | plane ~x570–723 | columns x=626–831, rows y=422–495; largest run 5,752 samples | Solid lit fuselage on the right half of the annulus. |
| Nose x | at/just past ring centre-x | **631** (HUD nav nose 619) | Nose meets the ring centre. |
| Nose-to-ring gap | ~0 px | **0 px** (ring centre x=630.6; HUD nav gap 12 px) | Was ~312 px at `fed5f1a`; now reads as entering the gate. |
| Ring centre | ~(630, 415) | **(630.6, 414.7)** | On target. |
| Ring diameter | ~400 px vertical | **404 px vertical** (radius 202), 356 px horizontal (radius 178); pixel map arcs span x≈390–823, y≈213–617 | Large, clean, slightly elliptical under the oblique view, as expected. |
| Markers / scenery | one annulus, one diamond, dotted line, calm sea, volcano, sun glare | one coral annulus, single diamond at (630.6,388.7) 26 px above the gate, short dotted line from the nose now that the gap is closed, sea/volcano/glare unchanged | All preserved. |

**Honest trade-off:** a strictly side-on camera (the ~70° rig at `fed5f1a`)
cannot put the nose at the ring centre — the 47 m depth gap projects to a
300–500 px horizontal gap. The Canvas overlap is possible only from an oblique
view roughly along the flight axis, which foreshortens the fuselage. This rig is
that compromise: the nose lands exactly on the ring centre, the 497 px wingspan
still spans the annulus, and the fuselage stays level at 188 px. The fuselage
trails to the *right* of the ring centre (Canvas's trails slightly left), so the
aircraft covers the ring's right half rather than crossing its left edge; this
is the closest measurable configuration that keeps both "profile readable" and
"zero gap". No head-on shot was shipped.

## Per-shot visual QA

| Shot | What the final screenshot shows |
| --- | --- |
| `1-hero.jpg` | Byte-identical to `fed5f1a`. 3/4 chase with the tail towards us; tapered cream fuselage, bubble canopy, short swept fin and coral wing tips clearly readable. Coral gate 4 ahead with one annulus and one diamond; volcano right, carrier left, calm teal sea and sun glare intact. |
| `2-cockpit.jpg` | Byte-identical to `fed5f1a`. Pilot view with pillars, locked HUD v10 instruments and the hint row unchanged; one coral annulus with a single diamond marker, no concentric gates. |
| `3-ring-pass.jpg` | **Ring mouth achieved.** A large level aircraft sits in a centred 404 px coral annulus: bbox 497 px wide, nose (631,443) at the ring centre (631,415), tail (819,464) only ~21 px lower, dense cream fuselage x=626–831 / y=422–495, wings reaching across the annulus. Single diamond 26 px above the gate; all five HUD values unchanged (RING 2/8, 47m, 1093, 247m, 114kt). Sea, volcano and sun glare unchanged. |
| `4-landing.jpg` | Byte-identical to `fed5f1a`. FLARE armed with the legible dark `HOLD SINK 2–5 M/S` chip, ILS needles and the plane on the deck centreline unchanged. |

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

Round log: `/data/home/makefun-opencode/bounties/opencode-threejs-ringpass.log`
(entries marked `threejs ring-pass camera fix round`).

No `bundle`, `check`, `submit`, GitHub repo or push was performed; `~/.makefun`
was untouched.
