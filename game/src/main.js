// Boot and the one loop: input is read every frame, each move is one turn,
// and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the mountain. ?shot=start|play|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, MAP, PANEL } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let autoPath = [];
  let lastAuto = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset(seed);
    autoPath = [];
    screen = SCREEN_PLAY;
    announce(`Playing. Quest: ${world.state.quest.title}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.won) {
      best += 1;
      saveBest(best);
    }
    announce(world.state.won ? 'Quest complete.' : 'The run ends.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      world.reset(Math.floor(Math.random() * 4294967296));
      autoPath = [];
      screen = SCREEN_PLAY;
      announce('A new mountain. Playing.');
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleChoice() {
    const choice = input.takeChoice();
    if (choice) {
      autoPath = [];
      world.resolveEncounter(choice);
      if (world.state.over) endGame();
      return true;
    }
    return false;
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (click.x >= 240 && click.x <= 1040 && click.y >= 150 && click.y <= 530) {
        if (screen === SCREEN_TITLE) startGame();
        else startGame();
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (world.state.encounter) {
      // Mouse in an encounter: click the foe to STRIKE, yourself to GUARD,
      // the ground to DISTRACT with a stone.
      const foe = world.state.encounter.enemy;
      const fx = MAP.x + foe.x * MAP.cellW;
      const fy = MAP.y + foe.y * MAP.cellH;
      const px = MAP.x + world.state.player.x * MAP.cellW;
      const py = MAP.y + world.state.player.y * MAP.cellH;
      if (click.x >= fx && click.x < fx + MAP.cellW && click.y >= fy && click.y < fy + MAP.cellH) {
        world.resolveEncounter('strike');
      } else if (click.x >= px && click.x < px + MAP.cellW && click.y >= py && click.y < py + MAP.cellH) {
        world.resolveEncounter('guard');
      } else {
        world.resolveEncounter('distract');
      }
      if (world.state.over) endGame();
      return;
    }
    // Click a map tile: walk toward it, one turn a step.
    if (click.x >= MAP.x && click.x < MAP.x + MAP.cols * MAP.cellW && click.y >= MAP.y && click.y < MAP.y + MAP.rows * MAP.cellH) {
      const tx = Math.floor((click.x - MAP.x) / MAP.cellW);
      const ty = Math.floor((click.y - MAP.y) / MAP.cellH);
      const path = world.findPath(world.state.player.x, world.state.player.y, tx, ty, false);
      if (path) autoPath = path;
    }
  }

  function stepMove() {
    const move = input.takeMove();
    if (move) {
      autoPath = [];
      const event = world.move(move.x, move.y);
      if (event === 'over') endGame();
      return;
    }
    if (autoPath.length > 0 && performance.now() - lastAuto > 140) {
      lastAuto = performance.now();
      const step = autoPath.shift();
      const event = world.move(step.x - world.state.player.x, step.y - world.state.player.y);
      if (event === 'encounter' || event === 'over' || event === 'blocked') {
        autoPath = [];
        if (event === 'over') endGame();
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    if (screen === SCREEN_PLAY) {
      handleClick();
      if (!world.state.encounter) stepMove();
      else handleChoice();
      if (world.state.over && screen === SCREEN_PLAY) endGame();
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
