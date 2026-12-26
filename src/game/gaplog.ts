import { NONE } from '../sim/ghosttracks';
import type { Sim } from '../sim/sim';

// Where a race was won or lost (the second independent review, "Pip won by 5.4, you lost the most at Serac Gate"; DECISIONS
// 518). While you ride, the tick you pass each GAP_STEP metres is kept; at the line the same is read off the rider you
// raced, and the two make one line: your gap to them, from the top of the mountain to the bottom. The stretch where that
// line falls furthest is the one place the results name.
//
// Pure: no DOM, render or audio imports. The sim is only read.

/** Metres between two readings. */
export const GAP_STEP = 25;
/** The longest a bad stretch may be, metres: past that it is a slower ride and not a mistake. */
export const BAD_SPAN = 325;
/** A stretch that cost less than this (s) is not named. */
export const BAD_LEAST = 0.35;
/** A stretch is off the tracks when this share of it was. */
const OFF_SHARE = 0.5;

/** What was happening where the time went. */
export type BadCause = 'fall' | 'wall' | 'tracks' | null;

export interface BadPlace {
  /** Metres down the course. */
  from: number;
  to: number;
  /** Seconds it cost. */
  lost: number;
  cause: BadCause;
}

/** Your ride as the gap reads it: one run's. */
export class GapLog {
  /** The tick you passed GAP_STEP * (i + 1) metres. */
  readonly ticks: number[] = [];
  /** The share of each step ridden on the snow with no track under you. */
  readonly off: number[] = [];
  /** Where you fell, metres. */
  readonly falls: number[] = [];
  private n = 0;
  private bare = 0;
  private down = false;

  step(sim: Sim): void {
    const s = sim.s;
    this.n++;
    if (sim.t && s.grounded && sim.onTrack === NONE) this.bare++;
    if (s.fall > 0 && !this.down) this.falls.push(s.z);
    this.down = s.fall > 0;
    while (s.z >= (this.ticks.length + 1) * GAP_STEP) {
      this.ticks.push(sim.tick);
      this.off.push(this.n > 0 ? this.bare / this.n : 0);
      this.n = 0;
      this.bare = 0;
    }
  }
}

/**
 * Your gap to a rider at every step both reached, seconds (behind is over 0), the first at the start line. `theirs` is the
 * tick of the race they passed a place, or null where they never did. The last reading is the finish's own, when both
 * finished, so the line ends on the margin the results say.
 */
export function gapCurve(log: Pick<GapLog, 'ticks'>, theirs: (z: number) => number | null, finishZ: number, end: number | null): number[] {
  const out = [0];
  for (let i = 0; i < log.ticks.length; i++) {
    const z = (i + 1) * GAP_STEP;
    if (z > finishZ) break;
    const t = theirs(z);
    if (t === null) break;
    out.push((log.ticks[i] - t) / 60);
  }
  if (end !== null && out.length > 1) out[out.length - 1] = end;
  return out;
}

/** The stretch the gap grew most over, or null for a race with no one place to name. */
export function worstOf(curve: readonly number[], log: Pick<GapLog, 'off' | 'falls'>, walls: ReadonlyArray<{ z0: number; z1: number }>): BadPlace | null {
  const most = Math.round(BAD_SPAN / GAP_STEP);
  let a = 0;
  let b = 0;
  for (let i = 0; i < curve.length; i++) for (let j = i + 1; j <= Math.min(curve.length - 1, i + most); j++) if (curve[j] - curve[i] > curve[b] - curve[a] + 1e-9) [a, b] = [i, j];
  const lost = curve[b] - curve[a];
  if (!(lost >= BAD_LEAST)) return null;
  // (Its ends drawn in to where the loss is: the last tenth of it either way is a slower ride.)
  while (b - a > 2 && curve[a + 1] - curve[a] < lost * 0.04) a++;
  while (b - a > 2 && curve[b] - curve[b - 1] < lost * 0.04) b--;
  const from = a * GAP_STEP;
  const to = b * GAP_STEP;
  const off = log.off.slice(a, b);
  const cause: BadCause = log.falls.some((z) => z >= from - GAP_STEP && z <= to)
    ? 'fall'
    : walls.some((w) => Math.min(w.z1, to) - Math.max(w.z0, from) > (to - from) / 2)
      ? 'wall'
      : off.length > 0 && off.reduce((x, y) => x + y, 0) / off.length >= OFF_SHARE
        ? 'tracks'
        : null;
  return { from, to, lost: curve[b] - curve[a], cause };
}

/** A curve drawn at `n` points or fewer, its ends and the bad stretch's kept. */
export function thinned(curve: readonly number[], n: number, keep: readonly number[] = []): Array<{ i: number; gap: number }> {
  const every = Math.max(1, Math.ceil(curve.length / n));
  return curve.flatMap((gap, i) => (i % every === 0 || i === curve.length - 1 || keep.includes(i) ? [{ i, gap }] : []));
}
