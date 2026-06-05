import { useState } from 'react'
import Header from './components/Header'
import { useDarkMode } from './hooks/useDarkMode'
import Footer from './components/Footer'
import GamePicker from './components/GamePicker'
import GameBoard from './components/GameBoard'
import WordleBoard from './components/wordle/WordleBoard'
import NumberCrunchBoard from './components/numbercrunch/NumberCrunchBoard'
import CrosswordBoard from './components/crossword/CrosswordBoard'
import WordChainBoard from './components/wordchain/WordChainBoard'
import ScrambleBoard from './components/scramble/ScrambleBoard'
import AnagramBoard from './components/anagram/AnagramBoard'
import SudokuBoard from './components/sudoku/SudokuBoard'
import TriviaBoard from './components/trivia/TriviaBoard'
import MemoryBoard from './components/memory/MemoryBoard'
import TypeRaceBoard from './components/typerace/TypeRaceBoard'
import WordSearchBoard from './components/wordsearch/WordSearchBoard'
import MathQuizBoard from './components/mathquiz/MathQuizBoard'
import HangmanBoard from './components/hangman/HangmanBoard'
import SnakeBoard from './components/snake/SnakeBoard'
import SpellingBeeBoard from './components/spellingbee/SpellingBeeBoard'
import Game2048Board from './components/game2048/Game2048Board'
import MayzeRunnerBoard from './components/mayzerunner/MayzeRunnerBoard'
import { puzzles } from './data/puzzles'

const envIndex = parseInt(import.meta.env.VITE_PUZZLE_INDEX, 10)
const PUZZLE_INDEX =
  Number.isFinite(envIndex) && envIndex >= 0 && envIndex < puzzles.length
    ? envIndex
    : 0

function App() {
  // null = home / game picker screen
  const [activeGame, setActiveGame] = useState(null)
  const [gameKey, setGameKey] = useState(0)
  const { dark, toggle: toggleDark } = useDarkMode()

  const handleNewGame = () => {
    setGameKey((k) => k + 1)
  }

  const handleGameSelect = (game) => {
    setActiveGame(game)
    setGameKey((k) => k + 1)
  }

  const handleGoHome = () => {
    setActiveGame(null)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeGame={activeGame}
        onGameChange={handleGameSelect}
        onGoHome={handleGoHome}
        dark={dark}
        onToggleDark={toggleDark}
      />
      <main className="flex-1 flex flex-col items-center pt-6 pb-10 px-4 sm:px-6">
        {!activeGame ? (
          <GamePicker onGameSelect={handleGameSelect} />
        ) : activeGame === 'matchy' ? (
          <GameBoard
            key={`matchy-${gameKey}`}
            puzzle={puzzles[PUZZLE_INDEX]}
            onNewGame={handleNewGame}
          />
        ) : activeGame === 'wordle' ? (
          <WordleBoard key={`wordle-${gameKey}`} />
        ) : activeGame === 'crunch' ? (
          <NumberCrunchBoard key={`crunch-${gameKey}`} />
        ) : activeGame === 'cross' ? (
          <CrosswordBoard key={`cross-${gameKey}`} />
        ) : activeGame === 'chain' ? (
          <WordChainBoard key={`chain-${gameKey}`} />
        ) : activeGame === 'scramble' ? (
          <ScrambleBoard key={`scramble-${gameKey}`} />
        ) : activeGame === 'anagram' ? (
          <AnagramBoard key={`anagram-${gameKey}`} />
        ) : activeGame === 'trivia' ? (
          <TriviaBoard key={`trivia-${gameKey}`} />
        ) : activeGame === 'memory' ? (
          <MemoryBoard key={`memory-${gameKey}`} />
        ) : activeGame === 'typerace' ? (
          <TypeRaceBoard key={`typerace-${gameKey}`} />
        ) : activeGame === 'wordsearch' ? (
          <WordSearchBoard key={`wordsearch-${gameKey}`} />
        ) : activeGame === 'mathquiz' ? (
          <MathQuizBoard key={`mathquiz-${gameKey}`} />
        ) : activeGame === 'hangman' ? (
          <HangmanBoard key={`hangman-${gameKey}`} />
        ) : activeGame === 'snake' ? (
          <SnakeBoard key={`snake-${gameKey}`} dark={dark} />
        ) : activeGame === 'spellingbee' ? (
          <SpellingBeeBoard key={`spellingbee-${gameKey}`} />
        ) : activeGame === '2048' ? (
          <Game2048Board key={`2048-${gameKey}`} />
        ) : activeGame === 'mayzerunner' ? (
          <MayzeRunnerBoard key={`mayzerunner-${gameKey}`} />
        ) : (
          <SudokuBoard key={`sudoku-${gameKey}`} />
        )}
      </main>
      <Footer />
    </div>
  )
}

export default App
