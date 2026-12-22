import type { MedalSet, ResultsGhost, ResultsModel, UIHandlers } from './contract';
import type { InputMode } from '../game/input';
import { type Standing, aheadOf, byStanding, clock, gapSeconds, splitGap, timeGap } from '../game/standing';
import { h, kbd, Layer, padBtn, type Ctx } from './dom';
import { fmt, metres, ordinal, progFigures, seconds } from './fmt';
import { b9, closeTopSheet, ico9, medalDisc, openSheet, sheetFrame, sheetGivesBack, topSheet } from './kit9';
import { reduced } from './motion';
import { paidLines, paidTotal } from './paid';
import { GIFTS_SAID_RUNS, LONG_LABEL, SettleOnce, Story, eventMedal, rivalOffers, storyButton } from './sequence';
import { curly, keepLast, nb, prize } from './words';
import { adNote, adTag } from './adui';
import { tr as trAd } from './deck/platform';
import { DETAILS, td } from './deck/details';
import { prizeWords } from './deck/books';
import { tr } from './deck/results';
import { medalWord, mountainShort } from './deck/names';
import { tm } from './deck/missions';
import { DAILY_FROM_RUNS, firstFinish, shortMountain } from '../game/goals';
import { LANDING_RUN, reachAt, xpNamed } from '../game/reached';
import './meta.css';
import './screens.css';
import './story.css';

// Results (round 9, U2): the story over the scene (sequence.ts: how you did, the one reward, the one button), and
// Details one level down, a sheet from the column's side with everything else: the race in its order, your run
// stage by stage, what it paid point by point (the XP it lists adds up to the total it says), the missions, and
// keeping the run (Watch Your Run, Save Clip, Challenge a Friend). A tap or any key lands the story; Escape,
// Backspace, the pad's B and its own Back close Details and give focus back to Details.

/** The results' sound timeline (ms after they open). (Round 10, the load2 lane: in timing.ts, so the game's cues read it
 *  without this screen in the first script.) */
export { RESULTS_TIMING } from './timing';

/** A finished mission's coin follows its chime by this much, and each next one this much later. */
const COIN_LEAD_MS = 300;
const COIN_STEP_MS = 140;
/** Challenge is answered by a toast, not by updateResults: it re-arms after this long. */
const CHAL_LOCK_MS = 1500;
const MEDAL = ['', medalWord(1), medalWord(2), medalWord(3)];

