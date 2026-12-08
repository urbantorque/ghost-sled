// Round 12, the q0 lane (brief items 7 and 8): one moment of a run, as the game said it and as the speaking order
// would (notes/r12-q0.md, "One speaking order").
//
// A still (scripts/r12/q0-count.js in `stills` mode) is a moment of a run kept twice: the frame with the UI, and the
// scene alone (the UI hidden, the world's labels off), with the UI's own DOM as it stood and the world's words with
// their places. This page lays the game's own UI back over the scene with the game's own style sheets, and draws the
// world's words (riders' tags, the speech chip, graveyards, the edge chip, the arches' tags) where the game drew them,
// in the look of render/labels.ts. "today" keeps everything the game had up; "order" keeps what the order lets stand
// at that moment (scripts/r12/q0-proto-data.mjs wrote it into the still from scripts/r12/q0-order.mjs), and brings
// in what the order moved there from another moment of the run. The game never imports from here.
//   stage.html?s=<still>                today, as the game said it
//   stage.html?s=<still>&v=order        the same moment under the order
//   &arch=sketch                        the arches' tags as sketched (a glyph and two words, the family's colour)
//   &arch=none                          no arches' tags
import '../../src/ui/tokens.css';
import '../../src/ui/style.css';
import '../../src/ui/phone.css';
import '../../src/ui/hint.css';
import '../../src/ui/teach.css';
import './r12.css';
import { drawGlyphAtlas, FAMILY_HEX, GLYPH_CELL, GLYPH_COLS } from '../../src/render/charmglyphs';
import { charmFamily, CHARMS } from '../../src/sim/charms';
import { SKETCH_WORDS } from './sketch';
import { ordinal } from '../../src/ui/fmt';

type RGB = [number, number, number];
interface Where {
  x: number;
  y: number;
  w?: number;
  h?: number;
  s?: number;
  c?: RGB | null;
  form?: string | null;
  ringed?: boolean;
  kind?: string;
  name?: string;
  sub?: string | null;
  acc?: RGB | null;
  lines?: string[];
  ang?: number;
  txt?: string;
  a?: number;
  col?: RGB;
  text?: string;
}
interface Unit {
  id: string;
  k: string;
  x: string;
  r: [number, number, number, number] | null;
  w: Where | null;
}
interface Standing {
  id: string;
  k: string;
  x: string;
  slot: string;
  /** Moved here from another moment: the still it stood in today, where its look is taken from. */
  from?: string | null;
}
export interface Still {
  t: number;
  run: number;
  html: string;
  htmlCls?: string;
  htmlStyle?: string | null;
  bodyCls?: string;
  bodyStyle?: string | null;
  vw: number;
  vh: number;
  mode: string;
  units: Unit[];
  place: string;
  gates?: Array<{ index: number; z?: number; offers: number[] }>;
  z?: number | null;
  order?: { standing: Standing[]; place: string; hidePlaceDelta?: boolean };
}

const q = new URLSearchParams(location.search);
const name = q.get('s') ?? '';
const view = q.get('v') === 'order' ? 'order' : 'today';
const archMode = q.get('arch') ?? (view === 'order' ? 'sketch' : 'today');

/** The unit classes the count reads (scripts/r12/q0-count.js UNITS), and the four it leaves out. */
const UNITS: Array<[string, string]> = [
  ['lesson', 'gs10-lesson'],
  ['ring', 'gs10-ring-w'],
  ['callout', 'gs-call-wrap'],
  ['card', 'gs-card'],
  ['combo', 'gs-combo'],
  ['score', 'gs-score'],
  ['pill', 'gs-next'],
  ['toline', 'gs-toline'],
  ['raceline', 'gs-raceline'],
  ['danger', 'gs-danger'],
  ['avalanche', 'gs-av'],
  ['reveal', 'gs-reveal'],
];
const norm = (s: string): string => s.replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim();
const css = (c: RGB | null | undefined, a = 1): string => (c ? `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})` : `rgba(143, 243, 228, ${a})`);

function h(tag: string, cls: string, ...kids: Array<Node | string>): HTMLElement {
  const el = document.createElement(tag);
  el.className = cls;
  el.append(...kids);
  return el;
}

