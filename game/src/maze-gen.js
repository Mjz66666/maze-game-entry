import { DIRECTIONS } from './config.js';
import { seededRandom, shuffled } from './rng.js';

export function adjacent(maze, index, distance = 1) {
  const x = index % maze.width;
  const y = Math.floor(index / maze.width);
  return DIRECTIONS.map(([dx, dy]) => {
    const nx = x + dx * distance;
    const ny = y + dy * distance;
    return nx < 1 || ny < 1 || nx >= maze.width - 1 || ny >= maze.height - 1
      ? -1 : ny * maze.width + nx;
  });
}

export function flood(maze, start, allowed = () => true, radius = Infinity) {
  const previous = new Map([[start, -1]]);
  const distance = new Map([[start, 0]]);
  const queue = [start];
  for (const index of queue) {
    const depth = distance.get(index);
    if (depth >= radius) continue;
    for (const next of adjacent(maze, index)) {
      if (next < 0 || !maze.open[next] || previous.has(next) || !allowed(next)) continue;
      previous.set(next, index);
      distance.set(next, depth + 1);
      queue.push(next);
    }
  }
  return { previous, distance };
}

export function routeTo(maze, start, end, allowed) {
  const { previous } = flood(maze, start, allowed);
  if (!previous.has(end)) return [];
  const path = [];
  for (let index = end; index !== start; index = previous.get(index)) path.push(index);
  return path.reverse();
}

export function generateMaze(sector, seed) {
  const { width, height } = sector;
  const open = new Uint8Array(width * height);
  const maze = { width, height, open, start: width + 1 };
  const random = seededRandom(seed);
  const visited = [maze.start];
  const stack = [maze.start];
  open[maze.start] = 1;

  while (stack.length) {
    const branch = stack.at(-1);
    const index = random() < 0.12 ? visited[Math.floor(random() * visited.length)] : branch;
    const options = adjacent(maze, index, 2).filter(next => next >= 0 && !open[next]);
    if (!options.length) {
      if (index === branch) stack.pop();
      continue;
    }
    const next = options[Math.floor(random() * options.length)];
    open[(next + index) / 2] = open[next] = 1;
    stack.push(next);
    visited.push(next);
  }

  const partitions = [...open.keys()].filter(index => {
    if (open[index]) return false;
    const [north, east, south, west] = adjacent(maze, index);
    return Boolean(open[north] && open[south]) !== Boolean(open[east] && open[west]);
  });
  for (const index of shuffled(partitions, random).slice(0, sector.loops)) open[index] = 1;

  const { distance } = flood(maze, maze.start);
  const exits = visited.filter(index => index % width > width * 0.50);
  maze.exit = exits.reduce((best, index) => distance.get(index) > distance.get(best) ? index : best);
  const directRoute = new Set(routeTo(maze, maze.start, maze.exit));
  const ventCells = [...distance.keys()].filter(index =>
    distance.get(index) > 7 && index !== maze.exit && !directRoute.has(index));
  maze.vents = new Set(shuffled(ventCells, random).slice(0, sector.vents));
  const supplyCells = shuffled(ventCells.filter(index => !maze.vents.has(index)), random);
  maze.supplies = new Set(supplyCells.slice(0, 4));
  return maze;
}
