import { RGBFormat, RGBAFormat, HalfFloatType, LinearFilter, UnsignedInt101111Type, WebGLRenderTarget, type Camera, type Material, type Object3D, type Scene, type WebGLRenderer } from 'three';

// Round 12 (the g0 lane, milestone 0): where the GPU's time goes, pass by pass and frame by frame, and the wins of the
// brief's section 1E behind switches of their own. Dev server only: world.ts devPipe installs it under
// import.meta.env.DEV, so a release build has none of it and draws exactly as before (notes/r12-g0.md).
//
// Read from the page as `__gs.world.g0` (`?g0` on the dev server turns the spans on from the first frame; `?g0=late,
// shadow2` also sets switches). Nothing changes until it is turned on.
//
// The spans. A WebGL timer query cannot nest, so a frame is cut into consecutive spans (as postfx/timing.ts cuts the
// post stack, whose calls this takes over while it is on): `pre` (the lake's mirror and whatever is drawn before the
// scene), `shadow` (the sun's shadow map, split out of three's scene render), `scene`, the post stack's own (`ao`,
// `shafts`, `taa`, `after`, `lens`, `bloom`, `composite`), `inset` (the avalanche's rear view) and `labels` (the
// riders' names). Between two frames a `gap` span stays open: what the GPU does there is idle work (bakes, uploads,
// compiles), and the open query makes the app's own frame query stand down (gputimer.ts begin), as it was written to.
// Each frame's spans are kept whole (`frames`), so a probe has medians and p95 by pass, not 30-frame means; the
// frame's total is handed to the resolution scaler, so it judges by the GPU's time as it does with the app's query.
//
// The draws. With `draws` on ('time' or 'count') the spans stand down and each of three's draws is counted, and timed
// with a query of its own, by what it draws (its nearest named ancestor and its material) and by the pass it is in.
// Per-draw queries overlap on the GPU (notes/r10-low.md 4: the rider's five draws read four times their cost), so a
// draw's figure ranks; the elimination A/B (`ab`) is the measure.
//
// The A/B. `ab(name, apply, period)` turns a trial on and off every `period` frames in the one page, each frame's
// record marked with its side: the GPU's clock, the machine's load and the stretch of run are then the same for both,
// which two pages minutes apart never are (round 10's low lane). The first frames after each flip are marked to be
// left out.

/** The spans of a frame, in the order they are drawn. */
export const SPANS = ['pre', 'shadow', 'scene', 'ao', 'shafts', 'taa', 'after', 'lens', 'bloom', 'composite', 'inset', 'labels'] as const;

const TIME_ELAPSED = 0x88bf;
const GPU_DISJOINT = 0x8fbb;

/** One frame's record. */
export interface FrameRecord {
  /** The probe's frame number. */
  id: number;
  /** performance.now() at the frame's start. */
  at: number;
  /** GPU milliseconds by span (a span drawn twice in a frame is summed). */
  ms: Record<string, number>;
  /** All of the frame's spans together. */
  total: number;
  /** The main thread's milliseconds in world.frame, in post.render, in the after pass's draw (CPU, not the GPU's). */
  cpu: number;
  cpuPost: number;
  cpuAfter: number;
  /** The resolution scaler's share, the tier, the sled's metre (NaN off a run). */
  scale: number;
  tier: string;
  z: number;
  /** The A/B's side ('' with none), and the frames since its last flip. */
  side: string;
  since: number;
}

/** The win switches (section 1E), each off by default. */
export interface G0Switches {
  /** Drawn after the world's opaque draws on every tier, as Low has since round 10: 'sky' (the dome and the far
   *  ranges), 'sea' (Gullhaven's), 'midground' (the far flanks: the Old Run's and Gablefall's snow is drawn after them). */
  late: Set<string>;
  /** Round 12 (the g1 lane): the same names put back where round 11 drew them on Medium, High and Ultra (the dome -10,
   *  the ranges -9, the sea -8, the flanks 0), now that the late orders are every tier's: G1's A/B in one page. A name
   *  in both sets is drawn early. */
  early: Set<string>;
  /** The sun's shadow map drawn one frame in `shadowEvery` (1: every frame, as today). */
  shadowEvery: number;
  /** The bloom chain's first level: 2 (half the frame, today) or 4 (a quarter, one level fewer: the widest glow the
   *  same). */
  bloomStart: number;
  /** The bloom chain's format: 'rgba16f' (today) or 'r11g11b10f' (half the bytes, no alpha, as the scene's target). */
  bloomFormat: string;
  /** The after pass (High and Ultra) draws its own list, not a second walk of the whole scene. */
  afterList: boolean;
  /** The opaque draws front to back by distance within a render order, not by material (three's default). */
  zsort: boolean;
}

