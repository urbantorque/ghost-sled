import './garage.css';
import { btn, h, type Ctx, type Kid } from './dom';
import { icon } from './icons';
import { b9 } from './kit9';
import { curly } from './words';
import { tg } from './deck/garage';
import { paintById } from '../game/paints';
import { hatArt, paintArt, scarfArt, soundArt } from './garageart';
import { trailArt } from './trailart';
import { sledPicture } from './sledpic';
import { clock } from '../game/standing';
import type { GarageAct, GarageItemView, GaragePieceShelf, GarageSledView, GarageShelfKey, GarageView } from './garageview';

// The garage (round 9 made it a place, render/garagescene.ts; DECISIONS 514 made the place the page): the sled and its
// rider fill the screen, and what a player reads or presses stands at the edges, where the title has it. Back and the
// gifts at the top; the piece's name, its line and its need at the foot on the left; the one button at the foot on the
// right; and under them a tray, the shelves as words and the shelf as a row of pictures. The panel down the left side
// that stood here covered a third of the sled, and gave its half to words.
//
// It is a garage of sleds (DECISIONS 519): the first shelf is the six of them, each with what it does in a sentence and
// your best time with it on the mountain you have picked, and the ones not yours say who to beat for them. A sled is
// never sold. Three short shelves sell what shows from behind: hats, scarves, trails. What a rider holds of the pieces
// no longer sold (paints, sounds, ornaments, the rest of the scarves) is under Old Things, there only for who has some.
//
// One button, whatever is picked: Ride It, Wear It, Buy or Confirm. Where there is nothing to press, a line says why.
// Buying is two taps, as everywhere in the game (Buy arms, Confirm spends; DECISIONS 262).
//
// A press on a picture puts the piece on the rider at once and turns the camera to it: everything is tried on before it
// is bought. A drag on the scene turns the stand.
//
// Keyboard, pad and touch reach everything: the shelves are a tablist, the pictures a row the arrows move along (one
// stop for Tab), Escape and the pad's B close it (ui.ts back, the back button's data-fk), and focus returns to the door
// that opened it (menus.ts). Reduced motion: no slide, and the place's camera and stand cut. Loaded on demand with the
// place, never in the first download. Every word from the deck (deck/garage.ts).

/** A tab: the sleds, a shelf that sells, or the pieces no longer sold. */
type Tab = 'sled' | GarageShelfKey | 'old';

const LABEL: Record<Tab, string> = {
  sled: tg('garage.shelf.sled'),
  hat: tg('garage.shelf.hat'),
  scarf: tg('garage.shelf.scarf'),
  trail: tg('garage.shelf.trail'),
  old: tg('garage.shelf.old'),
};

/** A piece's own key: Old Things holds pieces of every shelf. */
const keyOf = (it: Pick<GarageItemView, 'shelf' | 'id'>): string => `${it.shelf}:${it.id}`;

/** The children worth appending (a null is a part left out). */
const kids = (...xs: Kid[]): Array<Node | string> => xs.filter((x): x is Node | string => x !== null && x !== undefined && x !== false);

/** A piece's or a sled's name: never translated (the game's names, as U4 marks them). */
const noTr = <T extends HTMLElement>(el: T): T => {
  el.setAttribute('translate', 'no');
  return el;
};

/** What the foot of the screen says and does for the piece picked. */
interface Foot {
  name: string;
  line: string;
  /** Under the line: a sled's best time here, or who to beat for it. */
  need?: HTMLElement | null;
  /** A second thing to press: watch the sled's move. */
  also?: HTMLElement | null;
  /** The one button, or the line that stands in its place. */
  go: HTMLElement | null;
}

export class GarageUI {
  readonly el: HTMLElement;
  private view: GarageView | null = null;
  private tab: Tab = 'sled';
  /** The piece each shelf has picked (a sled's id, a piece's shelf and id). */
  private pick: Partial<Record<Tab, string>> = {};
  private armed = '';
  private armTimer = 0;
  /** What the foot last showed: a new piece's words arrive, the same piece's only change. */
  private shown = '';
  private readonly ui: HTMLElement;
  private readonly heading: HTMLElement;
  private readonly wallet: HTMLElement;
  private readonly words: HTMLElement;
  private readonly go: HTMLElement;
  private readonly tabs: HTMLElement;
  private readonly strip: HTMLElement;
  private readonly tray: HTMLElement;
  private readonly live: HTMLElement;

