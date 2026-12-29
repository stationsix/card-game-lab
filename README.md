# Highline: Tavern of Fortunes

Original fantasy push-your-luck card game. Play five rounds solo against 1–3 computer rivals or with a named friend in two-player pass-and-play mode. Highest total wins. Private reserve cards stay concealed until spent; local handoffs block the previous player's hand. A draw reveal stays on screen until acknowledged.

## Deck: 78 cards
52 numbers (1–10: 1, 2, 3, 4, 5, 5, 7, 7, 9, 9 copies) and 26 powers. Number face values score, with +3 for each active adjacent pair. Five, seven, and ten different active numbers earn +5, +10, or +20 (highest only); ten automatically banks. A duplicate busts the unprotected hand.

Public powers:
- Vault ×4: protect one number, or reserve protection for the next number.
- Lockout ×2: target chooses immediate bank or one final draw before banking; if no rival is active, gain +3 on a safe bank.
- Firefly ×3: +5 points on a safe bank.
- Wayfinder ×3: privately draw the revealed next card or send it to the bottom.
- Lantern ×3: +3 per adjacent pair on a safe bank.

Private reserve powers:
- Ward ×3: automatically discard one duplicate without busting; revealed once spent.
- Hex ×2: play instead of drawing or banking; target must draw on their next turn. Unused Hex earns +2 only on a safe bank.
- Second Chance ×2: after Wards are exhausted, a duplicate triggers Second Chance and safely banks the surviving hand.
- Mirror ×2: accept or reflect an incoming Hex or Lockout; a reflected attack cannot be reflected again.
- Lucky Clover ×2: play instead of drawing or banking, privately peek at two cards, keep one and discard the other.

All unused powers expire at the end of a round. Public scores exclude unspent Hex bonuses until banking. The tracker shows exact remaining number counts and starting power copy counts, not hidden power identities. AI opponents use public information plus their own private cards, not opponents' reserves. Pass-and-play uses privacy screens on the shared device (not security against browser developer tools). Settings toggle the risk meter, learning tips and card tracker.

Play online at https://stationsix.github.io/card-game-lab/. Run locally with `npm start` (Python 3) and test with `npm test` (Node 20+). Original fantasy art is in assets; GitHub Pages deploys main.
