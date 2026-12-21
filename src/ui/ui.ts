import './tokens.css';
import './style.css';
import './phone.css';
import type {
  AlbumModel,
  AlmanacModel,
  GameUI,
  GhostKind,
  FirstKind,
  HintKind,
  HudTeach,
  LessonState,
  HudModel,
  LanternTownView,
  MissionView,
  ResultsModel,
  RevealModel,
  ScreenRect,
  SettingsModel,
  GarageShelf,
  PaintCard,
  SledCard,
  StyleTone,
  TitleModel,
  ToastTone,
  UIHandlers,
  PauseRestart,
} from './contract';
import { ChaosEvent } from '../sim/chaos';
import type { Beat } from '../game/beats';
import type { InputMode, TouchVisual } from '../game/input';
import type { PadMenu } from '../game/pad';
import type { BeatRouter } from './beatsui';
import { h, placed, type Ctx, type UiSound } from './dom';
import type { Fx } from './fx';
// (Round 10, the load2 lane: the run's UI and the results are a chunk of their own, runui.ts. Their sheets stay in the
// first stylesheet, in the order they were in, so the title's rules and theirs cascade as before.)
import './hint.css';
import type { Hint } from './hint';
import type { Hud } from './hud';
import { pushRect } from './rects';
import { closeTopSheet, sheetOpen, topSheet } from './kit9';
import type { Menus } from './menus';
import type { GarageAct, GarageView } from './garageview';
import type { Notices } from './notices';
import { PadNav } from './padnav';
import './meta.css';
import './screens.css';
import './story.css';
import type { Results } from './results';
import type { Reveal } from './reveal';
import type { RunUi } from './runui';
import { Title } from './title';
import type { TouchViz } from './touch';
import { tbo } from './deck/boot';

/**
 * Optional hooks beyond the fixed contract. The title screen's Sleds and Settings buttons need the
 * game to supply data (SledCard[] / SettingsModel), and UIHandlers has no "open" intent for them.
 * When these are present the UI calls them and the game answers with showSleds / showSettings.
 * Without them, the UI reopens the last data it was given.
 */
export interface UIMenuHandlers {
  /** Opens the garage (round 9: at a piece when given, the results' "Ready in the shop": 'sled:3', 'hat:muffs'). */
  onOpenSleds?(piece?: string): void;
  onOpenSettings?(): void;
}

const GAME_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);
/** Keys a focused UI control uses itself, kept away from the game's window-level key handler. */
const CONTROL_KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

const DEFAULT_SETTINGS: SettingsModel = { master: 1, music: 0.8, sfx: 1, quality: 'auto', currentTier: 'high', hints: true, rumble: true };

