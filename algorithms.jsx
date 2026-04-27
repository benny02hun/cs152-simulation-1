// Search algorithm generators. Each yields a state snapshot per step.
// All algorithms share the same interface: given a grid, start, goal, heuristic
// -> return an array of snapshots (we pre-compute so stepping backward is free).

// Snapshot shape per step:
// {
//   current: [r,c] | null,
//   frontierSet: Set<"r,c">,
//   exploredSet: Set<"r,c">,
//   path: [[r,c],...] | null,   // only populated on the final step when goal reached
//   done: boolean,
//   success: boolean,
//   cost: number,                // running cost-to-current
//   frontierSize: number,
// }

const NEIGHBORS_4 = [[-1,0],[1,0],[0,-1],[0,1]];

function key(r, c) { return r + "," + c; }
function unkey(k) { return k.split(",").map(Number); }

function cellCost(grid, r, c) {
  const cell = grid[r][c];
  if (cell.type === "wall") return Infinity;
  return cell.weight || 1;
}

function inBounds(grid, r, c) {
  return r >= 0 && c >= 0 && r < grid.length && c < grid[0].length;
}

function reconstructPath(cameFrom, endKey) {
  const path = [];
  let cur = endKey;
  while (cur) {
    path.push(unkey(cur));
    cur = cameFrom.get(cur);
  }
  return path.reverse();
}

function manhattan(a, b) { return Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]); }
function euclidean(a, b) { return Math.hypot(a[0]-b[0], a[1]-b[1]); }
function chebyshev(a, b) { return Math.max(Math.abs(a[0]-b[0]), Math.abs(a[1]-b[1])); }
function zero() { return 0; }

const HEURISTICS = {
  manhattan, euclidean, chebyshev, zero,
};

// Simple priority queue (array-based). Good enough for 40x40 grids.
class PQ {
  constructor() { this.arr = []; }
  push(item, priority) {
    this.arr.push({ item, priority });
    this.arr.sort((a, b) => a.priority - b.priority);
  }
  pop() { return this.arr.shift(); }
  get size() { return this.arr.length; }
  has(predicate) { return this.arr.some(e => predicate(e.item)); }
}

// ——— BFS ———
function bfs(grid, start, goal) {
  const snapshots = [];
  const frontier = [start];
  const frontierSet = new Set([key(...start)]);
  const exploredSet = new Set();
  const cameFrom = new Map();
  cameFrom.set(key(...start), null);
  const costSoFar = new Map();
  costSoFar.set(key(...start), 0);

  snapshots.push(snapshot(null, frontierSet, exploredSet, null, false, false, 0));

  while (frontier.length) {
    const cur = frontier.shift();
    const curK = key(...cur);
    frontierSet.delete(curK);
    exploredSet.add(curK);

    if (cur[0] === goal[0] && cur[1] === goal[1]) {
      const path = reconstructPath(cameFrom, curK);
      snapshots.push(snapshot(cur, frontierSet, exploredSet, path, true, true, costSoFar.get(curK)));
      return snapshots;
    }

    for (const [dr, dc] of NEIGHBORS_4) {
      const nr = cur[0] + dr, nc = cur[1] + dc;
      if (!inBounds(grid, nr, nc)) continue;
      const nk = key(nr, nc);
      if (exploredSet.has(nk) || frontierSet.has(nk)) continue;
      if (grid[nr][nc].type === "wall") continue;
      frontier.push([nr, nc]);
      frontierSet.add(nk);
      cameFrom.set(nk, curK);
      costSoFar.set(nk, costSoFar.get(curK) + cellCost(grid, nr, nc));
    }
    snapshots.push(snapshot(cur, frontierSet, exploredSet, null, false, false, costSoFar.get(curK)));
  }
  snapshots.push(snapshot(null, frontierSet, exploredSet, null, true, false, 0));
  return snapshots;
}

// ——— DFS ———
function dfs(grid, start, goal) {
  const snapshots = [];
  const stack = [start];
  const frontierSet = new Set([key(...start)]);
  const exploredSet = new Set();
  const cameFrom = new Map();
  cameFrom.set(key(...start), null);
  const costSoFar = new Map();
  costSoFar.set(key(...start), 0);

  snapshots.push(snapshot(null, frontierSet, exploredSet, null, false, false, 0));

  while (stack.length) {
    const cur = stack.pop();
    const curK = key(...cur);
    frontierSet.delete(curK);
    if (exploredSet.has(curK)) continue;
    exploredSet.add(curK);

    if (cur[0] === goal[0] && cur[1] === goal[1]) {
      const path = reconstructPath(cameFrom, curK);
      snapshots.push(snapshot(cur, frontierSet, exploredSet, path, true, true, costSoFar.get(curK)));
      return snapshots;
    }

    // Push in reverse so it expands in consistent order
    for (const [dr, dc] of [...NEIGHBORS_4].reverse()) {
      const nr = cur[0] + dr, nc = cur[1] + dc;
      if (!inBounds(grid, nr, nc)) continue;
      const nk = key(nr, nc);
      if (exploredSet.has(nk)) continue;
      if (grid[nr][nc].type === "wall") continue;
      if (!cameFrom.has(nk)) cameFrom.set(nk, curK);
      if (!costSoFar.has(nk)) costSoFar.set(nk, costSoFar.get(curK) + cellCost(grid, nr, nc));
      stack.push([nr, nc]);
      frontierSet.add(nk);
    }
    snapshots.push(snapshot(cur, frontierSet, exploredSet, null, false, false, costSoFar.get(curK)));
  }
  snapshots.push(snapshot(null, frontierSet, exploredSet, null, true, false, 0));
  return snapshots;
}

