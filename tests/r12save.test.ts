import { describe, expect, it } from 'vitest';
import { clock } from '../src/game/standing';
import type { RunSummary } from '../src/game/missions';
import { anchorFor, recentFor } from '../src/game/field';
import { type SaveData, defaultSave, isWindowRecord, lastRunOf, merge, oldBest, oldRules } from '../src/game/save';
import { settleRun } from '../src/game/settle';
import { runGoal } from '../src/game/goals';
import * as replay from '../src/sim/replay';
import { type RunRecord, recordToString } from '../src/sim/replay';
import { InputRecorder } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import type { RecentRun } from '../src/game/spinesave';

// Round 12 (R1, DECISIONS 454): the verdict sets a run against the last one on its mountain. `runTimes` stays the list of
// times the race field reads (field.ts anchorFor, recentFor, and app.ts's anchor); the last run's finish mark and its
// stages go in a sibling field, `runLast`, so a crash's estimate is never said as "last time" and the field reads what
// it always read.

const DAY = '2026-12-09';

function summary(p: Partial<RunSummary> = {}): RunSummary {
  return {
    mountain: 'pinecrest', biome: 'alpine', score: 0, distance: 0, gifts: 0, lights: 0, dashes: 0, phased: 0, skyGates: 0, wards: 0, perfects: 0, maxAirtime: 0, maxHalfTurns: 0, flips: 0, driftSeconds: 0,
    draftSeconds: 0, nearMisses: 0, bestCombo: 0, maxSpeed: 0, smashes: 0, gates: 0, yetiHop: false, outranAvalanche: false, ghostsPassed: 0, grudgeBeaten: false, chaos: false, seconds: 0,
    finished: false, finishSeconds: 0, tumbles: 0, wallRides: 0, grinds: 0, finishZ: 4500,
    ...p,
  };
}

const finish = (s: number, laps = [s / 3, s / 3, s / 3]): RunSummary => summary({ distance: 4560, finished: true, finishSeconds: s, seconds: s + 3, laps });
const crash = (at: number, s: number): RunSummary => summary({ distance: at, seconds: s, laps: [44.1] });

describe('the last run beside runTimes', () => {
  it('a finish is kept with its time and stages; a crash is marked, its estimate kept only in runTimes', () => {
    const d = defaultSave('Test');
    settleRun(d, finish(131.24, [43.12, 44.05, 44.07]), null, 'pinecrest');
    expect(d.runLast?.pinecrest).toEqual({ f: true, t: 131.2, ss: [43.1, 44, 44] });
    settleRun(d, crash(2900, 80), null, 'pinecrest');
    expect(d.runLast?.pinecrest).toEqual({ f: false, ss: [44.1] });
    // (The crash's predicted time is still pushed, as the field has always read it.)
    expect(d.runTimes?.pinecrest.length).toBe(2);
    expect(d.runTimes?.pinecrest[1]).toBeGreaterThan(80);
    // (Never said as "last time": the verdict's reader gives no time for it.)
    expect(lastRunOf(d, 'pinecrest')).toEqual({ time: null, laps: [44.1] });
  });

  it('what the race field reads is unchanged: a marked estimate still anchors the field as it does today', () => {
    const runs = [finish(131.2), crash(2900, 80), finish(128.4), crash(3800, 101), finish(126)];
    const d = defaultSave('Test');
    for (const r of runs) settleRun(d, r, null, 'pinecrest');
    // (The figures the base, 7fd57092, gives for the same five runs: each crash's estimate in its place, r1 n36.)
    expect(d.runTimes).toEqual({ pinecrest: [131.2, 124.1, 128.4, 119.6, 126] });
    expect(anchorFor(d.runTimes ?? {}, 'pinecrest')).toBe(126);
    expect(recentFor(d.runTimes ?? {}, 'pinecrest')).toEqual([131.2, 124.1, 128.4, 119.6, 126]);
  });

  it('a revive’s second settle replaces the run, never adds one', () => {
    const d = defaultSave('Test');
    const first = settleRun(d, crash(2000, 60), null, 'ember');
    settleRun(d, finish(140), first.settlement, 'ember');
    expect(d.runLast?.ember).toMatchObject({ f: true, t: 140 });
    expect(d.runTimes?.ember).toHaveLength(1);
  });
});

