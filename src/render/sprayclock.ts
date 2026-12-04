// Round 11 (the smooth1 lane, P4): the snow spray by the second, not by the frame (notes/r11-perf.md 6c).
//
// Until round 11 the world added `rate * dt * 60 * 1.6` to an accumulator each frame and, once it reached 1, threw one
// spray of `min(2, acc)`. Each spray's amount sizes its grains and sets their speed, so on a 144 Hz screen every spray
// was smaller (1.33 in a drift against 60 Hz's 1.6: a thinner, lower plume), and where a 60 Hz frame's share passed 2
// the cap threw the rest away at 60 Hz and not at 144 (5 to 12% more spray there, 60% more with the Honey Plume).
//
// This clock runs that same accumulator on a 60 Hz clock of its own, whatever the screen's rate: each frame takes the
// 60ths of a second it covers (a 60 Hz frame one, a 144 Hz frame one about every 2.4 frames, a 30 Hz frame two), so the
// sprays a second and each spray's amount are 60 Hz's at any rate. A 60 Hz frame is one step even when its time
// jitters a millisecond either way (the clock's ticks are offset by half a tick), so 60 Hz throws what it always threw.

/** The most 60 Hz steps one frame takes (20 fps): a long frame sheds the rest rather than throwing a burst. */
const MAX_STEPS = 3;
const STEP = 1 / 60;

export class SprayClock {
  /** Seconds owed to the 60 Hz clock, in [-STEP / 2, STEP / 2) after each frame. */
  private owed = 0;
  /** The 60 Hz accumulator (round 10's sprayAcc). */
  private acc = 0;
  /** The sprays due this frame, each its amount (reused: read it before the next step). */
  readonly due: number[] = [];

  /** One frame of `dt` seconds at spray `rate` (the world's sprayAmt). Returns the amounts of the sprays due now. */
  step(dt: number, rate: number): readonly number[] {
    this.due.length = 0;
    if (!(dt > 0)) return this.due;
    this.owed += dt;
    let n = Math.round(this.owed / STEP);
    this.owed -= n * STEP;
    if (n > MAX_STEPS) {
      n = MAX_STEPS;
      this.owed = 0;
    }
    for (let k = 0; k < n; k++) {
      this.acc += rate * 1.6;
      if (this.acc >= 1) {
        this.due.push(Math.min(2, this.acc));
        this.acc = 0;
      }
    }
    return this.due;
  }

  /** A run starts afresh. */
  reset(): void {
    this.owed = 0;
    this.acc = 0;
    this.due.length = 0;
  }
}

/**
 * Round 11 (the main lane at qa's merge, DECISIONS 444): the 60 Hz steps a frame covers, on the spray clock's terms (the
 * half-tick offset, at most MAX_STEPS a frame), for an emitter that throws a fixed amount each call: The Span's plume
 * (verbworld.ts) threw its particles every frame, so at 144 and 165 Hz it filled Medium's powder pool over Serac Gate
 * (1,269 of 1,275, against 680 at 60 Hz) and cut the sled's own spray there (notes/r11-qa.md 4).
 */
export class StepClock {
  /** Seconds owed to the 60 Hz clock, in [-STEP / 2, STEP / 2) after each frame. */
  private owed = 0;

  /** One frame of `dt` seconds: how many 60 Hz steps it covers. */
  steps(dt: number): number {
    if (!(dt > 0)) return 0;
    this.owed += dt;
    let n = Math.round(this.owed / STEP);
    this.owed -= n * STEP;
    if (n > MAX_STEPS) {
      n = MAX_STEPS;
      this.owed = 0;
    }
    return n;
  }
}
