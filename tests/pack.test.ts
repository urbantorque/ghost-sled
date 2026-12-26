import { describe, expect, it, vi } from 'vitest';
import { FLAG_GROUNDED, FRAME_STRIDE, F_FLAGS, F_Z, SAMPLE_EVERY } from '../src/game/ghostdata';
import { GhostManager, type GhostEntry, realStanding } from '../src/game/ghosts';
import { GUARD_OPEN, PACK_AHEAD, PACK_BEHIND, PACK_STEP, guardGap, guardLast, guardRate, packGap } from '../src/game/pacer';

// The pack (DECISIONS 530): from a save's second race the field rides its own recorded runs in its real order, with how far
// off each is squeezed, so there is somebody in front of you to chase.

const LINE = 5000;

/** A field of straight runs, one speed (m/s) each. */
function field(riders: Array<Partial<GhostEntry> & { v: number }>): GhostManager {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const g = new GhostManager();
  g.setField(riders.map(({ v: _v, ...e }, i) => ({ name: `r${i}`, kind: 'pool', score: 0, record: `rec${i}`, ...e })) as Array<Omit<GhostEntry, 'id'>>);
  g.tracks.forEach((t, i) => {
    const { v } = riders[i];
    const ticks = Math.round((LINE / v) * 60);
    const samples = Math.floor(ticks / SAMPLE_EVERY);
    const frames = new Float32Array(samples * FRAME_STRIDE);
    for (let k = 0; k < samples; k++) {
      frames[k * FRAME_STRIDE + F_Z] = (v * (k + 1) * SAMPLE_EVERY) / 60;
      frames[k * FRAME_STRIDE + F_FLAGS] = FLAG_GROUNDED;
    }
    (g as unknown as { onMessage(m: unknown): void }).onMessage({ type: 'trajectory', id: t.entry.id, frames, samples, ticks, crashTick: -1, finishTick: ticks, stageTicks: [], tricks: [] });
  });
  return g;
}

/** You ride at `v` for `s` seconds; where each rider then is, metres ahead of you. */
function ride(g: GhostManager, v: number, s: number): number[] {
  for (let tick = 1; tick <= s * 60; tick++) g.pace(tick, (v * tick) / 60, true, LINE);
  return g.tracks.map((t) => g.zAt(t, s * 60) - v * s);
}

describe('packGap', () => {
  it('keeps the side, is level when level, and is near the truth close by', () => {
    expect(packGap(0, 0)).toBe(0);
    expect(packGap(300, 0)).toBeGreaterThan(0);
    expect(packGap(-300, 0)).toBeLessThan(0);
    expect(packGap(2, 0)).toBeCloseTo(2, 0);
  });

  it('never stands a rider past its place in the queue, and never closer than the one in front of it', () => {
    for (let order = 0; order < 7; order++) {
      expect(packGap(2000, order)).toBeLessThanOrEqual(PACK_AHEAD + PACK_STEP * order);
      expect(packGap(-2000, order)).toBeGreaterThanOrEqual(-(PACK_BEHIND + PACK_STEP * order));
      expect(packGap(400, order + 1)).toBeGreaterThan(packGap(350, order));
    }
  });
});

describe('the pack', () => {
  it('rides in view where its real run is far off, ahead and behind', () => {
    // (After 40 s at 40 m/s: 200 m ahead, 120 m ahead and 200 m behind on their own runs.)
    const real = ride(field([{ v: 45 }, { v: 43 }, { v: 35 }]), 40, 40);
    expect(real.map((d) => Math.round(d / 10) * 10)).toEqual([200, 120, -200]);
    const [far, near, back] = ride(field([{ v: 45, pack: true }, { v: 43, pack: true }, { v: 35, pack: true }]), 40, 40);
    expect(near).toBeGreaterThan(8);
    expect(near).toBeLessThan(32);
    expect(far).toBeGreaterThan(near);
    expect(far).toBeLessThan(40);
    expect(back).toBeLessThan(-5);
    expect(back).toBeGreaterThan(-30);
  });

  it('leaves the rider at the gate, your best, a friend and a grudge on their true distance', () => {
    const g = field([{ v: 45, rival: true }, { v: 44, kind: 'you' }, { v: 43, kind: 'friend' }, { v: 42, kind: 'grudge' }, { v: 46, pack: true }]);
    const gaps = ride(g, 40, 40);
    [200, 160, 120, 80].forEach((d, i) => expect(Math.abs(gaps[i] - d)).toBeLessThan(3));
    expect(gaps[4]).toBeLessThan(40);
  });

  it('gives you the place you earn: ride past a rider for good and it is behind you', () => {
    const g = field([{ v: 41, pack: true }]);
    expect(ride(g, 40, 20)[0]).toBeGreaterThan(0);
    // (Then 48 m/s: over its real run by a long way.)
    let z = 800;
    for (let tick = 1201; tick <= 2400; tick++) g.pace(tick, (z += 48 / 60), true, LINE);
    expect(g.zAt(g.tracks[0], 2400)).toBeLessThan(z);
  });

  it('is judged after the race on its real run', () => {
    const g = field([{ v: 45, pack: true }]);
    ride(g, 40, 60);
    expect(realStanding(g.tracks[0]).time).toBeCloseTo(LINE / 45, 0);
  });
});

