import type { HintKind, LessonState, ScreenRect } from './contract';
import type { InputMode } from '../game/input';
import { th } from './deck/hint';
import { tm } from './deck/mech';
import { tk } from './deck/keys';
import { h, kbd, kbdIcon, padBtn, padStick, sr } from './dom';
import { pushBox } from './hud';
import { icon, type IconName } from './icons';
import { keyOf } from './keycaps';
import { play } from './motion';
import './hint.css';
import { RANK, voice, type Ask } from '../game/voice';

/** Round 12 (q1): the rings' asks, one for each count of words, made once (no ask built a frame). */
const RINGS: readonly Ask[] = [1, 2].map((n) => ({ id: 'rings', place: 'low', rank: RANK.lesson - 1, size: n, words: String(n) }));
const ringsAsk = (n: number): Ask => RINGS[Math.min(2, Math.max(1, n)) - 1];
import { HINT_TIMING } from './timing';

// Round 10 (D1): the lessons, one at a time, at the foot of the screen (notes/r10-sketch.md 4).
//
// Keys, a mouse and a pad: an ink pill in the lesson lane, its glyphs first, then its verb (three words or fewer).
// Steer stands centred under the rider with its keys either side ("A, left, Steer, right, D"); every other lesson
// stands beside the sled, its left edge at 61% across, so it never meets the runners.
//
// Touch: two thumb rings rest at fixed places (landscape 15% and 85% across, 9% up; upright 24% and 76%, 7% up) and
// never move. A ring whose zone has not been used wears its word and a soft pool while no lesson is up. A lesson
// stands over its ring with a tail pointing at it (landscape), or hangs from the screen's edge on its thumb's side,
// its foot at 23% of the height, with a line down to its ring (upright, clear of the thumbs' band, ART.md 10). A touch
// lesson has no glyph of its own: its ring is its glyph. The boost's lesson points at the lantern button from its left.
//
// Round 11 (teach1, T3): the first-time tips share the lane, one at a time with the lessons: the boost's tip on keys, a
// mouse and a pad hangs under the lantern with a caret up at it ("E Press to boost"), as touch's stands by its button
// ("Tap here to boost"); the gate's ("Ride through one", an arch first), the wake's ("Stay in their wake", a ghost
// first) and the line's and the gift's stand beside the sled (on touch, in the lane over the thumbs' band).
//
// A lesson the player did flashes its check as it goes ("Good jump" for the jump). The keycaps print the player's own
// layout where the browser says it (KeyA is Q on an AZERTY keyboard).

/** The lesson a hint kind teaches (the kinds keep their save keys). */
type Lesson = 'steer' | 'crouch' | 'jump' | 'boost' | 'land' | 'drift' | 'spin' | 'flip' | 'draft' | 'charm' | 'line' | 'lineMissed' | 'gift' | 'combo' | 'lights';
const LESSON: Record<HintKind, Lesson> = { steer: 'steer', back: 'steer', crouch: 'crouch', pop: 'jump', boostPop: 'jump', dash: 'boost', stomp: 'land', drift: 'drift', spin: 'spin', flip: 'flip', flipSpin: 'flip', draft: 'draft', charm: 'charm', line: 'line', lineMissed: 'lineMissed', gift: 'gift', combo: 'combo', lights: 'lights' };
/** Round 11 (clear4): the tips that point at the lantern: the boost's, and the lights' ("Gold lights fill it"). */
const AT_LANTERN = (k: HintKind | null): boolean => k === 'dash' || k === 'lights';
export type Way = 'keys' | 'mouse' | 'touch' | 'pad';
export type { Lesson };
export const wayOf = (m: InputMode): Way => (m === 'keyboard' ? 'keys' : m === 'gamepad' ? 'pad' : m);

/** A lesson's words in the way the player is playing. */
export function lessonWords(kind: HintKind, mode: InputMode): string {
  const l = LESSON[kind];
  const w = wayOf(mode);
  // (Round 11, clear5: the way back to the course, with the steer lesson's keys and thumb.)
  if (kind === 'back') return th(`hint.back.${w}`);
  switch (l) {
    case 'steer':
    case 'boost':
    case 'land':
    case 'drift':
    case 'spin':
      return th(`hint.${l}.${w}`);
    // (Round 11: the lamplit line's and the gift's tips are the mech1 lane's words, deck/mech.ts.)
    case 'line':
      return tm('tip.line');
    case 'lineMissed':
      return tm('tip.lineMissed');
    case 'gift':
      return tm('tip.gift');
    default:
      return th(`hint.${l}`);
  }
}

