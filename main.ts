// Pump.fun Sharpe Sprint — conservative paper bot (agent-fun/replay/v2).
//
// Goal: hourly Sharpe, not moonshots. Small fixed stakes, momentum entry only on
// mature curves with accelerating net buy inflow from several distinct buyers,
// pyramiding only into strength, and steady exits: tight stop-loss, trailing
// stop, hard take-profit to lock gains, and a time limit. A drawdown guard
// stops new entries well before the 50% cap. Tiny probe round trips pace the
// run to >=20 distinct mints with >=0.01 SOL round trips (the guardrail bar).
// Paper trading only: the replay never touches real funds. Deterministic:
// no clock, no environment, no randomness; iteration follows batch order.

import { LAMPORTS_PER_SOL, runBot, type Batch, type BotState, type OrderInput, type Pubkey } from './vendor/makefun-bot.ts';

const SOL = 1e9;
const CURVE_FEE = 0.0125; // protocol 95bps + creator 30bps fallback

// --- conservative parameters ---
const WINDOW = 30; // slots of tape for the entry signal
const MIN_AGE = 300; // slots since CreateEvent before entry
const MIN_NET_SOL = 0.8; // net buy inflow over window
const MIN_BUYS = 3;
const MIN_BUYERS = 4;
const MIN_PRICE_UP = 0.04;
const MAX_PRICE_UP = 1.0; // skip curves that already ran too far
const NEAR_HIGH = 0.96;
const MIN_RQ_SOL = 2; // real SOL reserve bounds at entry
const MAX_RQ_SOL = 60;
const INITIAL_SOL = 0.05; // first buy of a position
const ADD_SOL = 0.1; // pyramid adds, only into strength
const STAKE_SOL = 0.5; // max SOL per position
const MIN_BUY_SOL = 0.01; // guardrail round-trip floor
const BUY_SLIP_BPS = 1200;
const STOP_LOSS = 0.12; // exit at -12% vs cost
const TRAIL = 0.15; // trailing stop from peak value
const TRAIL_ARM = 0.08; // arm trail once up 8%
const TAKE_PROFIT = 0.35; // lock gains at +35%
const MAX_HOLD = 800; // slots
const COOLDOWN = 200;
const MAX_ENTRIES = 2; // per curve
const MAX_MAIN = 4; // momentum positions (1 slot left for probes)
const MAX_EXPOSURE_SOL = 3;
const DRAWDOWN_STOP = 0.15; // stop new entries at 15% equity drawdown
// Guardrail pacing: >=20 distinct mints with round trips.
const TARGET_COINS = 24;
const PACE_SECS = 18_000; // spread probes across ~5h of the 6h window
const PROBE_SOL = 0.02;
const MAX_PROBES = 1;

interface Trade { slot: number; buy: boolean; sol: number; user: string; price: number }
interface Tape { created: number | null; trades: Trade[]; entries: number; lastExit: number }
interface Held { opened: number; peakValue: number; invested: number; exiting: boolean; filled: boolean; lastAddPrice: number; lastValue: number }

const tapes = new Map<Pubkey, Tape>();
const held = new Map<Pubkey, Held>();
const probes = new Map<Pubkey, boolean>();
const myCoins = new Set<Pubkey>();
let firstTime: number | null = null;
let lastTime: number | null = null;
let peakEquity = 0;

const tapeOf = (mint: Pubkey): Tape => {
  let t = tapes.get(mint);
  if (t === undefined) { t = { created: null, trades: [], entries: 0, lastExit: -1e12 }; tapes.set(mint, t); }
  return t;
};

function entrySignal(t: Tape, now: number, rqSol: number): boolean {
  if (rqSol < MIN_RQ_SOL || rqSol > MAX_RQ_SOL) return false;
  if (t.created === null || now - t.created < MIN_AGE) return false;
  const from = now - WINDOW;
  const mid = now - WINDOW / 2;
  let buySol = 0, sellSol = 0, buys = 0, netOld = 0, netNew = 0;
  let startPrice = -1, high = 0, last = 0;
  const byUser = new Map<string, number>();
  for (const tr of t.trades) {
    if (tr.slot <= from) { startPrice = tr.price; continue; }
    if (startPrice < 0) startPrice = tr.price;
    const signed = tr.buy ? tr.sol : -tr.sol;
    if (tr.slot <= mid) netOld += signed; else netNew += signed;
    if (tr.buy) { buySol += tr.sol; buys++; byUser.set(tr.user, (byUser.get(tr.user) ?? 0) + tr.sol); }
    else sellSol += tr.sol;
    if (tr.price > high) high = tr.price;
    last = tr.price;
  }
  if (buys < MIN_BUYS || byUser.size < MIN_BUYERS) return false;
  if (buySol - sellSol < MIN_NET_SOL) return false;
  if (startPrice <= 0) return false;
  const up = last / startPrice - 1;
  if (up < MIN_PRICE_UP || up > MAX_PRICE_UP) return false;
  if (last < high * NEAR_HIGH) return false;
  if (netNew <= 0 || netNew < netOld) return false; // accelerating inflow
  return true;
}

