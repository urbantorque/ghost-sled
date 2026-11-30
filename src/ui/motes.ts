import { h } from './dom';
import { reduced } from './motion';

// Round 11 (teach1, T1 and T2: DECISIONS 435, notes/r11-teach0.md 7): charge seen reaching the lantern. Each spirit
// light taken sends a soft marigold mote from the rider to the cell it fills; a style move's share flies from the
// combo's own lantern cell (or the rider, with no combo up); a boost sends the spent cell's light back to the sled,
// white; a ward arcs the lit cell's light to the rider and rings once round it.
//
// A dozen pooled motes at most, each two spans: the outer moves across with one easing and the inner up or down with
// another, so a mote flies a curve on the compositor (transform and opacity only, no layout). With none free, a mote is
// simply not sent: the cell's rising fill says it anyway. Reduced motion sends none (the fill still rises).

/** Motes in the pool; one more is never made. */
export const MOTES = 12;
/** A light mote at most this often (ms): a row of sparks taken in a run is a stream, not a flood. */
export const MOTE_GAP_MS = 70;

export type MoteKind = 'light' | 'move' | 'spend' | 'ward';

interface Mote {
  outer: HTMLElement;
  inner: HTMLElement;
  busy: boolean;
}

export class Motes {
  readonly el: HTMLElement;
  private readonly pool: Mote[] = [];
  private readonly ring: HTMLElement;
  private lastAt: Record<MoteKind, number> = { light: -1e9, move: -1e9, spend: -1e9, ward: -1e9 };

  constructor(parent: HTMLElement) {
    this.el = h('div', 'gs-motes');
    this.el.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < MOTES; i++) {
      const inner = h('span', 'gs-mote-dot');
      const outer = h('span', 'gs-mote', inner);
      this.el.append(outer);
      this.pool.push({ outer, inner, busy: false });
    }
    this.ring = h('span', 'gs-mote-ring');
    this.el.append(this.ring);
    parent.append(this.el);
  }

  /** Sends one mote from (x0, y0) to (x1, y1), CSS px in the viewport. Returns whether one went. */
  fly(kind: MoteKind, x0: number, y0: number, x1: number, y1: number): boolean {
    if (reduced() || typeof this.el.animate !== 'function') return false;
    if (![x0, y0, x1, y1].every(Number.isFinite)) return false;
    const now = performance.now();
    if (kind === 'light' && now - this.lastAt.light < MOTE_GAP_MS) return false;
    const m = this.pool.find((p) => !p.busy);
    if (!m) return false;
    this.lastAt[kind] = now;
    m.busy = true;
    m.outer.dataset.kind = kind;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const ms = Math.round(Math.min(680, 340 + dist * 0.32));
    // Across on an ease-out and up on an ease-in: a light rises toward the corner on a curve, never a straight wire.
    // (A boost's light and a ward's go back down to the sled, so their curve turns the other way.)
    const back = kind === 'spend' || kind === 'ward';
    m.outer.getAnimations().forEach((a) => a.cancel());
    m.inner.getAnimations().forEach((a) => a.cancel());
    const a = m.outer.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: ms, easing: back ? 'cubic-bezier(0.5, 0, 0.9, 0.6)' : 'cubic-bezier(0.15, 0.6, 0.35, 1)', fill: 'both' });
    const big = kind === 'ward' ? 1.5 : kind === 'spend' ? 1.2 : 1;
    m.inner.animate(
      [
        { transform: `translateY(${y0}px) scale(${0.5 * big})`, opacity: 0 },
        { transform: `translateY(${y0 + (y1 - y0) * 0.2}px) scale(${big})`, opacity: 1, offset: 0.18 },
        { transform: `translateY(${y1}px) scale(${0.55 * big})`, opacity: 0.95, offset: 0.9 },
        { transform: `translateY(${y1}px) scale(${0.2 * big})`, opacity: 0 },
      ],
      { duration: ms, easing: back ? 'cubic-bezier(0.3, 0.6, 0.5, 1)' : 'cubic-bezier(0.6, 0, 0.85, 0.5)', fill: 'both' },
    );
    a.onfinish = () => {
      m.busy = false;
      if (kind === 'ward') this.ringAt(x1, y1);
    };
    a.oncancel = () => {
      m.busy = false;
    };
    return true;
  }

  /** A ring of the lantern's light round a point (the sled a ward just saved), once. */
  ringAt(x: number, y: number): void {
    if (reduced() || typeof this.ring.animate !== 'function') return;
    this.ring.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(0.35)`, opacity: 0.95 },
        { transform: `translate(${x}px, ${y}px) scale(1.9)`, opacity: 0 },
      ],
      { duration: 460, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' },
    );
  }

  /** The HUD is going: every mote stops where it is and goes. */
  clear(): void {
    for (const m of this.pool) {
      m.outer.getAnimations().forEach((a) => a.cancel());
      m.inner.getAnimations().forEach((a) => a.cancel());
      m.busy = false;
    }
    this.ring.getAnimations().forEach((a) => a.cancel());
  }
}
