export function drawMinimap(ctx, world, bounds) {
  const { maze, explored, visited, player } = world;
  const cell = Math.min(bounds.width / maze.width, bounds.height / maze.height);
  const left = bounds.x + (bounds.width - maze.width * cell) / 2;
  const top = bounds.y + (bounds.height - maze.height * cell) / 2;
  ctx.fillStyle = '#091a1f';
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.strokeStyle = '#23454a';
  ctx.strokeRect(bounds.x + 0.5, bounds.y + 0.5, bounds.width - 1, bounds.height - 1);

  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      ctx.fillStyle = '#20363b';
      ctx.fillRect(left + (x + 0.5) * cell, top + (y + 0.5) * cell, 1, 1);
    }
  }
  for (const index of explored) {
    const x = left + index % maze.width * cell;
    const y = top + Math.floor(index / maze.width) * cell;
    ctx.fillStyle = visited.has(index) ? '#74c6b2' : '#3e7574';
    ctx.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
  }
  for (const [index, color] of [[maze.exit, '#fce9a6'], [player, '#ff9e5d']]) {
    if (!explored.has(index)) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(left + (index % maze.width + 0.5) * cell,
      top + (Math.floor(index / maze.width) + 0.5) * cell, cell * 0.58, 0, Math.PI * 2);
    ctx.fill();
  }
}
