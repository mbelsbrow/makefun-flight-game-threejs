# Nusantara Sky Run — delivery summary

## What was built

An original, offline Canvas 2D flight game. No game code, art, sound or screenshots
were copied from anywhere: geometry, shading, aeroplanes, particles and WebAudio
sound are generated in the source. Only the kit's `LICENSE` and
`vendor/makefun-game.ts` are verbatim kit files.

Files in this repository:

- Entry / packaging: `main.ts`, `serve.ts`, `.gitignore`, `README.md`, `SUMMARY.md`, `shots.json`
- Kit files copied verbatim: `LICENSE`, `vendor/makefun-game.ts`
- Page: `game/index.html`, `game/style.css`
- Game modules (`game/src/`): `config.js`, `rng.js`, `math3d.js`, `world.js`,
  `flight.js`, `aircraft.js`, `render.js`, `hud.js`, `audio.js`, `input.js`,
  `shots.js`, `main.js`
- Screenshots: `screenshots/1-hero.jpg`, `screenshots/2-cockpit.jpg`,
  `screenshots/3-ring-pass.jpg`, `screenshots/4-landing.jpg`

`main.ts` copies only `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` and writes
`dossier.json`. `BRIEF.md`, `BRIEF.b64`, `RUN_PROMPT_FLIGHT.md` and `FIX_BRIEF.md`
are git-ignored instruction files and are never copied into the output.

## FIX round (27 Nov 2026)

Same game, no rebuild and no Three.js. The four problems in `FIX_BRIEF.md` were fixed:

1. **Near-plane clipping.** `math3d.js` gained `clipTriangleNear()`, a
   Sutherland–Hodgman cut against a 4 m camera near plane, and a camera-boom
   override. `render.js` runs sea/island/carrier, ring, ghost and effect triangles
   through it before projection, fans the clipped polygon into triangles, and
   keeps a final 10%-of-frame area guard. The aircraft triangles are tagged
   `noClip` and are deliberately left whole, being close to the chase camera by
   design. Largest *world-detail* triangle after the fix (measured from the live
   renderer): hero 2.18%, cockpit 8.00%, ring-pass 2.43%, landing 3.17% of the
   frame — all below the 10% limit. Large sea facets may still fill the
   foreground; that is the sea/sky background the acceptance rule allows.
2. **Ghost trail.** The cream quads were halved to 0.8 m half-width and alpha
   0.16 for live play, and hidden completely in staged shots (`state.staged`),
   so they can no longer cross the camera as a wall.
3. **Staging (`shots.js`).** Ring-pass now stops with rings 1–2 behind and gate 3
   still ~48 m ahead, wings levelled and no chime/score float; the ring is at
   (640, 432), the diamond at (640, 406) and the nose at (598, 425) — a short,
   near-horizontal dotted line into the ring. Landing keeps the real armed-flare
   moment of the SAFE autopilot approach (no faked touchdown) but moves the
   chase boom to 115 m back / 26 m up, looking at the deck centre. Hero stops on
   a level chase frame with ring 4 ahead, tail nearest the camera, carrier left
   and volcano right.
4. **HUD legibility (layout unchanged).** The ALT value box moved from x+28 to
   x+44 and the SPD box from x−86 to x−108, clearing the tape numbers; the
   bottom-right hints are shortened and right-aligned 32 px inside the frame;
   compass labels/ticks are slightly brighter; the score float is smaller.
   Palette, pill geometry, group order, tapes, compass strip and all gameplay
   numbers are untouched.

Polish within the existing palette: finer flat-shade quantisation (12→32 steps,
fog 12→24) smooths the sunset facets, ring glow is quieter than the aircraft,
and the propeller gained a small cream spinner hub. No new colours, assets or
network loads.

## Screenshots

All four are genuine 1280×720 Chrome renders of live game states, staged by
flying the seeded in-game pilot through the identical fixed-step physics used by
the player (`?shot=…&seed=20261126`), then captured at JPEG quality 92.

| File | Bytes | State captured |
| --- | ---: | --- |
| `screenshots/1-hero.jpg` | 118,548 | ring 4/8, 195 m, level chase view, tail toward camera, carrier left + volcano right |
| `screenshots/2-cockpit.jpg` | 116,701 | ring 3/8, 235 m, cockpit view with lit gauges and attitude ball |
| `screenshots/3-ring-pass.jpg` | 118,948 | ring 2/8, level wings, gate 3 ~48 m ahead, diamond + short dotted line |
| `screenshots/4-landing.jpg` | 94,061 | ring 8/8, 23 m, real armed flare, deck centre + ILS + FLARE visible |

