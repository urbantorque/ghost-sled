import { RENDER_SCALES } from './quality';

// Round 12 (the g1 lane, G5, notes/r12-g1.md): the figures behind `?fps`'s report card, a run at a time. Made only when
// `?fps` is in the page (ui/fpscard.ts, its own chunk). Every frame's interval and every GPU frame the app's own query
// reads (gputimer.ts, the one the resolution scaler judges by: no new query) go into arrays made once, and nothing is
// made a frame; the figures are sorted once, a frame after the results' first, so the results' first frame carries none
// of it.

/** Frames held a run: five minutes at 60 Hz (a run is two to three). Past it the newest are dropped and counted. */
export const REPORT_FRAMES = 18000;

/** A run's figures, as the card shows them. Times in ms; NaN where nothing was timed (no GPU timer in this browser). */
export interface FrameSummary {
  frames: number;
  /** Frames past REPORT_FRAMES, not held. */
  dropped: number;
  /** The counted frames' intervals added up (s). */
  seconds: number;
  p50: number;
  p95: number;
  longest: number;
  gpuFrames: number;
  gpuP50: number;
  gpuP95: number;
  /** The share of the run's frames drawn at each of RENDER_SCALES (0 to 1, in that order). */
  scales: number[];
}

/** The q quantile of the first n of a sorted array (the element at floor(n q)). */
function at(a: Float32Array, n: number, q: number): number {
  return n > 0 ? a[Math.min(n - 1, Math.floor(n * q))] : Number.NaN;
}

export class FrameReport {
  private readonly dt: Float32Array;
  private readonly gpu: Float32Array;
  /** The sort's own copy: the held figures stay in their order. */
  private readonly work: Float32Array;
  private n = 0;
  private ng = 0;
  private over = 0;
  private longest = 0;
  private total = 0;
  private readonly atScale = new Uint32Array(RENDER_SCALES.length);

  constructor(readonly cap = REPORT_FRAMES) {
    this.dt = new Float32Array(cap);
    this.gpu = new Float32Array(cap);
    this.work = new Float32Array(cap);
  }

  /** A new run: every figure forgotten. */
  reset(): void {
    this.n = 0;
    this.ng = 0;
    this.over = 0;
    this.longest = 0;
    this.total = 0;
    this.atScale.fill(0);
  }

  get frames(): number {
    return this.n;
  }

  /** One frame of the run: its interval (ms) and the scale it was drawn at. */
  frame(ms: number, scale: number): void {
    if (this.n >= this.cap) {
      this.over++;
      return;
    }
    this.dt[this.n++] = ms;
    this.total += ms;
    if (ms > this.longest) this.longest = ms;
    let k = 0;
    for (let i = 1; i < RENDER_SCALES.length; i++) if (Math.abs(RENDER_SCALES[i] - scale) < Math.abs(RENDER_SCALES[k] - scale)) k = i;
    this.atScale[k]++;
  }

  /** One GPU frame (ms) as the app's frame query reads it. */
  gpuFrame(ms: number): void {
    if (this.ng < this.cap) this.gpu[this.ng++] = ms;
  }

  /** The run's figures: each array copied into the sort's own and sorted as numbers (a typed array's sort needs no
   *  comparator, so it boxes nothing). Once a run, on the results' second frame. */
  summary(): FrameSummary {
    const w = this.work;
    w.set(this.dt.subarray(0, this.n));
    w.subarray(0, this.n).sort();
    const p50 = at(w, this.n, 0.5);
    const p95 = at(w, this.n, 0.95);
    w.set(this.gpu.subarray(0, this.ng));
    w.subarray(0, this.ng).sort();
    const all = this.n || 1;
    return {
      frames: this.n,
      dropped: this.over,
      seconds: this.total / 1000,
      p50,
      p95,
      longest: this.n ? this.longest : Number.NaN,
      gpuFrames: this.ng,
      gpuP50: at(w, this.ng, 0.5),
      gpuP95: at(w, this.ng, 0.95),
      scales: Array.from(this.atScale, (c) => c / all),
    };
  }
}

/** What a frame is to the report: the run's own (counted), the run held (a pause: its gap is not counted), the results,
 *  or none of these (the title, home, a reel: a run left that way is forgotten). */
export type FrameKind = 'run' | 'held' | 'results' | 'off';

/** The app's phase as the report reads it. A run's crash and finish are its frames too; a pause holds it. */
export function frameKind(phase: string, paused: boolean): FrameKind {
  if (phase === 'run') return paused ? 'held' : 'run';
  if (phase === 'crashed' || phase === 'finished') return 'run';
  if (phase === 'results') return 'results';
  return 'off';
}

/** What a frame did to the report: nothing, began a run, or made its figures due (the results' second frame). */
export type Watch = 'none' | 'began' | 'due';

/** Which frames a run's report holds, frame to frame. Intervals come from the frames' own timestamps (the game's dt is
 *  held at 100 ms: a longer hitch would read as 100), and only between two frames both counted, so a pause's gap is no
 *  frame of the run, nor is a hidden tab's (gap). GPU times count while the run's own frames are drawn, not a pause's (they come in two or three frames
 *  after their frame, so a run's first two read the title's last: noise beside a run's thousands). */
export class RunWatch {
  readonly report: FrameReport;
  private last = Number.NaN;
  private on = false;
  private resultsFrames = 0;
  private counting = false;

  constructor(cap = REPORT_FRAMES) {
    this.report = new FrameReport(cap);
  }

  /** A run's figures are being gathered. */
  get gathering(): boolean {
    return this.on;
  }

  frame(now: number, kind: FrameKind, scale: number): Watch {
    this.counting = kind === 'run';
    if (kind === 'run') {
      if (!this.on) {
        this.report.reset();
        this.on = true;
        this.resultsFrames = 0;
        this.last = now;
        return 'began';
      }
      if (this.last === this.last) this.report.frame(now - this.last, scale);
      this.last = now;
      return 'none';
    }
    this.last = Number.NaN;
    if (kind === 'results' && this.on && ++this.resultsFrames === 2) {
      this.on = false;
      return 'due';
    }
    if (kind === 'off') this.on = false;
    return 'none';
  }

  gpu(ms: number): void {
    if (this.counting) this.report.gpuFrame(ms);
  }

  /** The page was hidden or shown again: the next frame's interval spans the time away (a hidden tab draws no frames),
   *  so it is no frame of the run. The game pauses on a hidden tab in the run itself, not in its crash or finish beat
   *  (app.ts), whose frames the report counts: the time away would read as the run's longest frame. */
  gap(): void {
    this.last = Number.NaN;
  }
}
