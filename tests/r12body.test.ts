import { describe, expect, it } from 'vitest';
import { FINISH_CLOSE_MS, FINISH_RESULTS_MS, finishWaitMs } from '../src/game/beats';
import { CLOSE_FINISH_S, CLOSE_HOLD_S, CLOSE_SLOW, closeFinishOf, FINISH_SLOW, FinishClock, finishRate } from '../src/game/timescale';
import { emptySnap } from '../src/game/run';
import { Moments, type MomentWorld } from '../src/render/moments';
import type { Sim } from '../src/sim/sim';

// Round 12, the b1 lane: rewards with a body. The finish's one clock, the close finish and its wait.

const DT = 1 / 60;

describe('the finish wait (finishWaitMs, the one value the finish card, the score and the results follow)', () => {
  it('is FINISH_RESULTS_MS when the finish is not close, and longer for a close one', () => {
    expect(finishWaitMs(false)).toBe(FINISH_RESULTS_MS);
    expect(FINISH_RESULTS_MS).toBe(3000);
    expect(finishWaitMs(true)).toBe(FINISH_CLOSE_MS);
    expect(FINISH_CLOSE_MS).toBeGreaterThan(FINISH_RESULTS_MS);
  });

  it('a close finish waits out its hold, and leaves less of its ease under the results than today\'s wait does', () => {
    // Real seconds until each curve is back to full speed, and its rate when the results open.
    const run = (close: boolean, waitMs: number) => {
      const c = new FinishClock();
      c.setClose(close);
      c.step(0, 0, false);
      let full = -1;
      let atWait = -1;
      for (let i = 1; i < 600; i++) {
        c.step(i, DT, false);
        const real = i * DT;
        if (atWait < 0 && real >= waitMs / 1000 - 1e-9) atWait = c.rate;
        if (full < 0 && real > 1 && c.rate >= 0.999) full = real;
      }
      return { full, atWait, left: full - waitMs / 1000 };
    };
    const today = run(false, finishWaitMs(false));
    const close = run(true, finishWaitMs(true));
    // Today's results open at 3 s with the world still at 0.42 and 1.3 s of its ease to come.
    expect(today.atWait).toBeLessThan(0.5);
    // A close one opens them with the world nearly back to speed.
    expect(close.atWait).toBeGreaterThan(0.95);
    expect(close.left).toBeLessThan(today.left);
  });
});

describe('the finish curve', () => {
  it('keeps every finish as it was (FINISH_SLOW, held to 1.1 s of the eased clock, back by 2.2 s)', () => {
    expect(finishRate(0)).toBeCloseTo(1, 6);
    expect(finishRate(0.5)).toBeCloseTo(FINISH_SLOW, 6);
    expect(finishRate(1.05)).toBeCloseTo(FINISH_SLOW, 6);
    expect(finishRate(2.2)).toBeCloseTo(1, 6);
  });

  it('goes deeper and holds for a close one, then comes back', () => {
    expect(finishRate(0, true)).toBeCloseTo(1, 6);
    expect(finishRate(0.3, true)).toBeCloseTo(CLOSE_SLOW, 6);
    expect(finishRate(CLOSE_HOLD_S - 0.01, true)).toBeCloseTo(CLOSE_SLOW, 6);
    expect(finishRate(CLOSE_HOLD_S + 1.1, true)).toBeCloseTo(1, 6);
    expect(CLOSE_SLOW).toBeLessThan(FINISH_SLOW);
    for (let t = 0; t < 3; t += 0.05) expect(finishRate(t, true)).toBeGreaterThanOrEqual(CLOSE_SLOW - 1e-9);
    // On the eased clock it turns back sooner; in real seconds it is held longer.
    const below = [0, 0];
    for (const close of [false, true]) {
      const c = new FinishClock();
      c.setClose(close);
      c.step(0, 0, false);
      for (let i = 1; i < 600; i++) {
        c.step(i, DT, false);
        if (c.rate <= 0.4) below[close ? 1 : 0] += DT;
      }
    }
    expect(below[1]).toBeGreaterThan(below[0] + 0.5);
  });
});

