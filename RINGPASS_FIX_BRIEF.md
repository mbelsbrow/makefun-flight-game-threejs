# RING-PASS CAMERA FIX — Three.js Nusantara Sky Run (make.fun best-flight-game-20261126-0057)

You are opencode agent `build`, model free only (default opencode/big-pickle).
Work in repo: /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
Current HEAD: fed5f1a (final polish: side-profile ring-pass, legible HOLD SINK).
Do NOT bundle, check, submit, push, or touch ~/.makefun. Do NOT write into the
Canvas repo /data/home/makefun-opencode/bounties/makefun-flight-game/.

## Context (already verified, do not redo)
- Three.js leads Canvas 3–1: hero Three.js (narrow), ring-pass Canvas (very
  narrow), cockpit Three.js (narrow), landing Three.js (clear).
- Canvas wins ONLY the ring-pass shot. The user ordered: fix the ring-pass
  camera, make it like Canvas — whatever is superior in Canvas, apply it to
  Three.js. This round's scope is the ring-pass camera ONLY.
- Current screenshots in game/screenshots/ (1280x720, q92, ≤256 KiB) and
  ~/workspace/makefun-flight-game/screenshots-threejs/ locally.
- Dossier SHA-256: 15901cb6a93902098e3bd4fb64f42adac2bdb477ca2072d8c340d7c1e503b746.
- Harness 29/29, real keyboard 10/10. HUD v10 locked. Flight model, scoring,
  3 planes, missions, plane mesh unchanged.

## THE PROBLEM — measured from direct viewing of both shots (1280x720)
Current Three.js ring-pass: the plane IS in level side profile (fuselage /
wings / tail readable, clean coral ring, single diamond, dotted racing line),
BUT the plane is SMALL (~180px wide, ~14% of frame) and FAR from the ring
(nose at x~390, ring left edge at x~560 — ~170px of empty sea/sky gap). It
reads as approaching from a distance, not entering the ring.

Canvas ring-pass (the winning composition — reference in
/data/home/makefun-opencode/bounties/makefun-flight-game/screenshots/3-ring-pass.jpg):
- Plane is LARGE: ~330px wide, ~26% of frame width. Fuselage, wings and tail
  all readable in level side profile.
- Plane is AT THE RING'S MOUTH: the plane overlaps the ring's annulus — its
  nose is at/just past the ring's centre, the fuselage crosses the ring's
  left edge. The plane is INSIDE the ring's circle on screen, not separated
  from it. The shot reads as ENTERING the ring.
- Ring is large and centred: diameter ~400px vertically (~55% of frame
  height), centre ~(630, 415). Plane vertical centre ~y 410 (~57% down).
- Same staged moment as Three.js: RING 2/8, NEXT RING 47m, SCORE 1093,
  ALT 247m, SPD 114kt. The difference is PURELY the camera.

## THE FIX — restage ONLY the ring-pass shot's camera
Change ONLY the ring-pass shot's camera in game/src/shots.js (and render
support in game/src/render.js if needed). Do NOT change the flight model,
gameplay, autopilot path, the ring, the plane mesh, or the staged game moment.
Keep the same HUD values (RING 2/8, NEXT RING 47m, SCORE 1093, ALT 247m,
SPD 114kt).

Iterate the camera (position, angle, distance, FOV) against live projections
and pixel maps — the same measurement-driven method as the last round — until
the new shot matches the Canvas composition on these measured targets:
1. Plane width >= ~300px (~25% of frame width), fuselage/wings/tail readable
   in level side profile. Do NOT regress to head-on/foreshortened.
2. Plane AT THE RING'S MOUTH: the plane overlaps the ring's annulus on
   screen — nose at or just past the ring's centre-x, fuselage crossing the
   ring's left edge, gap between nose and ring ~0. The shot must read as
   ENTERING the ring, not approaching from afar.
3. Ring stays large and centred (diameter ~400px, centre ~(630, 415)),
   clean coral annulus, single diamond marker, dotted racing line from nose
   to ring, calm sea, volcano, sun glare.
4. The previous round's side camera (~70 deg off the flight axis) is a
   starting point, NOT a constraint. If matching the Canvas overlap needs a
   more oblique camera (partly along the flight axis, so the 47m depth gap
   foreshortens on screen) or a closer camera with a narrower FOV, do that —
   but the fuselage length must still read clearly in profile. Find the angle
   where the plane still reads in profile AND overlaps the ring. If you
   cannot hit both at once, say so explicitly in SUMMARY.md with the numbers
   you measured, and keep the closest attempt — do not silently ship a
   head-on shot.
5. If you find another concrete, visible Canvas advantage IN THIS SAME SHOT
   (measured, not invented), you may fix that too. No HUD, gameplay, world,
   or other-shot changes.

## DO NOT TOUCH
Hero shot, cockpit shot, landing shot, the world (islands, volcano, palms,
lighthouse, town, teal sea, carrier), the coral rings, HUD v10, flight
model, scoring, 3 planes' handling, missions. Hero, cockpit and landing
screenshots must come out byte-identical; if any of them changes, say so
explicitly and why. If a regression appears anywhere, revert it.

## VERIFY BEFORE FINISHING (all mandatory)
1. Functional harness 29/29 + real keyboard 10/10 re-run.
2. `node --check` on main.ts, serve.ts, all game JS files.
3. Re-capture all 4 screenshots 1280x720, quality 92, each ≤256 KiB.
4. Dossier determinism: two `main.ts` runs byte-identical; record new SHA-256.
5. 14 browser requests per shot, zero external URLs, zero console
   errors/warnings, no `http(s)://` in game/.
6. Visual QA by pixel measurement (live projections + JPEG pixel maps):
   report the new ring-pass plane bounding box + width in px, nose x,
   ring bounding box + centre, and the nose-to-ring gap in px, and compare
   each against the Canvas targets above. Do NOT claim the flip landed
   without these numbers.

## FINISH
Commit with message "threejs ring-pass camera fix: big plane at the ring mouth, like Canvas".
Tree must be clean. Update SUMMARY.md (new size, new dossier SHA-256, what
changed per file, measured pixel geometry vs Canvas targets, per-shot QA).
Append to /data/home/makefun-opencode/bounties/opencode-threejs-ringpass.log
(mark entries "threejs ring-pass camera fix round").
