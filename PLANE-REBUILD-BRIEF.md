# THREE.JS PLANE REBUILD — TARGETED ROUND

Repo: /data/home/makefun-opencode/bounties/makefun-flight-game-threejs
HEAD: 793f457 (clean tree). Do NOT touch the Canvas repo
/data/home/makefun-opencode/bounties/makefun-flight-game (HEAD 76a741e is the
comparison baseline).

## Context
Nusantara Sky Run, make.fun flight game bounty best-flight-game-20261126-0057.
Round-2 rematch verdict (direct viewing of all 8 real screenshots): hero Canvas
wins, ring-pass Canvas wins, cockpit Three.js wins narrowly, landing Three.js
wins narrowly — still 2-2, Canvas wins narrowly on judge criterion 1. The
user likes the Three.js rings and world (coral rings, volcano, islands, teal
sea, carrier, depth, sun glare). The ONLY weakness is the aircraft mesh.
A proper plane could flip hero + ring-pass to Three.js.

## The problem
The current plane is an assembly of boxes and cylinders. From behind it reads
as a white wing bar. The previous fix round made the tail fin a
disproportionately tall orange slab (reads like a billboard or sail) while the
fuselage stayed small and partly hidden behind the wing. Tweaking proportions
of the primitive model has hit its ceiling. This round must REBUILD the mesh
properly from shaped geometry.

## Rebuild spec — proper low-poly prop plane
Build the aircraft from shaped geometry: lathe, extrude, custom
BufferGeometry, tapered shapes. NOT a stack of boxes and cylinders.

1. Fuselage: long and tapered, roughly 3x its diameter, with a tapered nose
   and a tail cone. Cream body with coral accents, shaded so the 3D form
   reads in golden-hour light.
2. Wings: tapered planform with slight dihedral, clearly attached to the
   fuselage (not a floating bar).
3. Tail: horizontal stabilizer plus a vertical fin that is PROPORTIONAL —
   about 1/3 of fuselage height, slightly swept back. Never a tall
   rectangular slab.
4. Prop: spinner cone plus 2-blade prop, subtle, must not hide the nose.
5. Canopy: a bubble or canopy shape on top of the fuselage (dark-tinted),
   so the plane reads as a crewed aircraft.
6. Livery: cream fuselage plus coral accents (fin tip, wing tips, stripe),
   matching the locked palette teal / amber / cream plus coral #FF6B4A.
7. Keep the 3/4 rear chase camera offset (it works — fuselage, wings, fin
   are distinguishable) and keep the plane size on screen similar to now.
   The plane must read unambiguously AS A PLANE at a glance in hero and
   ring-pass.
8. ALSO FIX: remove the concentric-circle marker inside the target ring
   (visible in hero, ring-pass, cockpit around the diamond marker). Replace
   with a single small diamond marker or nothing. Never concentric circles.

## Do NOT touch
The world (islands, volcano, palms, lighthouse, town, teal sea, carrier),
the coral rings, the HUD v10 (pill TIMER | RING | HEADING 28px centre |
NEXT RING | SCORE, ALT tape left, SPD bar right, bottom-centre hints 0.60
alpha), the flight model, scoring, the 3 planes handling, missions, landing
staging, or the cockpit framing. Only the aircraft mesh plus the ring marker
change. If a world or HUD regression appears, revert it.

## Workflow and verification (all mandatory before you report done)
- Use opencode agent build, model opencode/big-pickle (free). If it hits a
  free-usage limit, STOP and report the limit — never use a paid model.
- Re-run the functional harness (must be 29/29) and the real-keyboard test
  (must be 10/10). Run node --check on all JS files.
- Re-capture all 4 screenshots (hero, cockpit, ring-pass, landing) at
  1280x720, quality 92, each at most 256 KiB, from the deterministic seeded
  autopilot (same shots.json staging as now).
- Dossier determinism: run main.ts twice; the two outputs must be
  byte-identical. Record the new dossier SHA-256.
- Verify 14 browser requests, zero external URLs, zero console errors.
- Commit with a clear message, clean tree, update SUMMARY.md, and append a
  log entry marked threejs plane-rebuild round.
- Do NOT bundle, check, submit, push, create a GitHub repo, or touch
  ~/.makefun.
- In your final summary, describe how the mesh is built now (which geometry
  for fuselage, wings, tail, prop, canopy) and give per-shot notes on plane
  readability, fin proportion, fuselage size, and whether the concentric
  circles are gone.
