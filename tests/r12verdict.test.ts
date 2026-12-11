import { describe, expect, it } from 'vitest';
import { type VerdictInput, verdictOf } from '../src/game/verdict';
import type { ResultsModel } from '../src/ui/contract';
import { tryLine, verdictLine } from '../src/ui/sequence';

// Round 12 (R1, R4, DECISIONS 454): the results' verdict. Against the last run here first, then the best when the best
// is not that run (R0's words, read right by 30 of 30), and where the time went.

const N = '\u00a0';
const stages = ['Timberline Glades', 'Mirror Lake', 'the last stretch'];
const run = (o: Partial<VerdictInput>): VerdictInput => ({
  time: 130,
  last: null,
  best: null,
  newBest: false,
  laps: [40, 50, 40],
  stages,
  fallsIn: [],
  lost: [],
  ...o,
});
// (The clock at each stage line, as a best keeps them.)
const at = (laps: number[]): number[] => laps.map((_, i) => laps.slice(0, i + 1).reduce((a, b) => a + b, 0));

describe('the verdict', () => {
  it('draws nothing on a first ride', () => {
    const v = verdictOf(run({}));
    expect(v.line).toBeNull();
    expect(v.vs).toBe('none');
  });

  it('says slower than last time, then the best as a time when the best is not the last run', () => {
    const v = verdictOf(run({ time: 130, last: { time: 122.7, laps: [38, 44.7, 40] }, best: { time: 112.2, splits: at([36, 40, 36.2]) } }));
    expect(v.vs).toBe('slower');
    expect(v.line).toBe(`7.3${N}s slower than last time · best 1:52.2`);
    // (The stage with the most to find against the last run, apart from the line.)
    expect(v.findInLine).toBe(false);
    expect(v.find).toBe(`5.3${N}s to find in Mirror Lake`);
  });

  it('joins the stage to find when the best is the last run', () => {
    const v = verdictOf(run({ time: 130, last: { time: 120.8, laps: [38, 42.8, 40] }, best: { time: 120.8, splits: at([38, 42.8, 40]) } }));
    expect(v.line).toBe(`9.2${N}s slower than last time · 7.2${N}s to find in Mirror Lake`);
    expect(v.findInLine).toBe(true);
  });

  it('says quicker than last time, and what cost the stage with most to find', () => {
    const v = verdictOf(run({ time: 130, last: { time: 135, laps: [42, 50, 43] }, best: { time: 125, splits: at([40, 44, 41]) }, fallsIn: [1, 1] }));
    expect(v.vs).toBe('quicker');
    expect(v.line).toBe(`5.0${N}s quicker than last time · best 2:05.0`);
    expect(v.find).toBe(`6.0${N}s to find in Mirror Lake: 2${N}falls there`);
  });

  it('names a set piece lost in the stage to find', () => {
    const v = verdictOf(run({ time: 130, last: { time: 125, laps: [40, 45, 40] }, best: { time: 125, splits: at([40, 45, 40]) }, lost: [{ name: 'The Ice Bridge', stage: 1 }], fallsIn: [1] }));
    expect(v.find).toBe(`5.0${N}s to find in Mirror Lake, at The Ice Bridge`);
  });

  it('says the same time as last time to the tenth', () => {
    const v = verdictOf(run({ time: 130.02, last: { time: 130, laps: [40, 50, 40] } }));
    expect(v.vs).toBe('level');
    expect(v.line).toBe('The same time as last time');
  });

  it('on a new best, says only what is still to find (the fact says the best)', () => {
    const v = verdictOf(run({ time: 130, newBest: true, last: { time: 140, laps: [40, 60, 40] }, best: { time: 135, splits: at([38, 55, 42]) } }));
    expect(v.vs).toBe('best');
    expect(v.line).toBe(`2.0${N}s still to find in Timberline Glades`);
    // (A save's first finish is a best with nothing before it: no verdict.)
    expect(verdictOf(run({ newBest: true })).line).toBeNull();
  });

  it('a Twelve fact on a new best puts the best in the line, and the stage to find on its own line', () => {
    // (Captured 10 Dec, run 22 from novice-20: "Juno Vale held you off by 1.3 s" and a best by 2.7 s, and "1.8 s still to
    // find in the last stretch" was said nowhere.)
    const verdict = verdictOf(run({ time: 130, newBest: true, last: { time: 140, laps: [40, 60, 40] }, best: { time: 135, splits: at([38, 55, 42]) } }));
    const m = { verdict, finish: { seconds: 130, newBest: true, bestTime: 135 }, twelve: { tone: 'held' } } as unknown as ResultsModel;
    expect(verdictLine(m)).toBe(`A new best time, 5.0${N}s quicker`);
    expect(tryLine(m)).toBe(`2.0${N}s still to find in Timberline Glades`);
    // (Without the fact, the line says it, and once is enough.)
    const plain = { verdict, finish: { seconds: 130, newBest: true, bestTime: 135 } } as unknown as ResultsModel;
    expect(verdictLine(plain)).toBe(verdict.line);
    expect(tryLine(plain)).toBeNull();
  });

  it('after a wreck, sets the best against the run when there is no last finish', () => {
    const v = verdictOf(run({ time: 130, last: { time: null, laps: [] }, best: { time: 125, splits: at([40, 45, 40]) } }));
    expect(v.vs).toBe('slower');
    expect(v.line).toBe(`5.0${N}s slower than your best · 5.0${N}s to find in Mirror Lake`);
  });

  it('on a wreck, gives the last time to set beside it', () => {
    expect(verdictOf(run({ time: null, laps: [40], last: { time: 125, laps: [] } })).line).toBe('Last time you finished in 2:05.0');
    expect(verdictOf(run({ time: null, laps: [40], last: { time: null, laps: [] } })).line).toBeNull();
  });

  it('keeps a row for each stage against the last run and the best, with its falls', () => {
    const v = verdictOf(run({ last: { time: 125, laps: [41, 44, 40] }, best: { time: 120, splits: at([39, 42, 39]) }, fallsIn: [1] }));
    expect(v.rows.map((r) => [r.name, r.vsLast?.toFixed(1), r.vsBest?.toFixed(1), r.falls])).toEqual([
      ['Timberline Glades', '-1.0', '1.0', 0],
      ['Mirror Lake', '6.0', '8.0', 1],
      ['the last stretch', '0.0', '1.0', 0],
    ]);
  });

  it('says nothing to find under half a second', () => {
    const v = verdictOf(run({ time: 130.3, last: { time: 130, laps: [40, 49.9, 40] } }));
    expect(v.find).toBeNull();
    expect(v.line).toBe(`0.3${N}s slower than last time`);
  });
});

