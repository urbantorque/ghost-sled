// Round 10, the sketch lane: the card system as a sheet. The three sizes over frames of the game, the glyphs, and a live
// slot that keeps the one-card rule (a danger, a set piece, a race, a first time, a notice; a higher one takes the slot,
// a stale race or notice is dropped after 3 s, a first-time card always shows).
import type { IconName } from '../../../src/ui/icons';
import { card as hudCard } from '../hud';
import { h, ico } from '../kit';

const frame = (name: string): string => `url("${new URL(`../frames/desk-${name}.jpg`, import.meta.url).href}")`;

type Kind = 'danger' | 'set' | 'race' | 'intro' | 'stage';
interface Spec {
  kind: Kind;
  title: string;
  line: string;
  glyph?: IconName;
  dots?: [number, number];
}

// The HUD's own card (hud.ts), so the sheet and the HUD pages draw the same thing.
const card = (c: Spec): HTMLElement => {
  const el = hudCard(c, 'keys');
  if (c.dots) {
    const d = h('span', 'dots');
    for (let i = 0; i < c.dots[1]; i++) d.append(h('i', i < c.dots[0] ? 'on' : ''));
    el.append(h('div', 'ch', d, `${c.dots[0]} of ${c.dots[1]}`));
  }
  return el;
};

function stage(name: string, c: Spec): HTMLElement {
  const s = h('div', 'cs-stage', h('div', 'top', card(c)));
  s.style.backgroundImage = frame(name);
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', `${c.title}: ${c.line}`);
  return s;
}

const sizes = document.getElementById('sizes')!;
const SIZES: Array<[string, Spec, string]> = [
  ['s', { kind: 'stage', title: 'Mirror Lake', line: 'Stage 2 of 3' }, 'Small: a stage, a race starting, a notice. Title 1.3 hu (21 px at 720), line 0.9 hu (15 px), no glyph. 2 s.'],
  ['m', { kind: 'intro', glyph: 'lantern', title: 'Lantern lit', line: 'Tricks and lights fill it. {boost}' }, 'Middle: a thing met for the first time. Its glyph on a 2.3 hu disc, its name 1.15 hu, what it does and its control 1 hu (16.5 px). 2.5 s, once a save.'],
  ['l', { kind: 'set', title: 'The First Drop', line: 'Fly through 3 rings', dots: [1, 3] }, 'Large: a set piece. Its name 1.3 hu, what to do in marigold 0.9 hu, the count; at least 15 em wide. Settles into its chip.'],
];
const SIZE_FRAMES: Record<string, string> = { s: 's24', m: 's13', l: 's25' };
for (const [id, spec, says] of SIZES) {
  const [size, ...rest] = says.split(': ');
  sizes.append(h('figure', null, stage(SIZE_FRAMES[id], spec), h('figcaption', 'cs-cap', h('b', null, `${size}: `), rest.join(': '))));
}
sizes.append(
  h(
    'figure',
    null,
    stage('s12', { kind: 'race', title: 'Race Juno Vale', line: 'Be first in 300 m' }),
    h('figcaption', 'cs-cap', h('b', null, 'A race starting: '), 'small, 2 s, then it settles into the race pill.'),
  ),
  h(
    'figure',
    null,
    stage('s09', { kind: 'danger', glyph: 'avalanche', title: 'Avalanche behind', line: 'Stay ahead of it' }),
    h('figcaption', 'cs-cap', h('b', null, 'A danger: '), 'solid ink, a 2 px off-white edge and its glyph, in at 160 ms; never warm and never mint. 2.5 s.'),
  ),
);

// One meaning each. The star is a signature rider's emblem on their tag, so no card wears it.
const ICONS: Array<[IconName, string]> = [
  ['lantern', 'The lantern'],
  ['ghost', 'A rider you race'],
  ['flag', 'The finish'],
  ['avalanche', 'An avalanche'],
  ['alert', 'Any other danger'],
  ['bolt', 'A boost'],
  ['gift', 'Gifts'],
  ['trophy', 'A place'],
  ['timer', 'A time to beat'],
  ['check', 'Done'],
];
const icons = document.getElementById('icons')!;
for (const [n, w] of ICONS) icons.append(h('div', 'cs-icon', ico(n), w));

