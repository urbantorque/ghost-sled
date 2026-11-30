// Round 11 (the smooth1 lane, P1): the GPU's own time for each frame, where the browser can say it
// (EXT_disjoint_timer_query_webgl2: Chrome and Edge on the desk; not Safari, nor some phones). The resolution scaler judges
// by it (quality.ts): on a 60 Hz screen the frame interval reads the same 16.7 ms whether the GPU has room or not, so a
// step down could never show a gain (notes/r11-perf.md 3b).
//
// One query a frame, around the whole frame (app.ts frame), read back a frame or two later: a result is never waited on.
// A frame whose query cannot start (one already open, eight still in flight, a lost context) is simply not timed. A
// disjoint (the GPU's clock reset, or a power change) drops every result in flight.

type TimerExt = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

/** Results in flight at most: past this a frame goes untimed rather than queue more. */
const IN_FLIGHT = 8;

export class GpuTimer {
  private readonly gl: WebGL2RenderingContext | null;
  private ext: TimerExt | null;
  private open: WebGLQuery | null = null;
  private readonly pending: Array<{ q: WebGLQuery; tag: number }> = [];
  private readonly spare: WebGLQuery[] = [];
  /** The tag of the frame whose query began last (-1 when the last frame was not timed). For probes: onSample names it. */
  lastTag = -1;
  /** Each result as it comes in, with its frame's tag (for probes; the game reads poll's). */
  onSample: ((ms: number, tag: number) => void) | null = null;

  constructor(gl: WebGLRenderingContext | WebGL2RenderingContext) {
    const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    this.gl = two ? gl : null;
    this.ext = this.gl ? (this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null) : null;
  }

  /** The browser times the GPU here. */
  get available(): boolean {
    return this.ext !== null;
  }

  /** The frame `tag` starts: its query opens (if it can). */
  begin(tag: number): void {
    this.lastTag = -1;
    const gl = this.gl;
    if (!gl) return;
    if (gl.isContextLost()) return this.drop();
    // (A context back from a loss: its extension is asked for anew.)
    if (this.restore) {
      this.restore = false;
      this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null;
    }
    const ext = this.ext;
    if (!ext || this.open || this.pending.length >= IN_FLIGHT) return;
    // (Another's query open on the target, a probe's, would make this one an error: the frame goes untimed.)
    if (gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return;
    const q = this.spare.pop() ?? gl.createQuery();
    if (!q) return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    this.open = q;
    this.lastTag = tag;
  }

  /** The frame is over: its query closes. */
  end(): void {
    const q = this.open;
    if (!q || !this.gl || !this.ext) return;
    this.open = null;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.pending.push({ q, tag: this.lastTag });
  }

  /** The results that have come in, oldest first, each through `cb` (ms). */
  poll(cb: (ms: number) => void): void {
    const gl = this.gl;
    const ext = this.ext;
    if (!gl || !ext || this.pending.length === 0) return;
    if (gl.isContextLost()) return this.drop();
    if (!gl.getQueryParameter(this.pending[0].q, gl.QUERY_RESULT_AVAILABLE)) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean;
    while (this.pending.length && gl.getQueryParameter(this.pending[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const { q, tag } = this.pending.shift()!;
      const ns = gl.getQueryParameter(q, gl.QUERY_RESULT) as number;
      this.spare.push(q);
      if (disjoint) continue;
      const ms = ns / 1e6;
      cb(ms);
      this.onSample?.(ms, tag);
    }
  }

  /** A lost context's queries are gone with it: start again once it is back (begin asks for the extension anew). */
  private drop(): void {
    this.open = null;
    this.pending.length = 0;
    this.spare.length = 0;
    this.restore = true;
  }
  private restore = false;
}
