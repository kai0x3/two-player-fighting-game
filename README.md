# Ember Clash

[![Ember Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kai0x3/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kai0x3/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game that runs offline in a desktop browser from static files — no network, no build step. Four original fighters, three original arenas, best-of-3 rounds with a 60-second timer, hitstop, hit sparks, screen shake, KO slow-mo and synthesized sound effects. Built for the [make.fun bounty: Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

## How to play

Click **START FIGHT**, pick a fighter for each side, choose an arena and a mode, then fight. First to win 2 rounds takes the match.

**Player 1** — A/D move · W jump · S block · F light · G heavy · H special · R dash
**Player 2** — ←/→ move · ↑ jump · ↓ block · `,` light · `.` heavy · `/` special · Right Shift dash

ENTER starts / rematches, ESC returns to the title screen. Mouse works on every menu button.

## Fighters

| Fighter | Style | Special (costs 50 meter) |
|---|---|---|
| **Kira, Ember Blade** | Balanced sword-dancer | **Ember Wave** — a rolling fireball that crosses the stage |
| **Taro, Stone Guardian** | Slow, heavy, huge damage | **Boulder Rush** — a shoulder-first charge across the stage |
| **Yuna, Gale Dancer** | Fastest, longest reach | **Cyclone Rise** — a rising spinning kick that launches the foe |
| **Ren, Shadow Fox** | Tricky, mid-range | **Foxfire Spin** — a low spinning sweep that hits all around |

Every fighter has a fast short light attack, a slower long heavy attack, a block that reads (chip damage only), a dash and a jump. Meter builds when you land hits and take them; at 50+ the special is ready.

## Modes and arenas

- **2-Player Versus** — both players on one keyboard, one screen.
- **CPU Opponent** — Easy, Normal or Hard. The CPU reacts slower on Easy, blocks and reads you more on Hard.
- **Arenas** — Rooftop at Dusk, Lantern Market, Misty Dojo Courtyard. Each has its own palette and backdrop that never crowds the fighters.

## Feel

Hits freeze the action for a few frames (hitstop), heavy hits shake the screen, sparks burst on contact, a KO triggers slow motion and a **K.O.!** banner, and every sound is synthesized live with WebAudio — no audio files.

## Run locally

```sh
cd game
python3 -m http.server 8080
```

Then open <http://localhost:8080> in desktop Chrome. Any static server works; the game loads nothing from the network.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, staged deterministically with `?shot=cover|special|select|ko` and taken in headless Chrome.

## License

MIT — see [LICENSE](LICENSE).
