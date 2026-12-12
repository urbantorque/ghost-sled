import { readdirSync, readFileSync, statSync } from 'node:fs';
import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { makeGhostMaterial } from '../src/render/materials';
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

// (Critics n9: what the late draws rest on. A late dome, range or sea is drawn where nothing nearer wrote depth, so it
// paints over any opaque thing drawn before it that leaves depth unwritten or untested, or blends. Each late draw is
// depth-tested, and every material in the world that skips depth or blends is a transparent one: three draws those
// after every opaque draw, the late ones included. Things drawn in scenes of their own (the post stack's quads, the
// garage) and the dome itself, at the far plane, are the only exceptions.)
describe('the rule the late draws rest on', () => {
  type Mat = { depthTest: boolean; depthWrite: boolean; transparent: boolean };
  type Meshy = { material: Mat };

  it('depth-tests every late draw; the ranges, the sea and the flanks write depth, and the dome draws at the far plane', () => {
    const sky = new Sky(5) as unknown as { dome: Meshy; massif: { mesh: Meshy } };
    const g = new GullhavenWorld(null, makeSeaUniforms()) as unknown as { seaMesh: Meshy };
    const m = MOUNTAINS.find((q) => q.id === 'oldrun') ?? MOUNTAINS[0];
    const course = courseFor(m.seed);
    const mg = new Midground(course, getPalette(course.biome, Mood.None), 'high', 110) as unknown as { shoulder: Meshy };
    for (const [name, mesh] of [['dome', sky.dome], ['ranges', sky.massif.mesh], ['sea', g.seaMesh], ['flanks', mg.shoulder]] as const) {
      expect(mesh.material.depthTest, name).toBe(true);
      expect(mesh.material.transparent, name).toBe(false);
      if (name !== 'dome') expect(mesh.material.depthWrite, name).toBe(true);
    }
  });

  it('a ghost material, which several things blend additively, is a transparent one', () => {
    expect(makeGhostMaterial(new Color('#8FF3E4')).transparent).toBe(true);
  });

  it('finds no opaque material in the world that leaves depth unwritten or untested, or blends', () => {
    // (Each material made with an options object that skips depth or blends must say `transparent: true` in it; each
    // blending or depth flag set after the fact must be on a material made transparent, a ghost material or one whose
    // options say so. Files drawn in their own scenes are left out; the dome is named.)
    const own = /^src\/render\/(post\.ts|postfx\/|garagescene\.ts|portrait\.ts)/;
    const allowed = new Set(['src/render/sky.ts:domeMat']);
    const files: string[] = [];
    const walk = (d: string): void => {
      for (const f of readdirSync(d)) {
        const p = `${d}/${f}`;
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.ts')) files.push(p);
      }
    };
    walk('src/render');
    const opts = /depthWrite:\s*false|depthTest:\s*false|blending:\s*(?:THREE\.)?(?:Additive|Custom|Multiply|Subtractive)Blending/g;
    const later = /(\w+(?:\.\w+)*)\.(?:depthWrite|depthTest)\s*=\s*false|(\w+(?:\.\w+)*)\.blending\s*=\s*[^;]*(?:Additive|Custom|Multiply|Subtractive)Blending/g;
    const bad: string[] = [];
    let seen = 0;
    for (const f of files) {
      if (own.test(f)) continue;
      const s = readFileSync(f, 'utf8');
      let m: RegExpExecArray | null;
      while ((m = opts.exec(s))) {
        seen++;
        let i = m.index;
        for (let d = 0; i >= 0; i--) {
          if (s[i] === '}') d++;
          else if (s[i] === '{' && d-- === 0) break;
        }
        let j = m.index;
        for (let d = 0; j < s.length; j++) {
          if (s[j] === '{') d++;
          else if (s[j] === '}' && d-- === 0) break;
        }
        const name = /(\w+)\s*=\s*new \w+\(\s*$/.exec(s.slice(Math.max(0, i - 80), i))?.[1] ?? '?';
        if (allowed.has(`${f}:${name}`)) continue;
        if (!/transparent:\s*true\b/.test(s.slice(i, j + 1))) bad.push(`${f}:${s.slice(0, m.index).split('\n').length} ${m[0]}`);
      }
      while ((m = later.exec(s))) {
        seen++;
        const v = (m[1] ?? m[2]).split('.').pop() ?? '';
        const before = s.slice(0, m.index);
        const made = new RegExp(`\\b${v}\\s*=\\s*(makeGhostMaterial\\(|new \\w+Material\\(\\{[^]{0,1500}?transparent:\\s*true)`).test(before);
        const set = new RegExp(`\\b${v}\\.transparent\\s*=\\s*true`).test(before);
        if (!made && !set) bad.push(`${f}:${s.slice(0, m.index).split('\n').length} ${m[0]}`);
      }
    }
    expect(seen).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
});