type Rec = Record<string, unknown>;
/** An opaque thing a late draw could draw over (lateRisks). */
export interface LateRisk {
  label: string;
  order: number;
  blending: number;
  depthWrite: boolean;
  depthTest: boolean;
  visible: boolean;
  layers: number;
}
interface Pending {
  name: string;
  q: WebGLQuery;
  frame: number;
}
interface Open {
  ms: Record<string, number>;
  left: number;
  bad: boolean;
  closed: boolean;
  rec: FrameRecord;
}
interface DrawStat {
  n: number;
  ms: number;
  timed: number;
  tris: number;
}

/** The world as the probe reaches into it (dev only: private fields read through a cast). */
interface WorldLike {
  renderer: WebGLRenderer;
  post: Rec & { pipe: Rec & { timer: Rec; after: Rec } };
  sky?: Rec;
  midground?: Rec;
  gullhaven?: Rec | null;
  ghosts?: Rec;
  frame(v: unknown): void;
}

export class PassProbe {
  /** The spans are timed (the post stack's timer is taken over while this is on). */
  on = false;
  /** 'time' or 'count': each draw counted (and timed), the spans standing down. '' for none. */
  draws: '' | 'time' | 'count' = '';
  /** Records kept, oldest dropped past `keep`. */
  readonly frames: FrameRecord[] = [];
  keep = 9000;
  /** The gaps between frames (GPU ms), as they come in. */
  readonly gaps: number[] = [];
  /** Frames dropped for a disjoint (the GPU's clock reset) or a query that never came back. */
  lost = 0;
  /** The probe's own main-thread time (ms), summed: what it costs when on. */
  selfMs = 0;
  /** Hand each frame's total to the resolution scaler (`__gs.scaler.gpu`), as the app's own query does. */
  feedScaler = true;
  readonly sw: G0Switches = { late: new Set(), early: new Set(), shadowEvery: 1, bloomStart: 2, bloomFormat: 'rgba16f', afterList: false, zsort: false };
  /** Per draw: by label, by pass, and by label within a pass. */
  readonly byLabel = new Map<string, DrawStat>();
  readonly byPass = new Map<string, DrawStat>();
  drawFrames = 0;

  private readonly gl: WebGL2RenderingContext | null;
  private readonly ext: unknown;
  private openSpan: { name: string; q: WebGLQuery; frame: number } | null = null;
  private readonly pending: Pending[] = [];
  private readonly spare: WebGLQuery[] = [];
  private readonly openFrames = new Map<number, Open>();
  private frameNo = 0;
  /** Every frame drawn since the probe was installed, on or off (the switches' cadence). */
  private tick = 0;
  private current = '';
  private cpuPost = 0;
  private cpuAfter = 0;
  private abState: { name: string; period: number; apply: (on: boolean) => void; n: number; on: boolean; since: number } | null = null;
  private lateWas = new Map<Object3D, number>();
  private afterSet = new Set<Object3D>();
  private readonly drawQ: Array<{ q: WebGLQuery; label: string; pass: string }> = [];
  private bloomBuilt = '2/rgba16f';

  constructor(private readonly world: WorldLike) {
    const r = world.renderer;
    const gl = r.getContext();
    const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    this.gl = two ? (gl as WebGL2RenderingContext) : null;
    this.ext = this.gl ? this.gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
    this.hook();
  }

  /** The browser times the GPU here. */
  get available(): boolean {
    return this.ext !== null;
  }

  /** Turns a trial on and off every `period` frames (`apply(true)` for its side 'b'); null ends it (side 'a' left on). */
  ab(name: string | null, apply?: (on: boolean) => void, period = 30): void {
    if (this.abState) this.abState.apply(false);
    this.abState = name && apply ? { name, period, apply, n: 0, on: false, since: 0 } : null;
    if (this.abState) this.abState.apply(false);
  }

