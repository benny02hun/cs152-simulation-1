// Main application for the Search Protocol Analyzer.
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ————— helpers —————

function clone(gridState) {
  return {
    grid: gridState.grid.map(row => row.map(c => ({ ...c }))),
    start: [...gridState.start],
    goal: [...gridState.goal],
  };
}

function cloneGrid(grid) {
  return grid.map(row => row.map(c => ({ ...c })));
}

function keyRC(r, c) { return r + "," + c; }

// Rolling digit counter
function Counter({ value, digits = 4, hue = 200 }) {
  const str = String(value).padStart(digits, " ");
  return (
    <span className="counter" style={{ color: `hsl(${hue}, 100%, 70%)`, textShadow: `0 0 8px hsla(${hue},100%,60%,0.6)` }}>
      {str.split("").map((d, i) => (
        <span key={i} style={{ display: "inline-block", width: "0.62em", textAlign: "center" }}>
          {d === " " ? "0" : d}
        </span>
      ))}
    </span>
  );
}

// HUD panel wrapper
function HudPanel({ title, right, children, className = "", style = {} }) {
  return (
    <div className={"hud-panel " + className} style={style}>
      {title && (
        <div className="hud-header">
          <div className="hud-title">{title}</div>
          <div className="hud-right">{right}</div>
        </div>
      )}
      <div className="hud-body">{children}</div>
    </div>
  );
}

// ————— App —————

