import type { MedalSet, MountainCard, ScreenRect, TitleDoor, TitleModel, TitleTrial, UIHandlers } from './contract';
import type { InputMode } from '../game/input';
import { oldLinkLine } from '../game/challenge';
import { clock } from '../game/standing';
import { btn, h, kbd, type Kid, Layer, padBtn, sr, type Ctx } from './dom';
import { metres } from './fmt';
import { icon, type IconName } from './icons';
import { b9, ico9, medalDisc, ordinal9, sheetGivesBack, sheetOpen } from './kit9';
import { EASE_OUT, play, reduced } from './motion';
import { posterUrl } from './posterpics';
import { pushRect } from './rects';
import { curly } from './words';
import { ALL_NAMED, type Reach, shownMountains } from '../game/reached';
import { SLOT, around, tt } from './deck/title';
import { ty } from './deck/today';
import { calledName } from './deck/twelve';
import { mountainLine, mountainName, mountainShort } from './deck/names';
import { todayGo, todayLine, todayPill, todayRows, todayTries, todayVeil } from './todayui';
import { goalRider, runGoalWords as goalWhy } from '../game/goals';
import './trials.css';
import './title.css';

// The title (22 December 2026, DECISIONS 510): the mountain is the menu. The scene fills the screen; on it stand the
// mountain's name, one line that says what this run is for, and Ride. A small wordmark keeps the top left corner; the
// garage and settings are round buttons in the top right; and the mountains lie side by side: an arrow at each edge names
// the next one over, and a swipe or an arrow key goes there. Under the line stand a flag, with your best time here (its
// room holds the medals, the time of day and the mirror), and the way to Today's Race, said in words (DECISIONS 520 and
// 521; the medals, the time of day, the mirror and a flame to guess at stood on the title). Today's Race is a title of its
// own: the day's hill, three tries, the times to beat, one button, and the way back (todayui.ts). (It
// was the logo, a strip of up to eight picture chips, Ride with its reason, a line of what opens next, and four doors:
// nine buttons and 26 words over the best picture in the game.) A door opens a room from the logo's side (the bottom on
// a phone): rooms.ts, loaded on demand. Moving between mountains is a card that holds the new place's picture, its name
// where the title will set it (round 7; the picture, DECISIONS 526).

export interface TitleMenuHooks {
  openSleds(): void;
  openSettings(): void;
}

/**
 * Each place in a few plain words (the names deck's `mountain.<id>.line`), on the veil that carries the title from one
 * mountain to the next, and Ride's reason when nothing else is. Round 10 (W2): one line for one place, said the same in
 * both.
 */
export function placeLine(id: string): string | null {
  return mountainLine(id) || null;
}

/** What the title may name yet (game/reached.ts): a model built without a reach names everything. */
export const reachIn = (m: Pick<TitleModel, 'reach'>): Reach => m.reach ?? ALL_NAMED;

/** A mountain's short name, as a player says it (the names deck's `mountain.<id>.short`: the picker's chips and Ride carry
 *  these), else its name without a leading "The" or a trailing kind of place, so a mountain added later has one too. */
export function shortName(c: Pick<MountainCard, 'id' | 'name'>): string {
  const s = mountainShort(c.id);
  return s !== c.id ? s : c.name.replace(/^The /, '').replace(/ (Glacier|Peak|Ridge|Mountain)$/, '');
}

/**
 * The picker's order: the unlock path (each mountain's unlockGhosts, gentlest first), the finale last, whatever the
 * order the mountains were registered in (round 9's three are appended to MOUNTAINS in phase B, between the five on the
 * path: Pinecrest 0, Frostfang 4, Gablefall 8, Ember 12, the Old Run 18, Sakura 24, Gullhaven 32, Lanternfall). A card
 * that does not say keeps its place among the rest.
 */
