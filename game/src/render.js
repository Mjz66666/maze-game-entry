import { ACTION, FIELD, SECTORS, SIZE, VENT_COST } from './config.js';
import { drawField } from './field-render.js';
import { drawMinimap } from './minimap.js';
import { seededRandom } from './rng.js';
import { score } from './world.js';

const colors = {
  ink: '#e9f4e7', soft: '#9cbab4', dim: '#638886', line: '#315156',
  panel: '#10252a', mint: '#92e0c4', gold: '#f5d895', coral: '#ff9f85',
};

function type(ctx, content, x, y, options = {}) {
  const { size = 14, color = colors.ink, font = 'system-ui', weight = 500, align = 'left' } = options;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillStyle = color;
  ctx.fillText(content, x, y);
}

function label(ctx, content, x, y, color = colors.mint) {
  type(ctx, content, x, y, { size: 12, color, font: 'monospace', weight: 700 });
}

function box(ctx, x, y, width, height, fill, border = colors.line) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = border;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function rule(ctx, x, y, width) {
  ctx.fillStyle = colors.line;
  ctx.fillRect(x, y, width, 1);
}

function clock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}

function drawBrand(ctx, world) {
  box(ctx, 36, 31, 57, 57, '#173639', '#57857c');
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.mint;
  ctx.beginPath();
  ctx.moveTo(49, 63);
  ctx.lineTo(58, 50);
  ctx.lineTo(65, 58);
  ctx.lineTo(73, 46);
  ctx.lineTo(81, 63);
  ctx.moveTo(48, 70);
  ctx.lineTo(81, 70);
  ctx.moveTo(54, 76);
  ctx.lineTo(75, 76);
  ctx.stroke();
  type(ctx, 'UNDERWEIR', 110, 56, { size: 48, weight: 850 });
  label(ctx, 'SUBMERGED AQUEDUCT', 113, 93, colors.soft);

  label(ctx, 'DIVE SECTORS', 1000, 45, colors.soft);
  for (let index = 0; index < SECTORS.length; index++) {
    const active = world.level === index;
    const color = active ? colors.gold : index < world.level ? colors.mint : colors.dim;
    box(ctx, 1000 + index * 83, 58, 77, 32, active ? '#403a2a' : colors.panel, color);
    type(ctx, '0' + (index + 1), 1038 + index * 83, 74, {
      align: 'center', color, size: 15, font: 'monospace', weight: 700,
    });
  }
  rule(ctx, 36, 120, 1208);
}

function drawSector(ctx, world) {
  label(ctx, 'SECTOR 0' + (world.level + 1), 36, 145);
  type(ctx, world.sector.name, 140, 145, { size: 22, weight: 730 });
  const seen = world.explored.has(world.maze.exit);
  type(ctx, seen ? '◆  SLUICE LOCATED' : '◇  FIND THE SLUICE', 914, 145, {
    align: 'right', color: seen ? colors.gold : colors.soft, size: 14, weight: 750,
  });
  [179, 692].forEach(y => {
    ctx.fillStyle = colors.mint;
    ctx.fillRect(33, y, 14, 2);
    ctx.fillRect(903, y, 14, 2);
  });
}

function drawVitals(ctx, world) {
  box(ctx, 940, 135, 304, 179, colors.panel);
  label(ctx, 'AIR SUPPLY', 957, 156);
  const airColor = world.air < 20 ? colors.coral : colors.gold;
  type(ctx, clock(Math.ceil(world.air)), 1227, 158, {
    align: 'right', size: 20, font: 'monospace', color: airColor, weight: 750,
  });
  const airRatio = Math.min(1, world.air / world.sector.air);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = (i / 24) < airRatio ? airColor : '#233e40';
    ctx.fillRect(957 + i * 11.35, 177, 8.5, 10);
  }

  rule(ctx, 957, 204, 270);
  const stats = [['TIME', clock(world.elapsed)], ['STEPS', String(world.steps)], ['SCORE', String(score(world))]];
  stats.forEach(([name, value], i) => {
    const x = 957 + i * 92;
    label(ctx, name, x, 224, colors.soft);
    type(ctx, value, x, 254, { size: 25, font: 'monospace', weight: 730 });
  });
  const airUsed = world.sector.air - world.air;
  label(ctx, world.flash > 0 ? 'PRESSURE HIT  −' + VENT_COST + 's'
    : airUsed < 0 ? 'RESERVE AIR RECOVERED' : 'VENTS COST ' + VENT_COST + 's AIR', 957, 290,
  world.flash > 0 ? colors.coral : colors.dim);
}

