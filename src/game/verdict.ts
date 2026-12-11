import { clock, gapSeconds as gapWords, timeGap } from './standing';
import { tr } from '../ui/deck/results';
import { nb } from '../ui/words';

/** A gap in whole tenths as words, the figure held to its unit ("1.2 s", a non-breaking space between). */
const gapSeconds = (tenths: number): string => nb(gapWords(tenths));

// The results' verdict (round 12, R1 and R4, DECISIONS 454): how this run went against the last one on its mountain,
// then against your best when the best is not that run, where the time went, and one thing to try. It takes the place
// the points line had under the moment's fact, whose figure read as the run's worth: readers judged every run by it
// and called a slower run better (0 of 30 right, notes/r12-r0.md). R0's words, measured at 30 of 30: "9.2 s slower
// than last time · 18.6 s to find in Mirror Lake", and "7.3 s slower than last time · best 1:52.2".
//
// The last run is the save's (save.ts lastRunOf, read as the run started): a run that did not finish has no time to
// set against, and is never said as "last time". A first ride draws no verdict.
//
// Pure: no DOM, render or audio imports.

/** A stage's time this close to another's is the same time (a tenth either way reads as level). */
const LEVEL_TENTHS = 0;
/** A stage with less than this to find says nothing (whole tenths: 0.5 s). */
const FIND_TENTHS = 5;

export interface VerdictInput {
  /** This run's finish time, seconds, or null for a run that did not reach the line. */
  time: number | null;
  /** The last run here as this one started: its time (null: it did not finish) and its stages' own times. */
  last: { time: number | null; laps: readonly number[] } | null;
  /** Your best here as this run started: its time and the clock at each stage line. */
  best: { time?: number; splits?: readonly number[] } | null;
  /** This run set a new best time. */
  newBest: boolean;
  /** Each stage's own time this run, seconds (the stages crossed). */
  laps: readonly number[];
  /** The stages' names as the run's cards said them. */
  stages: readonly string[];
  /** The stage each fall came in (0 the first). */
  fallsIn: readonly number[];
  /** Set pieces lost this run: the name and the stage it is in. */
  lost: ReadonlyArray<{ name: string; stage: number }>;
  /** Round 12 (dev only, `?r12open=soft`): a run that opened a mountain says the last time, not "slower" (R0's other
   *  way: "Last time 2:13.7 · 18.6 s to find in Mirror Lake"). */
  soft?: boolean;
}

export type VerdictVs = 'quicker' | 'slower' | 'level' | 'best' | 'none';

export interface VerdictRow {
  name: string;
  /** This stage's own time, seconds. */
  seconds: number;
  /** Seconds against the last run's same stage (minus is quicker), null without one. */
  vsLast: number | null;
  vsBest: number | null;
  falls: number;
  /** A set piece lost in this stage, by name. */
  lost: string | null;
}

export interface Verdict {
  /** The line in the points line's place, or null (a first ride, a wreck after a wreck). */
  line: string | null;
  /** Against the last run (or the best, without a last finish): the bar's own question. */
  vs: VerdictVs;
  /** The stage with the most to find, and what cost it there ("5.0 s to find in Mirror Lake: 2 falls there"). */
  find: string | null;
  /** The find is said in the line (else apart from it: the button's reason, or its own line). */
  findInLine: boolean;
  /** Each stage against the last run and the best, for Details. */
  rows: VerdictRow[];
  /** No run here came before this one (no last run, no best, as it started): Details' points row says it is the
   *  first, where no best can be named (r1, q1's notes item 14). */
  first?: boolean;
}

const lapsOf = (splits: readonly number[] | undefined): number[] => (splits ?? []).map((m, i, all) => m - (i > 0 ? all[i - 1] : 0));

/** The signed gap between two times in whole tenths as their clocks read (plus: `a` is slower). */
function tenthsOver(a: number, b: number): number {
  const g = timeGap(a, b);
  return a >= b ? g : -g;
}

/** The verdict on a run. */
export function verdictOf(v: VerdictInput): Verdict {
  return { ...verdictCore(v), first: v.last === null && !v.best };
}