export function pickerOrder<T extends Pick<MountainCard, 'id' | 'biome' | 'unlockGhosts' | 'finale'>>(cards: readonly T[]): T[] {
  const last = (c: T): boolean => c.finale ?? (c.id === 'lanternfall' || c.biome === 'lantern');
  const at = (c: T, i: number): number => (last(c) ? Number.POSITIVE_INFINITY : (c.unlockGhosts ?? i));
  return cards
    .map((c, i) => ({ c, k: at(c, i), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.c);
}

/** The veil's beats (ms): it sweeps over the scene, the app builds the new mountain under it, the name holds long
 *  enough to read, and it sweeps on and off. screens.css (.gs-t-veil) carries the same figures. */
export const TRAVEL_TIMING = { IN_MS: 260, HOLD_MS: 420, OUT_MS: 460 } as const;

/** Clear space under the card's words (px). */
const VEIL_FOOT = 6;

/** A screen taller than it is wide: the card holds the picture taken for one. */
const upright = (): boolean => window.innerHeight > window.innerWidth;

/** How long the title stands before it fetches the pictures of the mountains next door (ms). */
const NEXT_PIC_MS = 2500;

/** How long the line says what opens a locked mountain that was pressed. */
const LOCKED_SAY_MS = 3200;

const DOOR_ICON: Record<'garage' | 'settings', IconName> = { garage: 'sledBold', settings: 'gear' };

/** A swipe across the title goes to the next mountain past this (px), if it ran more across than down. */
const SWIPE_PX = 48;
/** A press that moved no further than this (px) is a tap. */
const TAP_PX = 12;

/** One of the mountains the title can stand at. */
export interface Stop {
  id: string;
  name: string;
  card: MountainCard;
}

/** Where an arrow or a swipe can go, in order: the mountains. (Today's Race has a way in and a way back of its own.) */
export function stops(m: TitleModel): Stop[] {
  return shownMountains(pickerOrder(m.mountains), reachIn(m).run, m.selected).map((c) => ({ id: c.id, name: shortName(c), card: c }));
}

/** The stop one over from the one picked, that way: the nearest that is open, or if none is, the nearest that is locked. A
 *  pick that is none of them (the week's Cup) has the first open mountain after it. */
export function stopBeside(list: readonly Stop[], selected: string, way: -1 | 1): Stop | null {
  const at = list.findIndex((x) => x.id === selected);
  if (at < 0) return way < 0 ? null : (list.find((x) => !x.card.locked) ?? null);
  const side = way > 0 ? list.slice(at + 1) : list.slice(0, at).reverse();
  return side.find((x) => !x.card.locked) ?? side[0] ?? null;
}

/** Today's Race, when the title stands at it. */
const dayOf = (m: TitleModel): TitleModel['today'] => (m.selected === 'daily' ? (m.today ?? null) : null);

/** The big name and the line under it: the place, and what this run is for, in one sentence. */
export function titleHead(m: TitleModel): { name: string; line: string } {
  const w = titleRide(m);
  // (A friend's challenge names its mountain; the card over the name says whose ghost, and what to beat.)
  if (m.challenge && (m.challenge.old || m.challenge.mountain) && !m.challenge.daily) return { name: m.mountains.find((x) => x.name === m.challenge?.mountain || shortName(x) === m.challenge?.mountain)?.id ? shortName(m.mountains.find((x) => x.name === m.challenge?.mountain || shortName(x) === m.challenge?.mountain)!) : m.challenge.mountain, line: '' };
  const day = dayOf(m);
  if (day) return { name: mountainShort(day.hill), line: todayLine(day) };
  if (m.selected === 'cup') return { name: tt('title.cup'), line: w.why };
  if (m.selected === 'trial') return { name: tt('title.trial'), line: w.why };
  const sel = m.mountains.find((x) => x.id === m.selected) ?? null;
  const name = sel ? shortName(sel) : mountainShort('pinecrest');
  const line = w.why;
  return { name, line: line === name || line === sel?.name ? (placeLine(sel?.id ?? 'pinecrest') ?? '') : line };
}

/** A room as the title holds it while open (rooms.ts). */
interface OpenRoom {
  door: TitleDoor;
  el: HTMLElement;
  close(): void;
  update(m: TitleModel): void;
}

export class Title {
  readonly layer: Layer;
  private readonly el: HTMLElement;
  /** The model on screen (the rooms read it; the capture scripts too). */
  model: TitleModel | null = null;
  /** The veil that carries the title from one mountain to the next, kept across renders so its sweep is never cut by
   *  the re-render it covers. */
  private readonly veil: HTMLElement;
  /** The picture it holds: the place it is on its way to (DECISIONS 526). */
  private readonly veilPic: HTMLImageElement;
  private readonly veilTxt: HTMLElement;
  private readonly veilName: HTMLElement;
  private readonly veilLine: HTMLElement;
  /** Round 10 (DECISIONS 426): under the line, how far the compile under the veil has got, once the wait runs past
   *  the veil's own beat. */
  private readonly veilBar: HTMLElement;
  private travelling = false;
  private nextTimer = 0;
  private readonly fetched = new Map<string, HTMLImageElement>();
  private travelTimers: number[] = [];
  /** The first-visit sound toggle: muted here, and the master volume it gives back. */
  private muted = false;
  private unmuteTo = 1;
  /** A locked mountain just pressed: the line says what opens it, for a moment. */
  private locked: MountainCard | null = null;
  private lockedTimer = 0;
  private main: HTMLElement | null = null;
  private lineEl: HTMLElement | null = null;
  private room: OpenRoom | null = null;
  /** The title's panels moved (a room opened or closed): the ghost tags' occluders are measured again (ui.ts). */
  onLayout: () => void = () => undefined;
  /** The intro lines whose door was opened this session (the app is told too, onIntroSeen). */
  private readonly seen = new Set<string>();
  private entered = false;
  private down: { id: number; x: number; y: number; onScene: boolean } | null = null;

  constructor(
    parent: HTMLElement,
    private readonly ctx: Ctx,
    private readonly hd: UIHandlers,
    private readonly hooks: TitleMenuHooks,
  ) {
    this.el = h('section', 'gs-title gs9-title');
    this.el.setAttribute('aria-label', tt('title.name'));
    parent.append(this.el);
    this.veilName = h('span', 'gs-t-veil-name');
    this.veilName.setAttribute('translate', 'no');
    this.veilLine = h('span', 'gs-t-veil-line');
    this.veilBar = h('span', 'gs-t-veil-bar', h('i', ''));
    this.veilPic = h('img', 'gs-t-veil-pic');
    this.veilPic.alt = '';
    this.veilTxt = h('span', 'gs-t-veil-txt', this.veilName, this.veilLine, this.veilBar);
    this.veil = h('div', 'gs-t-veil', h('span', 'gs-t-veil-slab', h('span', 'gs-t-veil-still', h('span', 'gs-t-veil-screen', this.veilPic, this.veilTxt))));
    this.veil.setAttribute('aria-hidden', 'true');
    this.veil.hidden = true;
    this.layer = new Layer(this.el, 220);
    window.addEventListener('resize', () => {
      if (this.layer.open) this.dock();
    });
    // The mountains lie side by side: a swipe, or an arrow key, goes to the next one over. A tap on the picture rides, as
    // it always has; it is read as the finger lifts (not as it lands, as a run's presses are), so a swipe never rides.
    this.el.addEventListener('pointerdown', (e) => {
      const onScene = e.target instanceof Element && !e.target.closest('button, .gs9-sheet');
      this.down = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, onScene } : null;
    });
    window.addEventListener('pointerup', (e) => {
      const d = this.down;
      this.down = null;
      if (!d || d.id !== e.pointerId || this.room || !this.layer.open || this.el.inert) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.4) this.step(dx < 0 ? 1 : -1);
      else if (d.onScene && Math.hypot(dx, dy) <= TAP_PX && !this.travelling && !this.model?.challenge?.waiting && this.model && (dayOf(this.model)?.left ?? 1) > 0) this.hd.onRide();
    });
    window.addEventListener('pointercancel', () => (this.down = null));
    window.addEventListener('keydown', (e) => {
      const way = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
      // (Alt and the left arrow is the browser's Back.)
      if (!way || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || !this.layer.open || this.el.inert || this.room || sheetOpen()) return;
      e.preventDefault();
      this.step(way);
    }, true);
  }

  /** A room is open over the title. */
  get roomOpen(): boolean {
    return this.room !== null;
  }

  show(m: TitleModel): void {
    if (m.master !== undefined) {
      this.muted = m.master <= 0;
      if (m.master > 0) this.unmuteTo = m.master;
    }
    const fresh = !this.layer.open;
    if (fresh) this.entered = false;
    const a = document.activeElement;
    const fk = !fresh && a instanceof HTMLElement && this.main?.contains(a) ? (a.dataset.fk ?? null) : null;
    this.model = m;
    this.render(m);
    this.layer.show();
    if (fk) this.el.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
    // A room open over the title takes the new model in place (its Choose appears once its field is in).
    if (this.room) {
      if (m.firstVisit) this.room.close();
      else this.room.update(m);
    }
    this.dock();
  }

  /**
   * Where a toast docks while the title is up (--title-dock on the UI root, used on phones held upright): just under
   * the wordmark's row. Layout offsets, so the entrance animation's transform never moves it.
   */
  private dock(): void {
    const logo = this.el.querySelector<HTMLElement>('.gs-tm-mark, .gs-td-head');
    if (!logo) return;
    let y = logo.offsetHeight;
    for (let e: HTMLElement | null = logo; e && e !== this.el.parentElement; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    this.el.parentElement?.style.setProperty('--title-dock', `${Math.round(y)}px`);
  }

  /** The title's words and buttons, for the ghost tags to keep off (ui.ts occluders), and a room while one is open. */
  measure(out: ScreenRect[], n: number): number {
    if (!this.layer.open || !this.main) return n;
    for (const b of Array.from(this.main.querySelectorAll('.gs-tm-mark, .gs-tm-ico, .gs-tm-go, .gs-tm-name, .gs-tm-line, .gs-tm-extra, .gs-tm-over, .gs-tm-ride, .gs-td-head, .gs-td-back, .gs-td-tries, .gs-td-rows'))) n = pushRect(out, n, b);
    if (this.room) n = pushRect(out, n, this.room.el);
    return n;
  }

  hide(): void {
    this.room?.close();
    this.endTravel();
    window.clearTimeout(this.lockedTimer);
    this.locked = null;
    this.layer.hide();
  }

  /** The reel cut back to the start of its shot: a short dip of ink over the scene, so the loop reads as an edit.
   *  Nothing under reduced motion, and never over a veil already crossing. */
  cut(): void {
    if (!this.layer.open || this.travelling || reduced() || typeof this.el.animate !== 'function') return;
    const scrim = this.el.querySelector('.gs-title-dip');
    scrim?.animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 520, easing: EASE_OUT });
  }

  /**
   * Picking another mountain is a designed move, not a swap: a slab crosses the scene from the logo's side and shows the
   * new place's picture as it goes, the app builds the mountain under it (`go`), and it sweeps on off the far edge to show
   * the new shot. The place's name stands where the title sets it, so it holds still while the scene arrives behind it
   * (DECISIONS 526; it was the name on a plain gradient). Under reduced motion the mountain changes at once.
   */
  travel(id: string, name: string, go: () => void, line?: string): void {
    if (this.travelling) return;
    if (reduced() || typeof this.veil.animate !== 'function') {
      go();
      return;
    }
    this.travelling = true;
    this.veil.className = `gs-t-veil v-${id} is-in`;
    const card = this.model?.mountains.find((x) => x.id === id);
    this.veilName.textContent = card ? shortName(card) : name;
    this.dressVeil(card?.biome ?? (id === 'daily' ? this.model?.daily.biome : undefined));
    this.veilLine.textContent = line ?? placeLine(id) ?? '';
    this.veil.hidden = false;
    const T = TRAVEL_TIMING;
    this.travelTimers.push(
      window.setTimeout(() => {
        go();
        // (Round 10, the smooth lane: the veil holds at least HOLD_MS, and until the world has compiled what the new place
        // draws, so nothing under it ever waits on a compile.)
        const t0 = performance.now();
        // (Round 10, DECISIONS 426: a wait that runs past the veil's own beat shows how far the compile under it has
        // got, a first visit's 9 to 12 s or a switch to a mountain not yet compiled; filled once it is done.)
        const fill = this.veilBar.firstElementChild as HTMLElement;
        let drawn = '';
        const tick = (): void => {
          if (!this.travelling) return;
          const w = this.hd.worldWarm?.();
          if (w) {
            if (w.warming && performance.now() - t0 > T.HOLD_MS) this.veilBar.classList.add('is-on');
            const k = (w.warming ? w.share : 1).toFixed(2);
            if (k !== drawn) fill.style.transform = `scaleX(${(drawn = k)})`;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        void Promise.resolve(this.hd.whenWorldReady?.()).then(() => {
          if (!this.travelling) return;
          this.travelTimers.push(
            window.setTimeout(
              () => {
                this.veil.className = `gs-t-veil v-${id} is-out`;
                this.travelTimers.push(window.setTimeout(() => this.endTravel(), T.OUT_MS));
              },
              Math.max(0, T.HOLD_MS - (performance.now() - t0)),
            ),
          );
        });
      }, T.IN_MS),
    );
  }

  /** The card's picture. */
  private dressVeil(look: MountainCard['biome'] | undefined): void {
    const url = look ? posterUrl(look, upright()) : null;
    this.veilPic.hidden = !url;
    if (url) this.veilPic.src = url;
    this.placeVeil();
  }

  /** The card's words stand where the title's own name does (again as the title under it is drawn). */
  private placeVeil(): void {
    const at = this.main?.querySelector('.gs-tm-name')?.getBoundingClientRect();
    const on = !!at && at.height > 0;
    const box = this.el.getBoundingClientRect();
    // (Never so low that the bar under the words, when it shows, runs off the screen's foot.)
    const low = box.height - this.veilTxt.offsetHeight - VEIL_FOOT;
    this.veilTxt.style.top = on ? `${Math.round(Math.min(at.top - box.top, low))}px` : '';
    this.veilTxt.style.bottom = on ? 'auto' : '';
  }

  /** The pictures of the mountains next door, fetched once the title is quiet, so a card never waits on its own. */
  private fetchNext(m: TitleModel): void {
    window.clearTimeout(this.nextTimer);
    this.nextTimer = window.setTimeout(() => {
      const list = stops(m);
      for (const way of [-1, 1] as const) {
        const to = stopBeside(list, m.selected, way);
        const url = to && !to.card.locked ? posterUrl(to.card.biome, upright()) : null;
        if (url && !this.fetched.has(url)) {
          const img = new Image();
          img.src = url;
          this.fetched.set(url, img);
        }
      }
    }, NEXT_PIC_MS);
  }

  /** Round 10 (the smooth lane): a change made under the veil, over the place on screen (a tier change compiling,
   *  app.ts): the veil crosses as a travel does, or the change is made at once under one already crossing. */
  cover(id: string, name: string, go: () => void): void {
    if (this.travelling || !this.layer.open) return go();
    this.travel(id, name, go);
  }

  private endTravel(): void {
    for (const t of this.travelTimers) clearTimeout(t);
    this.travelTimers.length = 0;
    this.travelling = false;
    this.veil.hidden = true;
    this.veil.className = 'gs-t-veil';
    this.veilBar.classList.remove('is-on');
    (this.veilBar.firstElementChild as HTMLElement).style.transform = '';
  }

  /** Round 12 (q5, qa's sixth fault): the title's own focus for a sheet over it with none to give back, Settings opened by
   *  a mouse or a reader's click (ui.ts blurs the door): Ride, as the rooms give, where Space and Enter are the game's, as
   *  its key cap says; on touch the door that opened it (`door`, its focus key), a reader's place, as the rooms give on
   *  touch. Nothing while a room stands over the title. */
  focusDefault(door: string | null = null, touch = false): void {
    if (!this.layer.open || this.room || !this.main) return;
    const at = (touch && door ? this.main.querySelector<HTMLElement>(`[data-fk="${door}"]`) : null) ?? this.main.querySelector<HTMLElement>('[data-fk="ride"]');
    at?.focus({ preventScroll: true });
  }

  /** The last input used changed while the title is up. (Ride wears no key: it is the one big button, and Space rides.) */
  setInputMode(mode: InputMode): void {
    const ride = this.el.querySelector<HTMLElement>('[data-fk="ride"]');
    if (mode === 'touch') ride?.removeAttribute('aria-keyshortcuts');
    else ride?.setAttribute('aria-keyshortcuts', 'Space');
  }

  /** To the next stop over, that way (a swipe, an arrow key, an arrow pressed). */
  private step(way: -1 | 1): void {
    if (!this.model || this.travelling || this.model.firstVisit) return;
    if (dayOf(this.model)) return this.leaveDay();
    this.go(stopBeside(stops(this.model), this.model.selected, way));
  }

  /** To Today's Race, and back to the mountain the save stands on. */
  private toDay(): void {
    const v = this.model?.today;
    if (!v || this.travelling) return;
    this.travel('daily', ty('today.title'), () => this.hd.onDaily(), todayVeil(v));
  }

  /** Escape, Backspace and the pad's B leave Today's Race, as its Back does. True when there was one to leave. */
  back(): boolean {
    if (!this.layer.open || this.el.inert || !this.model || !dayOf(this.model)) return false;
    this.leaveDay();
    return true;
  }

  private leaveDay(): void {
    const m = this.model;
    const to = m && (stops(m).find((x) => x.id === m.back) ?? stops(m).find((x) => !x.card.locked));
    if (!to || this.travelling) return;
    this.ctx.sound('back');
    this.go(to, true);
  }

  private go(to: Stop | null, said = false): void {
    if (!to) return;
    if (to.card.locked) {
      this.ctx.sound('back');
      // The line says what opens it, for a moment, then goes back to what this run is for.
      this.locked = to.card;
      this.renderLine();
      window.clearTimeout(this.lockedTimer);
      this.lockedTimer = window.setTimeout(() => {
        this.locked = null;
        this.renderLine();
      }, LOCKED_SAY_MS);
      return;
    }
    this.locked = null;
    if (!said) this.ctx.sound('tap');
    this.travel(to.id, to.name, () => this.hd.onSelectMountain(to.id));
  }

  // ---------------------------------------------------------------- the main screen

  private render(m: TitleModel): void {
    const el = this.el;
    // (Everything but the veil and an open room: taking the veil out and putting it back would start its sweep again.
    // Round 9, U4: and a view pushed in the room, a sheet of its own here: a title drawn again as the rivals came in
    // took the view out from under the player, leaving the room covered and nothing on screen.)
    for (const c of Array.from(el.children)) if (c !== this.veil && c !== this.room?.el && !(this.room && c.classList.contains('gs9-sheet'))) c.remove();
    if (!this.veil.isConnected) el.append(this.veil);
    el.classList.toggle('is-first', m.firstVisit);
    el.classList.toggle('has-challenge', m.challenge !== null);
    el.prepend(h('div', 'gs-tm-pool'), h('div', 'gs-title-dip'));
    const main = h('div', 'gs-tm');
    this.main = main;
    const head = titleHead(m);
    const name = h('h2', 'gs-tm-name', head.name);
    name.setAttribute('translate', 'no');
    this.lineEl = h('p', 'gs-tm-line');
    this.lineEl.setAttribute('aria-live', 'polite');
    const over = m.challenge ? challengeBanner(m.challenge) : m.selected === 'trial' && m.trial ? trialPanel(m.trial) : null;
    const day = dayOf(m);
    const extra = m.firstVisit ? null : day ? this.board(m) : this.ways(m);
    const words = h('div', 'gs-tm-words', over ? h('div', 'gs-tm-over', over) : null, name, this.lineEl, day ? todayTries(day) : null, extra);
    main.classList.toggle('is-today', !!day);
    main.append(...(day ? [h('h1', 'gs-td-head', ty('today.title')), this.backBtn()] : [wordmark(), this.icons(m), this.sides(m)]), words, this.rideBlock(m));
    this.renderLine();
    if (!m.firstVisit) this.fetchNext(m);
    // While a room is open the screen under it stays inert (the room gives it back as it closes).
    if (this.room) main.inert = true;
    el.insertBefore(main, this.veil);
    if (this.travelling) this.placeVeil();
    // The words come from the left and Ride from the right, once; a re-render (a mountain picked, the rivals in) swaps in
    // place. Reduced motion: no movement (tokens.css).
    if (!this.entered) {
      this.entered = true;
      const from: Array<[Element | null, string]> = [[words, '-22px'], [main.querySelector('.gs-td-ride') ?? main.querySelector('.gs-tm-ride'), '22px']];
      from.forEach(([c, x], i) => {
        const e = c as HTMLElement;
        e.classList.add('gs9-enter');
        e.style.setProperty('--from-x', x);
        e.style.setProperty('--from-y', '0px');
        e.style.setProperty('--delay', `${i * 90}ms`);
      });
    }
  }

  /** What this run is for, or for a moment what opens a locked mountain that was pressed. */
  private renderLine(): void {
    const m = this.model;
    if (!m || !this.lineEl) return;
    const lock = this.locked ? titleAim(m, this.locked) : null;
    // (A link's Daily or Cup is still finding its rivals: Ride waits, and the line says so. Round 11, DECISIONS 435.)
    const text = lock ? lock : m.challenge?.waiting ? tt('title.ride.making') : titleHead(m).line;
    this.lineEl.replaceChildren(...(lock ? [ico9('lock')] : []), h('span', '', curly(text)));
    this.lineEl.classList.toggle('is-lock', !!lock);
    this.lineEl.hidden = !text;
  }

  /** The next stop over at each edge, by its name. */
  private sides(m: TitleModel): HTMLElement {
    const nav = h('nav', 'gs-tm-sides');
    nav.setAttribute('aria-label', tt('title.picker.aria'));
    if (m.firstVisit) return nav;
    const list = stops(m);
    for (const way of [-1, 1] as const) {
      const to = stopBeside(list, m.selected, way);
      if (!to) {
        nav.append(h('span', ''));
        continue;
      }
      const lock = to.card.locked;
      const word = h('span', 'gs-tm-go-t', to.name);
      word.setAttribute('translate', 'no');
      const b = h('button', `gs-tm-go ${way < 0 ? 'is-prev' : 'is-next'}${lock ? ' is-locked' : ''}`, h('span', 'gs-tm-arrow', icon(way < 0 ? 'arrowL' : 'arrowR')), word, lock ? ico9('lock') : null);
      b.type = 'button';
      b.dataset.fk = way < 0 ? 'prev' : 'next';
      const r = reachIn(m);
      const best = to.card.bestTime ? tt(to.card.bestOld ? 'title.chip.bestOldAria' : 'title.chip.bestAria', { name: to.card.name, time: clock(to.card.bestTime) }) : to.card.name;
      const place = placeWords(to.card, r);
      b.setAttribute('aria-label', lock ? tt('title.chip.lockedAria', { name: to.card.name, how: lockWords(to.card, r) }) : `${best}${place ? `. ${place}` : ''}`);
      b.addEventListener('click', () => {
        if (lock) play(b, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 260 });
        this.go(to);
      });
      nav.append(b);
    }
    return nav;
  }

  /** Today's Race's board of real riders, a room behind one quiet button, where a build has one. */
  private board(m: TitleModel): HTMLElement | null {
    return m.daily.board ? h('div', 'gs-tm-extra', this.room9('events', tt('title.today.board'), m)) : null;
  }

  /** The way back from Today's Race to the mountains. (Its key is the pad's B, padnav.ts.) */
  private backBtn(): HTMLElement {
    const nav = h('nav', 'gs-tm-icons');
    nav.append(b9(this.ctx, 'secondary', h('span', 'gs-td-back-t', ty('today.back')), { icon: 'back', fk: 'close-today', cls: 'gs-td-back', sound: 'back', aria: ty('today.backAria'), onClick: () => this.leaveDay() }));
    return nav;
  }

  /** A quiet button with its words that opens one of the title's rooms, marked while something in it is new. */
  private room9(d: 'events' | 'progress', label: Kid | Kid[], m: TitleModel, aria: string = this.doorAria(d, m)): HTMLButtonElement {
    const intro = this.introFor(d, m);
    const b = b9(this.ctx, 'quiet', label, { icon: d === 'events' ? 'trophy' : 'flag', fk: `door-${d}`, cls: `gs-tm-room${intro ? ' is-new' : ''}`, aria: intro ? tt('title.door.newAria', { aria }) : aria, onClick: () => this.openDoor(d, b) });
    b.dataset.aria = aria;
    b.setAttribute('aria-haspopup', 'dialog');
    return b;
  }

  /** Today's Race: the times to beat on one card, over the next try and what it is for. */
  private dayRide(m: TitleModel, day: NonNullable<TitleModel['today']>): HTMLElement {
    const go = todayGo(day);
    const key = m.inputMode === 'touch' ? null : m.inputMode === 'gamepad' ? padBtn(tt('title.ride.pad')) : kbd(tt('title.ride.key'));
    key?.setAttribute('aria-hidden', 'true');
    const b = b9(this.ctx, 'primary', [h('span', 'gs-td-go', h('span', '', go.verb), h('span', 'gs-td-go-w', go.why)), key], { icon: go.does === 'ride' ? 'play' : go.does === 'share' ? 'link' : 'back', fk: 'ride', cls: 'gs-tm-ride', sound: 'confirm', gameKey: true, aria: go.aria, onClick: () => this.hd.onRide() });
    if (m.inputMode !== 'touch') b.setAttribute('aria-keyshortcuts', 'Space');
    return h('div', 'gs-td-ride', todayRows(day), b);
  }

  private rideBlock(m: TitleModel): HTMLElement {
    const day = dayOf(m);
    if (day) return this.dayRide(m, day);
    const w = titleRide(m);
    // A link's Daily or Cup is still finding its rivals: Ride waits (aria-disabled, so it keeps its focus and its name).
    const waiting = !!m.challenge?.waiting;
    const accept = !!m.challenge && (!!m.challenge.old || !!m.challenge.mountain);
    const b = b9(this.ctx, 'primary', tt(accept ? 'title.ride.accept' : 'title.ride.ride'), { icon: 'play', fk: 'ride', cls: 'gs-tm-ride', sound: waiting ? 'tap' : 'confirm', gameKey: true, aria: waiting ? tt('title.ride.makingAria', { what: w.aria }) : w.aria, onClick: () => (waiting ? undefined : this.hd.onRide()) });
    if (waiting) b.setAttribute('aria-disabled', 'true');
    if (m.inputMode !== 'touch') b.setAttribute('aria-keyshortcuts', 'Space');
    return b;
  }

  /** Under the line, once there is somewhere to go: the flag, with your best time here, which opens the medals, the time of
   *  day and the mirror; and Today's Race, said in words, or who has beaten you there. */
  private ways(m: TitleModel): HTMLElement | null {
    const named = m.mountains.find((x) => x.id === m.selected) ?? null;
    // (Hidden only for a link that rides a mountain: one whose Cup has gone hides nothing.)
    if (!named || (m.challenge && (m.challenge.old || m.challenge.mountain))) return null;
    const out = h('div', 'gs-tm-extra gs-tm-ways');
    if (named.bestTime) {
      const best = clock(named.bestTime);
      // (Mirrored, the time is the mirror's own; before there is one, the flag says where it leads.)
      const here = m.mirror?.on ? m.bestTime || 0 : named.bestTime;
      out.append(this.room9('progress', here ? h('span', 'gs9-num', clock(here)) : tt('title.door.progress'), m, tt('title.medals.aria', { time: best, medals: medalWords(named.medals ?? { stages: [0, 0, 0], run: 0 }) })));
    }
    if (m.today && reachIn(m).daily) {
      const p = todayPill(m.today);
      const intro = this.introFor('events', m);
      const b = b9(this.ctx, 'quiet', p.text, { icon: p.beaten ? 'ghost' : 'flame', fk: 'door-today', cls: `gs-tm-today${p.beaten ? ' is-beaten' : ''}${intro ? ' is-new' : ''}`, aria: intro ? tt('title.door.newAria', { aria: p.aria }) : p.aria, onClick: () => {
        if (intro) {
          this.seen.add(intro);
          this.hd.onIntroSeen?.(intro);
        }
        this.toDay();
      } });
      out.append(b);
    }
    return out.childElementCount > 0 ? out : null;
  }

  // ---------------------------------------------------------------- the round buttons, top right

  /** The garage and settings. A first visit has the sound alone. */
  private icons(m: TitleModel): HTMLElement {
    const nav = h('nav', 'gs-tm-icons');
    nav.setAttribute('aria-label', tt('title.doors.aria'));
    if (m.firstVisit) {
      nav.append(this.soundToggle());
      return nav;
    }
    // (The garage comes with the first sled won: until then there is one sled in it.)
    if (m.garage !== false) nav.append(this.door('garage', m));
    nav.append(this.door('settings', m));
    return nav;
  }

  /** The intro this door carries: something new, until the door is opened. */
  private introFor(d: TitleDoor, m: TitleModel): string | null {
    const i = m.spine?.intro ?? null;
    return i && i.door === d && !this.seen.has(i.line) ? i.line : null;
  }

  /** What a reader hears of a door: its name, with your days in a row or your gifts where they belong to it. */
  private doorAria(d: TitleDoor, m: TitleModel): string {
    const sp = m.spine ?? null;
    const n = sp?.flame.streak ?? 0;
    if (d === 'events' && sp && n >= 2) {
      const aria = tt(reachIn(m).streak ? 'title.door.streakAria' : 'title.door.daysAria', { door: tt('title.today'), n });
      return tt(sp.flame.litToday ? 'title.door.ridden' : 'title.door.ride', { aria });
    }
    if (d === 'garage') return tt('title.door.giftsAria', { n: m.wallet });
    return tt(d === 'events' ? 'title.today' : d === 'progress' ? 'title.door.progress' : 'title.door.settings');
  }

  private door(d: 'garage' | 'settings', m: TitleModel): HTMLButtonElement {
    const intro = this.introFor(d, m);
    const aria = this.doorAria(d, m);
    const b = btn(this.ctx, { cls: `gs-tm-ico${intro ? ' is-new' : ''}`, icon: DOOR_ICON[d], iconCls: 'gs9-i', aria: intro ? tt('title.door.newAria', { aria }) : aria, onClick: () => this.openDoor(d, b) });
    b.dataset.fk = `door-${d}`;
    b.title = tt(d === 'garage' ? 'title.door.garage' : 'title.door.settings');
    // (What a reader hears once the door is opened and what was new in it is seen.)
    b.dataset.aria = aria;
    return b;
  }

  private openDoor(d: TitleDoor, from: HTMLButtonElement): void {
    const m = this.model;
    if (!m) return;
    const intro = this.introFor(d, m);
    if (intro) {
      this.seen.add(intro);
      this.hd.onIntroSeen?.(intro);
      from.classList.remove('is-new');
      if (from.dataset.aria) from.setAttribute('aria-label', from.dataset.aria);
    }
    if (d === 'garage') return this.hooks.openSleds();
    if (d === 'settings') return this.hooks.openSettings();
    if (this.room || sheetOpen()) return;
    // (Round 12, q4: read as the door is pressed, before the room's module loads: a key or the pad leaves focus on the door,
    // and the room gives it back; a mouse, a touch or a reader's click leaves none, and the room gives the title's Ride.
    // Round 12, q5, qa's sweep: on touch the room gives it back to the door, a reader's place: kit9.ts sheetGivesBack.)
    const give = sheetGivesBack(from, m.inputMode === 'touch');
    // (Round 10, DECISIONS 428: a room asks for what it shows: the Daily's room the week's Cup's rivals, which otherwise
    // wait for the session's first results. Its button comes once they are in, as the Daily's does.)
    this.hd.onRoomOpen?.(d);
    // The rooms load on demand (not in the first download).
    void import('./rooms').then((r) => {
      if (!this.layer.open || this.room || !this.model || !this.main) return;
      const main = this.main;
      const room = r.openRoom(d, this.model, {
        ctx: this.ctx,
        hd: this.hd,
        parent: this.el,
        from,
        give,
        behind: [main],
        intro,
        travel: (id, name, go, line) => this.travel(id, name, go, line),
        onClose: () => {
          this.room = null;
          if (this.main) this.main.inert = false;
          // (Round 12, q4, the critic's M2: opened by a pointer, focus goes to the title's own default, Ride, where Space is
          // the game's (its key cap, ui.ts game keys): a reader lands on the title, not on the page.)
          if (!give && this.layer.open) this.main?.querySelector<HTMLElement>('[data-fk="ride"]')?.focus({ preventScroll: true });
          this.onLayout();
        },
      });
      this.room = { door: d, ...room };
      this.onLayout();
    });
  }

  /**
   * Mute, on a first visit, before the first run starts any music. It sets the master volume (0, or what it was before),
   * the same setting Settings shows once its button appears.
   */
  private soundToggle(): HTMLButtonElement {
    const b = btn(this.ctx, {
      cls: 'gs-tm-ico',
      icon: 'speaker',
      iconCls: 'gs9-i',
      aria: tt('title.sound.aria'),
      onClick: () => {
        this.muted = !this.muted;
        this.hd.onSettings({ master: this.muted ? 0 : this.unmuteTo });
        paint();
      },
    });
    b.dataset.fk = 'sound';
    const glyph = b.querySelector('.gs-i');
    const on = glyph?.innerHTML ?? '';
    const paint = () => {
      b.setAttribute('aria-pressed', String(!this.muted));
      b.title = tt(this.muted ? 'title.sound.off' : 'title.sound.on');
      if (glyph) glyph.innerHTML = this.muted ? MUTED_SVG : on;
    };
    paint();
    return b;
  }
}