  /** A switch by name, at run time (`late` takes a comma list: 'sky,sea,midground'). */
  set(name: string, value: unknown): void {
    const s = this.sw;
    if (name === 'late' || name === 'early') {
      s[name] = new Set(String(value ?? '').split(',').map((t) => t.trim()).filter(Boolean));
      this.applyLate();
    } else if (name === 'shadowEvery') s.shadowEvery = Math.max(1, Math.round(Number(value) || 1));
    else if (name === 'bloomStart') {
      s.bloomStart = Number(value) === 4 ? 4 : 2;
      this.rebuildBloom();
    } else if (name === 'bloomFormat') {
      s.bloomFormat = value === 'r11g11b10f' ? 'r11g11b10f' : 'rgba16f';
      this.rebuildBloom();
    } else if (name === 'afterList') {
      s.afterList = !!value;
      // (What was moved before the probe was installed: found on the scene once.)
      if (s.afterList)
        (this.world as unknown as { scene: Object3D }).scene.traverse((o) => {
          if (o.userData.taaAfter === true) this.afterSet.add(o);
        });
    }
    else if (name === 'zsort') {
      s.zsort = !!value;
      this.world.renderer.setOpaqueSort(s.zsort ? zSort : null);
    }
  }

  /** Reads `?g0=` (a comma list: on, late, late:sky+sea, early, early:sky+sea, shadow2, bloomq, bloom11, afterlist, zsort, draws, count). */
  fromQuery(spec: string): void {
    for (const t of spec.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)) {
      if (t === 'on' || t === '1') this.on = true;
      else if (t === 'late') this.set('late', 'sky,sea,midground');
      else if (t.startsWith('late:')) this.set('late', t.slice(5).replace(/\+/g, ','));
      else if (t === 'early') this.set('early', 'sky,sea,midground');
      else if (t.startsWith('early:')) this.set('early', t.slice(6).replace(/\+/g, ','));
      else if (/^shadow\d$/.test(t)) this.set('shadowEvery', Number(t.slice(6)));
      else if (t === 'bloomq') this.set('bloomStart', 4);
      else if (t === 'bloom11') this.set('bloomFormat', 'r11g11b10f');
      else if (t === 'afterlist') this.set('afterList', true);
      else if (t === 'zsort') this.set('zsort', true);
      else if (t === 'draws') this.draws = 'time';
      else if (t === 'count') this.draws = 'count';
    }
  }

  /** Medians, p95 and means by span (and `total`, `cpu`) over the kept frames: of side `side` only (any when not
   *  given), leaving out each A/B side's first `skip` frames, from record `from` on. */
  stats(opts: { side?: string; skip?: number; from?: number } = {}): Record<string, { n: number; p50: number; p95: number; mean: number }> {
    const skip = opts.skip ?? 0;
    const rows = this.frames.filter((f) => f.id >= (opts.from ?? 0) && (opts.side === undefined || f.side === opts.side) && f.since >= skip);
    const out: Record<string, { n: number; p50: number; p95: number; mean: number }> = {};
    const keys = new Set<string>(["total", "cpu"]);
    for (const f of rows) for (const k in f.ms) keys.add(k);
    for (const k of keys) {
      const v = rows.map((f) => (k === "total" ? f.total : k === "cpu" ? f.cpu : (f.ms[k] ?? 0))).sort((a, b) => a - b);
      if (!v.length) continue;
      const at = (q: number) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
      out[k] = { n: v.length, p50: at(0.5), p95: at(0.95), mean: v.reduce((a, b) => a + b, 0) / v.length };
    }
    return out;
  }

  /** The draws as counted (and timed): by pass, then the `top` labels by time a frame (by count where untimed). */
  drawTable(top = 40): { frames: number; passes: Array<Record<string, unknown>>; draws: Array<Record<string, unknown>> } {
    const n = Math.max(1, this.drawFrames);
    const row = (k: string, a: DrawStat) => ({ k, perFrame: +(a.n / n).toFixed(2), tris: Math.round(a.tris / n), ms: a.timed ? +((a.ms / a.timed) * (a.n / n)).toFixed(3) : null });
    const passes = [...this.byPass].map(([k, a]) => row(k, a));
    const draws = [...this.byLabel].map(([k, a]) => row(k, a)).sort((x, y) => (y.ms ?? 0) - (x.ms ?? 0) || y.perFrame - x.perFrame).slice(0, top);
    return { frames: this.drawFrames, passes, draws };
  }

  /** Forgets every record and every draw's figure. */
  reset(): void {
    this.frames.length = 0;
    this.gaps.length = 0;
    this.byLabel.clear();
    this.byPass.clear();
    this.drawFrames = 0;
    this.lost = 0;
    this.selfMs = 0;
  }

  // ------------------------------------------------------------------ the hooks

  private hook(): void {
    const w = this.world;
    const self = this;
    const timer = w.post.pipe.timer as unknown as Rec & { begin(n: string): void; collect(): void };
    const tBegin = timer.begin.bind(timer);
    const tCollect = timer.collect.bind(timer);
    // The post stack's spans: taken over while the probe is on (the pass timer's own `on` is left as it is).
    timer.begin = (name: string) => {
      if (self.on || self.draws) return self.span(name);
      tBegin(name);
    };
    timer.collect = () => {
      if (self.on || self.draws) return;
      tCollect();
    };
    // The frame: its start and end, and its main thread's time.
    const wFrame = w.frame.bind(w);
    w.frame = (v: unknown) => {
      self.tick++;
      if (self.abState) self.abTick();
      self.applySwitchesEachFrame();
      if (!(self.on || self.draws)) {
        // (Turned off: the gap's query closed, so the app's own frame query and the pass timer may open theirs.)
        if (self.openSpan) self.endSpan();
        if (self.pending.length || self.drawQ.length) self.harvest();
        return wFrame(v);
      }
      const t0 = performance.now();
      self.frameStart();
      const t1 = performance.now();
      try {
        wFrame(v);
      } finally {
        const t2 = performance.now();
        self.frameEnd(t2 - t1);
        self.selfMs += t1 - t0 + (performance.now() - t2);
      }
    };
    const post = w.post as unknown as Rec & { enabled: boolean; render(s: Scene, c: Camera): void; renderInset(...a: unknown[]): void; sizeAll(): void; pass(m: Material, t: WebGLRenderTarget | null): void };
    const pRender = post.render.bind(post);
    post.render = (s: Scene, c: Camera) => {
      const t0 = performance.now();
      // (Low draws the scene straight to the canvas, without the stack's begin: its scene span begins here.)
      if (!post.enabled) self.span('scene');
      try {
        pRender(s, c);
      } finally {
        self.cpuPost += performance.now() - t0;
      }
    };
    const pInset = post.renderInset.bind(post);
    post.renderInset = (...a: unknown[]) => {
      self.span('inset');
      pInset(...a);
    };
    // The bloom switches: the chain made again after the stack's own sizing, and the prefilter's taps a texel wider
    // from a quarter (a 4x4 box of the scene through four bilinear reads).
    const pSize = post.sizeAll.bind(post);
    post.sizeAll = () => {
      pSize();
      self.bloomBuilt = '2/rgba16f';
      self.rebuildBloom();
    };
    const pPass = post.pass.bind(post);
    post.pass = (m: Material, t: WebGLRenderTarget | null) => {
      if (self.sw.bloomStart === 4 && m === post.prefilter) {
        const u = (m as Material & { uniforms: { uTexel: { value: { x: number; y: number; set(x: number, y: number): void } } } }).uniforms.uTexel.value;
        u.set(u.x * 2, u.y * 2);
      }
      pPass(m, t);
    };
    // The labels' one draw.
    const ghosts = w.ghosts as unknown as (Rec & { drawLabels(r: WebGLRenderer): void }) | undefined;
    if (ghosts) {
      const gLabels = ghosts.drawLabels.bind(ghosts);
      ghosts.drawLabels = (r: WebGLRenderer) => {
        self.span('labels');
        gLabels(r);
      };
    }
    // The shadow map: split out of the scene's render, where three draws it.
    const sm = w.renderer.shadowMap as unknown as Rec & { render(l: unknown[], s: Scene, c: Camera): void; enabled: boolean; autoUpdate: boolean; needsUpdate: boolean };
    const sRender = sm.render.bind(sm);
    sm.render = (lights: unknown[], s: Scene, c: Camera) => {
      const will = (self.on || self.draws) && sm.enabled && (sm.autoUpdate || sm.needsUpdate) && lights.length > 0;
      if (!will) return sRender(lights, s, c);
      const back = self.current || 'scene';
      self.span('shadow');
      sRender(lights, s, c);
      self.span(back);
    };
    // The after pass: its main thread's time, and with `afterList` its own list in place of the scene's children.
    const after = w.post.pipe.after as unknown as Rec & { draw(r: WebGLRenderer, s: Scene, c: Camera, t: WebGLRenderTarget, hero?: boolean): void; scan(r: WebGLRenderer, s: Scene): void; adopt(o: Object3D): void; heroParts: Object3D[] };
    const aDraw = after.draw.bind(after);
    after.draw = (r: WebGLRenderer, s: Scene, c: Camera, t: WebGLRenderTarget, hero?: boolean) => {
      const t0 = performance.now();
      try {
        aDraw(r, self.sw.afterList ? self.afterView(s, hero ? after.heroParts : []) : s, c, t, hero);
      } finally {
        self.cpuAfter += performance.now() - t0;
      }
    };
    const aAdopt = after.adopt.bind(after);
    after.adopt = (o: Object3D) => {
      aAdopt(o);
      if (self.sw.afterList && o.userData.taaAfter === true) self.afterSet.add(o);
    };
    const aScan = after.scan.bind(after);
    after.scan = (r: WebGLRenderer, s: Scene) => {
      if (!self.sw.afterList) return aScan(r, s);
      const list = (r.renderLists.get(s, 0) as unknown as { transparent: Array<{ object: Object3D }> }).transparent;
      const fresh: Object3D[] = [];
      for (const it of list) if (it.object.userData.taaAfter === undefined) fresh.push(it.object);
      aScan(r, s);
      for (const o of fresh) if (o.userData.taaAfter === true) self.afterSet.add(o);
    };
    // Each draw, counted and timed by what it draws, while `draws` is on.
    const rr = w.renderer as unknown as Rec & { renderBufferDirect(...a: unknown[]): void };
    const rDraw = rr.renderBufferDirect.bind(rr);
    rr.renderBufferDirect = (camera: unknown, scene: unknown, geometry: unknown, material: unknown, object: unknown, group: unknown) => {
      if (!self.draws) return rDraw(camera, scene, geometry, material, object, group);
      const label = labelOf(object as Object3D, material as Material);
      const pass = self.current || '?';
      const tris = trisOf(geometry as Rec, object as Rec, group as Rec | null);
      self.countDraw(label, pass, tris);
      const gl = self.gl;
      let q: WebGLQuery | null = null;
      if (self.draws === 'time' && gl && self.ext && !gl.getQuery(TIME_ELAPSED, gl.CURRENT_QUERY)) {
        q = self.spare.pop() ?? gl.createQuery();
        if (q) gl.beginQuery(TIME_ELAPSED, q);
      }
      try {
        rDraw(camera, scene, geometry, material, object, group);
      } finally {
        if (q && gl) {
          gl.endQuery(TIME_ELAPSED);
          self.drawQ.push({ q, label, pass });
        }
      }
    };
  }

  // ------------------------------------------------------------------ the spans

  private frameStart(): void {
    this.harvest();
    this.frameNo++;
    this.cpuPost = 0;
    this.cpuAfter = 0;
    const rec: FrameRecord = { id: this.frameNo, at: performance.now(), ms: {}, total: 0, cpu: 0, cpuPost: 0, cpuAfter: 0, scale: scaleOf(this.world), tier: tierOf(), z: zOf(), side: this.abState ? (this.abState.on ? 'b' : 'a') : '', since: this.abState ? this.abState.since : 0 };
    this.openFrames.set(this.frameNo, { ms: rec.ms, left: 0, bad: false, closed: false, rec });
    if (this.draws) {
      this.endSpan();
      this.drawFrames++;
      this.current = 'pre';
      return;
    }
    this.span('pre');
  }

  private frameEnd(cpu: number): void {
    const o = this.openFrames.get(this.frameNo);
    if (o) {
      o.rec.cpu = cpu;
      o.rec.cpuPost = this.cpuPost;
      o.rec.cpuAfter = this.cpuAfter;
      o.closed = true;
    }
    // (Open between frames: the gap, and the app's own frame query stands down while it is.)
    this.span('gap', -1);
    this.current = '';
    // (The first frame the probe is on, the app's own frame query is open around this one and the gap cannot begin:
    // it begins between frames instead, and the app's query stands down from the next frame.)
    if (!this.openSpan && !this.booting) {
      this.booting = true;
      setTimeout(() => {
        this.booting = false;
        if (!this.openSpan && (this.on || this.draws) && this.gl && !this.gl.getQuery(TIME_ELAPSED, this.gl.CURRENT_QUERY)) this.span('gap', -1);
      }, 0);
    }
  }
  private booting = false;

  /** Ends the open span and begins `name` (for frame `frame`, the current one by default). */
  private span(name: string, frame = this.frameNo): void {
    // (Off, the hooks that cut spans pass straight through: no query is opened.)
    if (!(this.on || this.draws)) return;
    this.current = name;
    if (this.draws && frame !== -1) return;
    const gl = this.gl;
    if (!gl || !this.ext) return;
    this.endSpan();
    const o = this.openFrames.get(frame);
    const q = gl.getQuery(TIME_ELAPSED, gl.CURRENT_QUERY) ? null : (this.spare.pop() ?? gl.createQuery());
    if (!q) {
      // (Another's query open, the app's own on the probe's first frame: this frame's figure would be short.)
      if (o) o.bad = true;
      return;
    }
    gl.beginQuery(TIME_ELAPSED, q);
    this.openSpan = { name, q, frame };
    if (o) o.left++;
  }

  private endSpan(): void {
    const s = this.openSpan;
    if (!s || !this.gl) return;
    this.gl.endQuery(TIME_ELAPSED);
    this.pending.push(s);
    this.openSpan = null;
  }

  /** The results that have come in: each into its frame, and a frame whose spans are all in is kept. */
  private harvest(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.pending.length || this.drawQ.length) {
      const disjoint = gl.getParameter(GPU_DISJOINT) as boolean;
      while (this.pending.length) {
        const p = this.pending[0];
        if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) break;
        this.pending.shift();
        const ms = (gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6;
        this.spare.push(p.q);
        if (p.frame === -1) {
          if (!disjoint) this.gaps.push(ms);
          if (this.gaps.length > this.keep) this.gaps.shift();
          continue;
        }
        const o = this.openFrames.get(p.frame);
        if (!o) continue;
        if (disjoint) o.bad = true;
        else o.ms[p.name] = (o.ms[p.name] ?? 0) + ms;
        o.left--;
      }
      while (this.drawQ.length) {
        const d = this.drawQ[0];
        if (!gl.getQueryParameter(d.q, gl.QUERY_RESULT_AVAILABLE)) break;
        this.drawQ.shift();
        const ms = (gl.getQueryParameter(d.q, gl.QUERY_RESULT) as number) / 1e6;
        this.spare.push(d.q);
        if (disjoint) continue;
        addMs(this.byLabel, d.pass + ' | ' + d.label, ms);
        addMs(this.byPass, d.pass, ms);
      }
    }
    for (const [id, o] of this.openFrames) {
      if (!o.closed || o.left > 0) {
        // (A frame whose queries never came back, as after a lost context: dropped once far behind.)
        if (id < this.frameNo - 30) {
          this.openFrames.delete(id);
          this.lost++;
        }
        continue;
      }
      this.openFrames.delete(id);
      if (o.bad || this.draws) {
        if (o.bad) this.lost++;
        continue;
      }
      let total = 0;
      for (const k in o.ms) total += o.ms[k];
      o.rec.total = total;
      this.frames.push(o.rec);
      if (this.frames.length > this.keep) this.frames.shift();
      if (this.feedScaler) (globalThis as unknown as { __gs?: { scaler?: { gpu(ms: number): void } } }).__gs?.scaler?.gpu(total);
    }
  }

  private countDraw(label: string, pass: string, tris: number): void {
    const a = this.byLabel.get(pass + ' | ' + label) ?? { n: 0, ms: 0, timed: 0, tris: 0 };
    a.n++;
    a.tris += tris;
    this.byLabel.set(pass + ' | ' + label, a);
    const b = this.byPass.get(pass) ?? { n: 0, ms: 0, timed: 0, tris: 0 };
    b.n++;
    b.tris += tris;
    this.byPass.set(pass, b);
  }

  /** Each side is held `period` frames; `since` counts a side's frames from 0. */
  private abTick(): void {
    const a = this.abState!;
    if (a.n > 0 && a.n % a.period === 0) {
      a.on = !a.on;
      a.since = 0;
      a.apply(a.on);
    } else if (a.n > 0) a.since++;
    a.n++;
  }

  /** Round 12 (the g1 lane): what a late draw could cover that it should not. three draws every opaque thing (not
   *  `transparent`) in render order before any see-through one, so a late dome (50), ranges (49), sea (48) or flanks
   *  (1) draw over an opaque thing of a lower order wherever that thing left the depth as it found it: one that writes
   *  no depth, or blends (a glow drawn as opaque). Each such thing in the scene now, by its label, order, blending and
   *  whether it is shown: the list to look at by eye before "the same picture" rests on the code. */
  lateRisks(): LateRisk[] {
    const out: LateRisk[] = [];
    const scene = (this.world as unknown as { scene: Object3D }).scene;
    scene.traverse((o) => {
      const mats = (o as Object3D & { material?: Material | Material[] }).material;
      if (!mats) return;
      for (const m of Array.isArray(mats) ? mats : [mats]) {
        if (m.transparent) continue;
        const blends = m.blending !== 0 && m.blending !== 1;
        if (m.depthWrite && !blends) continue;
        if (o.renderOrder >= 50) continue;
        let shown = true;
        for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) shown = false;
        out.push({ label: labelOf(o, m), order: o.renderOrder, blending: m.blending, depthWrite: m.depthWrite, depthTest: m.depthTest, visible: shown, layers: o.layers.mask });
      }
    });
    return out;
  }

  // ------------------------------------------------------------------ the switches

  private applySwitchesEachFrame(): void {
    const sm = this.world.renderer.shadowMap;
    if (this.sw.shadowEvery > 1) {
      sm.autoUpdate = false;
      sm.needsUpdate = this.tick % this.sw.shadowEvery === 0;
    } else if (!sm.autoUpdate) sm.autoUpdate = true;
    if (this.sw.late.size || this.sw.early.size || this.lateWas.size) this.applyLate();
  }

  /** The late orders (Low's, round 10; every tier's since round 12) or round 11's early ones on any tier, or each
   *  object's own back. */
  private applyLate(): void {
    const w = this.world;
    const sky = w.sky as (Rec & { dome?: Object3D; massif?: { mesh?: Object3D } }) | undefined;
    const want: Array<[Object3D | undefined, number, number, string]> = [
      [sky?.dome, 50, -10, 'sky'],
      [sky?.massif?.mesh, 49, -9, 'sky'],
      [(w.gullhaven as (Rec & { seaMesh?: Object3D }) | null | undefined)?.seaMesh, 48, -8, 'sea'],
      [(w.midground as (Rec & { shoulder?: Object3D }) | undefined)?.shoulder, 1, 0, 'midground'],
    ];
    for (const [o, late, early, name] of want) {
      if (!o) continue;
      const to = this.sw.early.has(name) ? early : this.sw.late.has(name) ? late : null;
      if (to !== null) {
        if (!this.lateWas.has(o)) this.lateWas.set(o, o.renderOrder);
        o.renderOrder = to;
      } else if (this.lateWas.has(o)) {
        o.renderOrder = this.lateWas.get(o)!;
        this.lateWas.delete(o);
      }
    }
  }

  /** The bloom chain as the switches have it (the stack's own after each sizing, and again at a switch). */
  private rebuildBloom(): void {
    const post = this.world.post as unknown as Rec & { mips: WebGLRenderTarget[]; ups: WebGLRenderTarget[]; levels: number; outW: number; outH: number };
    const want = this.sw.bloomStart + '/' + this.sw.bloomFormat;
    if (want === this.bloomBuilt && !(want === '2/rgba16f' && post.mips.length === 0)) return;
    this.bloomBuilt = want;
    for (const m of post.mips) m.dispose();
    for (const m of post.ups) m.dispose();
    post.mips = [];
    post.ups = [];
    const r = this.world.renderer;
    const packed = r.capabilities.isWebGL2 && r.extensions.has('EXT_color_buffer_float');
    const small = this.sw.bloomFormat === 'r11g11b10f' && packed;
    const opts = small
      ? { type: UnsignedInt101111Type, format: RGBFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }
      : { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
    // (From a quarter, one level fewer: the chain's coarsest level, and so the widest glow, stays where it was.)
    const levels = this.sw.bloomStart === 4 ? Math.max(2, post.levels - 1) : post.levels;
    let mw = Math.max(1, Math.floor(post.outW / this.sw.bloomStart));
    let mh = Math.max(1, Math.floor(post.outH / this.sw.bloomStart));
    for (let i = 0; i < levels; i++) {
      post.mips.push(new WebGLRenderTarget(mw, mh, opts));
      if (i < levels - 1) post.ups.push(new WebGLRenderTarget(mw, mh, opts));
      mw = Math.max(1, Math.floor(mw / 2));
      mh = Math.max(1, Math.floor(mh / 2));
    }
  }

  /** The after pass's own list: what was moved to its layer (still in the scene, every ancestor visible, none under
   *  another listed) and the rider's parts this frame, lent to the pass in place of the scene's children. */
  private afterView(scene: Scene, hero: Object3D[]): Scene {
    const list: Object3D[] = [];
    const keep = (o: Object3D, set: Set<Object3D>): boolean => {
      for (let p = o.parent; p; p = p.parent) {
        if (!p.visible || set.has(p)) return false;
        if (p === scene) return true;
      }
      return false;
    };
    for (const o of this.afterSet) {
      if (!o.parent) {
        this.afterSet.delete(o);
        continue;
      }
      if (keep(o, this.afterSet)) list.push(o);
    }
    const heroSet = new Set(hero);
    for (const o of hero) if (keep(o, heroSet) && !this.afterSet.has(o)) list.push(o);
    return { children: list, fog: scene.fog, background: scene.background, environment: scene.environment, overrideMaterial: scene.overrideMaterial } as unknown as Scene;
  }
}

