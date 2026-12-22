import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Color, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferAttribute, type ShaderMaterial } from 'three';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { FIRST_GATE_Z, laneX } from '../src/sim/charms';
import { BURST_S, CharmGates, archSlots, archState, charmGateGeometry, gateMaterial } from '../src/render/charmgates';
import { archFamily, FAMILY_INDEX } from '../src/render/charmglyphs';

// Round 12, f4 (notes/r12-f4.md): the arches' per-instance data reaches the shader as uniform arrays read by
// gl_InstanceID. Until then charmgates.ts sent its four instanced buffers again every frame an arch stood, and on this
// laptop a buffer sent and read by a draw in the same frame cost the GPU frame query 0.6 to 2.4 ms at Low: with the same
// arches drawn and nothing sent, nothing. These hold the shader to its slots, the slots to what the buffers held, and
// the draw to sending no buffer while it stands.

const lanternfall = MOUNTAINS.find((m) => m.id === 'lanternfall')!;
const c = courseFor(lanternfall.seed);
const RUN2 = FIRST_GATE_Z.lanternfall;
const gate = (z: number, index: number) => ({ index, z, x: c.safeX(z), offers: [0, 1, 2] as [number, number, number], lane: -1, pick: -1 });
const gates = () => [RUN2, ...c.charmGateZs.slice(1, 3)].map(gate);
/** Three gates 150 m apart, so all three stand at once and fill nine slots. */
const near = () => [RUN2, RUN2 + 150, RUN2 + 300].map(gate);
const SLOTS = 10;

/** What the slots should hold for a gate's lane, as its instanced buffers held it. */
function wanted(g: ReturnType<typeof gate>, lane: number, next: boolean, rz: number) {
  const slope = (c.safeX(g.z + 4) - c.safeX(g.z - 4)) / 8;
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(-slope, 1));
  const x = laneX(g.x, lane);
  const at = new Vector3(x, c.ground(x, g.z), -g.z);
  const a = archState(g, lane, next, rz, 0)!;
  const id = g.offers[lane];
  return {
    at,
    m: new Matrix4().compose(at, q, new Vector3(1, 1, 1)).toArray().map((v) => Math.fround(v)),
    // (DECISIONS 504: an arch's look, never its neighbour's: charmglyphs.ts archFamily.)
    inst: [FAMILY_INDEX[archFamily(g.offers, lane)], id, a.next],
    seed: ((g.index * 0.618 + lane * 0.29) % 1 + 1) % 1,
    state: [a.burst, a.gutter, a.alpha, lane - 1].map((v) => Math.fround(v)),
  };
}

function expectSlot(cg: CharmGates, k: number, w: ReturnType<typeof wanted>): void {
  expect([...cg.slots.m.subarray(k * 16, k * 16 + 16)], `slot ${k}`).toEqual(w.m);
  expect([...cg.slots.inst.subarray(k * 4, k * 4 + 3)], `slot ${k}`).toEqual(w.inst);
  expect(cg.slots.inst[k * 4 + 3]).toBeCloseTo(w.seed, 6);
  expect([...cg.slots.state.subarray(k * 4, k * 4 + 4)], `slot ${k}`).toEqual(w.state);
  expect([...cg.slots.tint.subarray(k * 3, k * 3 + 3)], `slot ${k}`).toEqual([1, 1, 1]);
}

/** The arches as the game builds them (charmgates.ts join), without a renderer: the real geometry, material and mesh. */
function built(): { cg: CharmGates; mesh: InstancedMesh; mat: ShaderMaterial; bufs: () => BufferAttribute[] } {
  const cg = new CharmGates();
  const geo = charmGateGeometry();
  const mat = gateMaterial(cg.slots);
  const mesh = new InstancedMesh(geo, mat, SLOTS);
  mesh.count = 0;
  Object.assign(cg as unknown as Record<string, unknown>, { stage: 'in', mesh, mat });
  cg.setCourse(c);
  return { cg, mesh, mat, bufs: () => [mesh.instanceMatrix, ...Object.values(geo.attributes), ...(geo.index ? [geo.index] : [])] as BufferAttribute[] };
}

