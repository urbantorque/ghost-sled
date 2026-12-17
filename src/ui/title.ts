import type { MedalSet, MountainCard, ScreenRect, TitleDoor, TitleModel, TitleTrial, UIHandlers } from './contract';
import type { InputMode } from '../game/input';
import { oldLinkLine } from '../game/challenge';
import { clock } from '../game/standing';
import { biomeArt } from './art';
import { h, kbd, Layer, padBtn, sr, type Ctx } from './dom';
import { fmt, metres, NBSP } from './fmt';
import { icon, type IconName } from './icons';
import { b9, ico9, medalDisc, ordinal9, sheetGivesBack, sheetOpen } from './kit9';
import { EASE_OUT, play, reduced } from './motion';
import { pushRect } from './rects';
import { curly } from './words';
import { ALL_NAMED, type Reach, xpNamed } from '../game/reached';
import { prizeWords } from './deck/books';
import { SLOT, around, tt } from './deck/title';
import { hourBase, mountainLine, mountainName, mountainShort } from './deck/names';
import { tk } from './deck/keys';
import { goalRider, runGoalWords as goalWhy } from '../game/goals';
import './trials.css';

// The title (round 9, U1): one job at a time. The main screen holds the logo; the mountains as a picker of chips with
// short names, the picked one larger with your best on it; Ride with its reason on it; one quiet line of what you are
// working toward; and four labelled doors (Daily and Cup, Progress, Garage, Settings). Each figure carries its word,
// and each thing is said once: the next duel is Ride's reason and nowhere else; the next unlock is the quiet line, so
// a locked chip shows only its lock; your gifts are on the Garage's door, where they are spent; your flame on the
// Daily's, where it is kept. A door opens a room from the logo's side (the bottom on a phone): rooms.ts, loaded on
// demand. Nothing loading is shown: a room's Choose waits for its field. Moving between mountains is a veil in the new
// place's own air (round 7), which also says the place's feeling, now that the logo carries no place line.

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

/** More chips than this and the picker lays them out as two rows of four (eight mountains from phase B). */
const STRIP_ONE_ROW = 6;

/** The veil's beats (ms): it sweeps over the scene, the app builds the new mountain under it, the name holds long
 *  enough to read, and it sweeps on and off. screens.css (.gs-t-veil) carries the same figures. */
export const TRAVEL_TIMING = { IN_MS: 260, HOLD_MS: 420, OUT_MS: 460 } as const;

/** How long the quiet line says what opens a locked chip that was pressed. */
const LOCKED_SAY_MS = 3200;

/** A door's words. The Daily's door says "Daily" until the Cup is named beside it (reached.ts). */
function doorLabel(d: TitleDoor, r: Reach): string {
  if (d === 'events') return r.cup ? tt('title.door.events') : tt('title.door.daily');
  return tt(`title.door.${d}`);
}
const DOOR_ICON: Record<TitleDoor, IconName> = { events: 'flame', progress: 'book', garage: 'sledBold', settings: 'gear' };