describe('an old save meets the last run', () => {
  const rec = (k: string, t: number | null): RecentRun => ({ k, t, ss: [40, 41, 42], s: {}, won: 0, tricks: 0, xp: 0 });

  it('from before round 12, the newest run of the key in `recent` (null time for a crash), else none', () => {
    const d = merge(defaultSave('Old'), { runs: 4, recent: [rec('pinecrest', 130.5), rec('ember', 140), rec('pinecrest', null)] } as Partial<SaveData>, DAY);
    expect(d.runLast).toBeUndefined();
    expect(lastRunOf(d, 'pinecrest')).toEqual({ time: null, laps: [40, 41, 42] });
    expect(lastRunOf(d, 'ember')).toEqual({ time: 140, laps: [40, 41, 42] });
    expect(lastRunOf(d, 'sakura')).toBeNull();
  });

  it('a time is kept down to the tenth, as the clock says it: never a tenth above the best it is', () => {
    // (Captured 9 Dec: rounded, a run of 2:09.55 was kept as 2:09.6, and the next results read "Last time 2:09.6 · best
    // 2:09.5" of one run.)
    const d = defaultSave('Test');
    settleRun(d, finish(129.55), null, 'frostfang');
    expect(d.runLast?.frostfang.t).toBe(129.5);
    expect(clock(d.runLast?.frostfang.t ?? 0)).toBe(clock(129.55));
  });

  it('a strange runLast or rivals entry is dropped, the rest kept; an empty one is never written', () => {
    const d = merge(
      defaultSave('Odd'),
      {
        runLast: { pinecrest: { f: true, t: 131.27, ss: [43, 'x', 44, 45, 46] }, 'bad key!': { f: true, t: 1 }, ember: { f: true }, sakura: { f: false, t: 99 } },
        rivals: { pinecrest: { name: 'Mila', score: 900, record: 'abc', time: 131 }, ember: { name: 7 } },
      } as unknown as Partial<SaveData>,
      DAY,
    );
    expect(d.runLast).toEqual({ pinecrest: { f: true, t: 131.2, ss: [43, 44, 45] }, sakura: { f: false } });
    expect(d.rivals).toEqual({ pinecrest: { name: 'Mila', score: 900, record: 'abc', time: 131 } });
    expect(merge(defaultSave('New'), {}, DAY).runLast).toBeUndefined();
    expect(merge(defaultSave('New'), {}, DAY).rivals).toBeUndefined();
  });

  it('a Daily’s last run goes with its day, as its times do', () => {
    const d = merge(defaultSave('Day'), { runLast: { 'daily:2026-12-01': { f: true, t: 100 }, [`daily:${DAY}`]: { f: true, t: 101 } } } as unknown as Partial<SaveData>, DAY);
    expect(Object.keys(d.runLast ?? {})).toEqual([`daily:${DAY}`]);
  });
});

// (r1, n45: f2's own reader, src/sim/replay.ts isWindowRecord. Since round-12 came into r12-r1 (f2 merged) the stub is
// gone and these run on every build: they fail unless save.ts reads the bit through replay's own export.)
const replayReader = replay.isWindowRecord;

/** A short record as the game writes one, under round 11's rules and, with `window`, f2's window beside them. */
function ridden(window: boolean, core = false, big = false, tracks = false): string {
  const r = new InputRecorder();
  for (let i = 0; i < 120; i++) r.push(i % 30 < 15 ? 1 : 0);
  return recordToString({ seed: MOUNTAINS[0].seed, chaos: { mood: 0, event: 0, seed: 7 }, sled: 0, mech: { lines: false }, ...(window ? { window: true } : {}), ...(core ? { core: true } : {}), ...(big ? { big: true } : {}), ...(tracks ? { tracks: {} } : {}), inputs: r.encode(), ticks: r.tickCount, score: 10, distance: 100, name: 'Lab' } as unknown as RunRecord);
}

/** The run's goal on a save whose mountains are all open and whose best here holds this record. */
function bestGoal(record: string): ReturnType<typeof runGoal> {
  const d = { ...defaultSave('Window'), runs: 10, ghostsPassed: 999, opened: 999 };
  d.best.pinecrest = { score: 100, distance: 4560, record, time: 130 };
  return runGoal(d, { key: 'pinecrest', mi: 0, day: '2026-12-11', board: null, friend: null, duel: null, final: false, called: null, rematch: null, grudge: null });
}

describe('the old rules’ mark', () => {
  it('reads the bit through replay.ts’s own export, never the stub', () => {
    expect(isWindowRecord).toBe(replayReader);
  });

  // (DECISIONS 507: the big walls are today's rules, so a best ridden without them is old now, the core ride's too. 516: the
  // Ghost Tracks are now, so the big walls' is old with them.)
  it('a record ridden on the Ghost Tracks is no old best; the big walls’, the core ride’s, the window’s, the older ones’ and an empty one are', () => {
    const w = ridden(true, true, true, true);
    expect(oldRules({ record: ridden(true, true, true) })).toBe(true);
    expect(oldRules({ record: ridden(true, true) })).toBe(true);
    expect(oldRules({ record: ridden(true) })).toBe(true);
    expect(oldRules({ record: w })).toBe(false);
    expect(oldRules({ record: ridden(false) })).toBe(true);
    expect(oldRules({ record: '' })).toBe(true);
    expect(bestGoal(w)).toMatchObject({ kind: 'best', time: 130 });
    expect(bestGoal(w)?.old).toBeUndefined();
    expect(bestGoal(ridden(false))).toMatchObject({ kind: 'best', time: 130, old: true });
  });

  it('is never "Old best": that is a best archived and cleared, this one is held and rides', () => {
    const d = defaultSave('Kept');
    d.best.pinecrest = { score: 100, distance: 4560, record: 'AQID', time: 130 };
    expect(oldBest(d, 'pinecrest')).toBeNull();
    expect(oldRules(d.best.pinecrest)).toBe(true);
  });
});
