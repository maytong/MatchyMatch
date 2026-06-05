import { useState, useEffect, useCallback, useRef } from "react";

// ── Maze generation (Recursive Backtracker / DFS) ─────────────────────────────

const COLS = 13;
const ROWS = 13;
const CELL = 36; // px per cell

// Each cell stores which walls are open: { N, S, E, W }
function generateMaze(cols, rows) {
  // Initialize all cells with all walls up
  const cells = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      r, c,
      walls: { N: true, S: true, E: true, W: true },
      visited: false,
    }))
  );

  const stack = [];
  const start = cells[0][0];
  start.visited = true;
  stack.push(start);

  const neighbors = (cell) => {
    const { r, c } = cell;
    const dirs = [
      { dr: -1, dc: 0, wall: "N", opp: "S" },
      { dr:  1, dc: 0, wall: "S", opp: "N" },
      { dr:  0, dc: 1, wall: "E", opp: "W" },
      { dr:  0, dc:-1, wall: "W", opp: "E" },
    ];
    return dirs
      .map(({ dr, dc, wall, opp }) => {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return null;
        const neighbor = cells[nr][nc];
        if (neighbor.visited) return null;
        return { cell: neighbor, wall, opp };
      })
      .filter(Boolean);
  };

  while (stack.length) {
    const current = stack[stack.length - 1];
    const unvisited = neighbors(current);
    if (unvisited.length === 0) {
      stack.pop();
    } else {
      const { cell: next, wall, opp } =
        unvisited[Math.floor(Math.random() * unvisited.length)];
      // Remove wall between current and next
      current.walls[wall] = false;
      next.walls[opp] = false;
      next.visited = true;
      stack.push(next);
    }
  }

  return cells;
}

// ── BFS to find shortest path (for hint) ─────────────────────────────────────

function bfsPath(cells, startR, startC, endR, endC) {
  const rows = cells.length;
  const cols = cells[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const prev = Array.from({ length: rows }, () => Array(cols).fill(null));
  const queue = [{ r: startR, c: startC }];
  visited[startR][startC] = true;

  const dirMap = [
    { dr: -1, dc: 0, wall: "N" },
    { dr:  1, dc: 0, wall: "S" },
    { dr:  0, dc: 1, wall: "E" },
    { dr:  0, dc:-1, wall: "W" },
  ];

  while (queue.length) {
    const { r, c } = queue.shift();
    if (r === endR && c === endC) break;
    for (const { dr, dc, wall } of dirMap) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (cells[r][c].walls[wall]) continue;
      if (visited[nr][nc]) continue;
      visited[nr][nc] = true;
      prev[nr][nc] = { r, c };
      queue.push({ r: nr, c: nc });
    }
  }

  // Reconstruct path
  const path = [];
  let cur = { r: endR, c: endC };
  while (cur) {
    path.unshift(cur);
    cur = prev[cur.r][cur.c];
  }
  if (path[0].r !== startR || path[0].c !== startC) return [];
  return path;
}

// ── Difficulty presets ────────────────────────────────────────────────────────

const DIFFICULTIES = [
  { label: "Easy",   cols: 9,  rows: 9  },
  { label: "Medium", cols: 13, rows: 13 },
  { label: "Hard",   cols: 17, rows: 17 },
];

// ── SVG Maze renderer ─────────────────────────────────────────────────────────

function MazeCanvas({ cells, playerPos, endPos, showHint, hintPath, cellSize }) {
  const rows = cells.length;
  const cols = cells[0].length;
  const W = cols * cellSize;
  const H = rows * cellSize;
  const hintSet = new Set(hintPath.map((p) => `${p.r},${p.c}`));

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{
        display: "block",
        borderRadius: 12,
        boxShadow: "var(--shadow-lg)",
        background: "var(--bg-surface)",
        maxWidth: "100%",
        touchAction: "none",
      }}
    >
      {/* Hint path */}
      {showHint &&
        hintPath.map((p, i) => {
          if (i === 0 || i === hintPath.length - 1) return null;
          return (
            <rect
              key={`hint-${p.r}-${p.c}`}
              x={p.c * cellSize + 2}
              y={p.r * cellSize + 2}
              width={cellSize - 4}
              height={cellSize - 4}
              rx={4}
              fill="rgba(255,159,10,0.25)"
            />
          );
        })}

      {/* Goal cell */}
      <rect
        x={endPos.c * cellSize + 1}
        y={endPos.r * cellSize + 1}
        width={cellSize - 2}
        height={cellSize - 2}
        rx={6}
        fill="rgba(52,199,89,0.18)"
      />

      {/* Walls */}
      {cells.map((row) =>
        row.map((cell) => {
          const x = cell.c * cellSize;
          const y = cell.r * cellSize;
          const strokeColor = "var(--label-primary)";
          const sw = 2;
          return (
            <g key={`${cell.r}-${cell.c}`}>
              {cell.walls.N && (
                <line x1={x} y1={y} x2={x + cellSize} y2={y} stroke={strokeColor} strokeWidth={sw} strokeLinecap="square" />
              )}
              {cell.walls.S && (
                <line x1={x} y1={y + cellSize} x2={x + cellSize} y2={y + cellSize} stroke={strokeColor} strokeWidth={sw} strokeLinecap="square" />
              )}
              {cell.walls.W && (
                <line x1={x} y1={y} x2={x} y2={y + cellSize} stroke={strokeColor} strokeWidth={sw} strokeLinecap="square" />
              )}
              {cell.walls.E && (
                <line x1={x + cellSize} y1={y} x2={x + cellSize} y2={y + cellSize} stroke={strokeColor} strokeWidth={sw} strokeLinecap="square" />
              )}
            </g>
          );
        })
      )}

      {/* Goal flag */}
      <text
        x={endPos.c * cellSize + cellSize / 2}
        y={endPos.r * cellSize + cellSize / 2 + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={cellSize * 0.55}
      >
        🏁
      </text>

      {/* Player */}
      <circle
        cx={playerPos.c * cellSize + cellSize / 2}
        cy={playerPos.r * cellSize + cellSize / 2}
        r={cellSize * 0.3}
        fill="var(--accent)"
        style={{ filter: "drop-shadow(0 2px 6px rgba(0,122,255,0.5))" }}
      />
      <circle
        cx={playerPos.c * cellSize + cellSize / 2}
        cy={playerPos.r * cellSize + cellSize / 2}
        r={cellSize * 0.15}
        fill="white"
        opacity={0.8}
      />
    </svg>
  );
}

