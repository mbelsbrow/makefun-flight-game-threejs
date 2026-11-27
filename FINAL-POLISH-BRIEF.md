# FINAL POLISH — Three.js Nusantara Sky Run (make.fun best-flight-game-20261126-0057)

You are opencode agent `build`, model free only (default opencode/big-pickle).
Work in repo: /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
Current HEAD: fc4746b (plane rebuilt from shaped geometry, concentric circles fixed).
Do NOT bundle, check, submit, push, or touch ~/.makefun. Do NOT write into the
Canvas repo /data/home/makefun-opencode/bounties/makefun-flight-game/.

## Context (already verified, do not redo)
- Three.js now leads Canvas 3–1 after the plane rebuild: hero Three.js (narrow),
  ring-pass Canvas (narrow), cockpit Three.js (narrow), landing Three.js (clear).
- Current screenshots in game/screenshots/ (1280x720, q92, ≤256 KiB) and
  ~/workspace/makefun-flight-game/screenshots-threejs/ locally.
- Dossier SHA-256: fa96efb5ecae23b26495f2dddec61d436b257601efb7879c77255f438637e7c4.
- Harness 29/29, real keyboard 10/10. HUD v10 locked. Flight model, scoring,
  3 planes, missions unchanged.

## FIX LIST — exactly these two items, in priority order. Do not expand scope.

### 1. RING-PASS RESTAGE TO SIDE PROFILE (priority — the one shot Canvas still holds)
Current Three.js ring-pass stages the plane nearly head-on/foreshortened, so
the fuselage length doesn't read. Restage ONLY this staged shot's
camera/positioning (game/src/shots.js camera for the ring-pass shot, and
render support in game/src/render.js if needed):
- Put the camera to the SIDE so the plane is seen in LEVEL SIDE PROFILE —
  fuselage, wings and tail all readable — flying into the large clean coral
  ring centred in frame.
- Same moment as now: RING 2/8, NEXT RING 47m, SCORE 1093, ALT 247m, SPD 114kt.
- Model the staging on what makes the Canvas ring-pass the strongest shot
  (level side profile, plane entering the ring), but keep the rebuilt Three.js
  plane mesh, the clean coral annulus + single diamond marker, calm sea,
  volcano, and sun glare.
- Do NOT change the flight model, gameplay, autopilot path, or the ring
  itself — only the shot's camera angle/position (and framing).

### 2. HOLD SINK LEGIBILITY IN LANDING
`HOLD SINK 2-5 M/S` is still faint where it overlaps the arch/palms. Make it
fully legible — brighten it, move it to a clean sky area, or put a dark chip
behind it (like the FLARE chip). Keep FLARE + ILS visible, RING 8/8,
ALT 23m, SPD 92kt, deck + markings + plane on centreline unchanged.

## DO NOT TOUCH
Hero shot, cockpit shot, the world (islands, volcano, palms, lighthouse,
town, teal sea, carrier), the coral rings, HUD v10, flight model, scoring,
3 planes' handling, missions, or landing staging beyond the HOLD SINK fix.
Hero and cockpit screenshots should come out byte-identical; if they change,
say so explicitly and why. If a regression appears anywhere, revert it.

## VERIFY BEFORE FINISHING (all mandatory)
1. Functional harness 29/29 + real keyboard 10/10 re-run.
2. `node --check` on main.ts, serve.ts, all game JS files.
3. Re-capture all 4 screenshots 1280x720, quality 92, each ≤256 KiB.
4. Dossier determinism: two `main.ts` runs byte-identical; record new SHA-256.
5. 14 browser requests per shot, zero external URLs, zero console
   errors/warnings, no `http(s)://` in game/.
6. Visual QA per shot: describe what you see in each new screenshot
   (especially: does the ring-pass plane now read in full side profile?
   Is HOLD SINK legible?). Do NOT claim a fix landed without seeing the shot.

## FINISH
Commit with message "threejs final polish: side-profile ring-pass, legible HOLD SINK".
Tree must be clean. Update SUMMARY.md (new sizes, new dossier SHA-256, what
changed per file, per-shot QA). Append to
/data/home/makefun-opencode/bounties/opencode-threejs-final-polish.log
(mark entries "threejs final-polish round").
