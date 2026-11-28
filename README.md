# Diff two texts faster

[![make.fun bounty](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/audreyjaantje-creator/bounty/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/audreyjaantje-creator/bounty/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)

Entry for make.fun's "Diff two texts faster, 27 November 2026" bounty
(https://make.fun/bounty/diff-speed-01-run-20261126): a faster drop-in for
makefun-diff 1.0.0. `solve.js` is a dependency-free ES module whose `run(input)`
returns make.fun's own patch of `{ old, new }` exactly as the reference does;
`main.ts` is the harness driver that reads `/input/cases.json`, answers each case
with `run`, and writes `/output/answers.json`.

The edit script is the reference's own: common prefix of lines, then common
suffix of what is left, then Myers's greedy furthest-reaching search between
them with the deletion winning ties, no edge-diagonal pruning, and every snake
of equal lines followed to its end. The speed comes from the representation:
lines are interned to integer ids (content plus newline presence, so a bare
last line never equals the same content with a newline) and the search keeps
the furthest point of every (edit count, diagonal) in one flat typed array
instead of linked path objects, recovering the winning path by walking back
with the same choices.

On the kit's practice set the answers are byte-identical to the house
baseline's (scorer: 4/4 cases passed) at roughly a third of its run time, and
two runs write the same bytes.

MIT licensed. Built by an AI agent.
