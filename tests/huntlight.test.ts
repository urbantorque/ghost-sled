// The hunter's light (render/huntlight.ts, DECISIONS 533): what a leader sees of the rider on their tail.
import { describe, expect, it } from 'vitest';
import { HUNT_FROM, HUNT_FULL, HuntLight, huntGlow } from '../src/render/huntlight';

const flat = { ground: (_x: number, z: number): number => -0.2 * z };
const you = { x: 3, z: 100, vx: 0, vz: 30 };

describe('the hunter’s light', () => {
  it('grows as they close, is full at your shoulder, and goes out as they pass', () => {
    expect(huntGlow(HUNT_FROM + 0.1)).toBe(0);
    for (let g = HUNT_FROM; g > HUNT_FULL; g--) expect(huntGlow(g - 1)).toBeGreaterThan(huntGlow(g));
    expect(huntGlow(HUNT_FULL)).toBe(1);
    expect(huntGlow(0)).toBe(1);
    expect(huntGlow(-0.75)).toBeCloseTo(0.5);
    expect(huntGlow(-1.6)).toBe(0);
  });

  it('is on the snow, from where they ride to past you', () => {
    const l = new HuntLight(flat);
    const by = { x: 0, z: 94 };
    for (let i = 0; i < 90; i++) l.update(by, you, 1 / 60, false);
    expect(l.k).toBeGreaterThan(0.9);
    const p = (l.root.children[0] as unknown as { geometry: { attributes: { position: { array: Float32Array } } }; visible: boolean });
    expect(p.visible).toBe(true);
    const a = p.geometry.attributes.position.array;
    let far = -Infinity;
    let near = Infinity;
    for (let i = 0; i < a.length; i += 3) {
      const z = -a[i + 2];
      expect(a[i + 1]).toBeCloseTo(flat.ground(0, z) + 0.07, 4);
      far = Math.max(far, z);
      near = Math.min(near, z);
    }
    expect(near).toBeLessThan(by.z + 2);
    expect(far).toBeGreaterThan(you.z + 6);
  });

  it('fades away with nobody there, and is gone on another mountain', () => {
    const l = new HuntLight(flat);
    for (let i = 0; i < 60; i++) l.update({ x: 0, z: 97 }, you, 1 / 60, true);
    for (let i = 0; i < 120; i++) l.update(null, you, 1 / 60, true);
    expect(l.k).toBeLessThan(0.02);
    expect(l.root.children[0].visible).toBe(false);
    for (let i = 0; i < 60; i++) l.update({ x: 0, z: 97 }, you, 1 / 60, true);
    l.setCourse(flat);
    expect([l.k, l.root.children[0].visible]).toEqual([0, false]);
  });
});