/** What opens a locked mountain, read from its card's words (game/twelve.ts lockText says them from the deck): the rider
 *  who guards the one before it, so many of The Twelve, or another way. */
function lockOf(c: Pick<MountainCard, 'unlockText'>): { rider: string; from: string } | { twelve: number; medals: number } | null {
  const f = /^Beat\s+(.+)\s+on\s+(.+)\s+to unlock$/.exec(c.unlockText);
  if (f) return { rider: f[1], from: f[2] };
  // (Round 10, wave B, DECISIONS 425: Lanternfall's lock names its medals too, the other way in.)
  const tw = /^Win\s+(\d+)\s+more\s+medals?\s+or\s+beat\s+(\d+)\s+more\s+of\s+The\s+Twelve\s+to\s+unlock$/.exec(c.unlockText);
  return tw ? { twelve: Number(tw[2]), medals: Number(tw[1]) } : null;
}

/** A locked mountain's lock, as a reader hears it: The Twelve are not named before run 3 (reached.ts). */
export function lockWords(c: Pick<MountainCard, 'unlockText'>, r: Reach): string {
  const l = lockOf(c);
  return l && 'twelve' in l && !r.twelve ? tt('title.lock.later') : c.unlockText;
}

/** Your place among a mountain's riders, for a reader: "3rd of 12 here", or "on its ladder" once the ladder is named. */
export function placeWords(c: Pick<MountainCard, 'top' | 'rank' | 'rankOf'>, r: Reach): string {
  if (c.top) return tt(r.ladder ? 'title.chip.topLadder' : 'title.chip.top');
  if (typeof c.rank !== 'number') return '';
  return tt(r.ladder ? 'title.chip.placeLadder' : 'title.chip.place', { place: ordinal9(c.rank), of: c.rankOf ?? c.rank });
}

