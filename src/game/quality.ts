import type { Tier } from '../render/postfx/tiers';

// Automatic quality tiers chosen by measuring frame times. Starts from a device-based guess, steps
// down quickly when frames run long, and steps up (at most twice a session, and never back to a tier
// it has already left for running long) when the frame's own work leaves plenty of room.
//
// Ultra (round 7) is above High and is never the guess. The controller steps into it only under a
// ceiling of 'ultra', which autoCeiling() gives to a discrete GPU by name and to nothing else: the
// headroom rule measures the main thread's work, which says nothing of a GPU's fill rate, so on an
// integrated GPU a step up to Ultra would be a rebuild's hitch, a second of long frames and a step
// back down, in the middle of a run. There, and on any GPU the browser will not name, Ultra is the
// player's own choice in the settings (or ?tier=ultra).

const ORDER: Tier[] = ['low', 'medium', 'high', 'ultra'];

export type GpuClass = 'software' | 'integrated' | 'discrete' | 'unknown';

/** What kind of GPU a WEBGL_debug_renderer_info name is (lower-cased). Discrete only on a name known to
 *  be one: a desktop or laptop GeForce RTX or GTX 10 and 16 series and up, a Radeon RX, an Arc A or B
 *  card. An Apple GPU is integrated however strong, and a masked or unrecognised name is unknown: both
 *  are left at High. */
export function gpuClass(name: string): GpuClass {
  const n = name.toLowerCase();
  if (!n) return 'unknown';
  if (/swiftshader|llvmpipe|software|basic render/.test(n)) return 'software';
  if (/\brtx\b|rtx ?\d|gtx ?1[06]\d\d|gtx ?(titan|9[78]0)|radeon ?(\(tm\) ?)?(rx|pro w) ?\d|arc ?(\(tm\) ?)?(pro )?[ab]\d{3}/.test(n)) return 'discrete';
  if (/intel|mali|adreno|powervr|apple|radeon|geforce|nvidia|amd/.test(n)) return 'integrated';
  return 'unknown';
}

/** The highest tier the automatic controller may reach on this GPU. */
export function autoCeiling(name: string): Tier {
  return gpuClass(name) === 'discrete' ? 'ultra' : 'high';
}

/** The automatic controller's ceiling on this device. */
export function deviceCeiling(): Tier {
  return autoCeiling(gpuName());
}

/** Round 10 (the smooth lane, DECISIONS 413): how high the automatic controller climbs by itself from `start` on a GPU
 *  of this name. Only a discrete GPU by name climbs (to Ultra, between runs). Anything else starts at its guess and
 *  only ever steps down: on this laptop's integrated GPU every step up to High came back down 5 to 36 s later, each a
 *  whole-scene rebuild in the middle of a ride (notes/r10-perf.md 4). */
export function climbCeiling(name: string, start: Tier): Tier {
  return gpuClass(name) === 'discrete' ? 'ultra' : start;
}

/** The climb ceiling on this device (climbCeiling with the browser's GPU name). */
export function deviceClimbCeiling(start: Tier): Tier {
  return climbCeiling(gpuName(), start);
}

export function guessTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const touch = matchMedia('(pointer: coarse)').matches;
  const gpu = gpuName();
  if (mem <= 2 || cores <= 2 || /swiftshader|llvmpipe|software|basic render/.test(gpu)) return 'low';
  // Integrated laptop GPUs share memory bandwidth with the CPU: High's MSAA and 2048 shadows sit
  // right at the 60 Hz budget there, so start on Medium instead of stepping down mid-run.
  if (touch || mem <= 4 || cores <= 4 || /intel|mali|adreno|powervr/.test(gpu)) return 'medium';
  return 'high';
}

/** The GPU's name, lower-cased, where the browser reports it (empty otherwise). */
function gpuName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = gl && ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return name.toLowerCase();
  } catch {
    return '';
  }
}

/** Seconds of frames the controller keeps (the judder window), and how many it needs before the
 *  median rule may step down (time, not a frame count: at 30 fps 90 frames took 3 s). */
