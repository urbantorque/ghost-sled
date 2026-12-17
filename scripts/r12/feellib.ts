// Round 12, milestone 0, the F0 lane: the feel lab's harness (notes/r12-f0.md). Node only; nothing in the game imports
// it. It rides the lab's own pilots (scripts/playtest/labpilots.ts, untouched: the five's fingerprint rides them) and the
// game's bot (src/bot/bot.ts, untouched) on the real sim, with round 11's rules (the gift and the lamplit lines, which
// the pilots ignore), optionally raced against a field of bundled pool records as the game lays one (scripts/r11/
// mechlib.ts's way), with or without the handling candidates (SimConfig.feel, src/sim/feel.ts).
//
// What it counts, tick by tick, beside what the sim says: the share of the run in the air and the grounded stretches
// (the sim's grounded flag), the ticks the cap cut speed and by how much (capSpeed watched on the ride's own Sim, never
// on the prototype), the ticks within 0.5 m/s of the cap, every drift (begun, the tier it reached, let go on the flat or
// at a lip, or let lapse), every fall and what it cost (the timeline's method), and the events.
//
// A verb can be taken away from a ride (`take`), each as notes/r12-f0.md's worth table says:
//   boost    the spirit key never pressed (the lantern then only wards)
//   draft    the slipstream bit never set
//   tuck     on the snow, a crouch held with the steer within 0.3 of straight, not drifting, is let go, except in the 15
//            ticks before a lip or a kicker's top the sled is about to leave (where the pilot's pop is charged)
//   drift    on the snow, a crouch with the steer past half is let go before a drift can start
//   drift1, drift2  a drift is let go as soon as it reaches tier 1 (or 2): what the next tier adds is the difference
//   pop      every release on the flat is quiet (the candidates flatDrift and quietTuck with no hold, as an instrument)
//   perfect  a perfect landing pays as a clean one (its boost and its points as the clean landing's)
//   carve    the carve's style is not paid (points and lantern)
//   wall     the wall ride's style is not paid
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ChaosEvent, type ChaosRoll, Mood } from '../../src/sim/chaos';
import type { FeelConfig } from '../../src/sim/feel';
import { DRAFT_BIT, SPIRIT_BIT, packInput, steerOf } from '../../src/sim/input';
import { gateX, machineZ, pathX } from '../../src/sim/moments';
import { recordFromString, replayRecord } from '../../src/sim/replay';
import { RivalWatch, draftsOn, riderPoint } from '../../src/sim/rivals';
import { MAX_SPEED, Sim, TRACK_BANK, TRACK_DAMP, wallYaw } from '../../src/sim/sim';
import { Bot } from '../../src/bot/bot';
import { riderByName } from '../../src/bot/roster';
import { type Kit, type Pilot, classic, clumsy, spenderFor, trickster } from '../playtest/labpilots';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const ROOT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-f0';
// (Round 12, f2: FEEL_OUT writes elsewhere, and FEEL_WINDOW=1 rides round 12's window, the record's bit 30 beside round
// 11's rules and lines, so the lab reads the bars on f2's window without writing over F0's own output.)
export const OUT = process.env.FEEL_OUT ?? 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/f0';
export const WINDOW = process.env.FEEL_WINDOW === '1';
// (Round 12, p1: FEEL_POOLS names the folder the field's pool records are read from, so the worth table can race the
// pools before and after F3 makes them again on the same seeds. Absent: F0's worktree's src/data/ghosts, as before.)
export const POOLS = process.env.FEEL_POOLS ?? join(ROOT, 'src/data/ghosts');
const KIT: Kit = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };
/** As the course lab rides: plain chaos with the ride's own roll seed, every charm in the pool. */
export const rollOf = (seed: number): ChaosRoll => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + seed * 2654435761) >>> 0 });
export const POOL = (1 << 24) - 1;
export const seedOf = (i: number): number => 1234 + i * 37;
export const PILOTS = ['clumsy', 'novice', 'mid', 'expert', 'bot15', 'bot45', 'bot80'] as const;
export type PilotName = (typeof PILOTS)[number];
export const TAKES = ['boost', 'draft', 'tuck', 'drift', 'drift1', 'drift2', 'pop', 'perfect', 'carve', 'wall'] as const;
export type Take = (typeof TAKES)[number];

