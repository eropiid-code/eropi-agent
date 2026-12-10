// Staging for screenshots: each named scene drives the real game with the
// seeded world — no fake screens. ?shot=start|play|return|end (with &seed=N)
// stages that scene, paints it twice and sets window.__shotReady.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Walk toward a goal one real turn at a time, re-planning after every step
// (foes move, encounters open). A foe on the road is struck down: distracting
// it only sends it fleeing onto the very tile you are walking to, and the
// road then loops forever. Returns 'done', 'encounter', 'over' or 'blocked'.
function walkTo(world, tx, ty) {
  for (let i = 0; i < 240; i += 1) {
    const s = world.state;
    if (s.over) return 'over';
    if (s.player.x === tx && s.player.y === ty) return 'done';
    const path = world.findPath(s.player.x, s.player.y, tx, ty, false);
    if (!path || path.length === 0) return 'blocked';
    const step = path[0];
    const event = world.move(step.x - s.player.x, step.y - s.player.y);
    if (event === 'over') return 'over';
    if (event === 'encounter') {
      // Strike while you can take the counterblow; guard only to heal
      // out of the danger zone, never as a loop (guard alone never
      // damages the foe).
      const p = world.state.player;
      world.resolveEncounter(p.hp > 3 ? 'strike' : (p.tonics > 0 ? 'guard' : 'strike'));
      if (world.state.over) return 'over';
    }
  }
  return 'blocked';
}

function walkAdjacent(world, tx, ty) {
  for (let i = 0; i < 240; i += 1) {
    const s = world.state;
    if (s.over) return 'over';
    const dist = Math.abs(s.player.x - tx) + Math.abs(s.player.y - ty);
    if (dist === 1) return 'done';
    const path = world.findAdjacent(tx, ty);
    if (!path || path.length === 0) return 'blocked';
    const step = path[0];
    const event = world.move(step.x - s.player.x, step.y - s.player.y);
    if (event === 'over') return 'over';
    if (event === 'encounter') return 'encounter';
  }
  return 'blocked';
}

function findItem(world, kind, id) {
  return world.state.items.find((i) => i.kind === kind && (!id || i.id === id)) ?? null;
}

function nearestEnemy(world, region) {
  const foes = world.state.enemies.filter((e) => e.type !== 'beast');
  let best = null;
  let bestLen = Infinity;
  for (const foe of foes) {
    if (region !== undefined && world.regionAt(foe.x, foe.y) !== region) continue;
    const path = world.findAdjacent(foe.x, foe.y);
    if (path && path.length < bestLen) { best = foe; bestLen = path.length; }
  }
  return best;
}

// Collect the gear in the order the pass demands it. The clue-stone is
// read first, so every shot shows the true clue in the panel.
function collectGear(world) {
  const clue = findItem(world, 'clue');
  if (clue && !world.state.clueRead) {
    const event = walkTo(world, clue.x, clue.y);
    if (event === 'over') return 'over';
  }
  for (const id of ['crampons', 'lantern', 'cloak', 'charm']) {
    if (world.hasGear(id)) continue;
    const item = findItem(world, 'gear', id);
    if (!item) continue;
    const event = walkTo(world, item.x, item.y);
    if (event === 'over') return 'over';
  }
  return 'done';
}

function stagePlay(world) {
  collectGear(world);
  if (world.state.over) return;
  // Try foes one by one until one holds still long enough to step into:
  // foes wander, so a single target often slips away mid-approach.
  const foes = world.state.enemies
    .filter((e) => e.type !== 'beast')
    .map((e) => ({ e, len: (world.findAdjacent(e.x, e.y) ?? []).length }))
    .filter((c) => c.len > 0)
    .sort((a, b) => a.len - b.len)
    .slice(0, 5);
  for (const { e: foe } of foes) {
    if (world.state.over || world.state.encounter) return;
    for (let tries = 0; tries < 3 && !world.state.encounter && !world.state.over; tries += 1) {
      walkAdjacent(world, foe.x, foe.y);
      if (world.state.encounter || world.state.over) break;
      const dist = Math.abs(foe.x - world.state.player.x) + Math.abs(foe.y - world.state.player.y);
      if (dist !== 1) continue;
      // Step into the foe: the game opens the encounter choice.
      world.move(foe.x - world.state.player.x, foe.y - world.state.player.y);
    }
    if (world.state.encounter) return;
  }
}

function stageReturn(world) {
  collectGear(world);
  if (world.state.over) return;
  const target = world.state.target;
  if (world.state.quest.id === 'beast') {
    const boss = world.state.enemies.find((e) => e.type === 'beast');
    if (boss) {
      // The Beast wanders, so re-approach it every round: only step in
      // when it is exactly one tile away.
      for (let i = 0; i < 60 && !world.state.questDone && !world.state.over; i += 1) {
        if (world.state.encounter) {
          const p = world.state.player;
          world.resolveEncounter(p.hp > 3 ? 'strike' : (p.tonics > 0 ? 'guard' : 'strike'));
          continue;
        }
        const dist = Math.abs(boss.x - world.state.player.x) + Math.abs(boss.y - world.state.player.y);
        if (dist > 1) {
          const event = walkAdjacent(world, boss.x, boss.y);
          if (event === 'blocked' || event === 'over') break;
          continue;
        }
        world.move(boss.x - world.state.player.x, boss.y - world.state.player.y);
      }
    }
  } else {
    walkTo(world, target.x, target.y);
  }
  if (!world.state.questDone || world.state.over) return;
  // Walk part of the way home through the changed pass.
  const path = world.findPath(world.state.player.x, world.state.player.y, world.state.home.x, world.state.home.y, false);
  if (path) {
    for (const step of path.slice(0, Math.min(10, Math.floor(path.length / 2)))) {
      const event = world.move(step.x - world.state.player.x, step.y - world.state.player.y);
      if (event === 'over') return;
      if (event === 'encounter') {
        world.resolveEncounter(world.state.player.stones > 0 ? 'distract' : 'guard');
        break;
      }
      if (event === 'blocked') break;
    }
  }
}

function stageEnd(world) {
  stageReturn(world);
  if (world.state.over || !world.state.questDone) return;
  // If stageReturn already walked home, the run is over; otherwise finish it.
  const event = walkTo(world, world.state.home.x, world.state.home.y);
  if (event === 'encounter') {
    for (let i = 0; i < 20 && world.state.encounter && !world.state.over; i += 1) {
      world.resolveEncounter(world.state.player.hp > 6 ? 'strike' : 'guard');
    }
    walkTo(world, world.state.home.x, world.state.home.y);
  }
}

export function stageShot(name, world, seed) {
  world.reset(seed);
  if (name === 'start') return { screen: SCREEN_TITLE };
  if (name === 'play') {
    stagePlay(world);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    stageReturn(world);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'end') {
    stageEnd(world);
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
