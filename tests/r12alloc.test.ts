import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOUNTAINS } from '../src/sim/mountains';
import { fbm1, noise1, noise2 } from '../src/sim/noise';
import { hash32, hash32x2, hash32x3 } from '../src/sim/prng';
import { recordFromString, replayRecord } from '../src/sim/replay';

// Round 12, f2 (notes/r12-f2.md, the brief's item 7): the sim's allocation pass. A pure allocation change needs no bit
// (DECISIONS 438): the numbers are the same numbers. The noise's lattice hashes with fixed arity (no rest array a call);
// held here equal to hash32 over every kind of argument the sim passes, the noise equal to round 11's formula, and
// pool records on every mountain replayed to the finish their file holds.

/** Round 11's noise, as it was written: hash32's rest parameter. */
const lat1 = (seed: number, i: number): number => (hash32(seed, i) / 4294967296) * 2 - 1;
const lat2 = (seed: number, i: number, j: number): number => (hash32(seed, i, j) / 4294967296) * 2 - 1;
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
function oldNoise1(seed: number, x: number): number {
  const i = Math.floor(x);
  const t = fade(x - i);
  const a = lat1(seed, i);
  const b = lat1(seed, i + 1);
  return a + (b - a) * t;
}
function oldNoise2(seed: number, x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const tx = fade(x - i);
  const ty = fade(y - j);
  const a = lat2(seed, i, j);
  const b = lat2(seed, i + 1, j);
  const c = lat2(seed, i, j + 1);
  const d = lat2(seed, i + 1, j + 1);
  const ab = a + (b - a) * tx;
  const cd = c + (d - c) * tx;
  return ab + (cd - ab) * ty;
}

describe("round 12: the sim's allocation pass changes no number", () => {
  it('hash32x2 and hash32x3 are hash32 with two and three parts', () => {
    const vals = [0, 1, -1, 2 ** 31 - 1, -(2 ** 31), 2 ** 32 - 1, 2 ** 32, 0x9e3779b9, 123456789, -987654321, 3.7, -3.7, 1e10, -1e10];
    let s = 0x2545f491;
    for (let k = 0; k < 400; k++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      vals.push(s, -s, (s % 4000) - 2000);
    }
    for (const a of vals.slice(0, 60))
      for (const b of vals) {
        expect(hash32x2(a, b)).toBe(hash32(a, b));
        expect(hash32x3(a, b, a ^ b)).toBe(hash32(a, b, a ^ b));
        expect(hash32x3(b, a, -b)).toBe(hash32(b, a, -b));
      }
  });

  it('noise1, noise2 and fbm1 are round 11\'s, bit for bit', () => {
    let s = 7;
    const r = (): number => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let k = 0; k < 20000; k++) {
      const seed = (r() * 2 ** 32) >>> 0;
      const x = (r() - 0.5) * 400;
      const y = (r() - 0.5) * 400;
      expect(noise1(seed, x)).toBe(oldNoise1(seed, x));
      expect(noise2(seed, x, y)).toBe(oldNoise2(seed, x, y));
      expect(fbm1(seed, x)).toBe(oldNoise1(seed, x) * 0.7 + oldNoise1(seed ^ 0x5bd1e995, x * 2.13 + 17.1) * 0.3);
    }
  });

  it('pool records on all eight replay to the finish their file holds', () => {
    for (const m of MOUNTAINS) {
      const pool = JSON.parse(readFileSync(join(__dirname, `../src/data/ghosts/${m.id}.json`), 'utf8')).ghosts as { finishTick: number | null; record: string }[];
      for (const g of [pool[0], pool[pool.length >> 1]]) {
        let finish = -1;
        replayRecord(recordFromString(g.record), (sim) => {
          for (const e of sim.events) if (e.type === 'finish') finish = e.tick;
        });
        expect(finish, m.id).toBe(g.finishTick ?? -1);
      }
    }
  }, 120_000);
});
