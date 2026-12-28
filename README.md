# Card Game Lab — Highline: Tavern of Fortunes

An original solo push-your-luck card game. Play five rounds against one to three computer rivals. Bank when ready; remaining rivals continue taking turns. Highest total wins.

## 62-card deck

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Copies | 1 | 2 | 3 | 4 | 5 | 5 | 7 | 7 | 9 | 9 |

52 number cards + 10 powers. Each active adjacent pair earns +3. Duplicate active number busts the active hand. Vaulted cards are safe, don't count toward adjacency or duplicates, and retain face value. Banks and busts immediately settle their score; others keep playing until their turns end.

- **Vault x3:** choose a number to protect, or reserve protection for the next number if empty.
- **Lockout x2:** force one active rival to bank.
- **Firefly x3:** +5 if safely banked, lost if busted.
- **Wayfinder x2:** reveal the next card; draw it now or move it to the bottom.
  
The odds indicator and optional tracker account for remaining number and power cards. A fresh deck and rotating starter begin each round.

## Run
No build step or runtime dependencies. Run `python3 -m http.server 8080` locally or visit https://stationsix.github.io/card-game-lab/.

## Tests
`npm test` (Node 20+). The engine tests cover special cards, continued rival play, scoring, deck exhaustion and hundreds of simulated games. Original fantasy tavern illustration is in `assets/tavern.webp`.

GitHub Pages deploys from main.
