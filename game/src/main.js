import { createAudio } from './audio.js';
import { ACTION, SECTORS, fieldLayout } from './config.js';
import { bindInput } from './input.js';
import { adjacent } from './maze-gen.js';
import { render } from './render.js';
import { buildShot } from './shots.js';
import { advanceClock, chartRoute, cutSeam, makeWorld, move, pulseSonar, score } from './world.js';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) >>> 0
  : crypto.getRandomValues(new Uint32Array(1))[0];
const shot = buildShot(params.get('shot'), seed);

if (shot) {
  render(context, shot.world, shot.mode, shot.time, false);
} else {
  startGame();
}
canvas.dataset.ready = 'true';

function startGame() {
  const audio = createAudio();
  let world = makeWorld(seed);
  let mode = 'title';
  let previous = performance.now();
  let animationTime = 0;

  function reset() {
    world = makeWorld(seed);
    input.clear();
    mode = 'play';
  }

  function activate() {
    if (mode === 'paused') mode = 'play';
    else if (mode === 'clear') {
      const { level, elapsed, steps, priorElapsed, priorSteps } = world;
      world = makeWorld(seed, level + 1, score(world));
      world.priorElapsed = priorElapsed + elapsed;
      world.priorSteps = priorSteps + steps;
      world.note = 'New sector. Air supply and dive kit replenished.';
      mode = 'play';
    } else if (mode !== 'play') reset();
    input.clear();
  }

  function togglePause() {
    if (mode === 'play') mode = 'paused';
    else if (mode === 'paused') mode = 'play';
    input.clear();
  }

  function isAction(x, y) {
    return x >= ACTION.x && y >= ACTION.y && x < ACTION.x + ACTION.width && y < ACTION.y + ACTION.height;
  }

  function cellAt(x, y) {
    const layout = fieldLayout(world.maze);
    const col = Math.floor((x - layout.x) / layout.cell);
    const row = Math.floor((y - layout.y) / layout.cell);
    if (col < 0 || col >= world.maze.width || row < 0 || row >= world.maze.height) return -1;
    return row * world.maze.width + col;
  }

  const input = bindInput(canvas, {
    manual() { world.path = []; },
    blur() { if (mode === 'play') togglePause(); },
    hover(x, y) {
      const clickable = mode === 'play' ? world.visible.has(cellAt(x, y)) : isAction(x, y);
      canvas.style.cursor = clickable ? 'pointer' : 'default';
    },
    click(x, y) {
      audio.unlock();
      if (mode === 'play') chartRoute(world, cellAt(x, y));
      else if (isAction(x, y)) activate();
    },
    key(key, direction) {
      audio.unlock();
      if (key === 'm') audio.toggle();
      if (key === 'r') reset();
      if (key === 'p' || key === 'escape') togglePause();
      if (key === 'enter' || key === ' ') activate();
      if (mode !== 'play') return;
      if (key === 'e') {
        if (direction !== undefined) world.facing = direction;
        world.path = [];
        cutSeam(world);
      }
      if (key === 'q') pulseSonar(world);
    },
  });

  function frame(now) {
    const seconds = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    if (mode !== 'paused') animationTime += seconds;
    if (mode === 'play' || mode === 'clear' || mode === 'victory') advanceClock(world, seconds);
    if (mode === 'play' && world.status === 'play' && world.motion === 0) {
      const direction = input.nextDirection();
      if (direction !== undefined) move(world, adjacent(world.maze, world.player)[direction], direction);
      else if (world.path.length) move(world, world.path.shift());
    }
    if (world.event) {
      audio.play(world.event);
      world.event = null;
    }
    if (mode === 'play' && world.status !== 'play') {
      mode = world.status === 'clear' && world.level === SECTORS.length - 1 ? 'victory' : world.status;
      if (world.status === 'clear') world.note = 'Sluice opened. Sector secured.';
      if (world.status === 'lost') world.note = 'Air supply depleted. Press R to retry this seed.';
      input.clear();
    }
    render(context, world, mode, animationTime, audio.muted);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
