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
import type { LanternTownView } from './contract';
import type { GarageAct, GarageItemView, GaragePieceShelf, GarageSledView, GarageTierView, GarageView } from './garageview';

// The garage (round 9 made it a place, render/garagescene.ts; DECISIONS 514 made the place the page): the sled and its
// rider fill the screen, and what a player reads or presses stands at the edges, where the title has it. Back and the
// gifts at the top; the piece's name, its line and its need at the foot on the left; the one button at the foot on the
// right; and under them a tray, the shelves as words and the shelf as a row of pictures. The panel down the left side
// that stood here covered a third of the sled, and gave its half to words.
//
// One button, whatever is picked: Buy, Confirm, Wear It, Ride It, Fit (the next part of the sled that is yours) or
// Light (a town's next lamp). Where there is nothing to press, a line says why. Buying is two taps, as everywhere in
// the game (Buy arms, Confirm spends; DECISIONS 262).
//
// A press on a picture puts the piece on the rider at once and turns the camera to it: everything is tried on before it
// is bought. A drag on the scene turns the stand. The towns' lamps and the post's ornaments are shelves like the rest.
//
// Keyboard, pad and touch reach everything: the shelves are a tablist, the pictures a row the arrows move along (one
// stop for Tab), Escape and the pad's B close it (ui.ts back, the back button's data-fk), and focus returns to the door
// that opened it (menus.ts). Reduced motion: no slide, and the place's camera and stand cut. Loaded on demand with the
// place, never in the first download. Every word from the deck (deck/garage.ts).

/** A tab: a shelf, the ornaments of the lamp post (once the worn sled has one), or the towns' lamps. */
type Tab = GaragePieceShelf | 'lamps';

const LABEL: Record<Tab, string> = {
  sled: tg('garage.shelf.sled'),
  hat: tg('garage.shelf.hat'),
  scarf: tg('garage.shelf.scarf'),
  trail: tg('garage.shelf.trail'),
  finish: tg('garage.shelf.finish'),
  sound: tg('garage.shelf.sound'),
  ornament: tg('garage.shelf.ornament'),
  lamps: tg('garage.shelf.lamps'),
};

/** The children worth appending (a null is a part left out). */
const kids = (...xs: Kid[]): Array<Node | string> => xs.filter((x): x is Node | string => x !== null && x !== undefined && x !== false);

/** A piece's, a sled's or a town's name: never translated (the game's names, as U4 marks them). */
const noTr = <T extends HTMLElement>(el: T): T => {
  el.setAttribute('translate', 'no');
  return el;
};

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** What the foot of the screen says and does for the piece picked. */
interface Foot {
  name: string;
  line: string;
  /** Under the line: where the piece comes from, or a sled's parts. */
  need?: HTMLElement | null;
  /** A second thing to press: hear the sound, watch the sled's move. */
  also?: HTMLElement | null;
  /** The one button, or the line that stands in its place. */
  go: HTMLElement | null;
}

export class GarageUI {
  readonly el: HTMLElement;
  private view: GarageView | null = null;
  private tab: Tab = 'sled';
  /** The piece each shelf has picked (a sled's id, a town's mountain). */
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
      this.pick[v.focus.shelf] = v.focus.id;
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

  /** The tabs there are: the ornaments only once the worn sled has its post. */
  private tabList(v: GarageView): Tab[] {
    const post = v.sleds.some((s) => s.state === 'on' && s.tiers[3]?.state === 'fitted');
    return ['sled', 'hat', 'scarf', 'trail', 'finish', 'sound', ...(post ? (['ornament'] as const) : []), ...(v.lanterns.length > 0 ? (['lamps'] as const) : [])];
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
    if (this.tab === 'lamps') {
      const t = this.townPicked(v);
      tiles = v.lanterns.map((x) => this.town(x, x === t));
      foot = t ? this.townFoot(t, v.wallet) : null;
    } else if (this.tab === 'sled') {
      const s = this.sledPicked(v);
      tiles = v.sleds.map((x) => this.tile('sled', { ...x, id: String(x.id) }, x === s));
      foot = s ? this.sledFoot(s, v.wallet) : null;
    } else {
      const k = this.tab;
      const it = this.itemPicked(v, k);
      tiles = this.items(v, k).map((x) => this.tile(k, x, x === it));
      foot = it ? this.pieceFoot(k, it, v.wallet) : null;
    }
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
    if (this.tab === 'lamps') {
      this.act({ kind: 'rafters', on: true });
      return;
    }
    if (this.tab === 'sled') {
      const s = this.sledPicked(v);
      if (s) this.act({ kind: 'try', shelf: 'sled', id: String(s.id) });
      return;
    }
    if (this.tab === 'ornament') {
      // (The ornament stands on the worn sled's post: another sled tried on before it has none.)
      const own = v.sleds.find((s) => s.state === 'on');
      if (own) this.act({ kind: 'try', shelf: 'sled', id: String(own.id) });
    }
    const it = this.itemPicked(v, this.tab);
    if (it) this.act({ kind: 'try', shelf: this.tab, id: it.id });
  }