Each is ≤256 KiB, long side 1280, short side 720. Pixel analysis after the re-capture:
hero sky amber 40%, sea teal 75%, pill dark 63%; ring-pass sea teal 82%, plane
bright pixels 51% in the centre sample; cockpit lower panel 84% dark; landing
has 5,964 bright runway/marking pixels in the mid-lower frame and 2,783 coral
pixels in the ILS/FLARE zone. No browser request left localhost and there were
no console errors or warnings during capture.

## Verification, element by element

Tests ran against the real page at 1280×720 in headless Chromium, after the fix.
A 29-check functional harness and a 10-check real-keyboard harness were used;
**all 39 checks passed**.

| Requirement | Result and evidence |
| --- | --- |
| Functional harness | PASS — 29/29, re-run after the last code change. |
| Real keyboard play-test | PASS — 10/10; real key events rolled, pitched, throttled, paused, switched camera, restarted, flew eight rings, landed and restarted again. |
| Syntax | PASS — `node --check` on `main.ts`, `serve.ts` and every `.js` file under `game/`. |
| Top pill geometry / order | PASS — pill x=340, w=600, h=42 at y=14; HEADING group x=640 (exact centre); order TIMER, RING, HEADING, NEXT RING, SCORE; colours and font sizes as locked in v10. |
| Compass strip | PASS — transparent, 300 px wide, centred under HEADING; ticks and labels scroll with heading; centre readout coral with coral triangle. |
| ALT / SPD tapes | PASS — clean sequential numbers, equal 396 px height, live values boxed and now offset clear of the number column; ALT follows altitude, SPD fill follows speed. |
| Timer, counter, distance, score | PASS — timer counts down; rings increment only inside gates; NEXT RING distance decreases; score rises on passes and landing. |
| Ring marker / dotted line | PASS — diamond at projected ring (x, y−26), line from the projected nose to the ring; no arrow, no bottom NEXT RING pill. |
| PAUSE / CAM / crash / respawn | PASS — keyboard and buttons verified; crash respawns at last ring with score loss, not game over. |
| Planes, paint, missions, restart | PASS — three distinct handling specs and trajectories; paint/mission change real state; `R` resets everything. |
| Eight rings + graded landing | PASS — seeded run passed rings 1…8 then `SAFE TRAP +2229` (9.5 m centre error, 90.7 kt, 1.98 m/s sink); score 7,740. |
| Offline / no errors | PASS — 14 browser requests, zero external URLs, zero console errors or warnings. |
| Deterministic dossier | PASS — two `main.ts` runs with different output dirs produced byte-identical `dossier.json`; **new SHA-256 `40b21573e00d9c461297232e2515b6020b2aed73eed76b087ad96267b22341fd`** (4 screenshots, 14 source files). |

## Per-shot visual QA (after the fix)

The vision model available in this session cannot ingest images, so QA used
ffmpeg-decoded pixel measurements, ASCII colour maps of every decoded frame,
and live renderer/camera instrumentation in the same Chrome page. All five
acceptance checks pass:

| Shot | Giant triangles | Staging | HUD text |
| --- | --- | --- | --- |
| 1-hero | PASS — largest world-detail triangle 2.18% of frame; no cream wall. | PASS — true chase: tail at depth 15.6 m, nose at 30.4 m, wingtip projected at x=827; wings level; ring 4 at (640,432), carrier at x≈469, volcano on the right. | PASS — cream hint glyphs end at x≤1246 inside 1280; ALT/SPD boxes clear of numbers. |
| 2-cockpit | PASS — largest detail triangle 8.00% (<10%); aircraft hidden by cockpit by design. | PASS — ring 3 ahead with diamond, lit ALT/SPD gauges, throttle and attitude ball. | PASS — no clipped glyphs; cockpit panel dark 84% in the lower sample. |
| 3-ring-pass | PASS — largest detail triangle 2.43%; ghost hidden in staged shots. | PASS — `ringIndex=2` (gate 3 still ~48 m ahead), roll 0, ring at (640,432), nose at (598,425), diamond at (640,406); no score float. | PASS — hint glyphs end at x≤1048; tapes clear. |
| 4-landing | PASS — largest detail triangle 3.17%; superstructure screen box 633–831 × 282–389 = 2.3% of frame, far below 25%. | PASS — real armed flare; deck centre (640,432), plane tail (626,479), runway markings and ILS visible; sea/horizon still in frame. | PASS — FLARE and HOLD SINK cue in the coral centre zone; no clipped text. |

The ASCII colour maps confirm the composition: amber sky over teal sea in all
four frames, a compact white aircraft in the centre of hero and ring-pass, a
coral ring ahead in ring-pass, and a dark cockpit panel in the cockpit shot.
Nothing was composited or retouched.

## How to run

```sh
node serve.ts --port 8080   # open http://localhost:8080/
# or open game/index.html directly in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # deterministic hand-in output
```
