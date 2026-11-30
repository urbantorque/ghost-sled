// Round 11, teach0: the teaching map's changes, laid on one still of the game (stage.ts). Each is named in the page's
// query, so a storyboard frame says exactly what it shows. Everything is drawn in the game's own HUD classes where the
// HUD already has the piece (the lantern, the callout line, the card, the lesson), and in r11.css where it is new (the
// motes, the charge on the combo, the boost tip under the lantern, the ward's arc, the arches' tags).
//
//   lan=fill|lit|ready|boost|ward|off   the lantern: on the HUD from run 1's first light; fill flies motes in from the
//                                        rider; lit lifts the cell that filled; boost drains a cell toward the rider;
//                                        ward cracks one open and draws its light round the rider
//   cells=<0..300>                      the lantern's charge, if not the still's own
//   taught=1                            the boost is taught: the key cap ("E Boost") beside the cells
//   tip=boost|gate                      a first-time tip: the boost under the lantern (keys) or by its button (touch);
//                                        "Ride through one" as the arches come up
//   arches=1                            each arch's gist as a tag over it, as the riders' tags are drawn
//   combo=charge                        the combo's moves send their charge to the lantern: a cell on the combo chip
//   card=lit|ward|combo|none            a first-time card in the one slot
//   callout=<text>|none                 the callout line's words (tone: callTone=big|normal|lost)
//   lesson=none                         today's lesson taken off
//   pill=none                           the race pill taken off
import { iconSvg, type IconName } from '../../src/ui/icons';
import { charmGist } from '../../src/game/charmcopy';
import { keyOf } from '../../src/ui/keycaps';

export interface StillState {
  run: number;
  runs: number;
  lantern: number;
  cells: number;
  dash: number;
  combo: { chain: number; pending: number; mult: number; timer: number } | null;
  rider: { x: number; y: number } | null;
  gates?: Array<{ index: number; ahead: number; offers: number[]; pick: number; lanes: Array<Array<{ x: number; y: number; in: boolean }>> }>;
}

export interface Still {
  /** How the canvas-only frame hid the UI: by its opacity (every part), or (the first stills) its visibility. */
  hidden?: string;
  html: string;
  htmlCls?: string;
  htmlStyle?: string | null;
  bodyCls?: string;
  bodyStyle?: string | null;
  vw: number;
  vh: number;
  mode: string;
  state: StillState | null;
}

const h = (tag: string, cls: string, ...kids: Array<Node | string>): HTMLElement => {
  const el = document.createElement(tag);
  el.className = cls;
  el.append(...kids);
  return el;
};
const ico = (name: IconName, cls = 'gs-i'): HTMLElement => {
  const s = h('span', cls);
  s.innerHTML = iconSvg(name);
  s.setAttribute('aria-hidden', 'true');
  return s;
};

/** The lantern's box on screen, once the page has laid it out. */
function boxOf(el: Element): DOMRect {
  return el.getBoundingClientRect();
}

/** A layer over everything for the drawn things (motes, arcs, tags), in screen pixels. */
function overlay(): SVGSVGElement {
  let svg = document.querySelector<SVGSVGElement>('svg.r11-over');
  if (svg) return svg;
  svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'r11-over');
  svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  svg.innerHTML = `<defs>
    <radialGradient id="r11-mote"><stop offset="0" stop-color="#fffbe8"/><stop offset="0.45" stop-color="#ffd34d"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>
    <linearGradient id="r11-streak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd34d" stop-opacity="0"/><stop offset="0.7" stop-color="#ffe9a0" stop-opacity="0.85"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
  </defs>`;
  document.body.append(svg);
  return svg;
}

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** Motes along a curve from a to b: the last nearest b and brightest, as one flight seen in a frame. */
function motes(a: { x: number; y: number }, b: { x: number; y: number }, n: number, bend = -0.25, at = 0.78): void {
  const svg = overlay();
  // The curve's control point: off the straight line, so the flight arcs up and over rather than cutting the middle.
  const cx = (a.x + b.x) / 2 + (b.y - a.y) * bend;
  const cy = (a.y + b.y) / 2 - Math.abs(b.x - a.x) * 0.35;
  const pt = (t: number) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y });
  // A faint trail behind the lead mote.
  const steps: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = (at - 0.14) + (0.14 * i) / 24;
    if (t < 0) continue;
    const p = pt(t);
    steps.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  svg.append(svgEl('polyline', { points: steps.join(' '), class: 'r11-trail' }));
  for (let i = 0; i < n; i++) {
    const t = at - i * 0.11;
    if (t <= 0) break;
    const p = pt(t);
    const r = 5 - i * 1.2;
    svg.append(svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: Math.max(2.2, r), class: 'r11-mote', opacity: (1 - i * 0.22).toFixed(2) }));
  }
}

