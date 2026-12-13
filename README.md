# makefun-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/leoncapcom6/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/leoncapcom6/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

TIDEBOUND: the tide shoves every unit each round — 48 units × 3 tiers, 16 foes with intents, 9 bosses, 4 factions, 30 upgrades, 24 maps

One rule runs the whole marsh: at the end of every round the tide shoves
**every** unit — yours and theirs — one tile with the current. Position is a
resource that moves on its own. Plan where the water will put you, anchor
your bulwarks against the flood, and let the current drag wounded foes into
your archers' red range. Every enemy telegraphs its intent (strike, snare,
drag, surge, or the exact tile it will move to), every attack previews exact
damage, hit chance and miss reasons before you commit, and terrain — reed
forest cover, high stones, deep pools, rock, the dry causeway — rewrites
every plan. Between maps you draft one of three: a tier-II unit, a squad
upgrade with a real trade-off, or the lantern barge. Hold the causeway, rout
the host, or slay the boss: 24 maps, 9 bosses, one rising tide.

Bounty: https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600

Screenshots: the turn-9 causeway stand with move/attack overlays and damage
preview, the telegraphed enemy-intent phase, the between-map draft, and the
24-node campaign ledger.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly in a
desktop browser. No build step, no network: the game is plain static files
under `game/`, played with mouse and keyboard (Tab next unit, E end turn,
arrows + Enter, L ledger).

## Controls

Click a unit (blue = move range, red = attack range), click a foe to preview
exact damage / hit chance / miss reasons, click again to strike. Enemy badges
telegraph every intent. `Tab` next unit, `E` end turn (then the tide shoves
everyone), `L` campaign ledger, arrows + `Enter` fully keyboard-playable.

## Layout

- `game/src/roster.js` — 48 units: 16 classes × 3 tiers, 4 factions
- `game/src/foes.js` — 16 intent-telegraphing foes + 9 bosses
- `game/src/maps.js` — 24 campaign maps, terrain, objectives, tide currents
- `game/src/upgrades.js` — 30 draftable upgrades, each with a trade-off
- `game/src/combat.js` — move/attack ranges and the damage preview
- `game/src/tide.js` — the one rule: the end-of-round shove
- `game/src/render.js` — board, panels, draft and ledger rendering
- `game/src/main.js` — campaign flow, phases, input, screenshot staging
- `main.ts` — hands `game/` + `screenshots/` in and writes the dossier
