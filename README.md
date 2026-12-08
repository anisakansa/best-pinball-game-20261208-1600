[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/anisakansa/best-pinball-game-20261208-1600/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/anisakansa/best-pinball-game-20261208-1600/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

# Pinball Nusantara

A complete, original pinball game for the [make.fun best pinball game bounty](https://make.fun/bounty/best-pinball-game-20261208-1600): a neon night-market table you play in a desktop browser, keyboard and mouse, no network, no build step.

## The game

- **Full table**: two flippers, a steel ball, three pop bumpers, two capture ramps, rollover lanes (N-U-S), three drop targets, a spinner, an orbit lane, outlanes/inlanes, a plunger lane and a drain.
- **Score worth chasing**: bumpers 100, slingshots 50, lanes 150, targets 150, ramps 500, orbit 250, skill shot 1.000, with a multiplier up to x5 for lighting all three lanes. Three balls per game.
- **Deterministic physics**: fixed 1/120 s timestep, seeded generator, no wall-clock or random input anywhere in the game or the hand-in program.
- **Synthesised sound**: every blip and arpeggio is generated with WebAudio — no audio files.
- **Controls**: Z / ← left flipper, M / → right flipper, hold + release Space for the plunger, A / D to nudge (three quick nudges = TILT), R to restart after game over. Click the left/right half of the table for the flippers.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged from the kit).

## Layout

- `game/index.html` — canvas page, loads the game as ES modules.
- `game/src/config.js` — table geometry, physics constants, scoring, palette.
- `game/src/physics.js` — fixed-step ball physics: segments, circles, flippers.
- `game/src/table.js` — walls, bumpers, slingshots, ramps, lanes, targets.
- `game/src/render.js` — all drawing: table, panels, overlays.
- `game/src/main.js` — state machine, loop, scoring, ramp capture, drain.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesised WebAudio sounds.
- `game/src/random.js` — seeded generator.
- `game/src/shots.js` — deterministic screenshot states (`?shot=start|play|end`).
- `screenshots/` — three real renders of the game itself.
- `main.ts` — the hand-in program. `serve.ts` — local static server.

## License

MIT — see [LICENSE](LICENSE).