/** The lantern on screen with this charge, its cells filled as the HUD fills them. */
function setLantern(lan: HTMLElement, charge: number, taught: boolean): void {
  lan.classList.add('is-on');
  const cells = Array.from(lan.querySelectorAll<HTMLElement>('.gs-lan-cell'));
  cells.forEach((c, i) => {
    const f = Math.max(0, Math.min(1, (charge - i * 100) / 100));
    const fill = c.querySelector<HTMLElement>('.gs-lan-fill');
    if (fill) fill.style.transform = `scaleY(${f.toFixed(3)})`;
    c.classList.toggle('is-full', f >= 1);
    c.style.animation = 'none';
  });
  lan.classList.toggle('is-ready', charge >= 100);
  lan.classList.toggle('is-taught', taught);
  const key = lan.querySelector<HTMLElement>('.gs-lan-key.gs-key-keys');
  if (key) key.textContent = `${keyOf('KeyE')} Boost`;
}

/** The cell a charge is filling (0 to 2), or the last lit one. */
const fillingCell = (charge: number): number => Math.min(2, Math.floor(charge / 100));

function cellBox(lan: HTMLElement, i: number): DOMRect {
  const c = lan.querySelectorAll('.gs-lan-cell')[i];
  return c ? boxOf(c) : boxOf(lan);
}

function setCallout(ui: HTMLElement, text: string | null, tone = 'big'): void {
  const slot = ui.querySelector<HTMLElement>('.gs-callouts');
  if (!slot) return;
  slot.replaceChildren();
  if (!text) return;
  const m = /^(.*?)(\s\+[\d,]+)?$/.exec(text) ?? [text, text, ''];
  const inner = h('div', `gs-call is-${tone}`, h('span', 'gs-call-label', h('span', 'gs-call-t', m[1] ?? text), h('span', 'gs-call-count')), h('span', 'gs-call-pts gs-num', (m[2] ?? '').trim()));
  slot.append(h('div', 'gs-call-wrap', inner));
}

/** A first-time card (the middle size: its glyph on a marigold disc, the name, a line), alone in the one slot. */
function setCard(ui: HTMLElement, card: { glyph: IconName; title: string; line: string } | null): void {
  const stage = ui.querySelector<HTMLElement>('.gs-stage');
  if (!stage) return;
  stage.replaceChildren();
  // (As notices.ts does: a card in the slot docks over the race pill, which waits under it, and the combo and the
  // callout line step down by its height.)
  ui.classList.toggle('gs-band-on', card !== null);
  if (!card) return;
  const el = h('div', 'gs-card is-m gs-first r11-card', h('span', 'gs-card-g', ico(card.glyph)), h('span', 'gs-card-t', card.title), h('span', 'gs-card-l', card.line));
  stage.append(el);
  ui.style.setProperty('--band-h', `${Math.round(stage.getBoundingClientRect().height)}px`);
}

/** The lesson lane emptied (today's lesson off the screen). */
function clearLessons(ui: HTMLElement): void {
  ui.querySelectorAll('.gs10-lane, .gs10-hang').forEach((e) => e.remove());
}

/** A first-time tip: the lesson pill, glyphs first. `at`: where it stands. */
function tip(ui: HTMLElement, glyphs: HTMLElement[], words: string, cls: string): HTMLElement {
  const layer = ui.querySelector<HTMLElement>('.gs-hintlayer') ?? ui;
  const p = h('div', `gs10-lesson r11-tip ${cls}`);
  if (glyphs.length) p.append(h('span', 'gs10-glyphs', ...glyphs));
  p.append(h('span', 'gs10-verb', words));
  layer.append(p);
  return p;
}

