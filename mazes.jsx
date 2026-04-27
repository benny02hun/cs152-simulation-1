// Preset maze generators. Each returns { grid, start, goal }.

function makeEmpty(size) {
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push({ type: "empty", weight: 1 });
    }
    grid.push(row);
  }
  return grid;
}

function openField(size) {
  return {
    grid: makeEmpty(size),
    start: [Math.floor(size / 2), 2],
    goal: [Math.floor(size / 2), size - 3],
  };
}

function randomObstacles(size, density = 0.25) {
  const grid = makeEmpty(size);
  const start = [Math.floor(size / 2), 2];
  const goal = [Math.floor(size / 2), size - 3];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (Math.random() < density) grid[r][c] = { type: "wall", weight: 1 };
    }
  }
  grid[start[0]][start[1]] = { type: "empty", weight: 1 };
  grid[goal[0]][goal[1]] = { type: "empty", weight: 1 };
  return { grid, start, goal };
}

function spiral(size) {
  const grid = makeEmpty(size);
  // Draw an inward spiral wall.
  let top = 1, bottom = size - 2, left = 1, right = size - 2;
  let layers = 0;
  while (top < bottom && left < right && layers < size / 2 - 1) {
    for (let c = left; c <= right; c++) grid[top][c] = { type: "wall", weight: 1 };
    for (let r = top; r <= bottom; r++) grid[r][right] = { type: "wall", weight: 1 };
    for (let c = right; c >= left; c--) grid[bottom][c] = { type: "wall", weight: 1 };
    for (let r = bottom; r >= top + 2; r--) grid[r][left] = { type: "wall", weight: 1 };
    // opening on top wall
    grid[top][right - 1] = { type: "empty", weight: 1 };
    top += 2; bottom -= 2; left += 2; right -= 2;
    layers++;
  }
  const start = [0, 0];
  const goal = [Math.floor(size / 2), Math.floor(size / 2)];
  grid[start[0]][start[1]] = { type: "empty", weight: 1 };
  grid[goal[0]][goal[1]] = { type: "empty", weight: 1 };
  return { grid, start, goal };
}

function recursiveDivision(size) {
  const grid = makeEmpty(size);
  // border walls
  for (let i = 0; i < size; i++) {
    grid[0][i] = { type: "wall", weight: 1 };
    grid[size - 1][i] = { type: "wall", weight: 1 };
    grid[i][0] = { type: "wall", weight: 1 };
    grid[i][size - 1] = { type: "wall", weight: 1 };
  }
  function divide(r1, r2, c1, c2, orientation) {
    if (r2 - r1 < 2 || c2 - c1 < 2) return;
    if (orientation === "H") {
      const rowChoices = [];
      for (let r = r1 + 1; r < r2; r++) if (r % 2 === 0) rowChoices.push(r);
      if (!rowChoices.length) return;
      const wallRow = rowChoices[Math.floor(Math.random() * rowChoices.length)];
      const passChoices = [];
      for (let c = c1; c <= c2; c++) if (c % 2 === 1) passChoices.push(c);
      const passCol = passChoices.length ? passChoices[Math.floor(Math.random() * passChoices.length)] : c1;
      for (let c = c1; c <= c2; c++) if (c !== passCol) grid[wallRow][c] = { type: "wall", weight: 1 };
      divide(r1, wallRow - 1, c1, c2, pickOrient(wallRow - 1 - r1, c2 - c1));
      divide(wallRow + 1, r2, c1, c2, pickOrient(r2 - wallRow - 1, c2 - c1));
    } else {
      const colChoices = [];
      for (let c = c1 + 1; c < c2; c++) if (c % 2 === 0) colChoices.push(c);
      if (!colChoices.length) return;
      const wallCol = colChoices[Math.floor(Math.random() * colChoices.length)];
      const passChoices = [];
      for (let r = r1; r <= r2; r++) if (r % 2 === 1) passChoices.push(r);
      const passRow = passChoices.length ? passChoices[Math.floor(Math.random() * passChoices.length)] : r1;
      for (let r = r1; r <= r2; r++) if (r !== passRow) grid[r][wallCol] = { type: "wall", weight: 1 };
      divide(r1, r2, c1, wallCol - 1, pickOrient(r2 - r1, wallCol - 1 - c1));
      divide(r1, r2, wallCol + 1, c2, pickOrient(r2 - r1, c2 - wallCol - 1));
    }
  }
  function pickOrient(h, w) {
    if (h < w) return "V";
    if (w < h) return "H";
    return Math.random() < 0.5 ? "H" : "V";
  }
  divide(1, size - 2, 1, size - 2, pickOrient(size - 2, size - 2));
  const start = [1, 1];
  const goal = [size - 2, size - 2];
  grid[start[0]][start[1]] = { type: "empty", weight: 1 };
  grid[goal[0]][goal[1]] = { type: "empty", weight: 1 };
  return { grid, start, goal };
}

function weightedTerrain(size) {
  const grid = makeEmpty(size);
  // Big band of 3x weight terrain, with a patch of 5x
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const d = Math.hypot(r - size / 2, c - size / 2);
      if (d < size * 0.25) grid[r][c] = { type: "weight", weight: 5 };
      else if (d < size * 0.4) grid[r][c] = { type: "weight", weight: 3 };
    }
  }
  // Scatter a few walls
  for (let i = 0; i < size; i++) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (Math.random() < 0.3) grid[r][c] = { type: "wall", weight: 1 };
  }
  const start = [Math.floor(size / 2), 1];
  const goal = [Math.floor(size / 2), size - 2];
  grid[start[0]][start[1]] = { type: "empty", weight: 1 };
  grid[goal[0]][goal[1]] = { type: "empty", weight: 1 };
  return { grid, start, goal };
}

const PRESETS = {
  open: { label: "Open Field", run: openField },
  random: { label: "Random Obstacles", run: randomObstacles },
  spiral: { label: "Spiral", run: spiral },
  recursive: { label: "Recursive Division", run: recursiveDivision },
  weighted: { label: "Weighted Terrain", run: weightedTerrain },
};

window.PRESETS = PRESETS;
window.makeEmpty = makeEmpty;
