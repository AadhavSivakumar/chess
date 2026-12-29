# Chess Trainer

Live at https://aadhavsivakumar.github.io/chess/

A personal chess learning app that runs locally in the browser. It focuses on openings and also covers tactics and practice games.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173/. Requires Node 18 or newer.

Pushing to `main` deploys the app to GitHub Pages through `.github/workflows/deploy.yml`.

## What is in it

- **Learning path**: nine units and 19 lessons in a set order: check and safety, the basic checkmates, opening principles, core tactics, opening traps, king-and-pawn endings, a beginner repertoire, rook endgames, then playing and reviewing games. Each lesson has a short explanation, rules of thumb, and tasks in the rest of the app (puzzles by theme, drills, courses, gauntlets). The tasks tick themselves off as you complete them. The order and content follow Bobby Fischer Teaches Chess, Capablanca's Chess Fundamentals, Chernev's Logical Chess: Move by Move, Seirawan's Winning Chess Tactics, Silman's Complete Endgame Course, the Steps Method, chess.com's beginner study guides (NM Dane Mattson, NM Robert Ramirez), and Lichess Practice. All of these are listed on the page.
- **Endgame drills**: eight positions you play out against Stockfish at full strength. They cover the queen, two-rook and rook mates, the rule of the square, the king in front of its pawn, the opposition, and the Lucena and Philidor positions. Every move is checked: a stalemate or a move that throws away the win (or the draw) ends the attempt and shows the better move.
- **Openings**: seven beginner courses (Italian Game, London System, Queen's Gambit, 1...e5, Caro-Kann, 1...d5, and famous traps), 30 lines in total. Every line carries chess.com's name and ECO code for the position it reaches. Study a line with move-by-move explanations, then practise it from memory. Spaced repetition brings back the lines you miss sooner and the ones you know later.
- **Catalogue**: all 2,644 named openings and variations in the book (chess.com's names), grouped into 97 opening families, each with its ECO code and defining moves.
- **Explorer**: look up any of about 2,600 named openings by name or ECO code and step through them on one board, with the engine's evaluation and best move alongside. A toggle switches between two views of the position:
  - *Book moves* lists every book move and the opening it leads into.
  - *Move map* follows one piece at a time: click it to see every move it can make, which named opening each one leads into, the opening families further down that road, how the opponent usually answers, and the engine's evaluation and reply. Hover a move to see it and the expected answer as arrows.
- **Gauntlets**: five runs of challenges (early queen attacks, Italian Game traps, tricky gambits against White, basic defenses as Black, basic setups as White). The opponent plays a known opening or trap and you must find the standard defense at each turn, with three lives per run. Other moves that hold up are accepted, with the usual move shown. After every good move the engine's three best moves appear next to yours, and you can ask for them before you move too. Any move can be undone; a life it cost stays lost, and undoing after the run has ended is practice that does not change the result. Every taught move is checked with Stockfish by `npx vite-node scripts/check-gauntlets.ts`.
- **Coach**: play the engine while Stockfish grades each of your moves (book, best, excellent, good, inaccuracy, mistake, blunder) by how much it changed your winning chances. It explains what went wrong (the piece you hang, the mate you allow, the capture you missed), and shows the better move and line. The opponent holds its reply until you press Continue when there was a better move (or always, or never: it is a setting), and the grade and best move stay on screen until your next move. "Show on board" goes back to the position before your move with the best move drawn in. Any move can be taken back. Includes hints, an accuracy score and move-by-move review.
- **Play**: play against Stockfish at seven levels, from any starting position (for example the end of a line you just learned). Includes hints, take-backs and an evaluation bar.
- **Puzzles**: about 2,400 tactics puzzles rated 400 to 1800, picked to match your puzzle rating and filterable by theme (link straight to a theme with `#/puzzles?theme=fork`).

Progress is stored in the browser's local storage. Use the backup buttons on the home page to save or move it.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/data/courses.ts` | The opening courses. Add a line by writing its moves with `{comments}`. |
| `src/data/path.ts` | The learning path: units, lessons, tasks and sources. |
| `src/data/drills.ts` | Endgame drill positions, goals and technique notes. |
| `src/data/openings.json`, `src/data/puzzles.json` | Generated data (see below). |
| `src/lib/` | Spaced repetition, storage, the Stockfish wrapper, opening book and puzzle logic. |
| `src/components/`, `src/pages/` | The board, the trainer and the pages. |
| `scripts/` | Data generation and the script that copies Stockfish into `public/engine`. |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app with hot reload. |
| `npm run build` | Typecheck and build to `dist/`. |
| `npm test` | Run the unit tests. They check that every course line and every bundled puzzle is legal. |
| `npm run data` | Rebuild the opening book from `data/chesscom-openings.tsv`. |
| `python3 scripts/fetch-chesscom-openings.py` | Re-crawl chess.com's public opening pages into that TSV (slow, about two hours; resumable). Then run `npm run data` and `npx vite-node scripts/sync-course-names.ts` to rename course lines. |
| `npm run data:puzzles` | Regenerate the puzzle set from the Lichess puzzle database (needs `curl` and `zstd`). |

## Credits

- Board: [chessground](https://github.com/lichess-org/chessground) (GPL-3.0). Rules: [chess.js](https://github.com/jhlywa/chess.js).
- Engine: [Stockfish](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0).
- Opening names and ECO codes: [chess.com's opening pages](https://www.chess.com/openings).
- Puzzles: [Lichess open data](https://database.lichess.org/) (CC0).