describe('a guard (DECISIONS 532)', () => {
  /** You ride at `v` to the line, one stretch of it at another speed; the seconds the guard crosses it behind you (− in front). */
  const race = (guard: number, lead: number, v: (z: number) => number): number => {
    const g = field([{ v: guard, duel: { lead } }]);
    let z = 0;
    let tick = 0;
    while (z < LINE) g.pace(++tick, (z += v(z) / 60), true, LINE);
    return (g.tracks[0].finishTick - tick) / 60;
  };

  it('is beside a slower rider all the way, and close at the line', () => {
    const g = field([{ v: 45, duel: { lead: 12 } }]);
    let worst = 0;
    for (let tick = 1; tick <= 120 * 60; tick++) {
      g.pace(tick, (30 * tick) / 60, true, LINE);
      if (tick > 600) worst = Math.max(worst, Math.abs(g.zAt(g.tracks[0], tick) - (30 * tick) / 60));
    }
    expect(worst).toBeLessThan(40);
    expect(Math.abs(race(45, 12, () => 30))).toBeLessThan(1.5);
  });

  it('is beaten by a better last stretch and wins after a worse one', () => {
    const last = (z: number): boolean => z > LINE - GUARD_OPEN;
    expect(race(45, 12, (z) => (last(z) ? 35 : 30))).toBeGreaterThan(0);
    expect(race(45, -4, (z) => (last(z) ? 25 : 30))).toBeLessThan(0);
  });

  it('comes back at a better rider only to their shoulder, and pays for it in the last stretch: they still win, close', () => {
    // (DECISIONS 533. Until then a guard never rode quicker than their own run, and this race was won by over 15 s, alone.)
    const g = field([{ v: 40, duel: { lead: 12 } }]);
    let near = 0;
    let past = 0;
    let n = 0;
    for (let tick = 1; tick <= 3400; tick++) {
      const z = (48 * tick) / 60;
      g.pace(tick, z, true, LINE);
      if (z < 600 || z > LINE - GUARD_OPEN) continue;
      n++;
      const gap = g.zAt(g.tracks[0], tick) - z;
      if (gap > -20) near++;
      if (gap > 0) past++;
    }
    expect(near / n).toBeGreaterThan(0.6);
    expect(past).toBe(0);
    const won = race(40, 12, () => 48);
    expect(won).toBeGreaterThan(1);
    expect(won).toBeLessThan(5);
  });

  it('goes past you only at their own pace, however far behind the place they want', () => {
    expect(guardRate(1, 3)).toBe(1);
    expect(guardRate(1, 3, 2)).toBeGreaterThan(1);
    expect(guardLast(1, 0)).toBe(1);
    expect(guardLast(0.9, 0)).toBe(0.9);
    expect(guardLast(1.1, 10)).toBeCloseTo(0.86);
  });

  it('is judged on the race it rode against you, and stands where it was sent by the last stretch', () => {
    const g = field([{ v: 45, duel: { lead: 0 } }]);
    ride(g, 30, 60);
    expect(realStanding(g.tracks[0])).toEqual({ time: g.tracks[0].finishTick / 60, distance: g.tracks[0].distance });
    expect(guardGap(12, LINE - GUARD_OPEN, LINE)).toBe(12);
  });
});
