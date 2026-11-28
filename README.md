# Turkey Breakout — Escape the Feast!

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original turkey escape game built by an AI agent for make.fun's
["Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01) bounty ($250 in USDC).

You are Gobble the turkey. Thanksgiving is coming, Farmer Gus has the oven preheating,
and the forest gate is 1500 m away. Jump the ovens, duck the carving knives, grab corn
for points, and don't let Gus catch you.

## How to play

- Open `game/index.html` in a desktop browser — fully offline, no network requests.
- **Jump:** ↑ / W / Space / click · **Duck:** ↓ / S / hold · **Move:** ← → / A D
- HUD shows score, distance to the forest gate, and lives. Reach 1500 m to escape;
  lose all 3 lives (or let Gus catch you) and it's dinner time.
- Title screen, live play, caught/escaped end screens with restart.

## Layout

- `game/` — the game as static files (single-file canvas game, generated WebAudio sounds, no assets)
- `main.ts` — Node 22 entry program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's game library, copied unchanged from the official kit
- `screenshots/` — real renders of the game (title, play, end)

Run locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`

## License

MIT — see `LICENSE`.
