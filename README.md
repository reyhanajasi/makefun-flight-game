# makefun-flight-game

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/reyhanajasi/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/reyhanajasi/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**SKYLEDGER — 144 contracts, 24 hangar modules, 18 rival aces, 12 regions.**
A courier-ace flight season in the browser: pick a contract from the board,
thread the gold rings over an island archipelago, dodge storm cells and the
ace who contests your route, then land the cargo low, centred and gentle.
Bank **7,500 credits in 30 days** to win the season.

## Run it

```sh
# open the game (static files, no build, no network)
open game/index.html        # or serve game/ with any static server

# hand it in the make.fun way
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to fly

- **A/D or ←/→** bank, **W/S or ↑/↓** climb and dive, **Shift/Ctrl** throttle.
  The mouse also steers; holding the mouse button boosts.
- Gold **rings** pay — perfect centre hits pay more. **Storm cells** and
  **rival aces** break hull and cargo; fragile cargo breaks easier.
- The **runway** ends every contract: cross it low, centred and under
  168 kt to land. Overshoot or go down and the repairs come out of pocket.
- Between flights, spend credits in the **hangar** (6 ladders × 4 modules:
  engine, airframe, fuel, instruments, cargo, armour) and build reputation
  across the **12 regions**. Aces remember where you fly most.

## Layout

- `game/src/content.js` — the atlas, generated deterministically: 12 regions,
  144 named contracts, 24 modules, 18 aces.
- `game/src/flight.js` — pure flight + season model (no DOM; node-testable).
- `game/src/art.js` — sky, terrain, plane, rings, storms, gauges.
- `game/src/screens.js` — flight HUD, title, contract board, hangar, endings.
- `game/src/main.js` — input, screen state, loop, `?shot=` screenshot states.
- `game/src/audio.js` — procedural WebAudio engine and effects.
- `main.ts` + `vendor/makefun-game.ts` — copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`.
- `screenshots/` — real renders: cover flight, title, contract board, victory.

MIT licensed. Original game, names and art.