/** The words a unit's element shows, as the count read them (visible text, the screen reader's copy left out). */
function wordsOf(el: Element): string {
  let s = '';
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest('.gs-sr')) continue;
    s += ' ' + n.textContent;
  }
  return s.replace(/\s+/g, ' ').trim();
}

async function load(n: string): Promise<Still | null> {
  const res = await fetch(`./stills/${encodeURIComponent(n)}.json`);
  return res.ok ? ((await res.json()) as Still) : null;
}

/** The element of a unit (its class, its words) in a laid UI. */
function findUnit(ui: Element, k: string, x: string): HTMLElement | null {
  const cls = k.startsWith('other:') ? k.slice(6) : UNITS.find((u) => u[0] === k)?.[1];
  if (!cls) return null;
  const want = norm(x);
  let best: HTMLElement | null = null;
  for (const el of ui.querySelectorAll<HTMLElement>('.' + cls)) {
    const w = norm(wordsOf(el));
    if (w === want) return el;
    if (!best && w && (w.includes(want) || want.includes(w))) best = el;
  }
  return best;
}

/** Each unit element in the laid UI, with its words. */
function unitEls(ui: Element): Array<{ k: string; el: HTMLElement; x: string }> {
  const out: Array<{ k: string; el: HTMLElement; x: string }> = [];
  for (const [k, cls] of UNITS) for (const el of ui.querySelectorAll<HTMLElement>('.' + cls)) out.push({ k, el, x: wordsOf(el) });
  return out;
}

// ------------------------------------------------------------ the world's words, in render/labels.ts's look
function tagEl(u: Unit, sketchOn: boolean, glyphs: Map<number, string>, offers: number[] | null): HTMLElement | null {
  const w = u.w;
  if (!w) return null;
  const s = w.s ?? 1;
  const put = (el: HTMLElement, x: number, y: number): HTMLElement => {
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--s', String(s));
    return el;
  };
  switch (u.k) {
    case 'tag': {
      const el = h('div', 'r12-tag' + (w.ringed ? ' is-ringed' : ''), h('b', 'r12-tag-n', w.name ?? u.x));
      if (w.sub) el.append(h('span', 'r12-tag-k', w.sub));
      el.style.setProperty('--c', css(w.c));
      return put(el, w.x, w.y);
    }
    case 'marker':
    case 'line': {
      const el = h('div', 'r12-tag is-ink', h('b', 'r12-tag-n', u.x));
      el.style.setProperty('--c', css(w.c));
      return put(el, w.x, w.y);
    }
    case 'grave': {
      const [a, b] = u.x.split(' / ');
      const el = h('div', 'r12-grave', h('b', '', a), h('span', '', b ?? ''));
      el.style.setProperty('--c', css(w.c));
      return put(el, w.x, w.y);
    }
    case 'say': {
      const el = h('div', 'r12-say', ...(w.lines && w.lines.length ? w.lines : [u.x]).map((l) => h('span', '', l)));
      el.style.setProperty('--c', css(w.acc));
      return put(el, w.x, w.y);
    }
    case 'edge': {
      const el = h('div', 'r12-edge', h('b', '', w.name ?? ''), h('span', '', w.txt ?? ''));
      el.style.setProperty('--c', css(w.c));
      el.style.setProperty('--ang', `${w.ang ?? 0}rad`);
      return put(el, w.x, w.y);
    }
    case 'arch': {
      const col = w.col ? css(w.col) : '#fff';
      if (!sketchOn) {
        const el = h('div', 'r12-arch', h('span', '', u.x));
        el.style.setProperty('--c', col);
        el.style.opacity = String(Math.min(1, w.a ?? 1));
        return put(el, w.x, w.y);
      }
      // The sketch: the charm's own glyph on an ink disc in its family's colour, and two words.
      const id = offers ? offers.find((o) => o >= 0 && gistOf(o) === u.x) : undefined;
      const two = id !== undefined ? SKETCH_WORDS[CHARMS[id].key] ?? u.x : u.x;
      const fam = id !== undefined ? charmFamily(id) : 'speed';
      const g = h('i', 'r12-glyph');
      if (id !== undefined && glyphs.has(id)) g.style.backgroundImage = `url(${glyphs.get(id)})`;
      const el = h('div', 'r12-sk', g, h('span', '', two));
      el.style.setProperty('--c', FAMILY_HEX[fam]);
      el.dataset.fam = fam;
      // (The sketch's row stands whole from three seconds out: never faded in, never hushed.)
      return put(el, w.x, w.y);
    }
    default:
      return null;
  }
}

