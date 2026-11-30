import { describe, expect, it } from 'vitest';
import { Color, type Mesh } from 'three';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { StageDress, dressColours, stageDress } from '../src/render/stagedress';

// Round 11, the course1 lane (notes/r11-course1.md, C1 and C2): each stage of the five dressed down its banks as its
// own place, a form and colours of its own, so the line is where the place changes.

describe('the stages’ own dressing', () => {
  it('borrows no locked colour role, and its poles are pale (never a dark hazard)', () => {
    const locked = ['#FF4D2E', '#FFD34D', '#8FF3E4', '#FF5A7A', '#FFE08A', '#FF8A5C'].map((h) => new Color(h));
    const hsl = { h: 0, s: 0, l: 0 };
    const { poles, cloth } = dressColours();
    for (const hex of [...poles, ...cloth]) {
      const c = new Color(hex);
      for (const l of locked) expect(Math.hypot(c.r - l.r, c.g - l.g, c.b - l.b), hex).toBeGreaterThan(0.3);
    }
    for (const hex of poles) {
      new Color(hex).getHSL(hsl);
      expect(hsl.l, hex).toBeGreaterThan(0.25);
    }
  });

  it('gives each of the five’s stages a form or colours of its own, different from the stage before', () => {
    for (const m of MOUNTAINS.slice(0, 5)) {
      const c = courseFor(m.seed);
      const d = stageDress(c.biome);
      expect(d, m.name).not.toBeNull();
      for (let i = 1; i < 3; i++) {
        const a = d![i - 1];
        const b = d![i];
        expect(a.kind !== b.kind || a.a !== b.a, `${m.name} ${i}`).toBe(true);
      }
    }
  });

  it('stands down every stage of the five, one mesh a stage, drawn only near it', () => {
    for (const m of MOUNTAINS.slice(0, 5)) {
      const c = courseFor(m.seed);
      const sd = new StageDress();
      sd.setCourse(c);
      const meshes = sd.root.children as Mesh[];
      expect(meshes.length, m.name).toBe(c.stages.length);
      for (const mesh of meshes) expect(mesh.geometry.getAttribute('position').count, m.name).toBeGreaterThan(1000);
      sd.update(c.stages[1].z0 + 100);
      expect(meshes.map((x) => x.visible), m.name).toEqual([false, true, false]);
      sd.update(c.stages[1].z0 - 50);
      expect(meshes.map((x) => x.visible), m.name).toEqual([true, true, false]);
      sd.dispose();
    }
  });

  it('leaves the three new mountains to their own worlds', () => {
    for (const m of MOUNTAINS.slice(5)) expect(stageDress(courseFor(m.seed).biome), m.name).toBeNull();
  });
});
