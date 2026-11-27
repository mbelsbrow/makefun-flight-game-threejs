# Nusantara Sky Run

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/mbelsbrow/makefun-flight-game-threejs/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/mbelsbrow/makefun-flight-game-threejs/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)


An original, offline, single-player flight game for desktop Chrome. Fly eight coral
rings over a golden-hour Indonesian archipelago, then trap the aircraft on the
rolling carrier deck. Everything — geometry, shading, aeroplanes, sound — is
generated in code. This attempt renders the world with a locally vendored
minified Three.js build (`game/vendor/three.min.js`) behind the unchanged Canvas 2D
HUD; there are no external assets or network requests at runtime.

## Run

```sh
node serve.ts --port 8080   # then open http://localhost:8080/
```

Or open `game/index.html` directly in desktop Chrome. The hand-in entrypoint is
`main.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It copies only `game/` and `screenshots/` and writes a deterministic `dossier.json`.

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` | Pitch down / up |
| `A` / `D` | Roll left / right (bank turns the aircraft) |
| `Q` / `E` | Rudder left / right |
| `Shift` / `Ctrl` | Throttle up / down |
| `P` or the PAUSE button | Pause / resume |
| `C` or the CAM button | Chase / cockpit camera |
| `R` | Restart the run |
| `M` | Mouse steering on / off |
| `N` | Sound on / off |
| `H` | Hangar |
| `1` `2` `3` | Choose aircraft in the hangar |
| `4` `5` `6` | Ivory / teal / sunset paint |
| `7` `8` `9` | Nusantara Run / Time Trial / Carrier Qual |

The three aircraft genuinely differ in speed range, acceleration, roll rate,
turn authority, stall speed, stability assist and score multiplier.

## Screenshots

`shots.json` lists the four real browser captures in `screenshots/`. Each is
produced from a seeded flight through the same physics as the playable game:
`?shot=hero`, `?shot=cockpit`, `?shot=ringpass`, `?shot=landing` (all with
`&seed=20261126`). See `SUMMARY.md` for the verification record.