/** Ride's words: the verb, and its reason (what this run is for), in this order: a friend's challenge; The Twelve's
 *  next rider here; the Daily, the Cup or the Trial picked; the ghost who beat you waiting here; the rider just ahead of
 *  you on this mountain; the mountain itself. A race with one of The Twelve says the rider, never their time: their
 *  slower time beside your faster best read as already beaten (DECISIONS 391). Round 10 (W2): "Race" for The Twelve, as
 *  the word list says, and each mountain's reason in plain words from the deck. */
export function titleRide(m: TitleModel): { verb: string; why: string; aria: string; who: string | null } {
  const sel = m.mountains.find((x) => x.id === m.selected) ?? null;
  const name = sel ? shortName(sel) : '';
  const ride = tt('title.ride.ride');
  // (A friend's challenge on a mountain, which Accept rides. A link whose Daily or Cup has gone names none, and hides
  // nothing: r1, n18.)
  const raced = m.challenge && (m.challenge.old || m.challenge.mountain) ? m.challenge : null;
  // (Round 12, R1: the run's one goal, on every run: a first visit's is the ghosts that open Frostfang.)
  const goal = m.goal && !raced ? goalWhy(m.goal) : null;
  if (m.firstVisit && !raced) {
    const first = sel?.name ?? mountainName('pinecrest');
    return { verb: ride, why: goal ?? first, aria: goal ? tt('title.ride.goalAria', { where: first, why: goal }) : tt('title.ride.aria', { where: first }), who: null };
  }
  if (raced) return { verb: tt('title.ride.accept'), why: raced.mountain, aria: tt('title.ride.acceptAria', { mountain: raced.mountain }), who: null };
  if (m.selected === 'trial' && m.trial) return { verb: ride, why: tt('title.ride.trialWhy'), aria: tt('title.ride.trialAria', { name: m.trial.name, rule: m.trial.rule }), who: null };
  const day = dayOf(m);
  if (day) {
    const go = todayGo(day);
    return { verb: go.verb, why: go.why, aria: go.aria, who: null };
  }
  if (m.selected === 'cup') {
    const b = m.cup?.best ?? 0;
    return { verb: ride, why: b > 0 ? tt('title.ride.cupBest', { time: clock(b) }) : tt('title.ride.cupWhy'), aria: tt('title.ride.cupAria'), who: null };
  }
  const mirrored = !!m.mirror?.on;
  const hour = m.hour?.on ? m.hour : null;
  const where = tt(hour && mirrored ? 'title.where.both' : hour ? 'title.where.hour' : mirrored ? 'title.where.mirrored' : 'title.where.plain', { name, phrase: hour?.phrase ?? '' });
  const tw = m.twelve ?? null;
  if (tw?.next?.here && tw.rides !== false && !mirrored) {
    // (Who guards the way, and what beating them opens: "Beat Pip to open Ember Peak", DECISIONS 517.)
    const why = (m.goal?.kind === 'duel' ? goal : null) ?? tt('title.ride.goalDuel', { name: calledName(tw.next.name) });
    return { verb: ride, why, aria: tt('title.ride.goalAria', { where, why }), who: tw.next.name };
  }
  if (tw?.final?.here && tw.rides !== false && !mirrored) return { verb: tt('title.ride.race'), why: tt('title.ride.finalWhy'), aria: tt('title.ride.finalAria', { mountain: tw.final.mountain }), who: null };
  // (Round 12, R1: the goal the press carries into the run, from game/goals.ts runGoal. The grudge's reason read the
  // greeting with a pattern older than the greeting's words and never fired; the rung's named a ladder rider the run
  // never picked. Both are the goal's now, and the press promises a rung's rider to the field.)
  // (The picked chip names the place: Ride says how it rides, or what it is like, never its name a second time.)
  const phrase = hour ? hour.phrase.charAt(0).toUpperCase() + hour.phrase.slice(1) : '';
  const how = hour && mirrored ? tt('title.how.hourMirrored', { phrase }) : hour ? phrase : mirrored ? tt('title.how.mirrored') : '';
  // (A mirrored or other-hour run keeps saying so beside its goal, "Mirrored · Beat your best: 2:11.4": r1, n22, n40.)
  if (goal && m.goal) return { verb: ride, why: how ? tt('title.ride.howGoal', { how, goal }) : goal, aria: tt('title.ride.goalAria', { where, why: goal }), who: goalRider(m.goal) };
  return { verb: ride, why: how || (sel ? (placeLine(sel.id) ?? sel.tagline) : where), aria: tt('title.ride.aria', { where }), who: null };
}

