import { useState, useEffect, useCallback, useRef, useMemo } from "react";

// ── Constants ─────────────────────────────────────────────────────────────────

const DIFFICULTIES = [
  { label: "Easy",   cols: 11, rows: 11 },
  { label: "Medium", cols: 17, rows: 17 },
  { label: "Hard",   cols: 25, rows: 25 },
];

const CELL_SIZE = 28; // px — scales down on small screens via CSS

// ── Maze generation (Recursive Backtracker / DFS) ─────────────────────────────

/**
 * Returns a 2-D boolean grid where true = wall.
 * Dimensions must be odd (cols/rows).
 */
function generateMaze(cols, rows) {
  // Start with all walls
  const grid = Array.from({ length: rows }, () => Array(cols).fill(true));

  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));

  // Carve passages from (1,1) — only odd-indexed cells are "rooms"
  function carve(cx, cy) {
    visited[cy][cx] = true;
    grid[cy][cx] = false; // open this cell

    // Shuffle directions
    const dirs = [
      [0, -2], [0, 2], [-2, 0], [2, 0],
    ].sort(() => Math.random() - 0.5);

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && !visited[ny][nx]) {
        // Carve the wall between current and next
        grid[cy + dy / 2][cx + dx / 2] = false;
        carve(nx, ny);
      }
    }
  }

  carve(1, 1);

  // Ensure start and end are open
  grid[1][1] = false;
  grid[rows - 2][cols - 2] = false;

  return grid;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function DifficultyPicker({ selected, onChange }) {
  return (
    <div className="flex gap-2 justify-center">
      {DIFFICULTIES.map((d) => {
        const active = selected.label === d.label;
        return (
          <button
            key={d.label}
            onClick={() => onChange(d)}
            className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
            style={{
              background: active ? "var(--accent)" : "var(--fill-tertiary)",
              color: active ? "#fff" : "var(--label-secondary)",
              boxShadow: active ? "0 2px 8px rgba(0,122,255,0.3)" : "none",
              border: "none",
              cursor: "pointer",
              fontWeight: active ? 600 : 500,
            }}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}

function StatsBar({ moves, elapsed }) {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="flex items-center justify-center gap-4">
      {[
        { label: "Moves", value: moves },
        { label: "Time",  value: `${mm}:${ss}` },
      ].map(({ label, value }) => (
        <div
          key={label}
          className="flex flex-col items-center gap-0.5 px-5 py-2 rounded-2xl"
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

function WinScreen({ moves, elapsed, onPlayAgain, onChangeDiff }) {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const rating =
    moves <= 30  ? { emoji: "🏆", label: "Flawless!" } :
    moves <= 60  ? { emoji: "🌸", label: "Excellent!" } :
    moves <= 120 ? { emoji: "👍", label: "Well done!" } :
                   { emoji: "🎉", label: "You made it!" };

  return (
    <div
      className="spring-pop flex flex-col items-center gap-6 p-8 rounded-3xl w-full max-w-sm mx-auto"
      style={{ background: "var(--bg-surface)", boxShadow: "var(--shadow-xl)" }}
    >
      <div
        style={{
          width: 80, height: 80, borderRadius: 22,
          background: "linear-gradient(145deg, #ff9f0a, #ff6b6b)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 36, boxShadow: "0 8px 24px rgba(255,159,10,0.35)",
        }}
      >
        {rating.emoji}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <h2 style={{ fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
          {rating.label}
        </h2>
        <p style={{ fontSize: "0.95rem", color: "var(--label-tertiary)" }}>
          You escaped the May-ze! 🌸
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

// ── D-pad for mobile ──────────────────────────────────────────────────────────

function DPad({ onMove }) {
  const btn = (label, dx, dy) => (
    <button
      onPointerDown={(e) => { e.preventDefault(); onMove(dx, dy); }}
      className="flex items-center justify-center rounded-2xl select-none active:scale-95 transition-transform"
      style={{
        width: 52, height: 52,
        background: "var(--fill-secondary)",
        border: "none",
        cursor: "pointer",
        fontSize: "1.3rem",
        color: "var(--label-primary)",
        touchAction: "none",
      }}
      aria-label={label}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "52px 52px 52px", gridTemplateRows: "52px 52px 52px", gap: 6 }}>
      <div />
      {btn("⬆️", 0, -1)}
      <div />
      {btn("⬅️", -1, 0)}
      {btn("⬇️", 0, 1)}
      {btn("➡️", 1, 0)}
    </div>
  );
}

// ── Main board ────────────────────────────────────────────────────────────────

export default function MayzeBoard() {
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[0]);
  const [gameKey, setGameKey] = useState(0);

  const handleChangeDiff = (d) => {
    setDifficulty(d);
    setGameKey((k) => k + 1);
  };

  return (
    <Game
      key={`${difficulty.label}-${gameKey}`}
      difficulty={difficulty}
      onPlayAgain={() => setGameKey((k) => k + 1)}
      selectedDiff={difficulty}
      onDiffChange={handleChangeDiff}
    />
  );
}

function Game({ difficulty, onPlayAgain, selectedDiff, onDiffChange }) {
  const { cols, rows } = difficulty;

  const startPos = useMemo(() => ({ x: 1, y: 1 }), []);
  const endPos   = useMemo(() => ({ x: cols - 2, y: rows - 2 }), [cols, rows]);

  const [maze, setMaze]       = useState(() => generateMaze(cols, rows));
  const [player, setPlayer]   = useState(startPos);
  const [moves, setMoves]     = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon]         = useState(false);
  const [started, setStarted] = useState(false);

  const timerRef = useRef(null);

  // Timer
  useEffect(() => {
    if (!started || won) {
      clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [started, won]);

  const tryMove = useCallback((dx, dy) => {
    setPlayer((prev) => {
      const nx = prev.x + dx;
      const ny = prev.y + dy;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return prev;
      if (maze[ny][nx]) return prev; // wall
      setMoves((m) => m + 1);
      setStarted(true);
      if (nx === endPos.x && ny === endPos.y) setWon(true);
      return { x: nx, y: ny };
    });
  }, [maze, cols, rows, endPos]);

  // Keyboard controls
  useEffect(() => {
    const handler = (e) => {
      const map = {
        ArrowUp:    [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown:  [0,  1], s: [0,  1], S: [0,  1],
        ArrowLeft:  [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [ 1, 0], d: [ 1, 0], D: [ 1, 0],
      };
      const delta = map[e.key];
      if (delta) {
        e.preventDefault();
        tryMove(...delta);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [tryMove]);

  const handlePlayAgain = () => {
    setMaze(generateMaze(cols, rows));
    setPlayer(startPos);
    setMoves(0);
    setElapsed(0);
    setWon(false);
    setStarted(false);
    onPlayAgain();
  };

  // ── Responsive cell size ─────────────────────────────────────────
  const maxGridPx = Math.min(
    typeof window !== "undefined" ? window.innerWidth * 0.88 : 520,
    520
  );
  const cellPx = Math.floor(Math.min(CELL_SIZE, maxGridPx / cols));
  const gridW  = cellPx * cols;
  const gridH  = cellPx * rows;

  // ── Won screen ───────────────────────────────────────────────────
  if (won) {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto px-4 sm:px-6 pt-6 pb-12">
        <WinScreen
          moves={moves}
          elapsed={elapsed}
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

  // ── Playing screen ───────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-12">

      {/* Difficulty picker */}
      <DifficultyPicker selected={selectedDiff} onChange={onDiffChange} />

      {/* Stats */}
      <StatsBar moves={moves} elapsed={elapsed} />

      {/* Maze grid */}
      <div
        style={{
          width: gridW,
          height: gridH,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "var(--shadow-lg)",
          flexShrink: 0,
        }}
        role="grid"
        aria-label="May-ze grid"
      >
        {maze.map((row, ry) =>
          row.map((isWall, cx) => {
            const isPlayer = player.x === cx && player.y === ry;
            const isEnd    = endPos.x === cx && endPos.y === ry;
            const isStart  = startPos.x === cx && startPos.y === ry && !isPlayer;

            let bg = isWall
              ? "var(--label-primary)"
              : "var(--bg-surface)";

            if (isEnd && !isPlayer) bg = "linear-gradient(135deg, #ff9f0a, #ff6b6b)";
            if (isStart) bg = "var(--fill-tertiary)";

            return (
              <div
                key={`${cx}-${ry}`}
                style={{
                  width: cellPx,
                  height: cellPx,
                  background: bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: cellPx * 0.62,
                  lineHeight: 1,
                  transition: "background 0.1s ease",
                }}
              >
                {isPlayer && "🌸"}
                {isEnd && !isPlayer && (
                  <span style={{ fontSize: cellPx * 0.55 }}>🚪</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Hint */}
      {!started && (
        <p
          className="fade-in text-center"
          style={{ fontSize: "0.82rem", color: "var(--label-tertiary)", maxWidth: 320 }}
        >
          Use arrow keys, WASD, or the buttons below to guide 🌸 to the door 🚪
        </p>
      )}

      {/* D-pad (touch / mouse) */}
      <DPad onMove={tryMove} />

      {/* New maze button */}
      <button onClick={handlePlayAgain} className="btn-ghost">
        🔀 New Maze
      </button>
    </div>
  );
}