export class UI implements GameUI {
  private readonly el: HTMLElement;
  private readonly title: Title;
  /** Round 10 (the load2 lane): the run's UI and the results (runui.ts), built once the title is up (loadRun). Until
   *  then a call to them does nothing, and what the title asked of them waits below for them to be built. */
  private run: RunUi | null = null;
  private runAsk: Promise<boolean> | null = null;
  private readonly ctx: Ctx;
  /** Where the run's layers and the results go in the overlay once built (where they stood before round 10). */
  private readonly runAt: Comment;
  private readonly resultsAt: Comment;
  /** Asked of the run's UI before it was built: the mirror, the touch rings, the rider's place, the lessons, toasts. */
  private mirrorOn = true;
  private touchV: TouchVisual | null = null;
  private touchOn = false;
  private riderX = Number.NaN;
  private riderY = Number.NaN;
  private lesson: LessonState | null = null;
  /** Round 11 (teach1): what the HUD has been taught, for a HUD built after it was said. */
  private taught: HudTeach | null = null;
  private readonly toasts: Array<[string, ToastTone, string | undefined]> = [];
  private get hud(): Hud | null {
    return this.run?.hud ?? null;
  }
  private get fx(): Fx | null {
    return this.run?.fx ?? null;
  }
  private get notices(): Notices | null {
    return this.run?.notices ?? null;
  }
  /** Turns the director's beats into fx, race-row and banner calls. */
  private get router(): BeatRouter | null {
    return this.run?.router ?? null;
  }
  private get revealer(): Reveal | null {
    return this.run?.revealer ?? null;
  }
  private get hints(): Hint | null {
    return this.run?.hints ?? null;
  }
  private get results(): Results | null {
    return this.run?.results ?? null;
  }
  /** Round 10 (the load2 lane): the sheets (menus.ts), built once the title is up or by the first one opened
   *  (loadMenus). */
  private menus: Menus | null = null;
  private menusAsk: Promise<boolean> | null = null;
  private readonly menusAt: Comment;
  private get touch(): TouchViz | null {
    return this.run?.touch ?? null;
  }
  private readonly padNav = new PadNav();
  private readonly hd: UIHandlers & UIMenuHandlers;
  private readonly loadEl: HTMLElement;
  private loadShown = false;
  private lastLoad = -1;
  private gameKeyAt = -1e9;
  private inputMode: InputMode = 'keyboard';
  private modeSet = false;
  /** The player has steered and drifted: touch zone outlines are gone for good. */
  private learned = false;
  /** The hint the game asked for, and whether it is on screen (one already performed is not). */
  private hintKind: HintKind | null = null;
  private hintUp = false;
  /** Drifted or drafted this run: those hints go the moment it happens and stay gone until the next run. */
  private didDrift = false;
  private didDraft = false;
  /** Occluder rects: a reused pool, and the array handed to the world (the first n of the pool). */
  private readonly occPool: ScreenRect[] = [];
  private readonly occ: ScreenRect[] = [];
  private occDirty = false;
  private occRO: ResizeObserver | null = null;
  private readonly occProbe: HTMLElement;

  constructor(root: HTMLElement, handlers: UIHandlers & UIMenuHandlers) {
    const hd = handlers;
    this.hd = hd;
    this.el = h('div', 'gs-ui');
    root.append(this.el);

    const ctx: Ctx = {
      sound: (kind: UiSound) => hd.onUiSound(kind),
      gameKeyJustPressed: () => performance.now() - this.gameKeyAt < 600,
    };

    // Keyboard routing. A focused control keeps the keys it uses (arrows on a slider, Space on a
    // button) so the game does not steer or ride at the same time. Ride and Run again are mapped by
    // the game to Space/Enter already, so for those the game gets the key and the click is dropped.
    this.el.addEventListener('keydown', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      // Inside the results card the scroll keys scroll the details. Up and Down are also the game's
      // action keys, and on this screen the action is Run again: reading below the fold must never
      // start a run. Space and Enter stay Run again.
      const res = this.results;
      if (SCROLL_KEYS.has(e.code) && res && res.layer.open && res.layer.el.contains(t) && !(t instanceof HTMLInputElement)) {
        e.stopPropagation();
        e.preventDefault();
        if (!e.repeat || e.code === 'ArrowUp' || e.code === 'ArrowDown') res.scrollKey(e.code);
        return;
      }
      const control = t.tagName === 'BUTTON' || t.tagName === 'INPUT';
      if (!control) return;
      if (t.dataset.gamekey !== undefined && GAME_KEYS.has(e.code)) {
        this.gameKeyAt = performance.now();
        return;
      }
      // Arrows steer during a run even if the HUD pause button holds focus.
      if (ARROWS.has(e.code) && this.hud?.el.contains(t)) return;
      if (CONTROL_KEYS.has(e.code)) e.stopPropagation();
    });

    // A mouse or touch press on a non-modal surface (HUD, title, results) must not leave focus on
    // the button: Space and Enter belong to the game there (ride, run again, crouch), and a focused
    // button would take them instead. Keyboard activation (detail 0) keeps focus as usual. Menus
    // (pause, sheets) keep focus so keyboard users stay inside the dialog.
    this.el.addEventListener(
      'click',
      (e) => {
        if (e.detail === 0) return;
        const t = e.target instanceof Element ? e.target.closest('button') : null;
        // (Round 9: a room or Details is a sheet too, and keeps focus inside it.)
        if (!t || this.menus?.contains(t) || t.closest('.gs9-sheet')) return;
        t.blur();
      },
      true,
    );