/** Which thumb a touch lesson uses: the left (drag) or the right (hold), or neither (it stands elsewhere). */
const THUMB: Record<Lesson, 'l' | 'r' | null> = { steer: 'l', spin: 'l', crouch: 'r', jump: 'r', land: 'r', flip: 'r', drift: 'r', boost: null, draft: null, charm: null, line: null, lineMissed: null, gift: null, combo: null, lights: null };

// ---------------------------------------------------------------- the player's own keyboard

// (The printed key for a code on the player's layout is keycaps.ts's, which the HUD's boost cap reads too.)

// ---------------------------------------------------------------- glyphs

const space = (): HTMLElement => kbd(tk('key.space'), 'is-wide');
const glyph = (name: IconName, cls = ''): HTMLElement => icon(name, `gs10-g${cls ? ` ${cls}` : ''}`);

/** A lesson's glyphs in the way the player plays (the "How to ride" sheet draws the same: howto.ts). */
export function glyphs(l: Lesson, w: Way): HTMLElement[] {
  if (l === 'draft' || l === 'gift') return [glyph('ghost', 'is-ghost')];
  if (l === 'charm') return [glyph('arch', 'is-arch')];
  if (l === 'line' || l === 'lineMissed') return [glyph('lantern', 'is-lamp')];
  // (Round 11, first2: the combo's clock. A fixed "×2" chip stood beside a combo at ×4, and "Combo" in the chip read as a
  // key to press.)
  if (l === 'combo') return [glyph('timer', 'is-combo')];
  // (Round 11, clear4: a gold light, in the lights' gold.) (Round 11, clear5: as a flame, as the lights are drawn
  // (spiritlights.ts): with a star, a reader looked for stars on the course and found teardrop flames.)
  if (l === 'lights') return [glyph('flame', 'is-gold')];
  if (w === 'touch') return [];
  if (w === 'pad') {
    if (l === 'steer' || l === 'spin') return [padStick(th('hint.pad.stick'))];
    if (l === 'boost') return [padBtn(tk('key.x'))];
    if (l === 'drift') return [padBtn(tk('key.a')), padStick(th('hint.pad.stick'))];
    return [padBtn(tk('key.a'))];
  }
  if (w === 'mouse') {
    if (l === 'steer' || l === 'spin') return [glyph('arrowL', 'is-arrow'), glyph('mouse'), glyph('arrowR', 'is-arrow')];
    if (l === 'boost') return [glyph('mouse')];
    if (l === 'drift') return [glyph('mouseHold'), glyph('arrowL', 'is-arrow'), glyph('arrowR', 'is-arrow')];
    return [glyph('mouseHold')];
  }
  if (l === 'spin') return [kbd(keyOf('KeyA')), kbd(keyOf('KeyD'))];
  if (l === 'boost') return [kbd(keyOf('KeyE'))];
  if (l === 'drift') return [space(), kbd(keyOf('KeyD'))];
  return [space()];
}

/** The lesson's pill: its glyphs, then its verb. Steer on keys says which key goes which way, either side of the verb. */
function pill(kind: HintKind, mode: InputMode): HTMLElement {
  const l = LESSON[kind];
  const w = wayOf(mode);
  const words = h('span', 'gs10-verb', lessonWords(kind, mode));
  const el = h('div', `gs10-lesson is-${l} is-${w}`);
  if (l === 'steer' && w === 'keys') {
    const left = h('span', 'gs10-glyphs', kbd(keyOf('KeyA')), kbdIcon('arrowL', th('hint.key.left')));
    const right = h('span', 'gs10-glyphs', kbdIcon('arrowR', th('hint.key.right')), kbd(keyOf('KeyD')));
    el.append(left, words, right);
    return el;
  }
  const g = glyphs(l, w);
  if (g.length) el.append(h('span', 'gs10-glyphs', ...g));
  // (Round 12, q2, q1's item 11: the boost's cost under its instruction, before the press: "Press to boost / Costs one
  // save". Done, the instruction ticks and the cost takes its line, as DECISIONS 441 has it: costOf.)
  if (l === 'boost') el.append(h('span', 'gs10-say', words, h('span', 'gs10-cost', th('hint.boost.done'))));
  else el.append(words);
  return el;
}

/** A pill turned into its done state: a check, its glyphs kept (the key or button that did it), and its words (the
 *  jump's own: "Good jump"). (Round 11, clear5: the boost's keeps its instruction, ticked, and says its cost after:
 *  `costOf`.) */
