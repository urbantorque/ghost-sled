import { describe, expect, it, vi } from 'vitest';
import { FLAG_FALLING, FLAG_GROUNDED, FRAME_STRIDE, F_FLAGS, F_Z, SAMPLE_EVERY } from '../src/game/ghostdata';
import { GhostManager, RELAY_NEAR_S, type GhostEntry, realStanding, trackStanding } from '../src/game/ghosts';

// The stage relay (22 December 2026): cross a stage line with nobody near, and a rider from the field who is out of
// sight takes up the next stage just in front of you, on its own recorded run.

const LINE = 5000;

/** A field of straight runs, one speed (m/s) each. */
function field(riders: Array<Partial<GhostEntry> & { v: number; fallAt?: number }>): GhostManager {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const g = new GhostManager();
  g.setField(riders.map(({ v: _v, fallAt: _f, ...e }, i) => ({ name: `r${i}`, kind: 'pool', score: 0, record: `rec${i}`, ...e })) as Array<Omit<GhostEntry, 'id'>>);
  g.tracks.forEach((t, i) => {
    const { v, fallAt } = riders[i];
    const ticks = Math.round((LINE / v) * 60);
    const samples = Math.floor(ticks / SAMPLE_EVERY);
    const frames = new Float32Array(samples * FRAME_STRIDE);
    for (let k = 0; k < samples; k++) {
      const z = (v * (k + 1) * SAMPLE_EVERY) / 60;
      frames[k * FRAME_STRIDE + F_Z] = z;
      frames[k * FRAME_STRIDE + F_FLAGS] = fallAt !== undefined && Math.abs(z - fallAt) < 30 ? FLAG_FALLING : FLAG_GROUNDED;
    }
    (g as unknown as { onMessage(m: unknown): void }).onMessage({ type: 'trajectory', id: t.entry.id, frames, samples, ticks, crashTick: -1, finishTick: ticks, stageTicks: [Math.round(ticks / 3), Math.round((ticks * 2) / 3)], distance: LINE, tricks: new Int32Array(0) });
  });
  return g;
}

// You: 40 m/s to the first line, 1,600 m in 40 s.
const T = 2400;
const Z = 1600;
const cross = (g: GhostManager) => g.relay(T, Z, 40, 40, Z, LINE);

describe('the stage relay', () => {
  it('brings one rider in just ahead, who rides its own run on from there', () => {
    const g = field([{ v: 30 }, { v: 52 }]);
    const t = cross(g)!;
    expect(t).not.toBeNull();
    const ahead = g.zAt(t, T) - Z;
    expect(ahead).toBeGreaterThan(20);
    expect(ahead).toBeLessThan(40 * RELAY_NEAR_S);
    // (Its own speed from there on.)
    const v = t.entry.name === 'r0' ? 30 : 52;
    expect((g.zAt(t, T + 600) - g.zAt(t, T)) / 10).toBeCloseTo(v, 0);
    expect(trackStanding(t).time! * 60).toBeCloseTo(T + ((LINE - Z - ahead) / v) * 60, -1);
    // (And what it is judged on after the race is its real run.)
    expect(realStanding(t).time).toBeCloseTo(LINE / v, 0);
  });

  it('says so once, and is no pass: passing it afterwards is', () => {
    const g = field([{ v: 30 }]);
    for (let k = 0; k < 200; k++) g.race(k * 12, (Z * k) / 200);
    cross(g);
    const told = g.race(T, Z);
    expect(told.map((e) => e.type)).toEqual(['joined']);
    const later = g.race(T + 600, Z + 600);
    expect(later.map((e) => e.type)).toEqual(['pass']);
  });

  it('brings nobody in when somebody is near, or with no stage left worth racing', () => {
    expect(cross(field([{ v: 30 }, { v: 40.5 }]))).toBeNull();
    expect(field([{ v: 30 }]).relay(T, LINE - 300, 40, 40, Z, LINE)).toBeNull();
  });

  it('never moves your best, a friend, a grudge or a rival', () => {
    const g = field([{ v: 30, kind: 'you' }, { v: 31, kind: 'friend' }, { v: 32, kind: 'grudge' }, { v: 29, rival: true }]);
    expect(cross(g)).toBeNull();
  });

  it('moves one of The Twelve only when nobody else can, and judges it on its real run', () => {
    expect(cross(field([{ v: 34, name: 'Old Wren' }, { v: 25 }]))!.entry.name).toBe('r1');
    const t = cross(field([{ v: 34, name: 'Old Wren' }, { v: 29, rival: true }]))!;
    expect(t.entry.name).toBe('Old Wren');
    expect(realStanding(t).time).toBeCloseTo(LINE / 34, 0);
  });

  it('takes the rider whose pace is most like yours, and none that is falling there', () => {
    expect(cross(field([{ v: 25 }, { v: 34 }, { v: 60 }]))!.entry.name).toBe('r1');
    expect(cross(field([{ v: 25 }, { v: 34, fallAt: Z + 60 }]))!.entry.name).toBe('r0');
  });

  it('a rider comes in once a run', () => {
    const g = field([{ v: 30 }]);
    expect(cross(g)).not.toBeNull();
    expect(g.relay(T + 2400, Z + 1700, 45, 40, Z, LINE)).toBeNull();
  });
});