    // Round 9: Escape and Backspace go back (back(), above): on the window's bubbling phase, so photo mode, which
    // takes every key at capture while it is open, keeps its own Escape. A field being typed in keeps Backspace.
    window.addEventListener('keydown', (e) => {
      // (A surface that took the key itself, the garage's Escape, has closed already: going back again would close
      // what it was opened over, Details.)
      if ((e.code !== 'Escape' && e.code !== 'Backspace') || e.repeat || e.defaultPrevented) return;
      const t = e.target;
      if (e.code === 'Backspace' && t instanceof HTMLElement && (t.isContentEditable || (t instanceof HTMLInputElement && t.type !== 'range' && t.type !== 'checkbox'))) return;
      if (this.back()) e.preventDefault();
    });

    // (Round 10, the load2 lane: the run's layers are built here once the title is up, loadRun.)
    this.ctx = ctx;
    this.runAt = document.createComment('run');
    this.el.append(this.runAt);
    this.title = new Title(this.el, ctx, hd, {
      openSleds: () => this.openGarage(),
      openSettings: () => {
        if (hd.onOpenSettings) hd.onOpenSettings();
        else this.showSettings(this.menus?.lastSettings ?? DEFAULT_SETTINGS);
      },
    });
    // (Round 10, the load2 lane: and the results here, loadRun; the sheets on top of them, loadMenus.)
    this.resultsAt = document.createComment('results');
    this.el.append(this.resultsAt);
    this.menusAt = document.createComment('sheets');
    this.el.append(this.menusAt);

    this.loadEl = h('div', 'gs-load');
    this.loadEl.setAttribute('role', 'progressbar');
    this.loadEl.setAttribute('aria-label', tbo('boot.wait'));
    this.loadEl.setAttribute('aria-valuemin', '0');
    this.loadEl.setAttribute('aria-valuemax', '100');
    this.loadEl.hidden = true;
    this.el.append(this.loadEl);

