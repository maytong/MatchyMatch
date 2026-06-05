import { useState, useEffect, useCallback, useRef } from "react";
import Toast from "../Toast";

// ── Maze generation (Recursive Backtracker / DFS) ─────────────────────────────

const DIRS = [
  { dx: 0, dy: -2, wall: { dx: 0, dy: -1 }, name: "N" },
  { dx: 2, dy:  0, wall: { dx: 1, dy:  0 }, name: "E" },
  { dx: 0, dy:  2, wall: { dx: 0, dy:  1 }, name: "S" },
  { dx: -2, dy: 0, wall: { dx: -1, dy: 0 }, name: "W" },
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Returns a 2D grid where 0 = wall, 1 = path, 2 = start, 3 = end
function generateMaze(cols, rows) {
  // cols and rows must be odd numbers for the algorithm to work cleanly
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));

  const inBounds = (x, y) => x >= 0 && x < cols && y >= 0 && y < rows;

  function carve(x, y) {
    grid[y][x] = 1;
    const dirs = shuffle(DIRS);
    for (const dir of dirs) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      const wx = x + dir.wall.dx;
      const wy = y + dir.wall.dy;
      if (inBounds(nx, ny) && grid[ny][nx] === 0) {
        grid[wy][wx] = 1;
        carve(nx, ny);
      }
    }
  }

  carve(1, 1);

  // Start top-left, end bottom-right
  grid[1][1] = 2;
  grid[rows - 2][cols - 2] = 3;

  return grid;
}

// ── Difficulty presets ────────────────────────────────────────────────────────

const DIFFICULTIES = [
  { id: "easy",   label: "Easy",   emoji: "🌱", cols: 11, rows: 11, color: "#34c759" },
  { id: "medium", label: "Medium", emoji: "🔥", cols: 17, rows: 17, color: "#ff9f0a" },
  { id: "hard",   label: "Hard",   emoji: "💀", cols: 23, rows: 23, color: "#ff3b30" },
];

// ── Cell size helper ──────────────────────────────────────────────────────────

function getCellSize(cols) {
  if (cols <= 11) return 32;
  if (cols <= 17) return 22;
  return 16;
}

// ── Difficulty picker ─────────────────────────────────────────────────────────

