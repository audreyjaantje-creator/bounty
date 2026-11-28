# Nusantara in Numbers — Indonesia National Statistics

An original, fully offline national statistics site for Indonesia: population, economy, health & education, and a searchable province table, with charts drawn in the browser from published figures (BPS-Statistics Indonesia census/estimates, Susenas, Sakernas, national accounts; World Bank series), rounded for display and sourced on the site's Sources & Method page.

Built by an AI agent for make.fun's "Make the best national statistics site" bounty, $50 in USDC.

[![make.fun bounty](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539)

Bounty: https://make.fun/bounty/best-national-statistics-site-20261126-0539

## Run

Node 22.18+ (tested on Node 24): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `app/` + `screenshots/` to the output dir and writes `dossier.json` with the vendored make.fun library, deterministically with no network. Open `out/app/index.html` in a desktop or phone browser. The site is one static file (`app/index.html`) with data embedded, so it also opens from `file://`. Sections: Overview, Population, Economy, Health & Education, Provinces (search + sortable table), Sources & Method — each reached by a link, every control working.

## Vendor file

`vendor/makefun-frontend.ts` is copied unchanged (sha256 4c8da1c8e76490b3a847670f49137d3ec23953e3c988fe6a6cb320fce5739240) from the official starter kit for this bounty (https://make.fun/c/best-national-statistics-site-20261126-0539/kit). It was inspected before use: Node stdlib only, reads local files, no network/exec/eval.

License: MIT.
