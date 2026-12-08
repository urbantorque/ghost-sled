import { describe, expect, it } from 'vitest';
import { Sky } from '../src/render/sky';
import { Midground } from '../src/render/midground';
import { GullhavenWorld } from '../src/render/gullhavenworld';
import { makeSeaUniforms } from '../src/render/massif';
import { getPalette } from '../src/render/palette';
import { Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';

// Round 12 (the g1 lane, G1, notes/r12-g1.md): the far things are drawn late on every tier, not on Low alone (round 10's
// lowcuts.ts). The dome (50) and the far ranges (49) after the world's opaque draws, whose orders run to 9; Gullhaven's
// sea (48) after them too; the flanks (1) after the run's snow (0). Each is opaque and depth-tested, or (the dome) at the
// far plane with no depth written, so the picture is the same and what the world covers of them is never shaded.

const TIERS = ['low', 'medium', 'high'] as const;

describe('the late draws, on every tier (round 12, g1)', () => {
  it('draws the dome and the far ranges after the world from the first frame, and on every tier after a change', () => {
    const sky = new Sky(7) as unknown as { dome: { renderOrder: number }; massif: { mesh: { renderOrder: number } }; setDetail(t: string): void };
    expect(sky.dome.renderOrder).toBe(50);
    expect(sky.massif.mesh.renderOrder).toBe(49);
    for (const t of [...TIERS, 'medium', 'low', 'high'] as const) {
      sky.setDetail(t);
      expect(sky.dome.renderOrder, t).toBe(50);
      expect(sky.massif.mesh.renderOrder, t).toBe(49);
    }
  });

  it("draws Gullhaven's sea after the world's opaque draws on every tier, from its first", () => {
    const g = new GullhavenWorld(null, makeSeaUniforms()) as unknown as { seaMesh: { renderOrder: number }; setDetail(t: string): void };
    // (Its detail starts at 'high', so a High world never calls setDetail into a change: the order is set as it is made.)
    expect(g.seaMesh.renderOrder).toBe(48);
    for (const t of TIERS) {
      g.setDetail(t);
      expect(g.seaMesh.renderOrder, t).toBe(48);
    }
  });

  it('draws the flanks after the run snow on every tier', () => {
    const m = MOUNTAINS.find((q) => q.id === 'oldrun') ?? MOUNTAINS[0];
    const course = courseFor(m.seed);
    for (const t of TIERS) {
      const mg = new Midground(course, getPalette(course.biome, Mood.None), t, 110) as unknown as { shoulder: { renderOrder: number }; setTier(t: string, r: number): void };
      expect(mg.shoulder.renderOrder, t).toBe(1);
      for (const u of TIERS) {
        mg.setTier(u, 110);
        expect(mg.shoulder.renderOrder, `${t} to ${u}`).toBe(1);
      }
    }
  });

  it("keeps every late draw after the world's opaque orders and before nothing opaque of its own", () => {
    // (The world's opaque things run to order 9; Low's poster is 9. The sea goes under the ranges, the ranges under the
    // dome, as round 10 ordered them.)
    const sky = new Sky(3) as unknown as { dome: { renderOrder: number }; massif: { mesh: { renderOrder: number } } };
    const g = new GullhavenWorld(null, makeSeaUniforms()) as unknown as { seaMesh: { renderOrder: number } };
    expect(g.seaMesh.renderOrder).toBeGreaterThan(9);
    expect(sky.massif.mesh.renderOrder).toBeGreaterThan(g.seaMesh.renderOrder);
    expect(sky.dome.renderOrder).toBeGreaterThan(sky.massif.mesh.renderOrder);
  });
});
