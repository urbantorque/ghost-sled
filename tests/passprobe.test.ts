import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Object3D, PerspectiveCamera, Scene } from 'three';
import { GpuTimer } from '../src/render/gputimer';
import { PassProbe } from '../src/render/postfx/passprobe';

// Round 12 (the g0 lane): the dev server's per-pass GPU probe (postfx/passprobe.ts). Off, it passes every call through
// and opens no query; on, each frame is cut into consecutive spans read back into that frame's record, the shadow map is
// split out of the scene's span, and the app's own frame query stands down while the probe's gap is open. Its switches
// put each object back as it was.

class FakeGL2 {}
const had = (globalThis as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext;
beforeAll(() => {
  (globalThis as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext = FakeGL2;
});
afterAll(() => {
  (globalThis as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext = had;
});

interface Q {
  id: number;
  avail: boolean;
  ns: number;
}

/** A WebGL2 context with the timer queries only: one open at a time (a second begin throws, as the browser's error). */
function fakeGl() {
  const gl = Object.create(FakeGL2.prototype) as Record<string, unknown>;
  let cur: Q | null = null;
  let n = 0;
  const ended: Q[] = [];
  Object.assign(gl, {
    CURRENT_QUERY: 0x8865,
    QUERY_RESULT: 0x8866,
    QUERY_RESULT_AVAILABLE: 0x8867,
    created: () => n,
    getExtension: (name: string) => (name === 'EXT_disjoint_timer_query_webgl2' ? { TIME_ELAPSED_EXT: 0x88bf, GPU_DISJOINT_EXT: 0x8fbb } : null),
    createQuery: (): Q => ({ id: ++n, avail: false, ns: 0 }),
    beginQuery: (_t: number, q: Q) => {
      if (cur) throw new Error('a query is open');
      q.avail = false;
      cur = q;
    },
    endQuery: () => {
      if (!cur) throw new Error('no query open');
      ended.push(cur);
      cur = null;
    },
    getQuery: () => cur,
    getQueryParameter: (q: Q, p: number) => (p === 0x8867 ? q.avail : q.ns),
    getParameter: () => false,
    isContextLost: () => false,
    /** The GPU has finished everything ended so far, each query taking `ms`. */
    done(ms = 2) {
      for (const q of ended) {
        q.avail = true;
        q.ns = ms * 1e6;
      }
      ended.length = 0;
    },
  });
  return gl as Record<string, unknown> & { done(ms?: number): void; created(): number; getQuery(): Q | null };
}

/** A world as the probe reaches into it: a frame that draws the scene (and in it the shadow map), the bloom, the
 *  composite and the labels, through the same calls the game's do. */
function fakeWorld() {
  const gl = fakeGl();
  const log: string[] = [];
  const scene = new Scene();
  const cam = new PerspectiveCamera();
  const renderer = {
    getContext: () => gl,
    shadowMap: {
      enabled: true,
      autoUpdate: true,
      needsUpdate: false,
      render(lights: unknown[], ..._rest: unknown[]) {
        if (!this.enabled || (!this.autoUpdate && !this.needsUpdate) || lights.length === 0) return;
        log.push('shadow map');
        this.needsUpdate = false;
      },
    },
    renderBufferDirect: () => log.push('draw'),
    sort: null as unknown,
    setOpaqueSort(f: unknown) {
      this.sort = f;
    },
    renderLists: { get: () => ({ transparent: [] }) },
    capabilities: { isWebGL2: true },
    extensions: { has: () => true },
  };
  const timer = { begun: [] as string[], begin(n: string) { this.begun.push(n); }, collect() { this.begun.push('collect'); } };
  const after = {
    drawn: null as unknown,
    draw(_r: unknown, s: unknown, ..._rest: unknown[]) {
      this.drawn = s;
    },
    scan() {},
    adopt() {},
    heroParts: [] as Object3D[],
  };
  const post = {
    enabled: true,
    pipe: { timer, after },
    prefilter: {},
    mips: [],
    ups: [],
    levels: 4,
    outW: 64,
    outH: 32,
    resScale: 1,
    render(s: Scene, c: PerspectiveCamera) {
      this.pipe.timer.begin('scene');
      renderer.shadowMap.render([{}], s, c);
      this.pipe.timer.begin('after');
      this.pipe.after.draw(renderer, s, c, {}, true);
      this.pipe.timer.begin('bloom');
      this.pipe.timer.begin('composite');
      this.pipe.timer.collect();
    },
    renderInset() {},
    sizeAll() {},
    pass() {},
  };
  const dome = new Object3D();
  dome.renderOrder = -10;
  const shoulder = new Object3D();
  const world = {
    renderer,
    post,
    scene,
    sky: { dome, massif: { mesh: new Object3D() } },
    midground: { shoulder },
    gullhaven: null,
    ghosts: { drawLabels: () => log.push('labels') },
    frame() {
      world.post.render(scene, cam);
      world.ghosts.drawLabels();
    },
  };
  return { gl, log, world, timer, after, renderer, dome, scene };
}

describe('the per-pass GPU probe (round 12, g0)', () => {
  it('passes every call through and opens no query while off', () => {
    const { gl, world, timer, log } = fakeWorld();
    const probe = new PassProbe(world as never);
    world.frame();
    world.frame();
    expect(probe.on).toBe(false);
    expect(gl.created()).toBe(0);
    expect(timer.begun).toEqual(['scene', 'after', 'bloom', 'composite', 'collect', 'scene', 'after', 'bloom', 'composite', 'collect']);
    expect(log).toEqual(['shadow map', 'labels', 'shadow map', 'labels']);
  });

  it('cuts each frame into spans, the shadow map out of the scene, and keeps the frame once all are back', () => {
    const { gl, world, timer } = fakeWorld();
    const probe = new PassProbe(world as never);
    probe.on = true;
    probe.feedScaler = false;
    world.frame();
    // (The pass timer of the post stack is not asked while the probe is on.)
    expect(timer.begun).toEqual([]);
    // (Between frames the gap's query is open.)
    expect(gl.getQuery()).not.toBeNull();
    gl.done(2);
    world.frame();
    gl.done(2);
    world.frame();
    expect(probe.frames.length).toBe(2);
    const f = probe.frames[0];
    // pre, scene (before the shadow map), shadow, scene (after it), after, bloom, composite, labels: two each.
    expect(f.ms).toEqual({ pre: 2, scene: 4, shadow: 2, after: 2, bloom: 2, composite: 2, labels: 2 });
    expect(f.total).toBe(16);
    expect(probe.gaps).toEqual([2]);
    const st = probe.stats();
    expect(st.total.p50).toBe(16);
    expect(st.shadow.n).toBe(2);
  });

  it('makes the app’s own frame query stand down from its second frame, and drops the first', async () => {
    const { gl, world } = fakeWorld();
    const app = new GpuTimer(gl as never);
    const probe = new PassProbe(world as never);
    probe.on = true;
    probe.feedScaler = false;
    // The first frame: the app's query is open around it, so none of the probe's can begin.
    app.begin(1);
    expect(app.lastTag).toBe(1);
    world.frame();
    app.end();
    // (Its gap begins between frames instead.)
    await new Promise((r) => setTimeout(r, 0));
    expect(gl.getQuery()).not.toBeNull();
    app.begin(2);
    expect(app.lastTag).toBe(-1);
    world.frame();
    app.end();
    gl.done(1);
    app.begin(3);
    world.frame();
    app.end();
    expect(probe.frames.map((f) => f.id)).toEqual([2]);
    expect(probe.lost).toBe(1);
  });

  it('turned off, closes its gap so the app times its frames again', () => {
    const { gl, world } = fakeWorld();
    const app = new GpuTimer(gl as never);
    const probe = new PassProbe(world as never);
    probe.on = true;
    world.frame();
    probe.on = false;
    app.begin(1);
    expect(app.lastTag).toBe(-1);
    world.frame();
    app.end();
    app.begin(2);
    expect(app.lastTag).toBe(2);
    app.end();
  });

  it('draws the sky late while asked, and gives it its own order back', () => {
    const { world, dome } = fakeWorld();
    const probe = new PassProbe(world as never);
    probe.set('late', 'sky');
    expect(dome.renderOrder).toBe(50);
    expect(world.sky.massif.mesh.renderOrder).toBe(49);
    probe.set('late', '');
    expect(dome.renderOrder).toBe(-10);
    expect(world.sky.massif.mesh.renderOrder).toBe(0);
  });

  it('puts round 11’s early orders back while asked (g1’s A/B), and the late ones after', () => {
    const { world, dome } = fakeWorld();
    // (Round 12: the late orders are every tier's, so a world starts with them.)
    dome.renderOrder = 50;
    world.sky.massif.mesh.renderOrder = 49;
    world.midground.shoulder.renderOrder = 1;
    const probe = new PassProbe(world as never);
    probe.set('early', 'sky,midground');
    expect(dome.renderOrder).toBe(-10);
    expect(world.sky.massif.mesh.renderOrder).toBe(-9);
    expect(world.midground.shoulder.renderOrder).toBe(0);
    // (Each frame holds it, as setDetail would put the late order back at a change of tier.)
    dome.renderOrder = 50;
    world.frame();
    expect(dome.renderOrder).toBe(-10);
    probe.set('early', '');
    world.frame();
    expect(dome.renderOrder).toBe(50);
    expect(world.sky.massif.mesh.renderOrder).toBe(49);
    expect(world.midground.shoulder.renderOrder).toBe(1);
  });

  it('lists the opaque things a late draw could cover: no depth written, or blended, under order 50', async () => {
    const { Mesh, MeshBasicMaterial, AdditiveBlending, BoxGeometry } = await import('three');
    const { world, scene } = fakeWorld();
    const g = new BoxGeometry();
    const solid = new Mesh(g, new MeshBasicMaterial());
    const glow = new Mesh(g, new MeshBasicMaterial({ blending: AdditiveBlending, depthWrite: false }));
    glow.name = 'glow';
    glow.renderOrder = 2;
    const decal = new Mesh(g, new MeshBasicMaterial({ depthWrite: false }));
    decal.name = 'decal';
    const seeThrough = new Mesh(g, new MeshBasicMaterial({ transparent: true, depthWrite: false }));
    const after = new Mesh(g, new MeshBasicMaterial({ depthWrite: false }));
    after.renderOrder = 60;
    scene.add(solid, glow, decal, seeThrough, after);
    const probe = new PassProbe(world as never);
    const r = probe.lateRisks();
    expect(r.map((x) => x.label.split(' ')[0]).sort()).toEqual(['decal', 'glow']);
    expect(r.find((x) => x.label.startsWith('glow'))?.order).toBe(2);
  });

  it('draws the shadow map one frame in two when asked, and every frame again after', () => {
    const { world, log } = fakeWorld();
    const probe = new PassProbe(world as never);
    probe.set('shadowEvery', 2);
    for (let i = 0; i < 4; i++) world.frame();
    expect(log.filter((x) => x === 'shadow map').length).toBe(2);
    probe.set('shadowEvery', 1);
    log.length = 0;
    for (let i = 0; i < 3; i++) world.frame();
    expect(log.filter((x) => x === 'shadow map').length).toBe(3);
    expect(world.renderer.shadowMap.autoUpdate).toBe(true);
  });

  it('lends the after pass its own list, not the scene’s children, when asked', () => {
    const { world, after, scene } = fakeWorld();
    const moved = new Object3D();
    moved.userData.taaAfter = true;
    const stays = new Object3D();
    const hidden = new Object3D();
    hidden.visible = false;
    const under = new Object3D();
    under.userData.taaAfter = true;
    hidden.add(under);
    scene.add(moved, stays, hidden);
    const probe = new PassProbe(world as never);
    world.frame();
    expect(after.drawn).toBe(scene);
    probe.set('afterList', true);
    world.frame();
    expect((after.drawn as Scene).children).toEqual([moved]);
  });

  it('turns an A/B trial on and off every period, each frame marked with its side', () => {
    const { gl, world } = fakeWorld();
    const probe = new PassProbe(world as never);
    probe.on = true;
    probe.feedScaler = false;
    const seen: boolean[] = [];
    probe.ab('t', (on) => seen.push(on), 2);
    for (let i = 0; i < 9; i++) {
      world.frame();
      gl.done(1);
    }
    expect(probe.frames.map((f) => f.side).join('')).toBe('aabbaabb');
    expect(seen).toEqual([false, true, false, true, false]);
    expect(probe.stats({ side: 'b' }).total.n).toBe(4);
    expect(probe.stats({ side: 'b', skip: 1 }).total.n).toBe(2);
  });
});
