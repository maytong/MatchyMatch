import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// ── Maze generation (Recursive Backtracker / DFS) ─────────────────────────────

const DIRS = [
  { dx: 0, dy: -2, wall: { dx: 0, dy: -1 }, name: "UP" },
  { dx: 0, dy:  2, wall: { dx: 0, dy:  1 }, name: "DOWN" },
  { dx: -2, dy: 0, wall: { dx: -1, dy: 0 }, name: "LEFT" },
  { dx:  2, dy: 0, wall: { dx:  1, dy: 0 }, name: "RIGHT" },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateMaze(cols, rows) {
  // cols and rows must be odd numbers for the cell/wall grid to work
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1)); // 1 = wall

  function carve(x, y) {
    grid[y][x] = 0; // open cell
    for (const { dx, dy, wall } of shuffle(DIRS)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx] === 1) {
        grid[y + wall.dy][x + wall.dx] = 0; // remove wall between
        carve(nx, ny);
      }
    }
  }

  carve(1, 1);
  return grid;
}

// ── Difficulty presets ────────────────────────────────────────────────────────

const LEVELS = [
  { label: "Easy",   emoji: "🌱", cols: 13, rows: 13 },
  { label: "Medium", emoji: "🌿", cols: 19, rows: 19 },
  { label: "Hard",   emoji: "🌳", cols: 25, rows: 25 },
];

// ── Key → direction map ───────────────────────────────────────────────────────

const KEY_DIR = {
  ArrowUp:    { dx: 0,  dy: -1 },
  ArrowDown:  { dx: 0,  dy:  1 },
  ArrowLeft:  { dx: -1, dy:  0 },
  ArrowRight: { dx: 1,  dy:  0 },
  w: { dx: 0,  dy: -1 },
  s: { dx: 0,  dy:  1 },
  a: { dx: -1, dy:  0 },
  d: { dx: 1,  dy:  0 },
  W: { dx: 0,  dy: -1 },
  S: { dx: 0,  dy:  1 },
  A: { dx: -1, dy:  0 },
  D: { dx: 1,  dy:  0 },
};

// ── BFS to find shortest path length (for scoring) ───────────────────────────

function bfsLength(grid, start, end) {
  const rows = grid.length;
  const cols = grid[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue = [{ ...start, dist: 0 }];
  visited[start.y][start.x] = true;
  while (queue.length) {
    const { x, y, dist } = queue.shift();
    if (x === end.x && y === end.y) return dist;
    for (const { dx, dy } of [{ dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0}]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx] && grid[ny][nx] === 0) {
        visited[ny][nx] = true;
        queue.push({ x: nx, y: ny, dist: dist + 1 });
      }
    }
  }
  return Infinity;
}

// ── Cell size helper ──────────────────────────────────────────────────────────

function getCellSize(cols) {
  if (cols <= 13) return 28;
  if (cols <= 19) return 22;
  return 16;
}

// ── Maze renderer (canvas) ────────────────────────────────────────────────────

