import type { SaveData } from './save';
import { firstRunOf } from './charmpool';

// The short first run (21 December 2026, the owner's word: "Shorten first run"). Pinecrest is 4,500 m, and a weak
// rider's first go at it took five to six minutes: longer than most people give a game they have just opened. So a
// save's very first run ends at the first stage line, 1,758 m down, with the finish the whole mountain has: the arch,
// the confetti, a place among the ghosts at that line.
//
// It is Bram's race (DECISIONS 532, gates.ts): Bram's line is this one, so finishing ahead of them here opens the next
// mountain and hands over their sled, as it does on any later run. (Until then this run opened nothing, and the next asked
// for the same rider over the same snow, won already or not.) It is not Pinecrest finished: it sets no best time, keeps no
// ghost of you and elects no grudge (app.ts stageOnly, settle.ts settleRun's `short`).
//
// It helps a beginner (sim.ts SimConfig.starter): the great ramp stands across the whole course at 295 m, where the plain
// course has a small kicker most weak riders steer past, so everybody flies in their first 20 seconds, comes down on
// clear snow and rides on to the great cliff at 617 m; and a fall is up sooner. Everyone else's runs and every record keep
// the plain course and the plain rules: neither the line nor the helps are ever encoded, so no short run, a wreck
// neither, is kept as a record, shared, or raced as your ghost.
//
// Pure: no DOM, render or audio imports.

/** The stage a short run ends on (0 the first). */
export const SHORT_STAGE = 0;

/** Metres before a short run's line where its riders stop reading you (pacer.ts reading) and ride on at their own pace. A
 *  whole mountain's riders do it a stage out, so its last stage is raced on what each really rides. Here that left the
 *  weakest beginner last by half a minute (the career lab's clumsy pilot, 21 rides of 24), so they read you almost to the
 *  line, and wait for a fall as the opener does (ghosts.ts pace). The lab's 24 rides each: the clumsy pilot 3rd to 5th of
 *  six on 16 and within a second of the next rider on half, the novice 2nd or 3rd, the skilled pilots first. */
export const SHORT_OPEN_M = 20;

/** Its line, metres (the big wall it ends on is a stretch longer than the 1,450 m it was, DECISIONS 516): the riders of its field are ones who reach it without a fall (field.ts cleanTo). */
export const SHORT_LINE_M = 1758;

/** Metres a rider's ghost is lifted at `z` over the great ramp, `v` its speed (m/s): up the ramp's face, then a flight
 *  off its lip, measured from the ground its record rode. */
export function greatLift(r: { z: number; len: number; h: number }, z: number, v: number): number {
  const u = (z - r.z) / r.len;
  if (u <= 0) return 0;
  if (u <= 1) return r.h * u * u;
  const d = z - r.z - r.len;
  const t = d / Math.max(12, v);
  return Math.max(0, r.h + ((2 * r.h) / r.len) * d - 4.9 * t * t);
}

/** The mountain a short run is on: the one a new save opens on. */
export const SHORT_MOUNTAIN = 'pinecrest';

export interface ShortRunAsk {
  /** The mountain about to be ridden (a Daily's, a Cup's or a Trial's is never `pinecrest`). */
  mountain: string;
  /** A friend's challenge rides here: it is raced on the whole mountain, as the friend rode it. */
  friend: boolean;
  /** A run with rules or a length of its own: a Trial, a night's leg, a mirror, a replayed record. */
  other: boolean;
}

/** Whether the run about to start is a save's short first run. */
export function shortRun(save: SaveData, ask: ShortRunAsk): boolean {
  return firstRunOf(save) && ask.mountain === SHORT_MOUNTAIN && !ask.friend && !ask.other;
}