/** Ride's prompt for the last input used: the Space keycap, the pad's A, or none for touch. */
function rideKey(mode: InputMode): HTMLElement | null {
  if (mode === 'touch') return null;
  const k = mode === 'gamepad' ? padBtn(tk('key.a'), 'gs-ride-key') : kbd(tk('key.space'), 'gs-ride-key');
  k.setAttribute('aria-hidden', 'true');
  return k;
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
  private readonly veilName: HTMLElement;
  private readonly veilLine: HTMLElement;
  /** Round 10 (DECISIONS 426): under the line, how far the compile under the veil has got, once the wait runs past
   *  the veil's own beat. */
  private readonly veilBar: HTMLElement;
  private travelling = false;
  private travelTimers: number[] = [];
  /** The first-visit sound toggle: muted here, and the master volume it gives back. */
  private muted = false;
  private unmuteTo = 1;
  /** A locked chip just pressed: the quiet line says what opens it, for a moment. */
  private locked: MountainCard | null = null;
  private lockedTimer = 0;
  private main: HTMLElement | null = null;
  private aimEl: HTMLElement | null = null;
  private room: OpenRoom | null = null;
  /** The title's panels moved (a room opened or closed): the ghost tags' occluders are measured again (ui.ts). */
  onLayout: () => void = () => undefined;
  /** The intro lines whose door was opened this session (the app is told too, onIntroSeen). */
  private readonly seen = new Set<string>();
  private entered = false;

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
    this.veil = h('div', 'gs-t-veil', h('span', 'gs-t-veil-slab'), h('span', 'gs-t-veil-txt', this.veilName, this.veilLine, this.veilBar));
    this.veil.setAttribute('aria-hidden', 'true');
    this.veil.hidden = true;
    this.layer = new Layer(this.el, 220);
    window.addEventListener('resize', () => {
      if (this.layer.open) this.dock();
    });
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
    const scroll = this.el.querySelector<HTMLElement>('.gs9-strip')?.scrollLeft ?? -1;
    this.model = m;
    this.render(m);
    this.layer.show();
    const strip = this.el.querySelector<HTMLElement>('.gs9-strip');
    if (strip && scroll >= 0 && !fresh) strip.scrollLeft = scroll;
    else if (strip && fresh && strip.scrollWidth > strip.clientWidth) {
      // (Round 10, DECISIONS 426: where the strip scrolls, a phone held sideways, the title opens with the pick in view,
      // as scroll-initial-target does where the browser has it; Safari before 26 opened the row at its first chip.)
      const sel = strip.querySelector<HTMLElement>('.gs9-chip.is-sel');
      if (sel) {
        const d = sel.getBoundingClientRect().left - strip.getBoundingClientRect().left;
        const w = sel.offsetWidth;
        if (d < 0 || d + w > strip.clientWidth) strip.scrollLeft += d - (strip.clientWidth - w) / 2;
      }
    }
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
   * the logo, which sits at the top centre there. Layout offsets, so the entrance animation's transform never moves it.
   */
  private dock(): void {
    const logo = this.el.querySelector<HTMLElement>('.gs-logo');
    if (!logo) return;
    let y = logo.offsetHeight;
    for (let e: HTMLElement | null = logo; e && e !== this.el.parentElement; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    this.el.parentElement?.style.setProperty('--title-dock', `${Math.round(y)}px`);
  }

  /** The title's panels, for the ghost tags to keep off (ui.ts occluders): each block of the main column (the picker's
   *  chips and the doors one by one, so their gaps stay open to the scene), and a room while one is open. */
  measure(out: ScreenRect[], n: number): number {
    if (!this.layer.open || !this.main) return n;
    for (const block of Array.from(this.main.children)) {
      if (block.classList.contains('gs9-pick') || block.classList.contains('gs9-doors')) for (const c of Array.from(block.querySelectorAll('.gs9-chip, .gs9-door, .gs9-seg'))) n = pushRect(out, n, c);
      else n = pushRect(out, n, block);
    }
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
   * Picking another mountain is a designed move, not a swap: a veil in the new place's own air sweeps over the scene
   * from the logo's side, the app builds the mountain under it (`go`), the place's name and its line hold on the veil,
   * and it sweeps on off the far edge to show the new shot. Under reduced motion the mountain changes at once.
   */
  travel(id: string, name: string, go: () => void, line?: string): void {
    if (this.travelling) return;
    if (reduced() || typeof this.veil.animate !== 'function') {
      go();
      return;
    }
    this.travelling = true;
    this.veil.className = `gs-t-veil v-${id} is-in`;
    this.veilName.textContent = name;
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

  /** The last input used changed while the title is up: Ride's prompt follows it (Space, the pad's A, or none). */
  setInputMode(mode: InputMode): void {
    const ride = this.el.querySelector<HTMLElement>('[data-fk="ride"]');
    if (!ride) return;
    ride.querySelector('.gs-ride-key')?.remove();
    const key = rideKey(mode);
    if (key) ride.append(key);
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
    el.prepend(h('div', 'gs9-t-pool'), h('div', 'gs-title-dip'));
    const main = h('div', 'gs9-t');
    this.main = main;
    main.append(logo());
    if (m.firstVisit) main.append(h('p', 'gs9-t-tagline', tt('title.tagline')));
    else main.append(this.picker(m));
    main.append(this.rideBlock(m));
    const how = m.firstVisit ? null : this.how(m);
    if (how) main.append(how);
    this.aimEl = this.aim(m);
    main.append(this.aimEl);
    // A first visit has no doors (and so no Settings): one labelled Sound toggle stands where they will, at the column's
    // foot, so a new player can mute before the first run starts any music. (Round 9, the feelui lane: in the top right
    // corner it sat over the logo's last letter on a phone, where the logo is centred.)
    main.append(m.firstVisit ? this.soundToggle() : this.doors(m));
    // While a room is open the screen under it stays inert (the room gives it back as it closes).
    if (this.room) main.inert = true;
    el.insertBefore(main, this.veil);
    // The column arrives from the logo's side once, top to bottom (ART.md 10: a screen comes and goes the way it is
    // built); a re-render (a mountain picked, the rivals in) swaps in place. Reduced motion: no movement (tokens.css).
    if (!this.entered) {
      this.entered = true;
      Array.from(main.children).forEach((c, i) => {
        const e = c as HTMLElement;
        e.classList.add('gs9-enter');
        e.style.setProperty('--from-x', '-18px');
        e.style.setProperty('--from-y', '0px');
        e.style.setProperty('--delay', `${i * 60}ms`);
      });
    }
  }

  /** The picker: a chip a mountain, its sky and its short name; the picked one larger, with your best on it. */
  private picker(m: TitleModel): HTMLElement {
    const strip = h('div', 'gs9-strip');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', tt('title.picker.aria'));
    const order = pickerOrder(m.mountains);
    const at = order.findIndex((c) => c.id === m.selected);
    // (Eight mountains do not fit one row on a 1280 desk or a 390 px phone with every name whole: two rows of four. The
    // picked chip is twice as wide as the others in its row, and both rows end on one edge: screens.css. With the Daily,
    // the Cup or a Trial chosen no chip is picked. Round 9, the feelui lane.)
    const many = m.mountains.length > STRIP_ONE_ROW;
    order.forEach((c, i) => {
      const chip = this.chip(c, i === at);
      if (many && at >= 0 && i < 8 && (i < 4) === (at < 4)) chip.classList.add('in-pick-row');
      strip.append(chip);
    });
    strip.classList.toggle('is-many', many);
    strip.classList.toggle('has-pick', many && at >= 0 && order.length === 8);
    // A mouse wheel turns the strip when it scrolls (a phone's five chips).
    strip.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || strip.scrollWidth <= strip.clientWidth) return;
        strip.scrollLeft += e.deltaY;
        e.preventDefault();
      },
      { passive: false },
    );
    return h('div', 'gs9-pick', strip);
  }

  private chip(c: MountainCard, sel: boolean): HTMLButtonElement {
    const b = h('button', `gs9-chip b-${c.biome}${sel ? ' is-sel' : ''}${c.locked ? ' is-locked' : ''}`);
    b.type = 'button';
    b.dataset.fk = `m-${c.id}`;
    b.setAttribute('aria-pressed', String(sel));
    const sky = h('span', 'gs9-chip-sky gs-mtn-sky');
    sky.innerHTML = biomeArt(c.biome);
    if (c.locked) sky.append(h('span', 'gs9-chip-lock', ico9('lock')));
    // (Your best in words: a trophy beside a time read as a medal, or as someone else's record.)
    const best = sel && c.bestTime ? h('span', 'gs9-chip-best', tt('title.chip.best'), NBSP, h('span', 'gs9-num', clock(c.bestTime))) : null;
    if (best) sky.append(best);
    const name = h('span', 'gs9-chip-name', shortName(c));
    name.setAttribute('translate', 'no');
    b.append(sky, name);
    const rank = placeWords(c, reachIn(this.model ?? {}));
    const lock = lockWords(c, reachIn(this.model ?? {}));
    const named = c.bestTime ? tt(c.bestOld ? 'title.chip.bestOldAria' : 'title.chip.bestAria', { name: c.name, time: clock(c.bestTime) }) : c.name;
    b.setAttribute('aria-label', c.locked ? tt('title.chip.lockedAria', { name: c.name, how: lock }) : `${named}${rank ? `. ${rank}` : ''}`);
    if (c.locked) b.title = lock;
    b.addEventListener('click', () => {
      if (c.locked) {
        this.ctx.sound('back');
        play(b, [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 300, easing: 'ease-out' });
        // The quiet line says what opens it, for a moment, then goes back to the nearest goal.
        this.locked = c;
        this.renderAim();
        window.clearTimeout(this.lockedTimer);
        this.lockedTimer = window.setTimeout(() => {
          if (this.locked !== c) return;
          this.locked = null;
          this.renderAim();
        }, LOCKED_SAY_MS);
        return;
      }
      this.ctx.sound('tap');
      if (!sel) this.travel(c.id, c.name, () => this.hd.onSelectMountain(c.id));
    });
    return b;
  }

  /** Ride, and over it a friend's challenge or the Trial's rule and targets when either is what it rides. */
  private rideBlock(m: TitleModel): HTMLElement {
    const box = h('div', 'gs9-t-ride');
    if (m.challenge) box.append(challengeBanner(m.challenge));
    else if (m.selected === 'trial' && m.trial) box.append(trialPanel(m.trial));
    const w = titleRide(m);
    // A link's Daily or Cup is still finding its rivals: Ride waits (aria-disabled, so it keeps its focus and its
    // name). (Round 11, the smooth1 lane, DECISIONS 435: and says so, in its reason's place. They are seconds of the bot's
    // work after a load, a minute on a busy machine, and a Ride that did nothing read as broken.)
    const waiting = !!m.challenge?.waiting;
    const why = h('span', 'gs9-ride-why', waiting ? tt('title.ride.making') : w.why);
    if ((w.who || m.challenge) && !waiting) why.setAttribute('translate', 'no');
    const t = h('span', 'gs9-ride-t', h('span', 'gs9-ride-v', w.verb), why);
    const b = b9(this.ctx, 'primary', [t, rideKey(m.inputMode)], { icon: 'play', fk: 'ride', sound: waiting ? 'tap' : 'confirm', gameKey: true, aria: waiting ? tt('title.ride.makingAria', { what: w.aria }) : w.aria, cls: 'gs9-ride gs-ride', onClick: () => (waiting ? undefined : this.hd.onRide()) });
    if (waiting) b.setAttribute('aria-disabled', 'true');
    if (m.inputMode !== 'touch') b.setAttribute('aria-keyshortcuts', 'Space');
    box.append(b);
    return box;
  }

  /** How you ride the picked mountain, under Ride once open: its hour (the day or the other hour, each with a swatch of
   *  its sky) and its mirror. On a phone the picked mountain's best stands here too (its chip is small). */
  private how(m: TitleModel): HTMLElement | null {
    const named = m.mountains.find((x) => x.id === m.selected) ?? null;
    // (Hidden only for a link that rides a mountain: one whose Daily or Cup has gone hides nothing, and Ride may say
    // "Mirrored" with the switch to turn it off. r1, the recheck's n30.)
    if (!named || (m.challenge && (m.challenge.old || m.challenge.mountain))) return null;
    const out = h('div', 'gs9-how');
    if (named.bestTime) out.append(h('span', 'gs9-how-best', tt('title.how.best'), NBSP, h('span', 'gs9-num', clock(named.bestTime))));
    const name = named.name;
    // (Round 10, W3: the hour and the mirror show once each is named, runs 16 and 17, reached.ts.)
    const r = reachIn(m);
    if (m.hour && r.hours) {
      const hr = m.hour;
      const seg = h('div', 'gs9-seg');
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', tt('title.how.hour'));
      // (Round 10, wave B: the mountain's own hour by its own name, "Twilight" beside Frostfang's "Noon".)
      const base = hourBase(named.id);
      for (const alt of [false, true]) {
        const [z, hz] = alt ? hr.alt : hr.day;
        // (Each sky carries its light, so two skies near one colour still read as two hours: Ember's day and night
        // were one brown. Round 9, the polish lane.)
        const sw = h('span', `gs9-swatch l-${hourLight(alt ? hr.name : tt('title.how.day'))}`);
        sw.style.setProperty('--z', z);
        sw.style.setProperty('--hz', hz);
        sw.setAttribute('aria-hidden', 'true');
        const b = b9(this.ctx, 'quiet', [sw, alt ? hr.name : base.name], { fk: alt ? 'hour-alt' : 'hour-day', aria: alt ? tt('title.how.rideHour', { name, phrase: hr.phrase }) : tt('title.how.rideHour', { name, phrase: base.phrase }), onClick: () => this.hd.onHour?.(alt) });
        b.setAttribute('aria-pressed', String(hr.on === alt));
        seg.append(b);
      }
      out.append(seg);
    }
    // The mirror is a switch, on or off, as settings' switches are, apart from the hour's pair (one of two): drawn as a
    // third pill beside them it read as a third hour. Round 9, the polish lane. (A mirror not yet open says nothing here,
    // the five's and the new mountains' alike: a new one's way in, its three home riders, is said on its board under
    // them. Round 9, the feelui lane, DECISIONS 404: on the title it cost five words a new mountain's title did not have.)
    if (m.mirror && r.mirror) {
      const on = m.mirror.on;
      const b = b9(this.ctx, 'quiet', [tt('title.how.mirrored'), h('span', 'gs9-switch')], { fk: 'mirror', aria: tt('title.how.rideMirrored', { name }), cls: 'gs9-mirror', onClick: () => this.hd.onMirror?.(!on) });
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', String(on));
      out.append(b);
    }
    if (out.childElementCount === 1 && named.bestTime) out.classList.add('is-best-only');
    return out.childElementCount > 0 ? out : null;
  }

  private aim(m: TitleModel): HTMLElement {
    const a = titleAim(m, this.locked);
    const el = h('p', `gs9-t-aim is-${a.tone}`, ico9(a.icon), h('span', '', curly(a.text)));
    el.setAttribute('aria-live', 'polite');
    return el;
  }

  private renderAim(): void {
    const m = this.model;
    if (!m || !this.aimEl) return;
    const el = this.aim(m);
    this.aimEl.replaceWith(el);
    this.aimEl = el;
  }

  // ---------------------------------------------------------------- the doors

  private doors(m: TitleModel): HTMLElement {
    const nav = h('nav', 'gs9-doors');
    nav.setAttribute('aria-label', tt('title.doors.aria'));
    // (Round 10, W3: the Daily's door waits for the Daily, on run 3; until then its room would hold nothing named.)
    for (const d of ['events', 'progress', 'garage', 'settings'] as TitleDoor[]) if (d !== 'events' || reachIn(m).daily) nav.append(this.door(d, m));
    return nav;
  }

  /** The intro this door carries: something new, until the door is opened. */
  private introFor(d: TitleDoor, m: TitleModel): string | null {
    const i = m.spine?.intro ?? null;
    return i && i.door === d && !this.seen.has(i.line) ? i.line : null;
  }

  private door(d: TitleDoor, m: TitleModel): HTMLButtonElement {
    const sp = m.spine ?? null;
    const r = reachIn(m);
    const name = doorLabel(d, r);
    let status: string | null = null;
    let aria: string = name;
    // Each door wears the one figure that belongs to it, with its word: your days in a row on the Daily's (kept by
    // riding), the gifts on the Garage's (spent there). Progress wears none: its room says your level whole. Round 10
    // (W3): the days show from the second, as days in a row until the streak is named on run 11. Nothing lists what a
    // room holds: a reader hears it inside, as each system is reached.
    if (d === 'events' && sp && sp.flame.streak >= 2) {
      const n = sp.flame.streak;
      status = r.streak ? tt('title.door.streak', { n }) : tt('title.door.days', { n });
      aria = tt(sp.flame.litToday ? 'title.door.ridden' : 'title.door.ride', { aria: r.streak ? tt('title.door.streakAria', { door: name, n }) : tt('title.door.daysAria', { door: name, n }) });
    } else if (d === 'progress' && sp) aria = tt('title.door.levelAria', { n: sp.bar.page + 1 });
    else if (d === 'garage') aria = tt('title.door.giftsAria', { n: m.wallet });
    const intro = this.introFor(d, m);
    // (A phone under 340 px says "Daily & Cup", so the door's words keep one line over its days; screens.css.)
    const label = d === 'events' && r.cup ? h('span', 'gs9-door-l', h('span', 'gs9-door-long', name), h('span', 'gs9-door-short', tt('title.door.eventsShort'))) : h('span', 'gs9-door-l', name);
    // (The gifts drawn as the results and the garage draw them: the glyph, the figure and its word, in marigold. Round
    // 9, the polish lane: in the door's grey they were a third look for one currency, ART.md 1.)
    const said = d === 'garage' ? h('span', 'gs9-door-s is-gift', ico9('gift'), h('span', 'gs9-num', tt('title.door.gifts', { n: m.wallet }).replace(' ', NBSP))) : status ? h('span', `gs9-door-s${d === 'events' ? ' is-flame' : ''}`, status) : null;
    const words = h('span', 'gs9-door-t', label, said);
    const b = b9(this.ctx, 'secondary', [words, intro ? h('span', 'gs9-tag is-gift gs9-new', tt('title.door.new')) : null], { icon: DOOR_ICON[d], fk: `door-${d}`, cls: 'gs9-door', aria: intro ? tt('title.door.newAria', { aria }) : aria, onClick: () => this.openDoor(d, b) });
    // (What a reader hears once the door is opened and its "New" goes.)
    b.dataset.aria = aria;
    if (d === 'events' || d === 'progress') b.setAttribute('aria-haspopup', 'dialog');
    return b;
  }

  private openDoor(d: TitleDoor, from: HTMLButtonElement): void {
    const m = this.model;
    if (!m) return;
    const intro = this.introFor(d, m);
    if (intro) {
      this.seen.add(intro);
      this.hd.onIntroSeen?.(intro);
      from.querySelector('.gs9-new')?.remove();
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
   * Mute, as a toggle with its words ("Sound On", "Sound Off"). It sets the master volume (0, or what it was before),
   * the same setting the Settings door shows once the doors appear.
   */
  private soundToggle(): HTMLButtonElement {
    const label = h('span', 'gs9-b-t', tt(this.muted ? 'title.sound.off' : 'title.sound.on'));
    const b = b9(this.ctx, 'quiet', label, {
      icon: 'speaker',
      fk: 'sound',
      // (Named "Sound", its state pressed or not: the visible words say the same, and contain the name.)
      aria: tt('title.sound.aria'),
      cls: 'gs9-sound',
      onClick: () => {
        this.muted = !this.muted;
        this.hd.onSettings({ master: this.muted ? 0 : this.unmuteTo });
        paint();
      },
    });
    const glyph = b.querySelector('.gs-i');
    const on = glyph?.innerHTML ?? '';
    const paint = () => {
      b.setAttribute('aria-pressed', String(!this.muted));
      label.textContent = tt(this.muted ? 'title.sound.off' : 'title.sound.on');
      if (glyph) glyph.innerHTML = this.muted ? MUTED_SVG : on;
    };
    paint();
    return b;
  }
}

/** What opens a locked mountain, read from its card's words (game/twelve.ts lockText says them from the deck): so
 *  many ghosts, so many of The Twelve, or another way. */
function lockOf(c: Pick<MountainCard, 'unlockText'>): { ghosts: number } | { twelve: number; level: number } | null {
  // (Round 10, wave B: the deck joins a figure to its word with a non-breaking space, and the verb is the results' own,
  // so the figure is read by what follows it.)
  const g = /(\d+)\s+more\s+ghosts?\s+to unlock$/.exec(c.unlockText);
  if (g) return { ghosts: Number(g[1]) };
  // (Round 10, wave B, DECISIONS 425: Lanternfall's lock names its level too, the other way in.)
  const tw = /^Reach level\s+(\d+)\s+or beat (\d+)\s+more\s+of\s+The Twelve\s+to unlock$/.exec(c.unlockText);
  return tw ? { twelve: Number(tw[2]), level: Number(tw[1]) } : null;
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
  if (m.selected === 'daily') {
    const t = m.daily.time ?? 0;
    return { verb: ride, why: t > 0 ? tt('title.ride.dailyBest', { time: clock(t) }) : tt('title.ride.dailyWhy'), aria: tt('title.ride.dailyAria'), who: null };
  }
  if (m.selected === 'cup') {
    const b = m.cup?.best ?? 0;
    return { verb: ride, why: b > 0 ? tt('title.ride.cupBest', { time: clock(b) }) : tt('title.ride.cupWhy'), aria: tt('title.ride.cupAria'), who: null };
  }
  const mirrored = !!m.mirror?.on;
  const hour = m.hour?.on ? m.hour : null;
  const where = tt(hour && mirrored ? 'title.where.both' : hour ? 'title.where.hour' : mirrored ? 'title.where.mirrored' : 'title.where.plain', { name, phrase: hour?.phrase ?? '' });
  const tw = m.twelve ?? null;
  if (tw?.next?.here && tw.rides !== false && !mirrored) return { verb: tt('title.ride.race'), why: tw.next.name, aria: tt('title.ride.duelAria', { name: tw.next.name, mountain: tw.next.mountain }), who: tw.next.name };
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

/** The one quiet line: the nearest thing you are working toward, in words, and never what Ride already says. A
 *  locked chip just pressed (what opens it); the next mountain by ghosts; Lanternfall by The Twelve; the next level,
 *  named by its prize once that prize's system is named (reached.ts), else by the level. Nine words at most (ART.md 10):
 *  each says the goal and how far, in the same words whichever way it comes ("3 more ghosts open The Old Run"). */
export function titleAim(m: TitleModel, locked: MountainCard | null = null): { icon: IconName; text: string; tone: 'ghost' | 'plain' } {
  // (Round 12, r1, n52: Ride names the ghosts to beat on a first visit, so this line counts them, never says it again.)
  const g = m.goal;
  const soFar = g?.kind === 'unlock' && (g.of ?? 0) > 0 ? { icon: 'ghost' as const, text: tt('title.aim.ghostsSoFar', { have: Math.max(0, (g.of ?? 0) - (g.n ?? 0)), of: g.of ?? 0 }), tone: 'ghost' as const } : null;
  if (m.firstVisit) return soFar ?? { icon: 'ghost', text: tt('title.aim.first'), tone: 'ghost' };
  const r = reachIn(m);
  const c = locked;
  if (c) {
    // (Round 9, the polish lane: "The Old Run: pass 3 more ghosts to open it" was ten words; the line's own sentence
    // for that mountain is six.)
    const l = lockOf(c);
    if (l && 'ghosts' in l) return { icon: 'lock', text: tt('title.aim.ghosts', { n: l.ghosts, name: c.name }), tone: 'plain' };
    if (l) return { icon: 'lock', text: twelveAim(l.twelve, l.level, c.name, r), tone: 'plain' };
    const what = c.unlockText.replace(/ to unlock$/, '').replace(/^Pass/, 'pass').replace(/^Beat/, 'beat');
    return { icon: 'lock', text: tt('title.aim.other', { name: c.name, what }), tone: 'plain' };
  }
  // (Round 12, R1: Ride names the ghosts to beat, so the line says how many are beaten so far, over every run.)
  if (soFar) return soFar;
  const byGhosts = m.mountains
    .map((x) => ({ c: x, l: x.locked ? lockOf(x) : null }))
    .flatMap((x) => (x.l && 'ghosts' in x.l ? [{ c: x.c, n: x.l.ghosts }] : []))
    .sort((a, b) => a.n - b.n)[0];
  // (Round 12, r1, n52: with another goal on Ride, the next mountain is said as progress, never a second order: "Beat
  // BorealLantern, who beat you here" over "Beat 3 more ghosts to open The Old Run" read as two goals.)
  const of = byGhosts?.c.unlockGhosts ?? 0;
  if (byGhosts && g && of > byGhosts.n) return { icon: 'ghost', text: tt('title.aim.ghostsToward', { have: of - byGhosts.n, of, name: byGhosts.c.name }), tone: 'ghost' };
  if (byGhosts) return { icon: 'ghost', text: tt('title.aim.ghosts', { n: byGhosts.n, name: byGhosts.c.name }), tone: 'ghost' };
  const lf = m.mountains.map((x) => ({ c: x, l: x.locked ? lockOf(x) : null })).find((x) => x.l && 'twelve' in x.l);
  if (lf?.l && 'twelve' in lf.l) return { icon: 'trophy', text: twelveAim(lf.l.twelve, lf.l.level, lf.c.name, r), tone: 'plain' };
  const bar = m.spine?.bar;
  const next = bar?.next?.[0];
  // (How far, then the prize: "1,281 XP to the Crane's Memory charm". Round 9, the polish lane: with the rank between
  // them the line was ten words against ART.md's nine; the prize and the XP are what it is for, and the Progress door's
  // room names the level whole. Round 10: a prize whose system is not named yet is said as the level it comes on.)
  if (bar && next) {
    const prize = prizeWords(next, r, true);
    const xp = fmt(bar.need);
    // (Round 11, teach1: XP is named from run 11, DECISIONS 435; before it the line says the level the prize comes on.)
    const named = xpNamed(r.run);
    const text = named ? (prize ? tt('title.aim.prize', { xp, prize }) : tt('title.aim.level', { xp, n: bar.page + 2 })) : prize ? tt('title.aim.prizeAt', { prize, n: bar.page + 2 }) : tt('title.aim.levelNext', { n: bar.page + 2 });
    return { icon: 'book', text: text.replace(/(\d) XP/, `$1${NBSP}XP`), tone: 'plain' };
  }
  return { icon: 'book', text: tt('title.aim.done'), tone: 'plain' };
}

/** The finale's goal, both ways in, in nine words: the place, then what opens it ("Lanternfall: level 22 or 9 more of
 *  The Twelve"). Round 9, the feelui lane, DECISIONS 404: "Beat 9 more of The Twelve to open Lanternfall" was nine, and
 *  with eight chips the run-50 title went past its forty; the count and its word are kept. Round 10, wave B (DECISIONS
 *  425): the level is named beside The Twelve, "beat" left to the room that teaches it. Before The Twelve are named (run
 *  3), it only says the place opens later. */
function twelveAim(n: number, level: number, name: string, r: Reach): string {
  return r.twelve ? tt('title.aim.twelve', { n, lvl: level, name }) : tt('title.aim.later', { name });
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
  const dot = (v: number, at: number, run: boolean): HTMLElement => h('span', `gs-mdot m-${Math.max(0, Math.min(3, Math.floor(v)))}${run ? ' is-run' : ''}${fresh.includes(at) ? ' is-new' : ''}`);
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

function logo(): HTMLElement {
  const l = h('h1', 'gs-logo');
  l.setAttribute('aria-label', tt('title.name'));
  l.setAttribute('translate', 'no');
  const runner = h('span', 'gs-logo-runner');
  runner.innerHTML =
    '<svg viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M3 17H160c16 0 26-4 32-13" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
  l.append(h('span', 'gs-logo-l1', tt('title.logo.1')), ' ', h('span', 'gs-logo-l2', tt('title.logo.2')), runner);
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
    const num = h('span', 'gs-num', fig ? (typeof c.time === 'number' ? clock(c.time) : metres(c.distance ?? 0)) : fmt(c.score));
    // (The figure and the place are elements of their own: the words around them come from the deck, cut at each.)
    const [a, rest] = around(tt(fig ? 'title.challenge.on' : 'title.challenge.score', { what: SLOT, score: SLOT, where: '\u0001' }));
    const [b, c2] = rest.split('\u0001');
    v = h('span', 'gs-challenge-v', a, num, b, place, c2 ?? '');
  }
  return h('div', 'gs-challenge', icon('ghost', 'gs-challenge-ico'), h('div', 'gs-challenge-txt', k, v));
}
