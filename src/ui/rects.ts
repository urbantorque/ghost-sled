import type { ScreenRect } from './contract';

// Round 10, the load2 lane (notes/r10-load2.md): the occluder rects' two writers, apart from the HUD, so the title's
// panels are measured (title.ts, ui.ts) without the run's UI in the first script (ui.ts loadRun). hud.ts exports them
// as before.

/** Writes a padded box (CSS px) into the reused slot `out[n]`; returns the new count. */
export function pushBox(out: ScreenRect[], n: number, x0: number, y0: number, x1: number, y1: number): number {
  if (!(x1 > x0 && y1 > y0)) return n;
  let o = out[n];
  if (!o) {
    o = { x0: 0, y0: 0, x1: 0, y1: 0 };
    out[n] = o;
  }
  o.x0 = x0 - 4;
  o.y0 = y0 - 4;
  o.x1 = x1 + 4;
  o.y1 = y1 + 4;
  return n + 1;
}

/** Writes an element's padded viewport rect into the reused slot `out[n]`; returns the new count. */
export function pushRect(out: ScreenRect[], n: number, el: Element): number {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return n;
  let o = out[n];
  if (!o) {
    o = { x0: 0, y0: 0, x1: 0, y1: 0 };
    out[n] = o;
  }
  // A little padding: a tag that only grazes a pill still reads as clutter.
  o.x0 = r.left - 4;
  o.y0 = r.top - 4;
  o.x1 = r.right + 4;
  o.y1 = r.bottom + 4;
  return n + 1;
}