// ——— UCS ———
function ucs(grid, start, goal) {
  return bestFirst(grid, start, goal, (_, gCost) => gCost, false);
}

// ——— Greedy ———
function greedy(grid, start, goal, h) {
  const heuristic = HEURISTICS[h] || manhattan;
  return bestFirst(grid, start, goal, (node) => heuristic(node, goal), true);
}

// ——— A* ———
function astar(grid, start, goal, h) {
  const heuristic = HEURISTICS[h] || manhattan;
  return bestFirst(grid, start, goal, (node, gCost) => gCost + heuristic(node, goal), false);
}

// Generic best-first with a priority function f(node, g)
function bestFirst(grid, start, goal, fScore, greedyMode) {
  const snapshots = [];
  const pq = new PQ();
  const frontierSet = new Set([key(...start)]);
  const exploredSet = new Set();
  const cameFrom = new Map();
  cameFrom.set(key(...start), null);
  const costSoFar = new Map();
  costSoFar.set(key(...start), 0);

  pq.push(start, fScore(start, 0));
  snapshots.push(snapshot(null, frontierSet, exploredSet, null, false, false, 0));

  while (pq.size) {
    const { item: cur } = pq.pop();
    const curK = key(...cur);
    if (exploredSet.has(curK)) continue;
    frontierSet.delete(curK);
    exploredSet.add(curK);

    if (cur[0] === goal[0] && cur[1] === goal[1]) {
      const path = reconstructPath(cameFrom, curK);
      snapshots.push(snapshot(cur, frontierSet, exploredSet, path, true, true, costSoFar.get(curK)));
      return snapshots;
    }

    for (const [dr, dc] of NEIGHBORS_4) {
      const nr = cur[0] + dr, nc = cur[1] + dc;
      if (!inBounds(grid, nr, nc)) continue;
      const nk = key(nr, nc);
      if (grid[nr][nc].type === "wall") continue;
      if (exploredSet.has(nk)) continue;
      const newCost = costSoFar.get(curK) + cellCost(grid, nr, nc);
      if (greedyMode) {
        if (frontierSet.has(nk)) continue;
        cameFrom.set(nk, curK);
        costSoFar.set(nk, newCost);
        pq.push([nr, nc], fScore([nr, nc], newCost));
        frontierSet.add(nk);
      } else {
        if (!costSoFar.has(nk) || newCost < costSoFar.get(nk)) {
          costSoFar.set(nk, newCost);
          cameFrom.set(nk, curK);
          pq.push([nr, nc], fScore([nr, nc], newCost));
          frontierSet.add(nk);
        }
      }
    }
    snapshots.push(snapshot(cur, frontierSet, exploredSet, null, false, false, costSoFar.get(curK)));
  }
  snapshots.push(snapshot(null, frontierSet, exploredSet, null, true, false, 0));
  return snapshots;
}

function snapshot(current, frontierSet, exploredSet, path, done, success, cost) {
  return {
    current,
    frontierSet: new Set(frontierSet),
    exploredSet: new Set(exploredSet),
    path,
    done,
    success,
    cost: cost || 0,
    frontierSize: frontierSet.size,
  };
}

const ALGORITHMS = {
  BFS: {
    name: "BFS",
    label: "Breadth-First",
    run: bfs,
    needsHeuristic: false,
    complete: true,
    optimal: "unit costs",
    timeComplexity: "O(b^d)",
    spaceComplexity: "O(b^d)",
    blurb: "Expands in concentric rings from the start. Complete. Optimal when every step costs the same.",
    color: { hue: 200, name: "cyan" },
  },
  DFS: {
    name: "DFS",
    label: "Depth-First",
    run: dfs,
    needsHeuristic: false,
    complete: true,
    optimal: "never",
    timeComplexity: "O(b^m)",
    spaceComplexity: "O(bm)",
    blurb: "Dives deep along one path before backtracking. Complete on finite graphs. Rarely optimal.",
    color: { hue: 0, name: "red" },
  },
  UCS: {
    name: "UCS",
    label: "Uniform-Cost",
    run: ucs,
    needsHeuristic: false,
    complete: true,
    optimal: "always",
    timeComplexity: "O(b^(C*/ε))",
    spaceComplexity: "O(b^(C*/ε))",
    blurb: "Dijkstra on the grid — expands the cheapest known node first. Optimal for any non-negative costs.",
    color: { hue: 45, name: "amber" },
  },
  GREEDY: {
    name: "GREEDY",
    label: "Greedy Best-First",
    run: greedy,
    needsHeuristic: true,
    complete: false,
    optimal: "never",
    timeComplexity: "O(b^m)",
    spaceComplexity: "O(b^m)",
    blurb: "Always expands the node that looks closest to the goal. Fast but easily misled.",
    color: { hue: 310, name: "magenta" },
  },
  ASTAR: {
    name: "ASTAR",
    label: "A*",
    run: astar,
    needsHeuristic: true,
    complete: true,
    optimal: "with admissible h",
    timeComplexity: "O(b^d)",
    spaceComplexity: "O(b^d)",
    blurb: "UCS + heuristic. Optimal when h never overestimates the true remaining cost.",
    color: { hue: 135, name: "green" },
  },
};

window.ALGORITHMS = ALGORITHMS;
window.HEURISTICS = HEURISTICS;