// ---------------------------------------------------------------- the field (mechlib.ts's, read from this worktree)

export interface GTrack {
  name: string;
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  flags: Uint8Array;
  finishTick: number;
  distance: number;
  duel: boolean;
}

export function poolTracks(id: string): GTrack[] {
  const pool = JSON.parse(readFileSync(join(POOLS, `${id}.json`), 'utf8')) as { ghosts: { name: string; record: string }[] };
  return pool.ghosts.map((g) => {
    const rec = recordFromString(g.record);
    const cap = rec.ticks + 600;
    const tr = { n: 0, x: new Float32Array(cap), y: new Float32Array(cap), z: new Float32Array(cap), flags: new Uint8Array(cap) };
    const sim = replayRecord(rec, (s) => {
      const k = tr.n++;
      if (k >= cap) return;
      const q = s.s;
      tr.x[k] = q.x;
      tr.y[k] = q.y;
      tr.z[k] = q.z;
      tr.flags[k] = (!q.crashed && !q.finished && q.tumble === 0 ? 1 : 0) | (q.tumble === 0 && q.wobble === 0 && q.ghost === 0 ? 2 : 0) | (q.finished ? 4 : 0);
    });
    const n = Math.min(tr.n, cap);
    return { name: g.name, n, x: tr.x.slice(0, n), y: tr.y.slice(0, n), z: tr.z.slice(0, n), flags: tr.flags.slice(0, n), finishTick: sim.s.finished ? sim.s.finishTick : -1, distance: sim.distance, duel: riderByName(g.name) !== null };
  });
}

export function pointAt(tr: GTrack, t: number): { x: number; y: number; z: number; riding: boolean; clean: boolean; finished: boolean } | null {
  const i = t < tr.n ? t : tr.n - 1;
  if (i < 0) return null;
  const f = tr.flags[i];
  if (t >= tr.n && !(f & 4)) return null;
  return { x: tr.x[i], y: tr.y[i], z: tr.z[i], riding: (f & 1) !== 0 && t < tr.n, clean: (f & 2) !== 0, finished: (f & 4) !== 0 };
}

const timeOf = (g: GTrack): number => (g.finishTick > 0 ? g.finishTick / 60 : Infinity);

/** Eight riders laid round an anchor time, as field.ts lays a field (mechlib.ts fieldAround). */
export function fieldAround(tracks: readonly GTrack[], anchor: number): GTrack[] {
  const fin = tracks.filter((g) => g.finishTick > 0);
  const out: GTrack[] = [];
  for (const k of [0.86, 0.91, 0.95, 0.98, 1.02, 1.06, 1.11, 1.17]) {
    let best: GTrack | null = null;
    for (const g of fin) if (!out.includes(g) && (!best || Math.abs(timeOf(g) - anchor * k) < Math.abs(timeOf(best) - anchor * k))) best = g;
    if (best) out.push(best);
  }
  return out;
}

// ---------------------------------------------------------------- what a ride counts