describe("Details' points line (R5)", () => {
  it('says what the trick chains paid, and a best only where a run here came before', async () => {
    const { pointsWords } = await import('../src/ui/results');
    const verdict = verdictOf(run({ last: { time: 125, laps: [40, 45, 40] } }));
    expect(pointsWords({ score: 15942, newBest: false, verdict, ridden: null })).toBe('15,942');
    expect(pointsWords({ score: 15942, newBest: true, verdict, ridden: { survived: [], pieces: [], races: [], chains: 4960, falls: 0, saves: 0, charms: [] } })).toBe('15,942, your best here · 4,960 from trick chains');
    // (A first ride here names no best: it says it is the first, with or without the chains. r1, q1's notes item 14.)
    const first = verdictOf(run({}));
    expect(first.first).toBe(true);
    expect(pointsWords({ score: 15942, newBest: true, verdict: first, ridden: null })).toBe('15,942, your first run here');
    expect(pointsWords({ score: 15942, newBest: true, verdict: first, ridden: { survived: [], pieces: [], races: [], chains: 4960, falls: 0, saves: 0, charms: [] } })).toBe('15,942, your first run here · 4,960 from trick chains');
    // (A first ride that did not finish is still the first.)
    expect(pointsWords({ score: 2100, newBest: true, verdict: verdictOf(run({ time: null })), ridden: null })).toBe('2,100, your first run here');
    // (A run after earlier runs here that never finished: no last time, no best time, yet not the first, so a new
    // points best is named.)
    const afterWrecks = verdictOf(run({ last: { time: null, laps: [] }, best: {} }));
    expect(afterWrecks.vs).toBe('none');
    expect(afterWrecks.first).toBe(false);
    expect(pointsWords({ score: 15942, newBest: true, verdict: afterWrecks, ridden: null })).toBe('15,942, your best here');
    expect(pointsWords({ score: 15942, newBest: false, verdict: afterWrecks, ridden: null })).toBe('15,942');
    // (Not the first: a best kept from before the last-run log, with no last run.)
    expect(verdictOf(run({ best: { time: 128 } })).first).toBe(false);
    // (No verdict, a Trial or a night's leg: the points alone.)
    expect(pointsWords({ score: 15942, newBest: true, verdict: null, ridden: null })).toBe('15,942');
  });
});

describe('a slower run that opened a mountain (dev switch r12open=soft)', () => {
  it('says the last time and not "slower" only when asked', () => {
    const o = run({ time: 130, last: { time: 120.8, laps: [38, 42.8, 40] }, best: { time: 120.8, splits: at([38, 42.8, 40]) } });
    expect(verdictOf({ ...o, soft: true }).line).toBe(`Last time 2:00.8 · 7.2${N}s to find in Mirror Lake`);
    expect(verdictOf(o).line).toBe(`9.2${N}s slower than last time · 7.2${N}s to find in Mirror Lake`);
  });
});
