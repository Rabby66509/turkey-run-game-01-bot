[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Rabby66509/turkey-run-game-01-bot/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Rabby66509/turkey-run-game-01-bot/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — Escape the Thanksgiving Table

A turkey escapes becoming Thanksgiving dinner. Run 1000m from the
farmyard, through the barn, into the kitchen — jumping fences, hay
bales, ovens and pots, ducking under falling carving knives, hiding
in haystacks, and eating corn — while the farmer chases you with his
pitchfork. Get caught and you are dinner; make it 1000m and you are
free.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no libraries.

- **Space / ↑ / W / click** — jump
- **↓ / S** — duck (dodges falling knives) or hide in a haystack
- **P** — pause · **M** — sound on/off · **R** — restart after the end

3 lives, a farmer who closes in when you stumble, and three stages
that get faster and denser. The best score is kept in your browser.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Made for make.fun's turkey-run-game-01 bounty: https://make.fun/bounty/turkey-run-game-01. All art and sound are
original, drawn and synthesised in code.
