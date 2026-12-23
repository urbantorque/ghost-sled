import type { AlbumModel, AlmanacModel, PauseRestart, SettingsModel, UIHandlers } from './contract';
import type { RideMode } from './almanac';
import { curly } from './words';
import { h, kbd, Layer, type Ctx } from './dom';
import { b9, closeTopSheet, coverSheets, ico9, openSheet, sheetFrame, topSheet } from './kit9';
import { howToBody } from './howto';
import { th2 } from './deck/howto';
import { SettingsPanel } from './settings';
import type { GarageAct, GarageView } from './garageview';
import type { GarageUI } from './garage';
import { tp } from './deck/pause';
import { tk } from './deck/keys';

// The pause card (Resume, the run's missions, Settings, Photo, Home), Settings, the books and the garage's layer.
// Round 9 (U4): the pause card, Settings and the books are sheets in the round's language (kit9.ts), each in a layer
// of its own here.
// Escape and Backspace close the top sheet (round 9, DECISIONS 392: ui.ts back() calls closeTop below), as the pad's
// B and each sheet's Close do. Until round 9 Escape was deliberately unbound because on CrazyGames it exits
// fullscreen; it still does there, as the browser takes it first, so in fullscreen a player presses it twice (and
// Backspace and B always work). The pause card is not a sheet: the game maps P to pause and resume.
// The garage is a place of its own (garage.ts over render/garagescene.ts); its layer is here. The round 6 garage, a sheet
// of tabs that only the UI harness still opened, went in DECISIONS 514.

/** A round 9 sheet's close says where it goes: Back (to the surface it was opened over) or Close. */
function closeWords(sheet: HTMLElement, back: boolean): void {
  const x = sheet.querySelector<HTMLElement>('.gs9-sheet-head [data-fk^="close-"]');
  const t = x?.querySelector('.gs9-b-t');
  const w = tp(back ? 'pause.back' : 'pause.close');
  if (!x || !t || t.textContent === w) return;
  t.textContent = w;
  x.querySelector('.gs9-i')?.replaceWith(ico9(back ? 'back' : 'close'));
}

// (Round 10, the load2 lane: the sled portraits' source and cache are in portraits.ts, so the game hands over its
// renderer without this file in the first script. The three calls are exported from here as before.)
export { forgetSeatedPortraits, prewarmSledPortraits, setSledPortraits, type SledPortraitSource } from './portraits';

export class Menus {
  readonly pause: Layer;
  readonly settings: Layer;
  /** Round 8: the Almanac and the Spirit Album, one sheet with a tab each (almanac.ts draws them). */
  readonly books: Layer;
  /** Round 9 (the shop lane): the garage as a place: its UI (garage.ts, loaded on demand) over the scene the app
   *  draws in the canvas. */
  readonly garage: Layer;
  private garageUi: GarageUI | null = null;
  private garageAct: ((a: GarageAct) => void) | null = null;
  private garageLoad: Promise<void> | null = null;
  private readonly booksSheet: HTMLElement;
  private readonly booksBody: HTMLElement;
  private booksTab: 'almanac' | 'album' = 'almanac';
  private lastAlmanac: AlmanacModel | null = null;
  private lastAlbum: AlbumModel | null = null;
  /** Round 9 (U4): the books' builders (books.ts), loaded when a book is first opened; an album page open over the
   *  contents, and its close. */
  private booksMod: Promise<typeof import('./books')> | null = null;
  private bookPage: (() => void) | null = null;
  /** The pause card, and its Settings (focus comes back to it when settings close over the card). */
  private readonly pauseCard: HTMLElement;
  private readonly pauseSettings: HTMLButtonElement;
  /** What the run is for, in one line under the word (hidden with nothing to say). */
  private readonly pauseGoal: HTMLElement;
  /** Round 11 (teach1, T4): the way into "How to ride" on the pause card and in Settings (hidden with nothing taught). */
  private readonly pauseHowTo: HTMLButtonElement;
  private readonly setHowTo: HTMLButtonElement;
  private readonly sheetPanel: SettingsPanel;
  private readonly resumeBtn: HTMLButtonElement;
  private readonly restartBtn: HTMLButtonElement;
  private readonly settingsSheet: HTMLElement;
  private returnFocus: HTMLElement | null = null;
  private readonly homeBtn: HTMLButtonElement;
  private homeArmed = 0;
  /** Last data the game gave us, so the title buttons can reopen a sheet without a round trip. */
  lastSettings: SettingsModel | null = null;

