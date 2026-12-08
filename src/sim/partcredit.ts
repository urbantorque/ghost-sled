import type { MomentVerb } from './moments';

// Round 12, the sim's window (DECISIONS 454 item 7; S0's form B, notes/r12-s0.md section 5): a set piece lost close pays
// part of a lantern, for the verb's own act and never for riding through. A win pays the whole lantern, as it always did.
// The share goes through the Sim's charge(), as a win's does, so the sled's gain and the flow scale it and a full lantern
// takes nothing. Only a run with SimConfig.window (the record's bit 30) is paid: without it a loss pays nothing, as
// before.
//
//   counted   rings, gates, beam, steps, shatter, peal, stacks, kindle, chain, awnings, washing. One short with two
//             thirds of the count or more: a half. Two or more short, still two thirds or more: a quarter. A full count
//             that still lost (the Lamp Road with a row dark): a quarter. Under two thirds: nothing.
//   way       slide, follow, glaze, soar. Nine tenths of the way or more: a half. Two thirds or more: a quarter.
//   tail      carry, collapse. Nine tenths or more: a quarter. The flame and the span are ridden most of their way by a
//             rider who tries nothing, so only the last tenth counts.
//   surge     Off the lip fast enough but short of the shelf, or off at 95% of the speed asked or more: a quarter.
//   flourish  The trick landed clean or perfect with two thirds of it: a half; a third: a quarter. Not landed: nothing.
//   none      race, split. A plain ride comes close by design.
// Never on a fall: a fall or a ward inside the piece, or down at its decision, pays nothing.
//
// Pure: no DOM, render or audio imports.

export type PartFamily = 'counted' | 'way' | 'tail' | 'surge' | 'flourish' | 'none';

export const PART_FAMILY: Readonly<Record<MomentVerb, PartFamily>> = {
  rings: 'counted',
  gates: 'counted',
  beam: 'counted',
  steps: 'counted',
  shatter: 'counted',
  peal: 'counted',
  stacks: 'counted',
  kindle: 'counted',
  chain: 'counted',
  awnings: 'counted',
  washing: 'counted',
  slide: 'way',
  follow: 'way',
  glaze: 'way',
  soar: 'way',
  carry: 'tail',
  collapse: 'tail',
  surge: 'surge',
  flourish: 'flourish',
  race: 'none',
  split: 'none',
};

/** A set piece's measure as it was decided. */
export interface PartMeasure {
  /** counted: how many of the count were taken (gates and marks threaded, the best row), and the count. */
  got: number;
  of: number;
  /** way and tail: the share of the way (0 to 1). surge: the speed off the lip over the speed asked. flourish: the share
   *  of the trick landed (half turns and flips, each up to what is asked). */
  share: number;
  /** surge: off the lip fast enough (but short of the shelf). flourish: landed clean or perfect. */
  ok: boolean;
  /** A fall or a ward inside the piece, or down at its decision. */
  fell: boolean;
}

/** What a decision is due, as a share of a lantern before the sled's gain: 1 a win, 0.5 or 0.25 a loss paid part credit,
 *  0 a loss paid nothing. */
export function partDue(verb: MomentVerb, won: boolean, m: PartMeasure): number {
  if (won) return 1;
  if (m.fell) return 0;
  switch (PART_FAMILY[verb]) {
    case 'counted':
      // (Two thirds in whole numbers: 2 of 3 pays, 3 of 5 does not.)
      if (m.of <= 0 || m.got * 3 < m.of * 2) return 0;
      return m.got === m.of - 1 ? 0.5 : 0.25;
    case 'way':
      return m.share >= 0.9 ? 0.5 : m.share * 3 >= 2 ? 0.25 : 0;
    case 'tail':
      return m.share >= 0.9 ? 0.25 : 0;
    case 'surge':
      return m.ok || m.share >= 0.95 ? 0.25 : 0;
    case 'flourish':
      if (!m.ok) return 0;
      return m.share * 3 >= 2 ? 0.5 : m.share * 3 >= 1 ? 0.25 : 0;
    default:
      return 0;
  }
}
