import { useState, useCallback } from 'react'

// ── Win-line definitions (indices into the 9-cell board) ──────────
const WIN_LINES = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left col
  [1, 4, 7], // middle col
  [2, 5, 8], // right col
  [0, 4, 8], // diagonal ↘
  [2, 4, 6], // diagonal ↙
]

function calcWinner(squares) {
  for (const [a, b, c] of WIN_LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a, b, c] }
    }
  }
  return null
}

// ── Score pill ────────────────────────────────────────────────────
function ScorePill({ label, value, accent, active }) {
  return (
    <div
      className="flex flex-col items-center gap-0.5 px-5 py-2.5 rounded-2xl transition-all"
      style={{
        background: active ? `${accent}18` : 'var(--fill-tertiary)',
        border: active ? `1.5px solid ${accent}55` : '1.5px solid transparent',
        minWidth: 72,
      }}
    >
      <span
        style={{
          fontSize: '1.35rem',
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: active ? accent : 'var(--label-primary)',
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontSize: '0.65rem',
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: active ? accent : 'var(--label-tertiary)',
        }}
      >
        {label}
      </span>
    </div>
  )
}

// ── Single cell ───────────────────────────────────────────────────
function Cell({ value, onClick, highlight, disabled, index }) {
  const isX = value === 'X'
  const isO = value === 'O'

  return (
    <button
      onClick={onClick}
      disabled={disabled || !!value}
      aria-label={value ? `${value} at cell ${index + 1}` : `Empty cell ${index + 1}`}
      className="relative flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 transition-all"
      style={{
        aspectRatio: '1 / 1',
        borderRadius: 'var(--radius-lg)',
        background: highlight
          ? isX
            ? 'linear-gradient(145deg, rgba(0,122,255,0.18), rgba(88,86,214,0.12))'
            : 'linear-gradient(145deg, rgba(255,45,85,0.18), rgba(255,149,0,0.10))'
          : value
          ? 'var(--bg-surface)'
          : 'var(--fill-quaternary)',
        border: highlight
          ? isX
            ? '1.5px solid rgba(0,122,255,0.45)'
            : '1.5px solid rgba(255,45,85,0.45)'
          : '1.5px solid transparent',
        boxShadow: highlight ? 'var(--shadow-md)' : value ? 'var(--shadow-xs)' : 'none',
        cursor: value || disabled ? 'default' : 'pointer',
        transform: highlight ? 'scale(1.04)' : 'scale(1)',
        transition: 'all 0.18s cubic-bezier(0.34,1.4,0.64,1)',
      }}
    >
      {/* Hover hint when empty */}
      {!value && !disabled && (
        <span
          className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-30 transition-opacity"
          style={{ fontSize: 'clamp(1.4rem, 5vw, 2.2rem)', color: 'var(--label-quaternary)' }}
          aria-hidden
        >
          ✕
        </span>
      )}

      {/* Symbol */}
      {isX && (
        <span
          className="spring-pop"
          style={{
            fontSize: 'clamp(1.6rem, 6vw, 2.6rem)',
            fontWeight: 900,
            lineHeight: 1,
            background: highlight
              ? 'linear-gradient(135deg, #007aff, #5856d6)'
              : 'linear-gradient(135deg, #007aff, #5856d6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.04em',
          }}
        >
          ✕
        </span>
      )}
      {isO && (
        <span
          className="spring-pop"
          style={{
            fontSize: 'clamp(1.6rem, 6vw, 2.6rem)',
            fontWeight: 900,
            lineHeight: 1,
            background: highlight
              ? 'linear-gradient(135deg, #ff2d55, #ff9500)'
              : 'linear-gradient(135deg, #ff2d55, #ff9500)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.04em',
          }}
        >
          ○
        </span>
      )}
    </button>
  )
}

// ── Result banner ─────────────────────────────────────────────────
function ResultBanner({ winner, isDraw, xIsNext, onPlayAgain }) {
  const emoji = isDraw ? '🤝' : winner === 'X' ? '🏆' : '🎉'
  const title = isDraw ? "It's a Draw!" : `Player ${winner} Wins!`
  const subtitle = isDraw
    ? 'Great game — nobody could break through!'
    : `Congratulations, ${winner === 'X' ? 'X' : 'O'}!`

  const accentColor = winner === 'X' ? '#007aff' : winner === 'O' ? '#ff2d55' : '#636366'
  const gradientBg =
    winner === 'X'
      ? 'linear-gradient(145deg, #007aff, #5856d6)'
      : winner === 'O'
      ? 'linear-gradient(145deg, #ff2d55, #ff9500)'
      : 'linear-gradient(145deg, #636366, #48484a)'

  return (
    <div
      className="spring-pop flex flex-col items-center gap-5 p-7 rounded-3xl w-full"
      style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-xl)' }}
    >
      {/* Icon */}
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 20,
          background: gradientBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 32,
          boxShadow: `0 8px 24px ${accentColor}44`,
        }}
      >
        {emoji}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <h2
          style={{
            fontSize: '1.6rem',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: 'var(--label-primary)',
          }}
        >
          {title}
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--label-tertiary)' }}>{subtitle}</p>
      </div>

      <button onClick={onPlayAgain} className="btn-primary w-full" style={{ maxWidth: 220 }}>
        Play Again
      </button>
    </div>
  )
}

