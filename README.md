# Sudoku CSP - AC-3 And Backtracking Solver

Solves 9x9 Sudoku by treating it as a constraint satisfaction problem. AC-3 prunes each cell's options first, and backtracking finishes any cells AC-3 cannot settle on its own. Watch it work on **[GitHub Pages](https://nakulpatel0306.github.io/sudoku-csp-algorithm/)**: AC-3 crosses out pencil marks, then backtracking guesses the rest, step by step.

![The browser demo after solving the medium puzzle: givens in black, 26 cells settled by AC-3 in blue and 26 guessed by backtracking in orange, with counters showing 381 pencil marks crossed out, 72 guesses and 46 taken back](docs/demo.png)

## At a Glance

- **Stack:** Python (standard library only); the browser demo is plain JavaScript
- **Context:** CP 468 Artificial Intelligence, Wilfrid Laurier University (Assignment 2, Group 8)
- **State:** Complete

## Features

- Models every cell as a variable with a domain of 1 to 9
- AC-3 enforces arc consistency across rows, columns and 3x3 boxes
- Falls back to backtracking search when AC-3 leaves cells open
- Prints the board before AC-3, after AC-3, and once solved, with `.` for blank cells
- A browser demo that replays every step on three puzzles, from one AC-3 solves alone to Arto Inkala's, which takes 49,558 guesses. It's the same solver ported to JavaScript and checked against the Python for identical results

## Project Structure

```
├── sudoku-csp/
│   ├── sudoku.py                 # AC-3, backtracking and the solve loop
│   └── sudoku-csp-overview.pdf   # Write-up of the approach and results
├── demo/                         # Browser demo, published to GitHub Pages
│   ├── solver.js                 # sudoku.py's solver, recording each step
│   ├── app.js                    # The grid, replay and counters
│   └── fonts/                    # Recursive, under the SIL Open Font License
└── docs/                         # README screenshot
```

## Running Locally

1. Clone the repo and move into the solver folder:
   ```bash
   git clone https://github.com/nakulpatel0306/sudoku-csp-algorithm.git
   cd sudoku-csp-algorithm/sudoku-csp
   ```
2. Add a `sudoku.txt` next to `sudoku.py`. Use nine lines of nine space-separated digits, with `0` for blank cells:
   ```
   5 3 0 0 7 0 0 0 0
   6 0 0 1 9 5 0 0 0
   0 9 8 0 0 0 0 6 0
   8 0 0 0 6 0 0 0 3
   4 0 0 8 0 3 0 0 1
   7 0 0 0 2 0 0 0 6
   0 6 0 0 0 0 2 8 0
   0 0 0 4 1 9 0 0 5
   0 0 0 0 8 0 0 7 9
   ```
   AC-3 alone solves this one. Harder puzzles fall through to backtracking.
3. Run it:
   ```bash
   python3 sudoku.py
   ```

To run the browser demo instead, serve the `demo` folder from the repo root and open http://localhost:8000:

```bash
python3 -m http.server -d demo
```

## Team

Romin Gandhi, Jenish Bharucha, Nakul Patel, Arsh Patel, Dhairya Patel, Paarth Bagga, Devarth Trivedi, Gleb Silin, Emmet Currie, Parker Riches

Built as coursework for CP 468 at Wilfrid Laurier University. Please do not copy for academic submissions.
