// Every tuning number, name and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The ASCII map: 60 columns x 30 rows, drawn at 16x19 px a cell on the left.
export const MAP = { cols: 60, rows: 30, x: 16, y: 64, cellW: 16, cellH: 19 };
export const PANEL = { x: 992, y: 64, w: 272, h: 570 };
export const LOG = { x: 16, y: 648, lines: 3 };

export const PLAYER = { hp: 24, stones: 3, tonics: 1, strike: 3 };

export const REGIONS = [
  { name: 'Pine Hollow', theme: 'trees' },
  { name: 'Frost Creek', theme: 'stream' },
  { name: 'Old Quarry', theme: 'rocks' },
  { name: 'Misty Fen', theme: 'stream' },
  { name: 'Bandit Camp', theme: 'camp' },
  { name: 'Ice Shelf', theme: 'ice' },
  { name: 'Dark Hollow', theme: 'dark' },
  { name: 'Windy Crag', theme: 'wind' },
  { name: 'The Summit', theme: 'summit' },
];

export const GEAR = [
  { id: 'crampons', glyph: 'c', name: 'Crampons', region: 2, desc: 'ice shelf' },
  { id: 'lantern', glyph: 'l', name: 'Lantern', region: 3, desc: 'dark hollow' },
  { id: 'cloak', glyph: 'k', name: 'Warm Cloak', region: 4, desc: 'windy crag' },
  { id: 'charm', glyph: 's', name: 'Silver Charm', region: 6, desc: 'curse gate' },
];

export const QUESTS = [
  {
    id: 'relic',
    title: 'RECOVER THE RELIC',
    target: 'Sunken Relic',
    targetGlyph: '*',
    verb: 'Recover the Sunken Relic from the Summit and carry it home.',
  },
  {
    id: 'curse',
    title: 'BREAK THE CURSE',
    target: 'Cursed Altar',
    targetGlyph: 'A',
    verb: 'Break the Cursed Altar on the Summit (needs the Silver Charm) and return home.',
  },
  {
    id: 'beast',
    title: 'DRIVE OUT THE BEAST',
    target: 'The Beast',
    targetGlyph: 'B',
    verb: 'Drive the Beast out of the Summit and return home alive.',
  },
];

export const ENEMIES = {
  goat: { glyph: 'g', name: 'Mountain Goat', hp: 3, dmg: 1 },
  wolf: { glyph: 'w', name: 'Grey Wolf', hp: 4, dmg: 1 },
  bandit: { glyph: 'b', name: 'Pass Bandit', hp: 5, dmg: 2 },
  sprite: { glyph: 'y', name: 'Snow Sprite', hp: 3, dmg: 1 },
  beast: { glyph: 'B', name: 'The Beast', hp: 8, dmg: 2 },
};

export const PALETTE = {
  backdrop: '#0d1526',
  topbar: '#131e33',
  panel: '#131e33',
  panelEdge: '#2c3d5e',
  floor: '#2e3b52',
  floorDim: '#1c2637',
  wall: '#7d8aa5',
  tree: '#4c9a5f',
  water: '#3f8fb5',
  rock: '#8a7a5c',
  ice: '#7fd4e8',
  dark: '#232a3d',
  wind: '#a8b8d8',
  rockfall: '#e5534b',
  player: '#ffd94c',
  enemy: '#ff6b5e',
  beast: '#ff3b30',
  gear: '#4fe3c1',
  quest: '#ff9ff3',
  home: '#7CFC98',
  text: '#eef2f8',
  muted: '#93a1b8',
  bright: '#ffd94c',
  danger: '#ff6b5e',
  good: '#4fe3c1',
};

export const FONT = '"DejaVu Sans Mono", "Courier New", monospace';
export const BEST_KEY = 'mountain-calls.wins';
