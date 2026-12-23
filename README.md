# Lantern Loop Grand Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/alenoathera/best-kart-racer-01-run-20261222/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/alenoathera/best-kart-racer-01-run-20261222/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Lantern Loop Grand Prix** is a zero-dependency offline pseudo-3D night kart racing game rendered entirely in HTML5 Canvas with synthesized WebAudio sound effects.

## How to Run

Requires Node.js 22+ (runs TypeScript natively):

```bash
node serve.ts
```

Optional custom port:

```bash
node serve.ts 4173
```

Then open `http://127.0.0.1:3000` (or your chosen port) in any modern browser.

To bundle the entry and generate `dossier.json`:

```bash
MAKEFUN_OUTPUT_DIR=/tmp/out-kart node main.ts
```

## How to Play (Controls)

- **Drive & Steer**: `Arrow Keys` or `W A S D` (or on-screen `<`, `>`, `GAS` buttons)
- **Drift & Mini-Boost**: Hold `Shift` (or `DRIFT` button) while steering into a turn to charge sparks, then release for a speed burst
- **Use Item**: `Space`, click the top-center item slot, or tap the `ITEM` button
- **Start / Restart**: `Enter` or click on Title screen; `R` to restart race
- **Pause / Mute**: `P` or `Esc` to pause; `M` to mute/unmute WebAudio synthesizer

## Items

1. **Tailwind Kite** — Unleashes a high-speed wind surge and ignores off-road grass drag.
2. **Bubble Shield** — Surrounds your kart in a protective barrier that absorbs one bump or puddle slow.
3. **Magnet Lantern** — Projects a golden tether toward the nearest rival ahead, pulling you forward.
4. **Puddle Slick** — Drops a glowing trap behind your kart that spins and slows rivals on contact.

## Features

- **Pseudo-3D Road Engine**: Smooth segment projection with sweeping curves, elevation hills, checkered start/finish gantry, lantern arches, swaying orange paper lanterns, moonlit parallax mountains, and twinkling night stars.
- **8-Kart Grand Prix**: Player plus 7 AI rivals (`Akari`, `Kenji`, `Sora`, `Hana`, `Taro`, `Mika`, `Ren`) with racing lines, light rubber-banding, kart bump collisions, and live race standings over 3 laps.
- **High-Contrast HUD**: Large position badge, lap counter, race timer, held/active item slot, closed-circuit minimap with racer dots, speedometer with boost gauge, countdown start lights, and full race results screen.
- **Synthesized WebAudio**: Procedural engine hum, countdown beeps, pickup chimes, boost whoosh, bump thud, and finish fanfare with zero external audio files.
- **Deterministic Shots**: `?shot=cover`, `?shot=grid`, `?shot=drift`, and `?shot=finish` query modes for reproducible frame inspection.
