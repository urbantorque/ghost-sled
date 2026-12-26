import type { ResultsModel, UIHandlers } from './contract';
import type { InputMode } from '../game/input';
import { clock, gapSeconds, timeGap } from '../game/standing';
import { h, Layer, type Ctx } from './dom';
import { metres, ordinal } from './fmt';
import { b9, closeTopSheet, ico9, medalDisc, openSheet, sheetFrame, sheetGivesBack, topSheet } from './kit9';
import { reduced } from './motion';
import { paidTotal } from './paid';
import { SettleOnce, Story, runMedal } from './sequence';
import { setTodayPicture } from './todayui';
import { nb } from './words';
import { adNote, adTag } from './adui';
import { tbo } from './deck/boot';
import { tr as trAd } from './deck/platform';
import { tr } from './deck/results';
import { medalWord } from './deck/names';
import './meta.css';
import './screens.css';
import './story.css';

// Results (DECISIONS 513, 518): the story over the scene (sequence.ts: who won and its sentence, the gap, the one
// button, the way back), and "your run", a short sheet one level down: the three stages with their medals, where the
// time went, what it paid, and what to keep of the run (Watch It, Save a Clip, a photo, a link for a friend). A tap or any key
// lands the story; Escape, Backspace, the pad's B and its own Back close the sheet and give focus back to its button.

/** The results' sound timeline (ms after they open). (Round 10, the load2 lane: in timing.ts, so the game's cues read it
 *  without this screen in the first script.) */
export { RESULTS_TIMING } from './timing';

/** Challenge is answered by a toast, not by updateResults: it re-arms after this long. */
const CHAL_LOCK_MS = 1500;

/** Round 12 (q5, the critic's m2): the results' moment's box as the lens sees it (CSS px from the picture's left). A mirrored
 *  run's canvas is turned over by its style and the lens never is, so there it is the box's distances from the page's right
 *  edge, where the turned-over moment is anchored (right: var(--sr)): a resize that keeps its size (entering fullscreen) fires
 *  no ResizeObserver and leaves it right, where the page's own x would go stale against the new width. */
export function lensBox(r: { left: number; right: number; bottom: number }, vw: number, flipped: boolean, out: { x0: number; x1: number; y1: number }): { x0: number; x1: number; y1: number } {
  out.x0 = flipped ? vw - r.right : r.left;
  out.x1 = flipped ? vw - r.left : r.right;
  out.y1 = r.bottom;
  return out;
}

export class Results {
  readonly layer: Layer;
  private readonly el: HTMLElement;
  private prev: ResultsModel | null = null;
  private story: Story | null = null;
  /** Round 12 (q5, qa's eighth fault): the moment's box (CSS px, the lens's way round: lensBox), read in a ResizeObserver's
   *  callback once the browser has laid it out, as the occluders are (ui.ts), never per frame; for the finish shot to keep
   *  the rider's head under the words (wordsBox). Its beats wait unseen but laid out, so the box is the whole block's from
   *  the first callback. */
  private moBox: { x0: number; x1: number; y1: number } | null = null;
  private moRO: ResizeObserver | null = null;
  private det: { el: HTMLElement; close: () => void } | null = null;
  /** Round 12, q4: whether Details gives focus back to its button on close (it was pressed by a key, the pad or a
   *  screen reader, not a pointer: kit9.ts sheetGivesBack), kept when it is drawn again in place. */
  private detGive = false;
  /** Round 12, q4: Details is being closed by the results themselves (drawn again, or the results going): no default focus. */
  private detQuiet = false;
  /** Round 9 (U4): the sheet's Watch It or Save a Clip was pressed (its focus key): the reel hides the results, and they
   *  come back to the sheet. */
  private backTo: string | null = null;
  /** Offers waiting on the game's answer, and offers pressed on these results (a withdrawn one keeps its slot). */
  private pending = new Set<string>();
  private pressed = new Set<string>();
  private timers: number[] = [];
  /** The settle signal (the "button" beat), once a results. */
  private readonly settle = new SettleOnce();
  inputMode: InputMode = 'keyboard';