describe("the arches' slots", () => {
  it('the shader reads each arch from its slot by gl_InstanceID, and no instanced attribute: the uniforms are the slots themselves, one a drawn arch', () => {
    const slots = archSlots();
    const mat = gateMaterial(slots);
    const vs = mat.vertexShader;
    expect(vs.match(/^\s*attribute\s+\w+\s+\w+;/gm)!.map((l) => l.trim())).toEqual(['attribute vec3 aOff;', 'attribute vec4 aInfo;']);
    expect(vs).not.toMatch(/instanceMatrix/);
    for (const [u, type] of [['uSlotM', 'mat4'], ['uSlotInst', 'vec4'], ['uSlotState', 'vec4'], ['uSlotTint', 'vec3']]) {
      expect(vs).toContain(`uniform ${type} ${u}[${SLOTS}];`);
      expect(vs).toContain(`${u}[gl_InstanceID]`);
    }
    expect(mat.uniforms.uSlotM.value).toBe(slots.m);
    expect(mat.uniforms.uSlotInst.value).toBe(slots.inst);
    expect(mat.uniforms.uSlotState.value).toBe(slots.state);
    expect(mat.uniforms.uSlotTint.value).toBe(slots.tint);
    expect([slots.m.length, slots.inst.length, slots.state.length, slots.tint.length]).toEqual([SLOTS * 16, SLOTS * 4, SLOTS * 4, SLOTS * 3]);
  });

  it("each drawn arch's slot holds what its instanced buffers held: its place, family, glyph, next, seed, state and tint", () => {
    const { cg, mesh, mat } = built();
    const gs = gates();
    const rz = 300;
    cg.update(1 / 60, gs, rz, false);
    expect(mesh.count).toBe(3);
    // (And the material says its uniforms are to go with its next draw.)
    expect(mat.uniformsNeedUpdate).toBe(true);
    const g = gs[0];
    const slope = (c.safeX(g.z + 4) - c.safeX(g.z - 4)) / 8;
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(-slope, 1));
    for (let lane = 0; lane < 3; lane++) {
      const x = laneX(g.x, lane);
      const want = new Matrix4().compose(new Vector3(x, c.ground(x, g.z), -g.z), q, new Vector3(1, 1, 1)).toArray();
      expect([...cg.slots.m.subarray(lane * 16, lane * 16 + 16)]).toEqual(want.map((v) => Math.fround(v)));
      const a = archState(g, lane, true, rz, 0)!;
      const id = g.offers[lane];
      expect([...cg.slots.inst.subarray(lane * 4, lane * 4 + 3)]).toEqual([FAMILY_INDEX[archFamily(g.offers, lane)], id, a.next]);
      expect(cg.slots.inst[lane * 4 + 3]).toBeCloseTo(((g.index * 0.618 + lane * 0.29) % 1 + 1) % 1, 6);
      expect([...cg.slots.state.subarray(lane * 4, lane * 4 + 4)]).toEqual([a.burst, a.gutter, a.alpha, lane - 1]);
      expect([...cg.slots.tint.subarray(lane * 3, lane * 3 + 3)]).toEqual([1, 1, 1]);
    }
    // A showdown's marker takes the next slot, with the rival's colour.
    cg.showdown(RUN2 + 150, new Color(0.25, 0.5, 0.75));
    cg.update(1 / 60, gs, rz, false);
    expect(mesh.count).toBe(4);
    expect(cg.slots.inst[3 * 4]).toBe(3);
    expect([...cg.slots.tint.subarray(9, 12)]).toEqual([0.25, 0.5, 0.75]);
  });

  it("with three gates standing, all nine arches' slots hold what their buffers held, the first gate's next, and a marker the tenth", () => {
    const { cg, mesh } = built();
    const gs = near();
    const rz = RUN2 - 100; // (the gates 100, 250 and 400 m ahead: all three in reach)
    cg.update(1 / 60, gs, rz, false);
    expect(mesh.count).toBe(9);
    for (let k = 0; k < 3; k++) for (let lane = 0; lane < 3; lane++) expectSlot(cg, k * 3 + lane, wanted(gs[k], lane, k === 0, rz));
    // (The first gate's arches are the next to ride through; the other two gates' are not.)
    expect([0, 1, 2].map((s) => cg.slots.inst[s * 4 + 2])).toEqual([1, 1, 1]);
    expect([3, 4, 5, 6, 7, 8].map((s) => cg.slots.inst[s * 4 + 2])).toEqual([0, 0, 0, 0, 0, 0]);
    cg.showdown(RUN2 + 200, new Color(0.25, 0.5, 0.75));
    cg.update(1 / 60, gs, rz, false);
    expect(mesh.count).toBe(10);
    for (let k = 0; k < 3; k++) for (let lane = 0; lane < 3; lane++) expectSlot(cg, k * 3 + lane, wanted(gs[k], lane, k === 0, rz));
    expect(cg.slots.inst[9 * 4]).toBe(3);
    expect([...cg.slots.tint.subarray(27, 30)]).toEqual([0.25, 0.5, 0.75]);
  });

  it("the mesh's bounding sphere stands round the arches drawn and follows the gates, so they sort by where they stand", () => {
    const { cg, mesh } = built();
    const gs = near();
    const round = (rz: number, drawn: Array<[number, number]>) => {
      cg.update(1 / 60, gs, rz, false);
      const pts = drawn.map(([k, lane]) => wanted(gs[k], lane, k === 0, rz).at);
      const lo = pts.reduce((a, p) => a.min(p), pts[0].clone());
      const hi = pts.reduce((a, p) => a.max(p), pts[0].clone());
      const bs = mesh.boundingSphere!;
      expect(bs.center.x).toBeCloseTo((lo.x + hi.x) / 2, 4);
      expect(bs.center.y).toBeCloseTo((lo.y + hi.y) / 2, 4);
      expect(bs.center.z).toBeCloseTo((lo.z + hi.z) / 2, 4);
      for (const p of pts) expect(bs.center.distanceTo(p)).toBeLessThan(bs.radius);
      return bs.center.z;
    };
    const all = (ks: number[]) => ks.flatMap((k) => [0, 1, 2].map((lane) => [k, lane] as [number, number]));
    // The first gate alone in reach (the others 510 and 660 m on): the sphere at it, not at the course's start.
    expect(round(RUN2 - 360, all([0]))).toBeCloseTo(-RUN2, 0);
    // All three in reach: the middle of the three.
    expect(round(RUN2 - 100, all([0, 1, 2]))).toBeCloseTo(-(RUN2 + 150), 0);
    // Past the first (30 m behind, gone): the middle of the other two.
    expect(round(RUN2 + 30, all([1, 2]))).toBeCloseTo(-(RUN2 + 225), 0);
    // A showdown's marker is in it too: from the second gate (RUN2 + 150) to the marker (RUN2 + 600).
    cg.showdown(RUN2 + 600, new Color('#ff0000'));
    cg.update(1 / 60, gs, RUN2 + 30, false);
    expect(mesh.boundingSphere!.center.z).toBeCloseTo(-(RUN2 + 375), 0);
    const xm = c.safeX(RUN2 + 600);
    expect(mesh.boundingSphere!.center.distanceTo(new Vector3(xm, c.ground(xm, RUN2 + 600), -(RUN2 + 600)))).toBeLessThan(mesh.boundingSphere!.radius);
  });

  it('no buffer is marked to be sent while the arches stand: held, fading in, taken and bursting, guttering, with a marker, and gone', () => {
    const { cg, mesh, bufs } = built();
    const gs = gates();
    const seen: string[] = [];
    const step = (rz: number, n = 1) => {
      for (let i = 0; i < n; i++) cg.update(1 / 60, gs, rz, false);
      seen.push(`${rz}:${mesh.count}:${cg.slots.state[2].toFixed(2)}`);
      for (const b of bufs()) expect(b.version, `${rz} m`).toBe(0);
    };
    step(RUN2 - 450); // fading in
    step(RUN2 - 420);
    step(RUN2 - 275, 30); // held still
    step(RUN2 - 45);
    gs[0].lane = 1; // taken in the middle: it bursts, the others gutter
    step(RUN2 + 1, 10);
    step(RUN2 + 1, Math.ceil((BURST_S * 60) / 2));
    cg.showdown(RUN2 + 150, new Color('#ff0000'));
    step(RUN2 + 10, 90);
    expect(cg.slots.inst[0]).toBe(3); // (the gate's arches gone, the marker in the first slot)
    cg.showdownEnd(new Color('#00ff00'), true);
    step(RUN2 + 30, 120); // its burst over: nothing drawn
    expect(mesh.visible).toBe(false);
    expect(seen).toEqual([`${RUN2 - 450}:3:0.17`, `${RUN2 - 420}:3:0.67`, `${RUN2 - 275}:3:1.00`, `${RUN2 - 45}:3:1.00`, `${RUN2 + 1}:3:1.00`, `${RUN2 + 1}:3:1.00`, `${RUN2 + 10}:1:1.00`, `${RUN2 + 30}:0:1.00`]);
  });

  it("charmgates.ts marks nothing to be sent but the glyph atlas, when a mirrored run draws it again", () => {
    const src = readFileSync(new URL('../src/render/charmgates.ts', import.meta.url), 'utf8');
    expect(src.match(/\.needsUpdate = true/g)).toHaveLength(1);
    expect(src).toMatch(/tex\.needsUpdate = true;/);
    expect(src).not.toMatch(/setMatrixAt|InstancedBufferAttribute|DynamicDrawUsage/);
  });
});