export interface RideOut {
  pilot: string;
  id: string;
  seed: number;
  variant: string;
  take: string;
  finished: boolean;
  crashed: boolean;
  /** Ticks to the line (or to the end of the ride) / 60. */
  seconds: number;
  distance: number;
  meanSpeed: number;
  /** Share of ticks off the snow (the sim's grounded flag, riding ticks only: not falls, not the coast). */
  air: number;
  /** Grounded stretches, seconds, weighted by their length (half the run's time on the snow is in stretches at least
   *  groundMed long; a tenth in stretches at least groundP90), and how many a run (touches of a tick or two included). */
  groundMed: number;
  groundP90: number;
  groundN: number;
  /** Takeoffs by kind. */
  takeoffs: Record<string, number>;
  /** The cap: ticks it cut speed (share of riding ticks), the m/s it cut in all, ticks within 0.5 m/s of it. */
  capCut: number;
  capLost: number;
  capNear: number;
  /** Ticks over the cap (feel softCap rides over it). */
  overCap: number;
  /** Drifts: begun, the tier each reached (0 to 3), let go on the flat, at a lip (on the launch tick or in the coyote),
   *  and let lapse (the button held, the speed gone) or ended by a hit. */
  drifts: { begun: number; reached: number[]; flat: number; lip: number; lapsed: number; paid: number[] };
  /** Falls: count, and each one's cost by the timeline's method (s). */
  falls: number;
  fallCost: number[];
  /** Every hit (a fall, a ward, a bump, a scrape against a wall's edge), and the seconds they cost in all by the
   *  timeline's method (overlapping hits as one): what the run's time would be without them is seconds - hitCost. */
  hits: number;
  hitCost: number;
  wards: number;
  dashes: number;
  perfects: number;
  cleans: number;
  sketchies: number;
  lanterns: number;
  /** Place in the field (1 first), and the field's size; 0 with no field. */
  place: number;
  of: number;
  /** The first tick (from tick 600) from which the 10 s mean speed holds 40 m/s or more, -1 never: "at the cap from". */
  capFrom: number;
  /** Mean speed in 10 s buckets. */
  buckets: number[];
  /** A drift's release to its first paid speed, ticks, each release; a dash's press to its first paid speed. */
  driftPay: number[];
  dashPay: number[];
  /** Ticks the bot or pilot held the action, and drafted. */
  draftTicks: number;
  score: number;
}

export interface RideOpts {
  feel?: FeelConfig;
  take?: Take | null;
  field?: readonly GTrack[] | null;
  maxSeconds?: number;
  /** No dash of the pilot's own (the boost probes press it themselves). */
  noSpend?: boolean;
  /** Called before each tick's step with the sim and the byte about to go in; may return another byte. */
  hook?: (sim: Any, byte: number) => number;
  /** Called after each tick. */
  after?: (sim: Any) => void;
  /** Every tick the boost pool paid speed is pushed here (the step's index: sim.tick before it). */
  paidTicks?: number[];
  /** Round 11's rules (the gift, and the lines from run 6). Default true. */
  mech?: boolean;
}

/** Whether the sled, following the snow, leaves it within `n` ticks (a lip, or a kicker's top): the sim's launch test
 *  (sim.ts groundStep) stepped on the ground ahead at the present speed and heading. */
export function leavesWithin(sim: Any, n: number): boolean {
  const s = sim.s;
  const c = sim.course;
  if (!s.grounded) return false;
  const g = sim.gravity;
  const dt = 1 / 60;
  let x = s.x;
  let z = s.z;
  let y = s.y;
  let vy = s.vy;
  for (let k = 0; k < n; k++) {
    const nx = x + s.vx * dt;
    const nz = z + s.vz * dt;
    const ny = c.ground(nx, nz);
    const follow = (ny - y) / dt;
    if (follow < vy - g * 1.7 * dt * 1.5) return true;
    vy = follow;
    x = nx;
    z = nz;
    y = ny;
  }
  return false;
}

