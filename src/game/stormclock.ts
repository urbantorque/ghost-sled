// DECISIONS 525: weather shows the mountain. A blizzard's lightning, by the run's own clock: when each bolt falls, how
// much of the valley it opens and when its thunder comes. Pure, so the world (which draws it) and the app (which sounds
// it) read the same bolt, and a run ridden again has the same storm.

/** The first bolt falls this long into a run (s): the line, the count and the weather's own card come first. */
export const BOLT_FIRST_S = 12;
/** Between two bolts (s): the least, and how much longer one may take. (Never near three a second: one flash each.) */
export const BOLT_GAP_S = 9;
export const BOLT_GAP_MORE_S = 5;
/** The bolt's light: up in a blink, held while the valley is read, gone by BOLT_S. */
const RISE = 0.05;
const HOLD = 0.6;
export const BOLT_S = 1.7;
/** Reduced motion: the storm thins and closes again, slowly, with no flash and no stroke. */
const STILL_RISE = 0.7;
const STILL_S = 2.6;
/** Its thunder, this long after (s): a mile off. */
export const THUNDER_S = 1.25;

export interface Bolt {
  /** Which, from 0; -1 before the first. */
  n: number;
  /** When it fell (s into the run). */
  at: number;
  /** Which side of the peak its stroke stands, -1 to 1, and its own shape. */
  side: number;
  seed: number;
}

const hash = (a: number, b: number): number => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** The last bolt to have fallen `t` seconds into a run whose chaos seed is `seed`. */
export function boltAt(seed: number, t: number): Bolt {
  let at = BOLT_FIRST_S;
  if (t < at) return { n: -1, at: -Infinity, side: 0, seed: 0 };
  let n = 0;
  for (;;) {
    const next = at + BOLT_GAP_S + BOLT_GAP_MORE_S * hash(seed, n);
    if (next > t) break;
    at = next;
    n++;
  }
  const s = hash(seed ^ 0x5bd1, n) * 2 - 1;
  return { n, at, side: Math.sign(s || 1) * (0.35 + 0.65 * Math.abs(s)), seed: hash(seed ^ 0x77a3, n) * 90 };
}

/** How far a bolt `since` seconds old has opened the storm, 0 to 1. */
export function boltLight(since: number, still = false): number {
  if (!(since >= 0)) return 0;
  const rise = still ? STILL_RISE : RISE;
  const end = still ? STILL_S : BOLT_S;
  if (since < rise) return since / rise;
  if (since < rise + HOLD) return 1;
  if (since >= end) return 0;
  const q = 1 - (since - rise - HOLD) / (end - rise - HOLD);
  return q * q * (3 - 2 * q);
}
