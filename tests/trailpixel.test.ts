import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { holdPixel } from '../src/render/trailforms';
import { bands } from '../src/render/materials';

// Round 12 (the g1 lane, G2, DECISIONS 445): the gold arcs and the best run's line kept a pixel wide at every scale.

/** A strip of n pairs along x at y = 0, z = 0, each pair's half-width `h` (x, y, z). */
function strip(n: number, h: [number, number, number]): Float32Array {
  const pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = i * 0.5;
    pos.set([x - h[0], -h[1], -h[2], x + h[0], h[1], h[2]], i * 6);
  }
  return pos;
}

describe('a ribbon held a drawn pixel thick', () => {
  const eye = new Vector3(1, 0, 10);
  const px = 0.002;

  it('raises a strip seen edge on (its width along its own run) to a pixel across, at each pair’s distance', () => {
    const pos = strip(5, [0.01, 0, 0]);
    holdPixel(pos, 5, eye, px);
    for (let i = 0; i < 5; i++) {
      const o = i * 6;
      const c = new Vector3((pos[o] + pos[o + 3]) / 2, (pos[o + 1] + pos[o + 4]) / 2, (pos[o + 2] + pos[o + 5]) / 2);
      // (The centre line is where it was laid.)
      expect(c.x).toBeCloseTo(i * 0.5, 6);
      expect(c.y).toBeCloseTo(0, 6);
      const d = c.distanceTo(eye);
      // (Across the run as the lens sees it: y here. The run along x is left as it was.)
      expect(Math.abs(pos[o + 4] - pos[o + 1])).toBeCloseTo(d * px, 5);
      expect(pos[o + 3] - pos[o]).toBeCloseTo(0.02, 5);
    }
  });

  it('leaves a strip that is already wider than a pixel as it was laid', () => {
    const pos = strip(4, [0, 0.05, 0]);
    const was = pos.slice();
    holdPixel(pos, 4, eye, px);
    expect([...pos]).toEqual([...was]);
  });

  it('is fed the drawn pixel at the scale drawn, and the garage’s ribbons (no figure) are left alone', () => {
    const world = readFileSync(join(process.cwd(), 'src/render/world.ts'), 'utf8');
    expect(world).toMatch(/this\.feedTrail\.px = this\.lanternPx > 0 \? \(2 \* Math\.tan\(\(this\.cam\.camera\.fov \* Math\.PI\) \/ 360\)\) \/ this\.lanternPx : 0;/);
    const tf = readFileSync(join(process.cwd(), 'src/render/trailforms.ts'), 'utf8');
    expect(tf).toMatch(/if \(s\.px\) holdPixel\(r\.pos, N, s\.eye, s\.px\);/);
  });

  it('makes no garbage: no call that boxes a number (Math.hypot) in its loop', () => {
    const tf = readFileSync(join(process.cwd(), 'src/render/trailforms.ts'), 'utf8');
    const body = tf.slice(tf.indexOf('export function holdPixel('), tf.indexOf('const UP = '));
    expect(body.length).toBeGreaterThan(200);
    expect(body).not.toMatch(/Math\.hypot/);
    expect(body).toMatch(/Math\.sqrt\(vx \* vx \+ vy \* vy \+ vz \* vz\)/);
  });
});

describe('the best run’s line at every scale', () => {
  it('holds its thinnest in full-size pixels: the scaler’s scale is the snow’s, each frame', () => {
    expect(bands.uBandPx.value).toBe(1);
    const mat = readFileSync(join(process.cwd(), 'src/render/materials.ts'), 'utf8');
    expect(mat).toMatch(/float hd = max\(halfD, fwz \* uBandPx \* 1\.1\);/);
    expect(mat).toMatch(/uniform float uBandPx;/);
    const world = readFileSync(join(process.cwd(), 'src/render/world.ts'), 'utf8');
    expect(world).toMatch(/bands\.uBandPx\.value = this\.renderScale;/);
  });
});
