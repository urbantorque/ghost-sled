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
/** Headroom to step up: the frame's own main-thread work (scripts, the render's command encoding)
 *  under this at the 90th percentile, frames on vsync, held for HEADROOM_S seconds. Stepping up
 *  costs more of both CPU and GPU, so the bar sits at well under half the 60 Hz budget. */
const HEADROOM_MS = 6.5;
const HEADROOM_S = 6;
/** The step into Ultra asks for the same headroom held twice as long. */
const HEADROOM_ULTRA_S = 12;

/** The results stand this long (ms) before a tier change may take them: each is some 4 s of compiling in a browser that has
 *  not seen the tier, and a press of Ride waits for it (DECISIONS 532: the second race of every new player on a slow
 *  machine started 4 s late). The resolution scaler answers the slow frames meanwhile. */
export const TIER_REST_MS = 20000;

/** Whether the tier may change now: on the boot and the title, and on results nobody is about to leave. Never in a run. */
export function tierMayStep(phase: string, now: number, resultsAt: number): boolean {
  return phase === 'title' || phase === 'boot' || (phase === 'results' && now - resultsAt >= TIER_REST_MS);
}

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
  locked = false;
  /** Round 11 (the smooth1 lane): seconds left in which no step is taken (a switch: no tier step in its first 10 s, so the
   *  new place's first seconds, which every place draws heavier, never read as a reason to leave the tier). */
  private held = 0;
  /** Round 11: the resolution scaler can still draw fewer pixels (app.ts sets it each frame). Frames that run long
   *  while the main thread's work is well inside them are the GPU's: the scaler answers them first, and the tier steps
   *  down only once it has no room left. Until round 11 a GPU-bound title stepped the tier: the Old Run's on this laptop
   *  went to Low under a second veil (notes/r11-perf.md 1b). */
  scalerRoom = false;
  /** Round 11: the GPU's 90th percentile frame (ms) where the browser times it, else NaN (app.ts sets it each frame). A
   *  step up asks for room on the GPU too: the headroom rule's main-thread work says nothing of a GPU's fill rate. */
  gpuP90 = Number.NaN;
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

  /** Round 11: no step for `seconds` (a switch), the window cleared so they are judged afresh after. */
  hold(seconds: number): void {
    this.held = Math.max(this.held, seconds);
    this.samples.length = 0;
    this.works.length = 0;
    this.span = 0;
    this.goodTime = 0;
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
    this.before = this.tier;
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
    if (this.held > 0) {
      this.held -= dt;
      return;
    }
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
    // (Round 11: frames the GPU holds, with the scaler still able to draw fewer pixels, are the scaler's to answer.)
    const median = quantileOf(this.samples, k, n, 0.5);
    const gpuBound = this.scalerRoom && quantileOf(this.works, k, n, 0.5) < median * 0.6;
    if (idx > 0 && median > 19.5 && !gpuBound) return this.down(idx);
    // Judder steps down too: a GPU just over budget alternates 16.7 and 33.3 ms frames, which keeps
    // the median at 16.7 while the run plays at ~50 fps. More than 15% missed frames over the whole
    // window counts; the long window keeps one-off hitches (chunk builds, shader warm-up) from
    // tripping it.
    let long = 0;
    // (Round 11, the perf2 lane: by index. A for-of over an array of doubles boxes each one: 3.8 KB a call here.)
    for (let i = 0; i < n; i++) if (this.samples[i] > LONG_MS) long++;
    const full = this.span >= WINDOW - 0.25;
    const judderGpu = this.scalerRoom && quantileOf(this.works, 0, n, 0.5) < quantileOf(this.samples, 0, n, 0.5) * 0.6;
    if (idx > 0 && full && long > n * 0.15 && !judderGpu) return this.down(idx);
    // Headroom: the work is light and the frames are on time (as good as no long frames).
    const up = idx + 1 <= ORDER.indexOf(this.ceiling) ? ORDER[idx + 1] : undefined;
    if (up && this.upgradesLeft > 0 && !this.failed.has(up) && full && long <= n * 0.02) {
      const w = quantileOf(this.works, 0, n, 0.9);
      // (Round 11: and the GPU's frame well inside the budget where it is timed: 60% of a 60 Hz frame.)
      if (w < HEADROOM_MS && !(this.gpuP90 >= 10)) {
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

  /** The tier the last step left, until it is put back. */
  private before: Tier | null = null;

  /** Puts back the tier the last step left and asks for the step again at the next safe point: a race asked for while the
   *  new tier compiles starts at once on the old one, compiled already (app.ts runAgain). */
  undo(): void {
    const was = this.before;
    const to = this.tier;
    if (was === null || this.locked) return;
    if (!this.failed.delete(was)) this.upgradesLeft++;
    this.set(was);
    this.before = null;
    this.pending = to;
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

}

/** Round 10 (P3, the smooth lane): the drawing buffer's scales the resolution scaler steps through, under the tier's own
 *  pixel ratio (1 is the tier as it is). */
export const RENDER_SCALES = [1, 0.85, 0.72, 0.6] as const;
/** Round 11 (the perf2 lane, DECISIONS 436): the lowest scale each tier may draw at. */
export const TIER_FLOOR: Readonly<Record<Tier, number>> = { low: 0.6, medium: 0.85, high: 0.6, ultra: 0.6 };
/** Seconds of frames the scaler judges by, and how long a scale must hold the frames on time before the next one up
 *  is tried (three times as long for a scale it left within the last half minute). */
const SCALE_WINDOW = 2;
const SCALE_UP_S = 4;
const SCALE_RETRY_S = 30;

/** Round 11 (the smooth1 lane): judged on the GPU's own time (gputimer.ts), where the browser times it. A 60 Hz frame is
 *  16.7 ms: the scaler steps down when the GPU's median frame passes GPU_HI or GPU_JUDDER_SHARE of its frames pass
 *  GPU_JUDDER, and back up when the scale above would come in under GPU_UP. What the scale above would cost is what the
 *  last step between the two measured (the GPU's frame at one against the other, for RATIO_FRESH_S), and with none as
 *  fresh as that, the same as here: so it is tried, and a try that fails waits twice as long for the next. How much of
 *  the GPU's frame the pixels hold changes from place to place: on this laptop a step from 1 to 0.72 took Frostfang's
 *  heavy first 400 m on Medium from 20 or 21 ms to 15, and High's next kilometre not at all (notes/r11-smooth1.md 2).
 *  Kept 30 s, a ratio measured in the heavy stretch held High at 0.6 for half a minute after it (final1/m-high-A1). */
const GPU_HI = 16.4;
const GPU_JUDDER = 17.5;
const GPU_JUDDER_SHARE = 0.3;
const GPU_UP = 16;
/** DECISIONS 447: a step down by the GPU only while the main thread's own work (its median over the GPU's window) is
 *  under this share of the GPU's frame. The timer's query spans the frame's commands from the first to the last, so on a
 *  main thread slower than the GPU (Low at 6x, a weak CPU) it times the thread's pace, a step down saves nothing, and the
 *  scaler walked 1, 0.85, 0.72, 0.6 and back, ten sizes in 45 s against round 10's two (shots/r11/main/fix3). A frame
 *  the CPU holds is not helped by fewer pixels: round 10's frames rule, kept for the GPU's. */
const GPU_CPU_SHARE = 0.7;
const RATIO_FRESH_S = 8;
/** Seconds the scale above must be in reach before a step up to it is tried, by the GPU (doubled at each failed try). */
const GPU_UP_S = 2;
/** Seconds of the GPU's times the scaler judges by. */
const GPU_WINDOW = 1;
/** The GPU's times count while one has come in within this many seconds (a browser without the timer, or a lost
 *  context, falls back to the frames). */
const GPU_FRESH_S = 0.5;
/** Round 11: never locked after one try. A step down taken back (fewer pixels were not what the frame waited on) waits
 *  DEEPER_RETRY_S before the scaler goes that deep again. A step up taken back within UP_FAILED_S doubles the wait
 *  before the next try at that scale, from SCALE_UP_S up to UP_RETRY_MAX_S. */
const DEEPER_RETRY_S = 30;
const UP_FAILED_S = 6;
const UP_RETRY_MAX_S = 120;

/** A scratch array for quantiles: a typed array boxes nothing (the controllers' sorts with a comparator were 2.3 MB a
 *  second of a run's garbage, notes/r11-perf.md 7b). */
const scratch = new Float64Array(4096);

/** The q quantile of a[from..to), NaN entries as Infinity (so unmeasured work never counts as room): the element a sort
 *  would put at floor(n q), found in place (Hoare's select) rather than sorted. Round 11 (the perf2 lane): the typed
 *  array's sort copied its window each call, and its subarray was a new view: 0.46 MB a second of a run's garbage at
 *  four quantiles a frame (notes/r11-perf2.md 2). */
export function quantileOf(a: readonly number[], from: number, to: number, q: number): number {
  const n = Math.min(to - from, scratch.length);
  if (n <= 0) return 0;
  const s = scratch;
  for (let i = 0; i < n; i++) {
    const x = a[from + i];
    // (Stored, then mended: a choice between Infinity and the double boxed every value, 3.8 KB a call.)
    s[i] = x;
    if (x !== x) s[i] = Infinity;
  }
  const k = Math.min(n - 1, Math.floor(n * q));
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const pivot = s[(lo + hi) >> 1];
    let i = lo;
    let j = hi;
    while (i <= j) {
      while (s[i] < pivot) i++;
      while (s[j] > pivot) j--;
      if (i <= j) {
        const t = s[i];
        s[i] = s[j];
        s[j] = t;
        i++;
        j--;
      }
    }
    if (k <= j) hi = j;
    else if (k >= i) lo = i;
    else break;
  }
  return s[k];
}

/**
 * Round 10 (P3, the smooth lane): holds a frame-time target on every tier by drawing fewer pixels when the GPU is what
 * holds the frame, never by recompiling (a tier change rebuilds the scene; this only resizes the drawing buffer and
 * the passes' targets). It steps down a scale at once when the frames run long while the main thread's own work is
 * well inside them (a frame the CPU holds is not helped by fewer pixels, and is the tier's to answer, between runs),
 * and back up one scale at a time once the frames have held on time for a while.
 *
 * Round 11 (the smooth1 lane, notes/r11-perf.md 3b): where the browser times the GPU (gpu(), gputimer.ts) it is judged
 * on the GPU's own milliseconds instead. By the frames alone, on a 60 Hz screen a GPU a little over budget keeps the
 * median frame at 16.7 ms at any scale, so no step could show a gain: it was taken back 2.5 to 3 s later every time,
 * and the scaler then locked for the tier. By the GPU's time a step shows what it saved, a step up is tried when its
 * pixels say it fits, and nothing locks: a step that failed is tried again later, later each time it fails.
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
  /** Round 10 (DECISIONS 426): the median frame (ms) at the scale just left for this one, until this one has been
   *  judged by a full window; NaN when no step down waits on its verdict. (Round 11: the GPU's median, by the GPU.) */
  private downFrom = NaN;
  /** The deepest scale (index) the scaler goes to until `deeperAt` (its clock): a step down that did not make the frames
   *  faster is taken back (a frame the CPU holds, read as the GPU's: Low at 6x went to 0.6 and stayed there). Until
   *  round 11 that held for the tier. */
  private floor = RENDER_SCALES.length - 1;
  private deeperAt = -Infinity;
  /** Round 11 (the perf2 lane): the GPU's median at the scale a take-back left, until the first full second back above
   *  has checked it (NaN when none waits); and when a take-back was last found wrong and let go. */
  private backFrom = NaN;
  private backFreedAt = -Infinity;
  /** Round 11: the GPU's times (ms) of the last GPU_WINDOW seconds, oldest first, with when each came in. */
  private gpus: number[] = [];
  private gpuAt: number[] = [];
  /** DECISIONS 447: the main thread's work (ms) of the frames judged by the GPU, over the same window, with when. */
  private gworks: number[] = [];
  private gworkAt: number[] = [];
  private lastGpu = -Infinity;
  /** Round 11: how long each scale must be in reach before a step up to it is tried by the GPU (GPU_UP_S, doubled at
   *  each failed try), and when the last step up came. */
  private upHold: number[] = RENDER_SCALES.map(() => GPU_UP_S);
  private upAt = -Infinity;
  /** Round 11: the GPU's median at the scale before the last step (judged by the first full second after it), and that
   *  step's index; then, for each scale, the GPU's frame there against the scale above as the last step between them
   *  measured, and when. */
  private stepFrom = NaN;
  private stepFromI = 0;
  private ratio: number[] = RENDER_SCALES.map(() => NaN);
  private ratioAt: number[] = RENDER_SCALES.map(() => -Infinity);
  /** Round 11 (the perf2 lane, DECISIONS 436): the deepest scale (index) the tier may go to: Medium's floor is 0.85
   *  (it held 60 at 1 on this laptop, and a softer frame there is a look no critic picked); every other tier all four. */
  private deepest = RENDER_SCALES.length - 1;
  onChange: ((scale: number) => void) | null = null;

  get scale(): number {
    return RENDER_SCALES[this.i];
  }

  /** Round 11 (the perf2 lane): the tier the scaler holds the frame for (its floor: TIER_FLOOR). A scale under the new
   *  floor is left at once. */
  setTier(t: Tier): void {
    this.deepest = Math.max(0, (RENDER_SCALES as readonly number[]).indexOf(TIER_FLOOR[t]));
    if (this.i > this.deepest) this.go(this.deepest);
  }

  /** Round 11: the GPU's times are what it is judged on (a time has come in within GPU_FRESH_S). */
  get byGpu(): boolean {
    return this.clock - this.lastGpu < GPU_FRESH_S;
  }

  /** Round 11: the scaler could still draw fewer pixels now (the tier controller lets it answer slow frames first). */
  get hasRoom(): boolean {
    return this.i < this.deepest && (this.i < this.floor || this.clock >= this.deeperAt);
  }

  /** Round 11: the GPU's 90th percentile frame (ms) over the last second where it is timed, else NaN. */
  get gpuP90(): number {
    return this.byGpu && this.gpus.length >= 8 ? quantileOf(this.gpus, 0, this.gpus.length, 0.9) : NaN;
  }

  /** Round 11: judges nothing for `seconds`, its windows cleared: a place's first draws (a new world, a compile behind
   *  the veil just ended) run its GPU 3 to 5 ms heavier for a few seconds (notes/r11-perf.md 3f), and a step judged on
   *  them, or a step's verdict, was the place's first seconds and not its scale. */
  pause(seconds: number): void {
    this.wait = Math.max(this.wait, seconds);
    this.samples.length = 0;
    this.works.length = 0;
    this.gpus.length = 0;
    this.gpuAt.length = 0;
    this.gworks.length = 0;
    this.gworkAt.length = 0;
    this.span = 0;
    this.goodTime = 0;
    this.downFrom = NaN;
    this.stepFrom = NaN;
    this.backFrom = NaN;
  }

  /** Back to the full scale, the window cleared (a tier change: the new tier is judged afresh). */
  reset(): void {
    this.downFrom = NaN;
    this.backFrom = NaN;
    this.floor = RENDER_SCALES.length - 1;
    this.deeperAt = -Infinity;
    for (let k = 0; k < this.upHold.length; k++) {
      this.upHold[k] = GPU_UP_S;
      this.ratio[k] = NaN;
      this.ratioAt[k] = -Infinity;
    }
    this.stepFrom = NaN;
    this.go(0);
  }

  private go(i: number): void {
    const changed = i !== this.i;
    this.i = i;
    this.samples.length = 0;
    this.works.length = 0;
    this.gpus.length = 0;
    this.gpuAt.length = 0;
    this.gworks.length = 0;
    this.gworkAt.length = 0;
    this.span = 0;
    this.goodTime = 0;
    this.wait = 1;
    if (changed) this.onChange?.(this.scale);
  }

  /** Round 11: one frame's GPU time (ms), as the timer reports it, a frame or two late. Kept only once the wait after a
   *  change is over: the frames before it were drawn at the scale before, or carry the resize's own long frame. */
  gpu(ms: number): void {
    if (!(ms >= 0) || !Number.isFinite(ms)) return;
    this.lastGpu = this.clock;
    if (this.wait > 0) return;
    this.gpus.push(ms);
    this.gpuAt.push(this.clock);
    // (Trimmed here too: a probe that holds frame() off would otherwise keep them all.)
    if (this.gpus.length > 600) {
      this.gpus.shift();
      this.gpuAt.shift();
    }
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
    if (this.byGpu) {
      this.gworks.push(workMs);
      this.gworkAt.push(this.clock);
      return this.frameByGpu(dt);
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
    for (let k = 0; k < n; k++) if (this.samples[k] > LONG_MS) long++;
    const frameMs = quantileOf(this.samples, 0, n, 0.5);
    const workMs50 = quantileOf(this.works, 0, n, 0.5);
    const slow = frameMs > 19.5 || long > n * 0.15;
    const full = this.span >= SCALE_WINDOW - 0.25;
    // (Round 10, DECISIONS 426: a step down is judged by a full window at the new scale before anything else. If the
    // frames are not at least 8% faster, fewer pixels were not what they waited on: the step is taken back and the
    // scaler goes no deeper (round 11: for DEEPER_RETRY_S). The work below is the frame callback's alone, so the style,
    // layout and paint after it, and a throttled CPU's pauses, can read as the GPU's.)
    if (!Number.isNaN(this.downFrom)) {
      if (!full) return;
      const gained = frameMs < this.downFrom * 0.92;
      this.downFrom = NaN;
      if (!gained) return this.takeBack();
    }
    // (The GPU holds the frame: the main thread's own work is under 60% of it. Unmeasured work counts as the CPU's.)
    if (slow && workMs50 < frameMs * 0.6 && this.hasRoom) {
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

  /** Round 11: a frame judged on the GPU's times of the last second. */
  private frameByGpu(dt: number): void {
    const g = this.gpus;
    while (g.length && this.clock - this.gpuAt[0] > GPU_WINDOW) {
      g.shift();
      this.gpuAt.shift();
    }
    const w = this.gworks;
    while (w.length && this.clock - this.gworkAt[0] > GPU_WINDOW) {
      w.shift();
      this.gworkAt.shift();
    }
    const n = g.length;
    const span = n ? this.clock - this.gpuAt[0] : 0;
    if (span < GPU_WINDOW * 0.75 || n < 8) return;
    const g50 = quantileOf(g, 0, n, 0.5);
    let over = 0;
    for (let k = 0; k < n; k++) if (g[k] > GPU_JUDDER) over++;
    const slow = g50 > GPU_HI || over > n * GPU_JUDDER_SHARE;
    // (A step down is judged by a full second at the new scale first. By the GPU a frame its pixels hold shows it at
    // once; one that saved nothing at all is not the pixels', and is taken back. Less than that is not judged: the place
    // moves the GPU as much as a step does, and the next step down or up follows the GPU either way.)
    // (The first full second after a step measures it: the GPU's frame here against the scale it came from.)
    if (!Number.isNaN(this.stepFrom)) {
      if (span < GPU_WINDOW * 0.9) return;
      const lo = Math.max(this.i, this.stepFromI);
      // (Measured only between neighbours: a jump of two says nothing of either step.)
      if (this.stepFrom > 0 && Math.abs(this.i - this.stepFromI) === 1) {
        this.ratio[lo] = lo === this.i ? g50 / this.stepFrom : this.stepFrom / g50;
        this.ratioAt[lo] = this.clock;
      }
      this.stepFrom = NaN;
    }
    // (Round 11, the perf2 lane: a take-back is checked by the first full second back above. Where that runs over what
    // the step's own second measured, the step had saved after all, and the place had grown heavier under it: a run's
    // first seconds on Pinecrest at High here, 23.5 ms at 0.85 judged against 21.3 before the step, then 29.4 back at 1,
    // where the hold kept it half a minute at 47 fps (notes/r11-perf2.md 4c). The hold is let go, once in
    // DEEPER_RETRY_S, so a place whose GPU swings as much as a step does cannot see-saw.)
    if (!Number.isNaN(this.backFrom)) {
      if (span < GPU_WINDOW * 0.9) return;
      const saved = this.backFrom < g50 * 0.97;
      this.backFrom = NaN;
      if (saved) {
        this.floor = RENDER_SCALES.length - 1;
        this.deeperAt = -Infinity;
        this.backFreedAt = this.clock;
      }
    }
    if (!Number.isNaN(this.downFrom)) {
      const gained = g50 < this.downFrom * 0.97;
      this.downFrom = NaN;
      if (!gained) return this.takeBack(g50);
    }
    // (DECISIONS 447: and only a frame the GPU holds: the main thread's own work well inside the GPU's time. Unmeasured
    // work counts as the CPU's, as it does by the frames.)
    if (slow && this.hasRoom && w.length > 0 && quantileOf(w, 0, w.length, 0.5) < g50 * GPU_CPU_SHARE) {
      // (A step up taken back this soon was a try that failed: that scale waits twice as long before the next.)
      if (this.clock - this.upAt < UP_FAILED_S) this.upHold[this.i] = Math.min(UP_RETRY_MAX_S, this.upHold[this.i] * 2);
      this.upAt = -Infinity;
      this.leftAt[this.i] = this.clock;
      // (Far over, two scales at once: High's heavy first seconds here ran at 22 to 27 ms, and each step costs a
      // second of waiting and judging before the next.)
      const two = g50 > GPU_HI * 1.3 && this.i + 2 <= this.deepest && (this.i + 2 <= this.floor || this.clock >= this.deeperAt);
      this.step(this.i + (two ? 2 : 1), g50);
      this.downFrom = g50;
      return;
    }
    if (this.i > 0 && !slow) {
      // (The scale above: as the last step between the two measured it, while that is fresh; else the same as here, a try.)
      const r = this.ratio[this.i];
      const fresh = this.clock - this.ratioAt[this.i] < RATIO_FRESH_S && r > 0.3 && r <= 1.05;
      if ((fresh ? g50 / r : g50) < GPU_UP) {
        this.goodTime += dt;
        if (this.goodTime > this.upHold[this.i - 1]) {
          this.step(this.i - 1, g50);
          this.upAt = this.clock;
        }
        return;
      }
    }
    this.goodTime = 0;
  }

  /** A step by the GPU, measured by the first full second after it (frameByGpu). */
  private step(i: number, g50: number): void {
    const from = this.i;
    this.go(i);
    this.stepFrom = g50;
    this.stepFromI = from;
  }

  /** A step down that did not make the frames faster goes back up, and the scaler goes no deeper for a while. (Round 11,
   *  the perf2 lane: by the GPU, `at` is its median at the scale left, for the check above.) */
  private takeBack(at = NaN): void {
    this.floor = this.i - 1;
    this.deeperAt = this.clock + DEEPER_RETRY_S;
    this.go(this.i - 1);
    this.stepFrom = NaN;
    if (this.clock - this.backFreedAt >= DEEPER_RETRY_S) this.backFrom = at;
  }
}