function App() {
  const [size, setSize] = useState(25);
  const [gridState, setGridState] = useState(() => window.PRESETS.recursive.run(25));
  const [selected, setSelected] = useState(["BFS", "ASTAR"]);
  const [heuristic, setHeuristic] = useState("manhattan");
  const [tool, setTool] = useState("wall"); // wall | weight3 | weight5 | erase | start | goal
  const [runs, setRuns] = useState({}); // { algoName: snapshots[] }
  const [step, setStep] = useState(0);
  const [maxSteps, setMaxSteps] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [presetKey, setPresetKey] = useState("recursive");
  const [whyOpen, setWhyOpen] = useState(false);
  const [hoverAlgo, setHoverAlgo] = useState(null);

  const dragRef = useRef({ mode: null, active: false });

  // Animation ticker
  useEffect(() => {
    let raf;
    const loop = () => {
      setTick(t => t + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Play ticker
  useEffect(() => {
    if (!playing) return;
    const interval = Math.max(16, 200 / speed);
    const id = setInterval(() => {
      setStep(s => {
        if (s >= maxSteps) { setPlaying(false); return s; }
        return s + 1;
      });
    }, interval);
    return () => clearInterval(id);
  }, [playing, speed, maxSteps]);

  // Recompute runs whenever gridState / selected / heuristic change
  useEffect(() => {
    const newRuns = {};
    let longest = 0;
    for (const name of selected) {
      const algo = window.ALGORITHMS[name];
      if (!algo) continue;
      const snaps = algo.needsHeuristic
        ? algo.run(gridState.grid, gridState.start, gridState.goal, heuristic)
        : algo.run(gridState.grid, gridState.start, gridState.goal);
      newRuns[name] = snaps;
      if (snaps.length > longest) longest = snaps.length;
    }
    setRuns(newRuns);
    setMaxSteps(Math.max(0, longest - 1));
    setStep(0);
    setPlaying(false);
  }, [gridState, selected, heuristic]);

  const handleCellInteract = useCallback((r, c, phase) => {
    if (phase === "up") {
      dragRef.current = { mode: null, active: false };
      return;
    }
    setGridState(prev => {
      const next = clone(prev);
      if (phase === "down") {
        // Decide mode: if clicking start or goal, drag it; else paint current tool.
        if (prev.start[0] === r && prev.start[1] === c) {
          dragRef.current = { mode: "start", active: true };
          return prev;
        }
        if (prev.goal[0] === r && prev.goal[1] === c) {
          dragRef.current = { mode: "goal", active: true };
          return prev;
        }
        dragRef.current = { mode: "paint", active: true };
      }
      if (dragRef.current.mode === "start") {
        if (next.grid[r][c].type === "wall") return prev;
        if (prev.goal[0] === r && prev.goal[1] === c) return prev;
        next.start = [r, c];
        return next;
      }
      if (dragRef.current.mode === "goal") {
        if (next.grid[r][c].type === "wall") return prev;
        if (prev.start[0] === r && prev.start[1] === c) return prev;
        next.goal = [r, c];
        return next;
      }
      if (dragRef.current.mode === "paint") {
        if (prev.start[0] === r && prev.start[1] === c) return prev;
        if (prev.goal[0] === r && prev.goal[1] === c) return prev;
        if (tool === "wall") next.grid[r][c] = { type: "wall", weight: 1 };
        else if (tool === "erase") next.grid[r][c] = { type: "empty", weight: 1 };
        else if (tool === "weight3") next.grid[r][c] = { type: "weight", weight: 3 };
        else if (tool === "weight5") next.grid[r][c] = { type: "weight", weight: 5 };
        return next;
      }
      return prev;
    });
  }, [tool]);

  const loadPreset = (key) => {
    setPresetKey(key);
    const next = window.PRESETS[key].run(size);
    setGridState(next);
  };

  const changeSize = (newSize) => {
    setSize(newSize);
    setGridState(window.PRESETS[presetKey].run(newSize));
  };

  const clearBoard = () => {
    const grid = window.makeEmpty(size);
    setGridState({ grid, start: [Math.floor(size / 2), 2], goal: [Math.floor(size / 2), size - 3] });
  };

  const toggleAlgo = (name) => {
    setSelected(prev => {
      if (prev.includes(name)) {
        if (prev.length === 1) return prev;
        return prev.filter(n => n !== name);
      }
      if (prev.length >= 4) return prev;
      return [...prev, name];
    });
  };

  // Optimal cost = minimum over all selected snapshot-paths' costs (for "Optimal?" badge)
  const optimalCost = useMemo(() => {
    let best = Infinity;
    for (const name of selected) {
      const snaps = runs[name];
      if (!snaps || !snaps.length) continue;
      const last = snaps[snaps.length - 1];
      if (last.success && last.cost < best) best = last.cost;
    }
    return best === Infinity ? null : best;
  }, [runs, selected]);

  const allDone = useMemo(() => step >= maxSteps && maxSteps > 0, [step, maxSteps]);

  // ————— render —————

  return (
    <div className="app-root">
      <div className="bg-grid" />
      <div className="bg-stars" />
      <div className="bg-noise" />

      <TopBar
        presetKey={presetKey}
        onPreset={loadPreset}
        size={size}
        onSize={changeSize}
        onClear={clearBoard}
      />

      <div className="main-area">
        <Sidebar
          selected={selected}
          onToggle={toggleAlgo}
          heuristic={heuristic}
          onHeuristic={setHeuristic}
          tool={tool}
          onTool={setTool}
          hoverAlgo={hoverAlgo}
          onHoverAlgo={setHoverAlgo}
        />

        <div className="panels-area">
          <div
            className="panels-grid"
            data-count={selected.length}
          >
            {selected.map((name, i) => (
              <AlgoPanel
                key={name}
                algoName={name}
                snapshots={runs[name]}
                step={step}
                gridState={gridState}
                interactive={i === 0}
                onCellInteract={i === 0 ? handleCellInteract : null}
                tick={tick}
                optimalCost={optimalCost}
                heuristic={heuristic}
              />
            ))}
          </div>

          {whyOpen && (
            <WhyPanel
              selected={selected}
              runs={runs}
              gridState={gridState}
              heuristic={heuristic}
              onClose={() => setWhyOpen(false)}
            />
          )}
        </div>
      </div>

      <BottomBar
        playing={playing}
        onPlay={() => {
          if (step >= maxSteps) setStep(0);
          setPlaying(p => !p);
        }}
        onStep={(d) => { setPlaying(false); setStep(s => Math.max(0, Math.min(maxSteps, s + d))); }}
        onReset={() => { setPlaying(false); setStep(0); }}
        onScrub={(s) => { setPlaying(false); setStep(s); }}
        speed={speed}
        onSpeed={setSpeed}
        step={step}
        maxSteps={maxSteps}
        allDone={allDone}
        onWhy={() => setWhyOpen(w => !w)}
        whyOpen={whyOpen}
      />
    </div>
  );
}

// ————— Top Bar —————

function TopBar({ presetKey, onPreset, size, onSize, onClear }) {
  return (
    <div className="top-bar">
      <div className="top-left">
        <div className="logo-mark">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path d="M3 12h6l2-6 2 12 2-6h6" stroke="#00f0ff" strokeWidth="1.5" fill="none" strokeLinecap="square" />
          </svg>
        </div>
        <div>
          <div className="logo-line">CS152 <span className="sep">//</span> SEARCH PROTOCOL ANALYZER</div>
          <div className="logo-sub">v1.0 · comparative pathfinding runtime</div>
        </div>
      </div>

      <div className="top-right">
        <div className="control-group">
          <div className="control-label">PRESET</div>
          <select value={presetKey} onChange={(e) => onPreset(e.target.value)} className="hud-select">
            {Object.entries(window.PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">SIZE · {size}×{size}</div>
          <input
            type="range"
            min="10"
            max="40"
            step="1"
            value={size}
            onChange={(e) => onSize(parseInt(e.target.value))}
            className="hud-range"
          />
        </div>

        <button className="hud-btn danger" onClick={onClear}>
          <span className="btn-dot" /> CLEAR BOARD
        </button>
      </div>
    </div>
  );
}

// ————— Sidebar —————

function Sidebar({ selected, onToggle, heuristic, onHeuristic, tool, onTool, hoverAlgo, onHoverAlgo }) {
  const algos = Object.values(window.ALGORITHMS);
  const needsHeuristic = selected.some(n => window.ALGORITHMS[n].needsHeuristic);

  return (
    <aside className="sidebar">
      <HudPanel title="ALGORITHMS" right={<span className="count-badge">{selected.length}/4</span>}>
        <div className="algo-list">
          {algos.map(a => {
            const on = selected.includes(a.name);
            const disabled = !on && selected.length >= 4;
            return (
              <div
                key={a.name}
                className={"algo-row" + (on ? " on" : "") + (disabled ? " disabled" : "")}
                onClick={() => !disabled && onToggle(a.name)}
                onMouseEnter={() => onHoverAlgo(a.name)}
                onMouseLeave={() => onHoverAlgo(null)}
                style={{ "--algo-hue": a.color.hue }}
              >
                <div className="algo-check">
                  <div className="algo-check-dot" />
                </div>
                <div className="algo-meta">
                  <div className="algo-name">{a.label}</div>
                  <div className="algo-sub">
                    <span className={"chip " + (a.complete ? "chip-ok" : "chip-warn")}>
                      {a.complete ? "complete" : "incomplete"}
                    </span>
                    <span className={"chip " + (a.optimal === "always" || a.optimal === "with admissible h" || a.optimal === "unit costs" ? "chip-ok" : "chip-warn")}>
                      {a.optimal === "always" ? "optimal" : a.optimal === "never" ? "not optimal" : "optimal*"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {hoverAlgo && (
          <div className="tooltip-card">
            <div className="tip-name">{window.ALGORITHMS[hoverAlgo].label}</div>
            <div className="tip-body">{window.ALGORITHMS[hoverAlgo].blurb}</div>
            <div className="tip-stats">
              <div><span>time</span><code>{window.ALGORITHMS[hoverAlgo].timeComplexity}</code></div>
              <div><span>space</span><code>{window.ALGORITHMS[hoverAlgo].spaceComplexity}</code></div>
              <div><span>optimal</span><code>{window.ALGORITHMS[hoverAlgo].optimal}</code></div>
            </div>
          </div>
        )}
      </HudPanel>

      <HudPanel
        title="HEURISTIC"
        right={
          <span className={"adm-dot " + (heuristic === "manhattan" || heuristic === "euclidean" || heuristic === "zero" ? "ok" : "warn")}>
            {heuristic === "chebyshev" ? "⚠ non-admissible for 4-conn" : "✓ admissible"}
          </span>
        }
      >
        <div className={"heur-list" + (needsHeuristic ? "" : " dim")}>
          {[
            { k: "manhattan", label: "Manhattan", note: "|Δr| + |Δc|" },
            { k: "euclidean", label: "Euclidean", note: "√(Δr² + Δc²)" },
            { k: "chebyshev", label: "Chebyshev", note: "max(|Δr|,|Δc|)" },
            { k: "zero", label: "Zero", note: "A* → UCS" },
          ].map(h => (
            <div
              key={h.k}
              className={"heur-row" + (heuristic === h.k ? " on" : "")}
              onClick={() => onHeuristic(h.k)}
            >
              <div className="heur-label">{h.label}</div>
              <div className="heur-note">{h.note}</div>
            </div>
          ))}
        </div>
        {!needsHeuristic && (
          <div className="hint-line">Select Greedy or A* to apply.</div>
        )}
      </HudPanel>

      <HudPanel title="TERRAIN PAINT">
        <div className="tool-grid">
          <ToolBtn active={tool === "wall"} onClick={() => onTool("wall")} glyph="▓" label="WALL" hue={0} />
          <ToolBtn active={tool === "weight3"} onClick={() => onTool("weight3")} glyph="3×" label="COST 3" hue={40} />
          <ToolBtn active={tool === "weight5"} onClick={() => onTool("weight5")} glyph="5×" label="COST 5" hue={20} />
          <ToolBtn active={tool === "erase"} onClick={() => onTool("erase")} glyph="◌" label="ERASE" hue={200} />
        </div>
        <div className="hint-line">Click &amp; drag on any grid. Drag <b>S</b>/<b>G</b> to reposition.</div>
      </HudPanel>
    </aside>
  );
}

function ToolBtn({ active, onClick, glyph, label, hue }) {
  return (
    <button className={"tool-btn" + (active ? " on" : "")} onClick={onClick} style={{ "--tool-hue": hue }}>
      <div className="tool-glyph">{glyph}</div>
      <div className="tool-label">{label}</div>
    </button>
  );
}

// ————— Algo Panel —————

function AlgoPanel({ algoName, snapshots, step, gridState, interactive, onCellInteract, tick, optimalCost, heuristic }) {
  const algo = window.ALGORITHMS[algoName];
  const snap = snapshots && snapshots[Math.min(step, snapshots.length - 1)];
  const final = snapshots && snapshots[snapshots.length - 1];
  const hue = algo.color.hue;

  const isOptimal = final && final.success && optimalCost != null && final.cost === optimalCost;
  const finished = snap && snap.done;

  return (
    <div className="algo-panel" style={{ "--panel-hue": hue }}>
      <div className="algo-panel-header">
        <div className="algo-panel-name">
          <span className="algo-dot" />
          <span>{algo.label}</span>
          <span className="algo-code">{algo.name}</span>
        </div>
        <div className="algo-panel-status">
          {finished ? (final.success ? (
            <span className="status-ok">GOAL REACHED</span>
          ) : (
            <span className="status-fail">NO PATH</span>
          )) : (
            snap && snap.current ? <span className="status-run">EXPANDING…</span> : <span className="status-idle">READY</span>
          )}
        </div>
      </div>

      <div className="algo-canvas-wrap">
        <GridCanvas
          gridState={gridState}
          snapshot={snap}
          algo={algo}
          interactive={interactive}
          onCellInteract={onCellInteract}
          tick={tick}
        />
      </div>

      <div className="algo-metrics">
        <Metric label="EXPANDED" value={snap ? snap.exploredSet.size : 0} hue={hue} />
        <Metric label="FRONTIER" value={snap ? snap.frontierSize : 0} hue={hue} />
        <Metric
          label="PATH LEN"
          value={final && final.success ? final.path.length - 1 : "—"}
          hue={hue}
        />
        <Metric
          label="PATH COST"
          value={final && final.success ? final.cost : "—"}
          hue={hue}
        />
        <div className={"optimal-badge " + (final && final.success ? (isOptimal ? "yes" : "no") : "pending")}>
          <span className="opt-icon">{final && final.success ? (isOptimal ? "✓" : "✕") : "…"}</span>
          <span className="opt-label">{final && final.success ? (isOptimal ? "OPTIMAL" : "SUB-OPT") : "PENDING"}</span>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, hue }) {
  const numeric = typeof value === "number";
  return (
    <div className="metric">
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {numeric ? <Counter value={value} digits={4} hue={hue} /> : <span className="metric-none">{value}</span>}
      </div>
    </div>
  );
}

// ————— Bottom Bar —————

function BottomBar({ playing, onPlay, onStep, onReset, onScrub, speed, onSpeed, step, maxSteps, allDone, onWhy, whyOpen }) {
  const speeds = [0.25, 0.5, 1, 2, 4, 8];
  return (
    <div className="bottom-bar">
      <div className="playback">
        <button className="pb-btn" onClick={() => onStep(-10)} title="Back 10">
          <Icon kind="rewind" />
        </button>
        <button className="pb-btn" onClick={() => onStep(-1)} title="Step Back">
          <Icon kind="stepBack" />
        </button>
        <button className="pb-btn play" onClick={onPlay} title={playing ? "Pause" : "Play"}>
          <Icon kind={playing ? "pause" : "play"} />
        </button>
        <button className="pb-btn" onClick={() => onStep(1)} title="Step Forward">
          <Icon kind="stepFwd" />
        </button>
        <button className="pb-btn" onClick={() => onStep(10)} title="Fwd 10">
          <Icon kind="fwd" />
        </button>
        <button className="pb-btn ghost" onClick={onReset} title="Reset">
          <Icon kind="reset" />
        </button>
      </div>

      <div className="scrubber">
        <div className="step-read">STEP <b>{String(step).padStart(4, "0")}</b> / {String(maxSteps).padStart(4, "0")}</div>
        <input
          type="range"
          className="scrub"
          min="0"
          max={maxSteps}
          value={step}
          onChange={(e) => onScrub(parseInt(e.target.value))}
        />
        <div className="scrub-progress" style={{ width: `${maxSteps ? (step / maxSteps) * 100 : 0}%` }} />
      </div>

      <div className="speed-ctrl">
        <div className="speed-label">SPEED</div>
        <div className="speed-chips">
          {speeds.map(s => (
            <button
              key={s}
              className={"speed-chip" + (speed === s ? " on" : "")}
              onClick={() => onSpeed(s)}
            >{s}×</button>
          ))}
        </div>
      </div>

      <button className={"hud-btn why-btn" + (whyOpen ? " on" : "") + (allDone ? " pulse" : "")} onClick={onWhy}>
        <span className="btn-dot" /> WHY?
      </button>
    </div>
  );
}

function Icon({ kind }) {
  const s = { width: 16, height: 16, fill: "currentColor" };
  switch (kind) {
    case "play": return <svg viewBox="0 0 24 24" {...s}><path d="M6 4l14 8-14 8z"/></svg>;
    case "pause": return <svg viewBox="0 0 24 24" {...s}><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>;
    case "stepFwd": return <svg viewBox="0 0 24 24" {...s}><path d="M6 4l10 8-10 8z"/><rect x="17" y="4" width="2" height="16"/></svg>;
    case "stepBack": return <svg viewBox="0 0 24 24" {...s}><path d="M18 4L8 12l10 8z"/><rect x="5" y="4" width="2" height="16"/></svg>;
    case "fwd": return <svg viewBox="0 0 24 24" {...s}><path d="M4 4l8 8-8 8z M12 4l8 8-8 8z"/></svg>;
    case "rewind": return <svg viewBox="0 0 24 24" {...s}><path d="M20 4l-8 8 8 8z M12 4l-8 8 8 8z"/></svg>;
    case "reset": return <svg viewBox="0 0 24 24" {...s} fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 3-6.7" strokeLinecap="round"/><path d="M3 3v6h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
    default: return null;
  }
}

// ————— Why panel —————

function WhyPanel({ selected, runs, gridState, heuristic, onClose }) {
  const rows = selected.map(name => {
    const algo = window.ALGORITHMS[name];
    const snaps = runs[name];
    if (!snaps || !snaps.length) return null;
    const last = snaps[snaps.length - 1];
    return {
      name,
      label: algo.label,
      hue: algo.color.hue,
      expanded: last.exploredSet.size,
      success: last.success,
      cost: last.success ? last.cost : null,
      pathLen: last.success ? last.path.length - 1 : null,
      steps: snaps.length - 1,
    };
  }).filter(Boolean);

  const minCost = Math.min(...rows.filter(r => r.success).map(r => r.cost).concat(Infinity));
  const fewestExpanded = rows.reduce((a, b) => (a && a.expanded < b.expanded ? a : b), null);

  const reasons = rows.map(r => {
    const algo = window.ALGORITHMS[r.name];
    if (!r.success) {
      return `${r.label} failed to reach the goal — likely blocked by walls or the search terminated without a solution.`;
    }
    if (r.name === "BFS") return `${r.label} expanded ${r.expanded} nodes in concentric rings. It's guaranteed optimal on unit-cost grids but ignores the goal's location, so it wastes work on weighted maps.`;
    if (r.name === "DFS") return `${r.label} expanded ${r.expanded} nodes by diving deep along a single path. Its path cost (${r.cost}) is ${r.cost === minCost ? "coincidentally optimal here" : "longer than optimal"} — DFS gives no guarantees.`;
    if (r.name === "UCS") return `${r.label} expanded ${r.expanded} cheapest-first and returned cost ${r.cost}. It ignores heuristics, so it explores in all cheap directions equally.`;
    if (r.name === "GREEDY") return `${r.label} expanded only ${r.expanded} nodes by always moving toward the goal. Cost ${r.cost} — fast but ${r.cost === minCost ? "got lucky and found optimal here" : "not optimal"}.`;
    if (r.name === "ASTAR") return `${r.label} expanded ${r.expanded} using f = g + h with the ${heuristic} heuristic. It found cost ${r.cost}${r.cost === minCost ? ", the optimum" : ""}. If h is admissible, A* is optimal — and typically expands far fewer nodes than UCS.`;
    return "";
  });

  return (
    <div className="why-panel">
      <div className="hud-header">
        <div className="hud-title">POST-MORTEM · WHY DID IT RACE THIS WAY?</div>
        <button className="why-close" onClick={onClose}>×</button>
      </div>
      <div className="hud-body">
        <div className="why-table">
          {rows.map(r => (
            <div key={r.name} className="why-row" style={{ "--row-hue": r.hue }}>
              <div className="why-label">{r.label}</div>
              <div className="why-stat"><span>expanded</span><b>{r.expanded}</b></div>
              <div className="why-stat"><span>cost</span><b>{r.cost ?? "—"}</b></div>
              <div className="why-stat"><span>path</span><b>{r.pathLen ?? "—"}</b></div>
              <div className={"why-badge " + (r.cost === minCost ? "ok" : "warn")}>
                {r.cost === minCost ? "OPTIMAL" : r.success ? "SUB-OPT" : "FAILED"}
              </div>
            </div>
          ))}
        </div>
        <div className="why-reasons">
          {reasons.map((t, i) => (
            <div key={i} className="why-reason">
              <span className="why-bullet" style={{ background: `hsl(${rows[i].hue}, 100%, 65%)` }} />
              {t}
            </div>
          ))}
        </div>
        {fewestExpanded && (
          <div className="why-takeaway">
            <span className="tk-label">TAKEAWAY</span>
            <span className="tk-text">
              <b>{fewestExpanded.label}</b> was most efficient on this map — {fewestExpanded.expanded} expansions vs up to {Math.max(...rows.map(r => r.expanded))}. {minCost < Infinity ? `Optimal cost on this map is ${minCost}.` : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// mount
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
