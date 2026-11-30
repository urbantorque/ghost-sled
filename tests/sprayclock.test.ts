import { describe, expect, it } from 'vitest';
import { SprayClock } from '../src/render/sprayclock';

// Round 11 (the smooth1 lane, P4): the snow spray by the second (notes/r11-perf.md 6c). The same riding throws the same
// sprays a second, each of the same amount, at 60, 144 and 165 Hz.

/** Round 10's spray, a frame at a time: what 60 Hz threw. */
function round10(rate: number, frames: number, dt: number): number[] {
  const out: number[] = [];
  let acc = 0;
  for (let i = 0; i < frames; i++) {
    acc += rate * dt * 60 * 1.6;
    if (acc >= 1) {
      out.push(Math.min(2, acc));
      acc = 0;
    }
  }
  return out;
}

/** The clock over `secs` seconds at `hz`, each frame's timestamp jittered by up to `jitterMs` either way (seeded), as a
 *  browser's frame clock is: on its vsync, give or take. */
function clocked(rate: number, hz: number, secs: number, jitterMs = 0): number[] {
  const c = new SprayClock();
  const out: number[] = [];
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296) * 2 - 1;
  const n = Math.round(hz * secs);
  let last = 0;
  for (let i = 1; i <= n; i++) {
    const t = i / hz + (rnd() * jitterMs) / 1000;
    out.push(...c.step(t - last, rate));
    last = t;
  }
  return out;
}

const mean = (a: number[]): number => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

// A light carve, a drift, a hard carve and a drift at speed, and the Honey Plume (perf0's 6c rows).
const RATES = [0.4, 1.0, 1.31, 1.4, 2.0];

describe('the spray by the second', () => {
  it('throws at 60 Hz exactly what round 10 threw', () => {
    for (const rate of RATES) expect(clocked(rate, 60, 10)).toEqual(round10(rate, 600, 1 / 60));
  });

  it('keeps 60 Hz frame for frame when its frames jitter a millisecond', () => {
    for (const rate of RATES) expect(clocked(rate, 60, 10, 1)).toEqual(round10(rate, 600, 1 / 60));
  });

  it('throws the same sprays a second, each of the same amount, at 144 and 165 Hz', () => {
    for (const rate of RATES) {
      const at60 = clocked(rate, 60, 20);
      for (const hz of [144, 165]) {
        const fast = clocked(rate, hz, 20, 0.5);
        expect(Math.abs(fast.length - at60.length)).toBeLessThanOrEqual(1);
        expect(mean(fast)).toBeCloseTo(mean(at60), 2);
      }
    }
  });

  it('throws twice a 60 Hz frame on a 30 Hz frame, and sheds what a stall would burst', () => {
    const c = new SprayClock();
    expect(c.step(1 / 30, 1).length).toBe(2);
    expect(c.step(0.1, 1).length).toBe(3);
    expect(c.step(0, 1).length).toBe(0);
  });
});