// ── Win screen ────────────────────────────────────────────────────────────────

function WinScreen({ moves, elapsed, onPlayAgain, onChangeDiff }) {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const rating =
    elapsed < 20 ? { emoji: "🏆", label: "Blazing Fast!" } :
    elapsed < 45 ? { emoji: "🌟", label: "Speedy Runner!" } :
    elapsed < 90 ? { emoji: "👍", label: "Nice Work!" } :
                   { emoji: "🎉", label: "You Escaped!" };

  return (
    <div
      className="spring-pop flex flex-col items-center gap-6 p-8 rounded-3xl w-full max-w-sm mx-auto"
      style={{ background: "var(--bg-surface)", boxShadow: "var(--shadow-xl)" }}
    >
      <div
        style={{
          width: 80, height: 80, borderRadius: 22,
          background: "linear-gradient(145deg, #34c759, #30d158)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 36, boxShadow: "0 8px 24px rgba(52,199,89,0.35)",
        }}
      >
        {rating.emoji}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <h2 style={{ fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
          {rating.label}
        </h2>
        <p style={{ fontSize: "0.95rem", color: "var(--label-tertiary)" }}>
          You found the exit! 🏁
        </p>
      </div>

      <div className="flex gap-6">
        {[
          { label: "Moves", value: moves },
          { label: "Time",  value: `${mm}:${ss}` },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col items-center gap-0.5">
            <span style={{ fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
              {value}
            </span>
            <span style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 w-full">
        <button onClick={onPlayAgain} className="btn-primary w-full">
          Play Again
        </button>
        <button onClick={onChangeDiff} className="btn-ghost w-full">
          Change Difficulty
        </button>
      </div>
    </div>
  );
}

// ── Main board ────────────────────────────────────────────────────────────────

export default function MayzeRunnerBoard() {
  const [diffIndex, setDiffIndex] = useState(1); // default Medium
  const [gameKey, setGameKey] = useState(0);
  const [showDiffPicker, setShowDiffPicker] = useState(false);

  const handleChangeDiff = () => setShowDiffPicker(true);

  if (showDiffPicker) {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto px-4 pt-6 pb-12">
        <div className="text-center">
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--label-primary)" }}>
            Choose Difficulty
          </h2>
          <p style={{ fontSize: "0.9rem", color: "var(--label-tertiary)", marginTop: 4 }}>
            Bigger maze = bigger challenge
          </p>
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          {DIFFICULTIES.map((d, i) => (
            <button
              key={d.label}
              onClick={() => {
                setDiffIndex(i);
                setGameKey((k) => k + 1);
                setShowDiffPicker(false);
              }}
              className="btn-primary w-full"
              style={{
                background: i === diffIndex ? "var(--accent)" : "var(--fill-tertiary)",
                color: i === diffIndex ? "#fff" : "var(--label-primary)",
              }}
            >
              {d.label} — {d.cols}×{d.rows}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Game
      key={`${diffIndex}-${gameKey}`}
      difficulty={DIFFICULTIES[diffIndex]}
      onPlayAgain={() => setGameKey((k) => k + 1)}
      onChangeDiff={handleChangeDiff}
    />
  );
}

function Game({ difficulty, onPlayAgain, onChangeDiff }) {
  const { cols, rows } = difficulty;

  // Compute a responsive cell size
  const cellSize = Math.min(CELL, Math.floor((Math.min(window.innerWidth - 48, 480)) / cols));

  const [cells]     = useState(() => generateMaze(cols, rows));
  const [player, setPlayer] = useState({ r: 0, c: 0 });
  const [moves, setMoves]   = useState(0);
  const [won, setWon]       = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const timerRef = useRef(null);

  const endPos = { r: rows - 1, c: cols - 1 };

  const hintPath = showHint
    ? bfsPath(cells, player.r, player.c, endPos.r, endPos.c)
    : [];

  // Timer
  useEffect(() => {
    if (won) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [won]);

  const move = useCallback((dr, dc, wall) => {
    if (won) return;
    setPlayer((prev) => {
      const nr = prev.r + dr;
      const nc = prev.c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return prev;
      if (cells[prev.r][prev.c].walls[wall]) return prev;
      const next = { r: nr, c: nc };
      setMoves((m) => m + 1);
      if (nr === endPos.r && nc === endPos.c) setWon(true);
      return next;
    });
  }, [won, cells, rows, cols, endPos.r, endPos.c]);

  // Keyboard controls
  useEffect(() => {
    const handler = (e) => {
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)) {
        e.preventDefault();
      }
      switch (e.key) {
        case "ArrowUp":    case "w": move(-1,  0, "N"); break;
        case "ArrowDown":  case "s": move( 1,  0, "S"); break;
        case "ArrowLeft":  case "a": move( 0, -1, "W"); break;
        case "ArrowRight": case "d": move( 0,  1, "E"); break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [move]);

  // Touch / swipe controls
  const touchStart = useRef(null);
  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchEnd = (e) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      dx > 0 ? move(0, 1, "E") : move(0, -1, "W");
    } else {
      dy > 0 ? move(1, 0, "S") : move(-1, 0, "N");
    }
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  if (won) {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto px-4 pt-6 pb-12">
        <WinScreen
          moves={moves}
          elapsed={elapsed}
          onPlayAgain={onPlayAgain}
          onChangeDiff={onChangeDiff}
        />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center gap-5 w-full max-w-lg mx-auto px-4 pt-4 pb-12"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Title */}
      <div className="text-center">
        <h2 style={{ fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
          May-ze Runner 🌀
        </h2>
        <p style={{ fontSize: "0.8rem", color: "var(--label-tertiary)", marginTop: 2 }}>
          Navigate from 🔵 top-left to 🏁 bottom-right
        </p>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {[
          { label: "Moves", value: moves },
          { label: "Time",  value: `${mm}:${ss}` },
          { label: "Size",  value: `${cols}×${rows}` },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl"
            style={{ background: "var(--fill-tertiary)", minWidth: 64 }}
          >
            <span style={{ fontSize: "1rem", fontWeight: 700, color: "var(--label-primary)", letterSpacing: "-0.02em" }}>
              {value}
            </span>
            <span style={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Maze */}
      <MazeCanvas
        cells={cells}
        playerPos={player}
        endPos={endPos}
        showHint={showHint}
        hintPath={hintPath}
        cellSize={cellSize}
      />

      {/* D-pad for mobile */}
      <div className="flex flex-col items-center gap-1 select-none" aria-label="D-pad controls">
        <button
          onPointerDown={() => move(-1, 0, "N")}
          className="dpad-btn"
          aria-label="Move up"
          style={dpadStyle}
        >▲</button>
        <div className="flex gap-1">
          <button
            onPointerDown={() => move(0, -1, "W")}
            className="dpad-btn"
            aria-label="Move left"
            style={dpadStyle}
          >◀</button>
          <div style={{ width: 44, height: 44 }} />
          <button
            onPointerDown={() => move(0, 1, "E")}
            className="dpad-btn"
            aria-label="Move right"
            style={dpadStyle}
          >▶</button>
        </div>
        <button
          onPointerDown={() => move(1, 0, "S")}
          className="dpad-btn"
          aria-label="Move down"
          style={dpadStyle}
        >▼</button>
      </div>

      {/* Controls hint */}
      <p style={{ fontSize: "0.75rem", color: "var(--label-tertiary)", textAlign: "center" }}>
        Use arrow keys, WASD, swipe, or the D-pad above
      </p>

      {/* Action buttons */}
      <div className="flex gap-3 flex-wrap justify-center">
        <button
          onClick={() => setShowHint((h) => !h)}
          className="btn-ghost"
          style={{ fontSize: "0.85rem" }}
        >
          {showHint ? "🙈 Hide Hint" : "💡 Show Hint"}
        </button>
        <button onClick={onPlayAgain} className="btn-ghost" style={{ fontSize: "0.85rem" }}>
          🔀 New Maze
        </button>
        <button onClick={onChangeDiff} className="btn-ghost" style={{ fontSize: "0.85rem" }}>
          ⚙️ Difficulty
        </button>
      </div>
    </div>
  );
}

const dpadStyle = {
  width: 44,
  height: 44,
  borderRadius: 10,
  background: "var(--fill-secondary)",
  border: "none",
  cursor: "pointer",
  fontSize: "1.1rem",
  color: "var(--label-primary)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 700,
  userSelect: "none",
  WebkitUserSelect: "none",
  touchAction: "manipulation",
  transition: "background 0.1s",
};
