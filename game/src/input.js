// Keyboard and pointer input. Held keys steer; one-shot presses (start, jump, pause,
// hide is held) are queued as bit flags and taken once, so a press between frames is
// never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const HIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false, right = false, hide = false, actions = 0;
  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (HIDE.has(event.code)) hide = true;
    else if (JUMP.has(event.code)) { if (!event.repeat) actions |= ACTION_JUMP | ACTION_CONFIRM; }
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (HIDE.has(event.code)) hide = false;
  });
  window.addEventListener('blur', () => { left = false; right = false; hide = false; });
  // Mouse: click jumps while playing, confirms on title / end screens.
  target.addEventListener('pointerdown', (event) => {
    actions |= ACTION_JUMP | ACTION_CONFIRM;
    if (event.clientX < window.innerWidth / 2) left = true; else right = true;
  });
  target.addEventListener('pointerup', () => { left = false; right = false; });

  return {
    direction() { return (right ? 1 : 0) - (left ? 1 : 0); },
    hiding() { return hide; },
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
