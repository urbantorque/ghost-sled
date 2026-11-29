// Round 10, the sketch lane: what the HUD, first-minute and results prototypes share. The game's own glyph family
// (ui/icons.ts) and art (ui/art.ts); the input glyphs drawn as the HUD draws them (ART.md 10: a key is a pill with a lip,
// a pad's face button a round cap with a 2 px rim and no lip, the stick bare, a touch glyph a ring on an ink disc);
// one teaching prompt; the backdrop frame; and the size a screen is laid out for. Nothing here is imported by the game.
import { iconSvg, type IconName } from '../../src/ui/icons';

export type Kid = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const k of kids) if (k !== null && k !== undefined && k !== false) el.append(k);
  return el;
}

export function ico(name: IconName, cls = ''): HTMLSpanElement {
  const s = h('span', `k-i${cls ? ' ' + cls : ''}`);
  s.innerHTML = iconSvg(name);
  s.setAttribute('aria-hidden', 'true');
  return s;
}

export function sr(text: string): HTMLSpanElement {
  return h('span', 'k-sr', text);
}

export const q = new URLSearchParams(location.search);

/** How the player is playing, which picks every glyph: keys (and a mouse), touch, or a pad. */
export type Input = 'keys' | 'touch' | 'pad';

export function input(): Input {
  const v = q.get('input');
  if (v === 'keys' || v === 'touch' || v === 'pad') return v;
  return matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
}

/** The form a screen is drawn for: a landscape screen (every CrazyGames size is 16:9) or a phone held upright. */
export type Form = 'land' | 'tall';

export function form(): Form {
  return innerWidth < innerHeight ? 'tall' : 'land';
}

/** The captured frame under a screen: `desk-<name>-clean.jpg` on a landscape screen, `phone-<name>-clean.jpg` upright.
 *  Every landscape size is 16:9, so one 1280 x 720 frame covers them all (the canvas's labels are drawn at its scale). */
export function backdrop(el: HTMLElement, name: string): void {
  const f = form() === 'tall' ? 'phone' : 'desk';
  el.style.backgroundImage = `url("${new URL(`./frames/${f}-${name}.jpg`, import.meta.url).href}")`;
}

// ---------------------------------------------------------------- glyphs

/** A key: a pill at least half again as wide as it is tall, with its lip. */
export function key(label: string, wide = false): HTMLElement {
  const k = h('kbd', `k-key${wide ? ' is-wide' : ''}`, label);
  return k;
}

export function keyIcon(name: IconName, label: string): HTMLElement {
  const k = h('kbd', 'k-key is-ico', ico(name));
  k.setAttribute('aria-label', label);
  return k;
}

/** A pad's face button: a round cap with a 2 px rim and no lip, so A the button never reads as A the key. */
export function padBtn(letter: string): HTMLElement {
  return h('span', 'k-pad', letter);
}

export function padStick(): HTMLElement {
  return h('span', 'k-stick', ico('stick'));
}

/** A touch glyph: where the thumb goes and what it does, on an ink disc. */
export function thumb(kind: 'drag' | 'hold' | 'tap' | 'lift'): HTMLElement {
  const g = h('span', `k-thumb is-${kind}`, ico(kind === 'drag' ? 'drag' : 'hold'));
  return g;
}

// ---------------------------------------------------------------- the teaching prompt

/** One lesson: its words (three or fewer) for each input, and its glyphs. `side` puts a touch lesson beside its thumb. */
export interface Lesson {
  id: string;
  words: Record<Input, string>;
  glyphs: Record<Input, () => HTMLElement[]>;
  side: 'left' | 'right';
}

const steerKeys = (): HTMLElement[] => [key('A'), key('D')];
const space = (): HTMLElement[] => [key('Space', true)];

export const LESSONS: Record<string, Lesson> = {
  steer: {
    id: 'steer',
    words: { keys: 'Steer', touch: 'Drag to steer', pad: 'Steer' },
    glyphs: { keys: steerKeys, touch: () => [thumb('drag')], pad: () => [padStick()] },
    side: 'left',
  },
  crouch: {
    id: 'crouch',
    words: { keys: 'Hold to crouch', touch: 'Hold to crouch', pad: 'Hold to crouch' },
    glyphs: { keys: space, touch: () => [thumb('hold')], pad: () => [padBtn('A')] },
    side: 'right',
  },
  jump: {
    id: 'jump',
    words: { keys: 'Release to jump', touch: 'Release to jump', pad: 'Release to jump' },
    glyphs: { keys: space, touch: () => [thumb('lift')], pad: () => [padBtn('A')] },
    side: 'right',
  },
  boost: {
    id: 'boost',
    words: { keys: 'Press to boost', touch: 'Tap to boost', pad: 'Press to boost' },
    glyphs: { keys: () => [key('E')], touch: () => [], pad: () => [padBtn('X')] },
    side: 'right',
  },
  land: {
    id: 'land',
    words: { keys: 'Tap when landing', touch: 'Tap when landing', pad: 'Tap when landing' },
    glyphs: { keys: space, touch: () => [thumb('tap')], pad: () => [padBtn('A')] },
    side: 'right',
  },
  drift: {
    id: 'drift',
    words: { keys: 'Hold and turn', touch: 'Hold and drag', pad: 'Hold and turn' },
    glyphs: { keys: () => [key('Space', true), key('D')], touch: () => [thumb('hold'), thumb('drag')], pad: () => [padBtn('A'), padStick()] },
    side: 'right',
  },
};

/** The prompt as the HUD draws it: an ink pill, the glyphs first, then the verb. On touch it stands beside its thumb. */
export function prompt(id: string, inp: Input, o: { state?: 'in' | 'done'; cls?: string; live?: boolean; bare?: boolean } = {}): HTMLElement {
  const l = LESSONS[id];
  const el = h('div', `k-prompt is-${l.id} is-${inp}${o.state ? ' is-' + o.state : ''}${o.cls ? ' ' + o.cls : ''}${o.bare ? ' is-bare' : ''}`);
  if (id === 'steer' && inp === 'keys') {
    // Steer says which key goes which way: A and left before the verb, right and D after it.
    el.append(h('span', 'k-glyphs', key('A'), ico('arrowL', 'k-arrow')), h('span', 'k-verb', l.words[inp]), h('span', 'k-glyphs', ico('arrowR', 'k-arrow'), key('D')));
    if (o.live) el.setAttribute('role', 'status');
    return el;
  }
  const g = h('span', 'k-glyphs');
  // (bare: the lesson stands over its thumb's ring, which is its glyph.)
  if (!o.bare) for (const x of l.glyphs[inp]()) g.append(x);
  if (g.childElementCount) el.append(g);
  el.append(h('span', 'k-verb', l.words[inp]));
  if (o.live) el.setAttribute('role', 'status');
  return el;
}

/** A figure and its unit never part at a line's end ("3 m", "1.6 s"). */
export const nb = (s: string): string => s.replace(/(\d) (m\/s|m|s)\b/g, '$1\u00a0$2');

/** Words count, as the brief's bars count them (a figure with its word is two). */
export function words(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export const fmt = (n: number): string => n.toLocaleString('en-GB');
export const ordinal = (n: number): [string, string] => [String(n), n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')];
