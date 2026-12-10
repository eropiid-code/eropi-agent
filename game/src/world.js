// The game's rules and state, with no drawing and no browser in it: a seeded
// mountain pass of nine connected regions, one @ adventurer, one quest, gear
// that gates danger, ordinary encounters with a real choice, and a pass that
// changes behind you once the quest is settled. One keyboard turn per step.
import { ENEMIES, GEAR, MAP, PLAYER, QUESTS, REGIONS } from './config.js';
import { createRandom, pick, rollInt } from './random.js';

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function key(x, y) {
  return `${x},${y}`;
}

export function createWorld(random, seed = 1) {
  let state = null;
  let rng = random;

  function inBounds(x, y) {
    return x >= 0 && y >= 0 && x < MAP.cols && y < MAP.rows;
  }

  function tileAt(x, y) {
    return inBounds(x, y) ? state.tiles[y][x] : '#';
  }

  function regionAt(x, y) {
    const sx = Math.min(2, Math.floor(x / 20));
    const sy = Math.min(2, Math.floor(y / 10));
    return sy * 3 + sx;
  }

  function hasGear(id) {
    return state.player.gear.includes(id);
  }

  // What the player may step on. Ice needs Crampons, dark needs the Lantern,
  // the curse gate needs the Silver Charm; wind is always open but hurts.
  function walkable(x, y) {
    const t = tileAt(x, y);
    if (t === '#' || t === '^' || t === 'X') return false;
    if (t === 'G' && !hasGear('charm')) return false;
    if (t === 'D' && !hasGear('lantern')) return false;
    if (t === 'I' && !hasGear('crampons')) return false;
    return true;
  }

  function enemyWalkable(x, y) {
    const t = tileAt(x, y);
    return t !== '#' && t !== '^' && t !== 'X' && t !== 'G';
  }

  function enemyAt(x, y) {
    return state.enemies.find((e) => e.x === x && e.y === y && e.hp > 0) ?? null;
  }

  function itemAt(x, y) {
    return state.items.find((i) => i.x === x && i.y === y) ?? null;
  }

  function pushLog(msg) {
    state.log.push(msg);
    if (state.log.length > 40) state.log.shift();
  }

  function carveRoom(x0, y0, w, h) {
    for (let y = y0; y < y0 + h; y += 1) {
      for (let x = x0; x < x0 + w; x += 1) state.tiles[y][x] = '.';
    }
  }

  function carveCorridor(ax, ay, bx, by) {
    let x = ax;
    let y = ay;
    const carved = [];
    while (x !== bx) {
      state.tiles[y][x] = '.';
      carved.push({ x, y });
      x += bx > x ? 1 : -1;
    }
    while (y !== by) {
      state.tiles[y][x] = '.';
      carved.push({ x, y });
      y += by > y ? 1 : -1;
    }
    state.tiles[y][x] = '.';
    carved.push({ x, y });
    state.corridors.push(...carved);
  }

  function randomFloorIn(region) {
    const room = state.rooms[region];
    for (let tries = 0; tries < 60; tries += 1) {
      const x = rollInt(rng, room.x + 1, room.x + room.w - 2);
      const y = rollInt(rng, room.y + 1, room.y + room.h - 2);
      if (state.tiles[y][x] === '.' && !enemyAt(x, y) && !itemAt(x, y)) return { x, y };
    }
    return { x: room.cx, y: room.cy };
  }

  function scatter(region, glyph, count) {
    for (let i = 0; i < count; i += 1) {
      const room = state.rooms[region];
      const x = rollInt(rng, room.x + 1, room.x + room.w - 2);
      const y = rollInt(rng, room.y + 1, room.y + room.h - 2);
      // Decorations stay off corridor tiles: a rock on a one-tile corridor
      // would seal the only road through the pass.
      if (state.tiles[y][x] === '.' && !state.corridors.some((c) => c.x === x && c.y === y)) state.tiles[y][x] = glyph;
    }
  }

  function generate(seed) {
    rng = createRandom(seed);
    const tiles = [];
    for (let y = 0; y < MAP.rows; y += 1) tiles.push(new Array(MAP.cols).fill('#'));
    const rooms = [];
    const corridors = [];
    const quest = QUESTS[seed % QUESTS.length];
    state = {
      seed,
      tiles,
      rooms,
      corridors,
      quest,
      clueRead: false,
      questDone: false,
      passChanged: false,
      passChangedTurn: 0,
      over: false,
      won: false,
      outcome: '',
      turns: 0,
      kills: 0,
      log: [],
      encounter: null,
      visited: [0],
      player: {
        x: 0, y: 0, hp: PLAYER.hp, maxHp: PLAYER.hp,
        stones: PLAYER.stones, tonics: PLAYER.tonics, gear: [],
      },
      enemies: [],
      items: [],
      home: { x: 0, y: 0 },
      target: { x: 0, y: 0, kind: quest.id },
    };

    // Nine regions, one room each, in a 3x3 grid of sectors.
    for (let r = 0; r < 9; r += 1) {
      const sx = r % 3;
      const sy = Math.floor(r / 3);
      const w = rollInt(rng, 13, 17);
      const h = rollInt(rng, 6, 8);
      const x = sx * 20 + rollInt(rng, 1, 20 - w - 1);
      const y = sy * 10 + rollInt(rng, 1, 10 - h - 1);
      carveRoom(x, y, w, h);
      rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
    // Snake path through all nine, plus one loop, so the pass is connected.
    const snake = [0, 1, 2, 5, 4, 3, 6, 7, 8];
    for (let i = 0; i < snake.length - 1; i += 1) {
      const a = rooms[snake[i]];
      const b = rooms[snake[i + 1]];
      carveCorridor(a.cx, a.cy, b.cx, b.cy);
    }
    carveCorridor(rooms[1].cx, rooms[1].cy, rooms[4].cx, rooms[4].cy);

    // Terrain per region theme.
    scatter(0, 'T', 8);
    scatter(1, '~', 6);
    scatter(2, '^', 5);
    scatter(3, '~', 5);
    scatter(3, 'T', 5);
    scatter(4, '^', 4);
    // Ice Shelf: most of the room floor is ice; Dark Hollow: dark floor;
    // Windy Crag: wind floor. The Summit keeps plain floor and a gate.
    for (let y = rooms[5].y; y < rooms[5].y + rooms[5].h; y += 1) {
      for (let x = rooms[5].x; x < rooms[5].x + rooms[5].w; x += 1) {
        if (state.tiles[y][x] === '.' && rng() < 0.7) state.tiles[y][x] = 'I';
      }
    }
    for (let y = rooms[6].y; y < rooms[6].y + rooms[6].h; y += 1) {
      for (let x = rooms[6].x; x < rooms[6].x + rooms[6].w; x += 1) {
        if (state.tiles[y][x] === '.' && rng() < 0.7) state.tiles[y][x] = 'D';
      }
    }
    for (let y = rooms[7].y; y < rooms[7].y + rooms[7].h; y += 1) {
      for (let x = rooms[7].x; x < rooms[7].x + rooms[7].w; x += 1) {
        if (state.tiles[y][x] === '.' && rng() < 0.7) state.tiles[y][x] = 'W';
      }
    }
    // The curse gate: gate tiles on both ways the pass can enter the Summit
    // room (north and west) — the only way in, so the Silver Charm is the key.
    const summit = rooms[8];
    state.tiles[summit.y][summit.cx] = 'G';
    state.tiles[summit.y][Math.min(summit.cx + 1, summit.x + summit.w - 1)] = 'G';
    state.tiles[summit.cy][summit.x] = 'G';
    state.tiles[Math.min(summit.cy + 1, summit.y + summit.h - 1)][summit.x] = 'G';

    // Home camp and the true clue, both in region 1.
    const home = { x: rooms[0].cx, y: rooms[0].cy };
    state.home = home;
    state.player.x = home.x;
    state.player.y = home.y;
    state.tiles[home.y][home.x] = 'H';
    const clueSpot = randomFloorIn(0);
    state.items.push({ x: clueSpot.x, y: clueSpot.y, glyph: '?', kind: 'clue', name: 'Carved Clue-Stone' });

    // Gear, each placed before the danger it opens.
    for (const g of GEAR) {
      const spot = randomFloorIn(g.region);
      state.items.push({ x: spot.x, y: spot.y, glyph: g.glyph, kind: 'gear', id: g.id, name: g.name });
    }
    // Tonics and stone piles to find on the way.
    for (const region of [1, 3, 5]) {
      const s = randomFloorIn(region);
      state.items.push({ x: s.x, y: s.y, glyph: '+', kind: 'tonic', name: 'Pine Tonic' });
    }
    for (const region of [2, 4, 6]) {
      const s = randomFloorIn(region);
      state.items.push({ x: s.x, y: s.y, glyph: 'o', kind: 'stones', name: 'Throwing Stones' });
    }

    // Ordinary encounters, one or two per middle region.
    const placements = [
      [1, 'goat'], [2, 'goat'], [2, 'wolf'], [3, 'wolf'], [4, 'bandit'],
      [5, 'wolf'], [5, 'sprite'], [6, 'sprite'], [7, 'bandit'], [7, 'wolf'],
    ];
    for (const [region, type] of placements) {
      const spot = randomFloorIn(region);
      const def = ENEMIES[type];
      state.enemies.push({ x: spot.x, y: spot.y, type, glyph: def.glyph, name: def.name, hp: def.hp, maxHp: def.hp, dmg: def.dmg, cool: 0 });
    }

    // The quest target on the Summit.
    if (quest.id === 'beast') {
      const def = ENEMIES.beast;
      state.enemies.push({ x: summit.cx, y: summit.cy, type: 'beast', glyph: def.glyph, name: def.name, hp: def.hp, maxHp: def.hp, dmg: def.dmg, cool: 0 });
      state.target = { x: summit.cx, y: summit.cy, kind: 'beast' };
    } else {
      const spot = { x: summit.cx, y: summit.cy };
      state.items.push({ x: spot.x, y: spot.y, glyph: quest.targetGlyph, kind: 'target', name: quest.target });
      state.target = { x: spot.x, y: spot.y, kind: quest.id };
    }

    pushLog(`Seed ${seed} — quest: ${quest.title}.`);
    pushLog('Read the clue-stone (?) in Pine Hollow: it tells the true way.');
    return state;
  }

  function markVisited() {
    const r = regionAt(state.player.x, state.player.y);
    if (!state.visited.includes(r)) state.visited.push(r);
  }

  function die(reason) {
    state.over = true;
    state.won = false;
    state.outcome = `THE MOUNTAIN CLAIMS YOU — ${reason}  Quest: ${state.quest.title}. Regions reached: ${state.visited.length}/9. Turns: ${state.turns}. Foes driven off: ${state.kills}.`;
    pushLog('You fall. The run is over.');
  }

  function win() {
    state.over = true;
    state.won = true;
    const what = state.quest.id === 'relic'
      ? 'The Sunken Relic is home.'
      : state.quest.id === 'curse'
        ? 'The curse is broken.'
        : 'The Beast is gone from the pass.';
    state.outcome = `QUEST COMPLETE — ${what}  You crossed ${state.visited.length}/9 regions in ${state.turns} turns, drove off ${state.kills} foes, and came home alive.`;
    pushLog('You are home. The quest is done.');
  }

  // The pass changes once the quest is settled: rockfall seals the old road,
  // wolves move into the middle pass, and a shortcut cracks open.
  function changePass() {
    state.passChanged = true;
    state.passChangedTurn = state.turns;
    let sealed = 0;
    for (const c of state.corridors) {
      if (sealed >= 2) break;
      const r = regionAt(c.x, c.y);
      if ((r === 4 || r === 5) && state.tiles[c.y][c.x] === '.' && !(c.x === state.player.x && c.y === state.player.y)) {
        state.tiles[c.y][c.x] = 'X';
        sealed += 1;
      }
    }
    for (let i = 0; i < 3; i += 1) {
      const spot = randomFloorIn(pick(rng, [3, 4, 5]));
      const def = ENEMIES.wolf;
      state.enemies.push({ x: spot.x, y: spot.y, type: 'wolf', glyph: def.glyph, name: def.name, hp: def.hp, maxHp: def.hp, dmg: def.dmg, cool: 0 });
    }
    carveCorridor(state.rooms[6].cx, state.rooms[6].cy, state.rooms[4].cx, state.rooms[4].cy);
    pushLog('THE PASS HAS CHANGED — rockfall seals the old road, wolves move in, a shortcut cracks open.');
    pushLog('A snowstorm closes in. Find your way home.');
  }

  function settleQuest() {
    state.questDone = true;
    pushLog(state.quest.id === 'relic'
      ? 'You lift the Sunken Relic. The mountain groans behind you.'
      : state.quest.id === 'curse'
        ? 'The Silver Charm flares. The Cursed Altar crumbles — the curse is broken.'
        : 'The Beast is driven off the Summit.');
    changePass();
  }

  function pickup() {
    const item = itemAt(state.player.x, state.player.y);
    if (!item) return;
    state.items = state.items.filter((i) => i !== item);
    if (item.kind === 'clue') {
      state.clueRead = true;
      pushLog(`CLUE: "${state.quest.title} — the way runs through ice, dark and wind. Carry Crampons, Lantern, Warm Cloak, Silver Charm. The ${state.quest.target} waits in region 9, The Summit."`);
    } else if (item.kind === 'gear') {
      state.player.gear.push(item.id);
      pushLog(`You take the ${item.name}. It opens the way ahead.`);
    } else if (item.kind === 'tonic') {
      state.player.tonics += 1;
      pushLog('You pocket a Pine Tonic (+4 HP when you Guard).');
    } else if (item.kind === 'stones') {
      state.player.stones += 2;
      pushLog('You gather Throwing Stones (+2).');
    } else if (item.kind === 'target') {
      if (state.quest.id === 'curse' && !hasGear('charm')) {
        pushLog('The Cursed Altar repels you — the Silver Charm is needed to break it.');
        state.items.push(item);
        return;
      }
      settleQuest();
    }
  }

  function enemyTurns(skip) {
    for (const e of [...state.enemies]) {
      if (e.hp <= 0 || state.over) continue;
      if (skip && e === skip) continue;
      // A foe that just struck rests a turn: the pack cannot shred you.
      if (e.cool > 0) { e.cool -= 1; continue; }
      const dx = state.player.x - e.x;
      const dy = state.player.y - e.y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist === 1) {
        state.player.hp -= e.dmg;
        e.cool = 1;
        pushLog(`${e.name} hits you for ${e.dmg}. HP ${Math.max(0, state.player.hp)}/${state.player.maxHp}.`);
        if (state.player.hp <= 0) { die(`slain by a ${e.name} in region ${regionAt(e.x, e.y) + 1}.`); return; }
        continue;
      }
      let step = null;
      if (dist <= 2) {
        const path = findPath(e.x, e.y, state.player.x, state.player.y, true);
        // Foes never stack on one tile: a step another foe holds is no step.
        if (path && path.length > 1 && !state.enemies.some((o) => o !== e && o.hp > 0 && o.x === path[0].x && o.y === path[0].y)) step = path[0];
      } else {
        const options = DIRS.map((d) => ({ x: e.x + d.x, y: e.y + d.y }))
          .filter((p) => enemyWalkable(p.x, p.y) && !enemyAt(p.x, p.y) && !(p.x === state.player.x && p.y === state.player.y));
        if (options.length > 0) step = pick(rng, options);
      }
      if (step) { e.x = step.x; e.y = step.y; }
    }
  }

  function blockedReason(x, y) {
    const t = tileAt(x, y);
    if (t === 'G') return 'The curse gate holds — you need the Silver Charm.';
    if (t === 'D') return 'Too dark to enter — you need the Lantern.';
    if (t === 'I') return 'The ice will not hold you — you need Crampons.';
    if (t === '#' || t === '^') return 'Solid rock. Find the pass.';
    if (t === 'X') return 'Rockfall blocks the old road — the pass has changed.';
    return 'You cannot go that way.';
  }

  // One keyboard turn. Returns an event word: moved, blocked, encounter, over.
  function move(dx, dy) {
    if (state.over || state.encounter) return 'blocked';
    if (Math.abs(dx) + Math.abs(dy) !== 1) return 'blocked';
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    if (!inBounds(nx, ny)) return 'blocked';
    const foe = enemyAt(nx, ny);
    if (foe) {
      state.encounter = { enemy: foe, at: { x: nx, y: ny } };
      pushLog(`A ${foe.name} blocks the way! Choose: 1 STRIKE, 2 DISTRACT (stone), 3 GUARD (+tonic).`);
      return 'encounter';
    }
    if (!walkable(nx, ny)) {
      pushLog(blockedReason(nx, ny));
      return 'blocked';
    }
    state.player.x = nx;
    state.player.y = ny;
    state.turns += 1;
    markVisited();
    const t = tileAt(nx, ny);
    if (t === 'W' && !hasGear('cloak')) {
      state.player.hp -= 2;
      pushLog('The crag wind cuts you (-2 HP). The Warm Cloak would stop it.');
      if (state.player.hp <= 0) { die('torn apart by the wind on the crag.'); return 'over'; }
    }
    pickup();
    if (state.over) return 'over';
    if (state.questDone && nx === state.home.x && ny === state.home.y) { win(); return 'over'; }
    enemyTurns(null);
    return state.over ? 'over' : 'moved';
  }

  // Resolve the open encounter. Each choice spends the turn and changes the
  // outcome: Strike is fast but you take the counterblow; Distract costs a
  // stone and ends the fight bloodlessly; Guard heals and blocks the blow.
  function resolveEncounter(choice) {
    const enc = state.encounter;
    if (!enc) return 'none';
    const foe = enc.enemy;
    const p = state.player;
    if (choice === 'distract') {
      if (foe.type === 'beast') { pushLog('The Beast cannot be distracted. Strike or Guard.'); return 'need-other'; }
      if (p.stones < 1) { pushLog('No stones left — Strike or Guard instead.'); return 'need-stone'; }
      p.stones -= 1;
      for (let i = 0; i < 4; i += 1) {
        const away = DIRS.map((d) => ({ x: foe.x + d.x, y: foe.y + d.y }))
          .filter((pt) => enemyWalkable(pt.x, pt.y) && !enemyAt(pt.x, pt.y))
          .sort((a, b) => (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)) - (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)));
        if (away.length === 0) break;
        foe.x = away[0].x;
        foe.y = away[0].y;
      }
      pushLog(`You hurl a stone — the ${foe.name} flees into the rocks. No blood spilled.`);
      state.encounter = null;
      state.turns += 1;
      enemyTurns(foe);
      return state.over ? 'over' : 'resolved';
    }
    if (choice === 'guard') {
      let healed = 0;
      if (p.tonics > 0) {
        p.tonics -= 1;
        healed = Math.min(4, p.maxHp - p.hp);
        p.hp += healed;
      }
      pushLog(healed > 0
        ? `You brace and drink a Pine Tonic (+${healed} HP). The ${foe.name}'s blow glances off.`
        : `You brace. The ${foe.name}'s blow glances off — no tonic left to drink.`);
      state.encounter = null;
      state.turns += 1;
      enemyTurns(foe);
      return state.over ? 'over' : 'resolved';
    }
    // strike
    foe.hp -= PLAYER.strike;
    state.turns += 1;
    if (foe.hp <= 0) {
      state.enemies = state.enemies.filter((e) => e !== foe);
      state.kills += 1;
      pushLog(`You strike the ${foe.name} down (${PLAYER.strike} damage). It does not rise.`);
      state.encounter = null;
      if (foe.type === 'beast') settleQuest();
      if (!state.over) enemyTurns(null);
      return state.over ? 'over' : 'resolved';
    }
    p.hp -= foe.dmg;
    foe.cool = 1; // A counterblow spends the foe's next turn: no double hit.
    pushLog(`You strike the ${foe.name} (${PLAYER.strike} damage, ${foe.hp} HP left) — it counters for ${foe.dmg}. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
    state.encounter = null;
    if (p.hp <= 0) { die(`slain by a ${foe.name} in region ${regionAt(foe.x, foe.y) + 1}.`); return 'over'; }
    enemyTurns(null);
    return state.over ? 'over' : 'resolved';
  }

  // Breadth-first path. `forEnemy` lets foes cross ice, dark and wind.
  // The player first tries a route that gives foes a wide berth — walking
  // into a fight is a choice, not an accident — and falls back to the direct
  // route when no wide one exists (a foe in a one-tile corridor).
  function findPath(sx, sy, tx, ty, forEnemy) {
    return bfs(sx, sy, tx, ty, forEnemy, true) ?? bfs(sx, sy, tx, ty, forEnemy, false);
  }

  function bfs(sx, sy, tx, ty, forEnemy, avoidFoes) {
    const ok = forEnemy ? enemyWalkable : walkable;
    if (!ok(tx, ty) && !(tx === state.player.x && ty === state.player.y)) return null;
    const prev = new Map([[key(sx, sy), null]]);
    const queue = [{ x: sx, y: sy }];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === tx && cur.y === ty) {
        const path = [];
        let at = key(tx, ty);
        let node = { x: tx, y: ty };
        while (at !== key(sx, sy)) {
          path.unshift(node);
          at = prev.get(at);
          node = { x: Number(at.split(',')[0]), y: Number(at.split(',')[1]) };
        }
        return path;
      }
      for (const d of DIRS) {
        const nx = cur.x + d.x;
        const ny = cur.y + d.y;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        const isTarget = nx === tx && ny === ty;
        if (!isTarget && !ok(nx, ny)) continue;
        // A foe may stand on the target tile (gear, the Beast): stepping
        // onto it opens the encounter, which the caller then resolves.
        if (avoidFoes && !isTarget && !forEnemy && state.enemies.some((e) => e.hp > 0 && Math.abs(e.x - nx) + Math.abs(e.y - ny) <= 1)) continue;
        prev.set(k, key(cur.x, cur.y));
        queue.push({ x: nx, y: ny });
      }
    }
    return null;
  }

  // Nearest walkable tile next to a target (for walking up to a foe or item).
  function findAdjacent(tx, ty) {
    let best = null;
    for (const d of DIRS) {
      const ax = tx + d.x;
      const ay = ty + d.y;
      if (!walkable(ax, ay) || enemyAt(ax, ay)) continue;
      const path = findPath(state.player.x, state.player.y, ax, ay, false);
      if (path && (!best || path.length < best.length)) best = path;
    }
    return best;
  }

  function reset(seed) {
    generate(seed);
  }

  generate(seed);

  return {
    get state() { return state; },
    reset,
    move,
    resolveEncounter,
    findPath,
    findAdjacent,
    regionAt,
    tileAt,
    walkable,
    enemyAt,
    itemAt,
    hasGear,
    pushLog,
  };
}
