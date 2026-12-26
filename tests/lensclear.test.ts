import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ChaseCamera, SWING_HOME, SWING_NEED } from '../src/render/camera';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { IDLE_FEEL } from '../src/game/beats';
import { planShots, type Shot } from '../src/game/shots';

// DECISIONS 524: the race borrows the title's camera once a stage, and nothing at the side ever stands between the lens
// and the sled.

const DOWN = new Vector3(0, 0, -1);
const V = 32;
const swing: Shot = { kind: 'swing', key: 'swing1', name: '', z0: 0, z1: 400, at: 0, need: 2.2 };

/** Flies `flight` seconds level from z 0 after a second on the snow; returns the swing's weight and lens each frame. */
function fly(flight: number, opts: { reduced?: boolean; surface?: (x: number, z: number) => number; aspect?: number; peak?: number } = {}) {
  const cam = new ChaseCamera();
  cam.setAspect(opts.aspect ?? 16 / 9);
  cam.ground = () => -40;
  cam.surface = opts.surface ?? (() => -40);
  cam.corridor = () => ({ x: 0, hw: 12, limit: 9 });
  cam.peakAz = opts.peak ?? 0.2;
  cam.shots = [swing];
  if (opts.reduced) cam.beats([], { ...IDLE_FEEL, reduced: true });
  const out: { k: number; left: number; lens: Vector3; x: number; y: number }[] = [];
  let z = -V;
  for (let i = 0; i < (1 + flight + 0.6) * 60; i++, z += V / 60) {
    const air = i / 60 - 1;
    const up = air >= 0 && air < flight;
    const pos = new Vector3(0, 0, -z);
    cam.update({ pos, dir: DOWN, speed: V, steer: 0, airborne: up, airTime: up ? air : 0, airLeft: up ? flight - air : 0, boost: 0 }, 1 / 60);
    cam.camera.updateMatrixWorld();
    const p = pos.clone().setY(0.6).project(cam.camera);
    out.push({ k: cam.swingNow, left: up ? flight - air : 0, lens: cam.camera.position.clone().sub(pos), x: p.x, y: p.y });
  }
  return out;
}

describe('the swing', () => {
  it('goes wide over a long flight and is the chase again before the landing', () => {
    const f = fly(4);
    const wide = f.filter((q) => q.k > 0.98);
    expect(wide.length / 60).toBeGreaterThan(1.2);
    expect(f.filter((q) => q.k > 0.5).length / 60).toBeGreaterThan(2);
    expect(f.filter((q) => q.k > 0.5).length / 60).toBeLessThan(3.4);
    for (const q of wide) {
      // Well off to the side, the sled small and in the picture, off its middle.
      expect(Math.abs(q.lens.x)).toBeGreaterThan(6);
      expect(q.lens.length()).toBeGreaterThan(12);
      expect(Math.abs(q.x)).toBeGreaterThan(0.2);
    }
    for (const q of f) {
      expect(Math.abs(q.x)).toBeLessThan(0.6);
      expect(Math.abs(q.y)).toBeLessThan(0.75);
      if (q.left > 0 && q.left < SWING_HOME - 0.05) expect(q.k).toBeLessThan(0.02);
    }
    expect(f[f.length - 1].k).toBe(0);
  });

  it('stays home on a short flight and under reduced motion', () => {
    expect(Math.max(...fly(SWING_NEED + 0.1).map((q) => q.k))).toBe(0);
    expect(Math.max(...fly(4, { reduced: true }).map((q) => q.k))).toBe(0);
  });

  it('keeps out of the rock: between canyon walls it stays behind, on open ground it takes the open side', () => {
    const canyon = (x: number): number => (Math.abs(x) > 6 ? 60 : -40);
    const shut = fly(4, { surface: canyon }).filter((q) => q.k > 0.98);
    expect(shut.length).toBeGreaterThan(30);
    for (const q of shut) expect(Math.abs(q.lens.x)).toBeLessThan(6);
    const cliff = (x: number): number => (x > 3 ? 60 : -40);
    for (const q of fly(4, { surface: cliff }).filter((q) => q.k > 0.98)) expect(q.lens.x).toBeLessThan(3);
  });

  it('keeps the sled in the picture on an upright phone', () => {
    for (const q of fly(4, { aspect: 390 / 844 })) {
      expect(Math.abs(q.x)).toBeLessThan(0.7);
      expect(Math.abs(q.y)).toBeLessThan(0.7);
    }
  });

  it('has one in every stage of every mountain, over its leap where it has one', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed, false, 3);
      const s = planShots(c).filter((q) => q.kind === 'swing');
      expect(s, m.id).toHaveLength(3);
      for (let i = 1; i < 3; i++) expect(s[i].z0, m.id).toBeGreaterThanOrEqual(s[i - 1].z1 - 1);
      if (c.leaps.length) for (const q of s.slice(1)) expect(c.leaps.some((l) => l.z === q.at), `${m.id} ${q.key}`).toBe(true);
    }
  });
});

describe('the lens and a wall', () => {
  const ride = (x: number, surface: (x: number, z: number) => number, bigWall = 0, limit = 9) => {
    const cam = new ChaseCamera();
    cam.setAspect(16 / 9);
    cam.ground = () => -2;
    cam.surface = surface;
    cam.corridor = () => ({ x: 0, hw: 12, limit });
    let z = 0;
    const pos = new Vector3();
    for (let i = 0; i < 180; i++, z += V / 60) {
      pos.set(x, 0, -z);
      cam.update({ pos, dir: DOWN, speed: V, steer: 0, airborne: false, boost: 0, bigWall }, 1 / 60);
    }
    cam.camera.updateMatrixWorld();
    return { lens: cam.camera.position.clone().sub(pos), at: pos.clone().setY(0.55).project(cam.camera) };
  };

  it('stands clear of it, with the sled still near the middle', () => {
    for (const side of [1, -1]) {
      const wall = (x: number): number => (x * side > 15 ? 30 : -2);
      const r = ride(14 * side, wall);
      expect((14 * side + r.lens.x) * side).toBeLessThan(11.6);
      expect(Math.abs(r.at.x)).toBeLessThan(0.42);
    }
    // In the open it stands where it did.
    expect(Math.abs(ride(0, () => -2).lens.x)).toBeLessThan(0.05);
  });

  it('closes in by about a third up a big wall', () => {
    const flat = ride(0, () => -2).lens.length();
    expect(ride(0, () => -2, 1, 21.6).lens.length() / flat).toBeLessThan(0.75);
  });
});
