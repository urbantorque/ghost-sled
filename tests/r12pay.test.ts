import { describe, expect, it } from 'vitest';
import { BEST_PAY, BEST_PAY_CAP, bestPay, doubledGifts, runPay } from '../src/game/progress';
import { PASS_GIFTS } from '../src/game/race';

// Round 12 (r1, brief item 8, DECISIONS 454): a new best time pays more on the run's own gifts line, worked out on the
// career harness (scripts/r12/r1-bestpay.ts): 50, and 2 a second off the best, at most 80.

describe('a best pays more', () => {
  it('pays a new best time 50 and 2 a second gained, at most 80; nothing for a first finish or a slower run', () => {
    expect(bestPay(120, 118)).toBe(54);
    expect(bestPay(120, 119.9)).toBe(BEST_PAY);
    expect(bestPay(140, 110)).toBe(BEST_PAY_CAP);
    expect(bestPay(null, 110)).toBe(0);
    expect(bestPay(undefined, 110)).toBe(0);
    expect(bestPay(120, 121)).toBe(0);
    expect(bestPay(120, null)).toBe(0);
  });

  it("the ad doubles only the base: the stage lines, the finish and the passes, never the best's pay", () => {
    const base = runPay({ stageTicks: [1, 2, 3, 4], finished: true }) + 4 * PASS_GIFTS;
    expect(doubledGifts(base, 0)).toBe(2 * base);
    expect(doubledGifts(base, 62)).toBe(2 * base + 62);
  });

  it('beats the most a run that is not a best can pay on its own line in the careers measured, by construction of the floor', () => {
    // (The best's floor, 50 and the run's own stage lines and finish, against a slower run's line with five passes.)
    const slower = runPay({ stageTicks: [1, 2, 3, 4], finished: true }) + 5 * PASS_GIFTS;
    expect(runPay({ stageTicks: [1, 2, 3, 4], finished: true }) + BEST_PAY).toBeGreaterThan(slower);
  });
});
