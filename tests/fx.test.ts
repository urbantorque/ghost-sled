import { describe, expect, it } from 'vitest';
import { BANK_CHIP_MS, BANK_ROLL_MS, BANK_TICKS } from '../src/game/stake';
import { admit, bankFigure, foldLife, HOLD_MS, LINE_MAX_MS, LOST_HOLD_MS, queueFresh, raceHolds, SAME_FRAME_MS, sideAction, stepBackAt } from '../src/ui/fx';

// The one callout line (round 10, D2): a payoff line that has only just landed (New ground, New best, a trick, a
// perfect landing) keeps the slot against a lower-ranked or 'lost' newcomer, which waits its turn instead of erasing
// it. (Round 10 retired the landing stamp beside the rider, the cash-in's flying figure and its cracked twin: a
// landing, a paid combo and a lost one are lines here now.)

describe('admit', () => {
  // (Round 11, clear5: "Wipeout: lantern not lit" was cut 0.5 s up by "avalanche29 passed you".)
  it("holds a loss's line against a race word for LOST_HOLD_MS, never against a forced line", () => {
    const top = { tone: 'lost' as const, born: 1000 };
    expect(admit(top, 'normal', 1500, false, true)).toBe('queue');
    expect(admit(top, 'big', 1000 + LOST_HOLD_MS - 1, false, true)).toBe('queue');
    expect(admit(top, 'normal', 1000 + LOST_HOLD_MS, false, true)).toBe('show');
    expect(admit(top, 'normal', 1500, true, true)).toBe('show');
    // (Not a race word: as before.)
    expect(admit(top, 'big', 1500)).toBe('show');
  });

  it("holds 'In the flow' from its birth, even while it waits out the line it replaced", () => {
    // Born 164 ms ahead (the replaced line's exit plus the entry slack): a big newcomer waits its turn.
    expect(admit({ tone: 'big', born: 164, flow: true }, 'big', 10)).toBe('queue');
    expect(admit({ tone: 'big', born: 164, flow: true }, 'best', 10)).toBe('queue');
    // A plain big line that young has had no moment, so the later beat of the frame takes the slot.
    expect(admit({ tone: 'big', born: 164 }, 'big', 10)).toBe('show');
  });

  it('holds a young New ground against a Sketchy landing, then lets it through', () => {
    const top = { tone: 'best' as const, born: 1000 };
    expect(admit(top, 'lost', 1200)).toBe('queue');
    expect(admit(top, 'lost', 1000 + HOLD_MS - 1)).toBe('queue');
    expect(admit(top, 'lost', 1000 + HOLD_MS)).toBe('show');
  });

  it('holds a young payoff line against lower and equal ranks', () => {
    const top = { tone: 'big' as const, born: 0 };
    expect(admit(top, 'lost', 100)).toBe('queue');
    expect(admit(top, 'normal', 100)).toBe('queue');
    // IN THE FLOW keeps its moment against SURVIVED WRECK HOLLOW 0.35 s later.
    expect(admit(top, 'big', 350)).toBe('queue');
    expect(admit(top, 'big', HOLD_MS)).toBe('show');
    // A higher rank still takes the slot (your best, the landing stamp).
    expect(admit(top, 'best', 100)).toBe('show');
    expect(admit(top, 'perfect', 100)).toBe('show');
  });

  it('holds New ground against a New best in the same frame or the next', () => {
    const top = { tone: 'best' as const, born: 0 };
    expect(admit(top, 'best', 0)).toBe('queue');
    expect(admit(top, 'best', 25)).toBe('queue');
    expect(admit(top, 'lost', 1)).toBe('queue');
    expect(admit(top, 'best', HOLD_MS)).toBe('show');
  });

  it('never holds a plain or lost line, an empty slot, or against a crash', () => {
    expect(admit(null, 'lost', 0)).toBe('show');
    expect(admit({ tone: 'normal', born: 0 }, 'lost', 10)).toBe('show');
    expect(admit({ tone: 'lost', born: 0 }, 'lost', 10)).toBe('show');
    expect(admit({ tone: 'best', born: 0 }, 'lost', 10, true)).toBe('show');
  });

  it('lets the later beat of one frame take the slot (a sketchy landing spin, then Streak broken)', () => {
    const top = { tone: 'big' as const, born: 500 };
    expect(admit(top, 'lost', 500)).toBe('show');
    expect(admit(top, 'lost', 500 + SAME_FRAME_MS - 1)).toBe('show');
    expect(admit(top, 'lost', 500 + SAME_FRAME_MS)).toBe('queue');
  });

  it("lets a landing's two tricks of one frame replace each other (the stamp names both)", () => {
    expect(admit({ tone: 'big', born: 500 }, 'big', 500 + SAME_FRAME_MS - 1)).toBe('show');
  });

  it('keeps the hold about 600 ms', () => {
    expect(HOLD_MS).toBeGreaterThanOrEqual(500);
    expect(HOLD_MS).toBeLessThanOrEqual(700);
  });

  it("holds 'In the flow' over your best's lines, and never makes it wait (it comes forced)", () => {
    const flow = { tone: 'big' as const, born: 0, flow: true };
    // New ground 0.2 s after IN THE FLOW waits its turn; before, its 'best' rank took the slot.
    expect(admit(flow, 'best', 200)).toBe('queue');
    expect(admit({ tone: 'big', born: 0 }, 'best', 200)).toBe('show');
    expect(admit(flow, 'big', 200)).toBe('queue');
    expect(admit(flow, 'best', HOLD_MS)).toBe('show');
    // The stamp and a crash's lost combo still take it.
    expect(admit(flow, 'perfect', 100)).toBe('show');
    expect(admit(flow, 'lost', 100, true)).toBe('show');
    // Over a young Whisker it is forced: no queue.
    expect(admit({ tone: 'big', born: 0 }, 'big', 100, true)).toBe('show');
  });
});

