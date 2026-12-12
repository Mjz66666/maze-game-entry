import { STEP_SECONDS } from './config.js';
import { adjacent, routeTo } from './maze-gen.js';
import { advanceClock, chartRoute, cutSeam, makeWorld, move, pulseSonar } from './world.js';

function followRoute(world, path, pace = 0.34) {
  for (const index of path) {
    if (world.status !== 'play') break;
    advanceClock(world, pace);
    move(world, index);
  }
  advanceClock(world, STEP_SECONDS);
}

export function buildShot(name, seed) {
  if (!['cover', 'play', 'map', 'end'].includes(name)) return null;
  const world = makeWorld(seed, name === 'play' ? 1 : 0);
  const { maze } = world;
  const route = routeTo(maze, maze.start, maze.exit);
  if (name === 'map') {
    followRoute(world, route.slice(0, Math.floor(route.length * 0.64)));
    return { world, mode: 'title', time: 1.4 };
  }
  if (name === 'end') {
    followRoute(world, route);
    world.celebration = 0.94;
    return { world, mode: 'clear', time: 2.8 };
  }
  if (name === 'play') {
    const midpoint = route[Math.floor(route.length * 0.63)];
    const path = route.slice(0, route.indexOf(midpoint) + 1);
    const shortcut = path.findIndex((index, step) => adjacent(maze, index).some((wall, dir) =>
      wall >= 0 && !maze.open[wall] && route.indexOf(adjacent(maze, index, 2)[dir]) >= step + 5));
    if (shortcut >= 0) {
      const at = path[shortcut];
      const direction = adjacent(maze, at).findIndex((wall, dir) =>
        wall >= 0 && !maze.open[wall] && route.indexOf(adjacent(maze, at, 2)[dir]) >= shortcut + 5);
      followRoute(world, path.slice(0, shortcut + 1));
      world.facing = direction;
      cutSeam(world);
      followRoute(world, routeTo(maze, world.player, midpoint));
    } else {
      followRoute(world, path);
    }
    pulseSonar(world);
    const remaining = routeTo(maze, world.player, maze.exit);
    followRoute(world, remaining.slice(0, Math.max(0, remaining.length - 8)));
    chartRoute(world, maze.exit);
    return { world, mode: 'play', time: 1.9 };
  }

  const approach = route.slice(0, -4);
  const junction = approach[Math.floor(approach.length * 0.29)];
  const branch = [...maze.vents].map(index => routeTo(maze, junction, index))
    .filter(path => path.length >= 3 && path.length <= 12 && path.every(index => !route.includes(index)))
    .sort((a, b) => a.length - b.length)[0];
  if (branch) {
    followRoute(world, approach.slice(0, approach.indexOf(junction) + 1));
    followRoute(world, branch);
    followRoute(world, routeTo(maze, world.player, junction));
    followRoute(world, approach.slice(approach.indexOf(junction) + 1));
  } else {
    followRoute(world, approach);
  }
  chartRoute(world, maze.exit);
  world.note = 'Sluice in range. Follow the charted route to the gate.';
  return { world, mode: 'play', time: 1.1 };
}
