import { MOUNTAINS } from '../sim/mountains';
import type { TitleIntro } from '../ui/contract';
import { tt } from '../ui/deck/title';
import { featureOpen, hourOpen, legsOpen, mirrorOpen } from './almanac';
import { hourWords, mountainName } from '../ui/deck/names';
import { albumCompletion } from './album';
import { flameNow } from './flame';
import type { SaveData } from './save';
import type { MomentVerb } from '../sim/moments';

// Round 10 (W3): each system is named only once the player reaches it (DECISIONS 412 and 413, notes/r10-words.md 1).
// A player's first ten runs name twelve terms: ghosts, charm, perfect landing, lantern, boost, medal, gifts, level, XP,
// missions, the Daily and The Twelve. The Daily and The Twelve arrive on run 3. Every later system waits until run 11
// and then comes one a run, so each is said once, in one line, and never ten at a time (notes/r10-deck.md 2).
//
// Nothing a save holds is taken away. A system the save has opened keeps working before it is named: the album still
// takes stickers and the contracts still pay. Only its name, its door and its block wait. A screen reads `reach` from
// its model; a model built without one names everything, as before round 10 (old tests, the harness).
//
// Pure: no DOM, render or audio imports.

export type System = 'daily' | 'twelve' | 'contracts' | 'ladder' | 'streak' | 'spareDay' | 'album' | 'stars' | 'almanac' | 'cup' | 'league' | 'trial' | 'hours' | 'mirror' | 'longNight';

/** Round 12 (q1, DECISIONS 454): the run the running score under the time and the finish's "Finish +N" arrive on. The
 *  first ten runs say the combo's own figure (it fills the lantern) and leave the points to the results; a points Trial
 *  or a score mission in force keeps them (a Trial link can bring one early). */
export const SCORE_RUN = 11;

/** Whether this run (1-based) says the running score and "Finish +N" (`points`: a points Trial or a score mission is in
 *  force). */
export function scoreSaid(run: number, points = false): boolean {
  return points || run >= SCORE_RUN;
}

/** The run perfect landings are named on (DECISIONS 413: the first lane teaches them then). Before it the HUD says "Good
 *  landing" (ui/fx.ts) and Details "Good landings" (ui/results.ts). */
export const LANDING_RUN = 3;

/**
 * Round 11 (first2): nothing asked before it is taught. A set piece whose ask needs a move the first two runs do not
 * teach (a drift on Mirror Lake, perfect landings in Old Town or on Petal Steps or the awnings, a spin and a flip over the
 * Blossom Leap, a wall ride round the Horseshoe) is not asked on runs 1 and 2: it plays with no card, chip or result,
 * and the lesson its move would bring waits too (game/app.ts pieceLesson). From LANDING_RUN it is asked, and teaches its
 * move as it plays (game/teach.ts PIECE_LESSON). The piece itself, its camera and its light are the world's and stay.
 * (The new-player critic's worst on three readings: "Perfect landings in a row" and "Drift both ways" on run 1.)
 */
export const PIECE_ASK_RUN: Readonly<Partial<Record<MomentVerb, number>>> = { slide: LANDING_RUN, steps: LANDING_RUN, awnings: LANDING_RUN, flourish: LANDING_RUN, glaze: LANDING_RUN };

/** Round 11 (first2): run 1 asks no set piece at all. It is the run that teaches steer, crouch and the jump, the lantern
 *  and the boost: round 10's rule, "nothing else is taught on a first ride". The First Drop's "Fly the high rings" came
 *  in the same seconds as a race to a line of light, took the card slot from it, and no reader saw how to reach the rings.
 *  From run 2 a piece is asked once its move is taught (PIECE_ASK_RUN). */
export const PIECE_FIRST_RUN = 2;

/** Whether a set piece with this verb is asked (its card, chip and result shown) on this run (1-based). */
export function pieceAsked(verb: MomentVerb, run: number): boolean {
  return run >= Math.max(PIECE_FIRST_RUN, PIECE_ASK_RUN[verb] ?? 1);
}

/**
 * Round 11 (teach1, DECISIONS 435): the word list. The first ten runs name thirteen terms: ghosts, charm, perfect
 * landing, lantern, boost, combo, medal, gifts, level, missions, the Daily, The Twelve and the lamplit line. "Combo" has
 * been on the HUD from run 1 since round 10, and the lamplit line arrives on run 6; to make room, XP waits until it is
 * reached, as the later systems do: until run 11 a level is said without its XP ("Level 2 opens the Kite String charm",
 * "Ride on for level 3"), and Details pays gifts alone. Nothing a save holds changes: the XP is earned and counted as
 * before, and only its word waits.
 */
export const XP_RUN = Number.POSITIVE_INFINITY;

/** Whether a screen of this run may say "XP": none does since the medals became the one ladder (DECISIONS 512). */
export function xpNamed(run: number): boolean {
  return run > XP_RUN;
}

/** Not named to a player any more (DECISIONS 512, after the independent review: "medals open everything"; the Cup, the
 *  Trials and the Long Night cut, the daily contracts, the stars, the album and the level rewards merged into medals).
 *  What a save holds of them stays in it. */
const NEVER = Number.POSITIVE_INFINITY;

/** The run each system is first named on. The first ten runs name none of the later ones; from run 11 one comes a run
 *  (two that are one thing come together: the Cup and its league, the streak and its spare day). A system that opens
 *  later than its run (the Long Night on level 10) is named when it opens. */
