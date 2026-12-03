import { AdditiveBlending, AlwaysStencilFunc, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Scene as SceneClass, WebGLRenderTarget as WebGLRenderTargetClass, type Camera, type Material, type Mesh, type Object3D, type Scene, type ShaderMaterial, type WebGLRenderTarget, type WebGLRenderer } from 'three';
import { twinUniforms } from '../kindtwins';

// What the temporal reconstruction cannot know (taa.ts), drawn after it over the rebuilt frame, at the
// frame's own size and with the lens back in its place: point sprites (powder, spray, sparks, weather,
// motes, the lantern world's lights) and glows that add light (a spirit light's glow and its motes in the
// air, fireworks, a ward's ring, the sky gates). None of them writes depth, so a reprojection from the depth
// behind them fetches their history from the wrong place: a spark trails or is clipped away, a glow smears.
// Drawn after, each is exactly where it is this frame, sharp, depth-tested against the world (the
// reconstruction's sharpen writes the scene's depth at the frame's size), and never kept in the history.
//
// Nothing is listed by hand. After each scene pass, the frame's transparent draws are read once (three.js's
// own render list: a few dozen items) and anything that matches drawsAfter() is moved to its own layer for
// good; the lens draws that layer in its own pass from then on, and every other lens (the avalanche's
// mirror, Low and Medium's single pass) draws both layers as before. So a system's new sprite is found on
// its first frame and drawn after the rebuild from its second.
//
// What stays in the scene: anything that writes depth or is lit by the scene's lights; every layer under the
// contract C10 stencil (the ghosts' glass, wisps, aura and shadow, the rider's echo, the chaos spirits: they
// must never cover the rider, which only the scene's stencil knows); blending that is not additive (ruts,
// decals, the painted mist), whose order among the scene's other transparent things matters; and anything
// under a root kept in the scene (the sky dome and the far ranges, which a lens of their own also draws: the
// lake's mirror bake).

/** The layer what draws after the rebuild is moved to (the scene's own is 0). */
export const AFTER_LAYER = 1;
/** Round 8 (image): the rider's layer, beside the scene's own. The rider is drawn in the scene (its depth and the
 *  stencil that keeps every ghost off it, contract C10, are the scene's) and again over the rebuilt frame, at the
 *  frame's size with the tier's MSAA: the rebuild's own rider underneath is never what is seen, so the hero is as
 *  crisp at speed as round 7's and nothing of its history can smear or halo it. */
export const HERO_LAYER = 2;
const SCENE_MASK = 1 << 0;
const AFTER_MASK = 1 << AFTER_LAYER;
const HERO_MASK = 1 << HERO_LAYER;

/** Whether a transparent draw of this object with this material is drawn after the reconstruction. */
export function drawsAfter(o: Object3D, m: Material): boolean {
  if (m.depthWrite || (m as Material & { lights?: boolean }).lights) return false;
  if (m.stencilWrite && m.stencilFunc !== AlwaysStencilFunc) return false;
  if ((o as Object3D & { isPoints?: boolean }).isPoints) return true;
  if (m.blending === AdditiveBlending) return true;
  // Custom: additive (one onto the frame), or premultiplied light over it (one, one minus alpha).
  if (m.blending === CustomBlending && m.blendDst === OneFactor) return true;
  if (m.blending === CustomBlending && m.blendSrc === OneFactor && m.blendDst === OneMinusSrcAlphaFactor) return true;
  return false;
}

interface ListItem {
  object: Object3D;
  material: Material;
}

export class AfterDraw {
  /** Roots whose objects always stay in the scene. */
  readonly kept: Object3D[] = [];
  /** How many objects have been moved, and which (a dev read). */
  moved = 0;
  readonly list: Object3D[] = [];

  /** Dev: false keeps everything in the scene (nothing new is moved). */
  enabled = true;