/** What opens a locked mountain that was pressed, in nine words at most (ART.md 10): the finish before it, or the medals
 *  and the riders of The Twelve still to win ("Lanternfall: 9 more medals, or 4 more of The Twelve"; before The Twelve
 *  are named, run 3, only that it opens later). */
export function titleAim(m: TitleModel, c: MountainCard): string {
  const l = lockOf(c);
  if (l && 'from' in l) return tt('title.aim.beat', { rider: l.rider, from: l.from, name: c.name });
  if (l) return reachIn(m).twelve ? tt(l.medals === 1 ? 'title.aim.twelveOne' : 'title.aim.twelve', { n: l.twelve, v: l.medals, name: c.name }) : tt('title.aim.later', { name: c.name });
  return tt('title.aim.other', { name: c.name, what: c.unlockText.replace(/ to unlock$/, '').replace(/^Beat/, 'beat') });
}

const MEDAL = ['', tt('title.medal.1'), tt('title.medal.2'), tt('title.medal.3')] as const;

/** The light an hour's swatch carries, by the hour's name (palette.ts ALT_HOURS): the sun high, the sun low, the moon,
 *  a glow under the range, a lamp. */
export function hourLight(name: string): 'sun' | 'low' | 'moon' | 'glow' | 'lamp' {
  if (/night|moon/i.test(name)) return 'moon';
  if (/dusk|evening|sunset/i.test(name)) return 'low';
  if (/first light|dawn/i.test(name)) return 'glow';
  if (/lamp/i.test(name)) return 'lamp';
  return 'sun';
}

