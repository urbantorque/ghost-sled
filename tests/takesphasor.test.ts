import { describe, expect, it } from 'vitest';
import { TAKE_RATE, partial } from '../src/audio/takes';

// Round 11 (the perf2 lane): a partial's phasor runs a slice at a time in a plain function (takes.ts phasor), where it
// ran in the generator's own loop, which boxed every sample's doubles while unoptimized. The samples are the same, bit
// for bit, as the loop it replaced (copied here as it was).

function partialAsWas(d: Float32Array, i0: number, f: number, a: number, tau: number, phase = 0): void {
  if (f <= 0 || f >= TAKE_RATE * 0.45 || i0 >= d.length) return;
  const w = (2 * Math.PI * f) / TAKE_RATE;
  const fall = Math.exp(-1 / (tau * TAKE_RATE));
  const c = Math.cos(w) * fall;
  const s = Math.sin(w) * fall;
  let x = a * Math.cos(phase);
  let y = a * Math.sin(phase);
  const n = Math.min(d.length - i0, Math.ceil(tau * TAKE_RATE * 7));
  const att = Math.floor(0.002 * TAKE_RATE);
  for (let k = 0; k < n; k++) {
    d[i0 + k] += k < att ? (y * k) / att : y;
    const nx = x * c - y * s;
    y = x * s + y * c;
    x = nx;
  }
}

describe('a take partial a slice at a time (round 11, perf2)', () => {
  it('makes the same samples bit for bit as the per-sample loop it replaced', () => {
    let seed = 7;
    const r = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let t = 0; t < 40; t++) {
      // (Lengths across slice boundaries, starts near the end, short and long decays, partials laid over each other.)
      const len = 500 + Math.floor(r() * 9000);
      const a = new Float32Array(len);
      const b = new Float32Array(len);
      for (let p = 0; p < 3; p++) {
        const i0 = Math.floor(r() * len * 0.9);
        const f = 40 + r() * 6000;
        const amp = (r() - 0.5) * 1.6;
        const tau = 0.002 + r() * 0.5;
        const ph = r() * 6;
        partial(a, i0, f, amp, tau, ph);
        partialAsWas(b, i0, f, amp, tau, ph);
      }
      expect(new Uint32Array(a.buffer)).toEqual(new Uint32Array(b.buffer));
    }
  });
});