const WINDOW = 4;
const MEDIAN_AFTER = 1.5;
/** A frame over this many ms missed a 60 Hz vsync. */
const LONG_MS = 21;
const ascending = (x: number, y: number) => x - y;
/** Headroom to step up: the frame's own main-thread work (scripts, the render's command encoding)
 *  under this at the 90th percentile, frames on vsync, held for HEADROOM_S seconds. Stepping up
 *  costs more of both CPU and GPU, so the bar sits at well under half the 60 Hz budget. */
const HEADROOM_MS = 6.5;
const HEADROOM_S = 6;
/** The step into Ultra asks for the same headroom held twice as long. */
const HEADROOM_ULTRA_S = 12;

export class TierController {
  tier: Tier;
  /** Frame times (ms) over the last WINDOW seconds, oldest first, and the main-thread work (ms) of
   *  each (NaN where unmeasured); `span` is their total in seconds. */
  private samples: number[] = [];
  private works: number[] = [];
  private span = 0;
  private warmup = 1.5;
  private upgradesLeft = 2;
  private goodTime = 0;
  /** Tiers this session stepped down from: never stepped back up to (no see-sawing). */
  private failed = new Set<Tier>();
  /** The work of the frame in flight (frame() to the microtask checkpoint after its callback). */
  private t0 = 0;
  private work = Number.NaN;
  /** The main-thread work (ms) of the frame before the one fed last (NaN where unmeasured): the resolution scaler's. */
  lastWork = Number.NaN;
  private endWork = () => {
    this.work = performance.now() - this.t0;
  };
  private sorted: number[] = [];
  locked = false;
  /** Round 10: a run is on. The tier never changes during one: a step the frames call for waits here (`pending`) and is
   *  taken at the next safe point, when the app calls settle() (the results, the title). A step down outranks a step
   *  up; the measuring goes on meanwhile. */
  inRun = false;
  pending: Tier | null = null;
  onChange: ((t: Tier) => void) | null = null;
  /** The highest tier the controller steps up to by itself ('high' unless the GPU is a discrete one:
   *  deviceCeiling). A forced tier ignores it. */
  ceiling: Tier;

  constructor(initial: Tier, ceiling: Tier = 'high') {
    this.tier = initial;
    this.ceiling = ceiling;
  }

  force(t: Tier | 'auto', guess: Tier): void {
    this.pending = null;
    if (t === 'auto') {
      this.locked = false;
      this.failed.clear();
      this.set(guess);
    } else {
      this.locked = true;
      this.set(t);
    }
  }

  private set(t: Tier): void {
    if (t === this.tier) return;
    this.tier = t;
    this.samples.length = 0;
    this.works.length = 0;
    this.span = 0;
    this.goodTime = 0;
    // The rebuild and the new tier's shaders hitch the next frames.
    this.warmup = 1.2;
    this.onChange?.(t);
  }