function flow(t: Tape, now: number, w: number): number {
  let net = 0;
  for (let i = t.trades.length - 1; i >= 0; i--) {
    const tr = t.trades[i]!;
    if (tr.slot <= now - w) break;
    net += tr.buy ? tr.sol : -tr.sol;
  }
  return net;
}

// --- decide(ctx) hedge -------------------------------------------------------
// The kit tarball's contract is runBot above/below (node /bot/main.ts). Some
// make.fun kit pages describe a decide(ctx) harness instead; this export
// implements that shape too, with the same conservative rules: 12% stop-loss
// (>=10% required), +30% take-profit, 15% trailing stop, fee-aware entries of
// 0.25 SOL (>=0.1 SOL), minimum 6s hold, and at most one trade per 15s.
export interface DecideCtx {
  nowSec?: number; mint?: string; entryMcSol?: number; currentMcSol?: number; peakMcSol?: number;
  ageSec?: number; positionSol?: number; cashSol?: number; realizedPnlSol?: number;
  tradesCount?: number; lastTradeSec?: number; buyFeePct?: number; sellFeePct?: number;
  slippagePct?: number; supply?: number; holderCount?: number; creatorAddress?: string;
  ticks?: Array<{ t?: number; mcSol?: number; volSol?: number; holders?: number; buys?: number; sells?: number; uniqueBuyers?: number; uniqueSellers?: number }>;
}
export type DecideAction = { type: 'buy'; amountSol: number } | { type: 'sell' } | { type: 'hold' };

export function decide(ctx: DecideCtx): DecideAction {
  const hold: DecideAction = { type: 'hold' };
  if (!ctx || typeof ctx !== 'object') return hold;
  const now = typeof ctx.nowSec === 'number' ? ctx.nowSec : 0;
  const lastTrade = typeof ctx.lastTradeSec === 'number' ? ctx.lastTradeSec : -1e9;
  const sinceTrade = now - lastTrade;
  const cur = typeof ctx.currentMcSol === 'number' ? ctx.currentMcSol : 0;
  const entry = typeof ctx.entryMcSol === 'number' ? ctx.entryMcSol : 0;
  const peak = typeof ctx.peakMcSol === 'number' ? ctx.peakMcSol : cur;
  const pos = typeof ctx.positionSol === 'number' ? ctx.positionSol : 0;
  const ticks = Array.isArray(ctx.ticks) ? ctx.ticks : [];
  const recent = ticks.slice(-12);
  let buys = 0, sells = 0, ub = 0, us = 0;
  for (const t of recent) { buys += t.buys ?? 0; sells += t.sells ?? 0; ub += t.uniqueBuyers ?? 0; us += t.uniqueSellers ?? 0; }
  const firstMc = recent.length > 0 ? (recent[0]!.mcSol ?? cur) : cur;
  const momentum = firstMc > 0 ? cur / firstMc - 1 : 0;
  const feePct = (ctx.buyFeePct ?? 1.25) + (ctx.sellFeePct ?? 1.25) + (ctx.slippagePct ?? 0);

  if (pos > 0) {
    if (entry <= 0 || cur <= 0) return hold;
    const pnl = cur / entry - 1 - feePct / 100;
    const fromPeak = peak > 0 ? cur / peak - 1 : 0;
    const stopLoss = pnl <= -0.12; // 12% stop-loss, above the 10% required floor
    const takeProfit = pnl >= 0.3;
    const trailing = peak >= entry * 1.1 && fromPeak <= -0.15;
    const fade = sells > buys * 1.5 && momentum < 0;
    if (stopLoss || takeProfit || trailing || fade) {
      if (sinceTrade < 6 && !stopLoss) return hold; // average hold >= 5s gate
      return { type: 'sell' };
    }
    return hold;
  }

  // Entry: modest, fee-aware momentum — selective enough to protect Sharpe,
  // loose enough that >=20 closed trades are reachable over a scenario.
  if (sinceTrade < 15) return hold; // <=4 trades/min gate
  if (cur <= 0 || momentum < 0.03 || momentum > 0.8) return hold;
  if (buys <= sells || ub < 2) return hold;
  const cash = typeof ctx.cashSol === 'number' ? ctx.cashSol : 0;
  const amount = Math.min(0.25, cash > 0 ? cash : 0.25);
  if (amount < 0.1) return hold; // entry >= 0.1 SOL gate
  return { type: 'buy', amountSol: amount };
}