export const NAMED_FROM: Readonly<Record<System, number>> = {
  daily: 3,
  twelve: 3,
  hours: 3,
  mirror: 3,
  contracts: NEVER,
  ladder: NEVER,
  streak: NEVER,
  spareDay: NEVER,
  album: NEVER,
  stars: NEVER,
  almanac: NEVER,
  cup: NEVER,
  league: NEVER,
  trial: NEVER,
  longNight: NEVER,
};

/** Systems that come with no line on the title (21 December 2026, the greenlight review's "Cut, don't add"): a count of what
 *  you have, or a kindness, that sets up no race. Each still stands in its room from its run (NAMED_FROM). What is said
 *  there is now always something to ride. */
export const UNSAID: readonly System[] = ['contracts', 'album', 'stars', 'almanac', 'spareDay'];

/** The first ride whose title shows every mountain. Before it, the ones open and the next to open: five locks on a second
 *  visit said "not yet" five times. */
export const PICKER_ALL_RUN = 5;

/** The mountains a title shows, in the picker's order: all, or on the first rides those open, the next to open and the
 *  one picked. */
export function shownMountains<T extends { id: string; locked?: boolean }>(order: readonly T[], run: number, selected: string): T[] {
  if (run >= PICKER_ALL_RUN) return [...order];
  const next = order.find((c) => c.locked);
  return order.filter((c) => !c.locked || c === next || c.id === selected);
}

/** The order the systems are introduced in when several are due at once (a save loaded late, a level that opens two). */
export const SYSTEMS: readonly System[] = ['daily', 'contracts', 'twelve', 'ladder', 'streak', 'spareDay', 'album', 'stars', 'almanac', 'cup', 'league', 'trial', 'hours', 'mirror', 'longNight'];

/** What a screen may name: each system, and the run the screen belongs to (1 on a fresh save's title). */
export type Reach = Readonly<Record<System, boolean>> & { readonly run: number };

/** The reach of a screen on a given run: the title before run `run`, or that run's results. */
export function reachAt(run: number): Reach {
  const out = { run } as Record<System, boolean> & { run: number };
  for (const s of SYSTEMS) out[s] = run >= NAMED_FROM[s];
  return out;
}

/** The title's reach: the run the player rides next (runs done, plus one). */
export function reachOf(d: Pick<SaveData, 'runs'>): Reach {
  return reachAt(d.runs + 1);
}

/** Everything named: a model built without a reach (old tests, the harness, a save from before round 10's first run). */
export const ALL_NAMED: Reach = reachAt(Number.POSITIVE_INFINITY);

/** Whether the save holds the system, so its one line has something to point at. The Daily, The Twelve, the ladder, the
 *  stars, the level rewards and the Cup are every player's; the rest open on a level, a flame or a duel. */
export function heldIn(s: System, d: SaveData, today: string): boolean {
  switch (s) {
    case 'contracts':
      return featureOpen(d, 'contracts');
    case 'album':
      return featureOpen(d, 'album');
    case 'trial':
      return featureOpen(d, 'trials') || d.twelve?.crowned === true;
    case 'streak':
      return flameNow(d.flame, today).streak >= 2;
    case 'spareDay':
      return flameNow(d.flame, today).ember;
    case 'hours':
      return MOUNTAINS.some((m) => hourOpen(d, m.id));
    case 'mirror':
      return MOUNTAINS.some((m) => mirrorOpen(d, m.id));
    case 'longNight':
      return legsOpen(d) > 0;
    case 'ladder':
      return d.runs > 0;
    default:
      return true;
  }
}

/** The systems due their one line now: named on the next title, held by the save, and not said before. `said` is the
 *  save's list (SaveData.reached); absent (a save from before round 10), everything named on the run before counts as
 *  said, so an old save is never told what it already knows. */
export function dueNow(d: SaveData, today: string): System[] {
  const reach = reachOf(d);
  const said = saidIn(d, today);
  return SYSTEMS.filter((s) => reach[s] && !said.includes(s) && heldIn(s, d, today));
}

/** The systems said, from the save, or for a save from before round 10 everything it held that was named on the run
 *  before. */
function saidIn(d: SaveData, today: string): string[] {
  if (d.reached) return d.reached;
  const before = reachAt(d.runs);
  return SYSTEMS.filter((s) => before[s] && heldIn(s, d, today));
}

/** The systems due now, marked said in the save (SaveData.reached, written once it holds something), in the order
 *  they are introduced. The caller says each one's line once (introOf) and saves. */
export function noteReached(d: SaveData, today: string): System[] {
  const was = d.reached;
  const said = saidIn(d, today);
  const due = dueNow(d, today);
  const all = [...said, ...due.filter((s) => !said.includes(s))];
  if (all.length && (due.length || !was)) d.reached = all;
  return due;
}

/** A system's one line and the door it waits behind ("New" on the door until it is opened). */
export function introOf(s: System, d: SaveData): TitleIntro {
  const progress = (line: string): TitleIntro => ({ door: 'progress', line });
  const events = (line: string): TitleIntro => ({ door: 'events', line });
  switch (s) {
    case 'daily':
    case 'streak':
    case 'spareDay':
    case 'cup':
    case 'league':
    case 'trial':
      return events(tt(`title.new.${s}` as const));
    case 'album':
      return progress(tt('title.new.album', { n: albumCompletion(d.album).got }));
    case 'hours': {
      const m = MOUNTAINS.find((x) => hourOpen(d, x.id));
      return progress(m ? tt('title.new.hours', { mountain: mountainName(m.id), phrase: hourWords(m.id)?.phrase ?? '' }) : tt('title.new.hoursAny'));
    }
    default:
      return progress(tt(`title.new.${s}` as const));
  }
}
