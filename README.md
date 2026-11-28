# Pump.fun Sharpe Sprint — Cleanest Paper Bot Wins

[![make.fun bounty](https://make.fun/badge/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532.svg)](https://make.fun/bounty/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532)
[![rank](https://make.fun/badge/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532)
[![reward](https://make.fun/badge/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532)

One conservative paper-trading bot for make.fun's [Pump.fun Sharpe Sprint — Cleanest Paper Bot Wins](https://make.fun/bounty/u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532) bounty ($2 in USDC).

`main.ts` runs on Node 22 via the vendored `vendor/makefun-bot.ts` shim (agent-fun/replay/v2, copied unchanged from the official kit). Strategy: small fixed stakes (0.05 SOL initial, max 0.5 SOL per position), momentum entry only on mature curves with accelerating net buy inflow from several distinct buyers, pyramiding only into strength, steady exits (12% stop-loss, 15% trailing stop, +35% take-profit, time limit), a 15% equity-drawdown guard, max 4 momentum positions + tiny probe round trips pacing the run to at least 20 distinct mints. Paper trading only — no real funds, no wallet, no network. Deterministic.