function MazeCanvas({ grid, player, goal, cellSize, trailSet }) {
  const canvasRef = useRef(null);
  const rows = grid.length;
  const cols = grid[0].length;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = cols * cellSize;
    const H = rows * cellSize;
    ctx.clearRect(0, 0, W, H);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cellSize;
        const py = y * cellSize;

        if (grid[y][x] === 1) {
          // Wall
          ctx.fillStyle = "var(--maze-wall, #1c1c2e)";
          ctx.fillRect(px, py, cellSize, cellSize);
        } else {
          // Floor
          const key = `${x},${y}`;
          if (trailSet && trailSet.has(key)) {
            ctx.fillStyle = "rgba(0,122,255,0.18)";
          } else {
            ctx.fillStyle = "var(--maze-floor, #f2f2f7)";
          }
          ctx.fillRect(px, py, cellSize, cellSize);
        }
      }
    }

    // Goal
    const gx = goal.x * cellSize + cellSize / 2;
    const gy = goal.y * cellSize + cellSize / 2;
    ctx.font = `${cellSize * 0.72}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🏁", gx, gy);

    // Player
    const ppx = player.x * cellSize + cellSize / 2;
    const ppy = player.y * cellSize + cellSize / 2;
    ctx.font = `${cellSize * 0.72}px serif`;
    ctx.fillText("🐝", ppx, ppy);
  }, [grid, player, goal, cellSize, trailSet, rows, cols]);

  return (
    <canvas
      ref={canvasRef}
      width={cols * cellSize}
      height={rows * cellSize}
      style={{
        borderRadius: 12,
        boxShadow: "var(--shadow-lg)",
        display: "block",
        maxWidth: "100%",
        touchAction: "none",
      }}
    />
  );
}

// ── Touch swipe hook ──────────────────────────────────────────────────────────

function useSwipe(onSwipe) {
  const startRef = useRef(null);

  const onTouchStart = useCallback((e) => {
    const t = e.touches[0];
    startRef.current = { x: t.clientX, y: t.clientY };
  }, []);

  const onTouchEnd = useCallback((e) => {
    if (!startRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - startRef.current.x;
    const dy = t.clientY - startRef.current.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (Math.max(absDx, absDy) < 20) return; // too small
    if (absDx > absDy) {
      onSwipe(dx > 0 ? { dx: 1, dy: 0 } : { dx: -1, dy: 0 });
    } else {
      onSwipe(dy > 0 ? { dx: 0, dy: 1 } : { dx: 0, dy: -1 });
    }
    startRef.current = null;
  }, [onSwipe]);

  return { onTouchStart, onTouchEnd };
}

// ── Main board ────────────────────────────────────────────────────────────────

export default function MayzeBoard() {
  const [levelIdx, setLevelIdx] = useState(0);
  const [gameKey, setGameKey] = useState(0);

  const startGame = (idx) => {
    setLevelIdx(idx);
    setGameKey((k) => k + 1);
  };

  return (
    <MayzeGame
      key={`mayze-${levelIdx}-${gameKey}`}
      level={LEVELS[levelIdx]}
      levelIdx={levelIdx}
      onRestart={() => setGameKey((k) => k + 1)}
      onChangeLevel={startGame}
    />
  );
}

function MayzeGame({ level, levelIdx, onRestart, onChangeLevel }) {
  const { cols, rows } = level;
  const cellSize = getCellSize(cols);

  const [grid]   = useState(() => generateMaze(cols, rows));
  const start    = useMemo(() => ({ x: 1, y: 1 }), []);
  const goal     = useMemo(() => ({ x: cols - 2, y: rows - 2 }), [cols, rows]);

  // Compute shortest path once as plain state (not a ref) so it's safe to render
  const [shortestPath] = useState(() => bfsLength(generateMaze(cols, rows), { x: 1, y: 1 }, { x: cols - 2, y: rows - 2 }));

  const [player,   setPlayer]   = useState(start);
  const [steps,    setSteps]    = useState(0);
  const [elapsed,  setElapsed]  = useState(0);
  const [status,   setStatus]   = useState("playing"); // 'playing' | 'won'
  const [trail,    setTrail]    = useState(() => new Set(["1,1"]));

  // Timer
  const timerRef = useRef(null);
  useEffect(() => {
    if (status !== "playing") { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [status]);

  const move = useCallback((dir) => {
    if (status !== "playing") return;
    setPlayer((prev) => {
      const nx = prev.x + dir.dx;
      const ny = prev.y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return prev;
      if (grid[ny][nx] === 1) return prev; // wall
      const next = { x: nx, y: ny };
      setTrail((t) => { const s = new Set(t); s.add(`${nx},${ny}`); return s; });
      setSteps((s) => s + 1);
      if (nx === goal.x && ny === goal.y) {
        setStatus("won");
      }
      return next;
    });
  }, [status, cols, rows, grid, goal]);

  // Keyboard
  useEffect(() => {
    const handler = (e) => {
      const dir = KEY_DIR[e.key];
      if (dir) { e.preventDefault(); move(dir); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [move]);

  // Touch swipe
  const { onTouchStart, onTouchEnd } = useSwipe(move);

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const efficiency = shortestPath > 0
    ? Math.round((shortestPath / Math.max(steps, shortestPath)) * 100)
    : 100;

  const rating =
    efficiency >= 95 ? { emoji: "🏆", label: "Perfect path!" } :
    efficiency >= 80 ? { emoji: "⭐", label: "Great run!" } :
    efficiency >= 60 ? { emoji: "👍", label: "Well done!" } :
                       { emoji: "🎉", label: "You made it!" };

  // ── Won screen ─────────────────────────────────────────────────────────────
  if (status === "won") {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto px-4 pt-6 pb-12">
        <div
          className="spring-pop flex flex-col items-center gap-5 p-8 rounded-3xl w-full max-w-sm"
          style={{ background: "var(--bg-surface)", boxShadow: "var(--shadow-xl)" }}
        >
          <div
            style={{
              width: 80, height: 80, borderRadius: 22,
              background: "linear-gradient(145deg, #ff9f0a, #ff6b6b)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 36, boxShadow: "0 8px 24px rgba(255,159,10,0.4)",
            }}
          >
            {rating.emoji}
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <h2 style={{ fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
              {rating.label}
            </h2>
            <p style={{ fontSize: "0.9rem", color: "var(--label-tertiary)" }}>
              You escaped the MaYze! 🐝
            </p>
          </div>

          <div className="flex gap-6 flex-wrap justify-center">
            {[
              { label: "Steps",      value: steps },
              { label: "Optimal",    value: shortestPath },
              { label: "Time",       value: `${mm}:${ss}` },
              { label: "Efficiency", value: `${efficiency}%` },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col items-center gap-0.5">
                <span style={{ fontSize: "1.3rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
                  {value}
                </span>
                <span style={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 w-full">
            <button onClick={onRestart} className="btn-primary w-full">
              🔀 New Maze
            </button>
          </div>
        </div>

        {/* Level picker */}
        <LevelPicker current={levelIdx} onChange={onChangeLevel} />
      </div>
    );
  }

  // ── Playing screen ─────────────────────────────────────────────────────────
  return (
    <div
      className="flex flex-col items-center gap-4 w-full mx-auto px-4 pt-4 pb-12"
      style={{ maxWidth: cols * cellSize + 48 }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Title */}
      <div className="text-center">
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, letterSpacing: "-0.04em", color: "var(--label-primary)" }}>
          Ma<span style={{ color: "#ff9f0a" }}>Y</span>ze Runner
        </h1>
        <p style={{ fontSize: "0.78rem", color: "var(--label-tertiary)", marginTop: 2 }}>
          Guide the 🐝 to the 🏁 — use arrow keys or swipe
        </p>
      </div>

      {/* Level picker */}
      <LevelPicker current={levelIdx} onChange={onChangeLevel} />

      {/* Stats */}
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {[
          { label: "Steps",   value: steps },
          { label: "Optimal", value: shortestPath },
          { label: "Time",    value: `${mm}:${ss}` },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl"
            style={{ background: "var(--fill-tertiary)", minWidth: 68 }}
          >
            <span style={{ fontSize: "1rem", fontWeight: 700, color: "var(--label-primary)", letterSpacing: "-0.02em" }}>
              {value}
            </span>
            <span style={{ fontSize: "0.62rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Maze canvas */}
      <MazeCanvas
        grid={grid}
        player={player}
        goal={goal}
        cellSize={cellSize}
        trailSet={trail}
      />

      {/* D-pad for mobile */}
      <DPad onMove={move} />

      {/* New maze button */}
      <button onClick={onRestart} className="btn-ghost">
        🔀 New Maze
      </button>
    </div>
  );
}

// ── Level picker ──────────────────────────────────────────────────────────────

function LevelPicker({ current, onChange }) {
  return (
    <div className="flex gap-2 justify-center">
      {LEVELS.map((lv, i) => {
        const active = i === current;
        return (
          <button
            key={lv.label}
            onClick={() => onChange(i)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
            style={{
              background: active ? "var(--accent)" : "var(--fill-tertiary)",
              color: active ? "#fff" : "var(--label-secondary)",
              boxShadow: active ? "0 2px 8px rgba(0,122,255,0.3)" : "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.82rem",
              fontWeight: active ? 600 : 500,
            }}
          >
            <span>{lv.emoji}</span>
            <span>{lv.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── D-pad ─────────────────────────────────────────────────────────────────────

function DPad({ onMove }) {
  const btn = (dir, label) => (
    <button
      onPointerDown={(e) => { e.preventDefault(); onMove(dir); }}
      className="btn-ghost"
      style={{ width: 52, height: 52, fontSize: "1.3rem", padding: 0, borderRadius: 14 }}
      aria-label={label}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "52px 52px 52px", gridTemplateRows: "52px 52px 52px", gap: 4 }}>
      <div />
      {btn({ dx: 0, dy: -1 }, "⬆️")}
      <div />
      {btn({ dx: -1, dy: 0 }, "⬅️")}
      {btn({ dx: 0, dy: 1 },  "⬇️")}
      {btn({ dx: 1, dy: 0 },  "➡️")}
      <div />
      <div />
      <div />
    </div>
  );
}