describe('the finish clock (FinishClock): one clock for the sled and the ghosts', () => {
  it('starts on the sim tick, never runs ahead of it, and eases behind it', () => {
    const c = new FinishClock();
    expect(c.step(1000, DT, false)).toBe(1000);
    let raw = 1000;
    let last = 1000;
    for (let i = 0; i < 180; i++) {
      raw += 1;
      const t = c.step(raw, DT, false);
      expect(t).toBeLessThanOrEqual(raw);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    // Three seconds over the line: the picture stands well behind the sim, and agrees with the eased seconds.
    expect(raw - c.tick).toBeGreaterThan(60);
    expect(c.tick - 1000).toBeCloseTo(c.shown * 60, 0);
    expect(c.lag).toBeCloseTo(c.real - c.shown, 9);
  });

  it('is the sim tick under reduced motion', () => {
    const c = new FinishClock();
    c.step(10, DT, true);
    for (let i = 1; i <= 120; i++) expect(c.step(10 + i, DT, true)).toBe(10 + i);
    expect(c.lag).toBe(0);
    expect(c.rate).toBe(1);
  });

  it('a rider crossing 0.3 s after you crosses after you in the picture, slowed with you, and slower still when close', () => {
    const at: number[] = [];
    for (const close of [false, true]) {
      const c = new FinishClock();
      const F = 5000;
      c.step(F, DT, false);
      c.setClose(close);
      let real = 0;
      let crossedAt = -1;
      for (let i = 1; i < 600 && crossedAt < 0; i++) {
        real += DT;
        if (c.step(F + i, DT, false) >= F + 18) crossedAt = real;
      }
      at.push(crossedAt);
    }
    // On the sim's own clock it crossed at 0.3 s, which is where the ghosts were drawn before round 12.
    expect(at[0]).toBeGreaterThan(0.4);
    // A close finish stretches the same gap to twice the sim's.
    expect(at[1]).toBeGreaterThanOrEqual(0.6 - 1e-9);
    expect(at[1]).toBeGreaterThan(at[0]);
  });

  it('reset starts it again for the next run', () => {
    const c = new FinishClock();
    c.setClose(true);
    c.step(0, DT, false);
    c.step(60, 1, false);
    c.reset();
    expect(c.on).toBe(false);
    expect(c.close).toBe(false);
    expect(c.step(7, DT, false)).toBe(7);
  });
});

describe('a close finish (closeFinishOf)', () => {
  const t = (id: number, finishTick: number, ready = true) => ({ ready, finishTick, entry: { id, name: `G${id}`, kind: 'pool' as const } });

  it('names the nearest rider within half a second either way, with its gap', () => {
    const c = closeFinishOf([t(1, 1000 + 25), t(2, 1000 - 12), t(3, 1000 + 70)], 1000);
    expect(c).toEqual({ id: 2, name: 'G2', kind: 'pool', gap: -0.2 });
    expect(closeFinishOf([t(1, 1030)], 1000)?.gap).toBeCloseTo(CLOSE_FINISH_S, 9);
  });

  it('ignores a rider further off, one that did not finish, and one not ready', () => {
    expect(closeFinishOf([t(1, 1031), t(2, -1), t(3, 1001, false)], 1000)).toBeNull();
  });
});

describe('the sled\'s coast plays on the same clock as the ghosts (moments.ts ease)', () => {
  it('shows the sled where the sim had it at the clock\'s eased tick', () => {
    const m = new Moments({} as MomentWorld);
    const c = new FinishClock();
    const sim = { s: { finished: true, speed: 30 } } as unknown as Sim;
    const F = 3000;
    // The sim's sled moves 0.5 m a tick past the line; the picture must show it at the eased tick's metre.
    for (let i = 0; i <= 120; i++) {
      const raw = F + i;
      c.step(raw, DT, false);
      const snap = { ...emptySnap(), z: 4000 + 0.5 * i, speed: 30 };
      const v = { mode: 'run' as const, snap, dt: DT, time: i * DT, sim, feel: { reduced: false, finish: c } };
      m.ease(v);
      expect(v.snap.z).toBeCloseTo(4000 + 0.5 * (c.tick - F), 4);
    }
    expect(c.tick).toBeLessThan(F + 120 - 30);
  });
});
