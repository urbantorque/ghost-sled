import { MOUNTAINS, biomeForSeed } from '../sim/mountains';
import { Rng, hash32 } from '../sim/prng';
import { FINISH_Z, clock } from './standing';
import { tm } from '../ui/deck/missions';

// Rotating missions: three active at a time, each a one-run goal. Completing one pays gifts and
// the slot rolls to the next mission in the rotation. The rotation is a seeded shuffle per cycle
// (one pass through every mission), drawn inside difficulty bands so a new player is never handed a
// 720 first; the seed is captured into the save once, so a later name change never reorders a cycle.
// A biome mission whose mountain is still locked is skipped and comes back in a later cycle. From the
// second cycle on, missions grow: a tier II or III entry asks for more and pays more.

export interface RunSummary {
  mountain: string;
  biome: string;
  score: number;
  distance: number;
  /** What the run itself paid in gifts (stage lines and the finish; passes are paid apart). */
  gifts: number;
  /** Spirit lights taken, lanterns spent on dashes, obstacles ridden through, sky gates flown, wards taken. */
  lights: number;
  dashes: number;
  phased: number;
  skyGates: number;
  wards: number;
  perfects: number;
  maxAirtime: number;
  maxHalfTurns: number;
  flips: number;
  driftSeconds: number;
  draftSeconds: number;
  nearMisses: number;
  bestCombo: number;
  maxSpeed: number;
  smashes: number;
  gates: number;
  yetiHop: boolean;
  outranAvalanche: boolean;
  /** For mid-run pops the director passes min(passedThisRun, shownPasses), so a jostle never pops. */
  ghostsPassed: number;
  grudgeBeaten: boolean;
  chaos: boolean;
  /** How long the run has lasted, seconds. */
  seconds: number;
  /** Over the finish line, and the time it took (0 until then). */
  finished: boolean;
  finishSeconds: number;
  /** Wipeouts this run, free or not. */
  tumbles: number;
  wallRides: number;
  grinds: number;
  /** The course's finish line (round 9: a new mountain's own length; absent, the five's 4,500 m). */
  finishZ?: number;
  /** Round 12 (R1): each stage's own time, seconds, for the stages crossed (the settle keeps it as the last run's). */
  laps?: number[];
  /** A save's short first run (shortrun.ts): its passes pay and count for missions, and open no mountain. */
  short?: boolean;
}

/** How a progress figure reads: metres, seconds, m/s, spin degrees (half turns x 180) or a count. */
export type MissionUnit = 'm' | 's' | 'm/s' | 'deg' | 'n';

export interface MissionDef {
  id: string;
  /** The tier I text (tiered text comes from missionTier). */
  text: string;
  target: number;
  reward: number;
  metric: (r: RunSummary) => number;
  /** Only offered on this biome. */
  biome?: string;
  /** Per tier above I: 'x2' doubles the target (up to `cap`), a number is added, 0 never grows. */
  grow: 'x2' | number;
  /** The tiered target's ceiling, so a tier III never asks for a run nobody can ride. */
  cap?: number;
  /** The mission's text for a target. */
  say: (target: number) => string;
  unit: MissionUnit;
}

const NF = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
/** A distance with its unit, joined so it never breaks: 1600 -> "1,600 m". */
const metresOf = (v: number): string => `${NF.format(v)}\u00a0m`;
/** A finish faster than `s` seconds: met or not (a slower time is no progress toward it). Only on a course of the five's
 *  length (round 9): a shorter mountain's time is not a quicker run. */
const under = (s: number) => (r: RunSummary): number => (r.finished && r.finishSeconds < s && (r.finishZ ?? FINISH_Z) === FINISH_Z ? 1 : 0);