  constructor(
    parent: HTMLElement,
    private readonly ctx: Ctx,
    private readonly hd: UIHandlers,
  ) {
    // Pause (round 9, U4): one sheet at the reading edge (the bottom on a phone). The word set like the wordmark, what
    // the run is for in one line, Resume (the one primary, its key on it), then Settings,
    // Photo and Home, each with its word. The settings are one press away, not on the card.
    const pauseEl = h('div', 'gs9-layer gs9-pause-layer');
    // (The way back, in the keys' words and in the pad's: the UI root shows the one in use, .gs-pad-mode.)
    const keys = h('span', 'gs-kbd-only', h('span', 'gs-key-keys', kbd(tk('key.p'))), h('span', 'gs-key-pad', kbd(tk('key.start'), 'gs-pad-start')));
    keys.setAttribute('aria-hidden', 'true');
    this.resumeBtn = b9(ctx, 'primary', [tp('pause.resume'), keys], {
      icon: 'play',
      sound: 'confirm',
      fk: 'resume',
      onClick: () => {
        this.hidePause();
        hd.onPause(false);
      },
    });
    this.resumeBtn.setAttribute('aria-keyshortcuts', 'P');
    // Restart (the greenlight review): one press here, for the card was already asked for. R brings it up and R takes it.
    const again = h('span', 'gs-kbd-only gs-key-keys', kbd(tk('key.r')));
    again.setAttribute('aria-hidden', 'true');
    this.restartBtn = b9(ctx, 'secondary', [tp('pause.restart'), again], { icon: 'reset', sound: 'confirm', fk: 'p-restart', onClick: () => hd.onRestart?.() });
    this.restartBtn.setAttribute('aria-keyshortcuts', 'R');
    // Home throws the run away (no results, missions or rewards), so it is two taps like Buy: the first
    // arms it for a few seconds, the second quits.
    const home = b9(ctx, 'quiet', tp('pause.home'), {
      icon: 'back',
      sound: 'back',
      fk: 'p-home',
      cls: 'gs9-pause-home',
      onClick: () => {
        if (this.homeArmed) {
          this.disarmHome();
          this.hidePause();
          hd.onHome();
          return;
        }
        const label = home.querySelector('.gs9-b-t');
        if (label) label.textContent = tp('pause.quit');
        home.classList.add('is-armed');
        home.setAttribute('aria-label', tp('pause.quitAria'));
        this.homeArmed = window.setTimeout(() => this.disarmHome(), 3000);
      },
    });
    this.homeBtn = home;
    const title = h('h2', 'gs9-pause-h', tp('pause.title'));
    title.id = 'gs9-pause-t';
    title.tabIndex = -1;
    // Under the word, what the run is for.
    this.pauseGoal = h('p', 'gs9-pause-goal');
    this.pauseGoal.hidden = true;
    this.pauseSettings = b9(ctx, 'secondary', tp('pause.settings'), { icon: 'gear', fk: 'p-settings', onClick: () => (this.lastSettings ? this.showSettings(this.lastSettings) : undefined) });
    // Round 8 (the photo lane): photo mode holds the run where it stopped and hands the lens to the player.
    const photo = hd.onPhoto ? b9(ctx, 'secondary', tp('pause.photo'), { icon: 'camera', fk: 'p-photo', onClick: () => hd.onPhoto?.() }) : null;
    // (Round 11, teach1: "How to ride" beside Settings, so a card that wraps keeps Photo and Home together under them.)
    this.pauseHowTo = b9(ctx, 'secondary', th2('howto.open'), { icon: 'sled', fk: 'p-howto', onClick: () => this.openHowTo(this.pauseHowTo, this.pause.el, this.pauseCard) });
    this.pauseHowTo.hidden = true;
    const card = h('section', 'gs9-sheet is-fit gs9-pause', h('header', 'gs9-sheet-head', title), h('div', 'gs9-sheet-body', this.pauseGoal, h('div', 'gs9-pause-go', this.resumeBtn, this.restartBtn), h('div', 'gs9-pause-acts', this.pauseSettings, this.pauseHowTo, photo, home)));
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', title.id);
    this.pauseCard = card;
    pauseEl.append(card);
    this.pause = new Layer(pauseEl, 180);
    parent.append(pauseEl);

    // Settings (round 9, U4): a sheet from the logo's side (the bottom on a phone), as a room is: Close from the title's
    // door, Back over the pause card.
    this.sheetPanel = new SettingsPanel(ctx, hd);
    const sf = sheetFrame(ctx, { cls: 'gs9-settings', title: tp('pause.settings'), close: tp('pause.close'), closeIcon: 'close', fk: 'close-settings', onClose: () => this.closeSheet(this.settings) });
    // (Round 11, teach1: "How to ride" at the foot of Settings, once something has been taught.)
    this.setHowTo = b9(ctx, 'secondary', th2('howto.open'), { icon: 'sled', fk: 's-howto', onClick: () => this.openHowTo(this.setHowTo, this.settings.el, this.settingsSheet) });
    this.setHowTo.hidden = true;
    sf.body.append(this.sheetPanel.el, h('div', 'gs-ht-way-in', this.setHowTo));
    this.settingsSheet = sf.el;
    const setWrap = h('div', 'gs9-layer', sf.el);
    this.settings = new Layer(setWrap, 200);
    parent.append(setWrap);

    // The books (round 8; round 9, U4: a sheet over the Progress room, with Back, its builders loaded on demand).
    const bf = sheetFrame(ctx, { cls: 'gs9-books', title: '', close: tp('pause.back'), closeIcon: 'back', fk: 'close-books', onClose: () => this.closeSheet(this.books) });
    this.booksSheet = bf.el;
    this.booksBody = bf.body;
    const booksWrap = h('div', 'gs9-layer', bf.el);
    this.books = new Layer(booksWrap, 200);
    parent.append(booksWrap);

    // The garage's place (round 9): no scrim, the scene is the picture.
    const garageWrap = h('div', 'gs-gar-layer');
    this.garage = new Layer(garageWrap, 200);
    parent.append(garageWrap);
  }

