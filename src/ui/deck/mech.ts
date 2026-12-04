import { type Deck, deckOf } from './index';

// Round 11 (DECISIONS 435, the mech1 lane): the words of the lamplit line and the ghosts' gift. The line's card and chip
// go through the one card slot (the set pieces' card: its name, what to do in marigold, then the chip that counts, then
// the result); a lit line and a gift each say themselves once on the callout line, with their points. Four words or
// fewer a line, a figure with its word, the voice of ART.md 10. The terms: "lamplit line" joins the word list (435); a
// gift is said by what it is (light from a ghost), not named as a system, and never as "gift" (the currency's word). "Lantern" is the meter, a boost is the act (never dash, never ward).
// The first-time tips (teach1's tip system reads them, keyed on the sim's 'mech' events): `tip.*`. The "How to ride"
// sheet's rows: `sheet.*`.

export const MECH = {
  // ---------------------------------------------------------------- the lamplit line, on the card slot
  /** The card as a line comes into sight, about four seconds out: its name, and the rule. */
  'line.card.name': 'Lamplit line',
  'line.card.rule': 'Clean, no boost',
  /** The chip while it is ridden: lamps taken of five. (Non-breaking spaces round "of": a figure never wraps away.)
   *  (Round 11, DECISIONS 444: figure first, as every count was turned this round: "3 of 7 gates", "0 of 6 roofs".) */
  'line.chip.count': '{n} of {of} lamps',
  /** All five: the lantern it lights is the news. */
  'line.chip.lit': 'All five, lantern lit',
  /** Out, named by what put it out (only a hard hit, a boost or a lamp missed does). */
  'line.chip.out.bump': 'Bumped: line dark',
  'line.chip.out.scrape': 'Scraped: line dark',
  'line.chip.out.ward': 'Crashed: line dark',
  'line.chip.out.fall': 'Fell: line dark',
  'line.chip.out.boost': 'Boosted: line dark',
  'line.chip.out.miss': 'Missed a lamp',
  /** For a screen reader, as the chip's count is hidden from it: the result, said once. */
  'line.said.lit': 'Lamplit line: all five, a lantern lit',
  'line.said.out': 'Lamplit line. {why}',

  // ---------------------------------------------------------------- the callout line, with points
  /** A line lit ("Lamplit line +600"). */
  'style.lamplit': 'Lamplit line',
  /** A ghost's gift: who gave it, as light ("Light from Mila +150"; your own best ghost is "your best"). Never "gift" on
   *  screen: gifts are what the game pays out, and a ghost's gift is light for the lantern, not those. */
  'style.gift': 'Ghost light',
  'gift.from': 'Light from {name}',
  'gift.fromBest': 'Light from your best',

  // ---------------------------------------------------------------- the first-time tips (teach1's slots)
  /** The first line in sight, run 6 or after, if the card has gone and the first lamp is still ahead. */
  'tip.line': 'Ride all five lamps',
  /** The first line passed by or put out: once, on the next one. */
  'tip.lineMissed': 'Thread the lamps clean',
  /** The first time a ghost the rider can pass is within reach (its light brightens). */
  // (Round 11, clear3: the light it gives named, so "Light from Old Wren" a moment later answers it; "Pass ghosts close"
  // and the light read to a reader as two things.)
  'tip.gift': 'Pass close for light',

  // ---------------------------------------------------------------- the "How to ride" sheet's rows
  // (Title Case, as the sheet's other row names are: DECISIONS 444. The card stays sentence case, as every card is.)
  'sheet.line.name': 'Lamplit Line',
  'sheet.line.line': 'Ride all five lamps, clean and with no boost, and a whole lantern lights.',
  'sheet.gift.name': 'Ghosts',
  'sheet.gift.line': 'Pass a ghost close while you ride clean and it lights your lantern.',
} as const satisfies Deck;

export type MechId = keyof typeof MECH;

export const tm = deckOf(MECH);

/** A broken line's chip, by what put it out (sim.ts LineOut). */
export function lineOutWords(why: string): string {
  const k = `line.chip.out.${why}` as MechId;
  return k in MECH ? tm(k) : tm('line.chip.out.miss');
}
