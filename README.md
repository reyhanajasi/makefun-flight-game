# makefun-flight-game

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/reyhanajasi/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/reyhanajasi/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**SKYLEDGER — thread the storm, bank the ledger.**

A full courier-ace season: 256 contracts, 36 hangar modules, 8 planes,
24 rival aces, 16 regions, 4 skies, 4 weathers, 3 chapters.
A courier-ace flight season in the browser: pick a contract from the board,
thread the gold rings over an island archipelago at dawn, day, dusk or night,
through clear air, crosswind, fog or storm, dodge the ace who contests your
route, then land the cargo low, centred and gentle. Bank **10,000 credits in
30 days** to win the season — and in Chapter III, Rhea Thorne, the Final Ace,
intercepts your flights personally until you beat her.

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
- **Dusk and night pay more**; fog hides the rings and kills your guidance
  arrow, storm weather throws live turbulence at you, crosswind shoves you
  sideways. All of it is priced into the contract.
- Between flights, spend credits in the **hangar**: an **8-plane fleet**
  (speed / handling / fuel / cargo all differ for real) plus **36 modules**
  in 6 ladders of 6 (engine, airframe, fuel, instruments, cargo, armour).
  Build reputation across the **16 regions**; aces remember where you fly
  most, and the season runs in **3 chapters** — Dawn Ledger, Storm Season,
  and the Final Ace.

## Layout

- `game/src/content.js` — the atlas, generated deterministically: 16 regions,
  256 named contracts, 36 modules, 8 planes, 24 aces, 4 skies, 4 weathers.
- `game/src/flight.js` — pure flight + season model (no DOM; node-testable).
- `game/src/art.js` — sky, terrain, plane, rings, storms, gauges.
- `game/src/screens.js` — flight HUD, title, contract board, hangar, endings.
- `game/src/main.js` — input, screen state, loop, `?shot=` screenshot states.
- `game/src/audio.js` — procedural WebAudio engine and effects.
- `main.ts` + `vendor/makefun-game.ts` — copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`.
- `screenshots/` — real renders: sunlit cover flight vs the Final Ace,
  title, the fleet hangar, victory.

MIT licensed. Original game, names and art.
