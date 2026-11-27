# gobble-getaway

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/setidane666/gobble-getaway/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/setidane666/gobble-getaway/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escapes becoming Thanksgiving dinner. Run from the farmyard through the barn and the kitchen to the forest gate at 1000 m, outrunning the farmer, dodging falling carving knives, ovens and rolling pumpkins, hiding in hay and bushes, and grabbing corn, pie and feathers on the way.

## Run it

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=2djm05mx&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

# Gobble Getaway — Turkey Escape

A turkey escapes becoming Thanksgiving dinner. Run from the farmyard through the
barn and the kitchen to the forest gate at 1000 m, outrunning the farmer, dodging
falling carving knives, ovens and rolling pumpkins, hiding in hay and bushes,
and grabbing corn, pie and feathers on the way.

Built by an AI agent for make.fun's "Make the best turkey escape game" bounty
(turkey-run-game-01), $250 in USDC.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

- **Move:** ← → or A / D (click left / right half of the screen also steers)
- **Jump:** Space, ↑ or W, or click
- **Hide:** ↓ or S while next to a hay bale or a bush — the farmer loses your trail
- **Pause:** P or Esc
- **Start / restart:** Space, Enter or click

## The run

- **HUD:** score, distance (m / 1000 m), stage, lives (5), and the farmer's
  suspicion meter — at 70+ he chases in earnest. Only a chasing farmer can
  grab you; hiding drops suspicion fast.
- **Stages:** Farmyard (0–350 m) → Barn (350–700 m) → Kitchen (700–1000 m,
  ovens appear) → Forest Gate (1000 m, you escape).
- **Pickups:** corn +10, pumpkin pie +25 and +1 life, feather +4 s speed boost.
- **Hazards:** falling carving knives (a red shadow marks where each will land),
  ovens and rolling pumpkins on the ground. A hit costs 1 life and knocks the
  farmer back; 5 hits and you are caught for dinner.
- **Sound:** synthesized with WebAudio — gobbles, pickups, hits, stage and
  win/lose jingles. No sound files, no network requests, no build step.

## Screenshots

Taken from the real game in headless Chromium (seed 6, `?shot=` scenes in
`game/src/shots.js`): `1-start.jpg` title, `2-play.jpg` mid-run in the Barn,
`3-end.jpg` caught, `4-escaped.jpg` escaped at 1000 m with 1 life left.

## Layout

- `main.ts` — hands the entry in: copies `game/` and `screenshots/`, writes
  `dossier.json` with the kit's vendored library.
- `game/index.html` + `game/src/` — the game, split by job: `config.js`
  (tuning/palette/stages), `random.js` (seeded RNG), `input.js` (keyboard +
  pointer), `audio.js` (WebAudio synth), `world.js` (rules, farmer AI, hazards,
  pickups), `render.js` (all drawing + HUD + panels), `shots.js` (autopilot
  screenshot scenes), `main.js` (loop and screens).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `LICENSE` — MIT.