  /** Round 9: opens the garage over its place, or shows it its new state (a purchase, a tier fitted). Its module loads
   *  on the first open. `act` hears every request the garage makes, its close included. */
  async showGarage(v: GarageView, act: (a: GarageAct) => void): Promise<void> {
    this.garageAct = act;
    if (!this.garageUi) {
      this.garageLoad ??= import('./garage').then((m) => {
        this.garageUi = new m.GarageUI(this.ctx, (a) => (a.kind === 'close' ? this.closeGarage() : this.garageAct?.(a)));
        this.garage.el.append(this.garageUi.el);
      });
      await this.garageLoad;
    }
    const ui = this.garageUi;
    if (!ui) return;
    if (this.garage.show()) this.rememberFocus();
    this.garage.el.parentElement?.classList.add('gs-garage-on');
    // (Inert lifted before it shows: over the results every other layer is inert, and the garage takes focus as it
    // shows; opened from Details, focus fell to the page.)
    this.onChange();
    ui.show(v);
  }

  /** Round 9: the purchase's line over the place ("Yours: the Pom Muffs"), for a couple of seconds. */
  garageMoment(text: string | null): void {
    this.garageUi?.moment(text);
  }

  /** Closes the garage (its Back, Escape, the pad's B) and tells the app, which puts the world back. */
  closeGarage(): void {
    if (!this.garage.open) return;
    const door = this.returnFocus?.dataset.fk;
    this.garage.hide();
    this.garage.el.parentElement?.classList.remove('gs-garage-on');
    this.garageUi?.reset();
    this.onChange();
    this.garageAct?.({ kind: 'close' });
    if (!this.anyOpen) this.restore();
    // (The app redraws the title as the garage closes: the door that opened it is found again by its data-fk.)
    if (door && !this.anyOpen && (document.activeElement === document.body || !document.activeElement)) {
      document.querySelector<HTMLElement>(`[data-fk="${CSS.escape(door)}"]`)?.focus({ preventScroll: true });
    }
  }

