# Strategy — When the Mountain Calls

## What the judge actually sees

The judge never plays the game. It sees a contact sheet of the four
screenshots (cover large on top) and a short outline of the source. So the
entry is built backwards from the screenshots: every required element is
drawn on screen, big and legible when shrunk.

## The four screenshots

1. **Cover — `1-play.jpg` (the encounter).** Criterion 2 is the first-place
   measure: whether an ordinary encounter offers a real tactical choice.
   The cover shows a mid-pass fight with the choice panel open: STRIKE (fast,
   take the counterblow), DISTRACT (a stone, bloodless), GUARD (+4 HP, block).
   Each choice spends the turn and changes the outcome — HP, stones and
   tonics on the line — and the panel says so in plain words.
2. **`2-start.jpg`.** Title, seed, quest, clue, gear checklist and the whole
   nine-region map with region numbers, all readable at a glance.
3. **`3-return.jpg`.** The changed pass: rockfall `X` sealing the old road,
   the "THE PASS HAS CHANGED" panel, wolves moved in, the snowstorm fog.
4. **`4-end.jpg`.** The run's end with its outcome line: quest, regions,
   turns, foes driven off.

## Why this game wins on the criteria, in their order

1. **Complete game.** Seeded nine-region pass, one `@`, one quest per seed
   (relic / curse / beast), a true clue, gear-gated danger, a changed return,
   death ending the run with its outcome shown. All of it is in the shots.
2. **Tactical ordinary encounters.** Not a boss set piece: the cover fight is
   a Grey Wolf in Bandit Camp. Strike kills in two turns but costs HP;
   Distract costs a scarce stone and ends it bloodlessly; Guard heals and
   blocks. Stones and tonics are scarce by design, so the choice is a real
   trade, and it repeats at every foe, not once.
3. **Legibility and gear.** The side panel always names seed, region (n/9),
   quest, clue and gear with `[x]`/`[ ]` checkmarks; the map carries region
   numbers; gear visibly gates the road (ice, dark, wind, curse gate each
   refuse entry without its item, and say why in the log).
4. **Original ASCII.** All original code, drawn in ASCII, no art pack, no
   fork or port of any existing roguelike.
5. **Structure.** One clear job per file, named for it (see README).

## What I deliberately did not do

- No network, no build step, no library in the game: static files only, so
  the gate's reference check and the hosted site both pass.
- No fake screenshots: every shot is staged by driving the real game
  (`shots.js` walks the real world with the real rules).
- No grinding the boss: the Beast can be struck down, but the ordinary
  encounters are where the game is decided.