const DEFS: MissionDef[] = [
  { id: 'dist800', text: '', target: 800, reward: 25, metric: (r) => r.distance, grow: 'x2', cap: FINISH_Z, unit: 'm', say: (t) => tm('mission.dist', { m: metresOf(t) }) },
  { id: 'perfect2', text: '', target: 2, reward: 30, metric: (r) => r.perfects, grow: 1, unit: 'n', say: (t) => tm('mission.perfect', { n: t }) },
  { id: 'pass1', text: '', target: 1, reward: 25, metric: (r) => r.ghostsPassed, grow: 1, unit: 'n', say: (t) => tm('mission.pass', { n: t }) },
  { id: 'lights20', text: '', target: 20, reward: 25, metric: (r) => r.lights, grow: 10, unit: 'n', say: (t) => tm('mission.lights', { n: t }) },
  { id: 'dash2', text: '', target: 2, reward: 30, metric: (r) => r.dashes, grow: 2, unit: 'n', say: (t) => tm('mission.dash', { n: t }) },
  { id: 'drift5', text: '', target: 5, reward: 30, metric: (r) => r.driftSeconds, grow: 2, unit: 's', say: (t) => tm('mission.drift', { n: t }) },
  { id: 'air15', text: '', target: 1.5, reward: 25, metric: (r) => r.maxAirtime, grow: 0.5, unit: 's', say: (t) => tm('mission.air', { n: t }) },
  { id: 'near4', text: '', target: 4, reward: 35, metric: (r) => r.nearMisses, grow: 1, unit: 'n', say: (t) => tm('mission.near', { n: t }) },
  { id: 'spin360', text: '', target: 2, reward: 35, metric: (r) => r.maxHalfTurns, grow: 1, unit: 'deg', say: (t) => tm('mission.spin', { deg: String(t * 180) }) },
  { id: 'draft4', text: '', target: 4, reward: 35, metric: (r) => r.draftSeconds, grow: 2, unit: 's', say: (t) => tm('mission.draft', { n: t }) },
  { id: 'finish1', text: '', target: 1, reward: 40, metric: (r) => (r.finished ? 1 : 0), grow: 0, unit: 'n', say: () => tm('mission.finish') },
  { id: 'wall1', text: '', target: 1, reward: 35, metric: (r) => r.wallRides, grow: 1, unit: 'n', say: (t) => tm('mission.wall', { n: t }) },
  { id: 'combo3k', text: '', target: 3000, reward: 40, metric: (r) => r.bestCombo, grow: 'x2', cap: 40000, unit: 'n', say: (t) => tm('mission.combo', { n: t }) },
  { id: 'dist2000', text: '', target: 2000, reward: 45, metric: (r) => r.distance, grow: 'x2', cap: FINISH_Z, unit: 'm', say: (t) => tm('mission.dist', { m: metresOf(t) }) },
  { id: 'flip1', text: '', target: 1, reward: 50, metric: (r) => r.flips, grow: 1, unit: 'n', say: (t) => tm('mission.flip', { n: t }) },
  { id: 'pass3', text: '', target: 3, reward: 50, metric: (r) => r.ghostsPassed, grow: 1, unit: 'n', say: (t) => tm('mission.pass', { n: t }) },
  { id: 'speed36', text: '', target: 36, reward: 40, metric: (r) => r.maxSpeed, grow: 2, cap: 42, unit: 'm/s', say: (t) => tm('mission.speed', { n: t }) },
  { id: 'perfect5', text: '', target: 5, reward: 55, metric: (r) => r.perfects, grow: 1, unit: 'n', say: (t) => tm('mission.perfect', { n: t }) },
  { id: 'smash3', text: '', target: 3, reward: 35, metric: (r) => r.smashes, biome: 'alpine', grow: 1, unit: 'n', say: (t) => tm('mission.smash', { n: t }) },
  { id: 'phase1', text: '', target: 1, reward: 45, metric: (r) => r.phased, grow: 2, unit: 'n', say: (t) => tm('mission.phase', { n: t }) },
  { id: 'skygate1', text: '', target: 1, reward: 50, metric: (r) => r.skyGates, grow: 1, unit: 'n', say: (t) => tm('mission.skygate', { n: t }) },
  { id: 'grind2', text: '', target: 2, reward: 45, metric: (r) => r.grinds, grow: 1, unit: 'n', say: (t) => tm('mission.grind', { n: t }) },
  { id: 'clean1', text: '', target: 1, reward: 55, metric: (r) => (r.finished && r.tumbles === 0 ? 1 : 0), grow: 0, unit: 'n', say: () => tm('mission.clean') },
  { id: 'time210', text: '', target: 1, reward: 50, metric: under(210), grow: 0, unit: 'n', say: () => tm('mission.time', { time: clock(210).slice(0, -2) }) },
  { id: 'gates3', text: '', target: 3, reward: 40, metric: (r) => r.gates, biome: 'blossom', grow: 1, unit: 'n', say: (t) => tm('mission.gates', { n: t }) },
  { id: 'score12k', text: '', target: 12000, reward: 60, metric: (r) => r.score, grow: 'x2', cap: 100000, unit: 'n', say: (t) => tm('mission.score', { n: t }) },
  { id: 'spin720', text: '', target: 4, reward: 70, metric: (r) => r.maxHalfTurns, grow: 1, unit: 'deg', say: (t) => tm('mission.spin', { deg: String(t * 180) }) },
  { id: 'grudge', text: '', target: 1, reward: 60, metric: (r) => (r.grudgeBeaten ? 1 : 0), grow: 0, unit: 'n', say: () => tm('mission.grudge') },
  { id: 'combo10k', text: '', target: 10000, reward: 80, metric: (r) => r.bestCombo, grow: 'x2', cap: 40000, unit: 'n', say: (t) => tm('mission.combo', { n: t }) },
  { id: 'dist4000', text: '', target: 4000, reward: 90, metric: (r) => r.distance, grow: 'x2', cap: FINISH_Z, unit: 'm', say: (t) => tm('mission.dist', { m: metresOf(t) }) },
  { id: 'score40k', text: '', target: 40000, reward: 120, metric: (r) => r.score, grow: 'x2', cap: 100000, unit: 'n', say: (t) => tm('mission.score', { n: t }) },
  { id: 'time185', text: '', target: 1, reward: 80, metric: under(185), grow: 0, unit: 'n', say: () => tm('mission.time', { time: clock(185).slice(0, -2) }) },
  { id: 'time160', text: '', target: 1, reward: 120, metric: under(160), grow: 0, unit: 'n', say: () => tm('mission.time', { time: clock(160).slice(0, -2) }) },
];

