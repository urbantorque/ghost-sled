import { type Rider, riderByKey } from '../bot/roster';
import { MOUNTAINS } from '../sim/mountains';

// The rival gates (the second independent review, "make losing mean something"; DECISIONS 517). Seven of The Twelve each
// guard a mountain: beat Bram on Pinecrest and Frostfang opens. Five of them ride a sled you do not have, and it is yours
// when they lose. Losing pays nothing and opens nothing; it says who won, by how much and where you lost it.
//
// Nobody is stuck for good, and nobody is raced out of sight (DECISIONS 532). A guard rides a real recorded run and races
// you, not the clock: they hold close to you, never quicker than that run, until the last stretch, and then ride on at the
// pace the race was ridden at (pacer.ts GUARD_OPEN). `guardLead` is where they go into it, and it gives a step each time they
// beat you. Their race ends at a stage line (`line`), a minute or two down; the whole mountain, and its medals, come after.
//
// Pure: no DOM, render or audio imports.

export interface Gate {
  /** The mountain guarded, by id. */
  on: string;
  /** Its guard, by roster key. */
  rider: string;
  /** The guard's sled is won with the gate (sim/sleds.ts id). */
  wins: boolean;
  /** Steps already given (guardLead): the first guard races somebody who has never held the sled. */
  eased?: number;
  /** The stage line their race ends on (0 the first): the town at the bottom is for medals, once they are beaten. */
  line: number;
}

/** In the order the mountains open (unlock.ts UNLOCK_ORDER). */
export const GATES: readonly Gate[] = [
  { on: 'pinecrest', rider: 'bram', wins: true, line: 0, eased: 5 },
  { on: 'frostfang', rider: 'pip', wins: true, line: 1 },
  { on: 'gablefall', rider: 'rosa', wins: true, line: 1 },
  { on: 'ember', rider: 'suki', wins: false, line: 1 },
  { on: 'oldrun', rider: 'wren', wins: false, line: 1 },
  { on: 'sakura', rider: 'nessa', wins: true, line: 1 },
  { on: 'gullhaven', rider: 'tavi', wins: true, line: 1 },
];

export const gateOn = (mountain: string): Gate | null => GATES.find((g) => g.on === mountain) ?? null;
export const gateOf = (rider: string): Gate | null => GATES.find((g) => g.rider === rider) ?? null;

/** The stage line a race against this rider ends on here, or null: it goes to the town. */
export const lineOf = (mountain: string, rider: string): number | null => {
  const g = gateOn(mountain);
  return g?.rider === rider ? g.line : null;
};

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

/** Where a rider of The Twelve goes into the last stretch, metres off you (+ ahead), by the races they have beaten you in;
 *  then LEAD_STEP further back a race. Bram starts five steps down: once guards hunt you (pacer.ts GUARD_HUNT) four kinds of
 *  beginner beat them in 32 first races of 48 on the career lab, and lose the rest by one to three seconds. */
export const LEADS = [12, 4, -4] as const;
export const LEAD_STEP = 12;
export function guardLead(losses: number, rider = ''): number {
  const n = Math.max(0, losses) + (gateOf(rider)?.eased ?? 0);
  return n < LEADS.length ? LEADS[n] : LEADS[LEADS.length - 1] - LEAD_STEP * (n - LEADS.length + 1);
}
