import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PoolGhostData } from '../src/game/ghostdata';
import { withSlowRiders } from '../src/game/slowriders';
import { BEST_PAY_PER_S, bestCredit, bestPay, bestPayBound, bestPayFor, datedKey, doubledGifts, runPay } from '../src/game/progress';
import { PASS_GIFTS } from '../src/game/race';
import { EXTRA_GIFTS_CAP } from '../src/game/beats';
import { hashFloat } from '../src/sim/prng';
import { medalsFor, medalThresholds } from '../src/game/settle';
import { finishZOfKey, poolTime } from '../src/game/field';
import { predictedTime } from '../src/game/standing';
import { MOUNTAINS } from '../src/sim/mountains';

// Round 12 (r1, brief item 8, DECISIONS 454 and 460): a new best time pays for the seconds it takes off inside its
// course's window, bronze down to gold, BEST_PAY_PER_S a second, in whole gifts, as the credit it adds to the credit
// its best held. These pin what the rule guarantees: a key's bests together never pay more than its window, however
// they are spread; nothing on a Daily, a Cup, a Trial, a night's leg or a second settle. It does not
// guarantee a best out-pays every slower run (see the last block, and notes/r12-r1.md "A best's pay").

/** A course's medals: bronze 150 s, silver 125, gold 110 (a window of 40 s). */
const M = [150, 125, 110] as const;

describe('a best pays for the time it takes off inside its course’s window', () => {
  it('credit: nothing at or over the bronze time, the window’s worth at or under the gold, in whole gifts', () => {
    expect(bestCredit(160, M)).toBe(0);
    expect(bestCredit(150, M)).toBe(0);
    expect(bestCredit(140, M)).toBe(BEST_PAY_PER_S * 10);
    expect(bestCredit(110, M)).toBe(BEST_PAY_PER_S * 40);
    expect(bestCredit(95, M)).toBe(BEST_PAY_PER_S * 40);
    expect(bestCredit(null, M)).toBe(0);
    expect(bestCredit(120, null)).toBe(0);
    expect(bestPayBound(M)).toBe(BEST_PAY_PER_S * 40);
  });

  it('a first finish is a best and pays its credit; a slower run or a tie pays nothing', () => {
    expect(bestPay(undefined, 130, M)).toBe(bestCredit(130, M));
    expect(bestPay(null, 160, M)).toBe(0);
    expect(bestPay(130, 131, M)).toBe(0);
    expect(bestPay(130, 130, M)).toBe(0);
    expect(bestPay(130, null, M)).toBe(0);
    // (A gain inside the window pays what it is worth there: 4 s is 4 seconds' worth.)
    expect(bestPay(130, 126, M)).toBe(bestCredit(126, M) - bestCredit(130, M));
  });

  it('a one-tick best pays at most one gift, never a floor', () => {
    for (let t = 112; t < 150; t += 0.37) expect(bestPay(t, t - 1 / 60, M)).toBeLessThanOrEqual(1);
  });

  it('a key’s bests together never pay more than its window, however they are ridden: slow on purpose, shaved a tick at a time, or at random', () => {
    let n = 0;
    const r = (): number => hashFloat(0x5e1ed, n++);
    const ladder = (times: number[]): number => {
      let held: number | undefined;
      let paid = 0;
      for (const t of times) {
        paid += bestPay(held, t, M);
        if (held === undefined || t < held) held = t;
      }
      return paid;
    };
    // (Sandbagged: a first finish far over the bronze, then a tick quicker every run, down past the gold.)
    const shaved: number[] = [];
    for (let t = 200; t > 100; t -= 1 / 60) shaved.push(t);
    expect(ladder(shaved)).toBe(bestPayBound(M));
    // (A second at a time from just over the bronze, as the critics' farm rode it.)
    const seconds: number[] = [];
    for (let t = 151; t >= 105; t -= 1) seconds.push(t);
    expect(ladder(seconds)).toBe(bestPayBound(M));
    for (let k = 0; k < 400; k++) {
      const times = Array.from({ length: 2 + Math.floor(r() * 40) }, () => 100 + r() * 80);
      const quickest = Math.min(...times);
      // (Whatever the order: what one key pays is the credit of its quickest time, never more than the window.)
      expect(ladder(times)).toBe(bestCredit(quickest, M));
      expect(ladder(times)).toBeLessThanOrEqual(bestPayBound(M));
    }
  });

  it('a Daily or a Cup pays no best, first or retried; a mountain’s mirror is its own key and pays', () => {
    expect(datedKey('daily:2026-12-11')).toBe(true);
    expect(datedKey('cup:2026-W50')).toBe(true);
    expect(datedKey('pinecrest')).toBe(false);
    expect(datedKey('mirror:pinecrest')).toBe(false);
    const o = { newTime: true, paid: 0, trial: false, night: false, before: undefined, time: 130, medals: M };
    expect(bestPayFor({ ...o, key: 'daily:2026-12-11' })).toBe(0);
    expect(bestPayFor({ ...o, key: 'daily:2026-12-11', before: 140 })).toBe(0);
    expect(bestPayFor({ ...o, key: 'cup:2026-W50' })).toBe(0);
    expect(bestPayFor({ ...o, key: 'mirror:pinecrest' })).toBe(bestCredit(130, M));
  });

  it('the game’s guard: once a run, never on a Trial or a night’s leg, only on a new best time', () => {
    const o = { newTime: true, paid: 0, trial: false, night: false, key: 'pinecrest', before: 130, time: 120, medals: M };
    expect(bestPayFor(o)).toBe(bestCredit(120, M) - bestCredit(130, M));
    expect(bestPayFor({ ...o, paid: 7 })).toBe(0);
    expect(bestPayFor({ ...o, trial: true })).toBe(0);
    expect(bestPayFor({ ...o, night: true })).toBe(0);
    expect(bestPayFor({ ...o, newTime: false })).toBe(0);
    expect(bestPayFor({ ...o, before: undefined })).toBe(bestCredit(120, M));
  });
});

