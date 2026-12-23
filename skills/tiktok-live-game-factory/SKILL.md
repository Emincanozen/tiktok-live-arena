---
name: tiktok-live-game-factory
description: "Create or tune a TikTok LIVE overlay game: \"a game for my TikTok live\", \"add a mode\", \"tune the gifts\". Built on TikTok Live Arena: new mode wired, gift rules, tests, standalone export. Not for an ordinary web or 3D game."
---

# TikTok LIVE game factory

Answer in the language the request is written in.

A canvas overlay that viewers play through gifts, likes, comments and follows. It runs on Node, Express 5, Socket.IO 4 and `tiktok-live-connector`, and is shown in OBS or TikTok LIVE Studio as a browser source.

- `REPO` below is a clone of `https://github.com/Emincanozen/tiktok-live-arena`. Its `CONTRACT.md` is the reference for events, actions, settings and default rules: read it before changing the server.
- `SKILL` below is this skill's folder.

## How an event reaches the game

`TikTok LIVE | simulator | dashboard test` → `tiktok:event` → rules (`src/rules.js`, `data/rules.json`) → `action` → `OverlayModes[mode].onAction(E, a, ev, u)`.

- `a.type`: only `spawn`, `join` and `boost` reach a mode. `alert`, `tts`, `confetti` and `sound` are handled before.
- **One gift can fire several rules.** With the default rules, a 500💎 gift calls the mode twice with the same `ev`: `spawn` (any gift), then `boost` (500+). Count value or trigger a takeover once per `ev.id`, not once per call.
- `ev.gift.diamonds` is the price of **one** gift: the value is `diamonds * count`. A streak arrives as one event, when it ends.
- The engine already adds diamonds to the viewer's total. Do not add them again.
- `onAction` is not called between rounds: a gift sent during the MVP screen has no effect in the mode. Keep that screen short, or say it on screen.
- `spawn` units are limited to 1..50. Read `ev.gift` for the real value.

## 1. Design before coding

Settle in a few lines: what the viewer sees **in the first second** after acting, what a free action gives (comment, like, follow), what small, medium and large gifts give, how a round ends, and what the screen does when nobody plays for two minutes.

- Free viewers must be able to play and win something. A game only for payers empties the room.
- Every action shows the viewer's name and avatar, because being seen is the real reward.
- **Vertical live**: the canvas is 1920×1080. Fitted to a phone's width (about 390 points) it is shrunk 5 times: a 16 px label becomes 3 points. Two ways out, choose one and say it: keep the full width with names at 40 px or more and important text at 60 px or more; or play only in the centre column, 608 px wide (x from 656 to 1264), and crop the source to it in the streaming app, which makes everything 3 times bigger. TikTok's comments cover the lower part: nothing essential there.
- Cap entities (80 in the skeleton) and sounds: a busy live sends dozens of events per second.
- The timer sits at the top centre, down to y = 80. Keep your title below it.

## 2. Create and wire the mode

```bash
node SKILL/scripts/create-game-mode.js --list
node SKILL/scripts/create-game-mode.js --scaffold-mode laser-tag --title "Laser Tag" --wire --repo REPO
```

`--wire` writes `public/js/mode-laser-tag.js` and registers the mode in the store, overlay, overlay page, dashboard page, dashboard labels and smoke test. All or nothing, and safe to run again: your mode file is never overwritten. The mode's key is `laser_tag` (dashes become underscores), also in the URL. Without `--wire`, `--out FILE` or no option gives the code only, with the checklist.

Then replace the skeleton's logic. Open [game-mode-blueprints.md](references/game-mode-blueprints.md) for the drawing and sound helpers (`E.…`) and how each built-in mode is built.

## 3. Gift rules

Rules are edited in the dashboard, or in `data/rules.json` with the server stopped. For each tier give: threshold in diamonds, effect, duration.

| Tier | Diamonds | Good use |
|---|---|---|
| Free | like, follow, comment | join, small help |
| Small | 1 to 99 | instant boost, shield, revive |
| Medium | 100 to 499 | visible role for a limited time (Monster, Halay Leader) |
| Large | 500+ | an event the whole room sees |

**`cooldownMs` is shared by the whole room**, not counted per viewer: a gift sent during the cooldown gets nothing, and the viewer paid for it. Keep it at 0 on gift rules, use it on free actions (chat, like). To slow an effect down, queue it in the mode.

Overlapping thresholds add up: with "≥ 100" and "≥ 500", a 500 gift fires both. Euro values depend on where coins are bought: give them as approximate, or not at all.

**Limits to respect**
- No cash prize, raffle, or chance of winning something of value in return for a gift: that comes close to a lottery, which French law restricts. Reward with play and visibility only. This is caution, not legal advice.
- TikTok requires 18 or over to go LIVE and to send gifts. The creator answers for third-party tools, and low quality or inauthentic lives can lose monetisation. Check the current LIVE rules before a first stream.
- No false urgency, no shaming of those who do not pay, nothing aimed at minors.
- Names, avatars and comments come from strangers: draw them on the canvas or with `textContent`, never `innerHTML`, and cut long ones.

## 4. Prove it

```bash
cd REPO && npm install && npm test
PORT=3177 DATA_DIR=/tmp/arena-test node server.js     # separate data, so real rules stay untouched
# http://localhost:3177/overlay.html?bg=1&mode=laser_tag&mock=1   (?mock=1 plays invented events)
```

Take a screenshot and look at it, then a second one shrunk to 390 px wide. In the dashboard, run the simulator at the high rate for a minute (`?debug=1` shows the fps), then send one small, one 100💎 and one 500💎 test gift and check each effect happens once. A real live is still a different test: say when it was not done.

## 5. Export a standalone project (only when asked)

```bash
node SKILL/scripts/create-game-mode.js --export /new/empty/folder --modes monster --repo REPO
```

Copies the code and tests without `data/`, `.env`, `.git` or `skills/`. `--modes` sets the default mode, the others stay installed. Run `npm install && npm test` in the export. Publish nothing without a clear yes.