  constructor(
    parent: HTMLElement,
    private readonly ctx: Ctx,
    private readonly hd: UIHandlers,
  ) {
    this.el = h('div', 'gs-results gs9-results');
    this.layer = new Layer(this.el, 200);
    parent.append(this.el);
    // A tap anywhere but on a control, or any key, lands the story whole (the key still does what it does: Space is
    // the game's Run Again once the results have been up 700 ms).
    this.el.addEventListener('pointerdown', (e) => {
      if (!this.layer.open || !this.story?.playing) return;
      if (e.target instanceof Element && e.target.closest('button')) return;
      this.skip();
    });
    window.addEventListener(
      'keydown',
      () => {
        if (this.layer.open && this.story?.playing) this.skip();
      },
      { capture: true },
    );
  }

  /** Details is up (one level down). */
  get detailsOpen(): boolean {
    return this.det !== null;
  }

  /** The story lands at its end at once (a tap or a key), and focus goes to the one button. */
  private skip(): void {
    this.story?.finish();
    this.focusDefault();
  }

  show(m: ResultsModel): void {
    // (Round 9, U4: back from the reel or a clip asked for in Details, the same results come back landed, with Details
    // open again and focus on what was pressed: one Escape skipped the reel and did nothing else.)
    const back = this.backTo && m === this.prev ? this.backTo : null;
    this.backTo = null;
    this.prev = null;
    this.pending.clear();
    if (!back) {
      this.pressed.clear();
      this.settle.reset();
    }
    this.closeDetails();
    this.render(m, true);
    this.layer.show();
    if (back) {
      this.story?.finish();
      this.openDetails(false);
      // (The sheet takes focus on its next frame, at its [data-first]: the control that was pressed.)
      const was = this.det?.el.querySelector<HTMLElement>(`[data-fk="${back}"]`);
      if (was) was.dataset.first = '';
      return;
    }
    this.story?.play();
    this.focusDefault();
  }

  /** The one button says it is loading (the world still compiles): the run starts by itself once it can. */
  wait(): void {
    const verb = this.el.querySelector<HTMLElement>('.gs9-go-v');
    if (verb) {
      verb.textContent = tbo('boot.wait');
      const go = verb.closest('button');
      go?.setAttribute('aria-label', tbo('boot.wait'));
      go?.setAttribute('aria-busy', 'true');
    }
    this.el.querySelector('.gs9-go-why')?.remove();
  }

