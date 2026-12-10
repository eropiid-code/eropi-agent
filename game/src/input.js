// Keyboard and mouse input, with no game rules in it: it reports what the
// player pressed, and the loop decides what that means.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const MOVES = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 }, KeyK: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 }, KeyJ: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 }, KeyH: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 }, KeyL: { x: 1, y: 0 },
};
const CHOICES = { Digit1: 'strike', Digit2: 'distract', Digit3: 'guard', Numpad1: 'strike', Numpad2: 'distract', Numpad3: 'guard' };

export function createInput(target) {
  let actions = 0;
  let moveQueue = [];
  let choice = null;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (MOVES[event.code]) {
      if (!event.repeat) moveQueue.push(MOVES[event.code]);
    } else if (CHOICES[event.code]) {
      if (!event.repeat) choice = CHOICES[event.code];
    } else if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => { moveQueue = []; });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (target.width / rect.width),
      y: (event.clientY - rect.top) * (target.height / rect.height),
    };
  });

  return {
    takeMove() {
      return moveQueue.shift() ?? null;
    },
    takeChoice() {
      const taken = choice;
      choice = null;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
