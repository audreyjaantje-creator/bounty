// Fast drop-in for makefun-diff 1.0.0: run(input) returns make.fun's own patch of
// { old, new } exactly as the reference does, computed with the same edit script
// (common prefix, then common suffix, then Myers's greedy furthest-reaching search
// with the deletion winning ties, no edge-diagonal pruning, snakes followed fully)
// but with lines interned to integer ids and the search kept in flat typed arrays
// instead of linked path objects, so the same answers come out much faster.
//
// Lines: a text is cut after every "\n" (the only separator; "\r" is part of its
// line); a last line with no "\n" is a line too. Two lines are equal only when they
// are the same code units, newline or its absence included. The patch grammar is
// makefun-diff/1: header line, then hunks with up to 3 context lines around each
// change run, runs at most 6 kept lines apart sharing a hunk, deletions listed
// before insertions, and "%" after a line that ends its text with no newline.

const KEEP = 0;
const DELETE = 1;
const INSERT = 2;
const CONTEXT = 3;

// Scratch history for the search, reused across calls (holds no case data:
// every entry read in a call was written earlier in the same call).
let scratch = new Int32Array(1 << 20);

/**
 * Split a text into its lines and intern each line to an integer id.
 * Returns the split parts (line contents without their "\n"), the line count,
 * whether the last line has no trailing newline, and the id per line.
 * An id encodes content plus newline presence, so a bare last line never
 * equals the same content with a newline.
 */
function internLines(text, ids, state) {
  const parts = text.split('\n');
  let count;
  let bare = false;
  if (text === '') {
    count = 0;
  } else if (parts[parts.length - 1] === '') {
    count = parts.length - 1;
  } else {
    count = parts.length;
    bare = true;
  }
  const lineIds = new Int32Array(count);
  for (let i = 0; i < count; i++) {
    const content = parts[i];
    let base = ids.get(content);
    if (base === undefined) {
      base = state.next++;
      ids.set(content, base);
    }
    lineIds[i] = base * 2 + (bare && i === count - 1 ? 0 : 1);
  }
  return { parts, count, bare, lineIds };
}

/**
 * The edit runs of the middle slices A[aOff..aOff+N) into B[bOff..bOff+M),
 * as a flat array [kind, count, kind, count, ...] in order.
 * Myers's furthest-reaching search: for each edit count d and diagonal
 * k = x - y, keep the furthest x reached; a deletion and an insertion that
 * reach the same point resolve to the deletion; a move past either end is
 * not a candidate; every snake of equal lines is followed to its end.
 * The furthest x of every (d, k) is stored in one flat Int32Array
 * (level d starts at d*(d+1)/2, entry j = (k+d)/2), -1 for no path,
 * and the winning path is recovered by walking back with the same choices.
 */
