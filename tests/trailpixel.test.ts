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
  // (The snow shader's own distBand, read out of materials.ts and run as written: its GLSL is plain arithmetic.)
  const mat = readFileSync(join(process.cwd(), 'src/render/materials.ts'), 'utf8').replace(/\r\n/g, '\n');
  const src = mat.slice(mat.indexOf('float distBand('), mat.indexOf("/** The band's light spilling"));
  const js = src
    .replace(/^float distBand\(float z0, float x0, float hw, float halfD, float fwz\)/, 'function distBand(z0, x0, hw, halfD, fwz)')
    .replace(/\bfloat (\w+) =/g, 'let $1 =');
  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  /** The band at depth dz from its line, at the centre of the corridor, drawn at scale k (fwz the drawn pixel's metres). */
  const band = (dz: number, halfD: number, fwz: number, k: number): number =>
    new Function('vWorldPos', 'uBandPx', 'smoothstep', 'abs', 'max', 'pow', `${js}; return distBand(0, 0, 10, ${halfD}, ${fwz});`)(
      { z: dz, x: 0 },
      k,
      smoothstep,
      Math.abs,
      Math.max,
      Math.pow,
    ) as number;

  it('is the shader that is run here', () => {
    expect(src).toMatch(/^float distBand\(/);
    expect(js).not.toMatch(/\bfloat\b/);
  });

  it('keeps round 11’s coverage at every scale: the core and its edge a drawn pixel’s', () => {
    const fwz = 0.4;
    for (const k of [1, 0.85, 0.72, 0.6]) {
      // (A band midway between two drawn rows is whole; its edge fades over a drawn pixel, as round 11's did.)
      const mid = band(0.5 * fwz, 0.05, fwz, k);
      const top = band(0, 0.05, fwz, k);
      expect(top).toBeGreaterThan(0);
      expect(mid / top).toBeCloseTo(1, 6);
      expect(band(1.6 * fwz, 0.05, fwz, k)).toBe(0);
    }
  });

  // (Not DECISIONS 445's grey line, which is the "Your best" ghost's rails in trails.ts, still open: notes/r12-g1.md.)
  it('dims a far band by full-size pixels: drawn at 0.6, as bright as at full size, where round 11 dimmed it to 0.6^0.3', () => {
    const full = 0.25; // a full-size pixel's metres of z, far down the slope
    const atFull = band(0, 0.05, full, 1);
    for (const k of [0.85, 0.72, 0.6]) expect(band(0, 0.05, full / k, k)).toBeCloseTo(atFull, 6);
    // (Round 11, the drawn pixel's dimming: at 0.6, 0.6^0.3 of the full-size band's light. Here it would be uBandPx 1.)
    expect(band(0, 0.05, full / 0.6, 1) / atFull).toBeCloseTo(Math.pow(0.6, 0.3), 6);
    // (A near band, deeper than its floor, is never dimmed.)
    expect(band(0, 2, 0.01, 0.6)).toBe(1);
  });

  it('is fed the scaler’s scale each frame, and 1 for the inset drawn at full size under the post stack', () => {
    expect(bands.uBandPx.value).toBe(1);
    expect(mat).toMatch(/uniform float uBandPx;/);
    const world = readFileSync(join(process.cwd(), 'src/render/world.ts'), 'utf8').replace(/\r\n/g, '\n');
    expect(world).toMatch(/bands\.uBandPx\.value = this\.renderScale;/);
    const inset = world.slice(world.indexOf('const bandPx = bands.uBandPx.value;'), world.indexOf('bands.uBandPx.value = bandPx;'));
    expect(inset).toMatch(/if \(this\.post\.enabled\) bands\.uBandPx\.value = 1;\n\s*this\.post\.renderInset\(/);
  });
});
