import { FIELD, STEP_SECONDS, fieldLayout } from './config.js';
import { adjacent } from './maze-gen.js';

function tileNoise(index) {
  return ((Math.imul(index + 23, 2654435761) >>> 21) % 15) / 100;
}

function drawWall(ctx, x, y, size, index, near, openBelow) {
  ctx.fillStyle = near ? '#315e61' : '#26494e';
  ctx.fillRect(x, y, size + 0.6, size + 0.6);
  ctx.fillStyle = 'rgba(121,196,180,' + tileNoise(index) + ')';
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = near ? '#558481' : '#3a6568';
  ctx.fillRect(x + 1, y + 1, size - 2, 1);
  ctx.fillStyle = '#18373e';
  ctx.fillRect(x + size - 1, y + 2, 1, size - 2);
  if (openBelow) {
    ctx.fillStyle = '#142e36';
    ctx.fillRect(x, y + size - 4, size + 0.5, 4.5);
    ctx.fillStyle = '#487171';
    ctx.fillRect(x, y + size - 5, size, 1);
  }
}

function drawVent(ctx, x, y, size, time) {
  const radius = size * 0.32;
  ctx.strokeStyle = '#ff8d73';
  ctx.fillStyle = '#512e31';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#ffad90';
    ctx.fillRect(x + i * radius * 0.52 - 0.7, y - radius * 0.49, 1.4, radius);
  }
  ctx.globalAlpha = (Math.sin(time * 5 + x) + 1.3) * 0.20;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawGate(ctx, x, y, size, time) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, size * 1.2);
  glow.addColorStop(0, '#ffeaa493');
  glow.addColorStop(1, '#ffeaa400');
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 1.2, y - size * 1.2, size * 2.4, size * 2.4);
  ctx.strokeStyle = '#fbe5a2';
  ctx.fillStyle = '#635538';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.34, size * 0.40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fff2be';
  ctx.beginPath();
  ctx.ellipse(x, y, size * (0.13 + Math.sin(time * 3) * 0.04), size * 0.25, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawField(ctx, world, time) {
  const { maze, explored, visible } = world;
  const { x, y, cell } = fieldLayout(maze);
  const center = index => [x + (index % maze.width + 0.5) * cell,
    y + (Math.floor(index / maze.width) + 0.5) * cell];
  ctx.fillStyle = '#10262c';
  ctx.fillRect(FIELD.x, FIELD.y, FIELD.width, FIELD.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, maze.width * cell, maze.height * cell);
  ctx.clip();

  for (const index of maze.open.keys()) {
    const [cx, cy] = center(index);
    if (!maze.open[index]) {
      const near = adjacent(maze, index).some(next => visible.has(next));
      drawWall(ctx, cx - cell / 2, cy - cell / 2, cell, index, near, maze.open[index + maze.width]);
      continue;
    }
    ctx.fillStyle = visible.has(index) ? '#205551' : explored.has(index) ? '#183c40' : '#101e28';
    ctx.fillRect(cx - cell / 2, cy - cell / 2, cell + 0.6, cell + 0.6);
    ctx.fillStyle = visible.has(index) ? '#3d7770' : '#25424a';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
    if (world.visited.has(index)) {
      ctx.fillStyle = '#82b49c';
      ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
  }

  for (const index of world.path) {
    const [cx, cy] = center(index);
    ctx.fillStyle = '#8affd3';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const index of maze.vents) if (explored.has(index)) drawVent(ctx, ...center(index), cell, time);
  for (const index of maze.supplies) {
    if (!explored.has(index)) continue;
    const [cx, cy] = center(index);
    ctx.fillStyle = '#96efd2';
    ctx.fillRect(cx - 5, cy - 7, 10, 14);
    ctx.fillStyle = '#245653';
    ctx.fillRect(cx - 3, cy - 1, 6, 2);
    ctx.fillRect(cx - 1, cy - 3, 2, 6);
  }

  if (explored.has(maze.exit)) drawGate(ctx, ...center(maze.exit), cell, time);
  drawDiver(ctx, world, center, cell, time);
  if (explored.has(maze.exit)) {
    const [gx, gy] = center(maze.exit);
    const labelX = Math.min(x + cell * maze.width - 83, Math.max(x + 55, gx));
    const labelY = gy - 27 < y + 14 ? gy + 25 : gy - 26;
    ctx.fillStyle = '#192724';
    ctx.fillRect(labelX - 41, labelY - 10, 82, 20);
    ctx.strokeStyle = '#e1ca88';
    ctx.lineWidth = 1;
    ctx.strokeRect(labelX - 41, labelY - 10, 82, 20);
    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = '#ffe8a5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SLUICE  ↗', labelX, labelY);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  ctx.strokeStyle = '#507271';
  ctx.lineWidth = 1;
  ctx.strokeRect(FIELD.x + 0.5, FIELD.y + 0.5, FIELD.width - 1, FIELD.height - 1);
}

function drawDiver(ctx, world, center, cell, time) {
  const [fromX, fromY] = center(world.from);
  const [toX, toY] = center(world.player);
  const ratio = 1 - world.motion / STEP_SECONDS;
  const angle = (world.facing - 1) * Math.PI / 2;
  const recoil = Math.sin(world.bump / 0.18 * Math.PI) * -3;
  const x = fromX + (toX - fromX) * ratio + Math.cos(angle) * recoil;
  const y = fromY + (toY - fromY) * ratio + Math.sin(angle) * recoil;
  const halo = ctx.createRadialGradient(x, y, 2, x, y, cell * 1.48);
  halo.addColorStop(0, world.flash > 0 ? '#ff786377' : '#ffbb6777');
  halo.addColorStop(1, '#ffbb6700');
  ctx.fillStyle = halo;
  ctx.fillRect(x - cell * 1.5, y - cell * 1.5, cell * 3, cell * 3);

  ctx.strokeStyle = world.survey ? '#a3f3db' : '#ffc478aa';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, cell * (world.survey ? 0.69 + Math.sin(time * 5) * 0.08 : 0.52), 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffb56f';
  ctx.strokeStyle = '#fff0bf';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cell * 0.42, 0);
  ctx.lineTo(-cell * 0.28, -cell * 0.28);
  ctx.lineTo(-cell * 0.17, 0);
  ctx.lineTo(-cell * 0.28, cell * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
