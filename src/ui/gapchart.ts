import type { ResultsRival } from './contract';
import { btn, h, type Ctx } from './dom';
import { nb } from './words';
import { cap, tr } from './deck/results';

// The gap (the second independent review; DECISIONS 518): your race against one rider, drawn once. They are the flat line.
// Yours is the white one: over theirs you led, under it you trailed. The one stretch that cost you most is lit, and named
// with what it cost. It is the button into "Your Run" too, where the same race stands in figures.

/** The frame the lines are drawn in; it is stretched to the card, and the strokes keep their width. */
const W = 400;
const H = 100;
/** A race closer than this all the way down (s) is drawn against it, so a tenth never looks like a rout. */
const LEAST_S = 1.6;
/** Where the rider's name stands: how far from their line its middle is, and where across the frame it starts. */
const NAME_OFF = 16;
const NAME_FROM = W * 0.6;
const NAME_H = 10;
/** How much of the frame a place and its seconds take, and how far their middle keeps from a line or from the name. */
const LABEL_W = W * 0.5;
const CLEAR = 11;
const CLEAR_NAME = 19;
/** The rows a place can be written on. The frame keeps 26 of its 100 free on their name's side and 10 on the other, so the
 *  top or the bottom one is always clear of both lines. */
const ROWS = [88, 50, 12, 69, 31];

interface Drawn {
  svg: string;
  /** Percentages of the frame. */
  zero: number;
  end: { x: number; y: number };
  bad: { x0: number; x1: number; y0: number; y1: number } | null;
  label: { x: number; y: number; right: boolean } | null;
  /** Whether their name is written on their line too (the card's title says it already). */
  who: boolean;
}

const f1 = (v: number): string => v.toFixed(1);

/** The lit band's top and bottom, percentages: from their line to a little past the stretch. */
function band(ys: number[], zero: number): { y0: number; y1: number } {
  const top = Math.min(...ys);
  const foot = Math.max(...ys);
  return { y0: Math.max(0, top < zero ? top - 10 : zero), y1: Math.min(100, foot > zero ? foot + 10 : zero) };
}

/** Where everything stands. (Exported for its test.) */
export function drawGap(r: Pick<ResultsRival, 'curve' | 'step' | 'finishZ' | 'bad'>): Drawn {
  const n = r.curve.length;
  const x = (i: number): number => Math.min(W, ((i === n - 1 && i * r.step > r.finishZ - r.step ? r.finishZ : i * r.step) / r.finishZ) * W);
  const lo = Math.min(0, ...r.curve);
  const hi = Math.max(0, ...r.curve);
  const span = Math.max(LEAST_S, hi - lo);
  const mid = (hi + lo) / 2;
  // (Their name stands on the side of their line you did not end on: that side is given the room for it.)
  const top = (r.curve[n - 1] ?? 0) < 0 ? 10 : 26;
  const y = (g: number): number => top + ((g - (mid - span / 2)) / span) * (H - 36);
  const at = r.curve.map((g, i) => `${f1(x(i))},${f1(y(g))}`);
  const zero = y(0);
  const a = r.bad ? Math.max(0, Math.round(r.bad.from / r.step)) : 0;
  const b = r.bad ? Math.min(n - 1, Math.round(r.bad.to / r.step)) : 0;
  const lit = r.bad && b > a;
  let label: Drawn['label'] = null;
  const name = y(r.curve[n - 1] ?? 0) < zero ? zero + NAME_OFF : zero - NAME_OFF;
  /** How close your line comes to a height between two places across the frame (0 where it crosses it). */
  const near = (c: number, from: number, to: number): number => {
    let d = H;
    for (let i = 1; i < n; i++) {
      if (x(i) < from || x(i - 1) > to) continue;
      const p = y(r.curve[i - 1]);
      const q = y(r.curve[i]);
      d = Math.min(d, c >= Math.min(p, q) && c <= Math.max(p, q) ? 0 : Math.min(Math.abs(c - p), Math.abs(c - q)));
    }
    return d;
  };
  // (A lead lost in sight of the line runs your line through where their name would stand. The card's title says it too.)
  let who = near(name, W * 0.7, W) >= NAME_H;
  if (lit) {
    // (The label stands beside the lit stretch, on the side with room, wherever it is clearest of both lines.)
    const right = x(b) < W * 0.52;
    const from = right ? x(b) : Math.max(0, x(a) - LABEL_W);
    const to = right ? Math.min(W, x(b) + LABEL_W) : x(a);
    const room = (c: number): number => Math.min(Math.abs(c - zero), near(c, from, to));
    const rows = ROWS.filter((c) => room(c) >= CLEAR).sort((p, q) => room(q) - room(p));
    const free = who && to > NAME_FROM ? rows.filter((c) => Math.abs(c - name) >= CLEAR_NAME) : rows;
    // The one clear row may be the one their name is on: the place has it then.
    who &&= free.length > 0;
    label = { x: right ? x(b) : x(a), y: free[0] ?? rows[0] ?? 12, right };
  }
  return {
    svg:
      `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false">` +
      `<path class="is-them" d="M0,${f1(zero)}H${W}"/>` +
      `<polyline class="is-you" points="${at.join(' ')}"/>` +
      (lit ? `<polyline class="is-bad" points="${at.slice(a, b + 1).join(' ')}"/>` : '') +
      '</svg>',
    zero: (zero / H) * 100,
    end: { x: (x(n - 1) / W) * 100, y: (y(r.curve[n - 1]) / H) * 100 },
    // (The band runs from their line past the lit stretch, and no further: over their line it stood behind their name.)
    bad: lit ? { x0: (x(a) / W) * 100, x1: (x(b) / W) * 100, ...band(r.curve.slice(a, b + 1).map(y), zero) } : null,
    label: label ? { x: (label.x / W) * 100, y: label.y, right: label.right } : null,
    who,
  };
}

