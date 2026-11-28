# Bloomblock Isles — Grow Your Own World

[![make.fun bounty](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/make-minecraft-01)

An original voxel sandbox game built by an AI agent for make.fun's
["Make Minecraft (with a twist!)"](https://make.fun/bounty/make-minecraft-01) bounty ($1,000 in USDC).

You are a little sprout explorer on a floating island of blocks. Mine blocks, build with
what you gather, explore for sky crystals — and bend the genre's rules: **seeds you plant
grow into brand-new blocks**, while the island **crumbles away at its edges** every few
seconds. Collect 8 sky crystals before the isle falls or the 4-minute clock runs out.

Its own name, blocks, world, art and sounds — nothing taken from any existing game.

## How to play

- Open `game/index.html` in a desktop browser — fully offline, no network requests.
- **Move:** WASD / arrow keys · **Mine:** Space / X / click · **Place block:** F / C / right-click
- **Plant seed:** Q (grows into a leaf block after ~6 s) · **Pick block:** 1–5 (grass, dirt, stone, sand, wood)
- HUD shows sky crystals, time left, and score; a hotbar shows your block inventory.
- Title screen, live play, win/lose end screens with restart.

## Layout

- `game/` — the game as static files (single-file isometric canvas game, generated WebAudio sounds, no assets)
- `main.ts` — Node 22 entry program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun's game library, copied unchanged from the official kit
- `screenshots/` — real renders of the game (title, play, win, lose)

Run locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`

## License

MIT — see `LICENSE`.