describe('sideAction', () => {
  it('holds a race word on the side line against the next one, which waits its turn', () => {
    const top = { race: 'fjord348', born: 8267 };
    // 'Passed MarmotMateo' 130 ms after 'Took back fjord348' waits, then shows.
    expect(sideAction(top, 'MarmotMateo', 8400)).toBe('queue');
    expect(sideAction(top, 'MarmotMateo', 8267 + HOLD_MS)).toBe('show');
  });

  it('grows a slingshot burst (or a newer word about the same ghost) in place', () => {
    expect(sideAction({ race: 'slung', born: 0 }, 'slung', 33)).toBe('replace');
    expect(sideAction({ race: 'Tess', born: 0 }, 'Tess', 200)).toBe('replace');
  });

  it('goes through the line slot over anything but a young race word', () => {
    expect(sideAction(null, 'Tess', 0)).toBe('show');
    expect(sideAction({ born: 0 }, 'Tess', 10)).toBe('show');
  });
});

describe('stepBackAt', () => {
  it('steps a young race word back once, on the stale clock of its first arrival', () => {
    // 'TobogganTeo wiped out' arrived at 32,820 ms and showed at 32,850; a trick lands at 33,080.
    const word = { race: 'news\u0000TobogganTeo', born: 32850, arrived: 32820, stepped: false };
    expect(stepBackAt(word, 33080)).toBe(32820);
    // Back on the line after the trick (born again), a second trick on it retires it.
    expect(stepBackAt({ ...word, born: 33700, stepped: true }, 33900)).toBeNull();
    // Its moment had passed, or it is no race word: nothing steps back.
    expect(stepBackAt({ ...word, born: 32850 }, 32850 + HOLD_MS)).toBeNull();
    expect(stepBackAt({ born: 0, arrived: 0, stepped: false }, 10)).toBeNull();
    expect(stepBackAt(undefined, 10)).toBeNull();
  });

  it('lets it go stale from its first arrival, however often it came back', () => {
    // Before: the clock restarted at each showing, so one word printed four times over 4 s.
    expect(queueFresh(32820, 32820 + 1000)).toBe(true);
    expect(queueFresh(32820, 32820 + 2 * HOLD_MS + 251)).toBe(false);
  });
});

