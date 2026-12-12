import { SIZE } from './config.js';

const directions = new Map([
  ['arrowup', 0], ['w', 0], ['arrowright', 1], ['d', 1],
  ['arrowdown', 2], ['s', 2], ['arrowleft', 3], ['a', 3],
]);

export function bindInput(canvas, handlers) {
  const held = new Map();
  let queued;
  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (directions.has(key)) {
      event.preventDefault();
      if (!held.has(key)) {
        const direction = directions.get(key);
        held.set(key, direction);
        queued = direction;
        handlers.manual();
      }
      return;
    }
    if (!['enter', ' ', 'p', 'escape', 'r', 'e', 'q', 'm'].includes(key)) return;
    event.preventDefault();
    if (!event.repeat) handlers.key(key, queued ?? [...held.values()].at(-1));
  });
  window.addEventListener('keyup', event => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    held.clear();
    queued = undefined;
    handlers.blur();
  });

  const position = event => {
    const bounds = canvas.getBoundingClientRect();
    return [(event.clientX - bounds.left) * SIZE.width / bounds.width,
      (event.clientY - bounds.top) * SIZE.height / bounds.height];
  };
  canvas.addEventListener('pointerdown', event => {
    if (event.button === 0) handlers.click(...position(event));
  });
  canvas.addEventListener('pointermove', event => handlers.hover(...position(event)));

  return {
    nextDirection() {
      const direction = queued ?? [...held.values()].at(-1);
      queued = undefined;
      return direction;
    },
    clear() {
      held.clear();
      queued = undefined;
    },
  };
}