  /** True when the node is part of the pause overlay or one of the sheets. */
  contains(n: Node): boolean {
    return this.pause.el.contains(n) || this.settings.el.contains(n) || this.books.el.contains(n) || this.garage.el.contains(n);
  }

  get anyOpen(): boolean {
    return this.pause.open || this.settings.open || this.books.open || this.garage.open;
  }

  /** The pause card stands with no menu over it (its Settings, the books, the garage). */
  get pauseOnTop(): boolean {
    return this.pause.open && this.topEl === this.pause.el;
  }

  /** The open menu surface on top (settings over the books over the garage over pause), or null. */
  get topEl(): HTMLElement | null {
    if (this.settings.open) return this.settings.el;
    if (this.books.open) return this.books.el;
    if (this.garage.open) return this.garage.el;
    if (this.pause.open) return this.pause.el;
    return null;
  }

  /** Called after any open/close, so the UI can make everything underneath inert. */
  onChange: () => void = () => undefined;
  /** Round 12 (q5, qa's sixth fault): where focus goes as Settings closes with none to give back, opened by a mouse, a tap
   *  or a reader's click (ui.ts blurs the pressed door, so nothing was remembered): the screen's own (ui.ts gives the
   *  title's, title.ts focusDefault). It went to the page. */
  giveDefault: () => void = () => undefined;

  showPause(s: SettingsModel, goal: string | null = null, restart: PauseRestart = 'on'): void {
    this.lastSettings = { ...s };
    this.restartBtn.hidden = restart === 'off';
    this.pauseHowTo.hidden = !s.taught?.length;
    this.pauseGoal.textContent = goal ? curly(goal) : '';
    this.pauseGoal.hidden = !goal;
    if (this.pause.show()) {
      this.rememberFocus();
      (restart === 'first' ? this.restartBtn : this.resumeBtn).focus({ preventScroll: true });
    }
    this.onChange();
  }

  private disarmHome(): void {
    window.clearTimeout(this.homeArmed);
    this.homeArmed = 0;
    const label = this.homeBtn.querySelector('.gs9-b-t');
    if (label) label.textContent = tp('pause.home');
    this.homeBtn.classList.remove('is-armed');
    this.homeBtn.removeAttribute('aria-label');
  }

  hidePause(): void {
    if (!this.pause.open) return;
    this.disarmHome();
    // (Round 11, teach1: "How to ride" open over the card or its Settings goes with it.)
    while (topSheet()?.classList.contains('gs-howto')) closeTopSheet();
    // (Round 9, U4: settings opened over the card go with it: P resumes from under them too.)
    if (this.settings.open) {
      this.settings.hide();
      this.uncover();
    }
    this.pause.hide();
    // Lift inert from the surfaces underneath first, or the focus return below cannot land.
    this.onChange();
    this.restore();
  }

  showSettings(s: SettingsModel): void {
    this.lastSettings = { ...s };
    this.setHowTo.hidden = !s.taught?.length;
    this.sheetPanel.set(s);
    // (Over the pause card it is a step down from it: Back, and the card out of sight under it.)
    const over = this.pause.open;
    closeWords(this.settingsSheet, over);
    const fresh = this.settings.show();
    if (fresh && !over) this.rememberFocus();
    // (Inert lifted first: over the pause card every other layer is inert, and focus cannot land in one.)
    this.onChange();
    if (fresh) {
      this.pauseCard.classList.toggle('is-covered', over);
      coverSheets(true);
      this.settingsSheet.querySelector<HTMLElement>('.gs9-sheet-h')?.focus({ preventScroll: true });
    }
  }

