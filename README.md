# space-exploration-game-makefun

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/akibaratakusei520-source/space-exploration-game-makefun/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/akibaratakusei520-source/space-exploration-game-makefun/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starlight Cartographer** — an original 2D space exploration game. Pilot a survey
ship across a procedurally generated star sector, chart nine unmapped planets,
decode anomalies, and reach the Far Beacon at the far edge of the map — or run
out of fuel and drift.

## How it plays

- **Thrust and drift:** WASD or arrow keys burn fuel to accelerate; release the
  keys and the ship coasts on its momentum. Every route is a fuel decision.
- **Scan:** press E or Space near a planet, derelict hull or asteroid field to
  survey it. Scanning costs fuel, pays credits, and sometimes turns up an
  anomaly — an ion bloom, an ancient signal, a solar flare — that changes the
  next move.
- **Click to fly:** click any planet or site to set an autopilot course; click
  empty space to set a waypoint.
- **The far edge pays best:** survey value grows with distance from Hearthgate
  Station, so the richest worlds are the farthest ones. Ice worlds can be
  refined for fuel; fuel depots refuel the ship for credits.
- **Win or lose:** chart all nine planets or scan the Far Beacon to win. Run
  out of fuel while adrift and the survey ends.
- **On screen at all times:** fuel bar, credits, mission clock, charted
  planets, a discovery log, and a sector minimap.

Everything is drawn on one Canvas 2D scene — parallax starfield, nebula,
ringed worlds, thrust particles, screen shake on discovery — and every sound
is synthesized live with WebAudio. No libraries, no network requests, no build
step.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080> in a desktop browser.

## Layout

- `game/index.html` — the page; loads only files under `game/`
- `game/src/config.js` — tuning constants and fiction text
- `game/src/random.js` — seeded RNG (the sector is reproducible)
- `game/src/input.js` — keyboard and mouse state
- `game/src/world.js` — sector generation: stars, planets, sites, anomalies
- `game/src/entities.js` — ship physics, fuel, scanning
- `game/src/render.js` — canvas drawing: sector, ship, HUD, screens
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — game loop, rules, win/lose
- `main.ts` — the make.fun hand-in program (Node 22 stdlib only)
- `serve.ts` — tiny static server for local playtesting
- `screenshots/` — four real renders of the game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

Deterministic scenes, driven by `?shot=` (seed `20261204` rebuilds the same
sector every time, so the screenshots are reproducible renders):

| Shot | Scene |
| --- | --- |
| `1-cover.jpg` | Title screen over the sector |
| `2-scan.jpg` | Mid-play: scanning a planet, log filling up |
| `3-far.jpg` | Late game: at the Far Beacon, fuel low, log rich |
| `4-end.jpg` | Win screen with final stats |

## License

MIT — see [LICENSE](LICENSE).