export function applyMap(ui: HTMLElement, st: Still, q: URLSearchParams): void {
  const s = st.state;
  const touch = st.mode === 'touch' || document.body.className.includes('touch') || ui.className.includes('touch') || document.documentElement.className.includes('touch');
  const rider = s?.rider ?? { x: innerWidth / 2, y: innerHeight * 0.62 };
  const lan = ui.querySelector<HTMLElement>('.gs-lantern');
  const charge = Number(q.get('cells') ?? s?.lantern ?? 0);
  const taught = q.get('taught') === '1';
  const lanMode = q.get('lan');

  if (q.get('lesson') === 'none') clearLessons(ui);
  if (q.get('pill') === 'none') ui.querySelectorAll<HTMLElement>('.gs-next').forEach((e) => (e.style.visibility = 'hidden'));
  if (q.has('callout')) {
    const c = q.get('callout') ?? '';
    setCallout(ui, c === 'none' ? null : c, q.get('callTone') ?? 'big');
  }

  if (lan && lanMode && lanMode !== 'off') {
    setLantern(lan, charge, taught);
    lan.classList.add('r11-lan', `r11-lan-${lanMode}`);
    // (The lantern says its name from the first light, run 1 too: today only once the boost is taught.)
    lan.classList.add('r11-named');
    const ci = fillingCell(charge);
    if (lanMode === 'fill') {
      // A light taken at the rider flies up to the cell it fills; the cell's light has a bright rising edge.
      lan.querySelectorAll('.gs-lan-cell')[ci]?.classList.add('r11-filling');
      const b = cellBox(lan, ci);
      motes({ x: rider.x + 6, y: rider.y - 8 }, { x: b.left + b.width / 2, y: b.top + b.height * 0.55 }, 3, -0.2, 0.9);
    }
    if (lanMode === 'lit') {
      const i = Math.max(0, Math.floor(charge / 100) - 1);
      lan.querySelectorAll('.gs-lan-cell')[i]?.classList.add('r11-justlit');
      const b = cellBox(lan, i);
      const svg = overlay();
      // (One ring, close: two spilled over the lantern's word, a blind critic found.)
      svg.append(svgEl('circle', { cx: b.left + b.width / 2, cy: b.top + b.height / 2, r: b.height * 0.78, class: 'r11-ring' }));
    }
    if (lanMode === 'boost') {
      // The cell spent burns down from the top, white-hot, and its light streaks back to the sled.
      lan.classList.add('is-dash');
      const i = Math.min(2, Math.floor(charge / 100));
      const cell = lan.querySelectorAll<HTMLElement>('.gs-lan-cell')[i];
      if (cell) {
        cell.classList.add('r11-draining');
        const fill = cell.querySelector<HTMLElement>('.gs-lan-fill');
        if (fill) fill.style.transform = 'scaleY(0.38)';
      }
      const b = cellBox(lan, i);
      const svg = overlay();
      const a = { x: b.left + b.width / 2, y: b.bottom };
      svg.append(svgEl('path', { d: `M ${a.x} ${a.y} Q ${a.x - 30} ${(a.y + rider.y) / 2} ${rider.x + 24} ${rider.y - 30}`, class: 'r11-streak' }));
    }
    if (lanMode === 'ward') {
      // The cell that took the hit cracks open; its light arcs down to the rider and rings round the sled.
      const i = Math.min(2, Math.floor(charge / 100));
      const cell = lan.querySelectorAll<HTMLElement>('.gs-lan-cell')[i];
      cell?.classList.add('r11-cracked');
      const b = cellBox(lan, i);
      const svg = overlay();
      svg.append(svgEl('circle', { cx: b.left + b.width / 2, cy: b.top + b.height / 2, r: b.height * 1.05, class: 'r11-ring is-white' }));
      const a = { x: b.left + b.width / 2, y: b.bottom + 2 };
      svg.append(svgEl('path', { d: `M ${a.x} ${a.y} Q ${a.x - 60} ${(a.y + rider.y) / 2 - 40} ${rider.x + 18} ${rider.y - 34}`, class: 'r11-streak is-ward' }));
      // (The world already draws the lantern's bubble round the sled on a ward: the map adds only where it came from.)
    }
  } else if (lan && lanMode === 'off') {
    lan.classList.remove('is-on');
  }

  if (q.get('combo') === 'charge') {
    // The combo's moves send their charge to the lantern: a cell on the chip fills with what this combo has sent, and
    // the latest move's mote flies on to the lantern.
    const row = ui.querySelector<HTMLElement>('.gs-combo-row');
    const sent = Number(q.get('sent') ?? 0.45);
    if (row) {
      const cell = h('span', 'r11-combo-cell', h('span', 'r11-combo-fill'));
      (cell.firstElementChild as HTMLElement).style.transform = `scaleY(${Math.max(0.08, Math.min(1, sent)).toFixed(2)})`;
      row.append(cell);
      if (lan && lan.classList.contains('is-on')) {
        const a = boxOf(cell);
        const ci = fillingCell(charge);
        const b = cellBox(lan, ci);
        lan.querySelectorAll('.gs-lan-cell')[ci]?.classList.add('r11-filling');
        motes({ x: a.right + 2, y: a.top + a.height / 2 }, { x: b.left + b.width / 2, y: b.top + b.height * 0.55 }, 3, 0.15, 0.82);
      }
    }
  }

  const card = q.get('card');
  if (card === 'none') setCard(ui, null);
  else if (card === 'lit') setCard(ui, { glyph: 'lantern', title: 'Lantern lit', line: q.get('litLine') ?? 'Gold lights fill it' });
  else if (card === 'ward') setCard(ui, { glyph: 'lantern', title: 'Your lantern saved you', line: q.get('wardLine') ?? 'It took the crash' });
  // (Round 2 of the critics: the combo's link to the lantern stayed a guess while its line said only how it grows, so the
  // line says what its moves give: the multiplier already shows on the chip. Round 3: "Its moves" read as unclear.)
  else if (card === 'combo') setCard(ui, { glyph: 'star', title: q.get('cardTitle') ?? 'Combo +4,296', line: q.get('cardLine') ?? 'Moves fill your lantern' });

  const t = q.get('tip');
  if (t === 'boost' && lan) {
    if (touch) {
      // Touch: the tip stands left of the lantern's button and points at it.
      const p = tip(ui, [], q.get('tapLine') ?? 'Tap here to boost', 'is-touch r11-tip-boost-touch');
      const b = boxOf(lan);
      p.style.position = 'fixed';
      p.style.right = `${innerWidth - b.left + 14}px`;
      p.style.top = `${b.top + b.height / 2}px`;
      p.style.translate = '0 -50%';
    } else {
      // Keys: the tip hangs under the lantern, pointing up at it, its key first.
      const k = h('kbd', 'gs-kbd', keyOf('KeyE'));
      const p = tip(ui, [k], 'Press to boost', 'is-keys r11-tip-boost');
      const b = boxOf(lan);
      p.style.position = 'fixed';
      p.style.right = `${Math.max(8, innerWidth - b.right)}px`;
      p.style.top = `${b.bottom + 12}px`;
    }
  }
  if (t === 'gate') {
    const g = ico('ghost', 'gs10-g r11-arch-g');
    g.innerHTML = ARCH_SVG;
    // (Where every lesson but steer stands on keys: the foot of the screen, its left edge at 61% across, clear of the
    // runners. On touch, between the thumbs at the foot: it asks for no thumb.)
    const p = tip(ui, [g], 'Ride through one', touch ? 'is-touch r11-tip-gate' : 'is-keys r11-tip-gate');
    p.style.position = 'fixed';
    p.style.bottom = 'calc(var(--sb, 0px) + 10px)';
    if (touch) {
      p.style.left = '50%';
      p.style.translate = '-50% 0';
    } else p.style.left = '61%';
  }
  if (q.get('arches') === '1' && s?.gates?.length) {
    const g = s.gates.filter((x) => x.ahead > 0).sort((a, b) => a.ahead - b.ahead)[0];
    if (g) {
      // Sixty metres out the three arches stand a tag's width apart at most: the gists go in a row over the gate, in
      // the arches' order, each with a hairline down to its own arch, so none covers another.
      const tops = g.lanes.map((pts) => pts[2]).filter((t): t is { x: number; y: number; in: boolean } => !!t && t.in);
      if (tops.length >= 2) {
        const layer = h('div', 'r11-tags');
        const row = h('div', 'r11-tagrow');
        const cx = tops.reduce((a, t) => a + t.x, 0) / tops.length;
        const top = Math.min(...tops.map((t) => t.y));
        row.style.left = `${cx}px`;
        row.style.top = `${Math.max(8, top - 46)}px`;
        g.lanes.forEach((pts, l) => {
          const id = g.offers[l];
          if (id === undefined || id < 0 || !pts[2]?.in) return;
          row.append(h('div', 'r11-tag', charmGist(id)));
        });
        layer.append(row);
        document.body.append(layer);
        // The hairlines, once the row has its size: from each tag's foot to its arch's top.
        const svg = overlay();
        const tags = Array.from(row.children) as HTMLElement[];
        let k = 0;
        g.lanes.forEach((pts, l) => {
          const id = g.offers[l];
          if (id === undefined || id < 0 || !pts[2]?.in) return;
          const b = tags[k++]?.getBoundingClientRect();
          if (!b) return;
          svg.append(svgEl('line', { x1: b.left + b.width / 2, y1: b.bottom, x2: pts[2].x, y2: pts[2].y - 2, class: 'r11-leader' }));
        });
      }
    }
  }
}

/** The charm arch, as a glyph (an arch over a lane, in the game's 24-unit icon box). */
const ARCH_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 21V11a7 7 0 0 1 14 0v10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="10.5" r="2.4" fill="currentColor"/></svg>`;