/** What a row of medals says to a reader: "Stage 1 gold, whole run bronze", only what you hold. */
export function medalWords(m: MedalSet): string {
  const parts = m.stages.flatMap((x, i) => (x > 0 ? [tt('title.medals.stage', { n: i + 1, medal: MEDAL[x].toLowerCase() })] : []));
  if (m.run > 0) parts.push(tt('title.medals.run', { medal: MEDAL[m.run].toLowerCase() }));
  return parts.length > 0 ? tt('title.medals.list', { list: parts.join(', ') }) : tt('title.medals.none');
}

/**
 * A row of medal discs: one per stage, a hairline, then the larger whole-run disc. A disc you do not hold is an empty
 * ring. `fresh` lands those this run raised (0 to 2 a stage, 3 the whole run); `quiet` leaves the words to its parent,
 * whose own name says them.
 */
export function medalDots(m: MedalSet, fresh: readonly number[] = [], quiet = false): HTMLElement {
  const dot = (v: number, at: number, run: boolean): HTMLElement => h('span', `gs9-medal gs-mdot m-${Math.max(0, Math.min(3, Math.floor(v)))}${run ? ' is-run' : ''}${fresh.includes(at) ? ' is-new' : ''}`);
  const row = h('span', 'gs-mdots', ...m.stages.map((v, i) => dot(v, i, false)), m.stages.length > 0 ? h('span', 'gs-mdots-sep') : null, dot(m.run, 3, true));
  if (quiet) row.setAttribute('aria-hidden', 'true');
  else {
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', medalWords(m));
  }
  return row;
}