  private items(v: GarageView, k: Exclude<GaragePieceShelf, 'sled'>): GarageItemView[] {
    return k === 'ornament' ? v.ornaments : v.shelves[k];
  }

  private sledPicked(v: GarageView): GarageSledView | undefined {
    const id = this.pick.sled;
    return v.sleds.find((s) => String(s.id) === id) ?? v.sleds.find((s) => s.state === 'on') ?? v.sleds[0];
  }

  private itemPicked(v: GarageView, k: Exclude<GaragePieceShelf, 'sled'>): GarageItemView | undefined {
    const list = this.items(v, k);
    return list.find((i) => i.id === this.pick[k]) ?? list.find((i) => i.state === 'on') ?? list[0];
  }

  /** The town picked: the first with a lamp still to light, until one is. */
  private townPicked(v: GarageView): LanternTownView | undefined {
    return v.lanterns.find((t) => t.mountain === this.pick.lamps) ?? v.lanterns.find((t) => t.next) ?? v.lanterns[0];
  }

  private disarm(): void {
    window.clearTimeout(this.armTimer);
    this.armed = '';
  }

  // ---------------------------------------------------------------- the one button

  /** A purchase: Buy, Fit or Light, its price beside it. The first press arms it (Confirm), the second spends; the arm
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

  private pieceFoot(k: Exclude<GaragePieceShelf, 'sled'>, it: GarageItemView, wallet: number): Foot {
    const worn = k === 'hat' || k === 'scarf';
    const go =
      it.state === 'on'
        ? this.status('check', tg(worn ? 'garage.wearing' : 'garage.onSled'))
        : it.state === 'owned'
          ? this.use(tg(worn ? 'garage.wear' : 'garage.go.use'), () => this.act({ kind: 'wear', shelf: k, id: it.id }))
          : it.state === 'buy'
            ? this.spend(`${k}:${it.id}`, tg('garage.go.buy'), it.price, () => this.act({ kind: 'buy', shelf: k, id: it.id }))
            : it.state === 'short'
              ? this.short(it.price, wallet)
              : this.status('lock', tg(it.state === 'later' ? 'garage.onSale' : 'garage.state.found'));
    return {
      name: it.name,
      line: it.blurb,
      need: it.from && it.state !== 'on' && it.state !== 'owned' ? h('p', 'gs-gar-need', curly(it.from)) : null,
      also: k === 'sound' ? b9(this.ctx, 'secondary', tg('garage.listen'), { icon: 'speaker', fk: 'g-listen', cls: 'gs-gar-also', onClick: () => this.act({ kind: 'listen', id: it.id }) }) : null,
      go,
    };
  }

  private sledFoot(s: GarageSledView, wallet: number): Foot {
    const owned = s.state === 'on' || s.state === 'owned';
    // (Its five parts: a dot for each, and the next one named. The one button fits it, on the sled that is yours.)
    const at = s.tiers.findIndex((t) => t.state !== 'fitted');
    const next = at < 0 ? null : s.tiers[at];
    let go: HTMLElement;
    if (s.state === 'owned') go = this.use(tg('garage.go.ride'), () => this.act({ kind: 'ride', sled: s.id }));
    else if (s.state === 'buy') go = this.spend(`sled:${s.id}`, tg('garage.go.buy'), s.price, () => this.act({ kind: 'buy', shelf: 'sled', id: String(s.id) }));
    else if (s.state === 'short') go = this.short(s.price, wallet);
    else if (s.state === 'found') go = this.status('lock', tg('garage.state.found'));
    else if (next?.state === 'open') go = this.spend(`fit:${s.id}:${at}`, tg('garage.go.fit'), next.price, () => this.act({ kind: 'fit', sled: s.id }));
    else if (next?.state === 'short') go = this.short(next.price, wallet);
    else go = this.status('check', tg('garage.yourSled'));
    return {
      name: s.name,
      line: s.trait,
      need: owned ? this.parts(s, next) : s.from ? h('p', 'gs-gar-need', curly(s.from)) : null,
      also: b9(this.ctx, 'secondary', tg('garage.watch'), { icon: 'play', fk: 'g-watch', cls: 'gs-gar-also', aria: tg('garage.watchMove', { name: s.signature }), onClick: () => this.act({ kind: 'watch', sled: s.id }) }),
      go,
    };
  }

  /** A sled's five parts: a dot each, filled once fitted, and the next one with what it waits on. */
  private parts(s: GarageSledView, next: GarageTierView | null): HTMLElement {
    const n = s.tiers.filter((t) => t.state === 'fitted').length;
    const dots = h('span', 'gs-gar-dots', ...s.tiers.map((t) => h('i', t.state === 'fitted' ? 'is-fitted' : t === next ? 'is-next' : '')));
    dots.setAttribute('role', 'img');
    dots.setAttribute('aria-label', tg('garage.partsAria', { n, of: s.tiers.length }));
    const word = !next ? tg('garage.partsAll') : next.state === 'ride' ? tg('garage.part.ride', { part: next.name, n: next.linesToGo }) : tg('garage.part.next', { part: next.name });
    return h('p', 'gs-gar-parts', dots, h('span', '', curly(word)));
  }

