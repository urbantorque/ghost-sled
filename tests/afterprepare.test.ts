import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, BoxGeometry, ShaderMaterial, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { AFTER_LAYER, AfterDraw, HERO_LAYER } from '../src/render/postfx/after';

// Round 11 (the perf2 lane): what is put on the reconstruction's after and hero layers waits there until its programs
// for that pass (no lights) are compiled and linked, so no frame draws it first and waits on the driver.

/** A renderer that compiles a program a material, ready once `ready` says so, and counts what was asked. */
function fakeRenderer() {
  const programs = new Map<unknown, { ready: boolean; used: number; isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown }>();
  const masks: number[] = [];
  const r = {
    compiled: 0,
    target: null as unknown,
    getRenderTarget: () => r.target,
    setRenderTarget: (t: unknown) => (r.target = t),
    compile(o: Mesh, cam: PerspectiveCamera) {
      r.compiled++;
      masks.push(cam.layers.mask);
      const mats = new Set<unknown>();
      o.traverse((x) => {
        const m = (x as Mesh).material;
        if (!m) return;
        mats.add(m);
        if (!programs.has(m)) {
          const p = { ready: false, used: 0, isReady: () => p.ready, getUniforms: () => p.used++, getAttributes: () => 0 };
          programs.set(m, p);
        }
      });
      return mats;
    },
    properties: { get: (m: unknown) => ({ currentProgram: programs.get(m) }) },
  };
  return { r, programs, masks };
}

describe('the after pass waits for its programs (round 11, perf2)', () => {
  it('keeps an adopted mover in the scene until its programs have linked, then moves it, given their first use', () => {
    const { r, programs, masks } = fakeRenderer();
    const after = new AfterDraw();
    const cam = new PerspectiveCamera();
    cam.layers.mask = 0b111;
    after.host = { renderer: r as unknown as WebGLRenderer, scene: new Scene(), camera: cam };
    const mover = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    after.adopt(mover);
    expect(r.compiled).toBe(1);
    // (Compiled as the pass sees it: the after and hero layers alone, so with no lights; the lens put back after.)
    expect(masks[0]).toBe((1 << AFTER_LAYER) | (1 << HERO_LAYER));
    expect(cam.layers.mask).toBe(0b111);
    expect(mover.layers.isEnabled(AFTER_LAYER)).toBe(false);
    after.adopt(mover);
    after.adopt(mover);
    expect(r.compiled).toBe(1);
    expect(mover.layers.isEnabled(AFTER_LAYER)).toBe(false);
    programs.get(mover.material)!.ready = true;
    after.adopt(mover);
    expect(programs.get(mover.material)!.used).toBe(1);
    expect(mover.layers.isEnabled(AFTER_LAYER)).toBe(false);
    after.adopt(mover);
    expect(mover.layers.mask).toBe(1 << AFTER_LAYER);
  });

  it('puts a rider part on the hero layer only once its programs are ready', () => {
    const { r, programs } = fakeRenderer();
    const after = new AfterDraw();
    const cam = new PerspectiveCamera();
    after.host = { renderer: r as unknown as WebGLRenderer, scene: new Scene(), camera: cam };
    const root = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    after.hero(root);
    expect(root.layers.isEnabled(HERO_LAYER)).toBe(false);
    programs.get(root.material)!.ready = true;
    after.hero(root);
    after.hero(root);
    expect(root.layers.isEnabled(HERO_LAYER)).toBe(true);
    expect(root.layers.isEnabled(0)).toBe(true);
  });

  it('moves at once with no host, as before', () => {
    const after = new AfterDraw();
    const mover = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    after.adopt(mover);
    expect(mover.layers.mask).toBe(1 << AFTER_LAYER);
  });
  it('draws the rider parts with a twin of each material that shares its uniforms, and gives the material back', () => {
    const { r, programs } = fakeRenderer();
    const seen: unknown[] = [];
    const rr = Object.assign(r, { autoClear: true, shadowMap: { autoUpdate: true }, render: (sc: Scene) => sc.traverse((o) => (o as Mesh).material && seen.push((o as Mesh).material)) });
    const after = new AfterDraw();
    const cam = new PerspectiveCamera();
    const scene = new Scene();
    after.host = { renderer: rr as unknown as WebGLRenderer, scene, camera: cam };
    const mat = new ShaderMaterial({ uniforms: { uX: { value: 1 } }, defines: { A: 1 } });
    const part = new Mesh(new BoxGeometry(), mat);
    scene.add(part);
    after.hero(part);
    programs.get(mat)!.ready = true;
    after.hero(part);
    after.hero(part);
    after.draw(rr as unknown as WebGLRenderer, scene, cam, new WebGLRenderTarget(1, 1), true);
    const twin = seen[0] as ShaderMaterial;
    expect(twin).not.toBe(mat);
    expect(twin.uniforms.uX).toBe(mat.uniforms.uX);
    expect(twin.defines).toBe(mat.defines);
    expect(part.material).toBe(mat);
    expect(part.parent).toBe(scene);
    // (The same twin next frame; a new one once the material is made again.)
    after.hero(part);
    after.draw(rr as unknown as WebGLRenderer, scene, cam, new WebGLRenderTarget(1, 1), true);
    expect(seen[1]).toBe(twin);
    mat.needsUpdate = true;
    after.hero(part);
    after.draw(rr as unknown as WebGLRenderer, scene, cam, new WebGLRenderTarget(1, 1), true);
    expect(seen[2]).not.toBe(twin);
  });

  it('gives a part listed twice before a draw its own material back, drawn with its twin once', () => {
    const { r, programs } = fakeRenderer();
    const seen: unknown[] = [];
    const rr = Object.assign(r, { autoClear: true, shadowMap: { autoUpdate: true }, render: (sc: Scene) => sc.traverse((o) => (o as Mesh).material && seen.push((o as Mesh).material)) });
    const after = new AfterDraw();
    const cam = new PerspectiveCamera();
    const scene = new Scene();
    after.host = { renderer: rr as unknown as WebGLRenderer, scene, camera: cam };
    const mat = new ShaderMaterial({ uniforms: { uX: { value: 1 } } });
    const part = new Mesh(new BoxGeometry(), mat);
    scene.add(part);
    after.hero(part);
    programs.get(mat)!.ready = true;
    after.hero(part);
    // (Two frames' lists met: the part is listed twice.)
    after.hero(part);
    after.hero(part);
    after.draw(rr as unknown as WebGLRenderer, scene, cam, new WebGLRenderTarget(1, 1), true);
    expect(seen.length).toBe(1);
    expect(seen[0]).not.toBe(mat);
    expect(part.material).toBe(mat);
    // (And the next draw lends the same twin again: no twin of a twin.)
    after.hero(part);
    after.draw(rr as unknown as WebGLRenderer, scene, cam, new WebGLRenderTarget(1, 1), true);
    expect(seen[1]).toBe(seen[0]);
    expect(part.material).toBe(mat);
  });
});