export const MISSIONS: readonly MissionDef[] = DEFS.map((d) => ({ ...d, text: d.say(d.target) }));

/** Difficulty bands, by index into MISSIONS: the rotation shuffles inside each band. The first band
 *  is the onboarding trio, kept in order on the first cycle so a fresh save rides 800 m, lands two
 *  perfects and passes a ghost first. */
const BANDS: ReadonlyArray<readonly [number, number]> = [
  [0, 3],
  [3, 12],
  [12, 24],
  [24, MISSIONS.length],
];


export interface MissionState {
  /** tier: 1 to 3 from the second cycle on (read as a.tier ?? 1). stale: runs in a row it has made no progress in
   *  (round 8: five offers a swap). */
  active: Array<{ id: string; best: number; tier?: number; stale?: number }>;
  /** Next index into the rotation (cycle = floor(cursor / MISSIONS.length)). */
  cursor: number;
  completed: number;
  /** The rotation's shuffle seed, captured once so a later name change never reshuffles it. */
  seed?: number;
  /** The UTC day a mission was last swapped (one swap a day). */
  swapDay?: string;
}

/** Which biomes count for the rotation: the ones whose mountain is unlocked. */
export interface MissionCtx {
  unlockedBiomes: ReadonlySet<string>;
  /** Mission slots held (round 8: missionSlots). Left out, three. */
  slots?: number;
}

/** Mission slots by runs ridden (round 8, the rewards paced): one for a save's first run, two for its second, then
 *  three. A first run finishes one mission, not three. */
export function missionSlots(runs: number): number {
  return Math.max(1, Math.min(3, runs + 1));
}

/** The biomes of every mountain open at this mark on the unlock ladder (unlock.ts unlockMark). */
export function unlockedBiomes(mark: number): Set<string> {
  const out = new Set<string>();
  for (const m of MOUNTAINS) if (mark >= m.unlockGhosts) out.add(biomeForSeed(m.seed));
  return out;
}

/** A seed for saves made before the seed was captured (the save store passes hashString(name)). */
const DEFAULT_SEED = 0x6d15510e;

export function newMissionState(seed = DEFAULT_SEED, ctx: MissionCtx = { unlockedBiomes: unlockedBiomes(0) }): MissionState {
  const s: MissionState = { active: [], cursor: 0, completed: 0, seed: seed >>> 0 };
  topUp(s, ctx);
  return s;
}

let orderMemo: { seed: number; cycle: number; order: number[] } | null = null;

/**
 * One cycle of the rotation: every mission index exactly once, shuffled inside its difficulty band by
 * an rng seeded from the captured seed and the cycle. The first cycle keeps the onboarding band in
 * order.
 */