function drawSurvey(ctx, world) {
  box(ctx, 940, 327, 304, 216, colors.panel);
  label(ctx, 'SURVEY MAP', 957, 349);
  let openCount = 0;
  for (const open of world.maze.open) openCount += open;
  type(ctx, Math.floor(world.explored.size / openCount * 100) + '% MAPPED', 1227, 349, {
    align: 'right', size: 12, font: 'monospace', color: colors.soft, weight: 700,
  });
  drawMinimap(ctx, world, { x: 957, y: 369, width: 270, height: 136 });
  label(ctx, '● DIVER', 957, 524, '#ffb56f');
  label(ctx, '■ SURVEYED', 1031, 524, '#74c6b2');
  label(ctx, '◆ SLUICE', 1157, 524, colors.gold);
}

function drawTools(ctx, world) {
  box(ctx, 940, 556, 304, 134, colors.panel);
  label(ctx, 'DIVE KIT', 957, 577);
  const tools = [
    ['E', 'Seam cutter', world.charges, 3, colors.gold],
    ['Q', 'Sonar pulse', world.surveys, 2, colors.mint],
  ];
  tools.forEach(([key, name, count, capacity, color], row) => {
    const y = 607 + row * 29;
    box(ctx, 957, y - 10, 24, 21, '#1b363a');
    type(ctx, key, 969, y + 1, { align: 'center', color, size: 13, font: 'monospace', weight: 700 });
    type(ctx, name, 991, y, { size: 14, weight: 650 });
    for (let i = 0; i < capacity; i++) {
      box(ctx, 1215 - i * 16, y - 5, 10, 10, i < count ? color : '#1a3032', i < count ? color : colors.line);
    }
  });
  label(ctx, world.survey > 0 ? 'SONAR ACTIVE  ' + Math.ceil(world.survey) + 's' : 'CUT THROUGH THIN WALLS', 957, 669, colors.dim);
}

function drawFooter(ctx, world, muted) {
  box(ctx, 36, 707, 1208, 37, '#142d31');
  ctx.fillStyle = world.flash > 0 ? colors.coral : colors.mint;
  ctx.fillRect(36, 707, 3, 37);
  label(ctx, 'DIVE LOG', 53, 725);
  type(ctx, world.note, 141, 725, { size: 15, color: colors.ink, weight: 550 });
  label(ctx, 'WASD / ARROWS  Move       CLICK  Route       E  Cut seam       Q  Sonar       P  Pause       R  Restart', 36, 770, colors.soft);
  type(ctx, muted ? 'M  SOUND OFF' : 'M  SOUND ON', 1244, 770, {
    align: 'right', size: 12, font: 'monospace', color: colors.soft, weight: 700,
  });
}

const confetti = (() => {
  const random = seededRandom(232);
  return Array.from({ length: 95 }, () => ({
    angle: random() * Math.PI * 2, speed: 70 + random() * 290, size: 2 + random() * 4,
  }));
})();

