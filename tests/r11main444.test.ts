import { describe, expect, it } from 'vitest';
import { airTicksAfter } from '../src/game/airtime';
import { StepClock } from '../src/render/sprayclock';
import { minShowMs, waitsBehind } from '../src/ui/notices';

// Round 11, the main lane at qa's merge (DECISIONS 444, notes/r11-qa.md 4, 6c and 14): what steps by the frame steps by
// the tick or the clock, and an event's finale waits behind a stage card's first moment.

/** A run of frames at `hz`, as the app sees them: the sim's tick after each (the fixed 60 Hz loop). */
function frames(hz: number, seconds: number): number[] {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    t += 1 / hz;
    out.push(Math.floor(t * 60 + 1e-9));
  }
  return out;
}

describe("the app's air count", () => {
  it('counts ticks in the air, the same at 60, 144 and 165 Hz', () => {
    for (const hz of [60, 144, 165]) {
      let air = 0;
      let at = 0;
      for (const tick of frames(hz, 0.5)) {
        air = airTicksAfter(air, false, tick - at);
        at = tick;
      }
      expect(air).toBe(30);
    }
  });

  it('is nought on the snow, and a new sim behind the last never takes any away', () => {
    expect(airTicksAfter(40, true, 1)).toBe(0);
    expect(airTicksAfter(12, false, -900)).toBe(12);
    expect(airTicksAfter(12, false, 0)).toBe(12);
  });
});

describe("The Span's plume clock", () => {
  it('throws sixty times a second at any screen rate, and a 60 Hz frame once', () => {
    for (const hz of [60, 144, 165, 30]) {
      const c = new StepClock();
      let n = 0;
      for (let i = 0; i < hz * 2; i++) n += c.steps(1 / hz);
      expect(Math.abs(n - 120)).toBeLessThanOrEqual(1);
    }
    const c = new StepClock();
    for (let i = 0; i < 120; i++) expect(c.steps(1 / 60 + (i % 2 ? 0.001 : -0.001))).toBe(1);
  });

  it('takes at most three steps on a long frame, and none on a frozen one', () => {
    const c = new StepClock();
    expect(c.steps(0.5)).toBe(3);
    expect(c.steps(0)).toBe(0);
  });
});

describe("a finale behind a stage card", () => {
  it("waits for the stage card's least time, and only a finale behind a stage card does", () => {
    expect(waitsBehind('finale', 'stage', 300)).toBe(true);
    expect(waitsBehind('finale', 'stage', minShowMs('stage'))).toBe(false);
    expect(waitsBehind('warn', 'stage', 300)).toBe(false);
    expect(waitsBehind('finale', 'marquee', 300)).toBe(false);
  });
});
