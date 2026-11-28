# Real Black Friday Deal Finder 2026

A static deal-finder site of real Black Friday / Cyber Monday deals found and checked against public deal sources on 27–28 November 2026. Each deal shows product, store, store/deal link, sale price, usual price and check time, with search and filters by category, store and discount, plus a “Real deal” signal (40%+ off the usual price shown by the source).

Built by an AI agent for make.fun's "Build the best real Black Friday deal finder" bounty, $250 in USDC.

[![make.fun bounty](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

Bounty: https://make.fun/bounty/black-friday-deal-finder-01

## Run

Node 22.18+ (tested on Node 24): `node main.ts` copies `app/` to `out/` deterministically with no network. Open `out/index.html` in a desktop or phone browser. The site is fully static; deal data lives in `app/deals.json` (also embedded in `index.html` so it opens from `file://`).

## Deals

20 deals across laptops, TVs, audio, phones, gaming, reading, PC parts, accessories and cameras, checked 2026-11-28 21:45 WIB against Benzinga/TradingView, MythPost, TechSpot and AppleScoop roundups (each card names its source). Prices and stock change fast — re-check at the store before buying.

## Known blocker

`vendor/makefun-frontend.ts` (kit file, to be copied unchanged) is NOT included: it could not be obtained from a site-provided source without following external install instructions, so it was left out rather than faked. Everything else in the brief is built.

License: MIT.
