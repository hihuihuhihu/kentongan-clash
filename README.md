# kentongan-clash

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hihuihuhihu/kentongan-clash/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hihuihuhihu/kentongan-clash/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Kentongan Clash** is an original card duel about an Indonesian kampung night watch. You are the petugas ronda; across the guard-post table lurks the Bayangan Malam, the Night Shadow. Play cards with your Semangat (energy), read its telegraphed intent, and raise the kentongan Alarm: every beat of the hollow log drum fills the meter, at Alarm 8+ your shout of "MALING!" lands for double damage, and at eleven beats the whole village wakes with torches, dealing damage and stunning the shadow. Guard with a sarong, rest with wrapped rice, reveal its hand with a flashlight — then finish it before dawn, or before it finishes you.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — or open game/index.html directly in a desktop browser
```

Click a card (or press 1–5) to play it, E ends your turn, M mutes. The game is plain static files under `game/` with no network requests, no build step, and no libraries: every figure, card and sound is drawn or synthesised from code.

## Layout

- `game/index.html` — the page; loads the modules below
- `game/src/cards.js` — the card catalogue, suits, deck recipe and enemy moves
- `game/src/engine.js` — the rules: turns, alarm, shout combo, telegraphed enemy AI
- `game/src/render.js` — the kampung night scene, blocky figures and readable cards
- `game/src/audio.js` — WebAudio kentongan beats and effects, no audio files
- `game/src/main.js` — input, animation timing and screenshot staging
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `screenshots/` — four real renders of the game

MIT licensed. Original idea, names, art and sounds throughout.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x5c56fak&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