function doneOf(el: HTMLElement, kind: HintKind): void {
  el.classList.add('is-done');
  const verb = el.querySelector('.gs10-verb');
  if (verb && LESSON[kind] === 'jump') verb.textContent = th('hint.jump.done');
  if (verb && LESSON[kind] === 'crouch') verb.textContent = th('hint.crouch.done');
  el.prepend(h('span', 'gs10-check', icon('check')));
}

/** Round 11 (clear5, DECISIONS 441): the boost's done pill, once its ticked instruction has had its DONE_MS, says what
 *  the boost cost ("Costs one save"), its check and its key kept. The blind pairs chose the instruction kept up with its
 *  tick over the cost in its place (clear4's pairs 03 and 19); the sheet's readers learnt the spend from the cost. */
function costOf(el: HTMLElement): void {
  const verb = el.querySelector('.gs10-verb');
  if (verb) verb.textContent = th('hint.boost.done');
  el.querySelector('.gs10-cost')?.remove();
}

// ---------------------------------------------------------------- the layer

interface Occ {
  root: HTMLElement;
  els: Element[];
}

// (Round 12, q1: the done lesson's times live in ui/timing.ts, which the first script reads without this chunk.)
const { DONE_MS, BOOST_DONE_MS, OUT_MS } = HINT_TIMING;
/** A new lesson rises this far into place as it enters. */
const ENTRY_RISE = 10;

export class Hint {
  readonly el: HTMLElement;
  /** Called when a lesson comes or goes (the occluder cache). */
  onLayout: () => void = () => undefined;
  private kind: HintKind | null = null;
  private mode: InputMode = 'keyboard';
  private state: LessonState = { riding: false, drag: false, hold: false };
  private tall = false;
  /** What is drawn now (the lane, or the thumbs with a touch lesson in them), and what is still fading out. */
  private cur: Occ | null = null;
  private leaving: Occ[] = [];
  /** The live words a reader hears as a lesson comes (the pill itself is hidden from the reader). */
  private readonly said: HTMLElement;
  /** Round 12 (q1): the thumb rings' words have the Voice's leave (they stand in the low place as a lesson does). */
  private ringWords = true;

  constructor(parent: HTMLElement) {
    this.el = h('div', 'gs-hintlayer');
    this.said = sr('');
    this.said.setAttribute('role', 'status');
    this.said.setAttribute('aria-live', 'polite');
    this.el.append(this.said);
    parent.append(this.el);
    if (typeof window !== 'undefined')
      window.addEventListener('resize', () => {
        const tall = innerWidth < innerHeight;
        if (tall !== this.tall && this.cur) this.draw(false);
      });
  }

  /**
   * Pushes the boxes of the lesson on screen into the occluder pool from index n; returns the new count. A lesson
   * entering is measured where it lands, not where its entry animation has it this frame; one fading out counts
   * until it has gone. Read inside the occluder pass.
   */
  measure(out: ScreenRect[], n: number): number {
    for (const o of this.leaving) n = pushBoxes(out, n, o, 0);
    if (this.cur) n = pushBoxes(out, n, this.cur, entryOffset(this.cur.root));
    return n;
  }

  /** The lesson to show (null: none), in the way the player plays; `done`: the lesson that went was done. */
  set(kind: HintKind | null, mode: InputMode, _learned?: boolean, done?: HintKind | null): void {
    const same = kind === this.kind && mode === this.mode;
    if (same && !done) return;
    const was = this.kind;
    this.kind = kind;
    this.mode = mode;
    this.draw(true, done && done === was ? done : null);
    // (Emptied when nothing is up, so the same lesson shown again is read out again.)
    this.said.textContent = kind ? (LESSON[kind] === 'boost' ? `${lessonWords(kind, mode)}. ${th('hint.boost.done')}.` : lessonWords(kind, mode)) : '';
  }

  /** Whether a run is ridden, and which touch zones the player has used (each ring wears its word until then). */
  setState(s: LessonState): void {
    // (Round 12, q1: on touch the rings' words, with no lesson up, are the low place's lesson: asked of the Voice every
    // frame (app.ts sends this each frame of a run), one thing for each word.)
    const n = !this.kind && s.riding && this.mode === 'touch' ? (s.drag ? 0 : 1) + (s.hold ? 0 : 1) : 0;
    const words = n === 0 || voice.state(ringsAsk(n));
    const o = this.state;
    if (o.riding === s.riding && o.drag === s.drag && o.hold === s.hold && words === this.ringWords) return;
    this.state = { ...s };
    this.ringWords = words;
    this.draw(false);
  }

