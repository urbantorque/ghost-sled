import { describe, expect, it } from 'vitest';
import { Color, type Mesh } from 'three';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { StageDress, dressColours, stageDress } from '../src/render/stagedress';
import { FRONT } from '../src/sim/gablefall';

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

  it('gives each stage a form or colours of its own, different from the stage before', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      const d = stageDress(c.biome);
      for (let i = 1; i < 3; i++) {
        const a = d[i - 1];
        const b = d[i];
        expect(a.kind !== b.kind || a.a !== b.a, `${m.name} ${i}`).toBe(true);
      }
    }
  });

  it('stands down every stage of all eight, one mesh a stage, drawn only near it', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      const sd = new StageDress();
      sd.setCourse(c);
      // (Round 11, the smooth3 lane: the start's stage at once, the others on idle time or once in reach.)
      expect(sd.root.children.length, m.name).toBe(1);
      sd.dressAll();
      const meshes = sd.root.children as Mesh[];
      expect(meshes.length, m.name).toBe(c.stages.length);
      for (const mesh of meshes) expect(mesh.geometry.getAttribute('position').count, m.name).toBeGreaterThan(600);
      sd.update(c.stages[1].z0 + 100);
      expect(meshes.map((x) => x.visible), m.name).toEqual([false, true, false]);
      sd.update(c.stages[1].z0 - 50);
      expect(meshes.map((x) => x.visible), m.name).toEqual([true, true, false]);
      sd.dispose();
    }
  });

  it('dresses a stage not dressed yet on the frame it comes in reach, as it would have been at once', () => {
    for (const m of MOUNTAINS.slice(0, 3)) {
      const c = courseFor(m.seed);
      const all = new StageDress();
      all.setCourse(c);
      all.dressAll();
      const lazy = new StageDress();
      lazy.setCourse(c);
      lazy.update(c.stages[2].z0 + 100);
      expect(lazy.root.children.length, m.name).toBe(2);
      const want = (all.root.children as Mesh[])[2].geometry.getAttribute('position').array;
      const got = (lazy.root.children as Mesh[])[1].geometry.getAttribute('position').array;
      expect(Array.from(got)).toEqual(Array.from(want));
      expect((lazy.root.children as Mesh[]).map((x) => x.visible)).toEqual([false, true]);
      all.dispose();
      lazy.dispose();
    }
  });

  it('hangs Gablefall’s flags clear of a rider’s head in the street', () => {
    const m = MOUNTAINS.find((q) => courseFor(q.seed).biome === 'gablefall')!;
    const c = courseFor(m.seed);
    const sd = new StageDress();
    sd.setCourse(c);
    sd.dressAll();
    let n = 0;
    for (const mesh of sd.root.children as Mesh[]) {
      const p = mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const y = p.getY(i);
        const z = -p.getZ(i);
        if (Math.abs(x - c.centerX(z)) < FRONT - 0.7) {
          n++;
          expect(y - c.baseY(z), `at ${z.toFixed(0)}`).toBeGreaterThan(2.6);
        }
      }
    }
    expect(n).toBeGreaterThan(100);
    sd.dispose();
  });
});
