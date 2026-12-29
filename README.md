# Highline: Tavern of Fortunes

Original fantasy push-your-luck card game. Play five rounds solo against 1–3 computer rivals or with a named friend in two-player pass-and-play mode. Highest total wins. All players see the public hands; a handoff prompt marks each local turn. After each local draw, an animated card reveal shows the result and points until the drawing player continues; power choices resolve before handoff.

## Deck: 72 cards
52 numbers (1–10: 1, 2, 3, 4, 5, 5, 7, 7, 9, 9 copies) and 20 powers. Number face values score, with +3 for each active adjacent pair. A duplicate busts the unprotected hand.
- Vault ×4: protect one number, or reserve protection for your next number.
- Lockout ×3: force an active rival to bank.
- Firefly ×3: +5 points on a safe bank.
- Wayfinder ×3: draw the revealed next card or send it to the bottom.
- Ward ×3: discard one duplicate without busting.
- Lantern ×2: +2 per adjacent pair on a safe bank.
- Hex ×2: hold for a later turn in the same round; play instead of drawing or banking, and choose an active rival who must draw on their next turn. Multiple Hexes require one draw each.

Powers appear in the hand as full-size illustrated cards. Player panels show cumulative scores; click to inspect strategy and details. Play online at https://stationsix.github.io/card-game-lab/. Run locally with `npm start` (Python 3) and test with `npm test` (Node 20+). Original fantasy art is in assets; GitHub Pages deploys main.

Tap a power in your own hand on your turn to inspect it. Spent Wards and played Hexes are marked. Lockout targets acknowledge their result before the device is returned.