function drawCelebration(ctx, age) {
  const time = Math.min(age, 2);
  ctx.globalAlpha = 1 - time * 0.38;
  confetti.forEach(({ angle, speed, size }, i) => {
    const x = 640 + Math.cos(angle) * speed * time * 1.75;
    const y = 380 + Math.sin(angle) * speed * time + 48 * time * time;
    ctx.fillStyle = i % 3 ? colors.gold : colors.mint;
    ctx.fillRect(x, y, size, size * 1.6);
  });
  ctx.globalAlpha = 1;
}

export function actionText(mode, world) {
  if (mode === 'title') return 'Begin dive';
  if (mode === 'paused') return 'Resume dive';
  if (mode === 'lost' || mode === 'victory') return 'Dive again';
  if (mode === 'clear') return 'Enter sector 0' + (world.level + 2);
  return '';
}

function drawOverlay(ctx, world, mode) {
  ctx.fillStyle = '#061519b3';
  ctx.fillRect(0, 121, SIZE.width, 586);
  if (mode === 'clear' || mode === 'victory') drawCelebration(ctx, world.celebration);
  box(ctx, 371, 243, 538, 364, '#10272c', '#76a197');
  rule(ctx, 397, 297, 486);

  const copy = {
    title: ['DIVE BRIEFING', 'UNDERWEIR', 'Find the sluice before your air runs out.'],
    paused: ['DIVE SUSPENDED', 'Paused', 'Air and run time are held.'],
    lost: ['DIVE ENDED', 'Out of air', 'Pressure vents and detours drain your reserve.'],
    clear: ['SECTOR 0' + (world.level + 1) + ' CLEARED', 'Sluice opened', 'Air and tools replenish in the next sector.'],
    victory: ['ALL 3 SECTORS CLEARED', 'You surfaced', 'The aqueduct is behind you.'],
  }[mode];
  type(ctx, copy[0], 640, 273, { align: 'center', size: 15, font: 'monospace', weight: 750, color: colors.mint });
  type(ctx, copy[1], 640, 345, { align: 'center', size: 55, weight: 850, color: colors.gold });
  type(ctx, copy[2], 640, 399, { align: 'center', size: 17, color: colors.soft });

  if (mode === 'title') {
    type(ctx, 'WASD / arrows to dive   ·   Click lit corridors to route', 640, 453, { align: 'center', size: 15, weight: 650 });
    type(ctx, 'E cuts a wall seam   ·   Q extends sonar range', 640, 482, { align: 'center', size: 15, color: colors.soft });
  } else {
    const showRun = mode === 'victory' || mode === 'lost';
    const elapsed = world.elapsed + (showRun ? world.priorElapsed : 0);
    const steps = world.steps + (showRun ? world.priorSteps : 0);
    const values = [[clock(elapsed), showRun ? 'RUN TIME' : 'SECTOR TIME'], [steps, 'STEPS'], [score(world), 'RUN SCORE']];
    values.forEach(([value, caption], i) => {
      const x = 478 + i * 162;
      type(ctx, String(value), x, 451, { align: 'center', size: 29, font: 'monospace', weight: 750 });
      type(ctx, caption, x, 482, { align: 'center', size: 12, font: 'monospace', color: colors.soft });
    });
  }

  box(ctx, ACTION.x, ACTION.y, ACTION.width, ACTION.height, colors.gold, '#ffebaf');
  type(ctx, actionText(mode, world) + '  ↵', 640, 552, {
    align: 'center', size: 17, weight: 800, color: '#202e2c',
  });
}

export function render(ctx, world, mode, time, muted) {
  const water = ctx.createLinearGradient(0, 0, SIZE.width, SIZE.height);
  water.addColorStop(0, '#142c30');
  water.addColorStop(0.72, '#0d2025');
  water.addColorStop(1, '#08171b');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);
  drawBrand(ctx, world);
  drawSector(ctx, world);
  drawField(ctx, world, time);
  drawVitals(ctx, world);
  drawSurvey(ctx, world);
  drawTools(ctx, world);
  drawFooter(ctx, world, muted);
  if (mode !== 'play') drawOverlay(ctx, world, mode);
}
