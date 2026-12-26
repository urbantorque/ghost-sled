import { describe, expect, it, vi } from 'vitest';
import { FLAG_GROUNDED, FRAME_STRIDE, F_FLAGS, F_Z, SAMPLE_EVERY } from '../src/game/ghostdata';
import { GhostManager, type GhostEntry, realStanding } from '../src/game/ghosts';
import { PACK_AHEAD, PACK_BEHIND, PACK_STEP, packGap } from '../src/game/pacer';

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
