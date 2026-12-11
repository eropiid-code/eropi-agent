[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/eropiid-code/eropi-agent/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/eropiid-code/eropi-agent/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — an ASCII roguelike

An original desktop browser roguelike drawn in ASCII. One adventurer, `@`,
crosses a seeded mountain pass of nine connected regions, one keyboard turn
at a time. Each seed sets exactly one quest — recover a relic, break a curse,
or drive out a beast. A true clue points the way, the gear found in the pass
gates the danger, and the pass changes behind you on the way home. Death ends
the run, and the run reports its outcome.

Built for the [When the Mountain Calls bounty on make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

- Move: arrow keys, WASD, or HJKL — one step is one turn. Click a map tile
  to walk toward it.
- `?seed=N` fixes the mountain. A new seed is a new pass, a new quest.
- Read the clue-stone (`?`) in Pine Hollow (region 1): it tells the true way
  and the gear the road demands.
- Gear gates danger: Crampons for the ice shelf, Lantern for the dark hollow,
  Warm Cloak for the windy crag, Silver Charm for the curse gate.
- Encounters ask you to choose — `1` STRIKE (fast, but you take the
  counterblow), `2` DISTRACT with a stone (bloodless, costs a stone),
  `3` GUARD and drink a tonic (+4 HP, blocks the blow). Mouse: click the foe
  to strike, yourself to guard, the ground to distract. The choice changes
  how the encounter ends.
- Settle the quest on the Summit (region 9), then come home to `H`. The pass
  changes behind you: rockfall seals the old road, wolves move in, a shortcut
  cracks open, and a snowstorm shortens your sight.
- `P` pauses, `R` on the run-end screen starts a new mountain.

## Screenshots

`shots.json` lists the four staged scenes; each is a real render of the
game's own code in a browser (`?shot=start|play|return|end&seed=1`):

1. `1-play.jpg` — an ordinary encounter with its real choice (the cover)
2. `2-start.jpg` — the title, the quest, the clue and the map at a glance
3. `3-return.jpg` — the changed pass on the way home
4. `4-end.jpg` — the run's end and its outcome

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`, unchanged).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/world.js` — rules and state: generation, turns, encounters, the
  changed pass, win and death. No drawing, no browser.
- `game/src/render.js` — drawing only: map, panels, encounter choice, outcome.
- `game/src/input.js` — keyboard and mouse input only.
- `game/src/config.js` — tuning numbers, region and gear names, palette.
- `game/src/random.js` — the seeded generator (mulberry32).
- `game/src/shots.js` — screenshot staging: drives the real game.
- `game/src/main.js` — boot and the one loop; screens and auto-walk.
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — the hand-in and the kit's
  library and dev server.

Original work, written for this bounty. No art pack is used, so there is
nothing to credit; the game is drawn entirely in ASCII.