  /** The run is over (or starts): the rings go with it. */
  ride(on: boolean): void {
    if (this.state.riding !== on) this.setState({ ...this.state, riding: on });
  }

  /** Draws what is up now; the last drawing fades out (or flashes its check first, when its lesson was done). */
  private draw(animate: boolean, done: HintKind | null = null): void {
    this.tall = typeof window !== 'undefined' && innerWidth < innerHeight;
    const old = this.cur;
    this.cur = null;
    // (The lantern's box is read before anything is written, so the boost's lesson costs no forced layout.)
    const lantern = AT_LANTERN(this.kind) ? lanternBox() : null;
    if (old) this.retire(old, animate, done);
    const node = this.build();
    if (node) {
      if (AT_LANTERN(this.kind) && this.mode === 'touch') placeByLantern(node.root, lantern);
      else if (AT_LANTERN(this.kind)) placeUnderLantern(node.root, lantern);
      this.el.append(node.root);
      this.cur = node;
      const lesson = node.root.querySelector<HTMLElement>('.gs10-lesson') ?? (node.root.classList.contains('gs10-lane') ? node.root : null);
      if (animate && lesson && this.kind) play(lesson, [{ opacity: 0, transform: `translateY(${ENTRY_RISE}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
    this.onLayout();
  }

  private retire(o: Occ, animate: boolean, done: HintKind | null): void {
    const lesson = o.root.querySelector<HTMLElement>('.gs10-lesson');
    const out = (): void => {
      const a = animate ? play(o.root, [{ opacity: 1 }, { opacity: 0 }], { duration: OUT_MS, easing: 'ease-in', fill: 'forwards' }) : null;
      const gone = (): void => {
        o.root.remove();
        const n = this.leaving.length;
        this.leaving = this.leaving.filter((x) => x !== o);
        if (this.leaving.length !== n) this.onLayout();
      };
      if (a) a.onfinish = gone;
      else gone();
    };
    this.leaving.push(o);
    if (done && lesson) {
      doneOf(lesson, done);
      // (The rings around a done touch lesson go at once: the check stands alone.)
      for (const x of Array.from(o.root.querySelectorAll('.gs10-spot, .gs10-pool'))) if (!x.contains(lesson)) x.remove();
      o.root.classList.add('is-leaving');
      if (LESSON[done] === 'boost') {
        // (Round 11, clear5: the instruction ticked, then its cost: costOf.)
        window.setTimeout(() => {
          if (!o.root.isConnected) return;
          costOf(lesson);
          if (!this.kind) this.said.textContent = th('hint.boost.done');
          this.onLayout();
        }, DONE_MS);
        window.setTimeout(out, DONE_MS + BOOST_DONE_MS);
      } else window.setTimeout(out, DONE_MS);
    } else out();
  }

  private build(): Occ | null {
    const k = this.kind;
    const touch = this.mode === 'touch';
    if (!touch) {
      if (!k) return null;
      const p = pill(k, this.mode);
      // (Round 11: the boost's tip hangs under the lantern, its caret up at it: placeUnderLantern.)
      const lane = h('div', `gs10-lane${LESSON[k] === 'steer' ? '' : AT_LANTERN(k) ? ' is-lantern' : ' is-side'}`, p);
      lane.setAttribute('aria-hidden', 'true');
      return { root: lane, els: [p] };
    }
    // Touch: the boost stands by the lantern button, the slipstream in the lane over the thumbs' band; every other
    // lesson stands over its ring.
    const l = k ? LESSON[k] : null;
    const thumb = l ? THUMB[l] : null;
    const s = this.state;
    const idle = !k && s.riding;
    const showL = thumb === 'l' || (idle && !s.drag) || l === 'drift';
    const showR = thumb === 'r' || (idle && !s.hold);
    if (!k && !showL && !showR) return null;
    const root = h('div', `gs10-thumbs ${this.tall ? 'is-tall' : 'is-land'}`);
    root.setAttribute('aria-hidden', 'true');
    const els: Element[] = [];
    // A soft pool over each zone not yet used, while nothing else is asked of it.
    if (!k && !s.drag) root.append(h('div', 'gs10-pool is-l'));
    if (!k && !s.hold) root.append(h('div', 'gs10-pool is-r'));
    const spot = (side: 'l' | 'r', on: boolean): HTMLElement => {
      const ringCls = side === 'l' ? 'is-drag' : l === 'land' ? 'is-tap' : l === 'jump' ? 'is-lift' : 'is-hold';
      const ring = h('span', `gs10-ring ${ringCls}${on ? ' is-on' : ''}`, icon(side === 'l' ? 'drag' : 'hold'));
      const sp = h('div', `gs10-spot is-${side}`, ring);
      els.push(ring);
      if (idle && this.ringWords) {
        const w = h('span', 'gs10-ring-w', th(side === 'l' ? 'hint.ring.drag' : 'hint.ring.hold'));
        sp.append(w);
        els.push(w);
      }
      return sp;
    };
    let spotL: HTMLElement | null = null;
    let spotR: HTMLElement | null = null;
    if (showL) root.append((spotL = spot('l', thumb === 'l' || l === 'drift')));
    if (showR) root.append((spotR = spot('r', thumb === 'r')));
    if (k && l) {
      const p = pill(k, 'touch');
      els.push(p);
      if (thumb) {
        const at = thumb === 'l' ? spotL : spotR;
        if (this.tall) {
          // Upright: from the screen's edge on the thumb's side, a line down to the ring.
          const hang = h('div', `gs10-hang is-${thumb}`, p);
          p.append(h('span', 'gs10-line'));
          root.append(hang);
        } else {
          p.classList.add('has-tail');
          at?.prepend(p);
        }
      } else {
        // The boost by the lantern button (placed once it is in the page); the slipstream in the lane.
        p.classList.add(AT_LANTERN(k) ? 'is-by-lantern' : 'is-lane');
        root.append(p);
      }
    }
    return { root, els };
  }

}

/** The lantern button's box on screen (the hud lane's; `data-lesson-anchor="boost"` or `.gs-lantern`), or null. */
function lanternBox(): DOMRect | null {
  const btn = Array.from(document.querySelectorAll<HTMLElement>('[data-lesson-anchor="boost"], .gs-lantern')).find((e) => e.checkVisibility?.() ?? true);
  const r = btn?.getBoundingClientRect();
  return r && r.width >= 4 && r.height >= 4 ? r : null;
}

/** Round 12 (q2, the critics' recheck c8): on an upright screen the touch boost lesson's foot stands no lower than this
 *  share of the screen's height, over the rider's hat (at 44.7% on 390x844). */
const ABOVE_FOOT = 0.43;

/** The touch boost lesson stands to the left of the lantern button, its tail pointing at it (over the right thumb
 *  when there is no button to point at). On an upright screen it stands over the button, a line down to it: to its left
 *  it stood across the rider (390x844, the critics' recheck c8). */
function placeByLantern(root: HTMLElement, r: DOMRect | null): void {
  const p = root.querySelector<HTMLElement>('.gs10-lesson.is-by-lantern');
  if (!p) return;
  if (!r) {
    p.classList.add('is-fallback');
    return;
  }
  // (Toggled, not added: a phone turned on its side stands it beside the button again.)
  const upright = innerWidth < innerHeight;
  p.classList.toggle('is-above', upright);
  if (upright) {
    const foot = Math.round(Math.min(r.top - 12, innerHeight * ABOVE_FOOT));
    p.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
    p.style.top = `${foot}px`;
    p.style.setProperty('--tail-h', `${Math.max(6, Math.round(r.top - foot - 3))}px`);
    p.style.setProperty('--tail-r', `${Math.round(r.width / 2)}px`);
    return;
  }
  p.style.right = `${Math.round(innerWidth - r.left + 12)}px`;
  p.style.top = `${Math.round(r.top + r.height / 2)}px`;
}

/** Round 11: on keys, a mouse or a pad the boost's tip hangs under the lantern, right-aligned to it, its caret up at
 *  the cells (in the lane beside the sled when there is no lantern to point at). */
function placeUnderLantern(root: HTMLElement, r: DOMRect | null): void {
  if (!r) {
    root.classList.replace('is-lantern', 'is-side');
    return;
  }
  root.style.top = `${Math.round(r.bottom + 12)}px`;
  root.style.right = `${Math.max(8, Math.round(innerWidth - r.right))}px`;
}

/** How far the entry animation still has a lesson below where it lands (px, from its computed transform). */
function entryOffset(root: HTMLElement): number {
  const el = root.querySelector<HTMLElement>('.gs10-lesson') ?? root;
  if (el.getAnimations().length === 0) return 0;
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  const m = /^matrix\(([^)]+)\)$/.exec(t);
  const ty = m ? Number(m[1].split(',')[5]) : 0;
  return Number.isFinite(ty) ? ty : 0;
}

function pushBoxes(out: ScreenRect[], n: number, o: Occ, dy: number): number {
  for (const el of o.els) {
    if (!el.isConnected) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    n = pushBox(out, n, r.left, r.top - dy, r.right, r.bottom - dy);
  }
  return n;
}