/** Opaque draws nearest first within a group and a render order (three's default sorts by material there). */
function zSort(a: { groupOrder: number; renderOrder: number; z: number; id: number }, b: { groupOrder: number; renderOrder: number; z: number; id: number }): number {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;
}

function addMs(map: Map<string, DrawStat>, key: string, ms: number): void {
  const a = map.get(key) ?? { n: 0, ms: 0, timed: 0, tris: 0 };
  a.ms += ms;
  a.timed++;
  map.set(key, a);
}

/** What a draw draws: its nearest named ancestor (with its own kind when that is not itself) and its material. */
function labelOf(o: Object3D, m: Material): string {
  let name = '';
  for (let p: Object3D | null = o; p; p = p.parent) {
    if (p.name) {
      name = p === o ? p.name : `${p.name}/${o.type}`;
      break;
    }
  }
  // (Most of the world's meshes are unnamed under an unnamed root: the material's defines (the toon material's
  // features: HAZARD, STONE, ICE, ...), its first uniforms, the geometry's kind and an instanced mesh's count tell them
  // apart, and the render order places them.)
  const mm = m as Material & { defines?: Record<string, unknown>; uniforms?: Record<string, unknown> };
  const defs = mm && mm.defines ? Object.keys(mm.defines).filter((k) => k !== 'LAMP_AIR').slice(0, 4).join('+') : '';
  const unis = !name && mm && mm.uniforms && !defs ? Object.keys(mm.uniforms).slice(0, 2).join(',') : '';
  const g = (o as Object3D & { geometry?: { type?: string } }).geometry;
  const gt = g && g.type && g.type !== 'BufferGeometry' && g.type !== 'InstancedBufferGeometry' ? ' ' + g.type : '';
  const inst = (o as Object3D & { isInstancedMesh?: boolean }).isInstancedMesh ? ' i' : '';
  const mt = m ? m.type + (m.name ? ' ' + m.name : '') + (defs ? ' ' + defs : '') + (unis ? ' {' + unis + '}' : '') : '';
  return `${name || o.type}${inst}${gt} [${mt}] o${o.renderOrder}`;
}

