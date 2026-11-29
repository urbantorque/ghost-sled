// Round 10, the sketch lane: the HUD, drawn over a captured frame. One builder for every state, so the HUD page and the
// first minute's beats are the same HUD. The rules it draws (notes/r10-sketch.md, "The HUD"):
//   - Four things stay: the place (the lead figure), the time, the lantern (from its first use) and pause.
//   - Top centre holds one card or the race pill, and under it one callout line. Nothing else is in the sky.
//   - The score sits under the time only for the 2 s after a combo pays into it; the line to the finish only in the
//     last 300 m; the race pill only while a rider is within 10 m, a race is on, or in the last 300 m.
//   - A lesson stands in the lane under the rider (keys, a pad) or beside the thumb it uses (touch), one at a time.
import type { IconName } from '../../src/ui/icons';
import { backdrop, fmt, form, h, ico, input, nb, ordinal, prompt, sr, type Input } from './kit';

export interface HudState {
  /** The backdrop's name (frames/<desk|phone>-<frame>.jpg). */
  frame: string;
  /** The run this is, so the page can say what the player has met. */
  run: number;
  place: [number, number] | null;
  /** Places gained in the last 1.5 s (an arrow and a count, ART.md 10). */
  move?: number;
  time: string;
  /** Metres to the line, in the last 300 m. */
  finishIn?: number;
  /** A combo just paid: what it paid and the score it made, for 2 s. */
  bank?: { plus: number; total: number };
  /** The lantern: lanterns lit, the next one's fill (0 to 1); `isNew` on its first use; `key` once the boost is taught. */
  lantern?: { lit: number; fill: number; isNew?: boolean; key?: boolean } | null;
  /** A card. Its line may say the input's control: {boost} is "Press E to boost." on keys, "Tap it to boost." on touch. */
  card?: { kind: 'set' | 'intro' | 'race' | 'danger' | 'stage'; title: string; line: string; dots?: [number, number]; glyph?: IconName } | null;
  rival?: { name: string; gap: number; line?: { text: string; p: number } } | null;
  callout?: { text: string; fig?: string; quiet?: boolean } | null;
  combo?: { x: number; total: number; t: number; fuse: boolean } | null;
  /** The lesson up (kit.ts LESSONS), and whether the touch zones still wear their pools. */
  lesson?: string | null;
  pools?: { l: boolean; r: boolean };
  /** What differs on a phone held upright (its own capture's race at the same tick). */
  tall?: Partial<HudState>;
}

