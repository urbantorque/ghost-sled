import { describe, expect, it } from 'vitest';
import { BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial } from 'three';
import { courseFor, type Course } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { FIRST_GATE_Z, START_GATE_Z, laneX } from '../src/sim/charms';
import { CharmGates, DRAW_AHEAD, DRAW_BEHIND, FOOT, GATE_ORDER, NO_CUT, OVER_SEA_ORDER, SHEET_SHOWS_M, UNDER_SEA_ORDER, archDraw, archHi, markerHi, seaSheet } from '../src/render/charmgates';
import { SHEET_FADE_M, SHEET_FLOOR, SHEET_ORDER, SHEET_R, cloudSeaTop } from '../src/render/lanternworld';

// Round 12, f3, the follow-up (notes/r12-f3.md, "The arches and the Cloud Sea"): Lanternfall's Cloud Sea sheet and the
// charm gates' arches are both see-through and write no depth, so their draw order decides which covers the other. The
// sheet, laid under the lens, sorted nearer and was drawn over the arches; a first gate at 575 m stood over gates no one
// could see. While the sheet can be drawn, arches standing above its top are drawn straight after it and arches inside
// or under it straight before it. (The critics' recheck2 d3: on Low the one sheet is the floor, 15.6 m under the top, and
// the arches go by it; what stands across the top, an arch half in the sea or a showdown marker's light, is drawn after
// the sheet and cut at its top.)

const lanternfall = MOUNTAINS.find((m) => m.id === 'lanternfall')!;
const c = courseFor(lanternfall.seed);
const sea = seaSheet(c)!;
/** The lowest arch foot of a gate at z (three.js y), as charmgates.ts update reads it. */
const footOf = (course: Course, z: number): number => Math.min(...[0, 1, 2].map((l) => course.ground(laneX(course.safeX(z), l), z) + FOOT));
/** A run's gates: the course's three, the first where the run puts it. */
const gatesAt = (z0: number): number[] => [z0, ...c.charmGateZs.slice(1, 3)];
/** The window's run 2's first gate on Lanternfall, from charms.ts's own table. */
const RUN2 = FIRST_GATE_Z.lanternfall;
/** The draw of what stands from `lo` to `hi`, seen from far over the sheet on High (or on Low). */
const drawOf = (rz: number, lo: number, hi: number, low = false) => archDraw(sea, rz, Infinity, low, lo, hi);

