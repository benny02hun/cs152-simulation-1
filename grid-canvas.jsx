// Canvas-based grid renderer with glow effects.
// Props: gridState { grid, start, goal }, snapshot, algo, size(px), onCellInteract(r,c,event)

const { useRef, useEffect, useState, useLayoutEffect } = React;

function hsl(hue, s, l, a = 1) {
  return `hsla(${hue}, ${s}%, ${l}%, ${a})`;
}

function GridCanvas({ gridState, snapshot, algo, interactive, onCellInteract, tick }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [dims, setDims] = useState({ w: 400, h: 400 });

  useLayoutEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width, height } = e.contentRect;
        const size = Math.floor(Math.min(width, height));
        setDims({ w: size, h: size });
      }
    });
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gridState) return;
    const grid = gridState.grid;
    const rows = grid.length;
    const cols = grid[0].length;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = dims.w * dpr;
    canvas.height = dims.h * dpr;
    canvas.style.width = dims.w + "px";
    canvas.style.height = dims.h + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, dims.w, dims.h);

    const cellW = dims.w / cols;
    const cellH = dims.h / rows;
    const hue = algo?.color?.hue ?? 200;

    // Base background with subtle vignette + scanlines
    const bg = ctx.createRadialGradient(dims.w/2, dims.h/2, dims.w*0.2, dims.w/2, dims.h/2, dims.w*0.75);
    bg.addColorStop(0, "#0d1220");
    bg.addColorStop(1, "#060912");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dims.w, dims.h);

    // Grid lines
    ctx.strokeStyle = "rgba(120, 200, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cellW + 0.5, 0);
      ctx.lineTo(c * cellW + 0.5, dims.h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cellH + 0.5);
      ctx.lineTo(dims.w, r * cellH + 0.5);
      ctx.stroke();
    }

    // Weighted terrain underlay
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.type === "weight") {
          const x = c * cellW, y = r * cellH;
          const intensity = cell.weight === 5 ? 0.35 : 0.18;
          ctx.fillStyle = `rgba(255, 170, 40, ${intensity})`;
          ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
          // hatch
          ctx.strokeStyle = `rgba(255, 200, 80, ${intensity * 0.8})`;
          ctx.lineWidth = 0.5;
          const step = Math.max(3, cellW / 3);
          ctx.beginPath();
          for (let o = -cellH; o < cellW; o += step) {
            ctx.moveTo(x + o, y + cellH);
            ctx.lineTo(x + o + cellH, y);
          }
          ctx.stroke();
        }
      }
    }

    // Walls
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].type === "wall") {
          const x = c * cellW, y = r * cellH;
          ctx.fillStyle = "rgba(140, 170, 220, 0.10)";
          ctx.fillRect(x, y, cellW, cellH);
          ctx.fillStyle = "rgba(200, 220, 255, 0.55)";
          ctx.fillRect(x + cellW * 0.25, y + cellH * 0.25, cellW * 0.5, cellH * 0.5);
        }
      }
    }

    if (snapshot) {
      // Explored
      for (const k of snapshot.exploredSet) {
        const [r, c] = k.split(",").map(Number);
        const x = c * cellW, y = r * cellH;
        ctx.fillStyle = hsl(hue, 70, 45, 0.22);
        ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
        ctx.strokeStyle = hsl(hue, 80, 55, 0.35);
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1.5, y + 1.5, cellW - 3, cellH - 3);
      }

      // Frontier — pulsing
      const pulse = 0.5 + 0.5 * Math.sin(tick / 8);
      for (const k of snapshot.frontierSet) {
        const [r, c] = k.split(",").map(Number);
        const x = c * cellW, y = r * cellH;
        ctx.save();
        ctx.shadowColor = hsl(hue, 100, 65, 0.9);
        ctx.shadowBlur = 8 + pulse * 8;
        ctx.fillStyle = hsl(hue, 90, 55, 0.35 + pulse * 0.2);
        ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
        ctx.strokeStyle = hsl(hue, 100, 75, 0.9);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 1.5, y + 1.5, cellW - 3, cellH - 3);
        ctx.restore();
      }

      // Path (electric green traveling light)
      if (snapshot.path && snapshot.path.length > 1) {
        const path = snapshot.path;
        ctx.save();
        // base glow line
        ctx.strokeStyle = "rgba(57, 255, 100, 0.85)";
        ctx.shadowColor = "#39FF14";
        ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(2, cellW * 0.22);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < path.length; i++) {
          const [r, c] = path[i];
          const x = c * cellW + cellW / 2;
          const y = r * cellH + cellH / 2;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Traveling light dot
        const t = (tick / 30) % 1;
        const idx = Math.floor(t * (path.length - 1));
        const frac = t * (path.length - 1) - idx;
        const [r1, c1] = path[idx];
        const [r2, c2] = path[Math.min(idx + 1, path.length - 1)];
        const px = (c1 + (c2 - c1) * frac) * cellW + cellW / 2;
        const py = (r1 + (r2 - r1) * frac) * cellH + cellH / 2;
        ctx.save();
        ctx.shadowColor = "#aaffaa";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.5, cellW * 0.18), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Current
      if (snapshot.current) {
        const [r, c] = snapshot.current;
        const x = c * cellW, y = r * cellH;
        ctx.save();
        ctx.shadowColor = "#ffb84a";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "rgba(255, 184, 74, 0.55)";
        ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
        ctx.strokeStyle = "rgba(255, 220, 140, 1)";
        ctx.lineWidth = 1.5;
        const ringPulse = 0.6 + 0.4 * Math.sin(tick / 5);
        ctx.globalAlpha = ringPulse;
        ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);
        ctx.restore();
      }
    }

    // Start node — outgoing pulse ripple
    if (gridState.start) {
      const [r, c] = gridState.start;
      const x = c * cellW + cellW / 2;
      const y = r * cellH + cellH / 2;
      const ripple = (tick / 40) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 240, 255, ${1 - ripple})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, cellW * 0.3 + ripple * cellW * 1.0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#00f0ff";
      ctx.beginPath();
      ctx.arc(x, y, cellW * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0e17";
      ctx.font = `${Math.max(8, cellW * 0.55)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("S", x, y + 1);
      ctx.restore();
    }

    // Goal node — beacon
    if (gridState.goal) {
      const [r, c] = gridState.goal;
      const x = c * cellW + cellW / 2;
      const y = r * cellH + cellH / 2;
      const beacon = 0.6 + 0.4 * Math.sin(tick / 6);
      ctx.save();
      ctx.shadowColor = "#ff00e5";
      ctx.shadowBlur = 18 * beacon;
      ctx.fillStyle = "#ff00e5";
      ctx.beginPath();
      ctx.arc(x, y, cellW * 0.28, 0, Math.PI * 2);
      ctx.fill();
      // crosshair
      ctx.strokeStyle = `rgba(255, 100, 230, ${beacon})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, cellW * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#0a0e17";
      ctx.font = `${Math.max(8, cellW * 0.55)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("G", x, y + 1);
      ctx.restore();
    }

    // Scanlines overlay
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = "rgba(0, 255, 255, 0.025)";
    for (let y = 0; y < dims.h; y += 3) {
      ctx.fillRect(0, y, dims.w, 1);
    }
    ctx.restore();

    // Corner brackets
    const bracket = 14;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // TL
    ctx.moveTo(0, bracket); ctx.lineTo(0, 0); ctx.lineTo(bracket, 0);
    // TR
    ctx.moveTo(dims.w - bracket, 0); ctx.lineTo(dims.w, 0); ctx.lineTo(dims.w, bracket);
    // BL
    ctx.moveTo(0, dims.h - bracket); ctx.lineTo(0, dims.h); ctx.lineTo(bracket, dims.h);
    // BR
    ctx.moveTo(dims.w - bracket, dims.h); ctx.lineTo(dims.w, dims.h); ctx.lineTo(dims.w, dims.h - bracket);
    ctx.stroke();
  }, [gridState, snapshot, algo, dims, tick]);

  // Interaction handling
  const getCell = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || !gridState) return null;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cols = gridState.grid[0].length;
    const rows = gridState.grid.length;
    const c = Math.floor(x / (rect.width / cols));
    const r = Math.floor(y / (rect.height / rows));
    if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
    return [r, c];
  };

  const handleDown = (e) => {
    if (!interactive || !onCellInteract) return;
    const cell = getCell(e);
    if (cell) onCellInteract(cell[0], cell[1], "down", e);
  };
  const handleMove = (e) => {
    if (!interactive || !onCellInteract) return;
    if (e.buttons === 0) return;
    const cell = getCell(e);
    if (cell) onCellInteract(cell[0], cell[1], "drag", e);
  };
  const handleUp = (e) => {
    if (!interactive || !onCellInteract) return;
    onCellInteract(-1, -1, "up", e);
  };

  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <canvas
        ref={canvasRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
        style={{ cursor: interactive ? "crosshair" : "default", touchAction: "none" }}
      />
    </div>
  );
}

window.GridCanvas = GridCanvas;