  update(m: ResultsModel): void {
    if (!this.layer.open) return;
    const fk = document.activeElement instanceof HTMLElement && this.el.contains(document.activeElement) ? (document.activeElement.dataset.fk ?? null) : null;
    const wasDetails = this.det !== null;
    const scroll = this.det?.el.querySelector<HTMLElement>('.gs9-sheet-body')?.scrollTop ?? 0;
    this.pending.clear();
    if (wasDetails) this.closeDetails(false);
    this.render(m, false);
    if (wasDetails) {
      this.openDetails(false);
      const body = this.det?.el.querySelector<HTMLElement>('.gs9-sheet-body');
      if (body) body.scrollTop = scroll;
    }
    const back = fk ? this.el.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`) : null;
    // (The sheet takes focus on its next frame at its [data-first], else its heading: the pressed control, so a
    // keyboard, pad or screen reader stays where it was.)
    if (back && wasDetails && this.det?.el.contains(back)) back.dataset.first = '';
    if (back) back.focus({ preventScroll: true });
    else this.focusDefault();
  }

  /** Today's Race's picture is drawn: into its frame, without drawing the story again. */
  picture(url: string): void {
    const v = this.prev?.today;
    const art = this.el.querySelector('.gs-td-pic');
    if (!this.layer.open || !this.prev || !v) return;
    this.prev.todayPic = url;
    if (art) setTodayPicture(art, url, v);
  }

  /** Scrolls Details for a scroll key pressed inside the results. The UI root never lets those keys through: Up and
   *  Down are also the game's action keys, which would start the next run here. */
  scrollKey(code: string): void {
    const body = this.det?.el.querySelector<HTMLElement>('.gs9-sheet-body');
    if (!body || body.scrollHeight <= body.clientHeight) return;
    const page = body.clientHeight * 0.85;
    const by = code === 'ArrowDown' ? 60 : code === 'ArrowUp' ? -60 : code === 'PageDown' ? page : code === 'PageUp' ? -page : 0;
    const behavior = reduced() ? 'auto' : 'smooth';
    if (code === 'Home') body.scrollTo({ top: 0, behavior });
    else if (code === 'End') body.scrollTo({ top: body.scrollHeight, behavior });
    else body.scrollBy({ top: by, behavior });
  }

  hide(): void {
    this.moRO?.disconnect();
    this.moBox = null;
    this.story?.dispose();
    this.clearTimers();
    this.closeDetails(false);
    this.layer.hide();
  }

  /** Keyboard players land on the one button once it has come forward (the story itself until then, so no ring
   *  stands round a button not yet drawn); pointer and touch players on the story, where a reader starts. */
  private focusDefault(): void {
    if (this.det) return;
    const s = this.story;
    if (!s) return;
    (this.inputMode === 'keyboard' && !s.playing ? s.again : s.el).focus({ preventScroll: true });
  }

  private clearTimers(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
  }

  private render(m: ResultsModel, intro: boolean): void {
    this.clearTimers();
    this.prev = m;
    this.story?.dispose();
    const offers: HTMLElement[] = [];
    // (Rewarded ads are dormant in the published build, which has none; the dev server's mock platform still offers
    // them, and they ride in the story's foot.)
    // (Round 10, the cg lane: the game shows one offer at most (src/platform/ads.ts), its words from the deck; an
    // answered one keeps its slot; with an ad blocker on, one line in its place says why there is none.)
    if (m.canRevive) offers.push(this.rewarded('revive', 'video', trAd('platform.offer.revive'), true, () => this.hd.onRevive(), trAd('platform.offer.reviveAria')));
    else if (this.pressed.has('revive')) offers.push(this.spent('revive', trAd('platform.offer.none')));
    if (m.canDouble && !m.doubled) offers.push(this.rewarded('double', 'video', trAd('platform.offer.double'), true, () => this.hd.onDouble(), trAd('platform.offer.doubleAria')));
    else if (this.pressed.has('double')) offers.push(this.spent('double', trAd(m.doubled ? 'platform.offer.doubled' : 'platform.offer.none'), m.doubled ? 'gs9-ad-done' : undefined));
    if (m.adblockNote) offers.push(adNote());
    // (The Daily's board, where a build has one: a press sends the run, and its place takes the button's slot.)
    if (m.post?.place) offers.push(this.spent('post', tr('results.post.placed', { place: ordinal(m.post.place), of: m.post.of ?? m.post.place })));
    else if (m.post && this.hd.onPostDaily) offers.push(this.rewarded('post', 'trophy', tr('results.post'), false, () => this.hd.onPostDaily?.(), tr('results.post.aria')));
    const story = new Story(
      m,
      this.ctx,
      this.inputMode,
      {
        again: () => this.hd.onRunAgain(),
        home: () => this.hd.onHome(),
        run: () => this.openDetails(true),
        beat: (kind, i) => {
          if (this.settle.pass(kind)) this.hd.onResultsBeat?.(kind, i);
        },
        sendBack: m.canChallenge && m.sendItBack === true ? () => this.hd.onChallenge() : undefined,
        share: m.canChallenge && m.sendItBack !== true ? () => this.hd.onChallenge() : undefined,
        save: this.hd.onSavePicture ? () => this.hd.onSavePicture?.() : undefined,
      },
      offers,
    );
    this.story = story;
    story.el.tabIndex = -1;
    story.el.setAttribute('role', 'dialog');
    story.el.setAttribute('aria-modal', 'true');
    story.el.setAttribute('aria-label', tr('results.sr.label'));
    if (!intro) story.finish();
    this.el.replaceChildren(story.el);
    // A mirrored run's picture is turned over (the canvas at scaleX(-1), world.ts), so its results shot stands the rider
    // on the other side: the moment and the column change sides with it, and the rider stays the picture.
    this.el.classList.toggle('is-flipped', (document.querySelector('canvas')?.style.transform ?? '').includes('scaleX(-1)'));
    this.el.dataset.view = 'story';
    this.watchMoment(story.mo);
  }

  /** Round 12 (q5): measures the moment's block as it is laid out and whenever its size changes (a resize). The last box
   *  stands until the new one is measured (the critic's m12: nulled here, each update gave the lens a frame with no words,
   *  a bob of a few px); hide() lets it go. */
  private watchMoment(mo: HTMLElement): void {
    if (typeof ResizeObserver !== 'function') return;
    this.moRO ??= new ResizeObserver((es) => {
      const el = es[es.length - 1]?.target;
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      lensBox(r, document.documentElement.clientWidth, this.el.classList.contains('is-flipped'), (this.moBox ??= { x0: 0, x1: 0, y1: 0 }));
    });
    this.moRO.disconnect();
    this.moRO.observe(mo);
  }

  /** Round 12 (q5): the moment's box while the results stand (null before it is laid out, and once they go). */
  wordsBox(): Readonly<{ x0: number; x1: number; y1: number }> | null {
    return this.layer.open ? this.moBox : null;
  }

  // ---------------------------------------------------------------- Details

  private openDetails(fresh: boolean): void {
    const m = this.prev;
    if (!m || this.det) return;
    this.story?.finish();
    const from = this.el.querySelector<HTMLElement>('[data-fk="run"]');
    // (Round 12, q4: read as the button is pressed; drawn again in place, the first opening's.)
    if (fresh) this.detGive = sheetGivesBack(from, this.inputMode === 'touch');
    let close = (): void => {};
    const f = sheetFrame(this.ctx, { cls: 'gs9-det is-right', title: tr('results.run.title'), close: tr('results.run.back'), closeIcon: 'back', fk: 'close-details', onClose: () => close() });
    const away = (key: string, run?: () => void) =>
      run
        ? () => {
            this.backTo = key;
            run();
          }
        : null;
    runBody(f.body, m, this.ctx, {
      watch: away('reel', this.hd.onWatchReel && (() => this.hd.onWatchReel?.())),
      clip: away('clip', this.hd.onSaveClip && (() => this.hd.onSaveClip?.())),
      photo: this.hd.onPhoto ? () => this.hd.onPhoto?.() : null,
      challenge: m.canChallenge && !m.sendItBack ? this.rewarded('challenge', 'link', tr('results.run.challenge'), false, () => this.hd.onChallenge(), tr('results.aria.challenge')) : null,
      home: m.canRideHome ? () => this.hd.onRideHome?.() : null,
    });
    if (!fresh) f.el.classList.add('is-static');
    this.el.append(f.el);
    this.el.dataset.view = 'details';
    const shut = openSheet(
      f.el,
      from,
      this.story ? [this.story.el] : [],
      () => {
        f.el.remove();
        this.det = null;
        this.el.dataset.view = 'story';
        // (Round 12, q4, the critic's M2: opened by a pointer, or a screen reader's click, Details gives no focus back to its
        // button, where Space would open it again: focus goes to the results' own default, the story in pointer mode, Run
        // Again in keys mode, so a reader lands inside the results, not on the page, and Space still races.)
        if (!this.detGive && !this.detQuiet) this.focusDefault();
      },
      this.detGive,
    );
    close = shut;
    this.det = { el: f.el, close: shut };
  }

  /** Closes Details (Escape, Backspace, B and its Back go through the sheet stack: ui.ts). */
  closeDetails(focusBack = true): void {
    const d = this.det;
    if (!d) return;
    this.detQuiet = true;
    try {
      if (focusBack && topSheet() === d.el) closeTopSheet();
      else d.close();
    } finally {
      this.detQuiet = false;
    }
  }

  /**
   * An optional offer. One press per offer until the game answers with updateResults; Challenge, answered by a toast,
   * re-arms after a moment. A pressed offer is aria-disabled, never `disabled`, so focus never drops to the page (and
   * then onto Run Again, where the next Space would start a run).
   */
  private rewarded(key: string, ic: 'video' | 'link' | 'trophy', label: string, ad: boolean, run: () => void, aria?: string): HTMLButtonElement {
    const words = h('span', 'gs9-b-t', label);
    const b = b9(this.ctx, 'secondary', ad ? [adTag(), words] : words, {
      icon: ic,
      fk: key,
      aria,
      onClick: () => {
        this.pending.add(key);
        this.pressed.add(key);
        busy(true);
        run();
        if (!ad)
          this.timers.push(
            window.setTimeout(() => {
              this.pending.delete(key);
              busy(false);
            }, CHAL_LOCK_MS),
          );
      },
    });
    b.addEventListener(
      'click',
      (e) => {
        if (this.pending.has(key)) e.stopImmediatePropagation();
      },
      { capture: true },
    );
    const idle = [...words.childNodes];
    const busy = (on: boolean): void => {
      if (on) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
      b.setAttribute('aria-busy', String(on && ad));
      if (ad) words.replaceChildren(...(on ? [trAd('platform.offer.loading')] : idle));
    };
    if (this.pending.has(key)) busy(true);
    return b;
  }

  /** A withdrawn offer's slot: a quiet status with the offer's focus key, inert but focusable. */
  private spent(key: string, label: string, cls?: string): HTMLButtonElement {
    const b = b9(this.ctx, 'quiet', label, { icon: 'check', fk: key, cls, onClick: () => undefined });
    b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', (e) => e.stopImmediatePropagation(), { capture: true });
    return b;
  }
}

// ---------------------------------------------------------------- "your run"

interface RunActs {
  watch: (() => void) | null;
  clip: (() => void) | null;
  photo: (() => void) | null;
  challenge: HTMLButtonElement | null;
  home: (() => void) | null;
}

/** One stage of the run, or the whole of it: its name, its medal, its time, and how it stands to your best there. */
function lap(name: string, seconds: number, medal: number, best: number | null, cls = ''): HTMLLIElement {
  const gap = best === null ? null : timeGap(seconds, best);
  const vs = gap === null || best === null ? null : gap === 0 ? tr('results.run.level') : seconds < best ? tr('results.run.best') : tr('results.run.off', { gap: nb(gapSeconds(gap)) });
  const n = h('span', 'gs9-lap-n', name);
  const m = medalDisc(medal);
  if (medal > 0) {
    m.removeAttribute('aria-hidden');
    m.setAttribute('role', 'img');
    m.setAttribute('aria-label', medalWord(medal));
  }
  return h('li', `gs9-lap${cls}`, m, n, h('span', 'gs9-lap-t gs9-num', clock(seconds)), vs ? h('span', `gs9-lap-vs${best !== null && seconds < best ? ' is-best' : ''}`, vs) : null);
}

/** The sheet's one screen: the stages, where the time went, what it paid, and what to keep of the run. */
function runBody(body: HTMLElement, m: ResultsModel, ctx: Ctx, acts: RunActs): void {
  const fin = m.finish ?? null;
  const list = h('ol', 'gs9-laps');
  const names = (fin?.splits ?? []).map((s) => s.name);
  const rows = m.stages?.rows ?? [];
  // (A stage by the name its card gave it on the way down, "Mirror Lake".)
  rows.forEach((s, i) => list.append(lap(names[i] ?? m.verdict?.rows[i]?.name ?? s.name, s.seconds, s.medal, s.best)));
  if (fin && !m.guardLine) list.append(lap(tr('results.run.whole'), fin.seconds, runMedal(m), fin.bestTime, ' is-whole'));
  if (list.childElementCount > 0) body.append(list);
  if (!fin) body.append(h('p', 'gs9-det-p', tr('results.run.wreck', { what: m.crashCause || tr('results.crash.other'), m: metres(m.distance) })));
  // (Where the time went: the stage with the most to find, and what cost it there.)
  if (m.verdict?.find) body.append(h('p', 'gs9-det-p', m.verdict.find));
  const paid = paidTotal(m);
  if (paid > 0) body.append(h('p', 'gs9-det-p is-paid', ico9('gift'), h('span', '', tr('results.run.paid', { n: paid }))));
  const act = (icon: Parameters<typeof ico9>[0], fk: string, label: string, run: (() => void) | null): HTMLElement | null => (run ? b9(ctx, 'secondary', label, { icon, fk, onClick: run }) : null);
  const keep = h(
    'div',
    'gs9-det-acts',
    act('video', 'reel', tr('results.run.watch'), acts.watch),
    act('clip', 'clip', tr('results.run.clip'), acts.clip),
    act('camera', 'photo', tr('results.run.photo'), acts.photo),
    acts.challenge,
    act('ghost', 'homeward', tr('results.run.home'), acts.home),
  );
  if (keep.childElementCount > 0) body.append(keep);
}