export function cycleOrder(seed: number, cycle: number): readonly number[] {
  if (orderMemo && orderMemo.seed === seed && orderMemo.cycle === cycle) return orderMemo.order;
  const rng = new Rng(hash32(seed, cycle, 0x6d15));
  const order: number[] = [];
  BANDS.forEach(([a, b], bi) => {
    const band: number[] = [];
    for (let i = a; i < b; i++) band.push(i);
    if (!(cycle === 0 && bi === 0)) {
      for (let i = band.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        const t = band[i];
        band[i] = band[j];
        band[j] = t;
      }
    }
    order.push(...band);
  });
  orderMemo = { seed, cycle, order };
  return order;
}

/** Fills the free slots from the rotation, skipping missions already active and biome missions whose
 *  mountain is locked (they come back in a later cycle). No ctx means every biome counts. */
export function topUp(s: MissionState, ctx?: MissionCtx): void {
  const ids = new Set(s.active.map((a) => a.id));
  const seed = (s.seed ?? DEFAULT_SEED) >>> 0;
  const L = MISSIONS.length;
  let guard = 0;
  while (s.active.length < (ctx?.slots ?? 3) && guard++ < L * 3) {
    const cycle = Math.floor(s.cursor / L);
    const def = MISSIONS[cycleOrder(seed, cycle)[s.cursor % L]];
    s.cursor++;
    if (ids.has(def.id)) continue;
    if (def.biome && ctx && !ctx.unlockedBiomes.has(def.biome)) continue;
    ids.add(def.id);
    const tier = def.grow ? Math.min(3, 1 + cycle) : 1;
    s.active.push(tier > 1 ? { id: def.id, best: 0, tier } : { id: def.id, best: 0 });
  }
}

export function missionDef(id: string): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}

/** A mission at a tier: its text (with " (II)" or " (III)"), target and reward. Old saves read as I. */
export function missionTier(def: MissionDef, tier: number | undefined): { tier: number; text: string; target: number; reward: number } {
  const t = def.grow ? Math.max(1, Math.min(3, Math.floor(tier ?? 1))) : 1;
  if (t === 1) return { tier: 1, text: def.text, target: def.target, reward: def.reward };
  const up = t - 1;
  let target = def.grow === 'x2' ? def.target * 2 ** up : def.target + def.grow * up;
  if (def.cap !== undefined) target = Math.min(def.cap, target);
  const reward = Math.round((def.reward * 1.5 ** up) / 5) * 5;
  // (Round 10, W2: a harder tier says its bigger figure and nothing more; "(II)" was a numeral with no word.)
  return { tier: t, text: def.say(target), target, reward };
}

/** Round 12 (q2, the critics' recheck s5): the cards' short forms, by the mission's kind (its id less its figure). */
const CARD: Record<string, (t: number, name?: string) => string> = {
  dist: (t) => tm('mission.card.dist', { m: metresOf(t) }),
  pass: (t) => tm('mission.card.pass', { n: t }),
  lights: (t) => tm('mission.card.lights', { n: t }),
  dash: (t) => tm('mission.card.dash', { n: t }),
  drift: (t) => tm('mission.card.drift', { n: t }),
  air: (t) => tm('mission.card.air', { n: t }),
  near: (t) => tm('mission.card.near', { n: t }),
  draft: (t) => tm('mission.card.draft', { n: t }),
  wall: (t) => tm('mission.card.wall', { n: t }),
  combo: (t) => tm('mission.card.combo', { n: t }),
  flip: (t) => tm('mission.card.flip', { n: t }),
  phase: (t) => tm('mission.card.phase', { n: t }),
  skygate: (t) => tm('mission.card.skygate', { n: t }),
  grind: (t) => tm('mission.card.grind', { n: t }),
  gates: (t) => tm('mission.card.gates', { n: t }),
  score: (t) => tm('mission.card.score', { n: t }),
  grudge: (_t, name) => (name ? tm('mission.card.grudgeName', { name }) : tm('mission.card.grudge')),
};

/** Round 12 (q2, the critics' recheck s5): a mission at a tier on the run's goal card, under "Mission": four words or
 *  fewer, a figure one (ART.md 10). Its own words where they are as short ("Land a 720 spin"); undefined for no mission. */