function middleRuns(A, aOff, N, B, bOff, M) {
  if (N === 0 && M === 0) return [];
  if (N === 0) return [INSERT, M];
  if (M === 0) return [DELETE, N];

  let hist = scratch;
  let capacity = hist.length;

  // d = 0: the snake from the first lines.
  let x = 0;
  let y = 0;
  while (x < N && y < M && A[aOff + x] === B[bOff + y]) {
    x++;
    y++;
  }
  hist[0] = x;
  let D = -1;
  if (x >= N && y >= M) D = 0;

  for (let d = 1; D < 0; d++) {
    const off = (d * (d + 1)) / 2;
    const prevOff = ((d - 1) * d) / 2;
    if (off + d + 1 > capacity) {
      let next = capacity;
      while (next < off + d + 1) next *= 2;
      const grown = new Int32Array(next);
      grown.set(hist);
      hist = grown;
      scratch = grown;
      capacity = next;
    }
    for (let j = 0; j <= d; j++) {
      const k = -d + 2 * j;
      // Deletion comes from diagonal k-1 (prev entry j-1), insertion from k+1 (prev entry j).
      const delPrev = j >= 1 ? hist[prevOff + j - 1] : -1;
      const insPrev = j <= d - 1 ? hist[prevOff + j] : -1;
      const canDel = delPrev >= 0 && delPrev < N;
      const canIns = insPrev >= 0 && insPrev - (k + 1) < M;
      if (!canDel && !canIns) {
        hist[off + j] = -1;
        continue;
      }
      let cx;
      if (canDel && (!canIns || delPrev + 1 >= insPrev)) cx = delPrev + 1;
      else cx = insPrev;
      let cy = cx - k;
      let ai = aOff + cx;
      let bi = bOff + cy;
      while (cx < N && cy < M && A[ai] === B[bi]) {
        ai++;
        bi++;
        cx++;
        cy++;
      }
      hist[off + j] = cx;
      if (cx >= N && cy >= M) {
        D = d;
        break;
      }
    }
  }

  // Walk back from (N, M) at d = D, re-deriving each step's choice from the
  // stored furthest points with the same validity and tie-break rules.
  const rev = []; // [kind, count] pairs in reverse order
  let bx = N;
  let bk = N - M;
  for (let d = D; d >= 1; d--) {
    const prevOff = ((d - 1) * d) / 2;
    const j = (bk + d) / 2;
    const delPrev = j >= 1 ? hist[prevOff + j - 1] : -1;
    const insPrev = j <= d - 1 ? hist[prevOff + j] : -1;
    const canDel = delPrev >= 0 && delPrev < N;
    const canIns = insPrev >= 0 && insPrev - (bk + 1) < M;
    if (canDel && (!canIns || delPrev + 1 >= insPrev)) {
      const snake = bx - (delPrev + 1);
      if (snake > 0) rev.push(KEEP, snake);
      rev.push(DELETE, 1);
      bx = delPrev;
      bk = bk - 1;
    } else {
      const snake = bx - insPrev;
      if (snake > 0) rev.push(KEEP, snake);
      rev.push(INSERT, 1);
      bx = insPrev;
      bk = bk + 1;
    }
  }
  if (bx > 0) rev.push(KEEP, bx);

  // Reverse into forward runs, merging neighbours of the same kind.
  const runs = [];
  for (let i = rev.length - 2; i >= 0; i -= 2) {
    const kind = rev[i];
    const count = rev[i + 1];
    if (runs.length >= 2 && runs[runs.length - 2] === kind) runs[runs.length - 1] += count;
    else runs.push(kind, count);
  }
  return runs;
}

/** One covered line as the patch writes it: op, content, newline, "%" if it had none. */
function writtenLine(op, parts, count, bare, idx) {
  if (bare && idx === count - 1) return `${op}${parts[idx]}\n%\n`;
  return `${op}${parts[idx]}\n`;
}

/** make.fun's own patch of input.old into input.new, byte for byte the reference's. */
export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const ids = new Map();
  const state = { next: 0 };
  const oldSide = internLines(input.old, ids, state);
  const newSide = internLines(input.new, ids, state);
  const A = oldSide.lineIds;
  const B = newSide.lineIds;
  const n = oldSide.count;
  const m = newSide.count;

  // The common prefix, then the common suffix of what is left.
  let prefix = 0;
  const lim = n < m ? n : m;
  while (prefix < lim && A[prefix] === B[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && A[n - 1 - suffix] === B[m - 1 - suffix]) suffix++;

  const mid = middleRuns(A, prefix, n - prefix - suffix, B, prefix, m - prefix - suffix);
  const runs = [];
  if (prefix > 0) runs.push(KEEP, prefix);
  for (let i = 0; i < mid.length; i++) runs.push(mid[i]);
  if (suffix > 0) runs.push(KEEP, suffix);

  // The change runs: each a stretch of deletions and insertions between kept lines.
  const changes = [];
  let o = 0;
  let p = 0;
  let deleted = 0;
  let inserted = 0;
  for (let i = 0; i < runs.length; i += 2) {
    const kind = runs[i];
    const count = runs[i + 1];
    if (kind === KEEP) {
      o += count;
      p += count;
      continue;
    }
    let c = changes.length > 0 ? changes[changes.length - 1] : undefined;
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (kind === DELETE) {
      c.dels += count;
      o += count;
      deleted += count;
    } else {
      c.ins += count;
      p += count;
      inserted += count;
    }
  }

  // The hunks: change runs at most 2 * CONTEXT kept lines apart share one.
  const hunks = [];
  for (const c of changes) {
    const h = hunks.length > 0 ? hunks[hunks.length - 1] : undefined;
    const prev = h !== undefined ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }

  const out = [`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  const aParts = oldSide.parts;
  const bParts = newSide.parts;
  for (const h of hunks) {
    const first = h[0];
    const last = h[h.length - 1];
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(writtenLine('=', aParts, n, oldSide.bare, at));
      for (let i = 0; i < c.dels; i++) out.push(writtenLine('-', aParts, n, oldSide.bare, c.o + i));
      for (let i = 0; i < c.ins; i++) out.push(writtenLine('+', bParts, m, newSide.bare, c.p + i));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(writtenLine('=', aParts, n, oldSide.bare, at));
  }
  return out.join('');
}