  /** Feed one frame's duration in seconds, at the start of the frame. The frame's own work is timed
   *  to the end of its callback (a microtask), or given as `workMs` (tests). Hidden-tab or stalled
   *  frames are ignored. */
  frame(dt: number, workMs?: number): void {
    const measured = this.work;
    this.lastWork = measured;
    this.work = Number.NaN;
    if (workMs === undefined && typeof performance !== 'undefined' && typeof queueMicrotask === 'function') {
      this.t0 = performance.now();
      queueMicrotask(this.endWork);
    }
    // (Round 10: a step that waited for the run takes effect on the first frame out of it.)
    if (!this.inRun && this.pending !== null) {
      this.settle();
      return;
    }
    if (this.locked || document.hidden || dt > 0.1 || dt <= 0) return;
    if (this.warmup > 0) {
      this.warmup -= dt;
      return;
    }
    const ms = dt * 1000;
    this.samples.push(ms);
    // (The work measured is the previous frame's.)
    this.works.push(workMs ?? measured);
    this.span += dt;
    while (this.span - this.samples[0] / 1000 >= WINDOW) {
      this.span -= this.samples.shift()! / 1000;
      this.works.shift();
    }
    const idx = ORDER.indexOf(this.tier);
    const n = this.samples.length;
    if (this.span < MEDIAN_AFTER) return;
    // Frames running long on average over the last MEDIAN_AFTER seconds (a burst of hitches under a
    // second long leaves the median on time).
    let t = 0;
    let k = n;
    while (k > 0 && t < MEDIAN_AFTER) t += this.samples[--k] / 1000;
    if (idx > 0 && this.quantile(this.samples, k, n, 0.5) > 19.5) return this.down(idx);
    // Judder steps down too: a GPU just over budget alternates 16.7 and 33.3 ms frames, which keeps
    // the median at 16.7 while the run plays at ~50 fps. More than 15% missed frames over the whole
    // window counts; the long window keeps one-off hitches (chunk builds, shader warm-up) from
    // tripping it.
    let long = 0;
    for (const s of this.samples) if (s > LONG_MS) long++;
    const full = this.span >= WINDOW - 0.25;
    if (idx > 0 && full && long > n * 0.15) return this.down(idx);
    // Headroom: the work is light and the frames are on time (as good as no long frames).
    const up = idx + 1 <= ORDER.indexOf(this.ceiling) ? ORDER[idx + 1] : undefined;
    if (up && this.upgradesLeft > 0 && !this.failed.has(up) && full && long <= n * 0.02) {
      const w = this.quantile(this.works, 0, n, 0.9);
      if (w < HEADROOM_MS) {
        this.goodTime += dt;
        if (this.goodTime > (up === 'ultra' ? HEADROOM_ULTRA_S : HEADROOM_S)) {
          if (this.inRun) this.pending ??= up;
          else {
            this.upgradesLeft--;
            this.set(up);
          }
        }
        return;
      }
    }
    this.goodTime = 0;
  }

  private down(idx: number): void {
    if (this.inRun) {
      this.pending = ORDER[idx - 1];
      return;
    }
    this.failed.add(this.tier);
    this.set(ORDER[idx - 1]);
  }

  /** Takes the step that waited for the run to end, if any (a step down marks the tier left as failed; a step up
   *  spends one of the session's two). Returns whether the tier changed. */
  settle(): boolean {
    const t = this.pending;
    this.pending = null;
    if (t === null || this.locked || t === this.tier) return false;
    const down = ORDER.indexOf(t) < ORDER.indexOf(this.tier);
    if (down) this.failed.add(this.tier);
    else {
      if (this.failed.has(t) || this.upgradesLeft <= 0) return false;
      this.upgradesLeft--;
    }
    this.set(t);
    return true;
  }

  /** The q quantile of a[from..to) (NaN entries sort last, so unmeasured work never counts as room). */
  private quantile(a: number[], from: number, to: number, q: number): number {
    const s = this.sorted;
    s.length = 0;
    for (let i = from; i < to; i++) s.push(Number.isNaN(a[i]) ? Infinity : a[i]);
    s.sort(ascending);
    return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0;
  }
}

/** Round 10 (P3, the smooth lane): the drawing buffer's scales the resolution scaler steps through, under the tier's own
 *  pixel ratio (1 is the tier as it is). */
export const RENDER_SCALES = [1, 0.85, 0.72, 0.6] as const;
/** Seconds of frames the scaler judges by, and how long a scale must hold the frames on time before the next one up
 *  is tried (three times as long for a scale it left within the last half minute). */
const SCALE_WINDOW = 2;
const SCALE_UP_S = 4;
const SCALE_RETRY_S = 30;

/**
 * Round 10 (P3, the smooth lane): holds a frame-time target on every tier by drawing fewer pixels when the GPU is what
 * holds the frame, never by recompiling (a tier change rebuilds the scene; this only resizes the drawing buffer and
 * the passes' targets). It steps down a scale at once when the frames run long while the main thread's own work is
 * well inside them (a frame the CPU holds is not helped by fewer pixels, and is the tier's to answer, between runs),
 * and back up one scale at a time once the frames have held on time for a while.
 */
