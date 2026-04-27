// Mission-driven version of the Search Protocol Analyzer.
// Wraps the simulator in a Minerva-guided rescue narrative.

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ————— localStorage progress —————

const STORAGE_KEY = "cs152_capybara_rescue_v1";
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}
function saveProgress(p) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch {}
}

// ————— Dialogue box with typewriter —————

function Typewriter({ text, onDone, speed = 24 }) {
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setIdx(0); setDone(false);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setIdx(i);
      if (i >= text.length) {
        clearInterval(id);
        setDone(true);
        if (onDone) onDone();
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <span className="typewriter">
      {text.slice(0, idx)}
      {!done && <span className="type-caret">▊</span>}
    </span>
  );
}

function DialogueBox({ lines, onComplete, minervaSrc, compact }) {
  const [i, setI] = useState(0);
  const [lineDone, setLineDone] = useState(false);
  const line = lines[i];

  const next = () => {
    if (!lineDone) {
      setLineDone(true); // skip to end of current line
      return;
    }
    if (i < lines.length - 1) {
      setI(i + 1);
      setLineDone(false);
    } else {
      onComplete();
    }
  };

  return (
    <div className={"dialogue-box" + (compact ? " compact" : "")}>
      <div className="dialogue-portrait">
        <div className="holo-frame">
          <img src={minervaSrc} alt="Minerva" />
          <div className="holo-scanlines" />
          <div className="holo-flicker" />
        </div>
        <div className="portrait-base">
          <div className="base-glow" />
          <div className="base-caption">MINERVA · AI·STRAT</div>
        </div>
      </div>
      <div className="dialogue-content">
        <div className="dialogue-header">
          <span className="dialogue-name">MINERVA</span>
          <span className="dialogue-meta">TRANSMISSION · CH 7 · ENCRYPTED</span>
        </div>
        <div className="dialogue-line" onClick={next}>
          {lineDone ? (
            <span className="typewriter">{line.line}</span>
          ) : (
            <Typewriter
              key={i}
              text={line.line}
              onDone={() => setLineDone(true)}
            />
          )}
        </div>
        <div className="dialogue-controls">
          <span className="dialogue-idx">{i + 1} / {lines.length}</span>
          <button className="hud-btn sm" onClick={next}>
            {lineDone ? (i === lines.length - 1 ? "CONTINUE ▸" : "NEXT ▸") : "SKIP ▸"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ————— Intro cinematic —————

function IntroScreen({ onStart, onSkip, onBriefing, minervaSrc }) {
  const [phase, setPhase] = useState("boot"); // boot -> alert -> dialogue
  useEffect(() => {
    const t1 = setTimeout(() => setPhase("alert"), 900);
    const t2 = setTimeout(() => setPhase("dialogue"), 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="intro-root">
      <button className="skip-btn" onClick={onSkip}>SKIP INTRO ▸▸</button>
      {phase === "boot" && (
        <div className="boot-screen">
          <div className="boot-lines">
            <div>[ SYSTEM BOOT ]</div>
            <div>· comms.channel7 ... online</div>
            <div>· crypto.handshake ... ok</div>
            <div>· awaiting transmission ...</div>
          </div>
          <div className="waveform">
            {Array.from({ length: 48 }).map((_, i) => (
              <span key={i} style={{ animationDelay: `${i * 30}ms` }} />
            ))}
          </div>
        </div>
      )}
      {phase === "alert" && (
        <div className="alert-screen">
          <div className="alert-border" />
          <div className="alert-center">
            <div className="alert-head">INCOMING TRANSMISSION</div>
            <div className="alert-sub">PRIORITY · GOLD · ENCRYPTED</div>
            <div className="alert-coords">
              <span>LAT 04.7129°</span><span>LON −73.1402°</span><span>Δt 00:00:02</span>
            </div>
          </div>
        </div>
      )}
      {phase === "dialogue" && (
        <div className="intro-dialogue-stage">
          <div className="intro-letterbox top" />
          <div className="intro-letterbox bottom" />
          <DialogueBox
            lines={window.MISSION.intro}
            minervaSrc={minervaSrc}
            onComplete={onStart}
          />
          <div className="intro-cta">
            <button className="hud-btn primary lg" onClick={onStart}>
              <span className="btn-dot" /> INITIATE RESCUE
            </button>
            <button className="hud-btn lg" onClick={onBriefing}>
              I NEED A BRIEFING
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ————— Top HUD —————

function TopHud({ health, level, wisdom, onSandbox, onRestart, sandbox, capybaraSrc }) {
  return (
    <div className="top-hud">
      <div className="hud-left">
        <div className="logo-mini">
          <div className="logo-chip">CS152</div>
          <div className="logo-sub-mini">CAPYBARA RESCUE</div>
        </div>
      </div>
      <div className="hud-center">
        {!sandbox && (
          <>
            <div className="level-pill">
              <span className="lp-label">CHAMBER</span>
              <span className="lp-val">{level} / 5</span>
            </div>
            <div className="capy-meter">
              <div className="cm-avatar">
                <img src={capybaraSrc} alt="Capybara" />
              </div>
              <div className="cm-bar-wrap">
                <div className="cm-label">CAPYBARA VITALS · {health}%</div>
                <div className="cm-bar">
                  <div
                    className={"cm-fill " + (health > 60 ? "ok" : health > 30 ? "warn" : "crit")}
                    style={{ width: health + "%" }}
                  />
                  <div className="cm-ticks">
                    {Array.from({ length: 10 }).map((_, i) => <span key={i} />)}
                  </div>
                </div>
              </div>
            </div>
            <div className="wisdom-pill">
              <span className="wp-icon">◆</span>
              <span className="wp-val">{wisdom}</span>
              <span className="wp-label">WISDOM</span>
            </div>
          </>
        )}
      </div>
      <div className="hud-right">
        <button className="hud-btn sm" onClick={onSandbox}>
          {sandbox ? "◂ RESUME MISSION" : "FREE PLAY ▸"}
        </button>
        <button className="hud-btn sm ghost" onClick={onRestart}>RESTART</button>
      </div>
    </div>
  );
}

// ————— Simulator (simplified) —————
// This is the main grid+panels area. Fewer controls, mission-scoped by default.

function Simulator({ config, onGoalReached, fullControls = false }) {
  const [size, setSize] = useState(config.size);
  const [gridState, setGridState] = useState(() => window.PRESETS[config.preset].run(config.size));
  const [selected, setSelected] = useState(config.algos);
  const [heuristic, setHeuristic] = useState(config.heuristic);
  const [tool, setTool] = useState("wall");
  const [runs, setRuns] = useState({});
  const [step, setStep] = useState(0);
  const [maxSteps, setMaxSteps] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [tick, setTick] = useState(0);
  const [presetKey, setPresetKey] = useState(config.preset);
  const goalFiredRef = useRef(false);
  const dragRef = useRef({ mode: null, active: false });

  // Reset on config change
  useEffect(() => {
    setSize(config.size);
    setPresetKey(config.preset);
    setSelected(config.algos);
    setHeuristic(config.heuristic);
    setGridState(window.PRESETS[config.preset].run(config.size));
    setStep(0);
    setPlaying(false);
    goalFiredRef.current = false;
  }, [config.preset, config.size, config.algos.join(","), config.heuristic]);

  // Ticker
  useEffect(() => {
    let raf;
    const loop = () => { setTick(t => t + 1); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Play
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

  // Compute runs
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
    goalFiredRef.current = false;
  }, [gridState, selected, heuristic]);

  // Fire goalReached when all algos finished for first time
  useEffect(() => {
    if (goalFiredRef.current) return;
    if (step < maxSteps || maxSteps === 0) return;
    const anySuccess = selected.some(n => {
      const last = runs[n]?.[runs[n].length - 1];
      return last && last.success;
    });
    if (anySuccess && onGoalReached) {
      goalFiredRef.current = true;
      onGoalReached({ runs, selected });
    }
  }, [step, maxSteps, runs, selected, onGoalReached]);

  const handleCellInteract = useCallback((r, c, phase) => {
    if (phase === "up") { dragRef.current = { mode: null, active: false }; return; }
    setGridState(prev => {
      const next = { grid: prev.grid.map(row => row.map(c2 => ({ ...c2 }))), start: [...prev.start], goal: [...prev.goal] };
      if (phase === "down") {
        if (prev.start[0] === r && prev.start[1] === c) { dragRef.current = { mode: "start", active: true }; return prev; }
        if (prev.goal[0] === r && prev.goal[1] === c) { dragRef.current = { mode: "goal", active: true }; return prev; }
        dragRef.current = { mode: "paint", active: true };
      }
      if (dragRef.current.mode === "start") {
        if (next.grid[r][c].type === "wall") return prev;
        if (prev.goal[0] === r && prev.goal[1] === c) return prev;
        next.start = [r, c]; return next;
      }
      if (dragRef.current.mode === "goal") {
        if (next.grid[r][c].type === "wall") return prev;
        if (prev.start[0] === r && prev.start[1] === c) return prev;
        next.goal = [r, c]; return next;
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

  const optimalCost = useMemo(() => {
    let best = Infinity;
    for (const name of selected) {
      const snaps = runs[name];
      if (!snaps) continue;
      const last = snaps[snaps.length - 1];
      if (last && last.success && last.cost < best) best = last.cost;
    }
    return best === Infinity ? null : best;
  }, [runs, selected]);

  return (
    <div className={"simulator " + (fullControls ? "full" : "mission")}>
      <div className="sim-canvas-area">
        <div className="panels-grid" data-count={selected.length}>
          {selected.map((name, i) => (
            <AlgoPanel
              key={name}
              algoName={name}
              snapshots={runs[name]}
              step={step}
              gridState={gridState}
              interactive={fullControls && i === 0}
              onCellInteract={fullControls && i === 0 ? handleCellInteract : null}
              tick={tick}
              optimalCost={optimalCost}
            />
          ))}
        </div>
      </div>

      <div className="sim-controls">
        <div className="playback-compact">
          <button className="pb-btn" onClick={() => { setPlaying(false); setStep(0); }}>
            <Icon kind="reset" />
          </button>
          <button className="pb-btn" onClick={() => { setPlaying(false); setStep(s => Math.max(0, s - 1)); }}>
            <Icon kind="stepBack" />
          </button>
          <button className="pb-btn play" onClick={() => {
            if (step >= maxSteps) setStep(0);
            setPlaying(p => !p);
          }}>
            <Icon kind={playing ? "pause" : "play"} />
          </button>
          <button className="pb-btn" onClick={() => { setPlaying(false); setStep(s => Math.min(maxSteps, s + 1)); }}>
            <Icon kind="stepFwd" />
          </button>
        </div>
        <div className="scrub-compact">
          <input
            type="range"
            className="scrub"
            min="0"
            max={maxSteps}
            value={step}
            onChange={(e) => { setPlaying(false); setStep(parseInt(e.target.value)); }}
          />
          <div className="scrub-read">STEP {String(step).padStart(4, "0")} / {String(maxSteps).padStart(4, "0")}</div>
        </div>
        <div className="speed-compact">
          {[1, 2, 4, 8].map(s => (
            <button key={s} className={"speed-chip" + (speed === s ? " on" : "")} onClick={() => setSpeed(s)}>{s}×</button>
          ))}
        </div>
      </div>

      {fullControls && (
        <div className="sandbox-row">
          <div className="sb-group">
            <label>PRESET</label>
            <select value={presetKey} onChange={(e) => { setPresetKey(e.target.value); setGridState(window.PRESETS[e.target.value].run(size)); }} className="hud-select">
              {Object.entries(window.PRESETS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div className="sb-group">
            <label>SIZE · {size}</label>
            <input type="range" min="10" max="40" value={size} onChange={(e) => { const s = parseInt(e.target.value); setSize(s); setGridState(window.PRESETS[presetKey].run(s)); }} className="hud-range" />
          </div>
          <div className="sb-group">
            <label>ALGORITHMS</label>
            <div className="algo-chips">
              {Object.values(window.ALGORITHMS).map(a => (
                <button
                  key={a.name}
                  className={"algo-chip" + (selected.includes(a.name) ? " on" : "")}
                  style={{ "--algo-hue": a.color.hue }}
                  onClick={() => {
                    setSelected(prev => {
                      if (prev.includes(a.name)) return prev.length > 1 ? prev.filter(n => n !== a.name) : prev;
                      return prev.length < 4 ? [...prev, a.name] : prev;
                    });
                  }}
                >{a.name}</button>
              ))}
            </div>
          </div>
          <div className="sb-group">
            <label>HEURISTIC</label>
            <select value={heuristic} onChange={(e) => setHeuristic(e.target.value)} className="hud-select">
              <option value="manhattan">Manhattan</option>
              <option value="euclidean">Euclidean</option>
              <option value="chebyshev">Chebyshev</option>
              <option value="zero">Zero</option>
            </select>
          </div>
          <div className="sb-group">
            <label>PAINT</label>
            <div className="tool-chips">
              {[{ k: "wall", g: "▓" }, { k: "weight3", g: "3×" }, { k: "weight5", g: "5×" }, { k: "erase", g: "◌" }].map(t => (
                <button key={t.k} className={"tool-chip" + (tool === t.k ? " on" : "")} onClick={() => setTool(t.k)}>{t.g}</button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AlgoPanel({ algoName, snapshots, step, gridState, interactive, onCellInteract, tick, optimalCost }) {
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
        </div>
        <div className="algo-panel-status">
          {finished ? (final.success ? <span className="status-ok">PATH FOUND</span> : <span className="status-fail">NO PATH</span>)
            : snap && snap.current ? <span className="status-run">EXPANDING…</span> : <span className="status-idle">READY</span>}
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
      <div className="algo-metrics-simple">
        <div className="ms">
          <span className="ms-label">EXPANDED</span>
          <span className="ms-val" style={{ color: `hsl(${hue},100%,72%)` }}>{snap ? snap.exploredSet.size : 0}</span>
        </div>
        <div className="ms">
          <span className="ms-label">FRONTIER</span>
          <span className="ms-val" style={{ color: `hsl(${hue},100%,72%)` }}>{snap ? snap.frontierSize : 0}</span>
        </div>
        <div className="ms">
          <span className="ms-label">COST</span>
          <span className="ms-val" style={{ color: `hsl(${hue},100%,72%)` }}>{final && final.success ? final.cost : "—"}</span>
        </div>
        <div className={"opt-badge " + (final && final.success ? (isOptimal ? "yes" : "no") : "pending")}>
          {final && final.success ? (isOptimal ? "✓ OPTIMAL" : "✕ SUB-OPT") : "…"}
        </div>
      </div>
    </div>
  );
}

function Icon({ kind }) {
  const s = { width: 14, height: 14, fill: "currentColor" };
  switch (kind) {
    case "play": return <svg viewBox="0 0 24 24" {...s}><path d="M6 4l14 8-14 8z"/></svg>;
    case "pause": return <svg viewBox="0 0 24 24" {...s}><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>;
    case "stepFwd": return <svg viewBox="0 0 24 24" {...s}><path d="M6 4l10 8-10 8z"/><rect x="17" y="4" width="2" height="16"/></svg>;
    case "stepBack": return <svg viewBox="0 0 24 24" {...s}><path d="M18 4L8 12l10 8z"/><rect x="5" y="4" width="2" height="16"/></svg>;
    case "reset": return <svg viewBox="0 0 24 24" {...s} fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 3-6.7" strokeLinecap="round"/><path d="M3 3v6h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
    default: return null;
  }
}

// ————— Quiz —————

function Quiz({ quiz, onAnswer, minervaSrc }) {
  const [chosen, setChosen] = useState(null);
  const [reveal, setReveal] = useState(false);
  const [scenarioPicks, setScenarioPicks] = useState({});
  const [activeScenario, setActiveScenario] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  if (quiz.kind === "multi") {
    const chosenOpt = quiz.options.find(o => o.id === chosen);
    return (
      <div className="quiz-panel">
        <div className="quiz-mini-portrait">
          <img src={minervaSrc} alt="Minerva" />
        </div>
        <div className="quiz-body">
          <div className="quiz-prompt">{quiz.prompt}</div>
          <div className="quiz-options">
            {quiz.options.map(o => (
              <button
                key={o.id}
                className={"quiz-opt" + (chosen === o.id ? " chosen" : "") + (reveal ? (chosenOpt && chosenOpt.correct ? (o.correct ? " correct" : " faded") : (chosen === o.id ? " incorrect" : "")) : "")}
                disabled={reveal}
                onClick={() => { setChosen(o.id); setReveal(true); }}
              >
                <span className="qo-letter">{o.id.toUpperCase()}</span>
                <span className="qo-text">{o.text}</span>
              </button>
            ))}
          </div>
          {reveal && chosenOpt && (
            <div className={"quiz-feedback " + (chosenOpt.correct ? "ok" : "warn")}>
              <span className="qf-name">MINERVA</span>
              <span className="qf-text">{chosenOpt.feedback}</span>
              <button className="hud-btn primary" onClick={() => {
                onAnswer(chosenOpt.correct);
                if (!chosenOpt.correct) { setChosen(null); setReveal(false); }
              }}>
                {chosenOpt.correct ? "PROCEED ▸" : "TRY AGAIN ▸"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (quiz.kind === "scenarios") {
    const assign = (scenId, algo) => {
      setScenarioPicks(prev => ({ ...prev, [scenId]: algo }));
      setActiveScenario(null);
    };
    const allAssigned = quiz.scenarios.every(s => scenarioPicks[s.id]);
    const submit = () => {
      const allCorrect = quiz.scenarios.every(s => scenarioPicks[s.id] === s.answer);
      setReveal(true);
      setSubmitted(true);
      onAnswer(allCorrect);
    };
    return (
      <div className="quiz-panel wide">
        <div className="quiz-mini-portrait">
          <img src={minervaSrc} alt="Minerva" />
        </div>
        <div className="quiz-body">
          <div className="quiz-prompt">{quiz.prompt}</div>
          <div className="scenarios-grid">
            {quiz.scenarios.map(s => {
              const pick = scenarioPicks[s.id];
              const allCorrectSoFar = quiz.scenarios.every(s2 => scenarioPicks[s2.id] === s2.answer);
              const correct = reveal && allCorrectSoFar && pick === s.answer;
              const wrong = reveal && pick && pick !== s.answer;
              return (
                <div key={s.id} className={"scen-row" + (correct ? " correct" : wrong ? " incorrect" : "")}>
                  <div className="scen-text">{s.text}</div>
                  <div className="scen-slot" onClick={() => setActiveScenario(s.id)}>
                    {pick ? <span className="scen-chip on">{pick}</span> : <span className="scen-chip">Choose ▾</span>}
                  </div>
                  {activeScenario === s.id && (
                    <div className="scen-menu">
                      {quiz.options.map(opt => (
                        <button key={opt} onClick={() => assign(s.id, opt)} className="scen-opt">{opt}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {reveal && submitted && !quiz.scenarios.every(s => scenarioPicks[s.id] === s.answer) ? (
            <button className="hud-btn primary lg" onClick={() => { setReveal(false); setSubmitted(false); setScenarioPicks({}); setActiveScenario(null); }}>
              TRY AGAIN ▸
            </button>
          ) : (
            <button className="hud-btn primary lg" disabled={!allAssigned || reveal} onClick={submit}>
              SUBMIT ASSIGNMENTS ▸
            </button>
          )}
        </div>
      </div>
    );
  }
  return null;
}

// ————— Cutscenes —————

function Cutscene({ imgSrc, caption, emotion = "hopeful", onDone, autoAdvance = 1600 }) {
  useEffect(() => {
    if (!autoAdvance) return;
    const t = setTimeout(onDone, autoAdvance);
    return () => clearTimeout(t);
  }, [autoAdvance, onDone]);
  return (
    <div className="cutscene-root" onClick={onDone}>
      <div className="cutscene-img-wrap">
        <img src={imgSrc} className={"cutscene-img emo-" + emotion} alt="" />
        <div className="cutscene-chains" />
      </div>
      <div className="cutscene-caption">{caption}</div>
    </div>
  );
}

// ————— Victory / Failure —————

function VictoryScreen({ stats, onReplay, minervaSrc, rescueSrc }) {
  const [phase, setPhase] = useState("intro"); // intro -> dialogue -> stats
  useEffect(() => {
    const t = setTimeout(() => setPhase("dialogue"), 1400);
    return () => clearTimeout(t);
  }, []);

  if (phase === "intro") {
    return (
      <div className="victory-root">
        <div className="victory-confetti">
          {Array.from({ length: 60 }).map((_, i) => (
            <span key={i} style={{ left: Math.random() * 100 + "%", animationDelay: Math.random() * 2 + "s", background: ["#ffd97a", "#ffb84a", "#00f0ff", "#ff00e5", "#39ff14"][i % 5] }} />
          ))}
        </div>
        <div className="victory-hero">
          <img src={rescueSrc} alt="Rescue" className="rescue-img" />
          <div className="rescue-glow" />
        </div>
        <div className="victory-title">CAPYBARA · RESCUED</div>
      </div>
    );
  }

  if (phase === "dialogue") {
    return (
      <div className="victory-root">
        <div className="victory-hero sml">
          <img src={rescueSrc} alt="Rescue" className="rescue-img" />
        </div>
        <DialogueBox
          lines={window.MISSION.victory}
          minervaSrc={minervaSrc}
          onComplete={() => setPhase("stats")}
        />
      </div>
    );
  }

  // stats
  const badges = [];
  if (stats.wisdom >= 50) badges.push("HEURISTIC WHISPERER");
  if (stats.firstTryLevels >= 3) badges.push("ADMISSIBILITY AUDITOR");
  if (stats.health >= 80) badges.push("OPTIMAL PATH PIONEER");
  if (stats.health === 100) badges.push("FLAWLESS RESCUE");
  if (!badges.length) badges.push("CAPYBARA'S FRIEND");

  return (
    <div className="victory-root">
      <div className="stats-card">
        <div className="stats-title">MISSION DEBRIEF</div>
        <div className="stats-grid">
          <div className="stat"><span>WISDOM EARNED</span><b>{stats.wisdom}</b></div>
          <div className="stat"><span>CAPYBARA HEALTH</span><b>{stats.health}%</b></div>
          <div className="stat"><span>LEVELS CLEARED FIRST TRY</span><b>{stats.firstTryLevels} / 5</b></div>
          <div className="stat"><span>TOTAL ATTEMPTS</span><b>{stats.attempts}</b></div>
        </div>
        <div className="badges-row">
          <div className="badges-label">BADGES EARNED</div>
          <div className="badges">
            {badges.map(b => <div key={b} className="badge">★ {b}</div>)}
          </div>
        </div>
        <div className="stats-actions">
          <button className="hud-btn primary lg" onClick={onReplay}>REPLAY MISSION ▸</button>
        </div>
      </div>
    </div>
  );
}

function FailureScreen({ onRetry, onReview, minervaSrc, capybaraSrc }) {
  return (
    <div className="failure-root">
      <div className="failure-img-wrap">
        <img src={capybaraSrc} alt="Capybara" className="fail-capy" />
        <div className="fail-overlay" />
      </div>
      <DialogueBox
        lines={window.MISSION.failure}
        minervaSrc={minervaSrc}
        onComplete={() => {}}
      />
      <div className="failure-actions">
        <button className="hud-btn primary lg" onClick={onRetry}>RETRY LEVEL ▸</button>
        <button className="hud-btn lg" onClick={onReview}>RESTART MISSION</button>
      </div>
    </div>
  );
}

// ————— Root App —————

function App() {
  const minervaSrc = "assets/minerva.png";
  const capybaraSrc = "assets/capybara.png";
  const rescueSrc = "assets/rescue.png";

  const saved = loadProgress();
  const [mode, setMode] = useState(saved ? saved.mode : "intro");
  // modes: intro, briefing, level, interlude, victory, failure, sandbox
  const [level, setLevel] = useState(saved ? saved.level : 0); // 0-indexed level 1 = index 0
  const [subPhase, setSubPhase] = useState("briefing"); // briefing -> sim -> quiz
  const [health, setHealth] = useState(saved ? saved.health : 100);
  const [wisdom, setWisdom] = useState(saved ? saved.wisdom : 0);
  const [attempts, setAttempts] = useState(saved ? saved.attempts : 0);
  const [firstTryLevels, setFirstTryLevels] = useState(saved ? saved.firstTryLevels : 0);
  const [levelHadMistake, setLevelHadMistake] = useState(false);
  const [simComplete, setSimComplete] = useState(false);

  // Persist
  useEffect(() => {
    saveProgress({ mode, level, health, wisdom, attempts, firstTryLevels });
  }, [mode, level, health, wisdom, attempts, firstTryLevels]);

  const currentLevel = window.MISSION.levels[level];

  const enterLevel = (idx) => {
    setLevel(idx);
    setSubPhase("briefing");
    setSimComplete(false);
    setLevelHadMistake(false);
    setMode("level");
  };

  const onQuizAnswer = (correct) => {
    if (correct) {
      setWisdom(w => w + (levelHadMistake ? 10 : 20));
      if (!levelHadMistake) setFirstTryLevels(n => n + 1);
      // Move on
      if (level >= window.MISSION.levels.length - 1) {
        setMode("victory");
      } else {
        setMode("interlude");
      }
    } else {
      setHealth(h => {
        const nh = Math.max(0, h - 20);
        if (nh <= 0) setMode("failure");
        return nh;
      });
      setLevelHadMistake(true);
      setAttempts(a => a + 1);
      // Stay on quiz; let them pick again after reading feedback. We reset by remounting the quiz.
      // The quiz feedback UI calls onAnswer on click of the feedback button — so when incorrect, advance back to simulation or retry.
      // For simplicity, we let them try again by not advancing the mode; the Quiz component will need a retry path.
    }
  };

  const restart = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMode("intro");
    setLevel(0);
    setHealth(100);
    setWisdom(0);
    setAttempts(0);
    setFirstTryLevels(0);
    setLevelHadMistake(false);
    setSimComplete(false);
  };

  return (
    <div className="app-root">
      <div className="bg-grid" />
      <div className="bg-stars" />
      <div className="bg-noise" />

      {mode !== "intro" && (
        <TopHud
          health={health}
          level={Math.min(level + 1, 5)}
          wisdom={wisdom}
          sandbox={mode === "sandbox"}
          onSandbox={() => setMode(mode === "sandbox" ? "level" : "sandbox")}
          onRestart={restart}
          capybaraSrc={capybaraSrc}
        />
      )}

      <div className="stage">
        {mode === "intro" && (
          <IntroScreen
            minervaSrc={minervaSrc}
            onStart={() => enterLevel(0)}
            onSkip={() => enterLevel(0)}
            onBriefing={() => setMode("briefing")}
          />
        )}

        {mode === "briefing" && (
          <div className="briefing-stage">
            <DialogueBox
              lines={window.MISSION.briefing}
              minervaSrc={minervaSrc}
              onComplete={() => enterLevel(0)}
            />
          </div>
        )}

        {mode === "level" && currentLevel && (
          <LevelStage
            level={currentLevel}
            subPhase={subPhase}
            setSubPhase={setSubPhase}
            minervaSrc={minervaSrc}
            capybaraSrc={capybaraSrc}
            onQuizAnswer={onQuizAnswer}
            simComplete={simComplete}
            setSimComplete={setSimComplete}
          />
        )}

        {mode === "interlude" && (
          <Cutscene
            imgSrc={capybaraSrc}
            emotion={level >= 3 ? "hopeful" : "scared"}
            caption={window.MISSION.interlude[level]?.[0]?.line || "Descending deeper..."}
            onDone={() => enterLevel(level + 1)}
            autoAdvance={2400}
          />
        )}

        {mode === "victory" && (
          <VictoryScreen
            stats={{ wisdom, health, firstTryLevels, attempts }}
            onReplay={restart}
            minervaSrc={minervaSrc}
            rescueSrc={rescueSrc}
          />
        )}

        {mode === "failure" && (
          <FailureScreen
            minervaSrc={minervaSrc}
            capybaraSrc={capybaraSrc}
            onRetry={() => { setHealth(60); setMode("level"); setSubPhase("briefing"); setLevelHadMistake(false); }}
            onReview={restart}
          />
        )}

        {mode === "sandbox" && (
          <div className="sandbox-stage">
            <div className="sandbox-banner">FREE PLAY · experiment outside the mission</div>
            <Simulator
              config={{ preset: "recursive", size: 22, algos: ["BFS", "ASTAR"], heuristic: "manhattan" }}
              fullControls
            />
          </div>
        )}
      </div>
    </div>
  );
}

function LevelStage({ level, subPhase, setSubPhase, minervaSrc, capybaraSrc, onQuizAnswer, simComplete, setSimComplete }) {
  return (
    <div className="level-stage">
      <div className="level-title-bar">
        <div className="level-idx">CHAMBER {level.id}</div>
        <div className="level-title">{level.title}</div>
        <div className="level-subtitle">· {level.subtitle}</div>
        <div className="level-teach">TEACHES · {level.teaches}</div>
      </div>

      {subPhase === "briefing" && (
        <div className="level-briefing">
          <DialogueBox
            lines={level.briefing}
            minervaSrc={minervaSrc}
            onComplete={() => setSubPhase("sim")}
          />
        </div>
      )}

      {(subPhase === "sim" || subPhase === "quiz") && (
        <Simulator
          key={level.id}
          config={{ preset: level.preset, size: level.size, algos: level.algos, heuristic: level.heuristic }}
          onGoalReached={() => setSimComplete(true)}
          fullControls={false}
        />
      )}

      {subPhase === "sim" && (
        <div className="level-sim-cta">
          <div className="sim-hint">
            {simComplete ? (
              <span className="hint-ready">◆ All algorithms finished. Ready for Minerva's question.</span>
            ) : (
              <span>▸ Hit ▶ play to watch the algorithms race. Then answer Minerva's question.</span>
            )}
          </div>
          <button className="hud-btn primary lg" disabled={!simComplete} onClick={() => setSubPhase("quiz")}>
            {simComplete ? "ANSWER MINERVA ▸" : "WAITING FOR RACE…"}
          </button>
        </div>
      )}

      {subPhase === "quiz" && (
        <Quiz quiz={level.quiz} onAnswer={onQuizAnswer} minervaSrc={minervaSrc} />
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