/** Whether a race has enough in it to draw. */
export const hasGap = (r: ResultsRival | null | undefined): r is ResultsRival => !!r && r.curve.length >= 5;

/** The card. */
export function gapCard(ctx: Ctx, r: ResultsRival, press: () => void): HTMLButtonElement {
  const d = drawGap(r);
  const gap = tr('results.gap.title', { name: r.name });
  const aria = r.bad ? tr('results.gap.ariaBad', { gap, bad: tr('results.gap.bad', { place: r.bad.name, s: r.bad.lost.toFixed(1) }) }) : tr('results.gap.aria', { gap });
  const b = btn(ctx, { cls: 'gs9-card gs9-gap', aria, onClick: press });
  b.dataset.fk = 'run';
  if (r.accent) b.style.setProperty('--rider', r.accent);
  const plot = h('span', 'gs9-gap-plot');
  plot.setAttribute('aria-hidden', 'true');
  if (d.bad) {
    const band = h('i', 'gs9-gap-band');
    band.style.left = `${d.bad.x0}%`;
    band.style.width = `${Math.max(1.5, d.bad.x1 - d.bad.x0)}%`;
    band.style.top = `${d.bad.y0}%`;
    band.style.height = `${d.bad.y1 - d.bad.y0}%`;
    plot.append(band);
  }
  const lines = h('span', 'gs9-gap-lines');
  lines.innerHTML = d.svg;
  const dot = h('i', 'gs9-gap-dot');
  dot.style.left = `${d.end.x}%`;
  dot.style.top = `${d.end.y}%`;
  plot.append(lines);
  if (d.who) {
    const who = h('span', `gs9-gap-who${d.end.y < d.zero ? ' is-under' : ''}`, cap(r.name));
    who.setAttribute('translate', 'no');
    who.style.top = `${d.zero}%`;
    plot.append(who);
  }
  plot.append(dot);
  if (d.label && r.bad) {
    const l = h('span', `gs9-gap-at${d.label.right ? '' : ' is-left'}`, nb(tr('results.gap.bad', { place: r.bad.name, s: r.bad.lost.toFixed(1) })));
    if (d.label.right) l.style.left = `${d.label.x}%`;
    else l.style.right = `${100 - d.label.x}%`;
    l.style.top = `${d.label.y}%`;
    plot.append(l);
  }
  b.append(h('span', 'gs9-gap-t', tr('results.gap.title', { name: r.name })), plot);
  return b;
}