let gistOf: (id: number) => string = () => '';

/** The glyphs (render/charmglyphs.ts's own atlas), each cell as an image. */
function glyphImages(): Map<number, string> {
  const out = new Map<number, string>();
  const atlas = drawGlyphAtlas();
  if (!atlas) return out;
  for (let id = 0; id < 24; id++) {
    const c = document.createElement('canvas');
    c.width = c.height = GLYPH_CELL;
    const g = c.getContext('2d');
    if (!g) continue;
    g.drawImage(atlas, (id % GLYPH_COLS) * GLYPH_CELL, Math.floor(id / GLYPH_COLS) * GLYPH_CELL, GLYPH_CELL, GLYPH_CELL, 0, 0, GLYPH_CELL, GLYPH_CELL);
    out.set(id, c.toDataURL());
  }
  return out;
}

/**
 * The sketch's row at a gate still: every arch's tag, from three seconds out. Today's game draws a row from 90 m
 * (archtags.ts TAG_FROM_M) and hushes a tag under the HUD's boxes, so at three seconds out on a fast gate a still has
 * no tags, or not all three. Where the row stands comes from the same gate's stills with the most tags the game drew:
 * its height carried to this still's distance along the line the gate's two nearest whole stills make in one over
 * distance (a point's height on screen goes as a + b / distance, the slope's own tilt in a and b), its tags' places
 * kept (the game parts them by their widths, not by the arches' spread), and an arch the game had hushed put a lane's
 * step from its neighbours. An approximation, for a sketch.
 */
async function sketchRow(st: Still): Promise<Unit[]> {
  const m = name.match(/^(\w+)-r(\d+)-[\d.]+s-gate(\d+)-\ds$/);
  const today = st.units.filter((u) => u.k === 'arch' && u.w);
  if (!m || st.z == null) return today;
  const [, form, runS, gS] = m;
  const gate = st.gates?.find((g) => g.index === Number(gS));
  if (!gate || gate.z == null) return today;
  const gz = gate.z;
  const ids = gate.offers.filter((o) => o >= 0);
  const idx = await fetch(`./stills/index-${encodeURIComponent(form)}.json`).then((r) => (r.ok ? (r.json() as Promise<Array<{ tag: string; run: number; why?: string }>>) : []));
  const archsOf = (s2: Still): Unit[] => s2.units.filter((u) => u.k === 'arch' && u.w);
  const sibs: Still[] = [];
  for (const r of idx) {
    if (r.run !== Number(runS) || !r.why || !r.why.startsWith(`gate${gS}-`)) continue;
    const s2 = r.tag === name ? st : await load(r.tag);
    if (s2 && s2.z != null && archsOf(s2).length >= 2) sibs.push(s2);
  }
  if (!sibs.length) return today;
  // The most tags, then the nearest: the anchors by lane (left to right, as the offers stand).
  sibs.sort((a, b) => archsOf(b).length - archsOf(a).length || gz - b.z! - (gz - a.z!));
  const src = sibs[0];
  const lanes: Array<{ x: number; y: number } | null> = ids.map((id) => {
    const u = archsOf(src).find((v) => v.x === gistOf(id));
    return u && u.w ? { x: u.w.x, y: u.w.y } : null;
  });
  const known = lanes.map((l, i) => (l ? i : -1)).filter((i) => i >= 0);
  const i0 = known[0];
  const i1 = known[known.length - 1];
  const step = i1 > i0 ? (lanes[i1]!.x - lanes[i0]!.x) / (i1 - i0) : 0;
  const rowOf = (s2: Still): number => Math.min(...archsOf(s2).map((u) => u.w!.y));
  // The row's height at this distance: on the line through the two whole stills (y = a + b / distance), else as is.
  let y = rowOf(src);
  const d = Math.max(1, gz - st.z);
  const two = sibs.filter((s2) => s2.z !== src.z).sort((a, b) => Math.abs(gz - a.z! - d) - Math.abs(gz - b.z! - d))[0];
  if (two) {
    const [da, ya] = [gz - src.z!, rowOf(src)];
    const [db, yb] = [gz - two.z!, rowOf(two)];
    if (Math.abs(1 / da - 1 / db) > 1e-4) {
      const b = (ya - yb) / (1 / da - 1 / db);
      y = ya + b * (1 / d - 1 / da);
    }
  }
  return ids.map((id, i) => {
    const x = lanes[i] ? lanes[i]!.x : lanes[i0]!.x + (i - i0) * step;
    return { id: 'arch#' + gistOf(id), k: 'arch', x: gistOf(id), r: null, w: { x, y, a: 1 } };
  });
}