  /** After the scene pass: moves this frame's new candidates to the after layer. */
  scan(renderer: WebGLRenderer, scene: Scene): void {
    if (!this.enabled) return;
    const list = renderer.renderLists.get(scene, 0) as unknown as { transparent: ListItem[] };
    const items = list.transparent;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const o = it.object;
      // (Decided once an object: the answer is kept on it.)
      if (o.userData.taaAfter !== undefined) continue;
      const after = drawsAfter(o, it.material) && !this.underKept(o);
      o.userData.taaAfter = after;
      if (after) {
        o.layers.set(AFTER_LAYER);
        this.moved++;
        if (this.list.length < 64) this.list.push(o);
      }
    }
  }

  private underKept(o: Object3D): boolean {
    for (let p: Object3D | null = o; p; p = p.parent) if (this.kept.includes(p)) return true;
    return false;
  }

  /**
   * Round 8 (image): an opaque thing that moves on its own (a lift's chairs and gondolas) is drawn only after the
   * rebuild, as the sprites are: the history never holds it, so it cannot trail or double where it was (the
   * reprojection knows the lens's motion, not its own), and the history holds the world behind it. It is drawn
   * first in that pass (opaque before transparent), with the tier's MSAA, depth-tested against the world and
   * writing its own depth for the sprites after it. Nothing draws it twice: every other lens draws both layers.
   */
  adopt(o: Object3D): void {
    if (o.userData.taaAfter === true) return;
    // (Round 11, the perf2 lane: once its programs for this pass are ready; until then the scene pass draws it.)
    if (!this.prepared(o)) return;
    o.userData.taaAfter = true;
    o.layers.set(AFTER_LAYER);
    this.moved++;
    if (this.list.length < 64) this.list.push(o);
  }

  /** Round 8 (image): the rider's opaque parts are drawn again over the rebuilt frame (HERO_LAYER). A part that
   *  blends is left to the scene (drawn twice it would be twice as strong), as is one already drawn after. With
   *  `on` false the root is the scene's alone this frame. */
  hero(root: Object3D, on = true): void {
    root.traverse((o) => {
      const m = (o as Object3D & { material?: Material | Material[] }).material;
      if (!m || Array.isArray(m) || m.transparent || o.userData.taaAfter === true) return;
      // (Round 11, the perf2 lane: a part goes on the hero layer once its programs for this pass are ready.)
      if (on && this.prepared(o)) {
        o.layers.enable(HERO_LAYER);
        if (this.heroParts.length < 256 && !this.heroParts.includes(o as Mesh)) this.heroParts.push(o as Mesh);
      } else o.layers.disable(HERO_LAYER);
    });
  }

  /**
   * Round 11 (the perf2 lane): what compiles an object's programs for this pass out of sight before it is put on the
   * after or hero layer (world.ts sets it). This pass sees no lights, so a lit object's programs here are not the scene
   * pass's: put on its layer at once, the first frame that drew it here compiled them and waited on the driver for
   * them (a frame of 217 ms, its GPU 190, at Ultra's first run picture on the Old Run: notes/r11-perf2.md 6). Without a
   * host an object is ready at once, as before.
   */
  host: { renderer: WebGLRenderer; scene: Scene; camera: Camera; lights?: Object3D[] } | null = null;
  private readonly ready = new WeakSet<Object3D>();
  private readonly waiting = new WeakMap<Object3D, Array<{ isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown }>>();
  private compileTarget: WebGLRenderTarget | null = null;

  /** Whether `o`'s programs for this pass are ready: asked for the first time (three's compile into a target of this
   *  pass's kind, through the pass's own scene, so with no lights), then read each call until each has linked, and
   *  given its first use (its uniforms and attributes listed) the call it is found linked; true from the call after. */
  private prepared(o: Object3D): boolean {
    const h = this.host;
    if (!h || this.ready.has(o)) return true;
    let progs = this.waiting.get(o);
    if (!progs) {
      const { renderer: r, scene, camera } = h;
      const p = this.proxy;
      p.fog = scene.fog;
      p.background = scene.background;
      p.environment = scene.environment;
      const mask = camera.layers.mask;
      const prev = r.getRenderTarget();
      r.setRenderTarget((this.compileTarget ??= new WebGLRenderTargetClass(1, 1)));
      camera.layers.mask = AFTER_MASK | HERO_MASK;
      // (Round 11, the smooth3 lane: with the lights this pass sees, the sun when world.ts puts it on these layers, as
      // draw() finds them among the scene's children: the same programs.)
      if (h.lights) p.children = h.lights;
      // (Its programs as compile leaves them, before any later draw makes another the material's current one.)
      progs = [];
      for (const mat of r.compile(o, camera, p)) {
        const cp = (r.properties.get(mat) as { currentProgram?: { isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown } }).currentProgram;
        if (cp) progs.push(cp);
      }
      p.children = this.none;
      camera.layers.mask = mask;
      r.setRenderTarget(prev);
      this.waiting.set(o, progs);
      return false;
    }
    for (const cp of progs) if (!cp.isReady()) return false;
    for (const cp of progs) {
      cp.getUniforms();
      cp.getAttributes();
    }
    this.waiting.delete(o);
    this.ready.add(o);
    return false;
  }

  /** The lens draws the scene's own layer only (the scene pass under the reconstruction). */
  sceneOnly(camera: Camera): void {
    camera.layers.mask = SCENE_MASK;
  }

  /** Every layer (any other pass, and every lens that is not the reconstruction's). */
  all(camera: Camera): void {
    camera.layers.mask = SCENE_MASK | AFTER_MASK | HERO_MASK;
  }

  /**
   * Draws the after layer over `target` (the rebuilt frame, with the scene's depth), with the lens as it
   * stands, and with `hero` the rider again (opaque, so first). Nothing is cleared, the scene's matrices are
   * this frame's already, and no shadow is drawn.
   */
  draw(renderer: WebGLRenderer, scene: Scene, camera: Camera, target: WebGLRenderTarget, hero = false): void {
    const autoClear = renderer.autoClear;
    const autoShadow = renderer.shadowMap.autoUpdate;
    renderer.autoClear = false;
    renderer.shadowMap.autoUpdate = false;
    // (Round 11, the perf2 lane: drawn through a Scene of its own over the same children, the scene's fog, background
    // and environment. three keeps one light state a scene, and this pass sees no lights (the sun is on the scene's
    // layer): drawn through the scene itself, each frame's two passes changed that state twice, and every lit material
    // either pass drew made its parameters and program key again to find its program: 22 a frame on High, 0.9 MB a
    // second of garbage and their time (notes/r11-perf2.md 2). Its own state never changes, so only what both passes
    // draw, the rider's parts, still asks.)
    const p = this.proxy;
    p.children = scene.children;
    p.fog = scene.fog;
    p.background = scene.background;
    p.environment = scene.environment;
    p.overrideMaterial = scene.overrideMaterial;
    // (And the rider's parts, which the scene pass draws too, drawn here with a twin of each material: one material drawn
    // in both passes found its program again in each, the light states being two. The twin shares the material's
    // uniforms and defines, so the same program and the same picture.)
    // (A part listed twice, as when two frames' lists meet before a draw, is lent its twin once and given its own
    // material back last: lent again, it kept the twin in the scene pass, which then found its program each frame.)
    const parts = this.heroParts;
    const was = this.heroWas;
    if (hero)
      for (let i = 0; i < parts.length; i++) {
        const m = parts[i].material as Material;
        was[i] = m;
        if (!this.isTwin.has(m)) parts[i].material = this.twinOf(m);
      }
    camera.layers.mask = AFTER_MASK | (hero ? HERO_MASK : 0);
    renderer.setRenderTarget(target);
    renderer.render(p, camera);
    camera.layers.mask = SCENE_MASK | AFTER_MASK | HERO_MASK;
    if (hero) for (let i = parts.length - 1; i >= 0; i--) parts[i].material = was[i];
    parts.length = 0;
    was.length = 0;
    p.children = this.none;
    renderer.shadowMap.autoUpdate = autoShadow;
    renderer.autoClear = autoClear;
  }

  /** Round 11 (the perf2 lane): the scene as draw() draws it (its children lent each draw; nothing is ever added to it),
   *  with no matrix update of its own (the scene's matrices are this frame's already). */
  private readonly proxy = (() => {
    const s = new SceneClass();
    s.matrixWorldAutoUpdate = false;
    s.matrixAutoUpdate = false;
    return s;
  })();
  private readonly none: Object3D[] = [];

  /** Round 11 (the perf2 lane): the rider's parts on the hero layer this frame (hero), their own materials while draw()
   *  lends them their twins, and each material's twin (made again when the material is: its version moves). */
  private readonly heroParts: Mesh[] = [];
  private readonly heroWas: Material[] = [];
  private twins = new WeakMap<Material, { twin: Material; version: number }>();
  private readonly twinList: Material[] = [];
  private isTwin = new WeakSet<Material>();

  private twinOf(m: Material): Material {
    let e = this.twins.get(m);
    if (e && e.version === m.version) return e.twin;
    if (e) {
      e.twin.dispose();
      const k = this.twinList.indexOf(e.twin);
      if (k >= 0) this.twinList.splice(k, 1);
    }
    const t = m.clone();
    const sm = m as ShaderMaterial;
    if (sm.isShaderMaterial) {
      (t as ShaderMaterial).uniforms = twinUniforms(sm.uniforms);
      (t as ShaderMaterial).defines = sm.defines;
    }
    t.onBeforeCompile = m.onBeforeCompile;
    t.customProgramCacheKey = m.customProgramCacheKey;
    this.twins.set(m, (e = { twin: t, version: m.version }));
    this.twinList.push(t);
    this.isTwin.add(t);
    return t;
  }

  /** Round 11 (the perf2 lane): the twins let go (a tier without the reconstruction: pipeline.ts configure), so their
   *  programs go with the tier left. */
  release(): void {
    for (const t of this.twinList) t.dispose();
    this.twinList.length = 0;
    this.twins = new WeakMap();
    this.isTwin = new WeakSet();
  }
}
