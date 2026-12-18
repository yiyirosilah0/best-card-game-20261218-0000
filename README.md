# Brinebanner — Duel of the Dawn Market

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/yiyirosilah0/best-card-game-20261218-0000/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/yiyirosilah0/best-card-game-20261218-0000/reward.svg)

Entry for the make.fun bounty **"Make the best card game"**:
<https://make.fun/bounty/best-card-game-20261218-0000>

A dawn harbor market, two captains, three lanes. **Brinebanner** is an
original lane-duel card game: outbid the rival captain across the
Harbor, Market Row and Lighthouse, win lanes to deal damage, and strike
their banner before the seventh round ends.

## The game

- **Four suits, values 1–9** (36-card deck): Anchor (teal), Lantern
  (amber), Shell (coral) and Wave (blue). Card cost is 1 coin for
  values 1–3, 2 coins for 4–6, 3 coins for 7–9; power equals value.
- **Three lanes**, each favoring one suit for +2 power: Harbor favors
  Anchor, Market Row favors Lantern, Lighthouse favors Wave. Shell
  cards get +1 power anywhere.
- **Suit abilities**, printed on every card: Anchor *Guard* grants +1
  shield, Lantern *Spark* grants +1 coin, Shell *Mend* heals 1, Wave
  *Surge* gains +1 power when played while behind in that lane.
- Both captains start at **20 life** with a 5-card hand. Coins refill
  each round (3 in round 1, up to 7). Play any affordable cards, end
  your turn, and the AI captain answers card by card, contesting lanes.
- Lanes then resolve one by one: the higher total wins the lane and
  the loser takes the difference as damage (shield absorbs first).
  Score is 5 per lane won plus damage dealt. Win by reducing the rival
  to 0 life, or by leading on life after round 7 (ties go to lanes
  won, then score).

## How to play

- **Mouse:** click a card in your hand, then click a lane to play it.
  Click **END TURN** when done, **HOW TO PLAY** for the rules overlay.
- **Keyboard:** Left/Right or A/D select a card, **1/2/3** play it to a
  lane, **Enter/Space** confirm, **E** end turn, **H** help, **M**
  mute, **P** pause, **R** restart.

Everything is procedural: canvas art drawn from code (dawn harbor,
market awnings, string lanterns, hand-drawn suit icons), WebAudio synth
sound effects, no external assets, no network. Works offline.

## Run it

```sh
node serve.ts          # http://127.0.0.1:8138/   (?shot=1..4 for screenshot poses)
node main.ts           # hand-in: copies game/ + screenshots/ to the output dir and writes dossier.json
```

## Layout

- `game/index.html` — page shell (1280×720 canvas, scales to fit)
- `game/art.js` — procedural art: harbor scene, cards, suit icons, avatars
- `game/game.js` — game state, AI captain, input, HUD, sound, screenshot poses
- `screenshots/` — four 1280×720 renders of the game itself
- `main.ts` — make.fun hand-in program; `vendor/makefun-game.ts` — kit library (unchanged)
- `serve.ts` — tiny static server for local play; `shots.json` — screenshot list

## License

MIT — see [LICENSE](LICENSE).
