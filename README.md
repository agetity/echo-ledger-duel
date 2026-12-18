# Echo Ledger Duel

![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/agetity/echo-ledger-duel/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/agetity/echo-ledger-duel/reward.svg)

Entry for the [make.fun best card game competition](https://make.fun/c/best-card-game-20261218-0000).

**The one rule:** every card you play leaves an echo that strikes *you* next
turn for its cost — unless you cover it with a card of the same suit, which
silences the echo and refunds 1 ink. Big cards win fights, then bill you.

- 28 named cards across 4 suits (power / suit / ink cost on every face)
- 8 named rivals on a campaign ladder, clerk to king
- 3 modes: Campaign Ladder, Quick Duel, Echo Endless
- 14 feats and a duel log that remembers your record
- Rival hand and intent are face-up: read their threats, counter their echoes

## Play

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No network requests, no build step.

- Click a glowing card (or press 1–7) to play it
- Enter ends your turn; Esc returns to the ledger; M mutes

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original cards, rivals, art and code.
