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

  // (Not DECISIONS 445's grey line, which is the "Your best" ghost's rails in trails.ts: below.)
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

describe('the "Your best" rails at every scale (DECISIONS 445’s grey)', () => {
  // (Round 12, the g1 lane, wave B: GhostTrails' runner lines, read out of trails.ts and run as written. Every ghost's
  // lines are one material; the grey round 11's critics saw at 0.6 was the best run's pair of them.)
  const trails = readFileSync(join(process.cwd(), 'src/render/trails.ts'), 'utf8').replace(/\r\n/g, '\n');
  const ghost = trails.slice(trails.indexOf('export class GhostTrails'));
  const railAt = ghost.indexOf('float rail(');
  const railSrc = ghost.slice(railAt, ghost.indexOf('void main()', railAt));
  const railJs = railSrc
    .replace(/^float rail\(float x, float hw, float px, float pxF\)/, 'function rail(x, hw, px, pxF)')
    .replace(/\bfloat (\w+) =/g, 'let $1 =');
  const lineAt = ghost.indexOf('float line(');
  const lineSrc = ghost.slice(lineAt, ghost.indexOf('/** Round 12 (the g1 lane, wave B', lineAt));
  const lineJs = lineSrc.replace(/^float line\(float x, float hw, float px\)/, 'function line(x, hw, px)').replace(/\bfloat (\w+) =/g, 'let $1 =');
  const pxFLine = (/float pxF = ([^;]+);/.exec(ghost) ?? [])[1] ?? '';
  const coreLine = (/float core = ([^;]+);/.exec(ghost) ?? [])[1] ?? '';
  const glowLine = (/float glow = ([^;]+);/.exec(ghost) ?? [])[1] ?? '';
  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  /** The shader's core and glow at r metres from a runner's line, drawn at scale k with px the drawn pixel's metres. */
  const at = (r: number, px: number, k: number): { core: number; glow: number } =>
    new Function(
      'r',
      'px',
      'uBandPx',
      'smoothstep',
      'abs',
      'max',
      'exp',
      `${railJs}; ${lineJs}; const pxF = ${pxFLine}; return { core: ${coreLine}, glow: ${glowLine} };`,
    )(r, px, k, smoothstep, Math.abs, Math.max, Math.exp) as { core: number; glow: number };
  /** Round 11's core and glow, line() and the glow's cut-off on the drawn pixel, as the base build draws them. */
  const r11 = (r: number, px: number): { core: number; glow: number } =>
    new Function('r', 'px', 'smoothstep', 'abs', 'max', 'exp', `${lineJs}; return { core: line(r, 0.026, px), glow: exp(-r * r / 0.0045) * (1.0 - smoothstep(0.02, 0.06, px)) };`)(
      r,
      px,
      smoothstep,
      Math.abs,
      Math.max,
      Math.exp,
    ) as { core: number; glow: number };

  it('is the shader that is run here: the core by rail() on a full-size pixel, the glow cut off on it too', () => {
    expect(railSrc).toMatch(/^float rail\(/);
    expect(railJs).not.toMatch(/\bfloat\b/);
    expect(pxFLine).toBe('px * uBandPx');
    expect(coreLine).toBe('rail(r, 0.026, px, pxF)');
    expect(glowLine).toBe('exp(-r * r / 0.0045) * (1.0 - smoothstep(0.02, 0.06, pxF))');
    // (The rut's cut and lip keep round 11's line(): only the rails change.)
    expect(ghost).toMatch(/float cut = line\(r, /);
    expect(ghost).toMatch(/float lip = line\(ax - 0\.28 - 0\.062, /);
  });

  it('keeps the coverage a drawn pixel’s at every scale: a far line never breaks up', () => {
    const px = 0.2; // far down the slope: a drawn pixel wider than the line
    for (const k of [1, 0.85, 0.72, 0.6]) {
      // (Its profile across is round 11's in drawn pixels at every scale: the same shape over the same drawn pixels,
      // gone 0.6 and 0.75 of a drawn pixel off the line. Only its level is the full-size frame's.)
      const on = at(0, px, k).core;
      expect(on).toBeGreaterThan(0);
      for (const f of [0.25, 0.5, 0.9, 1.2]) expect(at(f * px, px, k).core / on).toBeCloseTo(r11(f * px, px).core / r11(0, px).core, 9);
      expect(at(px * 0.6 + px * 0.75, px, k).core).toBe(0);
    }
  });

  it('lights a far rail drawn at 0.6 or 0.72 as the full-size frame does, where round 11 kept 0.6 or 0.72 of it', () => {
    const full = 0.2; // a full-size pixel's metres across, far down the slope
    const atFull = at(0, full, 1);
    for (const k of [0.85, 0.72, 0.6]) {
      const drawn = full / k;
      expect(at(0, drawn, k).core).toBeCloseTo(atFull.core, 6);
      // (Round 11 at that scale: k of the full-size light, the grey.)
      expect(r11(0, drawn).core / r11(0, full).core).toBeCloseTo(k, 6);
    }
    // (At full size nothing changes from round 11.)
    for (const px of [0.0005, 0.01, 0.05, 0.2]) {
      expect(at(0, px, 1).core).toBeCloseTo(r11(0, px).core, 9);
      expect(at(0.01, px, 1).glow).toBeCloseTo(r11(0.01, px).glow, 9);
    }
    // (A near rail, wider than its floor, is never dimmed at any scale.)
    expect(at(0, 0.001, 0.6).core).toBeCloseTo(1, 6);
  });

  it('keeps the glow as far down the slope at 0.6 as at full size', () => {
    for (const full of [0.01, 0.03, 0.045, 0.07]) {
      const atFull = at(0.01, full, 1).glow;
      for (const k of [0.85, 0.72, 0.6]) expect(at(0.01, full / k, k).glow).toBeCloseTo(atFull, 9);
    }
    // (Round 11 at 0.6: a full-size pixel of 0.036 m was a drawn one of 0.06, and the glow was gone.)
    expect(r11(0.01, 0.036 / 0.6).glow).toBe(0);
    expect(at(0.01, 0.036 / 0.6, 0.6).glow).toBeGreaterThan(0);
  });

  it('reads the band’s own scale: the same uniform, fed the scaler’s scale each frame and 1 for the inset', () => {
    expect(ghost).toMatch(/uBandPx: bands\.uBandPx,/);
    expect(ghost).toMatch(/uniform float uBandPx;/);
    expect(trails).toMatch(/import \{ LANTERN_POOL_GLSL, bands, shared \} from '\.\/materials';/);
    expect(bands.uBandPx.value).toBe(1);
  });
});