  constructor(
    private readonly ctx: Ctx,
    private readonly act: (a: GarageAct) => void,
  ) {
    const back = btn(ctx, { cls: 'gs-gar-back', icon: 'back', iconCls: 'gs9-i', aria: tg('garage.close'), fk: 'close-garage', sound: 'back', onClick: () => this.act({ kind: 'close' }) });
    this.heading = h('h2', 'gs-gar-title', tg('garage.title'));
    this.heading.id = 'gs-gar-title';
    this.heading.tabIndex = -1;
    this.wallet = h('p', 'gs-gar-wallet');
    const head = h('header', 'gs-gar-head', back, this.heading, this.wallet);
    this.words = h('section', 'gs-gar-words');
    this.words.id = 'gs-gar-panel';
    this.words.setAttribute('role', 'tabpanel');
    this.go = h('div', 'gs-gar-go');
    this.tabs = h('div', 'gs-gar-tabs');
    this.tabs.setAttribute('role', 'tablist');
    this.tabs.setAttribute('aria-label', tg('garage.tabs'));
    this.tabs.addEventListener('keydown', (e) => this.tabKeys(e));
    this.strip = h('div', 'gs-gar-strip');
    this.strip.setAttribute('role', 'group');
    this.strip.setAttribute('aria-label', tg('garage.strip'));
    this.strip.addEventListener('keydown', (e) => this.stripKeys(e));
    this.strip.addEventListener('scroll', () => this.edges(), { passive: true });
    // (A mouse's wheel moves the row along: it has no other way sideways.)
    this.strip.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || this.strip.scrollWidth <= this.strip.clientWidth) return;
        e.preventDefault();
        this.strip.scrollLeft += e.deltaY;
      },
      { passive: false },
    );
    this.tray = h('div', 'gs-gar-tray', this.tabs, h('div', 'gs-gar-shelf', this.strip, this.more(-1), this.more(1)));
    this.live = h('p', 'gs9-sr');
    this.live.setAttribute('aria-live', 'polite');
    // (The words, the tray, then the one button: Tab goes from the tile picked to what it does. garage.css places them.)
    this.ui = h('section', 'gs-gar-ui', head, this.words, this.tray, this.go, this.live);
    this.ui.setAttribute('role', 'dialog');
    this.ui.setAttribute('aria-modal', 'true');
    this.ui.setAttribute('aria-labelledby', this.heading.id);
    this.el = h('div', 'gs-gar', this.stage(), this.ui);
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.act({ kind: 'close' });
      }
    });
  }

  /** The scene's own part of the screen: a drag across it turns the stand, a finger's or a mouse's. */
  private stage(): HTMLElement {
    const s = h('div', 'gs-gar-stage');
    let x = 0;
    let on = -1;
    s.addEventListener('pointerdown', (e) => {
      if (on !== -1 || e.button !== 0) return;
      on = e.pointerId;
      x = e.clientX;
      s.setPointerCapture(e.pointerId);
      s.classList.add('is-turning');
      this.act({ kind: 'turn', by: 0, held: true });
    });
    s.addEventListener('pointermove', (e) => {
      if (e.pointerId !== on) return;
      // (Half a turn for the width of a phone, or 600 px of a desk.)
      this.act({ kind: 'turn', by: ((e.clientX - x) / Math.min(600, s.clientWidth || 600)) * Math.PI, held: true });
      x = e.clientX;
    });
    const end = (e: PointerEvent): void => {
      if (e.pointerId !== on) return;
      on = -1;
      s.classList.remove('is-turning');
      this.act({ kind: 'turn', by: 0, held: false });
    };
    s.addEventListener('pointerup', end);
    s.addEventListener('pointercancel', end);
    return s;
  }

  /** An arrow at an end of the row while there is more past it: a mouse's way along (the row itself scrolls, and the
   *  arrow keys walk it, so nothing else needs these). */
  private more(d: 1 | -1): HTMLElement {
    const b = h('button', `gs-gar-more ${d < 0 ? 'is-prev' : 'is-next'}`, icon(d < 0 ? 'chevL' : 'chevR'));
    b.type = 'button';
    b.tabIndex = -1;
    b.setAttribute('aria-hidden', 'true');
    b.addEventListener('click', () => this.strip.scrollBy({ left: d * this.strip.clientWidth * 0.8, behavior: 'smooth' }));
    return b;
  }

  private edges(): void {
    const s = this.strip;
    this.tray.classList.toggle('has-prev', s.scrollLeft > 4);
    this.tray.classList.toggle('has-next', s.scrollLeft + s.clientWidth < s.scrollWidth - 4);
  }

  /** Forgets the last open's state (the next opens at the worn sled). */
  reset(): void {
    this.view = null;
    this.pick = {};
    this.tab = 'sled';
    this.shown = '';
    this.disarm();
    this.moment(null);
  }

  private momentEl: HTMLElement | null = null;
  private momentTimer = 0;

  /** The purchase's one line over the place ("Yours: the Pom Muffs"), for a couple of seconds; null clears it. */
  moment(text: string | null): void {
    window.clearTimeout(this.momentTimer);
    this.momentEl?.remove();
    this.momentEl = null;
    if (!text) return;
    const [lead, name] = text.split('|');
    this.momentEl = h('p', 'gs-gar-moment', curly(lead), name ? h('b', '', curly(name)) : null);
    this.momentEl.setAttribute('role', 'status');
    this.el.append(this.momentEl);
    this.momentTimer = window.setTimeout(() => this.moment(null), 2600);
  }

  /** Shows the garage's state; a refresh keeps the shelf and the piece picked (focus kept by data-fk). */
  show(v: GarageView): void {
    const first = this.view === null;
    this.view = v;
    if (first && v.focus) {
      this.tab = v.focus.shelf;
      this.pick[v.focus.shelf] = v.focus.shelf === 'sled' ? v.focus.id : `${v.focus.shelf}:${v.focus.id}`;
    }
    this.wallet.replaceChildren(icon('gift'), h('b', '', v.wallet.toLocaleString('en-US')), h('span', 'gs9-sr', tg('garage.wallet', { n: v.wallet })));
    const held = document.activeElement instanceof HTMLElement && this.el.contains(document.activeElement) ? document.activeElement : null;
    const fk = held?.dataset.fk;
    const was = this.strip.scrollLeft;
    this.render();
    this.strip.scrollLeft = was;
    // (The button a purchase was made with may have gone, nothing left to press: the piece's own picture takes focus.)
    if (fk) (this.el.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`) ?? this.picked())?.focus({ preventScroll: true });
    if (first) {
      this.tryPicked();
      // (As every sheet: focus lands on its words, not on Back.)
      this.heading.focus({ preventScroll: true });
      this.toPicked();
    }
    this.edges();
  }

  private picked(): HTMLElement | null {
    return this.strip.querySelector<HTMLElement>('[aria-pressed="true"]');
  }

  /** Brings the picked picture into the row's sight (the row only, never the page). */
  private toPicked(): void {
    const p = this.picked();
    if (!p) return;
    const s = this.strip;
    const l = p.offsetLeft - s.offsetLeft;
    if (l < s.scrollLeft + 24) s.scrollLeft = Math.max(0, l - 64);
    else if (l + p.offsetWidth > s.scrollLeft + s.clientWidth - 24) s.scrollLeft = l + p.offsetWidth - s.clientWidth + 64;
    this.edges();
  }

  /** The tabs there are: Old Things only for a rider who holds some. */
  private tabList(v: GarageView): Tab[] {
    return ['sled', 'hat', 'scarf', 'trail', ...(v.old.length > 0 ? (['old'] as const) : [])];
  }

  private render(): void {
    const v = this.view;
    if (!v) return;
    const list = this.tabList(v);
    if (!list.includes(this.tab)) this.tab = 'sled';
    this.renderTabs(list);
    this.words.setAttribute('aria-labelledby', `gs-gar-tab-${this.tab}`);
    let tiles: HTMLElement[];
    let foot: Foot | null;
    if (this.tab === 'sled') {
      const s = this.sledPicked(v);
      tiles = v.sleds.map((x) => this.sledTile(x, x === s));
      foot = s ? this.sledFoot(s, v.on) : null;
    } else {
      const list = this.items(v, this.tab);
      const it = this.itemPicked(list, this.tab);
      tiles = list.map((x) => this.pieceTile(x, x === it));
      foot = it ? this.pieceFoot(it, v.wallet) : null;
    }
    // (The gifts are said where they are spent.)
    this.wallet.classList.toggle('is-off', this.tab === 'sled' || this.tab === 'old');
    this.strip.className = `gs-gar-strip is-${this.tab}`;
    this.strip.replaceChildren(...tiles);
    const at = `${this.tab}:${foot?.name ?? ''}`;
    this.words.classList.toggle('is-new', at !== this.shown);
    if (at !== this.shown) {
      // (The arrival plays again for each piece: the class goes, the box is measured, the class comes back.)
      this.words.classList.remove('is-new');
      void this.words.offsetWidth;
      this.words.classList.add('is-new');
    }
    this.shown = at;
    this.words.replaceChildren(
      ...kids(
        foot && noTr(h('h3', 'gs-gar-name', curly(foot.name))),
        foot && h('p', 'gs-gar-line', curly(foot.line)),
        foot && (foot.need || foot.also) ? h('div', 'gs-gar-more-row', foot.also ?? null, foot.need ?? null) : null,
      ),
    );
    this.go.replaceChildren(...kids(foot?.go ?? null));
  }

  private renderTabs(list: readonly Tab[]): void {
    this.tabs.replaceChildren(
      ...list.map((key) => {
        const on = key === this.tab;
        const b = btn(this.ctx, { cls: `gs-gar-tab${on ? ' is-on' : ''}`, label: LABEL[key], fk: `g-tab-${key}`, onClick: () => this.setTab(key) });
        b.setAttribute('role', 'tab');
        b.id = `gs-gar-tab-${key}`;
        b.setAttribute('aria-selected', String(on));
        b.setAttribute('aria-controls', 'gs-gar-panel');
        b.tabIndex = on ? 0 : -1;
        return b;
      }),
    );
  }

  private tabKeys(e: KeyboardEvent): void {
    const v = this.view;
    if (!v) return;
    const list = this.tabList(v);
    const i = list.indexOf(this.tab);
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : d ? (i + d + list.length) % list.length : -1;
    if (to < 0) return;
    e.preventDefault();
    this.setTab(list[to]);
    this.tabs.querySelector<HTMLElement>(`[data-fk="g-tab-${list[to]}"]`)?.focus({ preventScroll: true });
  }

  private setTab(k: Tab): void {
    this.tab = k;
    this.disarm();
    this.render();
    this.strip.scrollLeft = 0;
    this.toPicked();
    const on = this.tabs.querySelector<HTMLElement>('.is-on');
    if (on) this.tabs.scrollLeft = on.offsetLeft - this.tabs.offsetLeft - (this.tabs.clientWidth - on.offsetWidth) / 2;
    this.tryPicked();
  }

  /** The arrows walk the row, and each step tries the piece on: one stop for Tab, however long the shelf. */
  private stripKeys(e: KeyboardEvent): void {
    const all = Array.from(this.strip.querySelectorAll<HTMLElement>('button'));
    const i = all.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -2;
    if (to === -2) return;
    e.preventDefault();
    const next = all[to];
    const fk = next?.dataset.fk;
    if (!next || !fk) return;
    next.click();
    this.strip.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  }

  /** The picked piece of the shelf (the worn one by default), tried on in the place. */
  private tryPicked(): void {
    const v = this.view;
    if (!v) return;
    if (this.tab === 'sled') {
      const s = this.sledPicked(v);
      if (s) this.act({ kind: 'try', shelf: 'sled', id: String(s.id) });
      return;
    }
    const it = this.itemPicked(this.items(v, this.tab), this.tab);
    if (it) this.tryOn(it, v);
  }

  /** Puts a piece on. An ornament stands on the post of the sled you ride: another one tried before it may have none. */
  private tryOn(it: GarageItemView, v: GarageView): void {
    const own = it.shelf === 'ornament' ? v.sleds.find((s) => s.state === 'on') : null;
    if (own) this.act({ kind: 'try', shelf: 'sled', id: String(own.id) });
    this.act({ kind: 'try', shelf: it.shelf, id: it.id });
  }

  private items(v: GarageView, k: Exclude<Tab, 'sled'>): GarageItemView[] {
    return k === 'old' ? v.old : v.shelves[k];
  }

  private sledPicked(v: GarageView): GarageSledView | undefined {
    const id = this.pick.sled;
    return v.sleds.find((s) => String(s.id) === id) ?? v.sleds.find((s) => s.state === 'on') ?? v.sleds[0];
  }

  private itemPicked(list: readonly GarageItemView[], k: Tab): GarageItemView | undefined {
    return list.find((i) => keyOf(i) === this.pick[k]) ?? list.find((i) => i.state === 'on') ?? list[0];
  }

  private disarm(): void {
    window.clearTimeout(this.armTimer);
    this.armed = '';
  }

  // ---------------------------------------------------------------- the one button

  /** A purchase, its price beside it. The first press arms it (Confirm), the second spends; the arm
   *  lapses after a few seconds. */
  private spend(key: string, verb: string, price: number, go: () => void): HTMLElement {
    const armed = this.armed === key;
    return b9(this.ctx, 'primary', [armed ? tg('garage.go.confirm') : verb, h('span', 'gs-gar-price', icon('gift'), price.toLocaleString('en-US'))], {
      fk: 'g-act',
      cls: `gs-gar-act${armed ? ' is-armed' : ''}`,
      aria: tg('garage.go.for', { verb: armed ? tg('garage.go.confirm') : verb, n: price }),
      sound: armed ? 'confirm' : 'tap',
      onClick: () => {
        if (this.armed === key) {
          this.disarm();
          go();
          return;
        }
        this.disarm();
        this.armed = key;
        this.armTimer = window.setTimeout(() => {
          this.armed = '';
          this.redraw();
        }, 4000);
        this.redraw();
      },
    });
  }

  /** Draws the same state again, its row where it was and its focus kept. */
  private redraw(): void {
    if (this.view) this.show(this.view);
  }

  private use(verb: string, go: () => void): HTMLElement {
    return b9(this.ctx, 'primary', verb, { fk: 'g-act', cls: 'gs-gar-act', sound: 'confirm', onClick: go });
  }

  /** Where nothing can be pressed: a glyph and why. */
  private status(glyph: 'check' | 'lock', text: string): HTMLElement {
    return h('p', `gs-gar-state is-${glyph}`, icon(glyph), text);
  }

  /** Short of gifts: the price, and how many more. */
  private short(price: number, wallet: number): HTMLElement {
    return h('p', 'gs-gar-state is-short', h('span', 'gs-gar-price', icon('gift'), price.toLocaleString('en-US')), tg('garage.more', { n: Math.max(0, price - wallet) }));
  }

  // ---------------------------------------------------------------- what is picked

  private pieceFoot(it: GarageItemView, wallet: number): Foot {
    const worn = it.shelf === 'hat' || it.shelf === 'scarf';
    const go =
      it.state === 'on'
        ? this.tab === 'old'
          ? this.use(tg('garage.go.off'), () => this.act({ kind: 'off', shelf: it.shelf }))
          : this.status('check', tg(worn ? 'garage.wearing' : 'garage.onSled'))
        : it.state === 'owned'
          ? this.use(tg(worn ? 'garage.wear' : 'garage.go.use'), () => this.act({ kind: 'wear', shelf: it.shelf, id: it.id }))
          : it.state === 'buy'
            ? this.spend(keyOf(it), tg('garage.go.buy'), it.price, () => this.act({ kind: 'buy', shelf: it.shelf as GarageShelfKey, id: it.id }))
            : this.short(it.price, wallet);
    return { name: it.name, line: it.blurb, go };
  }

  private sledFoot(s: GarageSledView, on: string): Foot {
    const need =
      s.state === 'locked'
        ? null
        : s.best === null
          ? h('p', 'gs-gar-need', curly(tg('garage.noTime', { mountain: on })))
          : h('p', 'gs-gar-need', h('b', 'gs-gar-time', clock(s.best)), curly(tg('garage.bestOn', { mountain: on })));
    const go =
      s.state === 'owned'
        ? this.use(tg('garage.go.ride'), () => this.act({ kind: 'ride', sled: s.id }))
        : s.state === 'on'
          ? this.status('check', tg('garage.yourSled'))
          : this.status('lock', curly(s.from ? tg('garage.beat', { rider: s.from.rider, mountain: s.from.on }) : tg('garage.state.locked')));
    return {
      name: s.name,
      line: s.does,
      need,
      also: b9(this.ctx, 'secondary', tg('garage.watch'), { icon: 'play', fk: 'g-watch', cls: 'gs-gar-also', aria: tg('garage.watchMove', { name: s.move }), onClick: () => this.act({ kind: 'watch', sled: s.id }) }),
      go,
    };
  }

  // ---------------------------------------------------------------- the row of pictures

  /** A tile's picture (DECISIONS 504: the garage shows its pieces, it listed them in words): a sled's own portrait,
   *  drawn by the game; a look's drawing, made from the numbers the game builds the piece from. An ornament has no
   *  drawing: its name stands there, and the place shows it. */
  private picture(k: GaragePieceShelf, p: { id: string; name: string }): HTMLElement {
    const pic = h('span', `gs-gar-pic is-${k}`);
    pic.setAttribute('aria-hidden', 'true');
    if (k === 'sled') pic.append(sledPicture(Number(p.id)));
    else if (k === 'ornament') pic.append(noTr(h('span', 'gs-gar-pic-word', curly(p.name))));
    else pic.innerHTML = k === 'hat' ? hatArt(p.id) : k === 'scarf' ? scarfArt(p.id) : k === 'trail' ? trailArt(p.id) : k === 'finish' ? paintArt(paintById(p.id).hex) : soundArt(p.id);
    return pic;
  }

  /** A sled: its portrait over your best time with it, or whose it is until you beat them (by first name: the tile has room for one). */
  private sledTile(s: GarageSledView, on: boolean): HTMLElement {
    const word = s.state === 'locked' ? (s.from?.rider.split(' ')[0] ?? tg('garage.state.locked')) : s.best === null ? tg('garage.tile.noTime') : clock(s.best);
    const said = s.state === 'locked' ? (s.from ? tg('garage.beat', { rider: s.from.rider, mountain: s.from.on }) : word) : s.state === 'on' ? `${tg('garage.yourSled')}, ${word}` : word;
    const glyph = s.state === 'locked' ? icon('lock') : s.state === 'on' ? icon('check') : null;
    return this.cell('sled', String(s.id), `is-${s.state}`, on, `${curly(s.name)}, ${curly(said)}`, this.picture('sled', { id: String(s.id), name: s.name }), h('span', 'gs-gar-tile-state', glyph, word), () => {
      this.act({ kind: 'try', shelf: 'sled', id: String(s.id) });
      this.live.textContent = tg('garage.tried', { name: curly(s.name) });
    });
  }

  private pieceTile(p: GarageItemView, on: boolean): HTMLElement {
    const priced = p.state === 'buy' || p.state === 'short';
    const word = priced ? p.price.toLocaleString('en-US') : p.state === 'on' ? tg('garage.tile.on') : tg('garage.state.owned');
    const glyph = priced ? icon('gift') : p.state === 'on' ? icon('check') : null;
    const said = priced ? tg('garage.gifts', { n: p.price }) : word;
    return this.cell(this.tab, keyOf(p), `is-${p.state}`, on, `${curly(p.name)}, ${said}`, this.picture(p.shelf, p), h('span', 'gs-gar-tile-state', glyph, word), () => {
      if (this.view) this.tryOn(p, this.view);
      this.live.textContent = tg('garage.tried', { name: curly(p.name) });
    });
  }

  private cell(k: Tab, id: string, cls: string, on: boolean, aria: string, pic: HTMLElement, state: HTMLElement, then: () => void): HTMLElement {
    const b = btn(this.ctx, {
      // (The picked tile is is-picked: is-on is the state of a piece worn, and the two read as one.)
      cls: `gs-gar-tile${on ? ' is-picked' : ''} ${cls}`,
      fk: `g-tile-${k}-${id}`,
      aria,
      onClick: () => {
        this.pick[k] = id;
        this.disarm();
        this.redraw();
        this.toPicked();
        then();
      },
    });
    b.append(pic, state);
    b.setAttribute('aria-pressed', String(on));
    // (One stop for Tab: the picked one. The arrows walk the row, and the pad reads data-rove, padnav.ts.)
    b.tabIndex = on ? 0 : -1;
    b.dataset.rove = '';
    return b;
  }
}
