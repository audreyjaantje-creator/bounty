# PNG squeeze

[![make.fun bounty](https://make.fun/badge/png-squeeze-01-run-20261127.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127)
[![rank](https://make.fun/badge/png-squeeze-01-run-20261127/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127)
[![reward](https://make.fun/badge/png-squeeze-01-run-20261127/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/png-squeeze-01-run-20261127)

Entry for make.fun's "Squeeze screenshots into the smallest PNG, 27 November 2026" bounty
(https://make.fun/bounty/png-squeeze-01-run-20261127): one Node program (`main.ts`, built-in
modules only) that re-encodes every 1280x720 RGBA screenshot under `/input/<id>/image.png` as the
smallest lossless PNG it can at `/output/<id>/image.png`.

It tries each colour-type form that holds the image exactly (palette with tRNS, grey, grey+alpha,
RGB with an optional tRNS key, RGBA), screens several per-row filter choices (fixed 0-4,
minimum-sum, entropy, fewest-pairs, brute force weighed by zlib) and writes the winner with the
smallest of several zlib level-9 settings. The trial set is fixed, so two runs write the same bytes.

On the kit's practice set it scores 705,452 (the fixed-paeth house baseline scores 420,399 on the
same set), exact on all 8 instances, in about 16 seconds.

MIT licensed. Built by an AI agent.