export function drawHud(root: HTMLElement, st: HudState, inp: Input = input()): void {
  const tall = form() === 'tall';
  const s: HudState = tall && st.tall ? { ...st, ...st.tall } : st;
  const touch = inp === 'touch';
  const scene = h('div', 'scene');
  scene.setAttribute('aria-hidden', 'true');
  backdrop(scene, s.frame);
  const hud = h('div', `hud ${tall ? 'is-tall' : 'is-land'}${touch ? ' is-touch' : ''}`);
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', 'Run');
  if (touch) hud.append(zones(s, tall));

  // Top left: the place leads, the time under it.
  const race = h('div', 'race');
  if (s.place) {
    const [n, o] = ordinal(s.place[0]);
    const pl = h('div', `place${s.place[0] === 1 ? ' is-first' : ''}`, h('span', 'n', n), h('span', 'o', o), h('span', 'of', `of ${s.place[1]}`));
    if (s.move) pl.append(h('span', 'move', ico('arrowR'), String(s.move)));
    pl.setAttribute('aria-label', `${n}${o} of ${s.place[1]}`);
    race.append(pl);
  }
  race.append(h('div', 'clock', s.time));
  if (s.finishIn !== undefined) race.append(h('div', 'fin', ico('flag'), h('b', null, nb(`${s.finishIn} m`)), ' to the line'));
  if (s.bank) race.append(h('div', 'sub', h('b', null, fmt(s.bank.total)), ' points'));
  hud.append(race);

  // Top right: the lantern (keys and a pad; touch spends it from a button over the right thumb), then pause.
  const corner = h('div', 'corner');
  if (s.lantern && !touch) {
    const l = h('div', `lantern${s.lantern.isNew ? ' is-new' : ''}`);
    for (const c of cells(s.lantern)) l.append(c);
    // Once the boost is taught the meter says what it is for, with its key.
    if (s.lantern.key) l.append(h('span', 'lw', 'Boost'), inp === 'pad' ? h('span', 'k-pad', 'X') : h('kbd', 'k-key', 'E'));
    l.append(sr(`Lantern: ${s.lantern.lit} of 3 lit`));
    corner.append(l);
  }
  const pause = h('button', 'pause', ico('pause'));
  pause.type = 'button';
  pause.setAttribute('aria-label', 'Pause');
  if (inp === 'keys') pause.append(h('kbd', 'k-key', 'P'));
  if (inp === 'pad') pause.append(h('span', 'k-key', 'Start'));
  corner.append(pause);
  hud.append(corner);

  // Top centre: one card or the race pill, and one callout line.
  const top = h('div', 'top');
  if (s.card) top.append(card(s.card, inp));
  else if (s.rival) {
    const r = s.rival;
    const pill = h('div', 'rival', ico('ghost'), h('span', 'nm', r.name), h('span', `gap${r.gap < 0 ? ' is-behind' : ''}`, nb(`${Math.abs(r.gap)} m ${r.gap < 0 ? 'behind' : 'ahead'}`)));
    top.append(pill);
    if (r.line) {
      const bar = h('span', 'bar', h('i'));
      bar.style.setProperty('--p', `${Math.round(r.line.p * 100)}%`);
      top.append(h('div', 'race-line', bar, nb(r.line.text)));
    }
  }
  if (s.combo) {
    const c = s.combo;
    const bar = h('div', 'clockbar', h('i'));
    bar.style.setProperty('--t', `${Math.round(c.t * 100)}%`);
    top.append(h('div', `combo${c.fuse ? ' is-fuse' : ''}`, h('div', 'row', h('span', 'x', `×${c.x}`), h('span', 'tot', fmt(c.total)), h('span', 'pts', 'points')), bar, c.fuse ? h('div', 'w', 'Don’t fall') : null));
  } else if (s.callout) {
    const c = h('div', `callout${s.callout.quiet ? ' is-quiet' : ''}`, s.callout.text);
    if (s.callout.fig) c.append(h('span', 'fig', s.callout.fig));
    top.append(c);
  }
  if (top.childElementCount) hud.append(top);

  // The lesson: in the lane under the rider, or beside its thumb.
  // (Steer stands under the rider, its keys either side; the rest beside the sled, clear of its runners.)
  if (s.lesson && !touch) hud.append(h('div', `lane${s.lesson === 'steer' ? '' : ' is-side'}`, prompt(s.lesson, inp, { live: true })));
  if (touch && s.lantern) {
    const b = h('button', `lantern-btn${s.lantern.lit > 0 ? ' is-ready' : ''}`, h('span', 'cells', ...cells(s.lantern)), h('span', 'lb-w', s.lantern.key ? 'Boost' : 'Lantern'));
    b.type = 'button';
    b.setAttribute('aria-label', `Lantern, ${s.lantern.lit} of 3 lit`);
    if (s.lesson === 'boost') b.append(prompt('boost', 'touch', { live: true }));
    hud.append(b);
  }
  root.replaceChildren(scene, hud);
}

function cells(l: NonNullable<HudState['lantern']>): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let i = 0; i < 3; i++) {
    const c = h('span', `cell${i < l.lit ? ' is-lit' : ''}`);
    c.style.setProperty('--fill', String(i < l.lit ? 1 : i === l.lit ? l.fill : 0));
    out.push(c);
  }
  return out;
}

const BOOST: Record<Input, string> = { keys: 'Press E to boost.', touch: 'Tap it to boost.', pad: 'Press X to boost.' };

export function card(c: NonNullable<HudState['card']>, inp: Input = 'keys'): HTMLElement {
  const el = h('div', `card is-${c.kind}`);
  el.setAttribute('role', 'status');
  // A first time and a danger wear their glyph; a set piece, a race and a stage are said by their words alone.
  if (c.kind === 'intro' || c.kind === 'danger') el.append(h('span', 'g', ico(c.glyph ?? (c.kind === 'danger' ? 'alert' : 'lantern'))));
  el.append(h('div', 't', c.title), h('div', 'l', c.line.replace('{boost}', BOOST[inp])));
  if (c.dots) {
    const d = h('span', 'dots');
    for (let i = 0; i < c.dots[1]; i++) d.append(h('i', i < c.dots[0] ? 'on' : ''));
    el.append(h('div', 'ch', d, `${c.dots[0]} of ${c.dots[1]}`));
  }
  return el;
}