/**
 * Round 8, the trials lane: the Trial picked, over Ride. Round 9 (U4): one ink card in the round's language, every
 * figure with its word. Where it rides ("Mirrored Sakura Ridge in the Evening": no chip is picked while it is); its rule,
 * under the star; then the three targets as the medals they win ("Bronze 13, Silver 16,
 * Gold 18 perfects", each with its disc, a target already won struck through); then your best this week and the days
 * it has left. Until its field is in, the rule alone (nothing loading is shown).
 */
function trialPanel(t: TitleTrial): HTMLElement {
  // (Where it rides first: no chip is picked while the Trial is, so the card names the place and its twist.)
  const where = h('p', 'gs9-trial-where', curly(t.name));
  where.setAttribute('translate', 'no');
  const box = h('div', 'gs9-trial', where, h('p', 'gs9-trial-rule', ico9('star'), h('span', '', curly(t.rule))));
  if (t.targets) {
    const goals = h('p', 'gs9-trial-goals');
    t.targets.forEach((v, i) => {
      const held = t.medal > i;
      const goal = h('span', `gs9-trial-goal${held ? ' is-held' : ''}`, medalDisc(i + 1), h('span', 'gs9-num', i === 2 && t.unit ? tt('title.trial.goalUnit', { medal: MEDAL[i + 1], v, unit: t.unit }) : tt('title.trial.goal', { medal: MEDAL[i + 1], v })), held ? sr(tt('title.trial.held')) : null);
      goals.append(goal);
    });
    box.append(goals, h('p', 'gs9-trial-left', t.best ? tt('title.trial.best', { best: t.best, left: t.left }) : tt('title.trial.left', { left: t.left })));
  }
  return box;
}