  /** Closes the sheets (Settings, the books). Pause and results are closed by their own calls. */
  closeMenus(): void {
    const was = this.settings.open || this.books.open;
    if (this.garage.open) this.closeGarage();
    this.closeBookPage();
    this.settings.hide();
    this.books.hide();
    this.uncover();
    this.onChange();
    if (was && !this.pause.open) this.restore();
  }

  /** Round 9: closes the sheet on top (settings over the books over the garage), as its own Close does, for Escape,
   *  Backspace (ui.ts back) and the pad's B. False with none open: the pause card is not one. */
  closeTop(): boolean {
    // (Round 11, teach1: "How to ride" stands over the pause card or Settings as a sheet of its own: it goes first.)
    const t = topSheet();
    if (t && (this.pause.el.contains(t) || this.settings.el.contains(t))) {
      this.ctx.sound('back');
      return closeTopSheet();
    }
    // (The garage's place, the shop lane's layer, sits under settings and the books and over the round 6 sheet, as
    // topEl has it; its own close hands focus back to the door, silent as its Back and Escape are.)
    if (this.garage.open && !this.settings.open && !this.books.open) {
      this.closeGarage();
      return true;
    }
    const top = this.settings.open ? this.settings : this.books.open ? this.books : null;
    if (!top) return false;
    this.ctx.sound('back');
    // (Round 9, U4: an album page open over its contents goes first.)
    if (top === this.books && this.bookPage) {
      this.closeBookPage();
      return true;
    }
    this.closeSheet(top);
    return true;
  }

  /**
   * Round 11 (teach1, T4): "How to ride" over the pause card or Settings: a sheet of its own in the same layer, its Back
   * closing it (Escape, Backspace and the pad's B too), focus back on the button that opened it. Its rows are what this
   * save has been taught (SettingsModel.taught), in the words and glyphs they were taught in.
   */
  private openHowTo(from: HTMLElement, layer: HTMLElement, over: HTMLElement): void {
    const rows = this.lastSettings?.taught ?? [];
    // (Round 12, q1: and the charms held on the run, by name and what each does.)
    const charms = this.lastSettings?.charms ?? [];
    if ((!rows.length && !charms.length) || topSheet()?.classList.contains('gs-howto')) return;
    let shut = (): void => {};
    const v = sheetFrame(this.ctx, { cls: 'gs-howto', title: th2('howto.title'), close: tp('pause.back'), closeIcon: 'back', fk: 'close-howto', onClose: () => shut() });
    v.body.append(howToBody(rows, charms));
    layer.append(v.el);
    over.classList.add('is-covered');
    shut = openSheet(v.el, from, [over], () => {
      v.el.remove();
      over.classList.remove('is-covered');
    });
  }

  private closeSheet(l: Layer): void {
    if (l === this.books) this.closeBookPage();
    const none = l === this.settings && this.returnFocus === null;
    l.hide();
    this.uncover();
    this.onChange();
    // (Settings over the pause card give focus back to its Settings.)
    if (l === this.settings && this.pause.open) this.pauseSettings.focus({ preventScroll: true });
    else if (!this.settings.open && !this.books.open) {
      this.restore();
      if (none) this.giveDefault();
    }
  }

  /** Round 9 (U4): what a sheet of this file put out of sight comes back as it closes (the pause card under settings, a
   *  room under the books or settings). */
  private uncover(): void {
    if (!this.settings.open) this.pauseCard.classList.remove('is-covered');
    if (!this.settings.open && !this.books.open) coverSheets(false);
  }