    // Occluder cache. Any HUD layout change marks it dirty; the rects are then read once, inside a
    // ResizeObserver callback, which runs right after the browser's own layout pass, so the reads
    // never force an extra layout. Re-observing a 1 px probe guarantees one callback per change.
    this.occProbe = h('div', 'gs-sr');
    this.occProbe.setAttribute('aria-hidden', 'true');
    this.el.append(this.occProbe);
    if (typeof ResizeObserver === 'function') this.occRO = new ResizeObserver(() => this.measureOcc());
    const dirty = () => this.markOcc();
    // (Round 9: a title's room opening or closing moves its panels.)
    this.title.onLayout = dirty;
    this.markOcc();
  }

  /** Round 10 (the load2 lane): the run's UI, the results and the sheets are built (runui.ts, menus.ts). A Ride waits
   *  for them (app.ts). */
  get runReady(): boolean {
    return this.run !== null && this.menus !== null;
  }

  /** Builds the run's UI and the results once their chunk is in, and the sheets (loadMenus): asked for in the idle
   *  queue once the title is up, or sooner by a Ride or a toast. Resolves true once they are built (at once if they
   *  are). */
  loadRun(): Promise<boolean> {
    const run = (this.runAsk ??= import('./runui').then(
      (m) => {
        // (Round 9: Details' "Open the Garage" takes the title's own way into the garage.)
        if (!this.run) this.mountRun(new m.RunUi(this.el, this.ctx, this.hd, { openGarage: (piece) => this.openGarage(piece) }, this.runAt, this.resultsAt));
        return true;
      },
      () => {
        this.runAsk = null;
        return false;
      },
    ));
    return Promise.all([this.loadMenus(), run]).then(([a, b]) => a && b);
  }

  /** Builds the sheets (the pause card, Settings, the books, the garage's layer) once their chunk is in: asked for in the
   *  idle queue once the title is up, or sooner by the first sheet opened. Resolves true once they are built. */
  loadMenus(): Promise<boolean> {
    return (this.menusAsk ??= import('./menus').then(
      (m) => {
        if (!this.menus) this.mountMenus(m.Menus);
        return true;
      },
      () => {
        this.menusAsk = null;
        return false;
      },
    ));
  }

  private mountMenus(M: typeof Menus): void {
    const menus = placed(this.el, this.menusAt, () => new M(this.el, this.ctx, this.hd));
    // Menus are created before title/results for module wiring; keep them stacked on top.
    for (const e of [menus.pause.el, menus.sleds.el, menus.garage.el, menus.settings.el, menus.books.el]) this.el.insertBefore(e, this.menusAt);
    menus.onChange = () => this.syncInert();
    // (Round 12, q5: Settings opened by a mouse, a tap or a reader's click, from the title: focus to the title's own as it
    // closes, title.ts focusDefault.)
    menus.giveDefault = () => this.title.focusDefault('door-settings', this.inputMode === 'touch');
    this.menus = menus;
    this.syncInert();
  }

  /** A sheet asked for before the sheets are built opens once they are (a moment at most). */
  private withMenus(f: (m: Menus) => void): void {
    if (this.menus) return f(this.menus);
    void this.loadMenus().then(() => this.menus && f(this.menus));
  }

  private mountRun(run: RunUi): void {
    this.run = run;
    const dirty = () => this.markOcc();
    // (Round 10, the hud lane: passes, race news and the HUD's own lines take the one callout line; a thing met for
    // the first time takes the one card slot.)
    run.hud.onSideLine = (w) => run.fx.side(w);
    // (Round 12, q3: a place step's words; the last step's go, or take these in place.)
    run.hud.onPlaceStep = (w) => run.fx.placeStepped(w);
    run.hud.onCallout = (label, tone) => run.fx.pop(label, 0, tone);
    run.hud.onLayout = dirty;
    run.fx.onLayout = dirty;
    run.notices.onLayout = dirty;
    run.hints.onLayout = dirty;
    // What was asked of them before they were built.
    run.hud.setMirror(this.mirrorOn);
    run.results.inputMode = this.inputMode;
    if (this.lesson) run.hints.setState(this.lesson);
    if (this.taught) run.hud.teach(this.taught);
    if (this.hintUp) run.hints.set(this.hintKind, this.inputMode, this.learned);
    if (this.touchV) run.touch.set(this.touchV, this.touchOn);
    if (!Number.isNaN(this.riderX)) this.setRiderScreen(this.riderX, this.riderY);
    for (const [text, tone, sub] of this.toasts.splice(0)) run.notices.toast(text, tone, sub);
    this.syncInert();
    this.markOcc();
  }

  /** The garage, the one way in (the title's Garage door, and the results' Details when a sled is ready there, at
   *  that sled's piece). */
  private openGarage(piece?: string): void {
    if (this.hd.onOpenSleds) this.hd.onOpenSleds(piece);
    else if (this.menus?.lastSleds) this.menus.showSleds(this.menus.lastSleds.cards, this.menus.lastSleds.wallet, this.menus.lastSleds.paints, this.menus.lastSleds.shelves, this.menus.lastSleds.lanterns);
  }

  /**
   * Round 9: Escape and Backspace close the top surface, as the pad's B does: a sheet (the garage, settings, the
   * books), else a room or Details (kit9.ts), and focus goes back to the control that opened it. In fullscreen the
   * browser takes Escape first (on CrazyGames it leaves fullscreen), so there a player presses it twice; Backspace and
   * B always work. The pause card keeps P and Start. Returns true when it closed something.
   */
  private back(): boolean {
    return !!this.menus?.closeTop() || closeTopSheet();
  }

  private markOcc(): void {
    if (this.occDirty && this.occRO) return;
    this.occDirty = true;
    if (this.occRO) {
      this.occRO.unobserve(this.occProbe);
      this.occRO.observe(this.occProbe);
    }
  }

  private measureOcc(): void {
    if (!this.occDirty) return;
    this.occDirty = false;
    const pool = this.occPool;
    const run = this.run;
    let n = run ? run.hud.measure(pool, 0) : 0;
    if (run && run.hud.layer.open) {
      // (Round 10: the landing stamp and the cash-in's figure are callout lines now, measured with the HUD.)
      const banner = run.notices.current;
      if (banner) n = pushRect(pool, n, banner);
      for (const c of Array.from(run.notices.revealSlot.children)) n = pushRect(pool, n, c);
      // The hint where it lands (not mid-entry), and one still fading out after a swap.
      n = run.hints.measure(pool, n);
    }
    // The title's panels (while it is up), so its one ghost tag never sits on them.
    n = this.title.measure(pool, n);
    this.occ.length = 0;
    for (let i = 0; i < n; i++) this.occ.push(pool[i]);
  }

  occluders(): Array<{ x0: number; y0: number; x1: number; y1: number }> {
    // Without ResizeObserver, measure on demand (still only after a change).
    if (this.occDirty && !this.occRO) this.measureOcc();
    return this.occ;
  }

  /** Round 12 (q5): the results' words (their moment's box, CSS px, and whether the results stand turned over) while the
   *  results stand, measured after a layout (results.ts wordsBox), for the finish shot (world.ts FrameView.words). */
  resultsWords(): Readonly<{ x0: number; x1: number; y1: number }> | null {
    return this.results?.wordsBox() ?? null;
  }

  mirrorRect(): { x: number; y: number; w: number; h: number } | null {
    if (this.occDirty && !this.occRO) this.measureOcc();
    return this.hud ? this.hud.mirrorRect() : null;
  }

  /** While a modal surface is up, everything beneath it is inert: no stray focus or clicks. */
  private syncInert(): void {
    const res = this.results;
    const notices = this.notices;
    const top = this.menus?.topEl ?? (res && res.layer.open ? res.layer.el : null);
    // The notices layer holds no controls, and over the results it carries their feedback ("Challenge
    // link copied", "No ad available"), so it stays live and rises above the results scrim.
    const overResults = top !== null && res !== null && top === res.layer.el;
    for (const child of Array.from(this.el.children)) {
      if (!(child instanceof HTMLElement) || child === this.loadEl) continue;
      child.inert = top !== null && child !== top && !(overResults && notices !== null && child === notices.el);
    }
    notices?.el.classList.toggle('is-over-results', overResults);
  }

  get modal(): boolean {
    // (Round 9: a title's room is a sheet: Space and Enter do not ride under it.)
    return !!this.results?.layer.open || !!this.menus?.anyOpen || sheetOpen();
  }

  /** The pause card is what the player sees: nothing over it, its Settings and How to Ride included. */
  get pauseOnTop(): boolean {
    return !!this.menus?.pauseOnTop && !sheetOpen();
  }

  private setMode(mode: InputMode): void {
    if (mode === this.inputMode && this.modeSet) return;
    this.modeSet = true;
    this.inputMode = mode;
    this.el.classList.toggle('gs-touch-mode', mode === 'touch');
    this.el.classList.toggle('gs-pad-mode', mode === 'gamepad');
    // (Round 11, DECISIONS 444: How to Ride shows a mouse player the mouse's glyphs and words: howto.css.)
    this.el.classList.toggle('gs-mouse-mode', mode === 'mouse');
  }

  /** The last input used changed kind (keys, mouse, touch, pad): the glyphs on screen follow it at once,
   *  the title's prompt and a hint that is up included. */
  inputModeChanged(mode: InputMode): void {
    if (mode === 'gamepad') this.el.classList.add('gs-has-pad');
    this.setMode(mode);
    if (this.results) this.results.inputMode = mode;
    if (this.title.layer.open) this.title.setInputMode(mode);
    if (this.hintUp) this.hints?.set(this.hintKind, mode, this.learned);
  }

  /**
   * The pad in the menus, once a frame (InputController.poll). A direction moves focus on whatever is on
   * top (a sheet or the pause card, else the results, else the title), A presses what is focused, B goes
   * back, and Start pauses a run or resumes it. Returns true when it took the A or Start press, so the
   * game does not also read it as Ride or Run again. While a run is being ridden it does nothing but
   * Start: the run reads the pad itself.
   */
  padMenu(p: PadMenu): boolean {
    const menus = this.menus;
    const menu = menus ? menus.topEl : null;
    if (p.start && menus?.pause.open) {
      if (menu === menus.pause.el) menu.querySelector<HTMLElement>('[data-fk="resume"]')?.click();
      return true;
    }
    // (Round 9: a room over the title or Details over the results is the scope, and modal: B closes it. U4: so do the
    // books and settings, through the same back(), so an album page over its contents goes first.)
    const sheet = menu ? null : topSheet();
    if (p.b && (sheet || (menus && menu && (menu === menus.books.el || menu === menus.settings.el)))) {
      this.back();
      return false;
    }
    const res = this.results;
    const scope = menu ?? sheet ?? (res && res.layer.open ? res.layer.el : this.title.layer.open ? this.title.layer.el : null);
    if (!scope) {
      this.padNav.idle();
      if (p.start && this.hud?.layer.open) {
        this.hd.onPause(true);
        return true;
      }
      return false;
    }
    // A pad plugged in and left alone while the keys or the mouse are used moves nothing and marks nothing.
    if (this.inputMode !== 'gamepad' && !p.a && !p.b && !p.start && p.x === 0 && p.y === 0) {
      this.padNav.idle();
      return false;
    }
    // In a sheet over the title, Start is not Ride.
    return this.padNav.step(p, scope, menu !== null || sheet !== null, performance.now()) || (p.start && (menu !== null || sheet !== null));
  }

  showTitle(m: TitleModel): void {
    this.setMode(m.inputMode);
    this.title.show(m);
    // Measured again once the panels have risen into place (the entrance is over by 620 ms).
    this.markOcc();
    window.setTimeout(() => this.markOcc(), 700);
  }

  hideTitle(): void {
    this.title.hide();
  }

  /** The title reel cut back to the start of its shot (round 7): the title dips over the cut. */
  titleCut(): void {
    this.title.cut();
  }

  /** Round 10 (the smooth lane): the title's travel veil over the mountain it shows, for a change made under it (a tier
   *  change compiling behind it, app.ts). */
  titleVeil(id: string, name: string, go: () => void): void {
    this.title.cover(id, name, go);
  }

  showHud(run?: number): void {
    this.hud?.show(run);
    // (Round 10: in a run, missions, rewards and unlocks wait for the results.)
    this.notices?.setRun(true);
  }

  /**
   * Round 11 (the smooth4 lane): the HUD laid out once on the title, out of sight, so its first coming up (the run's
   * first picture, app.ts frameRun) finds its type and styles made: 10 to 12 ms there on a session's first run, 2 to 4
   * once it has been up (notes/r11-smooth4.md 2). It is hidden again in the same task, so nothing is painted and
   * nothing it holds changes. False when there is no HUD yet, or it is up.
   */
  warmHud(): boolean {
    const el = this.hud?.el;
    if (!el || !el.hidden) return false;
    el.hidden = false;
    void el.offsetWidth;
    el.hidden = true;
    return true;
  }

  /** Whether the world draws the avalanche rear-view mirror (not on the Low tier). */
  setMirror(on: boolean): void {
    this.mirrorOn = on;
    this.hud?.setMirror(on);
  }

  hideHud(): void {
    this.hud?.hide();
    this.fx?.clear();
    this.revealer?.finish();
    this.notices?.clear();
    this.hintKind = null;
    this.hintUp = false;
    this.didDrift = false;
    this.didDraft = false;
    this.hints?.set(null, this.inputMode, this.learned);
    this.hints?.ride(false);
  }

  updateHud(m: HudModel): void {
    const hud = this.hud;
    if (!hud) return;
    hud.update(m);
    // (Round 10: once the boost's lesson is up, the lantern says "Boost" with its key.)
    if (this.hintKind === 'dash') hud.setBoostTaught();
    // A hint the player is already doing goes at once (the game marks a drift only on its release,
    // and holds a hint on screen for a beat): "Hold while turning to drift" never sits under a drift.
    if (m.driftTier > 0 && !this.didDrift) {
      this.didDrift = true;
      this.syncHint();
    }
    if (m.draft > 0 && !this.didDraft) {
      this.didDraft = true;
      this.syncHint();
    }
  }

  /** True when the player has already performed this hint's move this run. (Round 11: the wake's tip is said while in
   *  a wake, "Stay in their wake", so being in one does not send it.) */
  private performed(kind: HintKind): boolean {
    return kind === 'drift' && this.didDrift;
  }

  private syncHint(): void {
    const k = this.hintKind;
    const up = k !== null && !this.performed(k);
    if (up === this.hintUp) return;
    this.hintUp = up;
    this.hints?.set(up ? k : null, this.inputMode, this.learned);
  }

  popStyle(label: string, points: number, _mult: number, tone: StyleTone): void {
    this.fx?.pop(label, points, tone);
  }

  comboBank(points: number, mult: number): void {
    this.fx?.bank(points, mult);
  }

  toast(text: string, tone: ToastTone, sub?: string): void {
    const notices = this.notices;
    if (notices) return notices.toast(text, tone, sub);
    // (Round 10, the load2 lane: a toast on the title before the run's UI is built waits for it, a moment at most.)
    this.toasts.push([text, tone, sub]);
    void this.loadRun();
  }

  beats(list: readonly Beat[]): void {
    if (list.length) this.router?.handle(list);
  }

  ghostPass(name: string, kind: GhostKind, passed: boolean): void {
    // Passes flash inside the race row. Settling the grudge is the one pass that is also a banner:
    // the game's "Grudge settled" toast from the same tick takes the ghost's name. One message per
    // beat: while a perfect-landing stamp is up the pass waits its turn (the Hud queues it).
    this.hud?.flashPass(name, kind, passed);
    if (passed && kind === 'grudge') this.notices?.grudge(name);
  }

  reveal(m: RevealModel): Promise<void> {
    return this.revealer ? this.revealer.run(m) : Promise.resolve();
  }

  warn(text: string, event: ChaosEvent): void {
    this.notices?.warn(text, event);
    if (event === ChaosEvent.Avalanche) this.hud?.expectChase();
  }

  hint(kind: HintKind | null, mode: InputMode, learned?: boolean, done?: HintKind | null): void {
    this.setMode(mode);
    if (learned !== undefined) this.learned = learned;
    this.hintKind = kind;
    const up = kind !== null && !this.performed(kind);
    this.hintUp = up;
    this.hints?.set(up ? kind : null, mode, this.learned, done);
  }

  /** Round 10 (D1): the lesson layer's state (a run ridden, the touch zones used). */
  lessonState(s: LessonState): void {
    this.lesson = s;
    this.hints?.setState(s);
  }

  /** Round 11 (teach1): what the HUD has been taught (the lantern on run 1, the boost's key cap). */
  teach(t: HudTeach): void {
    this.taught = { ...t };
    this.hud?.teach(t);
  }

  /** Round 12 (q1): a first-time card cleared before it was ever on stage (Notices.onUnshown): the game un-marks it. */
  onFirstUnshown: ((what: FirstKind) => void) | null = null;

  /** Round 11 (teach1): a thing met for the first time on the save, on the one card slot. */
  first(what: FirstKind, n?: number): boolean {
    // (Round 11, first2: not over a race to the banner, whose line and bar sit in the same place: "the distance bar
    // disappears under Lantern lit just before the banner". The lantern's is asked for again while a cell is lit; the
    // combo's at the next combo; the ward's is the crash's own and goes up.)
    if (what !== 'ward' && this.hud?.racingToLine) return false;
    const n0 = this.notices;
    if (n0) n0.onUnshown = this.onFirstUnshown;
    return n0?.first(what, n) ?? false;
  }

  /** Round 11 (teach1): charge reached the lantern: a mote flies to it. */
  lanternGain(from: 'light' | 'move', gain: number): void {
    this.hud?.gain(from, gain);
  }

  /** Round 11 (teach1): the card slot is quiet enough for a tip. */
  tipQuiet(): boolean {
    return this.notices?.tipQuiet() ?? true;
  }

  /** Round 11 (clear4): a race card has just gone up on the card slot. */
  raceCard(): boolean {
    return this.notices?.raceCard() ?? false;
  }

  /** Round 11 (clear5): how far the next charm gate not yet ridden is (its arches' tags win inside ARCH_WIN_M). */
  archAhead(m: number, speed: number): void {
    this.fx?.archNear(this.notices?.archAhead(m, speed) ?? false);
  }

  showResults(m: ResultsModel): void {
    const res = this.results;
    if (res) res.inputMode = this.inputMode;
    this.hintKind = null;
    this.hintUp = false;
    this.hints?.set(null, this.inputMode, this.learned);
    res?.show(m);
    this.syncInert();
  }

  updateResults(m: ResultsModel): void {
    this.results?.update(m);
  }

  hideResults(): void {
    this.results?.hide();
    this.syncInert();
  }

  /** Round 11 (smooth3): the results card gone at once, its fade not played: a run's start, so the run's first picture
   *  never comes up under the last results (dom.ts Layer.cut). */
  cutResults(): void {
    this.results?.layer.cut();
    this.syncInert();
  }

  showPause(settings: SettingsModel, missions?: MissionView[], restart?: PauseRestart): void {
    // (Round 10, the load2 lane: only in a run, and a Ride waits for the sheets.)
    this.menus?.showPause(settings, missions, restart);
  }

  hidePause(): void {
    this.menus?.hidePause();
  }

  /** Round 9 (the shop lane): the garage over its place (menus.ts showGarage). */
  showGarage(v: GarageView, act: (a: GarageAct) => void): Promise<void> {
    return this.loadMenus().then(() => this.menus?.showGarage(v, act));
  }

  /** Round 9: the purchase's line over the place, or none. */
  garageMoment(text: string | null): void {
    this.menus?.garageMoment(text);
  }

  closeGarage(): void {
    this.menus?.closeGarage();
  }

  showSleds(cards: SledCard[], wallet: number, paints?: PaintCard[], shelves?: GarageShelf[], lanterns?: LanternTownView[]): void {
    this.withMenus((m) => m.showSleds(cards, wallet, paints, shelves, lanterns));
  }

  showSettings(m: SettingsModel): void {
    this.withMenus((menus) => menus.showSettings(m));
  }

  showAlmanac(m: AlmanacModel): void {
    this.withMenus((menus) => menus.showAlmanac(m));
  }

  showAlbum(m: AlbumModel): void {
    this.withMenus((menus) => menus.showAlbum(m));
  }

  closeMenus(): void {
    this.menus?.closeMenus();
  }

  touchVisual(v: TouchVisual, visible: boolean): void {
    this.touchV = v;
    this.touchOn = visible;
    this.touch?.set(v, visible);
  }

  setRiderScreen(x: number, y: number): void {
    this.riderX = x;
    this.riderY = y;
    this.fx?.setRider(x, y);
    this.hud?.setRider(x, y);
  }

  setLoading(p: number | null): void {
    if (p === null) {
      if (!this.loadShown) return;
      this.loadShown = false;
      this.lastLoad = -1;
      this.loadEl.classList.add('is-done');
      window.setTimeout(() => {
        if (!this.loadShown) this.loadEl.hidden = true;
      }, 360);
      return;
    }
    const v = Math.max(0, Math.min(1, p));
    if (!this.loadShown) {
      this.loadShown = true;
      this.loadEl.hidden = false;
      this.loadEl.classList.remove('is-done');
    }
    if (Math.abs(v - this.lastLoad) < 0.002) return;
    this.lastLoad = v;
    this.loadEl.style.transform = `scaleX(${v.toFixed(3)})`;
    this.loadEl.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  }
}