export function missionCard(id: string, tier: number | undefined, rider?: string): string | undefined {
  const def = missionDef(id);
  if (!def) return undefined;
  const t = missionTier(def, tier);
  return CARD[id.replace(/\d.*$/, '')]?.(t.target, rider) ?? t.text;
}

/** How far along a mission is, in its own unit ("540 of 800 m", "1.2 of 1.5 s", "1 of 2"). */
export function missionProgressText(def: MissionDef, progress: number, target: number): string {
  const p = Math.min(progress, target);
  switch (def.unit) {
    case 'm':
      return tm('mission.of.m', { v: Math.floor(p), t: target });
    case 's':
      return tm('mission.of.s', { v: Math.floor(p * 10) / 10, t: target });
    case 'm/s':
      return tm('mission.of.speed', { v: Math.floor(p), t: target });
    case 'deg':
      return tm('mission.of.n', { v: String(Math.floor(p) * 180), t: String(target * 180) });
    default:
      return tm('mission.of.n', { v: Math.floor(p), t: target });
  }
}

export interface MissionResult {
  id: string;
  text: string;
  progress: number;
  target: number;
  /** 1 for a mission in seconds (its progress reads "1.9/2"), else 0. */
  dp?: 0 | 1;
  reward: number;
  done: boolean;
  justCompleted: boolean;
}

/** Apply a finished run. Returns the views for the results screen and the gifts earned. Unknown ids
 *  (a mission retired since the save was written) are dropped. */
export function applyRun(s: MissionState, r: RunSummary, ctx?: MissionCtx): { views: MissionResult[]; reward: number } {
  const views: MissionResult[] = [];
  let reward = 0;
  const keep: MissionState['active'] = [];
  for (const a of s.active) {
    const def = missionDef(a.id);
    if (!def) continue;
    const t = missionTier(def, a.tier);
    const applicable = !def.biome || def.biome === r.biome;
    const value = applicable ? def.metric(r) : 0;
    if (value > a.best) delete a.stale;
    else a.stale = (a.stale ?? 0) + 1;
    a.best = Math.max(a.best, value);
    const done = a.best >= t.target;
    views.push({ id: def.id, text: t.text, progress: Math.min(a.best, t.target), target: t.target, dp: def.unit === 's' ? 1 : 0, reward: t.reward, done, justCompleted: done });
    if (done) {
      reward += t.reward;
      s.completed++;
    } else keep.push(a);
  }
  s.active = keep;
  topUp(s, ctx);
  return { views, reward };
}

/** Runs without progress before a mission may be swapped (round 8: a mission the player cannot finish no longer
 *  holds its slot for good; the novice pilot held three for 80 runs). */
export const SWAP_AFTER = 5;

/** The mission the results may offer to swap today, or null: the stalest one held SWAP_AFTER runs or more without
 *  progress, at most one swap a day. */
export function swappable(s: MissionState, day: string): string | null {
  if (s.swapDay === day) return null;
  let best: MissionState['active'][number] | null = null;
  for (const a of s.active) if ((a.stale ?? 0) >= SWAP_AFTER && (!best || (a.stale ?? 0) > (best.stale ?? 0))) best = a;
  return best?.id ?? null;
}

/** Swaps a stale mission for the next in the rotation (it comes back in a later cycle). False when it may not be. */
export function swapMission(s: MissionState, id: string, day: string, ctx?: MissionCtx): boolean {
  if (swappable(s, day) !== id) return false;
  s.active = s.active.filter((a) => a.id !== id);
  s.swapDay = day;
  topUp(s, ctx);
  // The one just dropped may not come straight back.
  if (s.active.some((a) => a.id === id)) {
    s.active = s.active.filter((a) => a.id !== id);
    topUp(s, ctx);
  }
  return true;
}

/** Live view of current missions (title screen). Unknown ids are left out. */
export function missionViews(s: MissionState): MissionResult[] {
  const out: MissionResult[] = [];
  for (const a of s.active) {
    const def = missionDef(a.id);
    if (!def) continue;
    const t = missionTier(def, a.tier);
    out.push({ id: def.id, text: t.text, progress: Math.min(a.best, t.target), target: t.target, dp: def.unit === 's' ? 1 : 0, reward: t.reward, done: false, justCompleted: false });
  }
  return out;
}
