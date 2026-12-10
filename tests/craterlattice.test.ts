import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CraterLattice, GRID_CELLS } from '../src/render/landing';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';

// Round 12 (the g1 lane, G3's garbage): a landing crater riding under the sled laid its whole grid on the ground every
// frame, 625 `Course.ground` calls (2.0 of the render's 13.2 MB a second, G0). It is laid on a lattice of the world now
// and keeps the heights it holds: the same ground under every vertex, the pattern on the same centre, a fraction of
// the calls.

const V = GRID_CELLS + 1;
const HALF = GRID_CELLS / 2;
const SEGS = GRID_CELLS - 2;

function counting(c: { ground(x: number, z: number): number }) {
  const q = { calls: 0, ground: (x: number, z: number) => (q.calls++, c.ground(x, z)) };
  return q;
}

/** Every vertex on the ground (0.05 m over it), and its place in the pattern (the grid's own place plus the offset, in
 *  R) the vertex's true distance from the crater's centre. */
function check(c: { ground(x: number, z: number): number }, pos: Float32Array, off: { x: number; y: number }, x: number, z: number, R: number): void {
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < V; i++) {
      const k = j * V + i;
      const wx = pos[k * 3];
      const sz = -pos[k * 3 + 2];
      // (Read back from the Float32 buffer, so to its precision: a ten-thousandth of a metre at 1,500 m.)
      expect(pos[k * 3 + 1]).toBeCloseTo(c.ground(wx, sz) + 0.05, 3);
      const px = (i - HALF) / (SEGS / 2) + off.x;
      const py = (j - HALF) / (SEGS / 2) + off.y;
      expect(px * R).toBeCloseTo(wx - x, 3);
      expect(py * R).toBeCloseTo(z - sz, 3);
    }
  }
}

describe('the landing crater on the lattice (landing.ts CraterLattice)', () => {
  const course = courseFor(MOUNTAINS[0].seed);
  const R = 4.2 * ((8.5 + 0.9) / 4.2);

  it('lays every vertex on the ground, the pattern on the crater’s centre, the whole disc inside the grid', () => {
    const g = new CraterLattice();
    const pos = new Float32Array(V * V * 3);
    const off = { x: 0, y: 0 };
    const x = course.safeX(812.37);
    const z = 812.37;
    g.lay(course, x, z, R, pos, off);
    check(course, pos, off, x, z, R);
    // (The disc, |q| <= 1 in R, stays inside the grid however the lattice falls: the extra cell on each side.)
    expect(Math.abs(off.x)).toBeLessThanOrEqual(1 / SEGS + 1e-9);
    expect(Math.abs(off.y)).toBeLessThanOrEqual(1 / SEGS + 1e-9);
    expect(-HALF / (SEGS / 2) + off.x).toBeLessThanOrEqual(-1);
    expect(HALF / (SEGS / 2) + off.x).toBeGreaterThanOrEqual(1);
    expect(g.asked).toBe(V * V);
  });

  it('riding along, asks the course only for the cells it moves onto, and lays the same ground a fresh grid would', () => {
    const g = new CraterLattice();
    const fresh = new CraterLattice();
    const pos = new Float32Array(V * V * 3);
    const pos2 = new Float32Array(V * V * 3);
    const off = { x: 0, y: 0 };
    const off2 = { x: 0, y: 0 };
    const q = counting(course);
    let z = 1500.2;
    let frames = 0;
    // (0.42 s under the sled at 30 m/s, a frame at 60 Hz, steering across as it goes.)
    for (let f = 0; f < 25; f++, z += 0.5) {
      const x = course.safeX(z) + 0.4 * Math.sin(f / 4);
      g.lay(q, x, z, R, pos, off);
      fresh.lay(course, x, z, R, pos2, off2);
      fresh.forget();
      expect(Array.from(pos)).toEqual(Array.from(pos2));
      expect(off).toEqual(off2);
      frames++;
    }
    check(course, pos, off, course.safeX(z - 0.5) + 0.4 * Math.sin(24 / 4), z - 0.5, R);
    // (625 calls a frame before: 15,625 over the ride.)
    expect(frames * (SEGS + 1) ** 2).toBe(15625);
    expect(q.calls).toBeLessThan(V * V + 24 * 2 * V);
    // (Critics n41: the figures the notes and landing.ts give. A first lay of V * V (729, where the old grid asked 625),
    // then about 20 a frame at 30 m/s; about a thirteenth of the old grid's calls over the ride.)
    expect(q.calls - V * V).toBeLessThanOrEqual(20 * 24);
    expect(q.calls).toBeLessThanOrEqual(15625 / 13);
  });

  it('forgets what it holds for a new crater, and never reuses heights laid at another size', () => {
    const g = new CraterLattice();
    const pos = new Float32Array(V * V * 3);
    const off = { x: 0, y: 0 };
    g.lay(course, 3, 900, R, pos, off);
    g.lay(course, 3, 900, R, pos, off);
    expect(g.asked).toBe(0);
    g.lay(course, 3, 900, 4.2, pos, off);
    expect(g.asked).toBe(V * V);
    check(course, pos, off, 3, 900, 4.2);
    g.forget();
    g.lay(course, 3, 900, 4.2, pos, off);
    expect(g.asked).toBe(V * V);
  });

  it('is what the crater lays, its shader taking the offset, and a stamp forgets', () => {
    const src = readFileSync('src/render/landing.ts', 'utf8');
    expect(src).toContain('this.grid.lay(c, x, z, R, this.pos, this.mat.uniforms.uOff.value);');
    expect(src).toContain('vQ = aP + uOff;');
    expect(src).toMatch(/this\.course = c;\s+this\.grid\.forget\(\);\s+this\.place\(c, x, z, fx, fz\);/);
    expect(src).not.toContain('c.ground(wx, sz) + 0.05');
  });
});
