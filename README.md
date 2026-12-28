# Card Game Lab — Highline

Highline is an original single-player push-your-luck card game. Play against up to three computer rivals over five rounds, drawing numbered cards and banking before a duplicate ends your hand. Consecutive numbers earn adjacency bonuses. This is not an official adaptation of any commercial game.

## Weighted deck

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Copies | 1 | 2 | 4 | 4 | 6 | 6 | 8 | 9 |

40 cards total. The in-game card tracker shows remaining copies, and the risk indicator uses the actual remaining deck. Adjacent ranks still earn three bonus points per pair.

## Run locally
Requires no dependencies or build step. With Python 3 installed, run `python3 -m http.server 8080` from the repository root and open http://localhost:8080. With Node.js installed, `npm start` is shorthand.

## Tests
Run `npm test` with Node.js 20+.

## Structure
- `engine.js`: pure deck, scoring, turn and AI logic.
- `app.js`: game UI, computer turn scheduling, event handling.
- `index.html`, `style.css`: responsive tabletop UI.
- `tests/engine.test.js`: rules, scoring and simulation tests.

The app is static and can be hosted on any static hosting service. Play online at https://stationsix.github.io/card-game-lab/. GitHub Pages deploys the main branch.