/** The pilot's hands for a ride: the lab's own pilot or the bot, and its spender (none for the bot: it spends itself). */
function handsOf(pilot: PilotName, sim: Any, seed: number): { next: () => number; after: () => void } {
  if (pilot.startsWith('bot')) {
    const skill = Number(pilot.slice(3)) / 100;
    const bot = new Bot(sim, { skill, seed: (sim.config.seed ^ Math.round(skill * 1000) ^ (seed * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
    return { next: () => bot.input(), after: () => bot.observe() };
  }
  const base: Pilot = pilot === 'clumsy' ? clumsy(sim, seed) : pilot === 'novice' ? classic('novice', sim, seed, KIT) : trickster(pilot as 'mid' | 'expert', sim, seed, KIT);
  const spend = spenderFor(pilot, sim, seed);
  return {
    next: () => {
      const o = base();
      return packInput(o.steer | 0, o.action, false, spend());
    },
    after: () => base.after?.(),
  };
}

/** The ride's verb taken away, as an input filter, and as the ride's own Sim's instance methods (never the prototype). */
function takeAway(take: Take | null | undefined, sim: Any): ((b: number) => number) | null {
  if (!take) return null;
  if (take === 'boost') return (b) => b & ~SPIRIT_BIT;
  if (take === 'draft') return (b) => b & ~DRAFT_BIT;
  if (take === 'carve' || take === 'wall') {
    const kind = take === 'carve' ? 'carve' : 'wallRide';
    const own = sim.style.bind(sim);
    sim.style = (k: string, base: number, extra?: unknown) => (k === kind ? undefined : own(k, base, extra));
    // (Round 12: the carve's candidate pays speed, not through its style: taken with it.)
    if (take === 'carve' && sim.fe?.carvePay) sim.fe = { ...sim.fe, carvePay: false };
    return null;
  }
  if (take === 'perfect') {
    sim.perfectLanding = function (this: Any, halfTurns: number, flips: number, trickPts: number, alreadyPts = 0, alreadyBoost = 0) {
      // As a clean landing pays: its points and its spin's boost (sim.ts land), less what a late stomp had already paid.
      this.stats.perfects++;
      if (alreadyPts === 0) this.style('clean', 80);
      this.s.boostPool += Math.max(0, Math.min(4, (halfTurns * 0.5 + flips) * 1.2) - alreadyBoost);
      void trickPts;
    };
    return null;
  }
  if (take === 'pop') return null; // (the feel config does it: rideFeel)
  const A = 1 << 4;
  if (take === 'tuck')
    return (b) => {
      const s = sim.s;
      if (!(b & A) || !s.grounded || s.drifting || s.grinding) return b;
      if (Math.abs(steerOf(b)) >= 0.3) return b;
      if (leavesWithin(sim, 15)) return b;
      return b & ~A;
    };
  if (take === 'drift')
    return (b) => {
      const s = sim.s;
      if (!(b & A) || !s.grounded || s.drifting || s.grinding) return b;
      return Math.abs(steerOf(b)) >= 0.5 ? b & ~A : b;
    };
  if (take === 'drift1' || take === 'drift2') {
    const top = take === 'drift1' ? 1 : 2;
    let hold = false;
    return (b) => {
      const s = sim.s;
      if (s.drifting && s.driftTier >= top) hold = true;
      if (hold && !(b & A)) hold = false;
      if (hold && !s.drifting && s.grounded) return b & ~A;
      return hold ? b & ~A : b;
    };
  }
  return null;
}

/** The feel a ride rides: the candidates', and the pop taken away (every release on the flat quiet) when asked. */
function rideFeel(feel: FeelConfig | undefined, take: Take | null | undefined): FeelConfig | undefined {
  if (take !== 'pop') return feel;
  return { ...feel, flatDrift: true, quietTuck: true, tune: { ...feel?.tune, tuckTicks: 0 } };
}

const med = (a: readonly number[]): number => {
  const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!s.length) return NaN;
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
/** The length-weighted quantile: the stretch length at which a share p of all the time in stretches lies in shorter ones. */
const wmed = (a: readonly number[], p: number): number => {
  const s = a.filter((v) => v > 0).sort((x, y) => x - y);
  const total = s.reduce((x, y) => x + y, 0);
  let acc = 0;
  for (const v of s) {
    acc += v;
    if (acc >= total * p) return v;
  }
  return NaN;
};
const pct = (a: readonly number[], p: number): number => {
  const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};

/** One ride of one pilot on one mountain. */
export function ride(pilot: PilotName, def: { id: string; seed: number }, seed: number, opts: RideOpts = {}): RideOut & { sim: Any } {
  const cfg: Any = { seed: def.seed, chaos: rollOf(seed), sled: 0, charmPool: POOL };
  if (opts.mech !== false) cfg.mech = { lines: true };
  if (WINDOW && opts.mech !== false) cfg.window = true;
  const feel = rideFeel(opts.feel, opts.take);
  if (feel) cfg.feel = feel;
  const sim = new Sim(cfg) as Any;
  const hands = handsOf(pilot, sim, seed);
  const filter = takeAway(opts.take, sim);
  // The cap, watched on this Sim alone.
  let cutThisTick = 0;
  const cap0 = sim.capSpeed.bind(sim);
  sim.capSpeed = () => {
    const v = sim.s.speed;
    cap0();
    const d = v - sim.s.speed;
    if (d > 1e-9) cutThisTick += d;
  };
  // The pool's payments, watched the same way: the first tick it pays after a drift's release or a dash's press.
  let paidThisTick = false;
  const pay0 = sim.applyBoost.bind(sim);
  sim.applyBoost = () => {
    const p = sim.s.boostPool;
    pay0();
    if (sim.s.boostPool < p - 1e-9) paidThisTick = true;
  };
  const tracks = opts.field ?? [];
  const watch = tracks.length ? new RivalWatch(tracks.length, (i) => tracks[i].duel, () => true, sim.course.finishZ, true) : null;
  const them: Any[] = tracks.map(() => null);
  const tokens: ('show' | 'pass')[] = [];
  const max = (opts.maxSeconds ?? 600) * 60;
  const out = {
    riding: 0,
    air: 0,
    stretch: 0,
    stretches: [] as number[],
    takeoffs: {} as Record<string, number>,
    capCut: 0,
    capLost: 0,
    capNear: 0,
    overCap: 0,
    drifts: { begun: 0, reached: [0, 0, 0, 0], flat: 0, lip: 0, lapsed: 0, paid: [0, 0, 0, 0] },
    fallCost: [] as number[],
    lanterns: 0,
    vSum: 0,
    buckets: [] as number[],
    bucketN: [] as number[],
    driftPay: [] as number[],
    dashPay: [] as number[],
    draftTicks: 0,
  };
  const vHist: number[] = [];
  let pendingFall: { tick: number; v: number; z: number } | null = null;
  let pendingHit: { tick: number; v: number; d: number } | null = null;
  let hits = 0;
  let hitCost = 0;
  let driftTier = -1;
  let payWait: { kind: 'drift' | 'dash'; tick: number } | null = null;
  while (!sim.s.crashed && !sim.finished && sim.tick < max) {
    for (const t of tokens) {
      if (t === 'show') sim.showdownWon();
      else sim.stealWisp();
    }
    tokens.length = 0;
    let b = hands.next();
    if (opts.noSpend) b &= ~SPIRIT_BIT;
    if (tracks.length && sim.s.tumble === 0) {
      for (const tr of tracks) {
        const q = pointAt(tr, sim.tick - 1);
        if (q && !q.finished && draftsOn(sim.s, q)) {
          b |= DRAFT_BIT;
          break;
        }
      }
    }
    if (filter) b = filter(b);
    if (opts.hook) b = opts.hook(sim, b);
    const wasGrounded = sim.s.grounded;
    cutThisTick = 0;
    paidThisTick = false;
    sim.step(b);
    if (paidThisTick) opts.paidTicks?.push(sim.tick - 1);
    hands.after();
    opts.after?.(sim);
    const s = sim.s;
    const riding = s.tumble === 0 && !s.finished && !s.crashed;
    if (riding) {
      out.riding++;
      out.vSum += s.speed;
      if (!s.grounded) {
        out.air++;
        if (out.stretch > 0) out.stretches.push(out.stretch / 60);
        out.stretch = 0;
      } else out.stretch++;
      if (cutThisTick > 0) {
        out.capCut++;
        out.capLost += cutThisTick;
      }
      if (s.speed >= MAX_SPEED - 0.5) out.capNear++;
      if (s.speed > MAX_SPEED + 0.01) out.overCap++;
      if (b & DRAFT_BIT) out.draftTicks++;
    } else if (out.stretch > 0) {
      out.stretches.push(out.stretch / 60);
      out.stretch = 0;
    }
    const k = Math.floor(sim.tick / 600);
    out.buckets[k] = (out.buckets[k] ?? 0) + s.speed;
    out.bucketN[k] = (out.bucketN[k] ?? 0) + 1;
    vHist.push(s.speed);
    // Paid on the tick: the first tick the pool pays after a drift's release or a dash's press (a later tick than the
    // event's: a release adds to the pool after the tick's payment; a dash's press before it).
    if (payWait && paidThisTick && sim.tick > payWait.tick) {
      (payWait.kind === 'drift' ? out.driftPay : out.dashPay).push(sim.tick - payWait.tick);
      payWait = null;
    } else if (payWait && sim.tick - payWait.tick > 900) payWait = null;
    let launchLip = false;
    for (const e of sim.events as Any[]) {
      if (e.type === 'takeoff') {
        out.takeoffs[e.kind] = (out.takeoffs[e.kind] ?? 0) + 1;
        if (e.kind === 'lip') launchLip = true;
      }
    }
    for (const e of sim.events as Any[]) {
      if (e.type === 'drift') {
        if (e.phase === 'start') {
          out.drifts.begun++;
          driftTier = 0;
        } else if (e.phase === 'tier') driftTier = Math.max(driftTier, e.tier);
        else if (e.phase === 'release') {
          out.drifts.paid[e.tier]++;
          if (!wasGrounded || launchLip) out.drifts.lip++;
          else out.drifts.flat++;
          if (driftTier >= 0) out.drifts.reached[Math.max(driftTier, e.tier)]++;
          driftTier = -1;
          payWait = { kind: 'drift', tick: sim.tick };
        } else if (e.phase === 'end') {
          out.drifts.lapsed++;
          if (driftTier >= 0) out.drifts.reached[driftTier]++;
          driftTier = -1;
        }
      } else if (e.type === 'dash' && e.phase === 'start') {
        // (A dash on the snow pays on its own tick: applyBoost runs after startDash in the same step.)
        if (paidThisTick) out.dashPay.push(0);
        else payWait = { kind: 'dash', tick: sim.tick };
      } else if (e.type === 'lantern') out.lanterns++;
      else if (e.type === 'tumble' && e.phase === 'start') {
        const pre = vHist[Math.max(0, vHist.length - 31)];
        pendingFall = { tick: sim.tick, v: pre, z: s.z };
        if (driftTier >= 0) {
          out.drifts.lapsed++;
          out.drifts.reached[driftTier]++;
          driftTier = -1;
        }
      }
    }
    // (A drift that ends with no event: a takeoff ends it, sim.ts takeoff; so does a ward.)
    if (driftTier >= 0 && !s.drifting && !sim.events.some((e: Any) => e.type === 'drift')) {
      out.drifts.lapsed++;
      out.drifts.reached[driftTier]++;
      driftTier = -1;
    }
    for (const e of sim.events as Any[]) {
      if (e.type === 'ward' || e.type === 'bump' || e.type === 'scrape' || (e.type === 'tumble' && e.phase === 'start')) {
        hits++;
        if (!pendingHit) pendingHit = { tick: sim.tick, v: vHist[Math.max(0, vHist.length - 31)], d: sim.distance };
      }
    }
    if (pendingHit && sim.tick - pendingHit.tick > 30 && s.speed >= pendingHit.v * 0.9) {
      hitCost += Math.max(0, (sim.tick - pendingHit.tick) / 60 - (sim.distance - pendingHit.d) / Math.max(1, pendingHit.v));
      pendingHit = null;
    }
    // A fall's whole cost (r12-timeline.ts): from the fall until the sled is back at 90% of the speed it had half a
    // second before, less the time that distance would have taken at that speed.
    if (pendingFall && sim.tick - pendingFall.tick > 100 && s.speed >= pendingFall.v * 0.9) {
      const dt = (sim.tick - pendingFall.tick) / 60;
      const would = Math.abs(s.z - pendingFall.z) / Math.max(1, pendingFall.v);
      out.fallCost.push(dt - would);
      pendingFall = null;
    }
    if (watch) {
      for (let i = 0; i < tracks.length; i++) them[i] = pointAt(tracks[i], sim.tick - 1);
      const me = riderPoint(sim);
      for (const e of watch.step(sim.tick - 1, me, them)) {
        if (e.type === 'showdown' && e.phase === 'won') tokens.push('show');
        else if (e.type === 'steal' || e.type === 'gift') tokens.push('pass');
      }
    }
  }
  if (out.stretch > 0) out.stretches.push(out.stretch / 60);
  const left = pendingHit as { tick: number; v: number; d: number } | null;
  if (left) hitCost += Math.max(0, (sim.tick - left.tick) / 60 - (sim.distance - left.d) / Math.max(1, left.v));
  const fin = !!sim.finished;
  const ticks = fin ? sim.s.finishTick : sim.tick;
  let place = 0;
  if (tracks.length) {
    place = 1;
    for (const g of tracks) {
      const ahead = g.finishTick > 0 ? !fin || g.finishTick < ticks : !fin && g.distance > sim.distance;
      if (ahead) place++;
    }
  }
  const buckets = out.buckets.map((v, i) => v / out.bucketN[i]);
  let capFrom = -1;
  for (let i = 1; i < buckets.length; i++)
    if (buckets.slice(i, -1).length && buckets.slice(i, -1).every((v) => v >= 40)) {
      capFrom = i * 10;
      break;
    }
  return {
    sim,
    pilot,
    id: def.id,
    seed,
    variant: feelName(opts.feel),
    take: opts.take ?? '',
    finished: fin,
    crashed: !!sim.s.crashed,
    seconds: ticks / 60,
    distance: sim.distance,
    meanSpeed: out.vSum / Math.max(1, out.riding),
    air: out.air / Math.max(1, out.riding),
    groundMed: wmed(out.stretches, 0.5),
    groundP90: wmed(out.stretches, 0.9),
    groundN: out.stretches.length,
    takeoffs: out.takeoffs,
    capCut: out.capCut / Math.max(1, out.riding),
    capLost: out.capLost,
    capNear: out.capNear / Math.max(1, out.riding),
    overCap: out.overCap / Math.max(1, out.riding),
    drifts: out.drifts,
    falls: sim.s.falls,
    fallCost: out.fallCost,
    hits,
    hitCost,
    wards: sim.stats.wards,
    dashes: sim.stats.dashes,
    perfects: sim.stats.perfects,
    cleans: sim.stats.cleans,
    sketchies: sim.stats.sketchies,
    lanterns: out.lanterns,
    place,
    of: tracks.length + 1,
    capFrom,
    buckets,
    driftPay: out.driftPay,
    dashPay: out.dashPay,
    draftTicks: out.draftTicks,
    score: sim.score,
  };
}

/** A ride's figures without its Sim (for JSON). */
export function strip(r: RideOut & { sim?: Any }): RideOut {
  const { sim: _s, ...rest } = r;
  void _s;
  return rest;
}

/** A candidate set's name: `off` for none, else its switches joined with `+` (tune as `k=v`). */
export function feelName(f?: FeelConfig): string {
  if (!f) return 'off';
  const on = Object.entries(f)
    .filter(([k, v]) => k !== 'tune' && v === true)
    .map(([k]) => k);
  const t = f.tune ? Object.entries(f.tune).map(([k, v]) => `${k}=${v}`) : [];
  return on.length ? [...on, ...t].join('+') : 'off';
}

/** The reverse: `airBoost+softCap+softEase=2` to a FeelConfig (`off` none). */
export function feelOf(name: string): FeelConfig | undefined {
  if (!name || name === 'off') return undefined;
  const f: Any = {};
  for (const part of name.split('+')) {
    const [k, v] = part.split('=');
    if (v === undefined) f[k] = true;
    else {
      f.tune = f.tune ?? {};
      f.tune[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
    }
  }
  return f;
}

export { med, pct };
export const mean = (a: readonly number[]): number => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
export const f = (v: number, d = 1, w = 7): string => (Number.isFinite(v) ? v.toFixed(d) : '-').padStart(w);