/** The speaker glyph struck out, in the icon family's 2 px round strokes. */
const MUTED_SVG =
  '<svg viewBox="0 0 24 24" width="24" height="24" focusable="false" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path d="M15.8 9.4l5.2 5.2M21 9.4l-5.2 5.2"/></g></svg>';

/** The name, small, on one line: the mountain is the headline. */
function wordmark(): HTMLElement {
  const l = h('h1', 'gs-tm-mark', h('span', 'gs-tm-mark-1', tt('title.logo.1')), ' ', h('span', 'gs-tm-mark-2', tt('title.logo.2')));
  l.setAttribute('aria-label', tt('title.name'));
  l.setAttribute('translate', 'no');
  return l;
}

/**
 * A friend's challenge: "Racing Mila's ghost" over "2:31.4 on Pinecrest" (their finish), or "2,340 m on Pinecrest" (how
 * far a run that did not finish went). One on another day's Daily or another week's Cup has no course left: "Mila's
 * race has closed". A link from an older course: "Mila rode 2,340 m on the old Pinecrest. Beat it."
 */
function challengeBanner(c: NonNullable<TitleModel['challenge']>): HTMLElement {
  if (c.old) {
    const line = h('span', 'gs-challenge-k', oldLinkLine({ name: c.name, distance: c.distance ?? 0, mountain: c.mountain }));
    line.setAttribute('translate', 'no');
    return h('div', 'gs-challenge', icon('ghost', 'gs-challenge-ico'), h('div', 'gs-challenge-txt', line));
  }
  const who = h('span', '', tt('title.challenge.who', { name: c.name }));
  who.setAttribute('translate', 'no');
  const [kb, ka] = around(tt(c.mountain ? 'title.challenge.racing' : 'title.challenge.closed', { who: SLOT }));
  const k = h('span', 'gs-challenge-k', kb, who, ka);
  const where = c.daily ? (c.mountain ? tt('title.challenge.daily') : '') : c.mountain;
  let v: HTMLElement | null = null;
  if (where) {
    const place = h('span', '', where);
    place.setAttribute('translate', 'no');
    const fig = typeof c.distance === 'number' && c.distance > 0;
    const num = h('span', 'gs-num', typeof c.time === 'number' ? clock(c.time) : metres(c.distance ?? 0));
    // (The figure and the place are elements of their own: the words around them come from the deck, cut at each.)
    const [a, rest] = around(fig ? tt('title.challenge.on', { what: SLOT, where: '\u0001' }) : SLOT + tt('title.challenge.beat', { where: '\u0001' }));
    const [b, c2] = rest.split('\u0001');
    v = h('span', 'gs-challenge-v', a, fig ? num : '', b, place, c2 ?? '');
  }
  return h('div', 'gs-challenge', icon('ghost', 'gs-challenge-ico'), h('div', 'gs-challenge-txt', k, v));
}
