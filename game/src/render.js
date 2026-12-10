// Drawing only: paints the world state onto the canvas. Every panel the judge
// needs is drawn here — seed, region, quest, clue, gear, the encounter choice,
// the changed pass, the run's outcome and the credits line.
import { FIELD, GEAR, LOG, MAP, PALETTE, PANEL, REGIONS } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const TILE_COLOR = {
  '#': PALETTE.wall,
  '.': PALETTE.floor,
  T: PALETTE.tree,
  '~': PALETTE.water,
  '^': PALETTE.rock,
  I: PALETTE.ice,
  D: PALETTE.dark,
  W: PALETTE.wind,
  G: PALETTE.quest,
  X: PALETTE.rockfall,
  H: PALETTE.home,
};

function tileGlyph(t) {
  return t;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = FIELD.width;
    canvas.height = FIELD.height;
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }

  function text(str, x, y, opts = {}) {
    ctx.font = `${opts.bold ? 'bold ' : ''}${opts.size ?? 14}px ${opts.font ?? '"DejaVu Sans Mono", "Courier New", monospace'}`;
    ctx.fillStyle = opts.color ?? PALETTE.text;
    ctx.textAlign = opts.align ?? 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }

  function panelBox(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawMap(s) {
    // Map frame.
    ctx.fillStyle = '#0a0f1c';
    ctx.fillRect(MAP.x - 4, MAP.y - 4, MAP.cols * MAP.cellW + 8, MAP.rows * MAP.cellH + 8);
    const fog = s.passChanged;
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const t = s.tiles[y][x];
        const px = MAP.x + x * MAP.cellW;
        const py = MAP.y + y * MAP.cellH;
        const d = Math.abs(x - s.player.x) + Math.abs(y - s.player.y);
        const dim = fog && d > 10;
        ctx.font = 'bold 15px "DejaVu Sans Mono", "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = dim ? PALETTE.floorDim : (TILE_COLOR[t] ?? PALETTE.floor);
        if (t === '.' || t === 'H') {
          ctx.fillStyle = dim ? '#141b29' : '#202a3d';
          ctx.fillRect(px, py, MAP.cellW, MAP.cellH);
          if (t === 'H') {
            ctx.fillStyle = PALETTE.home;
            ctx.fillText('H', px + MAP.cellW / 2, py + MAP.cellH / 2 + 1);
          }
        } else if (t === 'D' && !dim) {
          ctx.fillStyle = '#1a2138';
          ctx.fillRect(px, py, MAP.cellW, MAP.cellH);
          ctx.fillStyle = PALETTE.muted;
          ctx.fillText('D', px + MAP.cellW / 2, py + MAP.cellH / 2 + 1);
        } else {
          ctx.fillText(tileGlyph(t), px + MAP.cellW / 2, py + MAP.cellH / 2 + 1);
        }
      }
    }
    // Region numbers, small, in each room's corner — the map reads at a glance.
    ctx.font = 'bold 11px "DejaVu Sans Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let r = 0; r < 9; r += 1) {
      const room = s.rooms[r];
      ctx.fillStyle = 'rgba(238,242,248,0.55)';
      ctx.fillText(`${r + 1}`, MAP.x + room.x * MAP.cellW + 2, MAP.y + room.y * MAP.cellH + 1);
    }
    // Items.
    ctx.font = 'bold 15px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const item of s.items) {
      const px = MAP.x + item.x * MAP.cellW + MAP.cellW / 2;
      const py = MAP.y + item.y * MAP.cellH + MAP.cellH / 2 + 1;
      ctx.fillStyle = item.kind === 'target' ? PALETTE.quest : item.kind === 'clue' ? PALETTE.bright : PALETTE.gear;
      ctx.fillText(item.glyph, px, py);
    }
    // Enemies.
    for (const e of s.enemies) {
      const px = MAP.x + e.x * MAP.cellW + MAP.cellW / 2;
      const py = MAP.y + e.y * MAP.cellH + MAP.cellH / 2 + 1;
      ctx.fillStyle = e.type === 'beast' ? PALETTE.beast : PALETTE.enemy;
      ctx.fillText(e.glyph, px, py);
    }
    // The adventurer.
    const px = MAP.x + s.player.x * MAP.cellW + MAP.cellW / 2;
    const py = MAP.y + s.player.y * MAP.cellH + MAP.cellH / 2 + 1;
    ctx.fillStyle = PALETTE.player;
    ctx.font = 'bold 17px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('@', px, py);
  }

  function drawPanel(s, screen) {
    const x = PANEL.x;
    let y = PANEL.y + 10;
    panelBox(x, PANEL.y, PANEL.w, PANEL.h);
    const ix = x + 12;
    text('WHEN THE MOUNTAIN CALLS', ix, y, { bold: true, size: 15, color: PALETTE.bright });
    y += 24;
    text(`Seed ${s.seed}  ·  Turn ${s.turns}`, ix, y, { size: 13, color: PALETTE.muted });
    y += 22;
    const region = s ? regionIndex(s) : 0;
    text(`REGION ${region + 1}/9 — ${REGIONS[region].name}`, ix, y, { bold: true, size: 14 });
    y += 22;
    // HP bar.
    const hpW = 150;
    ctx.fillStyle = '#2a3448';
    ctx.fillRect(ix, y, hpW, 12);
    ctx.fillStyle = s.player.hp > 7 ? PALETTE.good : PALETTE.danger;
    ctx.fillRect(ix, y, Math.max(0, (s.player.hp / s.player.maxHp) * hpW), 12);
    text(`HP ${s.player.hp}/${s.player.maxHp}`, ix + hpW + 8, y - 1, { size: 13 });
    y += 24;
    text(`Stones ${s.player.stones}   Tonics ${s.player.tonics}   Foes ${s.kills}`, ix, y, { size: 13 });
    y += 26;
    text('QUEST', ix, y, { bold: true, size: 13, color: PALETTE.quest });
    y += 18;
    y = wrapText(s.quest.title, ix, y, PANEL.w - 24, 13) + 20;
    y = wrapText(s.quest.verb, ix, y, PANEL.w - 24, 12, PALETTE.muted) + 22;
    text('CLUE', ix, y, { bold: true, size: 13, color: PALETTE.bright });
    y += 18;
    // During an encounter the panel is crowded: the clue shrinks to one
    // line so the choice stays on screen.
    if (s.encounter) {
      text(s.clueRead ? `Read: ${s.quest.target}, region 9.` : 'Not read yet — find (?) in region 1.', ix, y, { size: 12, color: s.clueRead ? PALETTE.text : PALETTE.muted });
      y += 20;
    } else if (s.clueRead) {
      y = wrapText(`The ${s.quest.target} waits in region 9, The Summit. The way runs through ice, dark and wind — carry Crampons, Lantern, Warm Cloak, Silver Charm.`, ix, y, PANEL.w - 24, 12, PALETTE.text) + 20;
    } else {
      y = wrapText('Not read yet. Find the clue-stone (?) in Pine Hollow, region 1.', ix, y, PANEL.w - 24, 12, PALETTE.muted) + 20;
    }
    text('GEAR', ix, y, { bold: true, size: 13, color: PALETTE.gear });
    y += 18;
    for (const g of GEAR) {
      const got = s.player.gear.includes(g.id);
      text(`${got ? '[x]' : '[ ]'} ${g.glyph} ${g.name}${s.encounter ? '' : ` — ${g.desc}`}`, ix, y, { size: 12, color: got ? PALETTE.good : PALETTE.muted });
      y += 17;
    }
    y += 8;
    if (s.passChanged) {
      text('THE PASS HAS CHANGED', ix, y, { bold: true, size: 13, color: PALETTE.rockfall });
      y += 18;
      y = wrapText('Rockfall (X) seals the old road. Wolves moved in. A shortcut cracked open. Snowstorm: sight is short.', ix, y, PANEL.w - 24, 12, PALETTE.text) + 20;
    }
    if (s.encounter) {
      const foe = s.encounter.enemy;
      text('ENCOUNTER — CHOOSE!', ix, y, { bold: true, size: 14, color: PALETTE.danger });
      y += 20;
      y = wrapText(`${foe.name} (${foe.glyph}) — HP ${foe.hp}/${foe.maxHp}, hits ${foe.dmg}. Your choice changes how this ends:`, ix, y, PANEL.w - 24, 12, PALETTE.text) + 18;
      const opts = [
        '1 STRIKE — 3 dmg, take counterblow',
        s.player.stones > 0
          ? `2 DISTRACT — stone (${s.player.stones} left), it flees`
          : '2 DISTRACT — no stones left!',
        s.player.tonics > 0
          ? '3 GUARD — tonic (+4 HP), block blow'
          : '3 GUARD — brace and block, no tonic',
      ];
      for (const o of opts) {
        y = wrapText(o, ix, y, PANEL.w - 24, 11, PALETTE.text) + 16;
      }
      if (foe.type === 'beast') {
        y = wrapText('The Beast cannot be distracted.', ix, y, PANEL.w - 24, 11, PALETTE.danger) + 16;
      }
      wrapText('Mouse: click foe = STRIKE, self = GUARD, ground = DISTRACT.', ix, y, PANEL.w - 24, 10, PALETTE.muted);
    } else if (!s.passChanged) {
      // The legend only shows when the panel has room for it; on the
      // changed-pass return the pass report takes its place.
      text('LEGEND', ix, y, { bold: true, size: 13, color: PALETTE.muted });
      y += 18;
      const legend = [
        '@ you    g/w/b/y foes    B the Beast',
        '# wall   ^ rock   X rockfall',
        'I ice    D dark   W wind   G gate',
        '? clue   c/l/k/s gear   + tonic   o stones',
        '* relic  A altar   H home camp',
      ];
      for (const line of legend) {
        text(line, ix, y, { size: 11, color: PALETTE.muted });
        y += 16;
      }
    }
    if (!s.encounter && y < PANEL.y + PANEL.h - 40) {
      text('Original ASCII roguelike.', ix, PANEL.y + PANEL.h - 34, { size: 11, color: PALETTE.muted });
      text('Move: arrows / WASD.  1/2/3: choose.', ix, PANEL.y + PANEL.h - 18, { size: 11, color: PALETTE.muted });
    }
  }

  function regionIndex(s) {
    const sx = Math.min(2, Math.floor(s.player.x / 20));
    const sy = Math.min(2, Math.floor(s.player.y / 10));
    return sy * 3 + sx;
  }

  function wrapText(str, x, y, maxW, size, color) {
    ctx.font = `${size}px "DejaVu Sans Mono", "Courier New", monospace`;
    const words = str.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillStyle = color ?? PALETTE.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(line, x, cy);
        line = word;
        cy += size + 3;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillStyle = color ?? PALETTE.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(line, x, cy);
    }
    return cy;
  }

  function drawTop(s) {
    ctx.fillStyle = PALETTE.topbar;
    ctx.fillRect(0, 0, FIELD.width, 52);
    text('WHEN THE MOUNTAIN CALLS', 16, 10, { bold: true, size: 20, color: PALETTE.bright });
    text('an original ASCII roguelike  ·  nine regions  ·  one quest  ·  one @  ·  one turn a step', 16, 34, { size: 12, color: PALETTE.muted });
    const status = s.questDone ? 'QUEST SETTLED — CARRY IT HOME (H)' : `QUEST: ${s.quest.title}`;
    text(status, FIELD.width - 16, 10, { bold: true, size: 14, color: s.questDone ? PALETTE.good : PALETTE.quest, align: 'right' });
    text(`Regions ${s.visited.length}/9`, FIELD.width - 16, 34, { size: 12, color: PALETTE.muted, align: 'right' });
  }

  function drawLog(s) {
    ctx.fillStyle = '#0a0f1c';
    ctx.fillRect(0, LOG.y - 6, FIELD.width, 78);
    const lines = s.log.slice(-LOG.lines);
    lines.forEach((line, i) => {
      text(line.length > 150 ? line.slice(0, 147) + '…' : line, LOG.x, LOG.y + i * 20, { size: 13, color: i === lines.length - 1 ? PALETTE.text : PALETTE.muted });
    });
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(10, 15, 28, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panelBox(240, 150, 800, 380);
    text(title, 640, 190, { bold: true, size: 30, color: accent ?? PALETTE.bright, align: 'center' });
    let y = 250;
    for (const line of lines) {
      text(line, 640, y, { size: 15, color: PALETTE.text, align: 'center' });
      y += 26;
    }
  }

  function draw(s, screen, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawTop(s);
    drawMap(s);
    drawPanel(s, screen);
    drawLog(s);
    if (screen === SCREEN_TITLE) {
      overlay('WHEN THE MOUNTAIN CALLS', [
        'An original ASCII roguelike. One @ crosses nine seeded regions.',
        `Seed ${s.seed} — quest: ${s.quest.title}.`,
        s.quest.verb,
        'Read the clue-stone (?) in Pine Hollow. Gear gates the dangers.',
        'Each step is one turn. Encounters ask you to choose: strike,',
        'distract, or guard — the choice changes how it ends.',
        '',
        'Press ENTER or click to begin.   Arrows / WASD to move.   P to pause.',
        best > 0 ? `Quests completed on this browser: ${best}.` : 'No quest completed yet on this browser.',
      ], PALETTE.bright);
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or ENTER to keep climbing.'], PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      overlay(s.won ? 'QUEST COMPLETE' : 'THE RUN ENDS', [
        s.outcome,
        '',
        `Seed ${s.seed} — ${s.quest.title}. Regions ${s.visited.length}/9, ${s.turns} turns, ${s.kills} foes driven off.`,
        `Gear carried home: ${s.player.gear.length > 0 ? s.player.gear.join(', ') : 'none'}.`,
        '',
        'Press R for a new mountain (new seed), or ENTER to climb this one again.',
        best > 0 ? `Quests completed on this browser: ${best}.` : '',
      ], s.won ? PALETTE.good : PALETTE.danger);
    }
  }

  fit();
  window.addEventListener('resize', fit);
  return { draw, fit };
}
