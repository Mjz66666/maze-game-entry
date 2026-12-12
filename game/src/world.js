import { SECTORS, STEP_SECONDS, VENT_COST } from './config.js';
import { adjacent, flood, generateMaze, routeTo } from './maze-gen.js';

export function makeWorld(seed, level = 0, total = 0) {
  const sector = SECTORS[level];
  const maze = generateMaze(sector, (seed + Math.imul(level, 0x9e3779b9)) >>> 0);
  const world = {
    maze, sector, seed, level, total, priorElapsed: 0, priorSteps: 0, air: sector.air, elapsed: 0, steps: 0, charges: 3,
    surveys: 2, survey: 0, player: maze.start, from: maze.start, motion: 0, facing: 1,
    explored: new Set(), visited: new Set([maze.start]), visible: new Set(), path: [],
    bump: 0, flash: 0, celebration: 0, status: 'play', note: 'Follow the current to the sluice gate.',
    event: null,
  };
  reveal(world);
  return world;
}

function reveal(world) {
  const radius = world.survey > 0 ? 11 : 6;
  world.visible = new Set(flood(world.maze, world.player, undefined, radius).distance.keys());
  for (const index of world.visible) world.explored.add(index);
}

export function score(world) {
  return world.total + Math.max(0, Math.floor(400 + world.air * 12 - world.steps * 2));
}

export function chartRoute(world, destination) {
  if (!world.visible.has(destination)) return;
  world.path = routeTo(world.maze, world.player, destination, index => world.explored.has(index));
}

export function advanceClock(world, seconds) {
  if (world.status === 'clear') world.celebration += seconds;
  if (world.status !== 'play') return;
  world.elapsed += seconds;
  world.air = Math.max(0, world.air - seconds);
  if (world.air === 0) {
    world.status = 'lost';
    world.event = 'lost';
  }
  world.motion = Math.max(0, world.motion - seconds);
  world.bump = Math.max(0, world.bump - seconds);
  world.flash = Math.max(0, world.flash - seconds);
  if (world.survey > 0) {
    world.survey = Math.max(0, world.survey - seconds);
    if (world.survey === 0) reveal(world);
  }
}

export function move(world, destination, direction) {
  if (world.status !== 'play' || world.motion > 0) return false;
  const neighbors = adjacent(world.maze, world.player);
  const facing = direction ?? neighbors.indexOf(destination);
  world.facing = facing;
  if (!world.maze.open[destination] || !neighbors.includes(destination)) {
    if (world.bump === 0) {
      world.event = 'bump';
      world.bump = 0.18;
    }
    return false;
  }

  world.from = world.player;
  world.player = destination;
  world.motion = STEP_SECONDS;
  world.steps++;
  world.visited.add(destination);
  world.event = 'step';
  if (world.maze.vents.has(destination)) {
    world.air = Math.max(0, world.air - VENT_COST);
    world.note = 'Pressure vent hit. 9 seconds of air lost.';
    world.event = 'vent';
    world.flash = 0.45;
  } else if (world.maze.supplies.delete(destination)) {
    world.air += 14;
    world.note = 'Air canister recovered. +14 seconds.';
    world.event = 'air';
  } else if (adjacent(world.maze, destination).filter(index => world.maze.open[index]).length === 1) {
    world.note = 'Dead end. Cut through a seam or turn back.';
    world.event = 'dead';
  }
  reveal(world);
  if (world.air === 0) {
    world.status = 'lost';
    world.event = 'lost';
  } else if (destination === world.maze.exit) {
    world.status = 'clear';
    world.motion = 0;
    world.event = 'clear';
  }
  return true;
}

export function cutSeam(world) {
  const { maze, player, facing } = world;
  const wall = adjacent(maze, player)[facing];
  const beyond = adjacent(maze, player, 2)[facing];
  if (!world.charges || wall < 0 || maze.open[wall] || !maze.open[beyond]) {
    world.note = world.charges ? 'Face a thin wall with a passage beyond.' : 'No cutters remaining.';
    world.event = 'bump';
    return;
  }
  maze.open[wall] = 1;
  world.charges--;
  world.note = 'Seam cut. A new passage is open.';
  world.event = 'cut';
  reveal(world);
}

export function pulseSonar(world) {
  if (!world.surveys || world.survey > 0) return;
  world.surveys--;
  world.survey = 7;
  world.note = 'Sonar pulse expanded your survey.';
  world.event = 'air';
  reveal(world);
}
