// Mission dialogue + quiz content. Structured data — easy to edit.

const MISSION = {
  intro: [
    { who: "minerva", line: "Cadet. Thank the algorithms you're online. We have a Code Gold situation." },
    { who: "minerva", line: "The Golden Capybara has been captured. I'm transmitting coordinates now — it's trapped in the Labyrinth of Lost Paths, and every second we waste, the maze grows more hostile." },
    { who: "minerva", line: "Here's our problem: I can deploy search algorithms to find a rescue path, but I need a human mind to choose the right one for each scenario." },
    { who: "minerva", line: "Pick wrong, and we waste cycles we don't have. Pick right, and we save our furry friend." },
    { who: "minerva", line: "Are you with me, Cadet? The Capybara is counting on you." },
  ],
  briefing: [
    { who: "minerva", line: "BRIEFING — Search algorithms explore a graph of states looking for a goal. They differ in strategy and guarantees." },
    { who: "minerva", line: "Uninformed search (BFS, DFS, UCS) doesn't know where the goal is. Informed search (Greedy, A*) uses a heuristic — an estimate of remaining cost." },
    { who: "minerva", line: "Two properties matter: COMPLETENESS (will it find a solution if one exists?) and OPTIMALITY (will it find the best one?)." },
    { who: "minerva", line: "Your job: match the right algorithm to the situation. Let's go." },
  ],
  levels: [
    {
      id: 1,
      title: "FIRST CONTACT",
      subtitle: "The Open Field",
      preset: "open",
      size: 18,
      algos: ["BFS", "DFS"],
      heuristic: "manhattan",
      briefing: [
        { who: "minerva", line: "LEVEL 1 — First Contact. Simple terrain, Cadet. No walls. Just distance." },
        { who: "minerva", line: "I'm deploying BFS and DFS on the same grid. Watch how they behave. Run the race, then answer my question." },
      ],
      teaches: "Completeness vs optimality",
      quiz: {
        kind: "multi",
        prompt: "MINERVA: Look at what just happened. BFS found the shortest path in neat rings. DFS took a bizarre spiral. Why?",
        options: [
          { id: "a", text: "DFS is a broken algorithm", correct: false, feedback: "No — DFS is perfectly valid, just not optimal. It has no notion of path length; it just dives deep." },
          { id: "b", text: "DFS dives deep along one path before backtracking, so it doesn't minimize path length", correct: true, feedback: "Exactly. DFS commits to a direction and keeps going. It's complete on finite graphs, but it makes no promises about optimality." },
          { id: "c", text: "DFS found a shorter path, BFS is the weird one", correct: false, feedback: "Look again at the final path length. BFS's path is shorter — it expanded in rings of increasing depth, so the first time it hit the goal, it was at minimum depth." },
          { id: "d", text: "DFS uses a heuristic and it was wrong", correct: false, feedback: "DFS is uninformed — no heuristic at all. That's why its path has no relationship to goal distance." },
        ],
      },
    },
    {
      id: 2,
      title: "NAVIGATING THE LABYRINTH",
      subtitle: "The Maze of Walls",
      preset: "recursive",
      size: 21,
      algos: ["BFS", "DFS", "UCS"],
      heuristic: "manhattan",
      briefing: [
        { who: "minerva", line: "LEVEL 2 — The maze is fighting back. Walls everywhere." },
        { who: "minerva", line: "I'm deploying BFS, DFS, and UCS. Pay attention to UCS — and ask yourself why it's doing what it's doing." },
      ],
      teaches: "Uniform cost vs unit cost",
      quiz: {
        kind: "multi",
        prompt: "MINERVA: UCS and BFS produced identical paths here. Why?",
        options: [
          { id: "a", text: "Every step costs 1, so UCS's 'cheapest-first' and BFS's 'shallowest-first' are equivalent", correct: true, feedback: "Exactly. UCS reduces to BFS when all edge costs are equal. Add weighted terrain and they diverge — UCS keeps optimality, BFS loses it." },
          { id: "b", text: "UCS and BFS are literally the same algorithm", correct: false, feedback: "Not quite. UCS uses a priority queue on g-cost; BFS uses a FIFO queue on depth. They happen to agree when all costs are 1." },
          { id: "c", text: "The maze is too small for them to differ", correct: false, feedback: "Size isn't the issue. The key is that every unblocked step has identical cost." },
          { id: "d", text: "UCS ignored the walls", correct: false, feedback: "Both algorithms respect walls. That's not the source of the equivalence." },
        ],
      },
    },
    {
      id: 3,
      title: "TERRAIN MATTERS",
      subtitle: "The Swamp",
      preset: "weighted",
      size: 22,
      algos: ["BFS", "UCS", "ASTAR"],
      heuristic: "manhattan",
      briefing: [
        { who: "minerva", line: "LEVEL 3 — Energy reserves critical. This terrain isn't uniform. Amber cells cost 3×. Deep amber costs 5×." },
        { who: "minerva", line: "Distance is no longer enough. We need to think in COST. Race BFS, UCS, and A*." },
      ],
      teaches: "Cost-sensitive search",
      quiz: {
        kind: "multi",
        prompt: "MINERVA: BFS found a path with the fewest STEPS but a higher total COST than UCS and A*. Explain.",
        options: [
          { id: "a", text: "BFS counted each step as 1 and ignored terrain weights — so it plowed through expensive cells", correct: true, feedback: "Exactly. BFS optimizes path length in steps, not cost. On weighted graphs, that's not optimal. UCS and A* minimize true path cost." },
          { id: "b", text: "BFS is broken in weighted terrain", correct: false, feedback: "Not broken — just solving the wrong problem. It gives a shortest-in-steps path, which isn't what we want when steps have different costs." },
          { id: "c", text: "UCS and A* got lucky", correct: false, feedback: "No luck involved. Both algorithms are provably optimal when costs are non-negative (UCS always, A* with an admissible heuristic)." },
          { id: "d", text: "A* ignored the heuristic", correct: false, feedback: "A* used the heuristic to focus its search, but its optimality comes from f = g + h where g is true path cost — not from ignoring h." },
        ],
      },
    },
    {
      id: 4,
      title: "CHOOSING YOUR GUIDE",
      subtitle: "The Heuristic Trap",
      preset: "trap",
      size: 21,
      algos: ["GREEDY", "ASTAR"],
      heuristic: "manhattan",
      briefing: [
        { who: "minerva", line: "LEVEL 4 — The real test. Greedy and A* both use heuristics. Both look fast. Only one is trustworthy." },
        { who: "minerva", line: "This map was designed to bait Greedy into a dead-end detour. Watch what happens." },
      ],
      teaches: "Admissibility & speed/optimality tradeoffs",
      quiz: {
        kind: "multi",
        prompt: "MINERVA: Greedy reached the goal with fewer expansions than A*. Why didn't I deploy it for the rescue?",
        options: [
          { id: "a", text: "Greedy ignores path cost and only looks at the heuristic — it can take a wildly suboptimal route", correct: true, feedback: "Exactly. Greedy uses f = h(n) and ignores g(n) entirely. On the trap map, it followed the heuristic straight into a dead end and the detour cost more than A*'s direct route." },
          { id: "b", text: "Greedy is slower than A*", correct: false, feedback: "It's usually faster in nodes expanded — that's precisely the trap. Speed ≠ correctness." },
          { id: "c", text: "Greedy can't handle walls", correct: false, feedback: "It handles walls fine. The issue is its objective function, not its handling of obstacles." },
          { id: "d", text: "Greedy requires a non-admissible heuristic", correct: false, feedback: "Greedy doesn't care about admissibility. Its problem is that it ignores g(n) — past cost." },
        ],
      },
    },
    {
      id: 5,
      title: "THE FINAL APPROACH",
      subtitle: "Rescuing the Capybara",
      preset: "final",
      size: 25,
      algos: ["ASTAR"],
      heuristic: "manhattan",
      briefing: [
        { who: "minerva", line: "LEVEL 5 — This is it, Cadet. The Capybara's chamber. Complex terrain, long distances, limited cycles." },
        { who: "minerva", line: "No race this time. Choose ONE algorithm and ONE heuristic. Get it right, and we save our friend." },
      ],
      teaches: "Synthesis",
      quiz: {
        kind: "scenarios",
        prompt: "MINERVA: Before I commit — match the scenario to the algorithm. Three emergencies. Three algorithms. Drag or click to assign.",
        scenarios: [
          { id: "s1", text: "Uniform-cost maze. Need guaranteed shortest path, no heuristic available.", answer: "BFS" },
          { id: "s2", text: "Weighted terrain. Need optimal cost and a good admissible heuristic exists.", answer: "ASTAR" },
          { id: "s3", text: "Huge open plain. Need ANY path fast. Optimality does not matter.", answer: "GREEDY" },
        ],
        options: ["BFS", "ASTAR", "GREEDY", "UCS", "DFS"],
        feedback: {
          correct: "Clean reasoning, Cadet. That's synthesis — not memorization, but matching tool to problem. The Capybara's chamber is next.",
          wrong: "Close. BFS for uniform costs without heuristic; A* for weighted costs with admissible h; Greedy when you just need speed and don't care about optimality.",
        },
      },
    },
  ],
  victory: [
    { who: "minerva", line: "Cadet. You did it. The Capybara is safe." },
    { who: "minerva", line: "And more importantly — you understand now. Not just WHAT these algorithms do, but WHEN and WHY to deploy them." },
    { who: "minerva", line: "That's the real rescue mission: rescuing your own understanding from the labyrinth of pseudocode." },
    { who: "minerva", line: "The Capybara says thank you. And asks if you're ready for the next challenge... Propositional Logic awaits." },
  ],
  failure: [
    { who: "minerva", line: "Cadet... the Capybara is in critical condition. We need to pull back and regroup." },
    { who: "minerva", line: "Listen. This is how every great AI engineer learns — by failing, then returning sharper." },
    { who: "minerva", line: "Let's review what happened and try again." },
  ],
  interlude: {
    1: [{ who: "minerva", line: "Nice work, Cadet. Descending to the next chamber." }],
    2: [{ who: "minerva", line: "The Capybara's looking a little more hopeful. Keep going." }],
    3: [{ who: "minerva", line: "You're starting to think like a search engineer. I like it." }],
    4: [{ who: "minerva", line: "Almost there. One more chamber. Focus." }],
  },
};

