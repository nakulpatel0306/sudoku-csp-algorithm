// A port of sudoku.py's AC-3 and backtracking that also records every step, so the page can
// replay the solve. Boards are flat arrays of 81 digits read row by row, with 0 for a blank.

const PEERS = Array.from({ length: 81 }, (_, cell) => {
  const row = Math.floor(cell / 9), col = cell % 9
  const boxRow = row - (row % 3), boxCol = col - (col % 3)
  const peers = new Set()
  for (let i = 0; i < 9; i++) {
    peers.add(row * 9 + i)
    peers.add(i * 9 + col)
    peers.add((boxRow + Math.floor(i / 3)) * 9 + boxCol + (i % 3))
  }
  peers.delete(cell)
  return [...peers]
})

export function solve(puzzle) {
  const board = puzzle.slice()
  const domains = board.map((v) => new Set(v ? [v] : [1, 2, 3, 4, 5, 6, 7, 8, 9]))
  const steps = []
  const stats = { struck: 0, settled: 0, placed: 0, undone: 0 }

  // AC-3, as sudoku.py runs it: an arc (cell, peer) only removes a value once the peer is
  // down to a single digit. The queue holds index pairs so it can grow without copying.
  const queue = []
  for (let cell = 0; cell < 81; cell++) for (const peer of PEERS[cell]) queue.push(cell, peer)
  let consistent = true
  for (let head = 0; head < queue.length && consistent; head += 2) {
    const cell = queue[head], peer = queue[head + 1]
    if (domains[peer].size !== 1) continue
    const [value] = domains[peer]
    if (!domains[cell].delete(value)) continue
    steps.push({ type: 'strike', cell, value })
    stats.struck++
    if (domains[cell].size === 0) { consistent = false; break }
    if (domains[cell].size === 1) {
      const [only] = domains[cell]
      board[cell] = only
      steps.push({ type: 'settle', cell, value: only })
      stats.settled++
    }
    for (const neighbour of PEERS[cell]) if (neighbour !== peer) queue.push(neighbour, cell)
  }
  if (!consistent) return { solved: false, board, steps, stats, afterAc3: board.slice() }

  const afterAc3 = board.slice()
  const fits = (cell, value) => PEERS[cell].every((p) => board[p] !== value)

  // Backtracking fills the first blank in reading order with each value left in its domain,
  // lowest first, checking only against the digits already on the board
  function backtrack() {
    const cell = board.indexOf(0)
    if (cell === -1) return true
    for (const value of [...domains[cell]].sort((a, b) => a - b)) {
      if (!fits(cell, value)) continue
      board[cell] = value
      steps.push({ type: 'place', cell, value })
      stats.placed++
      if (backtrack()) return true
      board[cell] = 0
      steps.push({ type: 'undo', cell })
      stats.undone++
    }
    return false
  }

  const solved = backtrack()
  return { solved, board, steps, stats, afterAc3, domains: domains.map((d) => [...d]) }
}

export const parse = (text) => text.replace(/\s+/g, '').split('').map(Number)