// ── Main board ────────────────────────────────────────────────────
export default function TicTacToeBoard() {
  const [squares, setSquares] = useState(Array(9).fill(null))
  const [xIsNext, setXIsNext] = useState(true)
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 })

  const result = calcWinner(squares)
  const winner = result?.winner ?? null
  const winLine = result?.line ?? []
  const isDraw = !winner && squares.every(Boolean)
  const gameOver = !!winner || isDraw

  const handleClick = useCallback(
    (i) => {
      if (gameOver || squares[i]) return
      const next = squares.slice()
      next[i] = xIsNext ? 'X' : 'O'
      setSquares(next)
      setXIsNext((x) => !x)
    },
    [squares, xIsNext, gameOver]
  )

  const handlePlayAgain = useCallback(() => {
    // Tally score before resetting
    if (winner) {
      setScores((s) => ({ ...s, [winner]: s[winner] + 1 }))
    } else if (isDraw) {
      setScores((s) => ({ ...s, draws: s.draws + 1 }))
    }
    setSquares(Array(9).fill(null))
    setXIsNext(true)
  }, [winner, isDraw])

  const handleReset = useCallback(() => {
    setSquares(Array(9).fill(null))
    setXIsNext(true)
    setScores({ X: 0, O: 0, draws: 0 })
  }, [])

  // Status message
  const statusText = gameOver
    ? null
    : xIsNext
    ? "Player X's turn"
    : "Player O's turn"

  const statusColor = xIsNext ? '#007aff' : '#ff2d55'

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-sm mx-auto px-4 sm:px-6 pt-4 pb-12">

      {/* Title */}
      <div className="text-center">
        <h1
          className="font-display text-gradient"
          style={{ fontSize: 'clamp(1.6rem, 5vw, 2rem)', marginBottom: 2 }}
        >
          Tic-Tac-Toe
        </h1>
        <p style={{ fontSize: '0.8rem', color: 'var(--label-tertiary)' }}>
          Two players · First to three in a row wins
        </p>
      </div>

      {/* Scoreboard */}
      <div className="flex items-center gap-3">
        <ScorePill
          label="Player X"
          value={scores.X}
          accent="#007aff"
          active={!gameOver && xIsNext}
        />
        <ScorePill
          label="Draws"
          value={scores.draws}
          accent="#636366"
          active={false}
        />
        <ScorePill
          label="Player O"
          value={scores.O}
          accent="#ff2d55"
          active={!gameOver && !xIsNext}
        />
      </div>

      {/* Turn indicator */}
      {!gameOver && (
        <div
          className="fade-in flex items-center gap-2 px-4 py-2 rounded-full"
          style={{
            background: `${statusColor}14`,
            border: `1px solid ${statusColor}33`,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: statusColor,
              display: 'inline-block',
              boxShadow: `0 0 6px ${statusColor}88`,
            }}
          />
          <span
            style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: statusColor,
              letterSpacing: '-0.01em',
            }}
          >
            {statusText}
          </span>
        </div>
      )}

      {/* Result banner */}
      {gameOver && (
        <ResultBanner
          winner={winner}
          isDraw={isDraw}
          xIsNext={xIsNext}
          onPlayAgain={handlePlayAgain}
        />
      )}

      {/* Board */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 'clamp(8px, 2.5vw, 14px)',
          width: '100%',
          maxWidth: 320,
          padding: 'clamp(12px, 3vw, 20px)',
          borderRadius: 'var(--radius-2xl)',
          background: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        {squares.map((val, i) => (
          <Cell
            key={i}
            index={i}
            value={val}
            onClick={() => handleClick(i)}
            highlight={winLine.includes(i)}
            disabled={gameOver}
          />
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            setSquares(Array(9).fill(null))
            setXIsNext(true)
          }}
          className="btn-ghost"
          style={{ fontSize: '0.85rem' }}
        >
          🔄 New Round
        </button>
        <button
          onClick={handleReset}
          className="btn-ghost"
          style={{ fontSize: '0.85rem' }}
        >
          🗑️ Reset Scores
        </button>
      </div>

      {/* Legend */}
      <div
        className="flex items-center gap-4 text-center"
        style={{ fontSize: '0.75rem', color: 'var(--label-quaternary)' }}
      >
        <span>
          <span style={{ color: '#007aff', fontWeight: 700 }}>✕</span> = Player X
        </span>
        <span style={{ color: 'var(--separator-opaque)' }}>·</span>
        <span>
          <span style={{ color: '#ff2d55', fontWeight: 700 }}>○</span> = Player O
        </span>
      </div>
    </div>
  )
}
