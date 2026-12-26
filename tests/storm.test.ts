import { describe, expect, it } from 'vitest';
import { BOLT_FIRST_S, BOLT_GAP_S, BOLT_S, THUNDER_S, boltAt, boltLight } from '../src/game/stormclock';
import { getPalette } from '../src/render/palette';
import { lampPairs } from '../src/render/stormlights';
import { Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';

// DECISIONS 525: weather shows the mountain and never takes it away.

const lum = (c: { r: number; g: number; b: number }): number => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

describe("a blizzard's bolts", () => {
  it('fall by the run’s own clock, the same for the same run', () => {
    for (const seed of [7, 12345, 0xfeedbeef]) {
      expect(boltAt(seed, BOLT_FIRST_S - 0.1).n).toBe(-1);
      let last = -Infinity;
      let n = -1;
      for (let t = 0; t < 200; t += 1 / 60) {
        const b = boltAt(seed, t);
        if (b.n !== n) {
          expect(b.n).toBe(n + 1);
          expect(b.at - last).toBeGreaterThanOrEqual(BOLT_GAP_S - 0.001);
          expect(Math.abs(b.side)).toBeGreaterThan(0.3);
          n = b.n;
          last = b.at;
        }
      }
      expect(n).toBeGreaterThan(10);
      expect(boltAt(seed, 150)).toEqual(boltAt(seed, 150));
    }
  });
  it('open the storm for a beat and close it again, slowly where motion is reduced', () => {
    expect(boltLight(-1)).toBe(0);
    expect(boltLight(0.3)).toBe(1);
    expect(boltLight(BOLT_S)).toBe(0);
    let open = 0;
    for (let t = 0; t < 3; t += 1 / 60) if (boltLight(t) > 0.5) open += 1 / 60;
    expect(open).toBeGreaterThan(0.8);
    for (let t = 0; t < 3; t += 1 / 60) expect(boltLight(t + 1 / 60, true) - boltLight(t, true)).toBeLessThan(0.03);
    // Its thunder comes before the next one falls.
    expect(THUNDER_S).toBeLessThan(BOLT_GAP_S);
  });
});

describe('the storm’s light', () => {
  it('stands every mountain’s own peak through the white, dark on a lighter sky, where clear weather stands it', () => {
    const seen = new Set<string>();
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed, false, 3);
      const p = getPalette(c.biome, Mood.Blizzard);
      const clear = getPalette(c.biome, Mood.None);
      expect(p.massif.loom, m.id).toBeGreaterThan(0.8);
      expect(lum(p.skyHorizon) - lum(p.massif.shape), m.id).toBeGreaterThan(0.12);
      if (clear.massif.heroAz) expect(Math.sign(p.massif.heroAz), m.id).toBe(Math.sign(clear.massif.heroAz));
      expect(p.massif.peak, m.id).toBe(clear.massif.peak);
      // The snow still sets off what lies on it.
      expect(lum(p.snowLit), m.id).toBeGreaterThan(0.6);
      seen.add(p.skyZenith.getHexString() + p.fog.getHexString());
    }
    expect(seen.size).toBe(MOUNTAINS.length);
  });
  it('keeps Ember’s crater burning, under what wakes the night’s lightning', () => {
    const p = getPalette('volcanic', Mood.Blizzard);
    expect(p.massif.lava).toBeGreaterThan(0.7);
    expect(p.massif.lava).toBeLessThan(0.75);
    expect(p.massif.flow).toBe(1);
  });
});

describe('the lamps down a storm', () => {
  it('stand all the way down every mountain, off the run, never a long way apart', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed, false, 3);
      const p = lampPairs(c);
      expect(p.length, m.id).toBeGreaterThan(c.finishZ / 110);
      let gap = 0;
      for (let i = 1; i < p.length; i++) gap = Math.max(gap, p[i].z - p[i - 1].z);
      expect(gap, m.id).toBeLessThan(180);
      for (const q of p) for (const a of q.at) {
        expect(Number.isFinite(a.y), m.id).toBe(true);
        expect(Math.abs(a.x - c.centerX(q.z)), `${m.id} ${q.z}`).toBeGreaterThan(c.biome === 'gablefall' ? 3 : c.halfWidth(q.z));
      }
    }
  });
});