describe('the ad’s double', () => {
  it('doubles the run’s lines, finish and passes, never the best’s pay', () => {
    const base = runPay({ stageTicks: [1, 2, 3, 4], finished: true }) + 4 * PASS_GIFTS;
    const best = bestPay(130, 118, M);
    // (What the wallet holds after the ad: the line once as the run paid it, the base once more.)
    expect(doubledGifts(base, best)).toBe(base + best + base);
    expect(doubledGifts(base, best) - best).toBe(2 * base);
  });
});

describe('a best does not always out-pay a slower run on its own line', () => {
  it('a Haunted Hollow run with its passes doubled, the extras and the premium can pay more than any best here (reported short, notes/r12-r1.md)', () => {
    const fin = runPay({ stageTicks: [1, 2, 3, 4], finished: true });
    // (Eight passes doubled, the director's extras at their cap, a nemesis's premium doubled, less its pass's base.)
    const slower = fin + 8 * PASS_GIFTS * 2 + EXTRA_GIFTS_CAP + (20 * 2 - PASS_GIFTS * 2);
    const bestNoPasses = fin + bestPayBound(M);
    expect(slower).toBeGreaterThan(bestNoPasses);
  });
});

// (r1, the recheck's n5: the medals' index bug. `pool.map(poolTime)` handed each rider's index to poolTime as the course's
// length, so a rider who crashed read as finishing at their crash time. settle.ts medalsFor reads every rider on the
// course's own length, once a run, for the grading, the pay, the boards and the harness.)
describe('a course’s medals read a rider who did not finish at their pace to the line', () => {
  const fin = (t: number) => ({ distance: 4600, ticks: Math.round(t * 60), finishTick: Math.round(t * 60) });
  // (A kept bot down at 1,500 m after 50 s: on a 4,500 m course its pace says 150 s, never 50.)
  const wreck = { distance: 1500, ticks: 50 * 60 };
  const pool = [fin(120), fin(130), fin(140), fin(160), fin(170), wreck];

  it('the crash counts as its pace to the line, not as a 50 s finish', () => {
    expect(medalsFor(pool, 4500)).toEqual(medalThresholds([120, 130, 140, 160, 170, predictedTime(1500, 50, 4500)]));
    expect(predictedTime(1500, 50, 4500)).toBeCloseTo(150, 6);
    // (The old expression: the wreck's index, 5, as the course's length, so 1,500 m is past the line and 50 s a finish.)
    const old = medalThresholds(pool.map(poolTime));
    expect(old).toEqual(medalThresholds([120, 130, 140, 160, 170, 50]));
    expect(old).not.toEqual(medalsFor(pool, 4500));
    expect(medalsFor(pool, 4500)![2]).toBeGreaterThan(old![2]);
  });

  it('every bundled mountain’s window after the fix: only Pinecrest moves, 80 to 83 (its one rider who did not finish)', () => {
    // (Round 12, p1: read on round 11's pools as the app held them until F3, kept in tests/fixtures/pools-r11.)
    const r11 = (id: string): PoolGhostData[] => withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r11', `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, id);
    const bound: Record<string, number> = {};
    for (const m of MOUNTAINS) bound[m.id] = bestPayBound(medalsFor(r11(m.id), finishZOfKey(m.id)));
    expect(bound).toEqual({ pinecrest: 83, frostfang: 76, ember: 69, sakura: 89, lanternfall: 86, oldrun: 96, gullhaven: 85, gablefall: 100 });
    expect(medalsFor(r11('pinecrest'), finishZOfKey('pinecrest'))).toEqual([153.8, 124.6, 112.2]);
    expect(medalThresholds(r11('pinecrest').map(poolTime))).toEqual([150.8, 123.1, 110.5]);
  });

  it("F3's pools (p1, made on the window): every rider finishes, so the fix moves none; each key's window as the grid priced it", () => {
    // (22 December 2026, DECISIONS 504: those pools are the fixtures now.)
    const poolFor = (id: string): PoolGhostData[] => withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r12', `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, id);
    const bound: Record<string, number> = {};
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      bound[m.id] = bestPayBound(medalsFor(poolFor(m.id), z));
      expect(medalsFor(poolFor(m.id), z), m.id).toEqual(medalThresholds(poolFor(m.id).map((g) => poolTime(g, z))));
    }
    // (notes/r12-p1.md "Medal times": every window but Ember's narrower, 684 gifts in all to 645.)
    expect(bound).toEqual({ pinecrest: 76, frostfang: 73, ember: 72, sakura: 77, lanternfall: 82, oldrun: 94, gullhaven: 75, gablefall: 96 });
    expect(medalsFor(poolFor('pinecrest'), finishZOfKey('pinecrest'))).toEqual([153.3, 126.5, 114.9]);
  });
});