/** The arches' tags in the sketch's own layout: one row, parted so no two meet, over their arches. */
function partRow(els: HTMLElement[]): void {
  if (els.length < 2) return;
  const boxes = els.map((el) => ({ el, x: parseFloat(el.style.left), w: el.getBoundingClientRect().width }));
  boxes.sort((a, b) => a.x - b.x);
  const gap = 8;
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < boxes.length; i++) {
      const a = boxes[i - 1];
      const b = boxes[i];
      const need = a.w / 2 + b.w / 2 + gap - (b.x - a.x);
      if (need > 0) {
        a.x -= need / 2;
        b.x += need / 2;
      }
    }
  }
  const y = Math.min(...els.map((el) => parseFloat(el.style.top)));
  for (const b of boxes) {
    b.el.style.left = `${b.x}px`;
    b.el.style.top = `${y}px`;
  }
}

async function main(): Promise<void> {
  const st = await load(name);
  if (!st) {
    document.body.textContent = `No still named ${name}`;
    return;
  }
  const deck = await import('../../src/ui/deck/names');
  gistOf = (id: number) => deck.charmWords(CHARMS[id].key, 'gist');
  const de = document.documentElement;
  de.className = st.htmlCls ?? '';
  if (st.htmlStyle) de.setAttribute('style', st.htmlStyle);
  document.body.className = st.bodyCls ?? '';
  if (st.bodyStyle) document.body.setAttribute('style', st.bodyStyle);
  const bg = h('div', 'r12-bg');
  bg.style.backgroundImage = `url("./stills/${encodeURIComponent(name)}-bare.jpg")`;
  bg.setAttribute('role', 'img');
  bg.setAttribute('aria-label', `The course at ${name}, the scene alone`);
  document.body.append(bg);
  const holder = document.createElement('div');
  holder.innerHTML = st.html;
  const ui = holder.firstElementChild as HTMLElement | null;
  if (!ui) return;
  ui.style.opacity = '';
  ui.style.visibility = '';
  const world = h('div', 'r12-world');
  document.body.append(world, ui);
  for (const el of ui.querySelectorAll<HTMLElement>('*')) el.getAnimations?.().forEach((a) => a.finish());

  const standing = view === 'order' ? st.order?.standing ?? [] : null;
  // (The pill, the combo chip and the HUD's other one-of-a-kind boxes are the same thing whatever their words say at
  // this moment, "vs" and "Flow" included: kept by kind. The rest by their words.)
  const oneOfAKind = new Set(['pill', 'combo', 'raceline', 'toline', 'avalanche', 'danger']);
  const keep = (k: string, x: string): boolean => !standing || standing.some((s) => s.k === k && (oneOfAKind.has(k) || norm(s.x) === norm(x)));
  // The DOM's units: today's as laid; the order's kept, hidden or brought in from the moment they stood in.
  for (const u of unitEls(ui)) {
    if (!u.x) continue;
    if (!keep(u.k, u.x)) u.el.style.setProperty('opacity', '0', 'important');
  }
  if (standing) {
    for (const s of standing) {
      if (s.k === 'tag' || s.k === 'arch' || s.k === 'say' || s.k === 'grave' || s.k === 'marker' || s.k === 'line' || s.k === 'edge') continue;
      if (findUnit(ui, s.k, s.x)) continue;
      if (oneOfAKind.has(s.k) && unitEls(ui).some((u) => u.k === s.k)) continue;
      // Not up at this moment today: its look from the still it stood in, laid in the same container.
      const from = s.from ? await load(s.from) : null;
      if (!from) continue;
      const other = document.createElement('div');
      other.innerHTML = from.html;
      const src = findUnit(other, s.k, s.x);
      if (!src) continue;
      // Laid in its own container; a container this moment lacks (the lesson's, before any lesson) is made again from
      // the other still's, shallow, under the nearest one it has, so the game's style sheets place it as they did there.
      let host: HTMLElement = ui;
      const missing: HTMLElement[] = [];
      for (let a = src.parentElement; a && a !== other.firstElementChild; a = a.parentElement) {
        const cls = Array.from(a.classList).find((c) => c.startsWith('gs'));
        const hit = cls ? ui.querySelector<HTMLElement>('.' + cls) : null;
        if (hit) {
          host = hit;
          break;
        }
        missing.unshift(a);
      }
      for (const a of missing) {
        const shell = a.cloneNode(false) as HTMLElement;
        host.append(shell);
        host = shell;
      }
      const clone = src.cloneNode(true) as HTMLElement;
      clone.dataset.moved = '1';
      host.append(clone);
      for (const el of clone.querySelectorAll<HTMLElement>('*')) el.getAnimations?.().forEach((a) => a.finish());
    }
  }
  // The place: under the order it steps by the order's rule (its numeral as the order holds it).
  if (st.order && view === 'order' && st.order.place && st.order.place !== st.place) {
    const num = ui.querySelector('.gs-place-num');
    if (num) num.textContent = st.order.place;
    // (And its ordinal's ending: "3rd", not today's "nd" left on the order's 3.)
    const suf = ui.querySelector('.gs-place-suf');
    const n = Number(st.order.place);
    if (suf && Number.isFinite(n)) suf.textContent = ordinal(n).slice(String(n).length);
    // (First's colour by the order's place, as hud.ts sets it; today's gain flash is today's step's, not the order's.)
    ui.querySelector('.gs-place')?.classList.toggle('is-first', n === 1);
    ui.querySelector('.gs-place-n')?.classList.remove('is-gain');
  }
  if (st.order && view === 'order' && st.order.hidePlaceDelta) ui.querySelector<HTMLElement>('.gs-place-delta')?.style.setProperty('opacity', '0', 'important');

  // The world's words.
  const glyphs = archMode === 'sketch' ? glyphImages() : new Map<number, string>();
  const offers = st.gates ? st.gates.flatMap((g) => g.offers) : null;
  if (archMode === 'sketch') st.units = st.units.filter((u) => u.k !== 'arch').concat(await sketchRow(st));
  const archEls: HTMLElement[] = [];
  for (const u of st.units) {
    if (!u.w) continue;
    if (u.k === 'arch' && archMode === 'none') continue;
    if (standing && !standing.some((s) => s.id === u.id || (s.k === u.k && norm(s.x) === norm(u.x)))) continue;
    const el = tagEl(u, u.k === 'arch' && archMode === 'sketch', glyphs, offers);
    if (!el) continue;
    world.append(el);
    if (u.k === 'arch') archEls.push(el);
  }
  if (archMode === 'sketch') partRow(archEls);
  // The capture's scene alone was shot about 70 ms after the frame, the labels off: the edge chip eases out over a few
  // frames (ghosts.ts, rivalA), so a quarter of its plate is still in the scene where it stood. Today draws the chip
  // over it; where the order drops the chip, the plate is blurred into the scene around it, feathered (a copy of the
  // scene beside it brought a rider's ghost along).
  if (standing) {
    for (const u of st.units) {
      if (u.k !== 'edge' || !u.w || standing.some((s) => s.k === 'edge')) continue;
      const pad = 56;
      const w = (u.w.w ?? 140) + pad * 2;
      const hh = 28 + pad * 2;
      const x0 = u.w.x - w / 2;
      const y0 = u.w.y - hh / 2;
      const m = h('div', 'r12-mend');
      m.style.cssText = `left:${x0}px;top:${y0}px;width:${w}px;height:${hh}px`;
      world.prepend(m);
    }
  }
  document.body.dataset.ready = '1';
}

void main();