function trisOf(g: Rec, o: Rec, group: Rec | null): number {
  const index = g.index as { count: number } | null;
  const pos = (g.attributes as Record<string, { count: number }>)?.position;
  let n = group && typeof group.count === 'number' ? (group.count as number) : index ? index.count : pos ? pos.count : 0;
  const dr = g.drawRange as { start: number; count: number } | undefined;
  if (dr && Number.isFinite(dr.count)) n = Math.min(n, dr.count);
  const gi = (g as { instanceCount?: number }).instanceCount;
  const inst = o.isInstancedMesh ? (o.count as number) : typeof gi === 'number' && Number.isFinite(gi) ? gi : 1;
  return o.isPoints ? 0 : Math.round((n / 3) * inst);
}

function scaleOf(w: WorldLike): number {
  const k = (w.post as Rec).resScale;
  return typeof k === 'number' ? k : NaN;
}

function tierOf(): string {
  const app = (globalThis as unknown as { __gs?: { tiers?: { tier?: string } } }).__gs;
  return app?.tiers?.tier ?? '';
}

function zOf(): number {
  const app = (globalThis as unknown as { __gs?: { run?: { sim?: { s?: { z?: number } } } } }).__gs;
  const z = app?.run?.sim?.s?.z;
  return typeof z === 'number' ? z : NaN;
}

/** Installs the probe on a world (world.ts devPipe, dev server only): `world.g0` and `window.__g0`. */
export function install(world: unknown, q: URLSearchParams): PassProbe {
  const probe = new PassProbe(world as WorldLike);
  (world as { g0?: PassProbe }).g0 = probe;
  (globalThis as unknown as { __g0?: PassProbe }).__g0 = probe;
  if (q.has('g0')) probe.fromQuery(q.get('g0') || 'on');
  return probe;
}