export class ResolutionScaler {
  /** Index into RENDER_SCALES. */
  private i = 0;
  private samples: number[] = [];
  private works: number[] = [];
  private span = 0;
  private wait = 1.5;
  private goodTime = 0;
  /** When each scale was last left for running long (seconds on the scaler's own clock), so a scale the GPU could not
   *  hold is not tried again straight away. */
  private leftAt: number[] = RENDER_SCALES.map(() => -Infinity);
  private clock = 0;
  private sorted: number[] = [];
  /** Round 10 (DECISIONS 426): the median frame (ms) at the scale just left for this one, until this one has been
   *  judged by a full window; NaN when no step down waits on its verdict. */
  private downFrom = NaN;
  /** The deepest scale (index) this tier may use: a step down that did not make the frames faster is taken back, and
   *  the tier goes no deeper (a frame the CPU holds, read as the GPU's: Low at 6x went to 0.6 and stayed there). */
  private floor = RENDER_SCALES.length - 1;
  onChange: ((scale: number) => void) | null = null;

  get scale(): number {
    return RENDER_SCALES[this.i];
  }

  /** Back to the full scale, the window cleared (a tier change: the new tier is judged afresh). */
  reset(): void {
    this.downFrom = NaN;
    this.floor = RENDER_SCALES.length - 1;
    this.go(0);
  }

  private go(i: number): void {
    const changed = i !== this.i;
    this.i = i;
    this.samples.length = 0;
    this.works.length = 0;
    this.span = 0;
    this.goodTime = 0;
    this.wait = 1;
    if (changed) this.onChange?.(this.scale);
  }

  /** One frame's duration (s) and the main-thread work of a recent frame (ms, NaN where unmeasured). Hidden-tab and
   *  stalled frames are ignored, as the tier's controller ignores them. */
  frame(dt: number, workMs: number): void {
    if (dt > 0.1 || dt <= 0 || (typeof document !== 'undefined' && document.hidden)) return;
    this.clock += dt;
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.samples.push(dt * 1000);
    this.works.push(workMs);
    this.span += dt;
    while (this.span - this.samples[0] / 1000 >= SCALE_WINDOW) {
      this.span -= this.samples.shift()! / 1000;
      this.works.shift();
    }
    if (this.span < SCALE_WINDOW * 0.5) return;
    const n = this.samples.length;
    let long = 0;
    for (const x of this.samples) if (x > LONG_MS) long++;
    const frameMs = this.quantile(this.samples, 0.5);
    const workMs50 = this.quantile(this.works, 0.5);
    const slow = frameMs > 19.5 || long > n * 0.15;
    const full = this.span >= SCALE_WINDOW - 0.25;
    // (Round 10, DECISIONS 426: a step down is judged by a full window at the new scale before anything else. If the
    // frames are not at least 8% faster, fewer pixels were not what they waited on: the step is taken back and the
    // tier goes no deeper. The work below is the frame callback's alone, so the style, layout and paint after it, and a
    // throttled CPU's pauses, can read as the GPU's.)
    if (!Number.isNaN(this.downFrom)) {
      if (!full) return;
      const gained = frameMs < this.downFrom * 0.92;
      this.downFrom = NaN;
      if (!gained) {
        this.floor = this.i - 1;
        return this.go(this.i - 1);
      }
    }
    // (The GPU holds the frame: the main thread's own work is under 60% of it. Unmeasured work counts as the CPU's.)
    if (slow && workMs50 < frameMs * 0.6 && this.i < this.floor) {
      this.leftAt[this.i] = this.clock;
      this.go(this.i + 1);
      this.downFrom = frameMs;
      return;
    }
    if (this.i > 0 && full && long <= n * 0.02 && frameMs < 17.6) {
      this.goodTime += dt;
      const recent = this.clock - this.leftAt[this.i - 1] < SCALE_RETRY_S;
      if (this.goodTime > SCALE_UP_S * (recent ? 3 : 1)) this.go(this.i - 1);
      return;
    }
    this.goodTime = 0;
  }

  private quantile(a: number[], q: number): number {
    const s = this.sorted;
    s.length = 0;
    for (const x of a) s.push(Number.isNaN(x) ? Infinity : x);
    s.sort(ascending);
    return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0;
  }
}