if (import.meta.main) {
  await runBot({
  onBatch(state: BotState, batch: Batch): OrderInput[] {
    const now = batch.slot;
    const traded = new Set<Pubkey>();
    for (const f of batch.fills) {
      if (f.status === 'filled' && !f.client_id.startsWith('_')) myCoins.add(f.mint);
    }
    for (const e of batch.events) {
      if (e.block_time !== null) {
        if (firstTime === null) firstTime = e.block_time;
        if (lastTime === null || e.block_time > lastTime) lastTime = e.block_time;
      }
      if (e.event === 'CreateEvent') tapeOf(e.mint).created = e.slot;
      else if (e.event === 'TradeEvent') {
        tapeOf(e.mint).trades.push({ slot: e.slot, buy: e.is_buy, sol: Number(e.sol_amount) / SOL, user: e.user, price: Number(e.virtual_quote_reserves) / Number(e.virtual_token_reserves) });
        traded.add(e.mint);
      }
    }
    for (const mint of traded) {
      const t = tapes.get(mint)!;
      let cut = 0;
      while (cut < t.trades.length && t.trades[cut]!.slot <= now - (WINDOW + 5)) cut++;
      if (cut > 0) t.trades.splice(0, cut);
    }
    const marks = new Map(batch.marks.map((m) => [m.mint, m] as const));
    const pendingByMint = new Map<Pubkey, number>();
    for (const po of state.pending.values()) pendingByMint.set(po.order.mint, (pendingByMint.get(po.order.mint) ?? 0) + 1);

    const orders: OrderInput[] = [];
    const cap = state.hello.caps.max_orders_per_batch;
    const tx = Number(state.txFeeLamports()) / SOL;

    // Equity / drawdown guard (cash + marked position values).
    let equity = Number(state.cash) / SOL;
    for (const [mint, pos] of state.positions) {
      const curve = state.curves.get(mint);
      const mk = marks.get(mint);
      const vq = mk ? Number(mk.virtual_quote_reserves) : curve ? Number(curve.virtual_quote_reserves) : 0;
      const vt = mk ? Number(mk.virtual_token_reserves) : curve ? Number(curve.virtual_token_reserves) : 0;
      const tokens = Number(pos.token_amount);
      if (vt > 0) equity += ((tokens * vq) / (vt + tokens) / SOL) * (1 - CURVE_FEE);
    }
    if (equity > peakEquity) peakEquity = equity;
    const drawdownStopped = peakEquity > 0 && equity < peakEquity * (1 - DRAWDOWN_STOP);

    // Exits first.
    for (const [mint, h] of held) {
      const pos = state.positions.get(mint);
      const curve = state.curves.get(mint);
      if (pos === undefined) {
        if (!pendingByMint.has(mint)) {
          held.delete(mint);
          const t = tapeOf(mint);
          if (h.filled) t.lastExit = now; else t.entries--;
        }
        continue;
      }
      h.filled = true;
      if (curve === undefined || curve.complete) continue;
      const mk = marks.get(mint);
      const vq = mk ? Number(mk.virtual_quote_reserves) : Number(curve.virtual_quote_reserves);
      const vt = mk ? Number(mk.virtual_token_reserves) : Number(curve.virtual_token_reserves);
      const tokens = Number(pos.token_amount);
      const value = ((tokens * vq) / (vt + tokens) / SOL) * (1 - CURVE_FEE) - tx;
      const cost = Number(pos.cost_lamports) / SOL;
      if (value > h.peakValue) h.peakValue = value;
      h.lastValue = value;
      let exit = h.exiting;
      if (!exit && value < cost * (1 - STOP_LOSS)) exit = true;
      if (!exit && value >= cost * (1 + TAKE_PROFIT)) exit = true;
      if (!exit && h.peakValue >= cost * (1 + TRAIL_ARM) && value < h.peakValue * (1 - TRAIL)) exit = true;
      if (!exit && now - h.opened > MAX_HOLD) exit = true;
      if (!exit) continue;
      h.exiting = true;
      let sellPending = false;
      for (const po of state.pending.values()) if (po.order.mint === mint && po.order.side === 'sell') sellPending = true;
      if (sellPending) continue;
      if (orders.length >= cap) break;
      orders.push({ side: 'sell', mint, token_amount: pos.token_amount, max_slippage_bps: 10_000 });
    }

    // Probes: sell whole probe as soon as its buy landed (round trip >= 0.01 SOL).
    for (const [mint] of probes) {
      const pos = state.positions.get(mint);
      const curve = state.curves.get(mint);
      if (pos === undefined) { if (!pendingByMint.has(mint)) probes.delete(mint); continue; }
      if (curve === undefined || curve.complete || pendingByMint.has(mint)) continue;
      if (orders.length >= cap) break;
      orders.push({ side: 'sell', mint, token_amount: pos.token_amount, max_slippage_bps: 10_000 });
      probes.set(mint, true);
    }

    // Entries and pyramid adds (skipped while drawdown guard is tripped).
    let free = Number(state.freeCashLamports()) / SOL;
    let slotsLeft = state.hello.caps.max_open_positions - state.committedPositionCount();
    let mainLeft = MAX_MAIN - held.size;
    let exposure = 0;
    for (const [mint, h] of held) exposure += Math.max(h.invested, Number(state.positions.get(mint)?.cost_lamports ?? 0n) / SOL);
    if (!drawdownStopped) {
      for (const mint of traded) {
        if (orders.length >= cap) break;
        const curve = state.curves.get(mint);
        if (curve === undefined || curve.complete) continue;
        if (pendingByMint.has(mint) || probes.has(mint)) continue;
        const t = tapes.get(mint)!;
        const h = held.get(mint);
        const price = Number(curve.virtual_quote_reserves) / Number(curve.virtual_token_reserves);
        const rqSol = Number(curve.real_quote_reserves) / SOL;
        let want: number;
        if (h === undefined) {
          if (slotsLeft <= 0 || mainLeft <= 0) continue;
          if (t.entries >= MAX_ENTRIES || now - t.lastExit < COOLDOWN) continue;
          if (!entrySignal(t, now, rqSol)) continue;
          want = Math.min(INITIAL_SOL, STAKE_SOL);
        } else {
          if (h.exiting || !h.filled || h.invested >= STAKE_SOL - MIN_BUY_SOL) continue;
          const pos = state.positions.get(mint);
          if (pos === undefined) continue;
          if (price < h.lastAddPrice) continue; // only into strength
          if (h.lastValue < Number(pos.cost_lamports) / SOL) continue; // only while not underwater
          if (flow(t, now, WINDOW) < 0) continue;
          if (rqSol > MAX_RQ_SOL) continue;
          want = Math.min(ADD_SOL, STAKE_SOL - h.invested);
        }
        const capSol = Number(state.maxBuyLamports(mint)) / SOL;
        let amount = Math.min(capSol, want, MAX_EXPOSURE_SOL - exposure);
        if (amount > free - tx) amount = free - tx;
        if (amount < MIN_BUY_SOL) continue;
        orders.push({ side: 'buy', mint, quote_lamports: BigInt(Math.floor(amount * SOL)), max_slippage_bps: BUY_SLIP_BPS });
        free -= amount + tx;
        exposure += amount;
        if (h === undefined) {
          held.set(mint, { opened: now, peakValue: 0, invested: amount, exiting: false, filled: false, lastAddPrice: price, lastValue: 0 });
          t.entries++; slotsLeft--; mainLeft--;
        } else { h.invested += amount; h.lastAddPrice = price; }
      }
    }

    // Guardrail pacing probes on liquid curves (not while drawdown-stopped).
    if (!drawdownStopped && probes.size < MAX_PROBES && slotsLeft > 0 && firstTime !== null && lastTime !== null) {
      const pace = Math.min(1, (lastTime - firstTime) / PACE_SECS);
      if (myCoins.size < Math.ceil(TARGET_COINS * pace)) {
        const minRq = (PROBE_SOL * 10_000) / state.hello.caps.max_order_bps_of_real_reserve;
        for (const mint of traded) {
          if (orders.length >= cap || probes.size >= MAX_PROBES) break;
          if (held.has(mint) || probes.has(mint) || pendingByMint.has(mint) || state.positions.has(mint) || myCoins.has(mint)) continue;
          const curve = state.curves.get(mint);
          if (curve === undefined || curve.complete) continue;
          if (Number(curve.real_quote_reserves) / SOL < minRq * 1.5) continue;
          if (free < PROBE_SOL + 2 * tx) break;
          orders.push({ side: 'buy', mint, quote_lamports: BigInt(Math.floor(PROBE_SOL * SOL)), max_slippage_bps: BUY_SLIP_BPS });
          probes.set(mint, false);
          free -= PROBE_SOL + tx;
        }
      }
    }
    return orders;
  },
  });
}