/** Touch: the two zones and the thumbs. A zone wears its pool until it has been used; the lesson stands over its thumb. */
function zones(s: HudState, tall: boolean): HTMLElement {
  const z = h('div', 'zones');
  z.setAttribute('aria-hidden', 'true');
  const pools = s.pools ?? { l: false, r: false };
  const l = h('div', 'zone l');
  const r = h('div', 'zone r');
  if (pools.l) l.append(h('div', 'pool'));
  if (pools.r) r.append(h('div', 'pool'));
  z.append(l, r);
  const lesson = s.lesson && s.lesson !== 'boost' ? s.lesson : null;
  const left = lesson === 'steer';
  const right = lesson !== null && !left;
  const quiet = lesson !== null || s.lesson === 'boost';
  // Upright, a lesson hangs from the screen's edge over its thumb, out of the thumbs' band, a line down to its ring.
  const p = lesson ? prompt(lesson, 'touch', { live: true, bare: true }) : null;
  const inSpot = tall ? null : p;
  if (pools.l || left) z.append(spot('l', 'drag', left ? inSpot : null, quiet, left && !!p));
  if (pools.r || right) z.append(spot('r', 'hold', right ? inSpot : null, quiet, right && !!p));
  if (tall && p) z.append(h('div', `tall-lesson is-${left ? 'l' : 'r'}`, p));
  return z;
}

function spot(side: 'l' | 'r', glyph: IconName, p: HTMLElement | null, quiet: boolean, on: boolean): HTMLElement {
  const el = h('div', `thumbspot ${side}${on ? ' is-on' : ''}`, p, h('span', 'ring', ico(glyph)), on || quiet ? null : h('span', 'ring-w', side === 'l' ? 'Drag to steer' : 'Hold to crouch'));
  return el;
}

// ---------------------------------------------------------------- the states

/** The HUD page's states, each over its own frame (frames/README in notes/r10-sketch.md says where each was shot). */
export const STATES: Record<string, { label: string; says: string; s: HudState }> = {
  quiet: {
    label: 'A first ride, quiet',
    says: 'Run 1, 4 s in. The place and the time, and pause. Nothing else until something matters.',
    s: { frame: 's04', run: 1, place: [2, 6], time: '0:04.0', pools: { l: false, r: true } },
  },
  pass: {
    label: 'A pass, said once',
    says: 'Run 1, 3 s. A pass is an arrow and a count on the place, and one callout line. Gone in 1.5 s.',
    s: { frame: 's03', run: 1, place: [2, 6], move: 1, time: '0:03.0', callout: { text: 'You passed Old Wren' }, pools: { l: false, r: true } },
  },
  duel: {
    label: 'A race with a rider',
    says: 'Run 1, 12 s. Juno Vale is racing you to a line of light. The pill shows the gap and how far the race has to go.',
    s: { frame: 's12', run: 1, place: [2, 6], time: '0:12.0', rival: { name: 'Juno Vale', gap: 3, line: { text: 'Beat Juno in 140 m', p: 0.53 } }, pools: { l: false, r: false } },
  },
  lantern: {
    label: 'The lantern, first lit (run 2)',
    says: 'Run 2, 13 s. The lantern arrives the moment it is first lit, with one card: what fills it, what it is for.',
    s: {
      frame: 's13',
      run: 2,
      place: [1, 6],
      time: '0:13.0',
      lantern: { lit: 1, fill: 0, isNew: true, key: true },
      card: { kind: 'intro', glyph: 'lantern', title: 'Lantern lit', line: 'Tricks and lights fill it. {boost}' },
      pools: { l: false, r: false },
    },
  },
  setpiece: {
    label: 'A set piece',
    says: 'Run 1, 25 s. One card owns the top while the set piece is on: its name, what to do, and the count.',
    s: {
      frame: 's25',
      run: 1,
      place: [4, 6],
      time: '0:25.0',
      card: { kind: 'set', title: 'The First Drop', line: 'Fly through 3 rings', dots: [0, 3] },
      pools: { l: false, r: false },
    },
  },
  combo: {
    label: 'A combo about to pay',
    says: 'Run 50, mid-carve. The combo shows only once it is worth keeping: the multiplier, what it pays, its clock, and the one risk.',
    s: { frame: 'm50-quiet', run: 50, place: [6, 9], time: '0:08.0', lantern: { lit: 0, fill: 0.68, key: true }, combo: { x: 3, total: 3291, t: 0.34, fuse: true }, tall: { place: [4, 9] } },
  },
  bank: {
    label: 'The combo paid',
    says: 'Run 50, 44 s. The callout says what the combo paid; the score shows under the time for 2 s, then goes.',
    s: { frame: 'm50-late', run: 50, place: [5, 9], time: '0:44.0', lantern: { lit: 1, fill: 0.5, key: true }, bank: { plus: 4296, total: 15942 }, callout: { text: 'Combo', fig: '+4,296' }, tall: { place: [4, 9] } },
  },
  near: {
    label: 'The last 300 m',
    says: 'Run 50, 120 m out. The line to the finish joins the time; the rider ahead stays in the pill to the line.',
    s: { frame: 'pc-final', run: 50, place: [5, 6], time: '2:52.7', finishIn: 120, lantern: { lit: 3, fill: 0, key: true }, rival: { name: 'vik_rides', gap: 35 } },
  },
};
