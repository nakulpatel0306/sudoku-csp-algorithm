import { solve, parse } from './solver.js'

const PUZZLES = {
  easy: {
    about: 'The sample puzzle from the README.',
    grid: `530070000 600195000 098000060 800060003 400803001 700020006 060000280 000419005 000080079`,
  },
  medium: {
    about: 'A puzzle with 29 givens and one solution.',
    grid: `500678900 000005040 090002007 050000020 000800001 003000850 001507000 087410600 340200009`,
  },
  hard: {
    about: 'Arto Inkala’s 2012 puzzle, often called the hardest Sudoku ever published.',
    grid: `800000000 003600000 070090200 050007000 000045700 000100030 001000068 008500010 090000400`,
  },
}

// How long each stage takes to replay, however many steps it has. A hard puzzle's tens of
// thousands of guesses play fast enough to finish; a handful play slowly enough to follow.
const AC3_MS = { per: 14, max: 6000 }
const BACKTRACK_MS = { per: 60, max: 10000 }

const gridEl = document.getElementById('grid')
const aboutEl = document.getElementById('about')
const statusEl = document.getElementById('status')
const runBtn = document.getElementById('run')
const skipBtn = document.getElementById('skip')
const resetBtn = document.getElementById('reset')
const puzzleBtns = [...document.querySelectorAll('[data-puzzle]')]
const stageEls = { ac3: document.getElementById('stage-ac3'), bt: document.getElementById('stage-bt') }
const counterEls = Object.fromEntries(['struck', 'settled', 'placed', 'undone'].map((id) => [id, document.getElementById(id)]))

let puzzle = []
let run = null
let split = 0
let cells = []
let next = 0
let counts = {}
let frame = 0
let paused = false
let stageStart = 0
let pausedAt = 0

const fmt = (x) => x.toLocaleString('en-US')
const say = (text) => { statusEl.textContent = text }

function buildGrid() {
  gridEl.replaceChildren()
  cells = puzzle.map((value, i) => {
    const cell = document.createElement('div')
    cell.className = 'cell'
    const row = Math.floor(i / 9), col = i % 9
    if (col % 3 === 2 && col < 8) cell.classList.add('edge-right')
    if (row % 3 === 2 && row < 8) cell.classList.add('edge-bottom')
    const digit = document.createElement('span')
    digit.className = 'digit'
    const marks = document.createElement('span')
    marks.className = 'marks'
    marks.setAttribute('aria-hidden', 'true')
    for (let d = 1; d <= 9; d++) {
      const mark = document.createElement('i')
      mark.textContent = d
      marks.append(mark)
    }
    cell.append(digit, marks)
    gridEl.append(cell)
    const entry = { cell, digit, marks: [...marks.children] }
    setDigit(entry, value, value ? 'given' : 'blank')
    return entry
  })
}

function setDigit(entry, value, kind) {
  entry.cell.dataset.kind = kind
  entry.digit.textContent = value || ''
  entry.cell.setAttribute('aria-label', value ? `${value}, ${kind}` : 'blank')
}

function setCounter(key, value) {
  counts[key] = value
  counterEls[key].textContent = fmt(value)
}

function load(name) {
  stop()
  puzzleBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.puzzle === name)))
  puzzle = parse(PUZZLES[name].grid)
  aboutEl.textContent = PUZZLES[name].about
  run = solve(puzzle)
  // Where the AC-3 steps end and the backtracking ones begin
  split = run.steps.findIndex((s) => s.type === 'place' || s.type === 'undo')
  if (split === -1) split = run.steps.length
  reset()
}

function reset() {
  stop()
  next = 0
  gridEl.classList.remove('is-done')
  buildGrid()
  for (const key of Object.keys(counterEls)) setCounter(key, 0)
  for (const el of Object.values(stageEls)) el.className = ''
  runBtn.textContent = 'Solve'
  runBtn.disabled = false
  skipBtn.disabled = false
  say('')
}

function apply(step, animate) {
  const entry = cells[step.cell]
  if (step.type === 'strike') {
    const mark = entry.marks[step.value - 1]
    mark.classList.add(animate ? 'is-striking' : 'is-gone')
    setCounter('struck', counts.struck + 1)
  } else if (step.type === 'settle') {
    setDigit(entry, step.value, 'settled')
    setCounter('settled', counts.settled + 1)
  } else if (step.type === 'place') {
    setDigit(entry, step.value, 'guess')
    setCounter('placed', counts.placed + 1)
  } else {
    setDigit(entry, 0, 'blank')
    setCounter('undone', counts.undone + 1)
  }
}

function stageOf(index) { return index < split ? 'ac3' : 'bt' }

function durationOf(stage) {
  const count = stage === 'ac3' ? split : run.steps.length - split
  const { per, max } = stage === 'ac3' ? AC3_MS : BACKTRACK_MS
  return Math.min(max, count * per)
}

function enterStage(stage) {
  stageStart = performance.now()
  stageEls.ac3.className = stage === 'ac3' ? 'is-running' : 'is-done'
  stageEls.bt.className = stage === 'bt' ? 'is-running' : ''
  say(stage === 'ac3'
    ? 'AC-3 is crossing out digits that a settled neighbour already uses.'
    : 'AC-3 has done all it can. Backtracking is guessing the blanks in reading order, and taking guesses back when they lead nowhere.')
}

function tick(now) {
  const stage = stageOf(next)
  const from = stage === 'ac3' ? 0 : split
  const to = stage === 'ac3' ? split : run.steps.length
  const progress = Math.min(1, (now - stageStart) / Math.max(1, durationOf(stage)))
  const target = from + Math.ceil(progress * (to - from))
  while (next < target) apply(run.steps[next++], true)
  if (next >= run.steps.length) { finish(); return }
  if (next === to) enterStage('bt')
  frame = requestAnimationFrame(tick)
}

function start() {
  if (next >= run.steps.length) return
  paused = false
  runBtn.textContent = 'Pause'
  enterStage(stageOf(next))
  frame = requestAnimationFrame(tick)
}

function pause() {
  paused = true
  pausedAt = performance.now()
  cancelAnimationFrame(frame)
  runBtn.textContent = 'Resume'
  say('Paused.')
}

function resume() {
  paused = false
  // Shift the stage's clock forward by the pause, so it carries on where it stopped
  stageStart += performance.now() - pausedAt
  runBtn.textContent = 'Pause'
  frame = requestAnimationFrame(tick)
}

function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  paused = false
}

function finish() {
  stop()
  stageEls.ac3.className = 'is-done'
  stageEls.bt.className = run.stats.placed ? 'is-done' : 'is-skipped'
  runBtn.disabled = true
  skipBtn.disabled = true
  runBtn.textContent = 'Solve'
  gridEl.classList.toggle('is-done', run.solved)
  const blanks = puzzle.filter((v) => !v).length
  say(!run.solved
    ? 'This puzzle has no solution.'
    : run.stats.placed
      ? `Solved. AC-3 settled ${run.stats.settled} of ${blanks} blanks, and backtracking filled the other ${blanks - run.stats.settled} after ${fmt(run.stats.placed)} guesses.`
      : `Solved by AC-3 alone. All ${blanks} blanks settled without a single guess.`)
}

function skip() {
  stop()
  while (next < run.steps.length) apply(run.steps[next++], false)
  finish()
}

runBtn.addEventListener('click', () => {
  if (!frame && !paused) start()
  else if (paused) resume()
  else pause()
})
skipBtn.addEventListener('click', skip)
resetBtn.addEventListener('click', reset)
puzzleBtns.forEach((b) => b.addEventListener('click', () => load(b.dataset.puzzle)))

load('easy')