window.MISSION = MISSION;

// Custom maze generators the mission needs
window.PRESETS.trap = {
  label: "Heuristic Trap",
  run: (size) => {
    const grid = window.makeEmpty(size);
    const start = [Math.floor(size / 2), 1];
    const goal = [Math.floor(size / 2), size - 2];
    // Build a wall that tempts Greedy to go straight, then blocks it.
    const midR = Math.floor(size / 2);
    // Vertical wall about 60% across, with the ONLY opening far from the straight-line path
    const wallC = Math.floor(size * 0.6);
    for (let r = 1; r < size - 1; r++) grid[r][wallC] = { type: "wall", weight: 1 };
    // Opening near the top corner — forces detour
    grid[1][wallC] = { type: "empty", weight: 1 };
    // Pocket walls that tempt greedy toward the middle-then-dead-end
    for (let r = midR - 2; r <= midR + 2; r++) {
      if (r >= 0 && r < size) grid[r][wallC + 2] = { type: "wall", weight: 1 };
    }
    grid[midR - 3][wallC + 2] = { type: "empty", weight: 1 };
    return { grid, start, goal };
  },
};

window.PRESETS.final = {
  label: "The Capybara's Chamber",
  run: (size) => {
    const grid = window.makeEmpty(size);
    // Multi-chamber: central chamber walls with two openings, scattered weighted terrain
    const mid = Math.floor(size / 2);
    // Outer walls (partial)
    for (let r = 3; r < size - 3; r++) {
      grid[r][Math.floor(size * 0.35)] = { type: "wall", weight: 1 };
      grid[r][Math.floor(size * 0.65)] = { type: "wall", weight: 1 };
    }
    grid[mid][Math.floor(size * 0.35)] = { type: "empty", weight: 1 };
    grid[2][Math.floor(size * 0.65)] = { type: "empty", weight: 1 };
    grid[size - 3][Math.floor(size * 0.65)] = { type: "empty", weight: 1 };
    // Weighted swamps
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = Math.hypot(r - mid, c - mid);
        if (c > Math.floor(size * 0.35) && c < Math.floor(size * 0.65) && d < size * 0.3) {
          grid[r][c] = { type: "weight", weight: 3 };
        }
      }
    }
    // lava patch
    for (let r = mid - 2; r <= mid + 2; r++) {
      for (let c = mid - 2; c <= mid + 2; c++) {
        if (r >= 0 && c >= 0 && r < size && c < size && grid[r][c].type !== "wall") {
          grid[r][c] = { type: "weight", weight: 5 };
        }
      }
    }
    const start = [1, 1];
    const goal = [size - 2, size - 2];
    grid[start[0]][start[1]] = { type: "empty", weight: 1 };
    grid[goal[0]][goal[1]] = { type: "empty", weight: 1 };
    return { grid, start, goal };
  },
};
