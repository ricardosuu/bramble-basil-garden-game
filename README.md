# Bramble & Basil — a tiny garden game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ricardosuu/bramble-basil-garden-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ricardosuu/bramble-basil-garden-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game that runs offline in a desktop browser from
static files. Plant seeds, water them every day, pull weeds, shoo aphids
and harvest ripe crops over 15 days and 3 seasons. Each season has a star
crop worth double points; the garden ends in a Harvest Festival with your
final score.

## Play

- Click a seed card (or press 1/2/3), then click a bed to plant.
- Click the watering can (or press 4), then click a crop to water it.
  Crops only grow on days they were watered, and a crop left dry for two
  days wilts.
- Click the hoe (or press 5) to pull weeds, shoo aphids and clear wilted
  plants. A weed left standing overnight costs a heart.
- Click a glowing ripe crop to harvest it. Press Space or END DAY to end
  the day: the can refills, fresh seeds arrive, and new weeds may sprout.
- The game ends after day 15, or when the garden loses its last heart.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Layout

- `main.ts` — the entry program (Node 22, standard library only)
- `game/index.html` — the page, one canvas
- `game/src/config.js` — crops, seasons, board and economy
- `game/src/random.js` — seeded random generator
- `game/src/state.js` — rules: planting, watering, harvest, days, seasons
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse and keyboard input
- `game/src/shots.js` — deterministic states for screenshots (`?shot=`)
- `game/src/main.js` — the loop and wiring
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 3–4 real renders of the game in a browser
