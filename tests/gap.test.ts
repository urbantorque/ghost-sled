import { describe, expect, it } from 'vitest';
import { BAD_LEAST, GAP_STEP, gapCurve, thinned, worstOf } from '../src/game/gaplog';
import { drawGap } from '../src/ui/gapchart';

// The results' one chart (DECISIONS 518): your gap to the rider you raced, down the mountain, and the one stretch that
// cost you most.

/** A curve level but for a loss of `lost` seconds from step a to step b. */
const loses = (n: number, a: number, b: number, lost: number): number[] => Array.from({ length: n }, (_, i) => (i <= a ? 0 : i >= b ? lost : (lost * (i - a)) / (b - a)));
const none = { off: Array.from({ length: 200 }, () => 0), falls: [] as number[] };

describe('the gap down the mountain', () => {
  it('is your time less theirs at each step, and ends on the margin the results say', () => {
    const ticks = Array.from({ length: 40 }, (_, i) => (i + 1) * 60);
    const curve = gapCurve({ ticks }, (z) => (z / GAP_STEP) * 60 - 30, 1000, 0.42);
    expect(curve).toHaveLength(41);
    expect(curve[0]).toBe(0);
    expect(curve[10]).toBeCloseTo(0.5);
    expect(curve[40]).toBe(0.42);
  });

  it('stops where either of you did', () => {
    const ticks = Array.from({ length: 40 }, (_, i) => (i + 1) * 60);
    expect(gapCurve({ ticks }, (z) => (z > 500 ? null : 0), 1000, null)).toHaveLength(21);
    expect(gapCurve({ ticks: ticks.slice(0, 6) }, () => 0, 1000, null)).toHaveLength(7);
  });
});

describe('the one place it names', () => {
  it('is the stretch the gap grew most over, with what was happening there', () => {
    const c = loses(80, 30, 36, 1.8);
    const at = { from: 30 * GAP_STEP, to: 36 * GAP_STEP };
    expect(worstOf(c, none, [])).toMatchObject({ ...at, cause: null });
    expect(worstOf(c, none, [])!.lost).toBeCloseTo(1.8);
    expect(worstOf(c, { ...none, falls: [at.from + 10] }, [])!.cause).toBe('fall');
    expect(worstOf(c, none, [{ z0: at.from, z1: at.to }])!.cause).toBe('wall');
    expect(worstOf(c, { ...none, off: none.off.map((_, i) => (i >= 30 && i < 36 ? 1 : 0)) }, [])!.cause).toBe('tracks');
  });

  it('is nothing for a race with no one bad place in it', () => {
    expect(worstOf(loses(80, 30, 36, BAD_LEAST * 0.8), none, [])).toBeNull();
    expect(worstOf(loses(80, 30, 36, -3), none, [])).toBeNull();
  });
});

describe('the chart', () => {
  const rider = (curve: number[], bad: { from: number; to: number } | null) =>
    drawGap({ curve, step: GAP_STEP, finishZ: (curve.length - 1) * GAP_STEP, bad: bad && { ...bad, z: bad.from, lost: 1, cause: null, name: 'the Ice Cavern' } });

  it('draws them flat and you under them when you trail, over them when you lead', () => {
    const lost = rider(loses(60, 20, 26, 2), null);
    expect(lost.end.x).toBeCloseTo(100);
    expect(lost.end.y).toBeGreaterThan(lost.zero);
    const won = rider(loses(60, 20, 26, -2), null);
    expect(won.end.y).toBeLessThan(won.zero);
    expect(lost.bad).toBeNull();
    expect(lost.label).toBeNull();
  });

  it('lights the bad stretch, and puts its label on the side with room, inside the frame', () => {
    for (const at of [2, 12, 28, 44, 52]) {
      const d = rider(loses(60, at, at + 6, 2), { from: at * GAP_STEP, to: (at + 6) * GAP_STEP });
      expect(d.svg).toContain('is-bad');
      expect(d.bad!.x1).toBeGreaterThan(d.bad!.x0);
      expect(d.label!.right, `at step ${at}`).toBe(d.bad!.x1 < 52);
      expect(d.label!.y).toBeGreaterThan(5);
      expect(d.label!.y).toBeLessThan(95);
    }
  });

  it('never writes the bad stretch over the rider\'s name, nor over either line', () => {
    for (const [at, lost, cut] of [[14, 5, 42], [18, 2, 42], [24, 9, 42], [4, 3, 42], [3, 2, 14], [3, 2, 60], [22, 6, 60]]) {
      // A wreck part of the way down: the curve stops, and the frame past it is empty.
      const c = loses(60, at, at + 4, lost).slice(0, cut);
      const d = drawGap({ curve: c, step: GAP_STEP, finishZ: 59 * GAP_STEP, bad: { from: at * GAP_STEP, to: (at + 4) * GAP_STEP, z: 0, lost, cause: null, name: 'Mirror Lake' } });
      expect(d.label!.right).toBe(true);
      expect(!d.who || Math.abs(d.label!.y - (d.zero - 16)) >= 19 || d.label!.x < 10, `step ${at}, ${cut}`).toBe(true);
      expect(Math.abs(d.label!.y - d.zero), `step ${at}, ${cut}`).toBeGreaterThan(8);
    }
  });

  it('leaves their name to the title where your line runs through its place', () => {
    // Ahead to the last tenth, then passed.
    expect(rider([0, -1, -2, -3, -3, -3, -3, -3, -2, 0.5], null).who).toBe(false);
    expect(rider(loses(60, 20, 26, 2), null).who).toBe(true);
  });

  it('bands the bad stretch from their line to a little past yours, never behind their name', () => {
    const d = rider(loses(60, 48, 54, 6), { from: 48 * GAP_STEP, to: 54 * GAP_STEP });
    expect(d.who).toBe(true);
    expect(d.bad!.y0).toBeCloseTo(d.zero);
    expect(d.bad!.y1).toBeGreaterThanOrEqual(d.end.y);
  });

  it('keeps every line inside the frame, for a tenth of a second or half a minute', () => {
    for (const gap of [0.1, 3, 30, -0.1, -30]) {
      const d = rider(loses(60, 10, 50, gap), null);
      for (const y of [d.zero, d.end.y]) {
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
    }
  });

  it('thins a long race without losing its ends or its bad stretch', () => {
    const c = loses(160, 50, 57, 2);
    const t = thinned(c, 40, [50, 57]);
    expect(t.length).toBeLessThanOrEqual(43);
    for (const i of [0, 50, 57, 159]) expect(t.some((p) => p.i === i), String(i)).toBe(true);
  });
});