function DifficultyPicker({ selected, onChange }) {
  return (
    <div className="flex gap-2 justify-center flex-wrap">
      {DIFFICULTIES.map((d) => {
        const active = selected.id === d.id;
        return (
          <button
            key={d.id}
            onClick={() => onChange(d)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 16px",
              borderRadius: 999,
              border: "none",
              background: active ? d.color : "var(--fill-tertiary)",
              color: active ? "#fff" : "var(--label-secondary)",
              fontWeight: active ? 700 : 500,
              fontSize: "0.82rem",
              cursor: "pointer",
              boxShadow: active ? `0 2px 8px ${d.color}55` : "none",
              transition: "all 0.15s ease",
            }}
          >
            <span>{d.emoji}</span>
            <span>{d.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Stats bar ─────────────────────────────────────────────────────────────────

function StatsBar({ elapsed, moves }) {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="flex items-center justify-center gap-4 flex-wrap">
      {[
        { label: "Time",  value: `${mm}:${ss}` },
        { label: "Moves", value: moves },
      ].map(({ label, value }) => (
        <div
          key={label}
          className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl"
          style={{ background: "var(--fill-tertiary)", minWidth: 72 }}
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
  );
}

// ── Win screen ────────────────────────────────────────────────────────────────

function WinScreen({ elapsed, moves, difficulty, onPlayAgain, onChangeDiff }) {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const rating =
    elapsed < 20 ? { emoji: "🏆", label: "Blazing fast!" } :
    elapsed < 45 ? { emoji: "🌟", label: "Speedy runner!" } :
    elapsed < 90 ? { emoji: "👍", label: "Nice work!" } :
                   { emoji: "🎉", label: "You escaped!" };

  return (
    <div
      className="spring-pop flex flex-col items-center gap-6 p-8 rounded-3xl w-full max-w-sm mx-auto"
      style={{ background: "var(--bg-surface)", boxShadow: "var(--shadow-xl)" }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: 22,
          background: "linear-gradient(145deg, #34c759, #30d158)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 36,
          boxShadow: "0 8px 24px rgba(52,199,89,0.35)",
        }}
      >
        {rating.emoji}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <h2 style={{ fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
          {rating.label}
        </h2>
        <p style={{ fontSize: "0.95rem", color: "var(--label-tertiary)" }}>
          You solved the <strong>{difficulty.label}</strong> May-ze!
        </p>
      </div>

      <div className="flex gap-6">
        {[
          { label: "Time",  value: `${mm}:${ss}` },
          { label: "Moves", value: moves },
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

// ── Maze renderer ─────────────────────────────────────────────────────────────

function MazeGrid({ grid, playerPos, cellSize }) {
  const rows = grid.length;
  const cols = grid[0].length;
  const width  = cols * cellSize;
  const height = rows * cellSize;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "var(--shadow-lg)",
        flexShrink: 0,
        touchAction: "none",
        userSelect: "none",
      }}
    >
      <svg
        width={width}
        height={height}
        style={{ display: "block", position: "absolute", inset: 0 }}
      >
        {grid.map((row, y) =>
          row.map((cell, x) => {
            const isWall  = cell === 0;
            const isStart = cell === 2;
            const isEnd   = cell === 3;

            let fill = "var(--bg-surface)";
            if (isWall)  fill = "var(--label-primary)";
            if (isStart) fill = "rgba(0,122,255,0.18)";
            if (isEnd)   fill = "rgba(52,199,89,0.25)";

            return (
              <rect
                key={`${x}-${y}`}
                x={x * cellSize}
                y={y * cellSize}
                width={cellSize}
                height={cellSize}
                fill={fill}
              />
            );
          })
        )}

        {/* End flag */}
        <text
          x={(cols - 2) * cellSize + cellSize / 2}
          y={(rows - 2) * cellSize + cellSize / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={cellSize * 0.7}
          style={{ userSelect: "none" }}
        >
          🏁
        </text>

        {/* Player */}
        <text
          x={playerPos.x * cellSize + cellSize / 2}
          y={playerPos.y * cellSize + cellSize / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={cellSize * 0.72}
          style={{ userSelect: "none", transition: "x 0.08s ease, y 0.08s ease" }}
        >
          🐱
        </text>
      </svg>
    </div>
  );
}

// ── D-pad control (mobile) ────────────────────────────────────────────────────

function DPad({ onMove }) {
  const btn = (dir, label) => (
    <button
      onPointerDown={(e) => { e.preventDefault(); onMove(dir); }}
      style={{
        width: 52,
        height: 52,
        borderRadius: 14,
        border: "none",
        background: "var(--fill-secondary)",
        color: "var(--label-primary)",
        fontSize: "1.3rem",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        WebkitTapHighlightColor: "transparent",
        transition: "background 0.1s ease, transform 0.1s ease",
        boxShadow: "var(--shadow-sm)",
      }}
      onPointerEnter={(e) => e.currentTarget.style.background = "var(--fill-primary)"}
      onPointerLeave={(e) => e.currentTarget.style.background = "var(--fill-secondary)"}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "52px 52px 52px", gridTemplateRows: "52px 52px 52px", gap: 6 }}>
      <div />
      {btn("up",    "⬆️")}
      <div />
      {btn("left",  "⬅️")}
      {btn("down",  "⬇️")}
      {btn("right", "➡️")}
    </div>
  );
}

// ── Main board ────────────────────────────────────────────────────────────────

export default function MayzeRunnerBoard() {
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[0]);
  const [gameKey, setGameKey] = useState(0);

  const handleChangeDiff = (d) => {
    setDifficulty(d);
    setGameKey((k) => k + 1);
  };

  return (
    <Game
      key={`${difficulty.id}-${gameKey}`}
      difficulty={difficulty}
      onPlayAgain={() => setGameKey((k) => k + 1)}
      onChangeDiff={() => {}}
      selectedDiff={difficulty}
      onDiffChange={handleChangeDiff}
    />
  );
}

// ── Game ──────────────────────────────────────────────────────────────────────

function Game({ difficulty, onPlayAgain, selectedDiff, onDiffChange }) {
  const { cols, rows } = difficulty;
  const cellSize = getCellSize(cols);

  const [grid]      = useState(() => generateMaze(cols, rows));
  const [playerPos, setPlayerPos] = useState({ x: 1, y: 1 });
  const [moves, setMoves]         = useState(0);
  const [elapsed, setElapsed]     = useState(0);
  const [gameState, setGameState] = useState("playing"); // 'playing' | 'won'
  const [toast, setToast]         = useState(null);

  const timerRef = useRef(null);

  // Timer
  useEffect(() => {
    if (gameState !== "playing") {
      clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [gameState]);

  const move = useCallback((dir) => {
    if (gameState !== "playing") return;

    setPlayerPos((prev) => {
      let nx = prev.x;
      let ny = prev.y;
      if (dir === "up")    ny -= 1;
      if (dir === "down")  ny += 1;
      if (dir === "left")  nx -= 1;
      if (dir === "right") nx += 1;

      // Bounds check
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return prev;

      const cell = grid[ny][nx];
      if (cell === 0) return prev; // wall

      setMoves((m) => m + 1);

      // Reached the end?
      if (cell === 3) {
        setGameState("won");
        setToast("You escaped the May-ze! 🎉");
      }

      return { x: nx, y: ny };
    });
  }, [gameState, grid, cols, rows]);

  // Keyboard controls
  useEffect(() => {
    const handleKey = (e) => {
      const map = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
        w: "up", s: "down", a: "left", d: "right",
        W: "up", S: "down", A: "left", D: "right",
      };
      if (map[e.key]) {
        e.preventDefault();
        move(map[e.key]);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [move]);

  // Swipe controls
  const touchStart = useRef(null);
  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (Math.max(absDx, absDy) < 20) return; // too small
    if (absDx > absDy) {
      move(dx > 0 ? "right" : "left");
    } else {
      move(dy > 0 ? "down" : "up");
    }
    touchStart.current = null;
  };

  const handlePlayAgain = () => {
    setMoves(0);
    setElapsed(0);
    setGameState("playing");
    setToast(null);
    onPlayAgain();
  };

  // ── Won screen ─────────────────────────────────────────────────────
  if (gameState === "won") {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto px-4 sm:px-6 pt-6 pb-12">
        {toast && <Toast message={toast} onDone={() => setToast(null)} />}
        <WinScreen
          elapsed={elapsed}
          moves={moves}
          difficulty={difficulty}
          onPlayAgain={handlePlayAgain}
          onChangeDiff={() => {}}
        />
        <div className="w-full flex flex-col gap-2">
          <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)", textAlign: "center" }}>
            Change Difficulty
          </p>
          <DifficultyPicker selected={selectedDiff} onChange={onDiffChange} />
        </div>
      </div>
    );
  }

  // ── Playing screen ─────────────────────────────────────────────────
  return (
    <div
      className="flex flex-col items-center gap-5 w-full max-w-lg mx-auto px-4 sm:px-6 pt-4 pb-12"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}

      {/* Difficulty picker */}
      <DifficultyPicker selected={selectedDiff} onChange={onDiffChange} />

      {/* Stats */}
      <StatsBar elapsed={elapsed} moves={moves} />

      {/* Maze */}
      <div style={{ overflowX: "auto", overflowY: "auto", maxWidth: "100%", maxHeight: "60vh" }}>
        <MazeGrid grid={grid} playerPos={playerPos} cellSize={cellSize} />
      </div>

      {/* D-pad */}
      <DPad onMove={move} />

      {/* Hint */}
      <p
        className="text-center"
        style={{ fontSize: "0.78rem", color: "var(--label-tertiary)", letterSpacing: "-0.01em", maxWidth: 320 }}
      >
        Guide 🐱 to the 🏁 flag. Use arrow keys, WASD, swipe, or the D-pad.
      </p>

      {/* New game */}
      <button onClick={handlePlayAgain} className="btn-ghost">
        🔀 New May-ze
      </button>
    </div>
  );
}