describe("the arches and Lanternfall's Cloud Sea", () => {
  it("the sheet the arches are drawn against is lanternworld's own: its top, where it is gone, and its order", () => {
    expect(sea).toEqual({ top: cloudSeaTop(c), floor: cloudSeaTop(c) - SHEET_FLOOR * SHEET_R, gone: c.cloud!.z0 + SHEET_FADE_M });
    expect(sea.top).toBeCloseTo(-234.9, 1);
    expect(sea.top - sea.floor).toBeCloseTo(15.6, 1);
    expect(sea.gone).toBeCloseTo(655.2, 1);
    for (const m of MOUNTAINS.filter((d) => d.id !== 'lanternfall' && d.id !== 'daily')) expect(seaSheet(courseFor(m.seed))).toBeNull();
    // Everywhere else the arches keep 2, the sheet's own order; either side of it they stay clear of lanternworld's
    // other layers (the cloud's banks at 3, the valley at 4, the pools at 5, the sprites at 7) and of everything at 1.
    expect(GATE_ORDER).toBe(SHEET_ORDER);
    expect(UNDER_SEA_ORDER).toBeGreaterThan(1);
    expect(UNDER_SEA_ORDER).toBeLessThan(SHEET_ORDER);
    expect(OVER_SEA_ORDER).toBeGreaterThan(SHEET_ORDER);
    expect(OVER_SEA_ORDER).toBeLessThan(3);
  });

  it('an arch above the top is drawn after the sheet, one under it before, one across it after and cut at the top; once the sheet is gone, off Lanternfall or with nothing drawn, 2', () => {
    const over = { order: OVER_SEA_ORDER, cut: NO_CUT };
    expect(drawOf(300, sea.top + 1, sea.top + 8)).toEqual(over);
    expect(drawOf(300, sea.top, sea.top + 8)).toEqual(over);
    expect(drawOf(300, sea.top - 9, sea.top - 1)).toEqual({ order: UNDER_SEA_ORDER, cut: NO_CUT });
    expect(drawOf(300, sea.top - 4, sea.top + 4)).toEqual({ order: OVER_SEA_ORDER, cut: sea.top });
    // (The cut only while the lens is over the sheet, where lanternworld.ts draws it.)
    expect(archDraw(sea, 300, sea.top + SHEET_SHOWS_M, false, sea.top - 4, sea.top + 4)).toEqual({ order: OVER_SEA_ORDER, cut: NO_CUT });
    expect(archDraw(sea, 300, sea.top + 30, false, sea.top - 4, sea.top + 4)).toEqual({ order: OVER_SEA_ORDER, cut: sea.top });
    // On Low the one sheet is the floor: what stands between it and the top is over it, and is cut at the floor.
    expect(drawOf(300, sea.top - 9, sea.top - 1, true)).toEqual(over);
    expect(drawOf(300, sea.floor - 4, sea.floor + 4, true)).toEqual({ order: OVER_SEA_ORDER, cut: sea.floor });
    expect(drawOf(300, sea.floor - 9, sea.floor - 1, true)).toEqual({ order: UNDER_SEA_ORDER, cut: NO_CUT });
    expect(drawOf(sea.gone, sea.top - 4, sea.top + 4)).toEqual({ order: GATE_ORDER, cut: NO_CUT });
    expect(drawOf(300, Infinity, -Infinity)).toEqual({ order: GATE_ORDER, cut: NO_CUT });
    expect(archDraw(null, 300, Infinity, false, 0, 8)).toEqual({ order: GATE_ORDER, cut: NO_CUT });
  });

  it("each Lanternfall gate against the sheet: the first (110 m, or 575 m from the window's run 2) stands over it and is drawn after it; 1,550 and 3,050 m stand under it and are never in reach while it is drawn", () => {
    expect(RUN2).toBe(575);
    expect(c.charmGateZs.slice(0, 3)).toEqual([START_GATE_Z, 1550, 3050]);
    const over: Record<number, number> = {};
    for (const z of [START_GATE_Z, RUN2, 1550, 3050]) over[z] = Math.round(footOf(c, z) - sea.top);
    expect(over).toEqual({ 110: 180, 575: 48, 1550: -370, 3050: -866 });
    // Round 11 and the window's run 1 ride 110 m; run 2 575 m. Ride every metre while the sheet can be drawn.
    for (const first of [START_GATE_Z, RUN2]) {
      const reach: Record<number, [number, number]> = {};
      for (let rz = 0; rz < sea.gone; rz++) {
        const near = gatesAt(first).filter((z) => z - rz <= DRAW_AHEAD && z - rz >= -DRAW_BEHIND);
        for (const z of near) reach[z] = [reach[z]?.[0] ?? rz, rz];
        if (!near.length) continue;
        const lo = Math.min(...near.map((z) => footOf(c, z)));
        const hi = Math.max(...near.map((z) => archHi(footOf(c, z) - FOOT)));
        for (const low of [false, true]) expect(drawOf(rz, lo, hi, low)).toEqual({ order: OVER_SEA_ORDER, cut: NO_CUT });
      }
      expect(reach).toEqual(first === START_GATE_Z ? { 110: [0, 135] } : { 575: [115, 600] });
    }
  });

  // The draw itself: a CharmGates with a stand-in mesh (no renderer), fed the run's gates frame by frame.
  const drawFor = (course: Course) => {
    const cg = new CharmGates() as unknown as Record<string, unknown> & CharmGates;
    const n = 10;
    Object.assign(cg, {
      stage: 'in',
      mesh: new InstancedMesh(new BufferGeometry(), new MeshBasicMaterial(), n),
      mat: { uniforms: { uCalm: { value: 0 }, uDeep: { value: 0 }, uClipY: { value: NO_CUT }, uLow: { value: 0 } } },
      inst: new InstancedBufferAttribute(new Float32Array(n * 4), 4),
      state: new InstancedBufferAttribute(new Float32Array(n * 4), 4),
      tint: new InstancedBufferAttribute(new Float32Array(n * 3), 3),
    });
    cg.setCourse(course);
    return cg;
  };
  const offered = (zs: number[], x: (z: number) => number) => zs.map((z, index) => ({ index, z, x: x(z), offers: [0, 1, 2] as [number, number, number], lane: -1, pick: -1 }));

  it("the draw goes after the sheet on the run to 575 m and to 110 m, back to 2 past the dive, and 2 on every other mountain; a showdown's marker rising out of the sea is drawn with the arches, cut at the sea's top", () => {
    for (const [first, rz] of [[RUN2, 300], [START_GATE_Z, 40]] as const) {
      const cg = drawFor(c);
      cg.update(1 / 60, offered(gatesAt(first), (z) => c.safeX(z)), rz, false);
      expect([cg.mesh!.renderOrder, cg.mesh!.count]).toEqual([OVER_SEA_ORDER, 3]);
    }
    const cg = drawFor(c);
    cg.update(1 / 60, offered(gatesAt(RUN2), (z) => c.safeX(z)), 1200, false);
    expect([cg.mesh!.renderOrder, cg.mesh!.count]).toEqual([GATE_ORDER, 3]);
    const cut = () => (cg as unknown as { mat: { uniforms: { uClipY: { value: number } } } }).mat.uniforms.uClipY.value;
    expect(cut()).toBe(NO_CUT);
    // A showdown started at 420 m puts its marker at 720 m, its foot 39 m under the sheet's top and its light 10 m over.
    cg.setCourse(c);
    cg.showdown(720, new Color('#ff0000'));
    expect(Math.round(c.ground(c.safeX(720), 720) + FOOT - sea.top)).toBe(-39);
    expect(Math.round(markerHi(c.ground(c.safeX(720), 720)) - sea.top)).toBe(10);
    cg.update(1 / 60, offered(gatesAt(RUN2), (z) => c.safeX(z)), 420, false);
    expect([cg.mesh!.renderOrder, cg.mesh!.count, cut()]).toEqual([OVER_SEA_ORDER, 4, sea.top]);
    // Low: the same, cut at its one sheet.
    cg.setLow(true);
    cg.update(1 / 60, offered(gatesAt(RUN2), (z) => c.safeX(z)), 420, false);
    expect([cg.mesh!.renderOrder, cg.mesh!.count, cut()]).toEqual([OVER_SEA_ORDER, 4, sea.floor]);
    cg.setLow(false);
    // Past the dive the sheet is gone and the marker stands whole.
    cg.update(1 / 60, offered(gatesAt(RUN2), (z) => c.safeX(z)), 700, false);
    expect([cg.mesh!.renderOrder, cg.mesh!.count, cut()]).toEqual([GATE_ORDER, 1, NO_CUT]);
    for (const m of MOUNTAINS.filter((d) => d.id !== 'lanternfall' && d.id !== 'daily')) {
      const o = courseFor(m.seed);
      const g = drawFor(o);
      g.update(1 / 60, offered([START_GATE_Z, ...o.charmGateZs.slice(1, 3)], (z) => o.safeX(z)), 40, false);
      expect([m.id, g.mesh!.renderOrder, g.mesh!.count]).toEqual([m.id, GATE_ORDER, 3]);
    }
  });
});
