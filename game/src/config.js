export const SECTORS = [
  { name: 'Intake Gardens', width: 29, height: 17, air: 105, vents: 5, loops: 9 },
  { name: 'Pressure Locks', width: 33, height: 19, air: 100, vents: 11, loops: 7 },
  { name: 'The Deep Weir', width: 37, height: 21, air: 95, vents: 18, loops: 5 },
];

export const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const STEP_SECONDS = 0.115;
export const VENT_COST = 9;
export const SIZE = { width: 1280, height: 800 };
export const FIELD = { x: 36, y: 182, width: 878, height: 508 };
export const ACTION = { x: 487, y: 527, width: 306, height: 49 };

export function fieldLayout(maze) {
  const cell = Math.min(FIELD.width / maze.width, FIELD.height / maze.height);
  return {
    cell,
    x: FIELD.x + (FIELD.width - maze.width * cell) / 2,
    y: FIELD.y + (FIELD.height - maze.height * cell) / 2,
  };
}