  /** The Almanac (round 8; round 9, U4: this month's chapter and the fifty ranks as rows), opened at the rank the bar
   *  fills toward. */
  showAlmanac(m: AlmanacModel): void {
    this.lastAlmanac = m;
    this.booksTab = 'almanac';
    this.renderBooks();
  }

  /** The Spirit Album (round 8; round 9, U4: its contents, a page a row; a page opens over them). */
  showAlbum(m: AlbumModel): void {
    this.lastAlbum = m;
    this.booksTab = 'album';
    this.renderBooks();
  }

  /** Round 9 (U4): one book at a time, each from its own button in the Progress room (the round 8 sheet had a tab for
   *  each). Its builders load on the first open; a book already up takes its new model in place. */
  private renderBooks(): void {
    void (this.booksMod ??= import('./books')).then((bk) => {
      const tab = this.booksTab;
      const a = this.lastAlmanac;
      const al = this.lastAlbum;
      const name = tab === 'almanac' ? bk.tb('books.almanac.title') : bk.tb('books.album.title');
      const head = this.booksSheet.querySelector<HTMLElement>('.gs9-sheet-h');
      if (head) head.textContent = name;
      this.booksSheet.setAttribute('aria-label', name);
      this.closeBookPage();
      // (The modes lane: an opened rank's Ride, for a mirror, the Long Night or the Trial.)
      const ride = this.hd.onRideMode ? (mode: RideMode) => this.hd.onRideMode?.(mode) : undefined;
      const body = tab === 'almanac' && a ? bk.almanacBody(a, this.ctx, ride) : tab === 'album' && al ? bk.albumContents(al, this.ctx, (id, from) => this.openBookPage(bk, id, from)) : h('div');
      this.booksBody.replaceChildren(body);
      const fresh = this.books.show();
      if (fresh) this.rememberFocus();
      this.onChange();
      if (fresh) {
        coverSheets(true);
        head?.focus({ preventScroll: true });
      }
      // The Almanac opens at the rank being filled toward (a third of the way down); the Album at its top.
      const next = tab === 'almanac' ? body.querySelector<HTMLElement>('[data-next]') : null;
      const sc = this.booksBody;
      sc.scrollTop = 0;
      if (next) sc.scrollTop = Math.max(0, next.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 3);
    });
  }

  /** An album page over the contents: its own sheet with Back, focus back on its row as it closes. */
  private openBookPage(bk: typeof import('./books'), id: string, from: HTMLElement): void {
    const sec = this.lastAlbum?.sections.find((s) => s.id === id);
    if (!sec || this.bookPage) return;
    let shut = (): void => {};
    const v = sheetFrame(this.ctx, { cls: 'gs9-books is-page', title: sec.name, close: bk.tb('books.album.back'), closeIcon: 'back', fk: 'close-page', onClose: () => shut() });
    v.el.querySelector('.gs9-sheet-h')?.setAttribute('translate', 'no');
    v.body.append(bk.albumPage(sec, this.lastAlbum?.reach));
    this.books.el.append(v.el);
    this.booksSheet.classList.add('is-covered');
    shut = openSheet(v.el, from, [this.booksSheet], () => {
      v.el.remove();
      this.booksSheet.classList.remove('is-covered');
      this.bookPage = null;
    });
    this.bookPage = shut;
  }

  private closeBookPage(): void {
    const p = this.bookPage;
    this.bookPage = null;
    p?.();
  }

  private rememberFocus(): void {
    if (this.returnFocus) return;
    const a = document.activeElement;
    this.returnFocus = a instanceof HTMLElement && a !== document.body ? a : null;
  }

  private restore(): void {
    const r = this.returnFocus;
    this.returnFocus = null;
    if (!r || this.anyOpen) return;
    // (Round 9, U4: a room drawn again while the books were open has the same control under the same focus key.)
    const fk = r.dataset.fk;
    const to = r.isConnected ? r : fk ? Array.from(document.querySelectorAll<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`)).find((e) => !e.closest('[inert], [hidden]')) : null;
    to?.focus({ preventScroll: true });
  }
}
