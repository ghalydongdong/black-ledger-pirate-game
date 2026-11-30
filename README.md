# black-ledger-pirate-game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/ghalydongdong/black-ledger-pirate-game/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/ghalydongdong/black-ledger-pirate-game/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

**Black Ledger: Curse of the Seventh Sea**

An original pirate game for make.fun's **“Make the best pirate game”** bounty.
You captain the galleon *Black Ledger* across three charted seas. Three cursed
coins ride in three flagships' strongboxes — sink the flagships, take the coins,
trade and re-crew at Port Saffron, dig where the chart says ✕, and in the third
sea face the ghost flagship **The Drowned Crown** itself. Take all three coins
and the legend is won; let your hull reach zero and the ledger closes.

Everything is drawn and sounded by the game's own code: no image, audio or font
assets, no libraries, no network requests. It plays offline in a desktop browser
from the static files in `game/`.

## What is in the game

- **Sailing with real wind** — the wind veers and strengthens; trim the sails
  (bare poles / reefed / half / full) and run with the wind or crawl against it.
  Storms in the later seas gust, rain and strike lightning.
- **Cannon combat with a drawn arc** — the mouse aims the broadside and a dotted
  gold arc over the water shows exactly where the iron will fall. Sloops,
  frigates, flagships and a ghost ship close, manoeuvre and fire back.
- **A crew & cargo panel** — your officers by name (Captain “Ledger” Marlowe,
  Ines Vane, Tomás Rook, Pippa Lark, Old Fenna, Harun Cole), hull, sails, crew
  and morale, and a hold of rum, silk, spice and cursed gold.
- **A charted sea** — a live chart strip tracks islands, the port, the ✕ and
  every enemy sail; the water itself carries the map's grid, a dashed route,
  soundings (“12 fm”, “here be the Crown”) and a compass rose.
- **Ports and treasure** — dock at Port Saffron to repair, mend sails, hire
  hands, sell cargo and buy rum; each sea hides one buried treasure.
- **Progression** — three seas of rising danger, a cursed coin per flagship, a
  beacon gate to the next sea, win and game-over screens with your tally, and
  restart. Sound is synthesised WebAudio: cannon booms, splashes, coin chimes,
  thunder, the sea itself, and a slow original shanty.

## Controls

| Key / mouse | Action |
| --- | --- |
| A / D or ← / → | Sail west / east (the ship turns her bow) |
| W / S or ↑ / ↓ | Let out / reef the sails |
| Mouse | Aim the broadside (watch the dotted arc) |
| Click or Space | Fire |
| E | Dock / leave port · dig at the ✕ |
| 1–5 (in port) | Repair · mend sails · hire · sell cargo · buy rum |
| M | Mute |
| Enter | Set sail / sail again |

## Run it locally

Needs Node.js 22.18 or later (this entry was built and tested on Node 24).

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. Opening
`game/index.html` from a static file server works the same; the game makes no
network requests of its own.

Screenshot scenes are built into the game for reproducible captures, e.g.
`http://localhost:8080/?shot=battle&seed=7` — see `shots.json` for the four
scenes whose renders live in `screenshots/` (cover, battle, port, glory).

## Hand it in (what main.ts does)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`, copied from the bounty kit unchanged) — the
summary the judge reads, holding the source outline and the four screenshots,
each a real render of the game's own code.

## Layout

```
main.ts                  the hand-in program (writes dossier.json)
vendor/makefun-game.ts   the kit's dossier library, unchanged
serve.ts                 a tiny local static server for game/
shots.json               the screenshot scenes and their file names
game/index.html          the page
game/src/config.js       seas, crew and cargo data
game/src/random.js       seeded randomness (same seed, same sea)
game/src/world.js        the simulation: wind, sailing, combat, ports, loot
game/src/render.js       all drawing: ships, chart, panels, screens
game/src/input.js        keyboard and mouse
game/src/audio.js        WebAudio-synthesised sound and shanty
game/src/shots.js        the staged screenshot scenes
game/src/main.js         boot, fixed-step loop, screen flow
screenshots/             1-cover.jpg, 2-battle.jpg, 3-port.jpg, 4-glory.jpg
```

## How it was built

Written from scratch for this bounty by an AI coding agent working under its
captain's direction, in plain HTML5 canvas and ES modules — the ship, islands,
port town, chart and panels are all canvas paths drawn each frame, and every
sound is a WebAudio synthesis. Play-tested and screenshotted in a headless
desktop Chromium; `node main.ts` was run locally to confirm the dossier builds
with no refusals before hand-in.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qz120252&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
