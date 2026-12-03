import { describe, expect, it } from 'vitest';
import { BoxGeometry, Color, InstancedMesh, Mesh, MeshBasicMaterial, ShaderMaterial } from 'three';
import { KindTwins, kindOf, twinUniforms } from '../src/render/kindtwins';

// Round 11 (the perf2 lane): one shader material drawn by two kinds of mesh is given a twin for the second kind, so
// three never finds its program again at each change of kind; the twin shares its uniforms and defines.

describe('a material for each kind of mesh (round 11, perf2)', () => {
  it('tells an instanced mesh from a plain one, and one with an instance colour from one without', () => {
    const m = new ShaderMaterial();
    const plain = new Mesh(new BoxGeometry(), m);
    const inst = new InstancedMesh(new BoxGeometry(), m, 4);
    expect(kindOf(plain, m)).toBe(0);
    expect(kindOf(inst, m)).toBe(1);
    inst.setColorAt(0, new Color());
    expect(kindOf(inst, m)).toBe(3);
  });

  it('keeps the material for the kind that drew it first and gives the second kind a twin sharing its uniforms', () => {
    const k = new KindTwins();
    const m = new ShaderMaterial({ uniforms: { uX: { value: 1 } }, defines: { A: 1 } });
    const inst = new InstancedMesh(new BoxGeometry(), m, 4);
    const plain = new Mesh(new BoxGeometry(), m);
    expect(k.own(inst, m)).toBe(m);
    const t = k.own(plain, m) as ShaderMaterial;
    expect(t).not.toBe(m);
    expect(plain.material).toBe(t);
    expect(t.uniforms.uX).toBe(m.uniforms.uX);
    expect(t.defines).toBe(m.defines);
    // (The same twin for the same kind, frame after frame; the twin is its own kind's own.)
    const plain2 = new Mesh(new BoxGeometry(), m);
    expect(k.own(plain2, m)).toBe(t);
    expect(k.own(plain, t)).toBe(t);
    expect(k.made).toBe(1);
  });

  it('remakes the twin with its material, and leaves a material that is not a shader material alone', () => {
    const k = new KindTwins();
    const m = new ShaderMaterial();
    k.own(new InstancedMesh(new BoxGeometry(), m, 2), m);
    const plain = new Mesh(new BoxGeometry(), m);
    const t = k.own(plain, m);
    const v = t.version;
    m.needsUpdate = true;
    k.own(plain, t);
    expect(t.version).toBe(v + 1);
    const basic = new MeshBasicMaterial();
    k.own(new InstancedMesh(new BoxGeometry(), basic, 2), basic);
    const p2 = new Mesh(new BoxGeometry(), basic);
    expect(k.own(p2, basic)).toBe(basic);
  });

  it('gives a twin its own entries for the lights three wires, and shares every other', () => {
    const src = { uX: { value: 1 }, directionalLights: { value: [] as unknown[] }, directionalLightShadows: { value: [] as unknown[] } };
    const u = twinUniforms(src);
    expect(u.uX).toBe(src.uX);
    expect(u.directionalLights).not.toBe(src.directionalLights);
    expect(u.directionalLights.value).toBe(src.directionalLights.value);
    u.directionalLightShadows.value = [];
    expect(src.directionalLightShadows.value).not.toBe(u.directionalLightShadows.value);
  });
});