// ---------------------------------------------------------------- the live slot

const RANK: Record<Kind, number> = { danger: 0, set: 1, race: 2, intro: 3, stage: 4 };
const HOLD: Record<Kind, number> = { danger: 2500, set: 3000, race: 2000, intro: 2500, stage: 2000 };
const FIRE: Array<[string, Spec]> = [
  ['A danger', { kind: 'danger', glyph: 'avalanche', title: 'Avalanche behind', line: 'Stay ahead of it' }],
  ['A set piece', { kind: 'set', title: 'The First Drop', line: 'Fly through 3 rings', dots: [0, 3] }],
  ['A race', { kind: 'race', title: 'Race Juno Vale', line: 'Be first in 300 m' }],
  ['A first time', { kind: 'intro', glyph: 'lantern', title: 'Lantern lit', line: 'Tricks and lights fill it. {boost}' }],
  ['A stage', { kind: 'stage', title: 'Mirror Lake', line: 'Stage 2 of 3' }],
];
const live = document.getElementById('live')!;
live.style.backgroundImage = frame('s06');
const top = h('div', 'top');
live.append(top);
const queueEl = document.getElementById('queue')!;
interface Waiting {
  spec: Spec;
  at: number;
}
let shown: { spec: Spec; el: HTMLElement; timer: number } | null = null;
const waiting: Waiting[] = [];
const dropped: string[] = [];

const drawQueue = (): void => {
  queueEl.replaceChildren(
    h('span', 'chip', shown ? `Showing: ${shown.spec.title}` : 'The slot is free'),
    ...waiting.map((w) => h('span', 'chip', `Waiting: ${w.spec.title}`)),
    ...dropped.slice(-3).map((d) => h('span', 'chip is-dropped', `Dropped: ${d}`)),
  );
};

const leave = (then: () => void): void => {
  if (!shown) return then();
  const s = shown;
  shown = null;
  clearTimeout(s.timer);
  s.el.classList.add('is-leaving');
  setTimeout(() => {
    s.el.remove();
    then();
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
};

const next = (): void => {
  const now = performance.now();
  for (let i = waiting.length - 1; i >= 0; i--) {
    const w = waiting[i];
    if (w.spec.kind !== 'intro' && w.spec.kind !== 'set' && now - w.at > 3000) {
      dropped.push(w.spec.title);
      waiting.splice(i, 1);
    }
  }
  waiting.sort((a, b) => RANK[a.spec.kind] - RANK[b.spec.kind] || a.at - b.at);
  const w = waiting.shift();
  if (w) show(w.spec);
  drawQueue();
};

const show = (spec: Spec): void => {
  const el = card(spec);
  top.replaceChildren(el);
  const timer = window.setTimeout(() => {
    if (spec.kind === 'set') {
      // Settles into its chip: the same card a step down the type scale, its line gone (no scale transform).
      el.classList.add('is-chip');
      window.setTimeout(() => leave(next), 1600);
    } else leave(next);
  }, HOLD[spec.kind]);
  shown = { spec, el, timer };
  drawQueue();
};

const fire = (spec: Spec): void => {
  if (!shown) show(spec);
  else if (RANK[spec.kind] < RANK[shown.spec.kind]) {
    const pushed = shown.spec;
    leave(() => {
      waiting.push({ spec: pushed, at: performance.now() });
      show(spec);
    });
  } else {
    waiting.push({ spec, at: performance.now() });
    drawQueue();
  }
};

const fireEl = document.getElementById('fire')!;
for (const [label, spec] of FIRE) {
  const b = h('button', 'cs-btn', label);
  b.type = 'button';
  b.addEventListener('click', () => fire(spec));
  fireEl.append(b);
}
drawQueue();
