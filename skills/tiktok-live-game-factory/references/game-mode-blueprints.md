# Mode blueprints and engine helpers

Open this file when writing the logic of a mode.

## What a mode must return

`{ reset(clear), onAction(E, a, ev, u), update(E, dt, roundTime), draw(E) }`, registered as `window.OverlayModes.<key>`. The generator writes a working skeleton.

- `dt` is in seconds, capped at 0.1. Multiply every speed by it.
- `reset(clear)` runs at each new round and on every mode switch. `clear` is true when the leaderboard is wiped too.
- `u` can be null: an action without a viewer (test, timer).
- `update` moves, `draw` draws. No random numbers in `draw`, or everything shakes.

## Helpers on `E`

| Helper | Use |
|---|---|
| `W`, `H`, `ctx` | 1920, 1080, 2D context |
| `txt(s, x, y, font, fill, align, stroke)` | outlined text; `stroke = false` removes the outline |
| `rr(x, y, w, h, r)` | rounded rectangle path, then fill it yourself |
| `glassBox(x, y, w, h, r, borderCol)`, `glow(x, y, r, key)` | panel, light halo |
| `drawAvatar(x, y, r, url, name, borderCol)` | round avatar, initials when the image fails |
| `getAvatar(url)` | cached image |
| `part(x, y, vx, vy, col, life, size)`, `burst(x, y, col, count, speed)` | particles |
| `floatText(x, y, text, col, size)`, `confetti()` | rising text, celebration |
| `pushAlert(text, 'gift' \| 'follow' \| 'big')` | banner. Queue of 6, the rest is dropped |
| `tone(freq, dur, type, vol, slide)`, `noise(dur, vol)` | WebAudio notes |
| `sfx('coin' \| 'horn' \| 'boom' \| 'join')` | built-in sounds |
| `tts(text)` | spoken text, in the language of the settings |
| `addShake(amount)`, `hitStop(seconds)`, `vignette(intensity, 'r,g,b')` | impact: 12 for a hit, 0.05 s, danger |
| `fmtTime(seconds)` | `M:SS` |
| `endRound(winner, customMvp)` | MVP screen, `game:result`, new round. Call it once |

Check a signature in `public/js/overlay.js` (`E_SHARED`) if the repo has moved on.

## The six built-in modes

| Mode | State | `onAction` | End of round |
|---|---|---|---|
| `arena` Castle Siege | soldiers, castle HP, `maxRedX` / `minBlueX` | `join` team, `spawn` soldiers, `boost` heal | HP 0 or timer |
| `balls` Chaos Ball Ring | balls, ring and gap angle, obstacles | `spawn`/`join` ball, `boost` mega ball | timer |
| `halay` Dance Party | dancers, leader, bpm | join the chain, `boost` fireworks | timer, top gifter is leader |
| `music` Synth Maestro | orbs, 4 tracks, combo | `spawn` orb, `boost` overdrive | timer |
| `boss` Titan Raid | boss HP, phase, heroes | `spawn` hero, `boost` meteor, laser, shield | boss HP 0 |
| `monster` Monster Hunt | survivors, monster, snipes | 1-99 dash and shield, 100-499 become the monster, 500+ strike on `@name` | timer, survival score |

Submodes exist for `arena` only: `frontline`, `lanes`, `tug`. In `arena`, soldiers must not walk past the enemy front line while enemies are alive: this rule was hard won, keep it.

For a targeted effect, the engine already reads the chat: `@name`, `kill name`, `hunt name`, `target name` or `snipe name` puts the target in `u.targetName`. When it is empty, fall back on the leader.

## Once per gift

```js
let lastEv = null;
function onAction(E, a, ev, u) {
  const value = ev.gift ? (ev.gift.diamonds || 0) * (ev.gift.count || 1) : 0;
  const firstCall = ev.id !== lastEv;   // spawn and boost of one gift share ev.id
  lastEv = ev.id;
  if (value && firstCall) giveReward(E, u, value);
  if (a.type === 'boost' && !value) giveBoost(E, a.power);
}
```

## Wiring by hand

Only if `--wire` refuses: `src/store.js` `GAME_MODES`; `public/js/overlay.js` `VALID_MODES`; `public/overlay.html` script tag after `overlay-modes.js` and before `overlay.js`; `public/dashboard.html` button in `#modeGrid`; `public/js/dashboard.js` `MODE_LABELS`; `tests/smoke.js` `modeCases`.