  private townFoot(t: LanternTownView, wallet: number): Foot {
    const n = t.next;
    return {
      name: cap(t.town),
      line: tg('garage.towns.lit', { lit: t.lit, of: t.of }),
      need: h('p', 'gs-gar-need', tg('garage.towns.line')),
      go: !n
        ? this.status('check', tg('garage.towns.all'))
        : n.affordable
          ? this.spend(`light:${t.mountain}`, tg('garage.go.light'), n.price, () => this.act({ kind: 'light', town: n.id }))
          : this.short(n.price, wallet),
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

  private tile(k: GaragePieceShelf, p: { id: string; name: string; price: number; state: GarageItemView['state']; isNew?: boolean }, on: boolean): HTMLElement {
    const priced = p.state === 'buy' || p.state === 'short';
    const word = p.isNew ? tg('garage.new') : priced ? p.price.toLocaleString('en-US') : p.state === 'on' ? tg('garage.tile.on') : p.state === 'owned' ? tg('garage.state.owned') : tg('garage.tile.found');
    const glyph = priced ? icon('gift') : p.state === 'on' ? icon('check') : p.state === 'owned' ? null : icon('lock');
    const said = priced ? tg('garage.gifts', { n: p.price }) : word;
    return this.cell(k, p.id, `is-${p.state}${p.isNew ? ' is-new' : ''}`, on, `${curly(p.name)}, ${said}`, this.picture(k, p), h('span', 'gs-gar-tile-state', glyph, word), () => {
      this.act({ kind: 'try', shelf: k, id: p.id });
      this.live.textContent = tg('garage.tried', { name: curly(p.name) });
    });
  }

  /** A town: its eight lamps, the lit ones lit. */
  private town(t: LanternTownView, on: boolean): HTMLElement {
    const pic = h('span', 'gs-gar-pic is-lamps', ...Array.from({ length: t.of }, (_, i) => icon('lantern', i < t.lit ? 'is-lit' : '')));
    pic.setAttribute('aria-hidden', 'true');
    return this.cell('lamps', t.mountain, t.next ? 'is-owned' : 'is-on', on, `${cap(t.town)}, ${tg('garage.towns.lit', { lit: t.lit, of: t.of })}`, pic, noTr(h('span', 'gs-gar-tile-state', cap(t.town))), () => {
      this.live.textContent = cap(t.town);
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