function verdictCore(v: VerdictInput): Verdict {
  const lastLaps = v.last?.laps ?? [];
  const bestLaps = lapsOf(v.best?.splits);
  const rows: VerdictRow[] = v.laps.map((s, i) => ({
    name: v.stages[i] ?? '',
    seconds: s,
    vsLast: typeof lastLaps[i] === 'number' && lastLaps[i] > 0 ? s - lastLaps[i] : null,
    vsBest: typeof bestLaps[i] === 'number' && bestLaps[i] > 0 ? s - bestLaps[i] : null,
    falls: v.fallsIn.filter((f) => f === i).length,
    lost: v.lost.find((p) => p.stage === i)?.name ?? null,
  }));
  const lastTime = v.last?.time ?? null;
  const bestTime = v.best?.time && v.best.time > 0 ? v.best.time : null;
  // A wreck: the last time, when the last run finished, so the reader can set the two side by side.
  if (v.time === null) return { line: lastTime !== null ? tr('results.verdict.wreck', { time: clock(lastTime) }) : null, vs: lastTime !== null ? 'slower' : 'none', find: null, findInLine: false, rows };
  // (Where to look: against the last run when this one was slower than it, else against the best; on a new best,
  // against the best it beat.)
  const slowerThanLast = lastTime !== null && tenthsOver(v.time, lastTime) > LEVEL_TENTHS;
  const ref = slowerThanLast && lastLaps.length > 0 ? 'last' : 'best';
  const find = findWords(rows, ref, v.newBest);
  if (v.newBest) {
    // (The fact says it in the best's gold: "A new best time, 12.5 s quicker". The line says what is still to find.)
    return { line: bestTime !== null ? find : null, vs: bestTime !== null ? 'best' : 'none', find: bestTime !== null ? find : null, findInLine: find !== null, rows };
  }
  if (lastTime === null) {
    if (bestTime === null) return { line: null, vs: 'none', find: null, findInLine: false, rows };
    const g = tenthsOver(v.time, bestTime);
    const head = g > LEVEL_TENTHS ? tr('results.verdict.slowerBest', { gap: gapSeconds(g) }) : tr('results.verdict.levelBest');
    return { line: find ? tr('results.verdict.join', { a: head, b: find }) : head, vs: g > LEVEL_TENTHS ? 'slower' : 'level', find, findInLine: find !== null, rows };
  }
  const g = tenthsOver(v.time, lastTime);
  const vs: VerdictVs = g > LEVEL_TENTHS ? 'slower' : g < -LEVEL_TENTHS ? 'quicker' : 'level';
  const head = vs === 'slower' && v.soft ? tr('results.verdict.lastTime', { time: clock(lastTime) }) : vs === 'slower' ? tr('results.verdict.slower', { gap: gapSeconds(g) }) : vs === 'quicker' ? tr('results.verdict.quicker', { gap: gapSeconds(-g) }) : tr('results.verdict.level');
  // The best joins as a time when it is not the last run; else the stage to find does.
  const bestApart = bestTime !== null && tenthsOver(lastTime, bestTime) > LEVEL_TENTHS;
  if (bestApart && bestTime !== null) return { line: tr('results.verdict.join', { a: head, b: tr('results.verdict.best', { time: clock(bestTime) }) }), vs, find, findInLine: false, rows };
  return { line: find ? tr('results.verdict.join', { a: head, b: find }) : head, vs, find, findInLine: find !== null, rows };
}

/** The stage with the most to find against the last run or the best, and what cost it there; null with under half a
 *  second anywhere. */
function findWords(rows: readonly VerdictRow[], ref: 'last' | 'best', still: boolean): string | null {
  let at = -1;
  let most = FIND_TENTHS - 1;
  rows.forEach((r, i) => {
    const d = ref === 'last' ? r.vsLast : r.vsBest;
    if (d === null) return;
    const t = tenthsOver(r.seconds, r.seconds - d);
    if (t > most) {
      most = t;
      at = i;
    }
  });
  if (at < 0) return null;
  const r = rows[at];
  const gap = gapSeconds(most);
  const stage = r.name;
  if (still) return tr('results.find.still', { gap, stage });
  if (r.lost) return tr('results.find.piece', { gap, stage, piece: r.lost });
  if (r.falls > 0) return tr('results.find.falls', { gap, stage, n: r.falls });
  return tr('results.find', { gap, stage });
}
