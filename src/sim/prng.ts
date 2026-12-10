// Seeded randomness for the simulation. Everything here is integer math, so results are
// bit-identical in every JS engine.

/** 32-bit integer mix (lowbias32 by Chris Wellons). */
export function mix32(x: number): number {
  x = x >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/** Hash any number of 32-bit integers into one. */
export function hash32(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (let i = 0; i < parts.length; i++) {
    h = mix32(h ^ mix32((parts[i] | 0) + i * 0x632be5ab));
  }
  return h;
}

/** hash32(a, b), without the rest parameter's array: the same number. (Round 12, f2: the noise's lattice asks this
 *  hundreds of times a frame, and a rest array read in a loop is never optimised away: tests/r12alloc.) */
export function hash32x2(a: number, b: number): number {
  const h = mix32(0x9e3779b9 ^ mix32((a | 0) + 0 * 0x632be5ab));
  return mix32(h ^ mix32((b | 0) + 1 * 0x632be5ab));
}

/** hash32(a, b, c), without the rest parameter's array: the same number. */
export function hash32x3(a: number, b: number, c: number): number {
  let h = mix32(0x9e3779b9 ^ mix32((a | 0) + 0 * 0x632be5ab));
  h = mix32(h ^ mix32((b | 0) + 1 * 0x632be5ab));
  return mix32(h ^ mix32((c | 0) + 2 * 0x632be5ab));
}

/** Hash to a float in [0, 1). */
export function hashFloat(...parts: number[]): number {
  return hash32(...parts) / 4294967296;
}

/** Hash a string (names, dates) into a 32-bit seed. FNV-1a then mixed. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return mix32(h);
}

/** sfc32: small fast counter PRNG. State is four uint32 words. */
export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: number) {
    this.a = 0x9e3779b9;
    this.b = 0x243f6a88;
    this.c = 0xb7e15162;
    this.d = seed >>> 0;
    for (let i = 0; i < 12; i++) this.nextU32();
  }

  nextU32(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Float in [0, 1). */
  next(): number {
    return this.nextU32() / 4294967296;
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  /** Pick an index using non-negative weights. */
  weighted(weights: readonly number[]): number {
    let total = 0;
    for (const w of weights) total += w;
    let r = this.next() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r < 0) return i;
    }
    return weights.length - 1;
  }

  /** Symmetric float in [-1, 1). */
  signed(): number {
    return this.next() * 2 - 1;
  }
}