describe('raceHolds', () => {
  it('keeps a minor line out under a race word for its hold, as under a pass in the pill', () => {
    expect(raceHolds({ race: 'Tess', born: 1000 }, 1200)).toBe(true);
    expect(raceHolds({ race: 'Tess', born: 1000 }, 1000 + HOLD_MS)).toBe(false);
    expect(raceHolds({ born: 1000 }, 1200)).toBe(false);
    expect(raceHolds(undefined, 1200)).toBe(false);
  });
});

describe('a perfect landing on the line', () => {
  it('holds its moment against a pass, a loss or a trick, as your best does', () => {
    const top = { tone: 'perfect' as const, born: 1000 };
    expect(admit(top, 'normal', 1100)).toBe('queue');
    expect(admit(top, 'big', 1100)).toBe('queue');
    expect(admit(top, 'lost', 1100)).toBe('queue');
    expect(admit(top, 'perfect', 1100)).toBe('queue');
    expect(admit(top, 'normal', 1000 + HOLD_MS)).toBe('show');
    // A crash's lost combo still takes it.
    expect(admit(top, 'lost', 1100, true)).toBe('show');
  });
});

describe('bankFigure', () => {
  it("rolls a paid combo from its points to what the multiplier made of them, in the bank sound’s ticks", () => {
    for (const tier of [1, 2, 3] as const) {
      const b = { points: 4960, mult: 4, origin: 1240, tier };
      expect(bankFigure(b, 0)).toBe(1240);
      expect(bankFigure(b, BANK_CHIP_MS - 1)).toBe(1240);
      // The first tick shows as the chip would have slammed on, the last at the roll's end.
      expect(bankFigure(b, BANK_CHIP_MS)).toBeGreaterThan(1240);
      expect(bankFigure(b, BANK_CHIP_MS + BANK_ROLL_MS[tier])).toBe(4960);
      // Equal steps in time, never past the product.
      let last = 0;
      for (let ms = 0; ms <= BANK_CHIP_MS + BANK_ROLL_MS[tier] + 100; ms += 10) {
        const v = bankFigure(b, ms);
        expect(v).toBeGreaterThanOrEqual(last);
        expect(v).toBeLessThanOrEqual(4960);
        last = v;
      }
      expect(BANK_TICKS[tier]).toBeGreaterThan(0);
    }
  });

  it('shows a tier-0 bank, or one with nothing to multiply, at once', () => {
    expect(bankFigure({ points: 80, mult: 1, origin: 80, tier: 0 }, 0)).toBe(80);
    expect(bankFigure({ points: 2400, mult: 1, origin: 2400, tier: 1 }, 0)).toBe(2400);
  });
});

describe('foldLife', () => {
  it('keeps a folded line no longer than LINE_MAX_MS on screen, and gives a late repeat a line of its own', () => {
    // A repeat soon after the line went up: a fresh life.
    expect(foldLife(1000, 1200)).toBe(1150);
    // Later, the life is cut so the line leaves by LINE_MAX_MS.
    expect(foldLife(1000, 1000 + 1000)).toBe(LINE_MAX_MS - 1000);
    expect(1000 + 1000 + foldLife(1000, 2000)).toBe(1000 + LINE_MAX_MS);
    // Too late to be read: no fold.
    expect(foldLife(1000, 1000 + LINE_MAX_MS - 200)).toBe(0);
    // A line still waiting out the old line's exit folds with a fresh life.
    expect(foldLife(1500, 1400)).toBe(1150);
  });
});
