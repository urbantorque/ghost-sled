import { type Rider, riderByKey } from '../bot/roster';
import { MOUNTAINS } from '../sim/mountains';

// The rival gates (the second independent review, "make losing mean something"; DECISIONS 517). Seven of The Twelve each
// guard a mountain: beat Bram on Pinecrest and Frostfang opens. Five of them ride a sled you do not have, and it is yours
// when they lose. Losing pays nothing and opens nothing; it says who won, by how much and where you lost it.
//
// Nobody is stuck for good. A guard rides a real recorded run, at a pace set for where it stands on the way: Bram, whom a
// new player meets on their second run, the gentlest. After LOSSES_FREE losses the guard starts to slip: real mistakes,
// each a fall you can see, which close the gap to your own best run here a share at a time, until SLIP_SHARE is whole.
//
// Pure: no DOM, render or audio imports.

export interface Gate {
  /** The mountain guarded, by id. */
  on: string;
  /** Its guard, by roster key. */
  rider: string;
  /** The guard's time here, over its recorded run's. */
  ease: number;
  /** The guard's sled is won with the gate (sim/sleds.ts id). */
  wins: boolean;
}

/** In the order the mountains open (unlock.ts UNLOCK_ORDER). */
export const GATES: readonly Gate[] = [
  { on: 'pinecrest', rider: 'bram', ease: 1.17, wins: true },
  { on: 'frostfang', rider: 'pip', ease: 1.12, wins: true },
  { on: 'gablefall', rider: 'rosa', ease: 1.02, wins: true },
  { on: 'ember', rider: 'suki', ease: 1.12, wins: false },
  { on: 'oldrun', rider: 'wren', ease: 1, wins: false },
  { on: 'sakura', rider: 'nessa', ease: 1.06, wins: true },
  { on: 'gullhaven', rider: 'tavi', ease: 1.06, wins: true },
];

export const gateOn = (mountain: string): Gate | null => GATES.find((g) => g.on === mountain) ?? null;
export const gateOf = (rider: string): Gate | null => GATES.find((g) => g.rider === rider) ?? null;

/** Where a rider is raced: the mountain they guard, else the one they call home (MOUNTAINS' index). */
export function groundOf(r: Pick<Rider, 'key' | 'home'>): number {
  const g = gateOf(r.key);
  const i = g ? MOUNTAINS.findIndex((m) => m.id === g.on) : -1;
  return i >= 0 ? i : r.home;
}

/** The sled a rider beaten hands over, or null. */
export function sledWonFrom(rider: string): number | null {
  const g = gateOf(rider);
  return g?.wins ? (riderByKey(rider)?.sled ?? null) : null;
}

/** Who a sled is won from, or null for the Pine Flyer, which is yours from the start. */
export function holderOf(sled: number): { rider: Rider; on: string } | null {
  for (const g of GATES) {
    const r = g.wins ? riderByKey(g.rider) : null;
    if (r && r.sled === sled) return { rider: r, on: g.on };
  }
  return null;
}

/** Losses to a rider before they start to slip. */
export const LOSSES_FREE = 3;
/** The share of the gap to your best run here that the slips give back, by losses from LOSSES_FREE on. */
export const SLIP_SHARE = [0.4, 0.65, 0.88, 1] as const;
/** Past that, a rider finishes this much behind your best run, a step more a loss. */
export const SLIP_PAST = 0.012;
/** What one slip costs, seconds, and the most a run holds. */
export const SLIP_S = 3;
export const SLIPS_MOST = 6;

export interface RivalPace {
  /** The time the rider finishes in, seconds. */
  time: number;
  /** The rate its record plays at before any slip. */
  pace: number;
  /** Seconds lost to slips. */
  lost: number;
}

/**
 * How a rider of The Twelve rides against you: their recorded time here, eased for the gate they guard, then the slips
 * that `losses` have earned. `yours` is your best run here lately (seconds, a run that fell short read at its pace), or
 * null with none.
 */
export function rivalPace(own: number, ease: number, losses: number, yours: number | null): RivalPace {
  const base = own * ease;
  const pace = 1 / ease;
  const past = losses - LOSSES_FREE;
  if (past < 0 || yours === null || !(yours > 0)) return { time: base, pace, lost: 0 };
  const share = SLIP_SHARE[Math.min(past, SLIP_SHARE.length - 1)];
  const target = yours * (1 + SLIP_PAST * Math.max(1, past - SLIP_SHARE.length + 2));
  const lost = Math.max(0, (target - base) * share);
  // (A slip under half a second is no slip anyone sees.)
  return lost < 0.5 ? { time: base, pace, lost: 0 } : { time: base + lost, pace, lost };
}

/** How many falls a rider's lost seconds are, and what each costs. */
export function slipsFor(lost: number): { n: number; each: number } {
  if (lost <= 0) return { n: 0, each: 0 };
  const n = Math.max(1, Math.min(SLIPS_MOST, Math.round(lost / SLIP_S)));
  return { n, each: lost / n };
}
