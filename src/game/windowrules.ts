import { LINES_RUN } from '../sim/mech';
import type { CourseRules } from '../sim/course';
import type { SimConfig, TracksConfig } from '../sim/sim';

// Round 12, f2 (DECISIONS 454, notes/r12-f2.md): the rules the game hands a run, pure, so tests/r12rules.test.ts pins
// them apart from app.ts (which no test can import). app.ts runExtra, its demo, its Trial branch and its rival probe read
// these four and nothing else of the window.

type Rules = Pick<SimConfig, 'mech' | 'window' | 'core' | 'big' | 'tracks'>;

/** The dev switches that change a live run's rules (app.ts liveRules' call): `lamps` stands the lines on any run, `r10`
 *  rides round 10's rules, `r11` round 11's. `r11` is read behind import.meta.env.DEV alone, so a release never passes
 *  it. `lamps` and `r10` are read behind DEV_ON, which a release sets too when its address carries ?debug (round 10's
 *  tester path): a release with ?debug&r10rules rides round 10's rules and so no window, and ?debug&lamps stands the
 *  lines from run 1. A release without ?debug passes none. */
export interface RulesDev {
  lamps?: boolean;
  r10?: boolean;
  r11?: boolean;
  /** Round 12's window without the core ride (?r12rules, behind import.meta.env.DEV as r11 is). */
  r12?: boolean;
  /** The core ride without the big walls (?r13rules, the same way): what was published on 22 December 2026. */
  r13?: boolean;
  /** The big walls without the Ghost Tracks (?r14rules, the same way): what was published on 23 December 2026. */
  r14?: boolean;
}

/** A live run's rules, `runs` the save's runs before it: round 11's on every run (the ghosts' gift from run 1, the lamplit
 *  lines from run LINES_RUN) and the window beside them, the record's bits 28, 29 and 30 (DECISIONS 435, 454). `own` is
 *  this rider's part of the Ghost Tracks (DECISIONS 516): whether the sled is helped round, and the gold. */
export function liveRules(runs: number, dev: RulesDev = {}, own: TracksConfig = {}): Rules {
  const r: Rules = { mech: { lines: runs + 1 >= LINES_RUN || dev.lamps === true }, window: true, core: true, big: true, tracks: own };
  if (dev.r10) delete r.mech;
  if (!r.mech || dev.r11) delete r.window;
  if (!r.window || dev.r12) delete r.core;
  if (!r.core || dev.r13) delete r.big;
  if (!r.big || dev.r14) delete r.tracks;
  return r;
}

/** A demo's rules: its record's own, the window only beside round 11's (replay.ts never reads one without the other). */
export function recordRules(rec: Rules): Rules {
  return { ...(rec.mech ? { mech: rec.mech } : {}), ...(rec.mech && rec.window ? { window: true, ...(rec.core ? { core: true, ...(rec.big ? { big: true, ...(rec.tracks ? { tracks: rec.tracks } : {}) } : {}) } : {}) } : {}) };
}

/** The course those rules are ridden on (course.ts courseFor's third word). */
export const courseRules = (r: Pick<SimConfig, 'core' | 'big' | 'tracks'>): CourseRules => (r.core === true && r.big === true ? (r.tracks ? 3 : 2) : r.core === true);

/** What a Trial keeps of the run's rules when it hands the sim its own mountain, chaos and pool (trial.ts trialConfig):
 *  the player's round 11 rules and, beside them, the window, as the Trial's field rides it (trialfield.ts). */
export function trialRules(live: Rules): Rules {
  return recordRules(live);
}

/** Whether the field may start a showdown on this run (ghosts.ts rivalProbe's `duels`): not on a window run that is the
 *  save's first, whose lessons are not raced; on every other run, as before the window. */
export function duelsOn(sim: { readonly w: boolean; readonly config: Pick<SimConfig, 'firstRun'> }): boolean {
  return !(sim.w && sim.config.firstRun === true);
}