export interface ResultsHooks {
  /** The garage, opened the way the title opens it (a sled ready in it, from Details), at a piece when given
   *  ('sled:2', nextUnlock's piece). */
  openGarage(piece?: string): void;
}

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
  /** Round 9 (U4): Details' Watch Your Run or Save Clip was pressed (its focus key): the reel hides the results, and
   *  they come back to Details. */
  private backTo: string | null = null;
  /** Offers waiting on the game's answer, and offers pressed on these results (a withdrawn one keeps its slot). */
  private pending = new Set<string>();
  private pressed = new Set<string>();
  private timers: number[] = [];
  /** Mission rows whose chime and coin have been asked for on these results (each once). */
  private readonly stamped = new Set<number>();
  private readonly landedRows = new Set<number>();
  /** The settle signal (the "button" beat), once a results. */
  private readonly settle = new SettleOnce();
  /** Round 12 (r1, n10): what the results say aloud that focus does not (a rival called, stopped or refused). One node,
   *  kept across update(), seated inside Details while it is up (the recheck's n22: beside an aria-modal dialog a
   *  screen reader prunes it), else beside the results. */
  private readonly live: HTMLElement;
  private readonly liveHome: HTMLElement;
  inputMode: InputMode = 'keyboard';

  constructor(
    parent: HTMLElement,
    private readonly ctx: Ctx,
    private readonly hd: UIHandlers,
    private readonly hooks: ResultsHooks,
  ) {
    this.el = h('div', 'gs-results gs9-results');
    this.layer = new Layer(this.el, 200);
    parent.append(this.el);
    this.live = h('p', 'gs9-sr');
    this.live.setAttribute('role', 'status');
    this.live.setAttribute('aria-live', 'polite');
    this.liveHome = parent;
    parent.append(this.live);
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
    this.live.textContent = '';
    this.stamped.clear();
    this.landedRows.clear();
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

  update(m: ResultsModel): void {
    if (!this.layer.open) return;
    // (Round 12, r1, n10: a call made, stopped or refused is said in a polite live region, which rides inside Details
    // (the recheck's n22) and is said once Details is drawn again under it; focus goes back to the pressed control. A
    // refusal is a rivalCall of its own, so another update carrying it on says nothing.)
    const was = this.prev?.rivalCall?.called ?? null;
    const now = m.rivalCall?.called ?? null;
    const refused = m.rivalCall?.refused && m.rivalCall !== this.prev?.rivalCall ? m.rivalCall.refused : null;
    const said = refused ? td('details.race.refusedSay', { name: refused }) : this.prev?.rivalCall && m.rivalCall && was !== now ? (now !== null ? td('details.race.calledSay', { name: now }) : td('details.race.stoppedSay', { name: was ?? '' })) : null;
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
    if (said) this.say(said);
  }

  /** The live region rides inside Details while it is up, else beside the results. */
  private seatLive(): void {
    const host = this.det?.el ?? this.liveHome;
    if (this.live.parentElement !== host) host.append(this.live);
  }

  /** Says a change no control shows where focus is (a polite live region, inside Details while it is up). */
  private say(text: string): void {
    this.live.textContent = '';
    window.setTimeout(() => {
      this.live.textContent = text;
    }, 60);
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
    this.live.textContent = '';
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

  /** The run's finished missions are paid as the bar starts to fill: each one's chime, then its coin (the app plays
   *  them in landing order, once each; under reduced motion it plays the one chime and coin itself). */
  private pay(m: ResultsModel): void {
    let k = 0;
    m.missions.forEach((mv, i) => {
      if (!mv.justCompleted || this.stamped.has(i)) return;
      this.stamped.add(i);
      this.hd.onMissionStamp?.(i);
      if (mv.reward > 0 && !this.landedRows.has(i)) {
        this.landedRows.add(i);
        this.timers.push(window.setTimeout(() => this.hd.onRewardLanded?.(i), COIN_LEAD_MS + k++ * COIN_STEP_MS));
      }
    });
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
        details: () => this.openDetails(true),
        beat: (kind, i) => {
          if (this.settle.pass(kind)) this.hd.onResultsBeat?.(kind, i);
        },
        paid: () => this.pay(m),
        // (The greenlight review: and a new best over the line, a first finish with it, is the run worth sending.)
        sendBack: m.canChallenge && (m.sendItBack === true || m.finish?.newBest === true) ? () => this.hd.onChallenge() : undefined,
        // (Round 10: the garage from the second run, until an offer of gifts stands where it would. Once one has stood on
        // these results, its answer keeps the slot and the garage waits for the next results: the foot keeps its four
        // buttons and the card does not jump, DECISIONS 423.)
        garage: m.runs !== undefined && !(m.canDouble && !m.doubled) && !this.pressed.has('double') ? () => this.hooks.openGarage() : undefined,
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
    const from = this.el.querySelector<HTMLElement>('[data-fk="details"]');
    // (Round 12, q4: read as the button is pressed; drawn again in place, the first opening's.)
    if (fresh) this.detGive = sheetGivesBack(from, this.inputMode === 'touch');
    let close = (): void => {};
    const f = sheetFrame(this.ctx, { cls: 'gs9-det is-right', title: td('details.title'), close: td('details.back'), closeIcon: 'back', fk: 'close-details', onClose: () => close() });
    const foot = detailsBody(f.body, m, this.ctx, this.hd, {
      mode: this.inputMode,
      garage: (piece) => this.hooks.openGarage(piece),
      watch: this.hd.onWatchReel
        ? () => {
            this.backTo = 'reel';
            this.hd.onWatchReel?.();
          }
        : null,
      clip: this.hd.onSaveClip
        ? () => {
            this.backTo = 'clip';
            this.hd.onSaveClip?.();
          }
        : null,
      photo: this.hd.onPhoto
? () => this.hd.onPhoto?.() : null,
      challenge: m.canChallenge ? this.rewarded('challenge', 'link', m.sendItBack ? tr('results.foot.send') : td('details.keep.challenge'), false, () => this.hd.onChallenge()) : null,
      swap: m.spine?.swap && this.hd.onSwapMission ? m.spine.swap : null,
      swapped: this.pressed.has('swap'),
      onSwap: (id) => {
        this.pressed.add('swap');
        this.hd.onSwapMission?.(id);
      },
      call: m.rivalCall && this.hd.onCallRival ? { called: m.rivalCall.called, open: m.rivalCall.open !== false, pick: (name) => this.hd.onCallRival?.(name) } : null,
    });
    // (The one button stands in the sheet's own foot, under the scrolling list: the last rows end above it.)
    f.el.append(foot);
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
        this.seatLive();
        // (Round 12, q4, the critic's M2: opened by a pointer, or a screen reader's click, Details gives no focus back to its
        // button, where Space would open it again: focus goes to the results' own default, the story in pointer mode, Run
        // Again in keys mode, so a reader lands inside the results, not on the page, and Space still races.)
        if (!this.detGive && !this.detQuiet) this.focusDefault();
      },
      this.detGive,
    );
    close = shut;
    this.det = { el: f.el, close: shut };
    this.seatLive();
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

// ---------------------------------------------------------------- Details' body

interface DetailsActs {
  mode: InputMode;
  garage(piece?: string): void;
  watch: (() => void) | null;
  clip: (() => void) | null;
  photo: (() => void) | null;
  challenge: HTMLButtonElement | null;
  swap: { id: string; text: string } | null;
  swapped: boolean;
  onSwap(id: string): void;
  /** Round 12 (R2): "Call your rival": the rider called here, whether a new one may be called (not where a duel, the
   *  last race or a friend's challenge rides next: the call there can only be stopped), and the pick. */
  call: { called: string | null; open: boolean; pick(name: string | null): void } | null;
}

const youAt = (m: ResultsModel): Standing => ({ time: m.finish?.seconds ?? null, distance: m.distance });
const ghostAt = (g: ResultsGhost): Standing => ({ time: g.time ?? null, distance: g.distance ?? 0 });

/** What most of a run's XP was for, as "What it paid" says it ("Most of it for your new best."). */
export function paidFor(t: { source: string; label: string }): string {
  const key = t.source === 'ride' ? (t.label === td('details.tick.finished') ? 'finish' : 'stages') : t.source === 'duel' && t.label === td('details.tick.crown') ? 'crown' : t.source;
  const id = `details.for.${key}`;
  return id in DETAILS ? td(id as keyof typeof DETAILS) : td('details.for.finish');
}

/** A section of Details: its small caps heading, then its rows. */
function section(title: string, ...kids: Array<Node | null>): HTMLElement {
  return h('section', 'gs9-det-sec', h('h3', 'gs9-det-h', title), ...kids);
}

/** One row: its words, and its figure with its word at the far end. */
function row(t: Node | string | Array<Node | string | null>, v: Node | string | null, cls = ''): HTMLLIElement {
  return h('li', `gs9-row${cls ? ` ${cls}` : ''}`, h('span', 'gs9-row-t', ...(Array.isArray(t) ? t : [t])), v !== null ? h('span', 'gs9-row-v gs9-num', v) : null);
}

/** Round 12 (R1, R4): a stage's sub-line in Details: against the last run, its falls, a set piece lost there. */
function stageSub(r: { seconds: number; vsLast: number | null; falls: number; lost: string | null } | null): string | null {
  if (!r) return null;
  const parts: string[] = [];
  if (r.vsLast !== null) {
    const g = timeGap(r.seconds, r.seconds - r.vsLast);
    parts.push(g === 0 ? td('details.stage.same') : td(r.vsLast > 0 ? 'details.stage.slower' : 'details.stage.quicker', { gap: nb(gapSeconds(g)) }));
  }
  if (r.falls > 0) parts.push(td('details.stage.falls', { n: r.falls }));
  if (r.lost) parts.push(td('details.stage.lost', { piece: r.lost }));
  return parts.length ? parts.join(', ') : null;
}

/** Round 12 (R1, R5): the points row: the run's points, a best where a run here came before, what the chains paid.
 *  (r1, q1's notes item 14: on runs 1 to 10 nothing else names a points best, so a mountain's first run says it is the
 *  first, and a best after earlier runs that never finished is named too: verdict.ts first.) */
export function pointsWords(m: Pick<ResultsModel, 'score' | 'newBest' | 'verdict' | 'ridden' | 'bestScoreOld'>): string {
  const n = fmt(Math.round(m.score));
  const chains = Math.round(m.ridden?.chains ?? 0);
  const first = m.verdict?.first === true;
  const best = !first && m.newBest && !!m.verdict;
  // (Round 12, q2, the critics' recheck s1: a best score from before the update, not beaten, is named with its mark: the
  // bar the run's "New best score" waited for.)
  const old = !first && !best && (m.bestScoreOld ?? 0) > 0 ? fmt(Math.round(m.bestScoreOld as number)) : null;
  if (chains > 0) return old ? td('details.run.pointsChainsOld', { n, best: old, chains: fmt(chains) }) : td(first ? 'details.run.pointsChainsFirst' : best ? 'details.run.pointsChainsBest' : 'details.run.pointsChains', { n, chains: fmt(chains) });
  if (old) return td('details.run.pointsOld', { n, best: old });
  return first ? td('details.run.pointsFirst', { n }) : best ? td('details.run.pointsBest', { n }) : n;
}

/** Names as a list read aloud: "A, B and C". */
function andList(xs: readonly string[]): string {
  return xs.length < 2 ? (xs[0] ?? '') : td('details.run.and', { list: xs.slice(0, -1).join(', '), last: xs[xs.length - 1] });
}

/** A row of medals in words: "Stage 1 gold, whole run bronze", only what you hold. */
function medalWords(m: MedalSet): string {
  const parts = m.stages.flatMap((x, i) => (x > 0 ? [td('details.medal.stage', { n: i + 1, medal: MEDAL[x].toLowerCase() })] : []));
  if (m.run > 0) parts.push(td('details.medal.run', { medal: MEDAL[m.run].toLowerCase() }));
  return parts.length > 0 ? parts.join(', ').replace(/^./, (c) => c.toUpperCase()) : td('details.run.none');
}

/** Details' sections into `body`; returns its foot, the one button, for the sheet to hold under the body. */
function detailsBody(body: HTMLElement, m: ResultsModel, ctx: Ctx, hd: UIHandlers, acts: DetailsActs): HTMLElement {
  const fin = m.finish ?? null;
  // (Round 10, D1: a system's rows wait until the player has reached it, as the word list says, on the deck lane's
  // schedule (reached.ts NAMED_FROM), so Details never names what the rooms do not yet: the ladder from run 11, stickers
  // 12, stars 13, the league 15, today's goals with the Daily from run 3. Absent runs: all of them.)
  const runs = m.runs ?? Infinity;
  const first = firstFinish(m.runs);
  const reach = reachAt(runs);
  // The race: the finishing order, you in it; what was said, and why the place is not the one you fell in.
  if (m.ghosts.length > 0) {
    const me = youAt(m);
    const order = [...m.ghosts].sort((a, b) => byStanding(ghostAt(a), ghostAt(b)));
    const list = h('ol', 'gs9-list gs9-order');
    list.setAttribute('aria-label', td('details.race.order'));
    let i = 1;
    const fig = (s: Standing): string => (s.time !== null ? clock(s.time) : metres(s.distance));
    // (Round 12, R2: "Call your rival" from level 7: a button on the row of each rider who finished ahead of you; the
    // rider called says so, wherever they finished, so the call can be stopped. A ghost rides its own time every run: one
    // behind you is beaten already. Captured 11 Dec, run 12 from mid-10: Mila Frost, 3rd behind your 2nd, called, and Run
    // Again said "Beat Mila Frost's 2:10.7 here" of a time you had beaten.)
    const call = acts.call;
    // (Round 12, r1, n12; the recheck's n15: a rider is offered only when ahead of this run and of your best, on the time
    // it rides next, as the game checks the press: sequence.ts rivalOffers. The rider called keeps its stop wherever it
    // finished.)
    const offers = new Set(call ? rivalOffers(m) : []);
    const pickOf = (g: ResultsGhost | null): boolean => !!call && !!g && g.kind !== 'you' && (offers.has(g.name) || call.called === g.name);
    const callBtn = (name: string, fk: string): HTMLButtonElement | null => {
      if (!call) return null;
      const on = call.called === name;
      // (Its words change with the pick, so it is no toggle for a screen reader: the label says which it is, and the name
      // a speech user says starts with it, WCAG 2.5.3: the recheck's n12.)
      return b9(ctx, 'quiet', td(on ? 'details.race.called' : 'details.race.call'), { cls: on ? 'gs12-call is-on' : 'gs12-call', fk: `call-${fk}`, aria: td(on ? 'details.race.calledAria' : 'details.race.callAria', { name }), onClick: () => call.pick(on ? null : name) });
    };
    // (Round 12, r1, n53: the pick in a cell of its own after the time, the same width on every row, so the times keep
    // one column whether or not a row has a button. The recheck's n10: the column only when a button is drawn.)
    const picks = m.ghosts.some(pickOf);
    if (picks) list.classList.add('gs12-picks');
    const add = (name: string, s: Standing, cls: string, g: ResultsGhost | null = null): void => {
      const n = h('span', '', name);
      if (cls !== 'is-you') n.setAttribute('translate', 'no');
      const at = i++;
      const pick = g && pickOf(g) ? callBtn(g.name, String(at)) : null;
      const li = row([h('span', 'gs9-order-n gs9-num', String(at)), n], fig(s), cls);
      if (picks) li.append(h('span', 'gs12-call-c', pick));
      if (cls === 'is-you') li.setAttribute('aria-current', 'true');
      list.append(li);
    };
    let mine = false;
    for (const g of order) {
      if (!mine && !aheadOf(ghostAt(g), me)) {
        add(td('details.race.you'), me, 'is-you');
        mine = true;
      }
      add(g.kind === 'you' ? td(m.bestOld ? 'details.race.bestOld' : 'details.race.best') : g.name, ghostAt(g), g.kind === 'grudge' ? 'is-grudge' : g.kind === 'you' ? 'is-best' : 'is-ghost', g);
    }
    if (!mine) add(td('details.race.you'), me, 'is-you');
    const notes: string[] = [];
    // (Round 10: a signature rider's word waits for The Twelve, from the third run.)
    const q = runs < DAILY_FROM_RUNS ? null : m.twelve?.rider && m.twelve.says ? { name: m.twelve.rider.name, text: m.twelve.says } : m.quote ? { name: m.quote.name, text: m.quote.text } : null;
    if (q) notes.push(`“${q.text}” ${q.name}`);
    // (The Daily's, the Cup's and the Trial's medal lines are beat one's words and the button's reason already.)
    if (m.raceLine && m.raceLine.text !== m.crashNote && !/^(Daily|Cup|Trial):/.test(m.raceLine.text) && m.raceLine.tone !== 'event') notes.push(m.raceLine.text);
    if (m.crashNote) notes.push(m.crashNote);
    if (m.stages?.line && !notes.includes(m.stages.line)) notes.push(m.stages.line);
    // (Round 10, wave B, the sixth reader round: a mountain opened by ghosts overtaken, with nothing saying how many.)
    // (A first finish says it in its moment already.)
    if (m.ghostsPassed > 0 && !first) notes.push(td('details.race.overtook', { n: m.ghostsPassed }));
    // (Round 12, R1: each race to the pillars, which a busy moment in the run may have kept unsaid. Against your own best,
    // its own words: "You beat Your best to the pillars" read wrong. n58.)
    for (const r of m.ridden?.races ?? []) notes.push(r.best ? td(r.won ? 'details.race.pillarsWonBest' : 'details.race.pillarsLostBest') : td(r.won ? 'details.race.pillarsWon' : 'details.race.pillarsLost', { name: r.name }));
    // (Round 12, r1, n53: how a pick works stands above the list it works on, where the buttons are first seen. The
    // recheck's n11: while any pick button stands, so a press never moves the list from under the pointer.)
    const how = picks ? notP(td('details.race.callHow')) : null;
    // (The recheck's n10: a rival called here who did not ride this race, as when a duel took the place, is named with a
    // stop, so a call can always be stopped where it was made.)
    const held = call?.called ?? null;
    const away = held !== null && !m.ghosts.some((g) => g.name === held) ? h('div', 'gs12-held', notP(td('details.race.heldAway', { name: held })), callBtn(held, 'held')) : null;
    body.append(section(td('details.sec.race'), how, list, away, ...notes.map((n) => notP(n))));
  }

  // Your run: the clock at each stage line against your best, and what it did worth naming.
  const run = h('ul', 'gs9-list');
  const rd = m.ridden ?? null;
  (fin?.splits ?? []).forEach((s, i) => {
    const g = s.vsBest === null ? null : splitGap(s.seconds, s.vsBest);
    const vs = s.vsBest === null ? '' : g === null ? td('details.split.level') : td(s.vsBest < 0 ? 'details.split.ahead' : 'details.split.behind', { gap: nb(g) });
    // (Round 12, R1, R4: under the clock its card said, the stage against the last run, its falls and a piece lost:
    // where the time went.)
    const sub = stageSub(m.verdict?.rows[i] ?? null);
    const at = clock(s.seconds) + vs;
    run.append(row(s.name, sub ? h('span', '', at, h('span', 'gs12-row-sub', sub)) : at));
  });
  if (!fin) run.append(row(m.crashCause || td('details.run.wiped'), td('details.run.wreck', { m: metres(m.distance) })));
  const em = eventMedal(m);
  if (fin && fin.medal > 0 && !m.trial && !em) run.append(row(td('details.run.medal'), h('span', '', medalDisc(fin.medal), td('details.run.medalName', { medal: MEDAL[fin.medal] }))));
  const rec = new Set(m.records ?? []);
  const said = (v: string, k: 'bestCombo' | 'perfects' | 'maxAir'): string => (rec.has(k) ? td('details.run.record', { v }) : v);
  // (Round 10: the word list's words: "Points", not "Style score"; a trick chain, not a combo; perfect landings in a
  // row, not a stomp streak.)
  // (Round 12, R1, R5: the points' one line, off the results' moment: what the trick chains paid, and a best only where
  // there was a run here before.)
  // (r1, the LOOK after q1's merge: the long values wrap beside their label, and keep their last two words together:
  // "35,014 from trick / chains" and "Last Orders and Cold / Comfort" at 907.)
  run.append(row(td('details.run.points'), keepLast(pointsWords(m))));
  if (rd && rd.falls > 0) run.append(row(td('details.run.falls'), fmt(rd.falls)));
  if (rd && rd.saves > 0) run.append(row(td('details.run.saves'), fmt(rd.saves)));
  if (rd?.survived.length) run.append(row(td('details.run.survived'), keepLast(andList(rd.survived))));
  for (const f of rd?.finales ?? []) run.append(row(f.event, f.line));
  for (const l of rd?.legends ?? []) run.append(row(l.name, l.line || null));
  for (const p of rd?.pieces ?? []) if (p.line) run.append(row(p.name, p.line));
  if (rd?.charms.length) run.append(row(td('details.run.charms'), andList(rd.charms)));
  if (m.bestCombo >= 1000) run.append(row(td('details.run.chain'), said(td('details.run.chainPoints', { n: fmt(m.bestCombo) }), 'bestCombo')));
  // (Round 10, wave B: before run 3, "Good landings", as the HUD says them: perfect landings are taught on run 3.)
  const good = runs < LANDING_RUN;
  if (m.perfects > 0) run.append(row(td(good ? 'details.run.good' : 'details.run.perfects'), said(fmt(m.perfects), 'perfects')));
  if ((m.bestStreak ?? 0) >= 3) run.append(row(td(good ? 'details.run.goodRow' : 'details.run.inARow'), fmt(m.bestStreak ?? 0)));
  if (m.maxAir >= 1.5) run.append(row(td('details.run.air'), said(seconds(m.maxAir), 'maxAir')));
  const lad = reach.ladder ? m.ladder : null;
  if (lad) {
    const place = lad.top ? td('details.run.top') : lad.rank !== null ? td(lad.up > 0 ? 'details.run.placeUp' : 'details.run.place', { place: ordinal(lad.rank), of: lad.of, up: lad.up }) : td('details.run.notYet');
    run.append(row(td('details.run.ladder', { mountain: m.mountain }), place));
    if (lad.moment) run.append(row(curly(lad.moment), lad.gifts > 0 ? giftsN(lad.gifts) : null));
    run.append(row(td('details.run.medals'), medalWords(lad.medals)));
  }
  if (reach.stars && m.mastery) run.append(row(td('details.run.stars'), td(m.mastery.fresh.length ? 'details.run.starsNew' : 'details.run.starsOf', { got: m.mastery.got, of: m.mastery.of, fresh: m.mastery.fresh.length })));
  body.append(section(td('details.sec.run'), run));

  // What it paid: a sum and one line (round 10). The gifts and the XP, then what most of the XP was for. A first
  // finish says the gifts and their one line only: the level joins from the second run.
  const sp = m.spine ?? null;
  const xp = sp ? sp.ticks.reduce((s, t) => s + t.xp, 0) : 0;
  // (Round 12, r1: the ad doubles the run's lines, finish and passes, never a new best's pay, so a doubled run says the
  // two apart: "+90 gifts from the run, doubled" and "+31 gifts for a new best time, not doubled". n31, n48.)
  const bestPaid = Math.max(0, m.bestPaid ?? 0);
  const sum = h(
    'div',
    'gs10-paid',
    h('span', 'gs9-gift-n gs10-paid-gifts', ico9('gift'), h('span', 'gs9-num', td(m.doubled ? 'details.paid.doubled' : 'details.paid.gifts', { n: fmt(m.doubled ? Math.max(0, m.giftsEarned - bestPaid) : m.giftsEarned) }))),
    // (Round 11, teach1: XP is named from run 11, game/reached.ts XP_RUN.)
    sp && !first && xp > 0 && xpNamed(m.runs ?? Infinity) ? h('span', 'gs10-paid-xp gs9-num', td('details.paid.xp', { n: fmt(xp) })) : null,
  );
  const lines: Array<Node> = [];
  const most = sp && !first ? [...sp.ticks].sort((a, b) => b.xp - a.xp)[0] : null;
  // (Round 12, r1, n11: the card says what gifts are for on a save's first results; Details does not say it twice.)
  if (first && !(paidTotal(m) > 0 && (m.runs ?? Infinity) <= GIFTS_SAID_RUNS)) lines.push(notP(td('details.paid.first')));
  else if (most) lines.push(notP(td('details.paid.most', { what: paidFor(most) })));
  // (Round 12, r1 item 8: what the new best time paid, after "Most of it for…", which is the XP's: n50.)
  if (bestPaid > 0) lines.push(notP(td(m.doubled ? 'details.paid.bestKept' : 'details.paid.best', { gifts: fmt(bestPaid) })));
  // (Round 10, wave B, DECISIONS 425: every other gift the run paid, a line each, and the total: paid.ts. A prize of
  // gifts is said there, not under Opened.)
  for (const l of paidLines(m, reach)) lines.push(notP(l));
  if (!first) {
    // (Round 10, wave B, the fifth reader round: a system opened says its word list name, and only once it is named, as
    // the books say it: "The Spirit Album" at run 3 and "Daily contracts" at run 2 were terms before their time.)
    // (Round 11, clear3: a mountain by its short name, as the card above says it: "Frostfang Glacier" read as a second place.)
    const opened = [...(m.unlockedMountains ?? []).map((u) => shortMountain(u.name)), ...(sp?.opened ?? []).filter((r) => r.kind !== 'open' && r.kind !== 'gifts').map((r) => (r.kind === 'feature' ? prizeWords(r, reach) : prize(r))).filter((x): x is string => !!x)];
    if (opened.length) lines.push(notP(td('details.opened', { list: opened.join(', ') })));
    if (reach.album && sp?.stickers.length) lines.push(notP(td('details.stickers', { n: sp.stickers.length })));
    if (runs >= DAILY_FROM_RUNS && sp?.contracts.met.length) lines.push(notP(sp.contracts.bonus ? td('details.goals.all') : td('details.goals', { n: sp.contracts.met.length })));
    if (reach.league && sp?.league && sp.league.place !== null) lines.push(notP(td('details.league', { place: ordinal(sp.league.place) })));
    if (sp?.flame.lit && sp.flame.streak >= 2) lines.push(notP(td('details.streak', { n: sp.flame.streak })));
    if (sp?.flame.emberEarned) lines.push(notP(td('details.spare')));
  }
  // The next unlock, and the way into the garage when a sled is ready there.
  const u = m.nextUnlock ?? null;
  // (Round 11, clear3: by the name the results and the title give it: "Frostfang Glacier" here beside "Frostfang opened" read as
  // two places.)
  if (u?.kind === 'mountain') lines.push(notP(td('details.next.mountain', { from: mountainShort(u.from), mountain: shortMountain(u.name) })));
  else if (u?.kind === 'sled' && !first) {
    // (The garage's price, which nextUnlock carries since the shop lane; sim/sleds.ts keeps an older one.)
    // (The garage's price, which nextUnlock carries for a sled.)
    const price = u.price ?? 0;
    // (As the garage says what a piece waits on: "600 gifts, 93 more to go".)
    if (u.gifts > 0) lines.push(notP(price ? td('details.next.sled', { sled: u.name, price: fmt(price), left: fmt(u.gifts) }) : td('details.next.sledLeft', { sled: u.name, left: fmt(u.gifts) })));
    else lines.push(h('div', 'gs9-det-act', notP(td('details.next.ready', { sled: u.name })), b9(ctx, 'secondary', td('details.next.open'), { icon: 'sledBold', fk: 'det-garage', aria: td('details.next.openAria', { sled: u.name }), onClick: () => acts.garage(u.piece) })));
  }
  body.append(section(td('details.sec.paid'), sum, ...lines));

  // The missions, each with its progress in words.
  if (m.missions.length > 0) {
    const mis = h('ul', 'gs9-list');
    for (const mv of m.missions) {
      const [v, t] = progFigures(Math.min(mv.progress, mv.target), mv.target, mv.dp);
      // (Round 12, R1, R5: a score mission says this run's points too: the run no longer counts them in its first ten.)
      // (Round 12, r1, n50: only when this run is below the best the mission counts, or it says one figure twice.)
      const runPts = !mv.done && mv.id?.startsWith('score') && m.score > 0 && Math.round(m.score) < Math.min(mv.progress, mv.target) ? fmt(Math.round(m.score)) : null;
      // (Round 11, clear4: before run 3 the HUD says a perfect landing "Good landing": the mission says it so. "Land 2
      // jumps perfectly" stood beside a run whose HUD had never said "perfect".)
      const text = runs < LANDING_RUN && mv.text === tm('mission.perfect', { n: mv.target }) ? tm('mission.perfect.early', { n: mv.target }) : mv.text;
      const li = row([h('span', 'gs9-check', mv.done ? ico9('check') : null), text], mv.done ? (mv.justCompleted ? h('span', '', td('details.mission.doneNow'), giftsN(mv.reward)) : td('details.mission.done')) : runPts ? td('details.mission.ofRun', { v, t, run: runPts }) : td('details.mission.of', { v, t }), mv.done ? 'is-done' : '');
      mis.append(li);
    }
    const swap = acts.swap;
    const sw = swap ? b9(ctx, 'quiet', td('details.mission.swap'), { icon: 'flag', fk: 'swap', aria: td('details.mission.swapAria', { text: swap.text }), onClick: () => acts.onSwap(swap.id) }) : acts.swapped ? notP(td('details.mission.swapped')) : null;
    body.append(section(td('details.sec.missions'), mis, sw));
  }

  // Keep this run: the reel, the clip, the link; and a wreck's ride home.
  const keep = h(
    'div',
    'gs9-det-acts',
    acts.watch ? b9(ctx, 'secondary', td('details.keep.watch'), { icon: 'video', fk: 'reel', onClick: () => acts.watch?.() }) : null,
    acts.clip ? b9(ctx, 'secondary', td('details.keep.clip'), { icon: 'clip', fk: 'clip', onClick: () => acts.clip?.() }) : null,
    acts.photo ? b9(ctx, 'secondary', td('details.keep.photo'), { icon: 'camera', fk: 'photo', onClick: () => acts.photo?.() }) : null,
    acts.challenge,
    m.canRideHome ? b9(ctx, 'secondary', td('details.keep.home'), { icon: 'ghost', fk: 'homeward', onClick: () => hd.onRideHome?.() }) : null,
  );
  if (keep.childElementCount > 0) body.append(section(td('details.sec.keep'), keep));

  // And the same one button at its foot, so Details never has to be closed to ride. (Round 9, the polish lane: the
  // sheet's own foot, under the list it ends, not over its last rows: openDetails puts it there.)
  const bw = storyButton(m);
  // (The recheck's n14: as the story's own: the smaller size from LONG_LABEL, and a reason never ending on one word.)
  const t = h('span', 'gs9-go-t', h('span', 'gs9-go-v', bw.label), bw.why ? h('span', 'gs9-go-why', keepLast(bw.why)) : null);
  t.querySelector('.gs9-go-v')?.setAttribute('translate', 'no');
  const key = acts.mode === 'touch' ? null : acts.mode === 'gamepad' ? padBtn(tr('results.pad.go')) : kbd(tr('results.key.go'));
  key?.setAttribute('aria-hidden', 'true');
  const again = b9(ctx, 'primary', [t, key], { icon: 'play', fk: 'again-det', sound: 'confirm', gameKey: true, aria: bw.aria, cls: `gs9-go${[...bw.label].length >= LONG_LABEL ? ' is-long' : ''}`, onClick: () => hd.onRunAgain() });
  if (key) again.setAttribute('aria-keyshortcuts', 'Space');
  return h('div', 'gs9-det-go', again);
}

const notP = (...t: Array<string | Node>): HTMLParagraphElement => {
  const p = h('p', 'gs9-det-p', ...t);
  p.setAttribute('translate', 'no');
  return p;
};

/** A gift figure with its word and the gift's glyph, in marigold wherever it stands, as the results, the Garage door
 *  and the garage draw it (ART.md 1; round 9, the polish lane): "77 gifts", "600 gifts". */
const giftsN = (n: number, tail = ''): HTMLSpanElement => h('span', 'gs9-gift-n', ico9('gift'), h('span', 'gs9-num', tail ? td('details.giftsTail', { n: fmt(n), tail }) : td('details.gifts', { n: fmt(n) })));
