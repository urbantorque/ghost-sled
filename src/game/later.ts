// Round 10, the load lane (P2): the work the first script leaves for after the title's first frame. The sound engine,
// the bundled pools' records and the later screens' chunks are fetched and built here, one piece at a time in the
// browser's idle time, so none of it lands on the first frame, on a frame of the title's reel, or in front of a click.
// A piece that is needed sooner is simply asked for directly (its loader is shared, so it runs once): a Ride or a
// switch never waits on this queue, only on the piece it needs.

type Job = () => unknown;

const jobs: Job[] = [];
let open = false;
let busy = false;

type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; requestAnimationFrame?: (f: () => void) => number };

/** The longest a piece waits for an idle moment (ms): a page that is never idle (a busy phone) still gets them. */
const IDLE_TIMEOUT_MS = 1500;

function idle(f: () => void): void {
  const w = globalThis as unknown as IdleWindow;
  if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(f, { timeout: IDLE_TIMEOUT_MS });
  else setTimeout(f, 40);
}

function pump(): void {
  if (!open || busy || jobs.length === 0) return;
  busy = true;
  idle(() => {
    const job = jobs.shift();
    let done: unknown;
    try {
      done = job?.();
    } catch {
      done = null;
    }
    // A piece that loads a chunk holds the queue until it is in, so two never evaluate in one idle period.
    void Promise.resolve(done)
      .catch(() => undefined)
      .then(() => {
        busy = false;
        pump();
      });
  });
}

/** Queues a piece of work for after the title's first frame, in the order asked. */
export function later(job: Job): void {
  jobs.push(job);
  pump();
}

/** Opens the queue once the first frame is on screen (two animation frames from now). */
export function openLater(): void {
  const w = globalThis as unknown as IdleWindow;
  const go = (): void => {
    open = true;
    pump();
  };
  if (typeof w.requestAnimationFrame !== 'function') return go();
  w.requestAnimationFrame(() => w.requestAnimationFrame?.(go));
}
