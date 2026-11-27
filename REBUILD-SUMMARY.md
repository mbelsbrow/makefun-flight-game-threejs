# REBUILD SUMMARY — density + gap fix (Three.js Nusantara Sky Run)

Rebuild attempt against HEAD `8a0f257`. Scope: P0-1…P0-4 complete, P1-1 complete,
P1-2 intentionally skipped (see "Honest notes"). No instruction file was committed or
copied into the output.

## Files changed

| File | What changed |
| --- | --- |
| `game/src/flight.js` | Real `plane.fuel` state: burns with throttle (≈90 s sortie), drops 5% on a respawn; wing strikes now accumulate real `wingDamage` so the HULL bar moves. |
| `game/src/hud.js` | Added mission card under the locked pill, numbered gate chip with live range, round radar with blips derived from remaining gate bearings/ranges, THR/FUEL/HULL bars from real state, live tower/ATC line, and `radarBlips()`/`cockpitReadouts()` hooks. Density panels draw after the cockpit panel so they stay visible in every camera (cockpit radar shifts right of the SPD gauge). Added cockpit MFD (ENG/ILS), FUEL/EGT/RPM, PAPI/ILS indicators and yoke/throttle silhouettes. Locked pill, compass strip and tapes untouched. |
| `game/src/shots.js` | Hero restaged on a closer boom (`distance 20`, `lift 2.2`, `side 4.2`) at 112 m from ring 4; landing restaged on a closer centred boom (`distance 42`, `lift 8`) keeping the deck centreline/ILS in frame. Ring-pass rig unchanged. |
| `game/src/render.js` | Navigation lamps (red port, green starboard, white tail), translucent prop-wash disc that only shows at speed, brighter hemisphere/ambient/sun and fog, a second cloud band in the sky shader. |
| `game/src/world.js` | Gabled red-roof houses, conical pine groves, red suspension bridge with sagging cables, two island runways with control towers, layered drifting volcano smoke, port-side carrier escort, PAPI lamps and arresting wires, brighter deck/hull and a stronger sea sun-glare path. |
| `screenshots/*.jpg` | All four staged frames recaptured at 1280×720, JPEG q92 from this build. |
| `.gitignore` | Ignore `REBUILD-BRIEF.md` alongside the other instruction-only briefs. |

## Screenshots (1280×720, JPEG q92)

| File | Bytes | Staged state |
| --- | ---: | --- |
| `screenshots/1-hero.jpg` | 136,286 | ring 4/8, 112 m next gate, 178 m, 114 kt, score 2456 |
| `screenshots/2-cockpit.jpg` | 140,641 | ring 3/8, 189 m next gate, 235 m, 112 kt, MFD live |
| `screenshots/3-ring-pass.jpg` | 130,085 | ring 2/8, 47 m, level just before the gate |
| `screenshots/4-landing.jpg` | 121,353 | ring 8/8, final 39 m, 2.6 m/s sink, deck + PAPI + wires |

All are under the 256 KiB cap.

## Verification (real browser / real game state)

- `node --check` on `main.ts`, `serve.ts` and every `game/src/*.js`: **pass**.
- Functional harness: **29/29 pass** (ALT/SPD/heading/timer/ring/scoring/diamond/dotted line,
  pause, CAM, all flight axes, 8 rings then graded SAFE landing, crash respawn, all three
  airframes handle differently, restart, paint/mission selection).
- Real-keyboard harness: **10/10 pass** (keys drove eight rings, SAFE landing, score 7740,
  R restarts; zero console errors).
- New-element harness: **13/13 pass**, with evidence:
  - mission card string `NUSANTARA SKY RUN — RING n/8` equals the real ring index (0/8 at reset);
  - ATC `TOWER LAJU RING 0/8 210M 330M` matches real distance 210 m, altitude 330 m; on final it reads `FINAL 2.6M/S SINK 39M`;
  - boxed ALT/SPD chips equal the tape values (`alt 330 = round(pos.y)`, `spd 114 = round(speedKt)`, chip/value geometry aligned);
  - radar blips equal the real remaining-gate bearings/ranges (indices 0–3, distances 210/422/637/850 m) and move with flight (210 m → 93 m);
  - THR bar follows the real lever (72% → 100%), FUEL falls with throttle burn (100% → 98%), HULL drops to 72% on a real strike and returns to 100% on respawn;
  - gate chip equals `RING 1/8 · 214M` with the real range;
  - nav lamps (`ff6b4a`, `6fe8c2`, `f5e6c8`) and exactly one prop-wash disc exist on the real aircraft;
  - cockpit MFD THR/FUEL/RPM/EGT and ILS GS/LOC/PAPI equal values recomputed from the live state.
- Geometry staging measurements: hero plane spans x≈291–733 and the next ring radius grew
  from ~58 px to ~99 px; ring-pass plane spans x≈435–892 inside a ~198 px-radius ring mouth;
  landing plane spans x≈535–743 (was ~575–700). Bridge/tower/village/smoke/carrier/escort
  all project inside the hero or ring-pass frame; in landing the escort projects at x≈258,
  three PAPI lamps and all four wires are inside the frame.
- Pixel checks (Pillow): all four frames 1280×720; HUD ink present in pill, mission card,
  bars, radar and ATC regions (e.g. hero pill bright=1959 coral=81, mission bright=740,
  bars bright=4342, radar bright=738, ATC bright=494). Cockpit panel no longer hides the
  bars/radar (cockpit bars bright=1965 vs 0 before the draw-order fix). No giant-triangle
  artefacts, no frame-edge clipping; chip/tag/card/button rectangles do not overlap
  (bars y576+, tape ends y558; buttons y674+; mission card y104–130 below compass y63–98).
- Browser: 14 requests per staged load, zero external URLs, zero console errors/warnings.
  `grep -rnE 'https?://' game/` → no matches.
- Dossier determinism: `MAKEFUN_OUTPUT_DIR` run twice → byte-identical `dossier.json`
  (`cmp` passed), 824,292 bytes.
- **Dossier SHA-256:** `ac66052619ba09e62017fce2aef2a38facf2db3285ee62c1f9c6b772c150b247`

## Honest notes

Against the previous screenshots, the frames are materially denser: the aeroplane and next
ring are much larger, the gate is numbered with a live distance, the HUD adds five real-data
instrument groups without touching the locked pill, the islands now have villages/red roofs,
pines, a red bridge, runways/towers and volcano smoke, the carrier has an escort, PAPI and
wires, and the landing frame is brighter (mean RGB 151/123/112 vs 133/114/104 before).
The 4th frame was kept as the landing shot, not a debrief: P1-2 was deliberately skipped so
the P0-4 brightness/deck/ILS work stays visible and no new shot mode risks the time-box.
Some newly added scenery is small at thumbnail size (the bridge reads best in ring-pass,
the smoke plume in hero); no fake or hard-coded HUD values were introduced.

## How to run / verify

```bash
cd /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
node serve.ts --port 8090
# open http://127.0.0.1:8090/ (keys: W/S pitch, A/D roll, Q/E rudder, SHIFT throttle,
# C camera, P pause, R restart, H hangar) or ?shot=hero|cockpit|ringpass|landing&seed=20261126
node /tmp/opencode/verify.mjs            # 29/29 functional
node /tmp/opencode/keyboard.mjs          # 10/10 real-keyboard
node /tmp/opencode/rebuild-new-verify.mjs # 13/13 new elements
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts  # dossier.json + game/ + screenshots/
```
