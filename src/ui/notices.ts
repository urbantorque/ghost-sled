import type { FirstKind, GhostKind, MountainCard, ToastTone } from './contract';
import { ChaosEvent, eventInfo } from '../sim/chaos';
import { skyOf } from './art';
import { h, type Kid } from './dom';
import { fmt, kindCls, ordinal } from './fmt';
import { icon, type IconName } from './icons';
import { EASE_OUT, play, SPRING } from './motion';
import { ride } from './presence';
import { tr } from './deck/hud';
import { FINISH_RESULTS_MS } from '../game/beats';
import { REVEAL_TIMING } from './timing';
import { DEST, NEWS_MS, RANK, voice as theVoice, type Ask, type Voice } from '../game/voice';

// The one card slot (round 10, D3): at most one card at a time in a run, docked over the race pill at top centre (the
// pill waits under it, and the combo and the callout line step down only by the card's extra height). Every card is
// one shape (ink at 86%, the 18 px radius, the inner hairline) in one of three sizes, wears at most one glyph from the
// game's own family, and moves one way: in from the top edge, 10 px and from nothing, over --dur-enter (a danger over
// --dur-tap), and out the way it came.
//
//   small   a stage, a race starting, a notice: its title, and a quiet line under it
//   middle  a thing met for the first time (the lantern on run 2): its glyph on a marigold disc, its name, one line
//   large   a set piece: its name, what to do in marigold, then its chip (the same card a step down) while it runs
//   danger  an event's warning: solid ink, the full off-white edge, its glyph bare
//
// The order, highest first: a danger, a set piece (and an event's finale, a legend, the finish), a race starting, a
// first time, a stage or a notice. A higher card takes the slot (the lower goes back and waits); a lower one waits. A
// race, a stage or a notice that has waited 3 s is dropped; a first time waits up to 5 s for the snow, out of a set
// piece, then goes. Missions, rewards and unlocks never show in a run: they wait for the results, which say them.
// Nothing here takes pointer events.
//
// Outside a run (the results, the title) the slot still carries the game's feedback ("Challenge link copied").

const NOTE_MS = 2000;
const RACE_MS = 2000;
const FIRST_MS = 2000;
const FINALE_MS = 2000;
const WARN_MS = 2000;
const STAGE_MS = 2000;
/** A set piece's chip holds the slot while its verb plays (a race, the longest, runs about 12 s); its result after. */
const LIVE_MS = 30000;
const RESULT_MS = 1800;
/** The finish card holds until the results cover it: the finish's wait and 0.4 s more, round 11's margin. (Round 12, the
 *  main lane at q1's merge, DECISIONS 465: the router hands it b1's finishWaitMs, 3 s, or 4.5 s for a close finish.) */
const FINISH_MARGIN_MS = 400;
/** A legend's card: about one run in ten has one, and its line is a dozen words, so it is given a little longer. */
const LEGEND_MS = 2600;
/** Shortest time a card stays up once shown, even with others waiting. */
const MIN_MS = 900;
/** A legend's card is not hurried off as other cards are: its name and its line are read once in ten runs. */
const LEGEND_MIN_MS = 2000;

/** The least a card of this kind stays up once shown, whatever waits behind it (ms). */
export function minShowMs(type: string): number {
  // (Round 11, first2: a first-time card keeps its whole time: hurried by the next, "Combo +21,350 / Moves fill it too"
  // was gone in under a second.)
  return type === 'legend' ? LEGEND_MIN_MS : type === 'first' ? FIRST_MS : MIN_MS;
}
/**
 * Round 11 (the main lane at qa's merge, DECISIONS 444): a card that outranks the one on stage waits behind it instead,
 * for the rest of its least time. Only an event's finale behind a stage card: at a stage gate "Train ridden: 7.6 s" cut
 * the Stage 1 card 0.3 s after it went up, and the two crossed in one fade, neither readable (qa's train pair, both forms).
 */
export function waitsBehind(next: string, cur: string, upMs: number): boolean {
  return next === 'finale' && cur === 'stage' && upMs < minShowMs(cur);
}
/** The grudge toast and the grudge pass arrive in the same tick: within this window they merge. */
const MERGE_MS = 400;
const MAX_QUEUE = 3;
/**
 * How long the crash beat's latch keeps a mission, unlock or grudge card off the slot. The results always open within
 * CRASH_PACK_MAX_MS (1,600 ms) of the crash and clear it there; the latch still runs out on its own, so a Run Again
 * during the crash beat (which never passes the results) starts a run whose cards all go up.
 */
const CRASH_QUIET_MS = 2500;
/** A first-time card waiting for the snow (not airborne, not under a set piece) looks again this often. */
const FIRST_RETRY_MS = 250;
/** Round 11: a tip waits this long after a first-time card has gone (the card first, its tip after it). */
const TIP_GAP_MS = 1200;
/** Round 11 (clear4): a race card's first moment (ms), when no tip starts under it. */
const RACE_QUIET_MS = 1500;
/** Round 11 (clear5, DECISIONS 441): inside this many metres of a charm gate not yet ridden, its arches' tags win over a
 *  stage card and a pass line (Notices.archAhead, Fx.archNear). The tags are full from 80 m (archtags.ts). */
export const ARCH_WIN_M = 60;
/** Round 12 (q1): the finish card's Voice id, one for the run's finish whether it has asked yet or not: "Finish +N" and
 *  the score ride under it (beatsui.ts; the critics' recheck n17, n19). */
export const FINISH_CARD = 'card:finish';
/** Round 12 (q1): the combo's first-time card's Voice id ("Combo +4,236 / Moves fill your lantern"), the paid line in a
 *  card's form: from run 11 the score rides under it, and the paid chip, as they ride a paid line (beatsui.ts bank). */
export const COMBO_CARD = 'card:f:combo';

// The order, highest first. They index MAX_WAIT, so they stay consecutive integers.
const P_DANGER = 4; // an event's warning
const P_SET = 3; // a set piece, an event's finale, a legend, the finish
const P_RACE = 2; // a race starting (a rider named at the start, a race to a line of light, a duel)
const P_FIRST = 1; // a thing met for the first time
const P_NOTE = 0; // a stage, a notice

/** How long each priority may wait in the queue before it is stale and dropped (D3: a race, stage or notice 3 s). */
const MAX_WAIT = [3000, 5000, 3000, 6000, 2500];
/** Round 12 (q1): a stage card's wait, in the queue and asking the Voice alike (the critics' recheck n39: the queue
 *  pruned it at its priority's 3 s, the Voice's ask said 4 s). */
const STAGE_WAIT_MS = 4000;
/** How long a card may wait for the slot. */
const waitOf = (b: { spec: Spec; pri: number }): number => (b.spec.type === 'stage' ? STAGE_WAIT_MS : MAX_WAIT[b.pri]);

const TOAST_ICON: Record<ToastTone, IconName | null> = {
  ghost: 'ghost',
  grudge: 'ghost',
  mission: 'flag',
  gift: 'gift',
  warn: 'alert',
  info: null,
  finale: 'flag',
  unlock: 'snowflake',
};

const TOAST_PRI: Record<ToastTone, number> = {
  grudge: P_RACE,
  mission: P_NOTE,
  gift: P_NOTE,
  finale: P_SET,
  unlock: P_NOTE,
  warn: P_NOTE,
  ghost: P_NOTE,
  info: P_NOTE,
};

/** Tones that are a mission, a reward or an unlock: in a run they wait for the results. */
const REWARD_TONES = new Set<ToastTone>(['mission', 'gift', 'unlock']);

export const EVENT_ICON: Record<ChaosEvent, IconName> = {
  [ChaosEvent.None]: 'alert',
  [ChaosEvent.Avalanche]: 'avalanche',
  [ChaosEvent.Yeti]: 'yeti',
  [ChaosEvent.GiftStorm]: 'giftstorm',
  [ChaosEvent.GhostTrain]: 'ghosttrain',
};

type Spec =
  | { type: 'toast'; text: string; tone: ToastTone; sub?: string; name?: string; note?: string; why?: string; biome?: MountainCard['biome']; nemesis?: boolean; said?: string }
  | { type: 'warn'; text: string; event: ChaosEvent }
  | { type: 'finale'; text: string; sub: string | null; event: ChaosEvent }
  | { type: 'stage'; name: string; time: string; ghost: StageGhost | null; best: string | null; num: string | null }
  /** A set piece: its title as it comes up with the line to play, or its score as it is ridden out. */
  | { type: 'marquee'; name: string; line: string; score: string | null; clean: boolean; live?: boolean; won?: boolean }
  /** A legend moment, as it comes up: the rarest card in the slot. */
  | { type: 'legend'; name: string; line: string }
  | { type: 'finish'; time: string; rank: number; of: number; close?: FinishClose }
  /** A race starting: who, and what to do ("Catch Old Wren", "Beat Juno in 300 m"); `chase`, the rider a "Catch" names. */
  /** goal (round 12, q2, R1): the run's goal's own card: dropped, the results pay it off. */
  | { type: 'race'; text: string; sub?: string; kind: GhostKind; chase?: string; goal?: boolean }
  /** A thing met for the first time: its glyph, its name and one line of what it does. */
  | { type: 'first'; what: FirstKind; glyph: IconName; text: string; sub: string };

/** Round 12 (q2, R3): a close finish's words on its card: who crossed first and by how much ("You beat Juno Vale by
 *  0.2 s"), the rider's kind for its colour, and when they may show (performance.now()): after the beat's hold, never over
 *  it. `shown` once they are on the card. */
export interface FinishClose {
  won: boolean;
  name: string;
  kind: GhostKind;
  gap: string;
  /** Under a tenth: the clocks read the same ("Juno Vale just ahead"), `gap` empty. */
  hair?: boolean;
  at: number;
  shown?: boolean;
}

/** A stage line's split against a rider: its words, the rider's kind, and (round 11, clear4) the name inside the words and
 *  whether the gap is ahead or behind, so the name wears its kind's colour and the gap the card's tone. */
export interface StageGhost {
  text: string;
  kind: GhostKind;
  name?: string;
  tone?: 'ahead' | 'behind' | 'level';
}

interface Banner {
  spec: Spec;
  pri: number;
  /** Same key = same card: a repeat refreshes it instead of queueing a copy. */
  key: string;
  ms: number;
  /** Arrival time. */
  at: number;
  el: HTMLElement | null;
  /** Time it went on stage, 0 while queued. */
  shown: number;
  /** Planned exit time while on stage. */
  end: number;
  /** Round 12 (q1): its id with the Voice while it asks or stands; whether it is waiting for the Voice, and was granted. */
  vid?: string;
  asking?: boolean;
  granted?: boolean;
  /** Round 12 (q1): it has been on stage (a first-time card cleared before it ever was is un-marked: onUnshown). */
  seen?: boolean;
}

/**
 * Round 12 (q1): a card to the Voice (game/voice.ts): its rank, how long it may still wait (what is left of its queue's
 * wait), and where its fact goes if it never goes up. Your own fall or save, the finish and an event's warning are right
 * of way, never dropped in the run. A first-time card and an event's finale wait out the avalanche's chase.
 */
export function cardAsk(b: { spec: Spec; pri: number; key: string; at: number }, now: number): Omit<Ask, 'id'> {
  const s = b.spec;
  const left = (ms: number): number => Math.max(0, ms - (now - b.at));
  const words = s.type === 'stage' || s.type === 'legend' ? s.name : s.type === 'marquee' ? `${s.name} ${s.line}` : s.type === 'finish' ? 'finish' : s.text;
  switch (s.type) {
    case 'finish':
      return { place: 'top', rank: RANK.fall, right: true, words, wait: 1000, dest: DEST.results };
    case 'first':
      // (Your first save's or fall's card is your crash's: no rider's name comes up while it stands.)
      // (The fall limit's card, asked at the get-up, hushes them for the fall line's 1.5 s only: DECISIONS 458, the critics'
      // recheck n36.)
      return s.what === 'ward' || s.what === 'falls' ? { place: 'top', rank: RANK.fall, right: true, words, wait: 1000, dest: DEST.results, hush: 'name', hushMs: s.what === 'falls' ? NEWS_MS : undefined } : { place: 'top', rank: RANK.first, words, wait: left(MAX_WAIT[P_FIRST]), dest: DEST.howTo, outlasts: 'danger' };
    // (The hazard's warning ("Avalanche! Outrun it") is the danger's: it goes at once, over any card, and is never dropped:
    // the wall moves 3 s after it.)
    case 'warn':
      return { place: 'top', rank: RANK.danger, right: true, words, wait: left(MAX_WAIT[P_DANGER]), dest: DEST.details };
    // (An event's finale waits out the chase it ends. Dropped, it is a row in Details' Your Run (app.ts frameRun keeps
    // each finale's line, results.ts draws it): DECISIONS 465 and 467, at r1's merge. Until then it was lost.)
    case 'finale':
      return { place: 'top', rank: RANK.piece, words, wait: left(MAX_WAIT[P_SET]), dest: DEST.detailsRun, outlasts: 'danger' };
    case 'marquee':
    case 'legend':
      return { place: 'top', rank: RANK.piece, words, wait: left(MAX_WAIT[P_SET]), dest: DEST.details };
    case 'race':
      return { place: 'top', rank: RANK.raceCard, sys: 'race', words, wait: left(MAX_WAIT[P_RACE]), dest: s.goal ? DEST.results : DEST.pill };
    case 'stage':
      return { place: 'top', rank: RANK.stage, words, wait: left(STAGE_WAIT_MS), dest: DEST.splits };
    default:
      // (In a run an 'info' toast is the Trial's twist as it starts: its rule is on the title's Trial card, read before
      // Ride. The critics' recheck n9: it was sent to the results, where a twist's rule is no use.)
      return s.tone === 'grudge' ? { place: 'top', rank: RANK.raceCard, sys: 'race', words, wait: left(MAX_WAIT[P_RACE]), dest: DEST.pill } : { place: 'top', rank: RANK.stage, words, wait: left(MAX_WAIT[P_NOTE]), dest: s.tone === 'info' ? DEST.trial : DEST.results };
  }
}

/** Round 12 (q1): a card of right of way with the Voice (cardAsk): your own fall or save, the finish, an event's warning. */
function rightOfWay(s: Spec): boolean {
  return s.type === 'finish' || s.type === 'warn' || (s.type === 'first' && (s.what === 'ward' || s.what === 'falls'));
}

/** Round 12 (q1): what a card the Voice dropped unseen says to a screen reader: its words and its line. */
export function srWords(s: Spec): string {
  if (s.type === 'finish') return '';
  const w = s.type === 'stage' ? `${s.name} ${s.time}` : s.type === 'legend' || s.type === 'marquee' ? `${s.name}. ${s.line}` : s.text;
  const sub = s.type === 'toast' || s.type === 'race' || s.type === 'first' || s.type === 'finale' ? (s.sub ?? '') : '';
  return sub ? `${w}. ${sub}` : w;
}

export class Notices {
  readonly el: HTMLElement;
  readonly revealSlot: HTMLElement;
  private readonly stage: HTMLElement;
  /** Event warnings are announced here, a sibling of the polite stage (never nested in it). */
  private readonly alertEl: HTMLElement;
  /** Round 12 (q1): a card the Voice dropped unseen is still heard, politely, here (its fact, srWords). */
  private readonly srEl: HTMLElement;
  private cur: Banner | null = null;
  private queue: Banner[] = [];
  private timer = 0;
  private retry = 0;
  /** Round 12 (q2): a close finish's words wait for the beat's hold (FinishClose.at). */
  private closeTimer = 0;
  private bandOn = false;
  /** Bumped whenever the slot is claimed or released, so a stale exit's release is ignored. */
  private bandToken = 0;
  private bandH = -1;
  /**
   * The crash beat holds the slot for the pack riding past the wreck (yieldToCrash) until the results
   * clear it: a mission, unlock or grudge card arriving meanwhile never goes up. The latch lapses
   * CRASH_QUIET_MS after crashedAt even if nothing clears it.
   */
  private crashed = false;
  /** When yieldToCrash latched, in performance.now() time. */
  private crashedAt = 0;
  /** A run is being ridden (UI.showHud): missions, rewards and unlocks wait for the results. */
  private inRun = false;
  /** Round 11 (clear5): seconds until the rider is ARCH_WIN_M from the next charm gate not yet ridden (0 inside it,
   *  Infinity with none): a stage card that would not have its whole time before then waits for the gate. */
  private archS = Infinity;
  /** Called when a card or the reveal comes or goes (the occluder cache). */
  onLayout: () => void = () => undefined;
  /** Round 12 (q1): the Voice a card asks before it goes up (game/voice.ts); off outside a run. */
  voice: Voice = theVoice;
  private seq = 0;

  constructor(private readonly parent: HTMLElement) {
    this.el = h('div', 'gs-notices');
    this.revealSlot = h('div', 'gs-slot');
    this.stage = h('div', 'gs-stage');
    this.stage.setAttribute('role', 'status');
    this.stage.setAttribute('aria-live', 'polite');
    this.alertEl = h('div', 'gs-sr');
    this.alertEl.setAttribute('aria-live', 'assertive');
    this.alertEl.setAttribute('aria-atomic', 'true');
    this.srEl = h('div', 'gs-sr');
    this.srEl.setAttribute('aria-live', 'polite');
    this.srEl.setAttribute('aria-atomic', 'true');
    this.el.append(this.stage, this.revealSlot, this.alertEl, this.srEl);
    parent.append(this.el);
    // The reveal card holds the slot at run start; whatever queued behind it goes up once it leaves.
    // While it is up, the combo and the callout line under it wait (gs-reveal-on).
    new MutationObserver(() => {
      this.onLayout();
      this.parent.classList.toggle('gs-reveal-on', this.revealSlot.childElementCount > 0);
      // (Round 12, q1: the mood's reveal holds the top while it is up; the start hold, app.ts liftStart, timed it.)
      // (Its picture plays out: nothing takes it, and right of way stands beside it, so it is counted until it goes.)
      // (Round 12, q2: its lines come over up to REVEAL_TIMING.T_GOAL, and the 1.5 s runs from the last: the card says when
      // its last lands, reveal.ts, the critics' recheck v4; counted again from its timeline's start, revealStart, k3.)
      if (this.revealSlot.childElementCount > 0) {
        const tail = Number((this.revealSlot.firstElementChild as HTMLElement | null)?.dataset?.tail);
        this.voice.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true, tail: Number.isFinite(tail) && tail > 0 ? tail : REVEAL_TIMING.T_GOAL });
      }
      else {
        this.voice.done('reveal');
        // (Round 12, q2, decision 8 at the critics' recheck: what the reveal hid is not shown again as it leaves.)
        this.onRevealGone?.();
      }
      if (!this.cur && this.revealSlot.childElementCount === 0) this.next();
    }).observe(this.revealSlot, { childList: true });
    // The card's height drives how far the combo and the callout line step down: observed, never read after a write.
    // The write and onLayout wait for the next frame: inside this observer pass they resized what the observers watch,
    // and the browser reported "ResizeObserver loop completed with undelivered notifications".
    if (typeof ResizeObserver === 'function') {
      let raf = 0;
      new ResizeObserver((entries) => {
        const e = entries[entries.length - 1];
        const hgt = Math.round(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height);
        if (hgt === this.bandH) return;
        this.bandH = hgt;
        if (raf !== 0) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          this.parent.style.setProperty('--band-h', `${this.bandH}px`);
          this.onLayout();
        });
      }).observe(this.stage);
    }
  }

  /** A run starts or ends (UI.showHud, UI.hideHud): in a run, missions, rewards and unlocks wait for the results. */
  setRun(on: boolean): void {
    this.inRun = on;
  }

  toast(text: string, tone: ToastTone, sub?: string): void {
    if (this.inRun && REWARD_TONES.has(tone)) return;
    // (A grudge-tone toast in a run is a duel's start line: a race starting.)
    this.push({ spec: { type: 'toast', text, tone, sub }, pri: TOAST_PRI[tone], key: `t:${tone}:${text}`, ms: tone === 'grudge' ? RACE_MS : NOTE_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /**
   * A race starting: a rider named at the start ("Catch Old Wren", with `chase` the rider's name), or a race to a line
   * of light ("Beat Juno in 300 m").
   */
  race(text: string, kind: GhostKind, sub?: string, chase?: string, goal = false): void {
    const t = text.trim();
    if (t === '') return;
    this.push({ spec: { type: 'race', text: t, sub, kind, chase, ...(goal ? { goal } : {}) }, pri: P_RACE, key: `r:${t}`, ms: RACE_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /**
   * A rider was passed: a "Catch" card naming them is no longer true, so it goes, from the queue or off the slot at once
   * (the way it came; whatever waits goes up).
   */
  passed(name: string): void {
    const stale = (b: Banner): boolean => b.spec.type === 'race' && b.spec.chase === name;
    this.queue = this.queue.filter((q) => !stale(q));
    const cur = this.cur;
    if (cur && stale(cur)) this.arm(cur, performance.now());
  }

  /**
   * A thing met for the first time on the save (round 11, teach1): the lantern lit ("Lantern lit / Gold lights fill
   * it"), the first ward ("Your lantern saved you / It took the crash"), the first combo paid ("Combo +4,296 / Moves
   * fill your lantern", in place of its callout). It shows only on the snow and out of a set piece, within 5 s of its
   * moment, or not at all. While a set piece holds the slot it is refused (false), so the game says it at the next
   * one instead; the ward's line and the combo's callout then say this one. The tip that teaches its control (hint.ts)
   * waits until it has gone.
   */
  first(what: FirstKind, n = 0): boolean {
    if (this.liveChip() || this.cur?.pri === P_SET || this.cur?.pri === P_DANGER) return false;
    // (Round 11, first2: a first-time card goes up now or is refused, so the game asks again (the lantern's while a cell
    // is lit, the save's at the next save, the combo's at the next combo) and a save is never told it has met a card it
    // never saw. Queued, "Lantern lit" waited in the air and behind a race card and went stale unseen, and "Your lantern
    // saved you / It took the crash" stood 4 s after its save over a wipeout.)
    // (Round 11, clear3: the fall limit's is asked at the get-up, and the tumble's last frame is often off the snow: in
    // the air it was refused, and the third reading met "2 falls left" bare.)
    // (Round 11, clear4: the save's own card goes up on the first save, in the air and over a race card, a stage or another
    // first-time card, which goes back and waits. Refused, it came on the second crash, and the first save was a callout
    // in a pile-up of nine lines.)
    const ward = what === 'ward';
    if (ward ? this.revealSlot.childElementCount > 0 : (ride.air && what !== 'falls') || this.revealSlot.childElementCount > 0 || (this.cur && (this.cur.pri >= P_FIRST || this.cur.spec.type === 'first'))) return false;
    // (Round 11, clear3: the fall limit's, on the save's first fall that counts: its count and what running out means.)
    const [text, sub] = what === 'lantern' ? [tr('card.lantern.title'), tr('card.lantern.line')] : what === 'ward' ? [tr('card.ward.title'), tr('card.ward.line')] : what === 'falls' ? [tr('hud.call.falls', { n }), tr(n > 0 ? 'card.falls.line' : 'card.falls.last')] : [tr('card.combo.title', { n: fmt(n) }), tr('card.combo.line')];
    this.push({ spec: { type: 'first', what, glyph: what === 'falls' ? 'sled' : 'lantern', text, sub }, pri: P_FIRST, key: `f:${what}`, ms: FIRST_MS, at: performance.now(), el: null, shown: 0, end: 0 }, ward);
    if (what === 'combo') this.comboN = n;
    return true;
  }

  /** Round 12 (q4): the figure the combo's first-time card says ("Combo +1,240"), the first bank's. */
  private comboN = -1;

  /** Round 12 (q4, the critic's M6): whether the combo's first-time card is up or waiting and says this pay: a bank made
   *  while it stands is another pay, and its chip stands beside the card, not given way to it. */
  comboCardSays(points: number): boolean {
    return this.hasFirst('combo') && Math.round(this.comboN) === Math.round(points);
  }

  /** Round 11: a first-time card of this kind is up or waiting (its line on the callout would say it twice). */
  hasFirst(what: FirstKind): boolean {
    return this.find((b) => b.spec.type === 'first' && b.spec.what === what) !== null;
  }

  /** When the last first-time card left the slot (performance.now()), for the tips' gap after it. */
  private firstGoneAt = -1e9;

  /**
   * Round 11 (teach1, T3): quiet enough for a tip. No danger, set piece or first-time card on the slot or waiting, and
   * none gone in the last TIP_GAP_MS (the card first, its tip after it). A race card, a stage or a notice may stand.
   */
  tipQuiet(): boolean {
    const now = performance.now();
    const cur = this.cur;
    if (cur && (cur.pri === P_DANGER || cur.pri === P_SET || cur.pri === P_FIRST)) return false;
    if (this.queue.some((q) => q.pri === P_DANGER || q.pri === P_SET || q.pri === P_FIRST)) return false;
    if (this.revealSlot.childElementCount > 0) return false;
    return now - this.firstGoneAt >= TIP_GAP_MS;
  }

  /**
   * Round 11 (clear5, DECISIONS 441): the next charm gate not yet ridden is `m` metres ahead (Infinity: none, or no tags
   * this run) at `speed` m/s. Inside ARCH_WIN_M its arches' tags win over a stage card: a stage card on the slot then
   * goes (back to wait, if it has not had MIN_MS), and one that would not have its whole time before then waits for the
   * gate and goes up once it is ridden. Stage 1's card came up 100 m before Pinecrest's second gate and stood over its
   * tags until 15 m out. Returns whether the rider is inside ARCH_WIN_M (the callout line's pass words hold too).
   */
  archAhead(m: number, speed: number): boolean {
    const was = this.archS;
    const now = performance.now();
    // (A stage card held so far keeps its moment up to now: its wait starts at the gate. Prune does the same.)
    for (const q of this.queue) {
      if (!this.held(q)) continue;
      q.at = now;
      if (q.spec.type === 'stage') q.spec.ghost = null;
    }
    this.archS = m <= ARCH_WIN_M ? 0 : Number.isFinite(m) ? (m - ARCH_WIN_M) / Math.max(1, speed) : Infinity;
    const cur = this.cur;
    if (was > 0 && this.archS === 0 && cur && cur.spec.type === 'stage' && (cur.el !== null || cur.asking)) {
      window.clearTimeout(this.timer);
      this.cur = null;
      this.unask(cur);
      const wasUp = cur.el !== null;
      if (cur.el) this.exit(cur.el, cur.spec.type, true);
      cur.el = null;
      // (One still asking goes back with its own time and waits for the gate: the critics' recheck n20, it vanished.)
      if (!wasUp) {
        cur.at = now;
        cur.shown = 0;
        this.enqueue(cur, true);
      } else if (now - cur.shown < MIN_MS) {
        cur.ms = Math.max(MIN_MS, cur.end - now);
        cur.at = now;
        cur.shown = 0;
        this.enqueue(cur, true);
      }
      this.next();
      this.syncLive();
    } else if (was < this.archLead() && this.archS >= this.archLead() && !this.cur) this.next();
    return this.archS === 0;
  }

  /** The time a stage card needs on the slot (s): one with less than this before the arches' window waits for the gate. */
  private archLead(): number {
    return STAGE_MS / 1000;
  }

  /** Round 11 (clear5): a stage card waiting for a charm gate's arches (archAhead). */
  private held(b: Banner): boolean {
    return b.spec.type === 'stage' && this.archS < this.archLead();
  }

  /** Round 11 (clear4): a race card on stage for less than RACE_QUIET_MS, or waiting: no tip starts under it. */
  raceCard(): boolean {
    const cur = this.cur;
    if (cur && cur.pri === P_RACE && (cur.shown === 0 || performance.now() - cur.shown < RACE_QUIET_MS)) return true;
    return this.queue.some((q) => q.pri === P_RACE);
  }

  /**
   * The grudge ghost was just passed. A "Grudge settled" toast in the same tick takes the ghost's name and becomes the
   * rose celebration.
   */
  grudge(name: string): void {
    const now = performance.now();
    const b = this.find((x) => x.spec.type === 'toast' && x.spec.tone === 'grudge' && x.spec.text !== '' && x.spec.sub === undefined && now - x.at <= MERGE_MS);
    if (!b || b.spec.type !== 'toast' || b.spec.name === name) return;
    b.spec.name = name;
    b.spec.said = undefined;
    if (b.el) {
      const fresh = render(b.spec);
      b.el.replaceWith(fresh);
      b.el = fresh;
      enter(fresh, b.spec);
    }
  }

  /**
   * The grudge settled (the director's grudgeSettled beat, which names its ghost): the rose card, "Grudge settled"
   * over the name with the paid gifts beside it. In a run this is a reward and waits for the results (the beat router
   * says the race's side on the callout line instead); it stays for a caller outside a run.
   */
  grudgeSettled(name: string, nemesis: boolean, after: number, paid: number, why?: string): void {
    const c = grudgeCopy(name, nemesis, after, paid, why);
    const text = c.text;
    this.push({
      spec: { type: 'toast', text, tone: 'grudge', sub: c.sub, name, note: c.note, why: c.why, nemesis, said: c.said },
      pri: P_RACE,
      key: `t:grudge:${text}`,
      ms: RACE_MS,
      at: performance.now(),
      el: null,
      shown: 0,
      end: 0,
    });
  }

  /**
   * An event's finale ("Outran the avalanche +2,000 style", "Caught 31 of 48"): the line in the event's role colour and
   * its payoff beside it, with the set pieces.
   */
  finale(text: string, sub: string | null, event: ChaosEvent): void {
    const t = text.trim();
    if (t === '') return;
    this.push({ spec: { type: 'finale', text: t, sub: sub?.trim() || null, event }, pri: P_SET, key: `f:${event}:${t}`, ms: FINALE_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /** A mountain unlocked: its name, with a swatch of its own sky behind the snowflake. In a run it waits for the results. */
  unlock(name: string, biome: MountainCard['biome']): void {
    if (this.inRun) return;
    const text = tr('notice.unlock', { name });
    this.push({ spec: { type: 'toast', text, tone: 'unlock', name, sub: tr('notice.unlock.how'), biome }, pri: P_NOTE, key: `t:unlock:${text}`, ms: NOTE_MS + 400, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /** A legend moment coming up (about one run in ten): its name over its line, on a card of its own. Said once a run. */
  legend(name: string, line: string): void {
    this.push({ spec: { type: 'legend', name, line }, pri: P_SET, key: `l:${name}`, ms: LEGEND_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /** A set piece's card as it comes up, or its score on the way out ("9 of 11 lights · Clean"). */
  marquee(name: string, line: string, score: string | null, clean: boolean): void {
    this.push({ spec: { type: 'marquee', name, line, score, clean }, pri: P_SET, key: `m:${name}:${score ? 'out' : 'in'}`, ms: score ? STAGE_MS - 400 : STAGE_MS + 700, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /**
   * The set piece is under way: its card becomes its chip, the progress of its verb under its name ("Gate 3 of 6", "You
   * lead the cable car"), held over the race pill until it is decided. A new line only rewrites the chip's text, so it
   * never enters again.
   */
  momentLive(name: string, text: string): void {
    const key = `m:${name}:in`;
    const cur = this.cur;
    if (cur && cur.key === key && cur.spec.type === 'marquee') {
      cur.spec.line = text;
      cur.spec.live = true;
      if (cur.el) {
        // The count is for the eye: the card was read as it came up, and the result is said (BeatRouter), so the
        // polite stage does not read "Gate 1 of 6", "Gate 2 of 6" every second.
        cur.el.setAttribute('aria-hidden', 'true');
        cur.el.classList.add('is-live');
        const l = cur.el.querySelector('.gs-mq-l');
        if (l && l.textContent !== text) l.textContent = text;
      }
      this.arm(cur, performance.now() + LIVE_MS);
      this.syncLive();
      return;
    }
    this.push({ spec: { type: 'marquee', name, line: text, score: null, clean: false, live: true }, pri: P_SET, key, ms: LIVE_MS, at: performance.now(), el: null, shown: 0, end: 0 });
    this.syncLive();
  }

  /** The set piece decided: its chip shows the result ("Beat the cable car", "4 of 6 gates") and goes. */
  momentDone(name: string, text: string, won: boolean): void {
    const key = `m:${name}:in`;
    const cur = this.cur;
    if (cur && cur.key === key && cur.spec.type === 'marquee') {
      cur.spec.line = text;
      cur.spec.live = false;
      cur.spec.won = won;
      if (cur.el) {
        cur.el.classList.remove('is-live');
        cur.el.classList.add(won ? 'is-won' : 'is-lost');
        const l = cur.el.querySelector('.gs-mq-l');
        if (l) l.textContent = text;
        if (won) play(cur.el, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 300, easing: SPRING });
      }
      const now = performance.now();
      // (Round 12, q1: the result's time is its own. A chip still waiting for the Voice goes up with it when it is granted
      // (show arms b.ms), not with the live chip's LIVE_MS: Q6's count saw the Ice Bridge's result stand 14 s.)
      cur.ms = RESULT_MS;
      if (cur.asking) {
        this.syncLive();
        return;
      }
      this.arm(cur, now + RESULT_MS);
      // (Round 11, the mech1 lane: the result has its own least time on the slot, counted from now. Counted from when the
      // chip first went up, a card waiting behind it, a race starting, cut the result off the frame it came: a lamplit
      // line lit or a broken one named was never read.)
      cur.shown = now;
      this.hurry(now);
      this.syncLive();
      return;
    }
    this.queue = this.queue.filter((q) => q.key !== key);
    this.push({ spec: { type: 'marquee', name, line: text, score: null, clean: won, won }, pri: P_SET, key: `m:${name}:out`, ms: RESULT_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  stageLine(name: string, time: string, ghost: StageGhost | null, best: string | null, num: string | null = null): void {
    this.push({ spec: { type: 'stage', name, time, ghost, best, num }, pri: P_NOTE, key: `s:${name}`, ms: STAGE_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /** Over the line: the time and your place. Nothing else is news now: the queue goes with it. It holds for the results'
   *  wait (game/beats.ts finishWaitMs) and its margin. */
  finish(time: string, rank: number, of: number, wait = FINISH_RESULTS_MS, close?: FinishClose): void {
    const now = performance.now();
    // (Round 12, q5, qa's sweep: logged to the Voice, not heard: a screen reader heard the last queued card at the line.)
    for (const q of this.queue) this.lose(q, now, true, false);
    this.queue = [];
    this.push({ spec: { type: 'finish', time, rank, of, close }, pri: P_SET, key: 'finish', ms: wait + FINISH_MARGIN_MS, at: performance.now(), el: null, shown: 0, end: 0 });
    // (Round 12, q2: a close finish's words join the card once the beat's hold is over; a card granted later has them.)
    window.clearTimeout(this.closeTimer);
    if (close) this.closeTimer = window.setTimeout(() => this.finishClose(), Math.max(0, close.at - now));
  }

  /** Round 12 (q2): a close finish's words onto its card, if it stands and they are not on it yet (the stage's live
   *  region says them as they come). */
  private finishClose(): void {
    const cur = this.cur;
    if (!cur || cur.key !== 'finish' || !cur.el || cur.spec.type !== 'finish') return;
    const c = cur.spec.close;
    if (!c || c.shown) return;
    c.shown = true;
    cur.el.classList.add('has-close');
    cur.el.append(closeLine(c));
  }

  /** An event's warning: the danger card, solid ink with a hard edge, in fast. */
  warn(text: string, event: ChaosEvent): void {
    this.alertEl.textContent = text;
    this.push({ spec: { type: 'warn', text, event }, pri: P_DANGER, key: `w:${event}`, ms: WARN_MS, at: performance.now(), el: null, shown: 0, end: 0 });
  }

  /** The HUD is going (UI.hideHud): the slot empties, and the run is over, so the game's feedback shows again. */
  clear(): void {
    this.inRun = false;
    window.clearTimeout(this.timer);
    window.clearTimeout(this.closeTimer);
    window.clearTimeout(this.retry);
    if (this.cur) this.unask(this.cur);
    // (A first-time card never on stage is un-marked, not dropped: the run is over, the results say the rest.)
    for (const q of this.cur ? [this.cur, ...this.queue] : this.queue) this.lose(q, performance.now(), false);
    this.cur = null;
    this.queue = [];
    this.stage.replaceChildren();
    this.bandToken++;
    this.crashed = false;
    this.archS = Infinity;
    this.setBand(false);
    this.syncLive();
  }

  /**
   * The crash beat owns the race row: a mission, unlock or grudge card over it (or waiting for it) gives the slot back
   * at once, and one that arrives later in the crash beat never goes up, so the place and the pack riding past the
   * wreck are seen until the results clear the slot. A finale and an event warning keep their turn: a finale at a
   * crash is that crash's own story.
   */
  yieldToCrash(): void {
    this.crashed = true;
    this.crashedAt = performance.now();
    const now = performance.now();
    // (Round 12, q5, qa's sweep: the crash's own line is the news: what it puts by is logged to the Voice, not heard.)
    this.queue = this.queue.filter((b) => {
      if (!crashQuiet(b.spec)) return true;
      this.lose(b, now, true, false);
      return false;
    });
    const cur = this.cur;
    if (!cur || !crashQuiet(cur.spec)) {
      // A card that hurried for one now dropped keeps its full time again.
      if (cur && !cur.asking && cur.pri < P_DANGER && this.queue.length === 0) this.arm(cur, Math.max(cur.end, cur.shown + cur.ms));
      return;
    }
    window.clearTimeout(this.timer);
    this.cur = null;
    this.unask(cur);
    if (cur.el === null) this.lose(cur, now, true, false);
    const out = cur.el ? this.exit(cur.el, cur.spec.type, true) : null;
    cur.el = null;
    this.next(out);
  }

  /** The card on stage, for the occluder cache. */
  get current(): HTMLElement | null {
    return this.cur?.el ?? null;
  }

  /**
   * The ghost the card on stage names ("Grudge settled Mila"), or null: that card is its pass's picture, so the pass
   * waiting under it does not play again after it.
   */
  get currentName(): string | null {
    const s = this.cur?.spec;
    return s && s.type === 'toast' && s.tone === 'grudge' && s.name ? s.name : null;
  }

  private find(test: (b: Banner) => boolean): Banner | null {
    if (this.cur && test(this.cur)) return this.cur;
    return this.queue.find(test) ?? null;
  }

  /** `first`: a card that goes up now over anything under a set piece (the save's card), gated by nothing but the reveal. */
  private push(b: Banner, first = false): void {
    const now = b.at;
    if (this.crashed && now - this.crashedAt < CRASH_QUIET_MS && crashQuiet(b.spec)) return;
    this.prune(now);
    const cur = this.cur;
    if (cur && cur.key === b.key) {
      if (!cur.asking) this.arm(cur, Math.max(cur.end, now + Math.min(b.ms, MIN_MS + 400)));
      return;
    }
    this.queue = this.queue.filter((q) => q.key !== b.key);
    if (!cur) {
      if (!first && this.gated(b)) this.enqueue(b);
      else this.show(b);
      return;
    }
    if (cur.el && waitsBehind(b.spec.type, cur.spec.type, now - cur.shown)) {
      this.enqueue(b, true);
      this.hurry(now);
      return;
    }
    // (Round 12, q1: with the Voice on, a card on the slot gives way only as the Voice would have it: its 0.6 s had, the
    // newcomer's rank higher, and the 1.5 s rule kept.)
    // (The finish over any card of the run but a hazard's warning: the race has ended. The critics' recheck n19: under a
    // set piece's card at the line it queued, and "Finish +N" was dropped.)
    const over = b.pri > cur.pri || (first && cur.pri < P_SET) || (b.spec.type === 'finish' && cur.pri <= P_SET);
    if (over && (!this.voice.on || cur.asking === true || this.voice.room({ id: b.key === 'finish' ? FINISH_CARD : `card:${b.key}`, ...cardAsk(b, now) }))) {
      // Outranked: the card on stage goes back up and waits, if it can still have its moment; a live chip comes back
      // when the card that took its place has gone.
      window.clearTimeout(this.timer);
      this.cur = null;
      this.unask(cur);
      if (cur.el) this.exit(cur.el, cur.spec.type, true);
      cur.el = null;
      // (Under the finish the race has ended: the card it took the slot from does not wait to come back and hurry it.)
      // (Round 12, q5: logged, not heard, as the queue is at the line, finish: the finish's own card is the news.)
      if (b.spec.type === 'finish') {
        this.lose(cur, now, cur.seen !== true, false);
        this.show(b);
        return;
      }
      // (A card never on stage keeps its own time: the critics' recheck n20, it came back with 0.9 s.)
      if (cur.end > 0) cur.ms = Math.max(MIN_MS, cur.end - now);
      cur.at = now;
      cur.shown = 0;
      this.enqueue(cur, true);
      this.show(b);
      return;
    }
    this.enqueue(b);
    this.hurry(now);
  }

  /** A set piece's chip is on stage while its verb plays. */
  private liveChip(): boolean {
    const s = this.cur?.spec;
    return !!s && s.type === 'marquee' && s.live === true;
  }

  /** The overlay knows a set piece holds the top centre (gs-moment-on), from its card through its chip to its result. */
  private syncLive(): void {
    const s = this.cur?.spec;
    this.parent.classList.toggle('gs-moment-on', !!s && s.type === 'marquee' && !s.score);
  }

  /** Priority order, first come first served within a priority; `front` jumps its own priority class. */
  private enqueue(b: Banner, front = false): void {
    let i = this.queue.findIndex((q) => (front ? q.pri <= b.pri : q.pri < b.pri));
    if (i < 0) i = this.queue.length;
    this.queue.splice(i, 0, b);
    // (Over its length the last card that is not right of way goes, a drop: never your fall's, your save's, the finish's or
    // a warning, the critics' recheck n20.)
    while (this.queue.length > MAX_QUEUE) {
      let k = this.queue.length - 1;
      while (k >= 0 && this.voice.on && rightOfWay(this.queue[k].spec)) k--;
      if (k < 0) break;
      this.lose(this.queue.splice(k, 1)[0], performance.now());
    }
  }

  /**
   * Round 12 (q1): a card leaves the queue unseen: with the Voice, a drop, logged and heard; a first-time card never on
   * stage is un-marked so the next moment asks for it again (onUnshown; the critics' recheck n5).
   *
   * Round 12 (q5, qa's sweep): `say` false logs the drop and says nothing (the finish and a crash put the queue by: their
   * own card is the news). A first-time card never on stage is never heard here: it is asked again, and heard as it goes
   * up (the stage's live region); a reader heard it twice. Nor is any card once on stage (the critic's m5: cut short and
   * queued again, it keeps seen, and was heard as it went up).
   */
  private lose(q: Banner, now: number, drop = true, say = true): void {
    const again = q.spec.type === 'first' && q.seen !== true;
    if (drop && this.voice.on) {
      if (this.voice.log) this.voice.dropped({ id: q.key, ...cardAsk(q, now) });
      if (say && !again && q.seen !== true) this.heard(q.spec);
    }
    if (again && q.spec.type === 'first') this.onUnshown?.(q.spec.what);
  }

  /** Round 12 (q1): a first-time card cleared before it was ever on stage (the UI wires it to the teacher, which un-marks
   *  it on the save). */
  onUnshown: ((what: FirstKind) => void) | null = null;
  /** Round 12 (q2, decision 8 at the critics' recheck): the reveal has left. A paid combo's figure that came up under it
   *  (the reveal hides the chip, gs-reveal-on) is not shown again: it came back for 0.26 s, 0.48 s before the goal's card,
   *  the one breach of the 1.5 s a new speaker met in the final count (keys, run 3; 283f274f's touch run 3 too). */
  onRevealGone: (() => void) | null = null;

  /**
   * Round 12 (q2, the critics' second recheck k3): the reveal's timeline has started, on its first frame after the card
   * went in (reveal.ts; a run's first frame is often a long one): its last line lands `tail` ms from now, and the 1.5 s
   * runs from there. The card's append forced its ask with the same tail, from the append: this is never earlier.
   */
  revealStart(tail: number): void {
    if (!this.voice.on || this.revealSlot.childElementCount === 0) return;
    this.voice.lastNew = Math.max(this.voice.lastNew, this.voice.t + tail);
  }

  private prune(now: number): void {
    // Under a set piece's live chip a set piece's result or a danger waits as long as the chip; a race, a stage, a
    // notice or a first time still goes stale (the race's pill says it once the chip has gone).
    const live = this.liveChip();
    // (Round 11, clear5: a stage card waiting for a charm gate's arches keeps its moment: its wait starts at the gate.)
    this.queue = this.queue.filter((q) => {
      if (this.held(q)) {
        q.at = now;
        // (Its split against a rider is the race at the line, which has moved on by the gate: "0.1 s ahead of Old Wren"
        // stood over "Old Wren passed you". The time and the best stay.)
        if (q.spec.type === 'stage') q.spec.ghost = null;
        return true;
      }
      // (Round 12, q1: with the Voice, a card of right of way, your fall's or save's, the finish's and a hazard's warning,
      // is never dropped in the run: it waits in the queue for its turn, cardAsk.)
      // (And one whose ask outlasts a thing standing, a first-time card under the chase, waits it out as the Voice's wait
      // does: the critics' recheck n20. Its wait runs from the chase's end.)
      const outlasts = this.voice.on ? cardAsk(q, now).outlasts : undefined;
      if (outlasts !== undefined && this.voice.stands(outlasts)) {
        q.at = now;
        return true;
      }
      const keep = (this.voice.on && rightOfWay(q.spec)) || (live && q.pri >= P_SET) || now - q.at <= waitOf(q);
      // (Round 12, q1: a card gone stale in the queue is a drop: the Voice's log says where its fact goes, and a screen
      // reader hears it.)
      if (!keep) this.lose(q, now);
      return keep;
    });
  }

  /**
   * The reveal card owns the slot while it is up; only an event's warning may join it. A first time waits for the snow
   * and for the slot to be clear of a set piece.
   */
  private gated(b: Banner): boolean {
    if (this.held(b)) return true;
    if (b.pri < P_DANGER && this.revealSlot.childElementCount > 0) return true;
    if (b.pri === P_FIRST && (ride.air || this.liveChip())) {
      this.armRetry();
      return true;
    }
    return false;
  }

  /** A first time waiting for the snow looks again shortly (nothing else wakes the queue when the rider lands). */
  private armRetry(): void {
    window.clearTimeout(this.retry);
    this.retry = window.setTimeout(() => {
      if (!this.cur) this.next();
      else if (this.queue.some((q) => q.pri === P_FIRST)) this.armRetry();
    }, FIRST_RETRY_MS);
  }

  /**
   * With cards waiting, the one on stage leaves as soon as it has had its minimum time. A danger is the exception: it
   * is a warning, so it always runs its full length.
   */
  private hurry(now: number): void {
    const cur = this.cur;
    // (Round 11, clear5: a stage card waiting for a charm gate hurries nothing: it cannot go up yet.)
    if (!cur || cur.asking || cur.pri >= P_DANGER || this.queue.every((q) => this.held(q)) || this.liveChip()) return;
    const end = Math.max(now, cur.shown + minShowMs(cur.spec.type));
    if (end < cur.end) this.arm(cur, end);
  }

  private arm(b: Banner, end: number): void {
    window.clearTimeout(this.timer);
    b.end = end;
    this.timer = window.setTimeout(() => this.advance(), Math.max(0, end - performance.now()));
  }

  private advance(): void {
    const cur = this.cur;
    this.cur = null;
    if (cur) this.unask(cur);
    if (cur?.spec.type === 'first') this.firstGoneAt = performance.now();
    const out = cur?.el ? this.exit(cur.el, cur.spec.type, false) : null;
    if (cur) cur.el = null;
    this.next(out);
    this.syncLive();
  }

  /**
   * Puts the next card up, or gives the slot back to the race pill. `out` is the exit of the card that just left: the
   * pill fades back in only once that exit has finished, so the leaving card and the pill never print over each other.
   */
  private next(out: Animation | null = null): void {
    if (this.cur) return;
    const now = performance.now();
    this.prune(now);
    const i = this.queue.findIndex((q) => !this.gated(q));
    const b = i >= 0 ? this.queue[i] : undefined;
    if (!b) {
      if (out && out.playState !== 'finished') {
        const token = ++this.bandToken;
        const off = () => {
          // A card that went up meanwhile keeps the slot.
          if (token === this.bandToken && !this.cur) this.setBand(false);
        };
        out.addEventListener('finish', off, { once: true });
        out.addEventListener('cancel', off, { once: true });
      } else this.setBand(false);
      return;
    }
    this.queue.splice(i, 1);
    this.show(b);
  }

  private show(b: Banner): void {
    const now = performance.now();
    if (this.voice.on && !b.granted) {
      this.ask(b, now);
      return;
    }
    b.granted = false;
    const el = render(b.spec);
    this.stage.append(el);
    enter(el, b.spec);
    b.el = el;
    b.shown = now;
    b.seen = true;
    this.cur = b;
    this.arm(b, now + b.ms);
    this.hurry(now);
    this.bandToken++;
    this.setBand(true);
    this.syncLive();
  }

  /**
   * Round 12 (q1): a card asks the Voice for the top. It holds the slot while it waits (cur, with no element); granted,
   * it goes up; cut by a higher rank once it has had its 0.6 s, it goes fast; dropped, the next one is asked.
   */
  private ask(b: Banner, now: number): void {
    // (The finish's card has one id, FINISH_CARD: "Finish +N" and the score ride under it whether or not it has asked yet.)
    const id = b.key === 'finish' ? FINISH_CARD : b.key === 'f:combo' ? COMBO_CARD : `card:${b.key}:${++this.seq}`;
    b.vid = id;
    b.asking = true;
    this.cur = b;
    this.voice.event(
      { id, ...cardAsk(b, now) },
      {
        show: () => {
          if (this.cur !== b || b.vid !== id) {
            this.voice.done(id);
            return;
          }
          b.asking = false;
          b.granted = true;
          this.show(b);
        },
        cut: () => {
          if (this.cur !== b || b.vid !== id) return;
          b.vid = undefined;
          window.clearTimeout(this.timer);
          this.cur = null;
          const wasUp = b.el !== null;
          const out = b.el ? this.exit(b.el, b.spec.type, true) : null;
          b.el = null;
          // (Q5: a card cut short, the lantern's under the first save's, goes back to wait its turn with what it had
          // left, as a card outranked on the slot does; its wait runs from now.)
          const now = performance.now();
          if (wasUp && b.end - now > MIN_MS) {
            b.ms = Math.max(MIN_MS, b.end - now);
            b.at = now;
            b.shown = 0;
            b.granted = false;
            this.enqueue(b, true);
          }
          this.next(out);
          this.syncLive();
        },
        drop: () => {
          if (this.cur !== b || b.vid !== id) return;
          b.vid = undefined;
          b.asking = false;
          this.cur = null;
          // (Round 12, q5: a first-time card never on stage is asked again and heard then, not here: lose. One once on stage,
          // cut short and asking again, was heard as it went up: the critic's m5.)
          if (b.spec.type === 'first' && b.seen !== true) this.onUnshown?.(b.spec.what);
          else if (b.seen !== true) this.heard(b.spec);
          this.next();
          this.syncLive();
        },
      },
    );
  }

  /** Round 12 (q1): a card dropped unseen is heard by a screen reader all the same (the stage, a live region, never
   *  had it). */
  private heard(s: Spec): void {
    const t = srWords(s);
    if (t !== '') this.srEl.textContent = this.srEl.textContent === t ? `${t}\u00a0` : t;
  }

  /** Round 12 (q1): a card off the slot (or no longer waiting for it) tells the Voice. */
  private unask(b: Banner): void {
    const id = b.vid;
    b.vid = undefined;
    b.asking = false;
    if (id !== undefined) this.voice.done(id);
  }

  /**
   * A card leaves the way it came: up and out (a danger a little faster). Exits overlap the next entrance in the same
   * grid cell, so nothing jumps. Returns the exit animation (null when there is none and the card went at once).
   */
  private exit(el: HTMLElement, type: Spec['type'], fast: boolean): Animation | null {
    el.classList.add('is-leaving');
    const a = play(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: fast || type === 'warn' ? 140 : 240, easing: EASE_OUT, fill: 'forwards' });
    const rm = () => el.remove();
    if (a) a.onfinish = rm;
    else rm();
    return a;
  }

  /**
   * Tells the rest of the overlay a card holds the slot: the race pill fades out under it and the combo and the
   * callout line step down by the extra height (--band-h, set by the observer).
   */
  private setBand(on: boolean): void {
    if (on === this.bandOn) return;
    this.bandOn = on;
    this.parent.classList.toggle('gs-band-on', on);
    this.onLayout();
  }
}

/**
 * The cards that give the race row back to the crash beat (Notices.yieldToCrash): mission and unlock cards, a grudge
 * settled, a stage. The results carry all of them. A finale, an event warning and plain info keep their turn.
 */
function crashQuiet(s: Spec): boolean {
  return s.type === 'stage' || s.type === 'first' || (s.type === 'toast' && (s.tone === 'mission' || s.tone === 'unlock' || s.tone === 'grudge'));
}

/**
 * The settled-grudge card's copy: the kicker, the run count under the name, the reward, and the one line a screen
 * reader hears. A ghost that beat you three runs running: "Payback" over "Beat Mila after 3 runs", "+20 gifts" beside
 * it, read as "Payback. Beat Mila after 3 runs · +20 gifts". Otherwise "Payback" over the name ("after 2 runs" under
 * it once it took more than one). Names only, never a pronoun. (Round 10: the deck's words; the grudge is never named.)
 */
export function grudgeCopy(name: string, nemesis: boolean, after: number, paid: number, why?: string): { text: string; note?: string; why?: string; sub?: string; said: string } {
  const text = tr(nemesis ? 'notice.grudge.nemesis' : 'notice.grudge.kicker');
  const runs = Math.max(1, Math.round(after));
  const note = nemesis || runs >= 2 ? tr('notice.grudge.after', { n: runs }) : undefined;
  const sub = paid > 0 ? tr('notice.grudge.gifts', { n: paid }) : undefined;
  const w = why?.trim() || undefined;
  const who = nemesis ? tr('notice.grudge.beat', { name }) : name;
  const line = note ? tr('notice.grudge.line', { who, note }) : who;
  const full = w ? tr('notice.grudge.why', { line, why: w }) : line;
  return { text, note, why: w, sub, said: sub ? tr('notice.grudge.saidGifts', { text, line: full, sub }) : tr('notice.grudge.said', { text, line: full }) };
}

/** Round 12 (q2, R3): a close finish's line: "Juno Vale 0.2 s behind", the name in its kind's colour, the gap in
 *  amber (ART.md 1). Your best is "Your best", gold-white. */
function closeLine(c: FinishClose): HTMLElement {
  const you = c.kind === 'you';
  const name = you ? tr('card.finish.best') : c.name;
  const text = tr(c.hair ? (c.won ? 'card.finish.wonHair' : 'card.finish.lostHair') : c.won ? 'card.finish.won' : 'card.finish.lost', { name: '\u0000', gap: '\u0001' });
  const nm = h('span', `gs-line-who ${kindCls(c.kind)}`, name);
  nm.translate = false;
  const gap = h('span', 'gs-done-gap gs-num', c.gap);
  // (The name and the gap where the words put them.)
  const kids = text.split(/(\u0000|\u0001)/).filter((p) => p !== '').map((p) => (p === '\u0000' ? nm : p === '\u0001' ? gap : p));
  return h('span', 'gs-done-close', ...kids);
}

/** One card: the shape every card shares (gs-card), its size, its kind's own class, then its parts. */
function card(size: 's' | 'm' | 'l' | 'd', cls: string, ...kids: Kid[]): HTMLElement {
  return h('div', `gs-card is-${size} ${cls}`, ...kids);
}

function render(s: Spec): HTMLElement {
  if (s.type === 'marquee') {
    // The set piece's name, its line in the lantern's marigold; on the way out, the score.
    const state = s.live ? ' is-live' : s.won === true ? ' is-won' : s.won === false ? ' is-lost' : '';
    const mq = card('l', `gs-mq${s.score ? ' is-out' : ''}${s.clean && s.score ? ' is-clean' : ''}${state}`, h('span', 'gs-card-t gs-mq-k', s.name), h('span', 'gs-card-l gs-mq-l', s.score ?? s.line));
    if (s.live || s.won !== undefined) mq.setAttribute('aria-hidden', 'true');
    return mq;
  }
  if (s.type === 'legend') {
    // The word, the name, a hairline, and the line.
    const rule = h('span', 'gs-legend-rule');
    rule.setAttribute('aria-hidden', 'true');
    return card('l', 'gs-legend', h('span', 'gs-legend-k', tr('notice.legend')), h('span', 'gs-card-t gs-legend-n', s.name), rule, h('span', 'gs-card-l gs-legend-l', s.line));
  }
  if (s.type === 'first') {
    // A thing met for the first time: its glyph on a marigold disc, its name, one line of what it does.
    return card('m', `gs-first is-${s.what}`, h('span', 'gs-card-g', icon(s.glyph)), h('span', 'gs-card-t', s.text), h('span', 'gs-card-l', s.sub));
  }
  if (s.type === 'race') {
    // A race starting: who and what to do, the name in its kind colour on the card's hairline.
    return card('s', `gs-racecard ${kindCls(s.kind)}`, h('span', 'gs-card-t', s.text), s.sub ? h('span', 'gs-card-l', s.sub) : null);
  }
  if (s.type === 'stage') {
    const gaps: HTMLElement[] = [];
    // (Round 11, clear4: the rider's name in its kind's colour, the gap in the card's ahead or behind tone. All in mint,
    // "0.1 s ahead of Old Wren" read as Old Wren's news.)
    const g = s.ghost;
    const at = g?.name ? g.text.lastIndexOf(g.name) : -1;
    if (g && g.name && at >= 0) {
      const nm = h('span', `gs-line-who ${kindCls(g.kind)}`, g.name);
      nm.translate = false;
      gaps.push(h('span', `gs-line-gap is-split is-${g.tone ?? 'level'}`, g.text.slice(0, at), nm, g.text.slice(at + g.name.length)));
    } else if (g) gaps.push(h('span', `gs-line-gap ${kindCls(g.kind)}`, g.text));
    if (s.best) gaps.push(h('span', 'gs-line-gap k-you', s.best));
    // (Round 11, clear4: its number, "Stage 2", small over the name: no reader had met the word "stage" before a gist used it.)
    return card('s', 'gs-line', s.num ? h('span', 'gs-line-n', s.num) : null, h('span', 'gs-card-t gs-line-top', h('span', 'gs-line-k', s.name), h('span', 'gs-line-t gs-num', s.time)), gaps.length ? h('span', 'gs-card-l gs-line-gaps', ...gaps) : null);
  }
  if (s.type === 'finish') {
    const place = s.of > 1 ? h('span', `gs-done-place gs-num${s.rank === 1 ? ' is-first' : ''}`, ordinal(s.rank), h('span', 'gs-done-of', tr('card.finish.of', { n: s.of }))) : null;
    // (Round 12, q2: a close finish's words, once the beat's hold is over: a card granted after it has them at once.)
    const c = s.close && !s.close.shown && performance.now() >= s.close.at ? s.close : null;
    if (c) c.shown = true;
    return card('l', `gs-done${c ? ' has-close' : ''}`, icon('flag', 'gs-done-ico'), h('span', 'gs-done-k', tr('card.finish')), h('span', 'gs-done-t gs-num', s.time), place, c ? closeLine(c) : null);
  }
  if (s.type === 'warn') {
    const key = eventInfo(s.event).key;
    // A danger: solid ink, the full off-white edge, its glyph bare.
    const el = card('d', `gs-warn e-${key}`, h('span', 'gs-card-g gs-warn-ico', icon(EVENT_ICON[s.event] ?? 'alert')), h('span', 'gs-card-t gs-warn-txt', s.text));
    // Announced through the assertive sibling region instead of the polite stage.
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  if (s.type === 'finale') {
    // The event's finale: the line as the title in its role colour, the payoff under it.
    const key = eventInfo(s.event).key;
    const t = h('span', 'gs-card-t gs-fin-t', s.text);
    const pay = s.sub ? payoff(s.sub) : null;
    // Screen readers hear one line ("Caught 48 of 48. Clean sweep: +10 gifts").
    const said = s.sub ? `${s.text}. ${s.sub}` : null;
    if (said) for (const part of [t, pay]) part?.setAttribute('aria-hidden', 'true');
    return card('s', `gs-fin e-${key}`, t, pay, said ? h('span', 'gs-sr', said) : null);
  }
  if (s.tone === 'grudge' && s.name) {
    // Grudge settled (outside a run only): the kicker over the ghost's name and the reward under it.
    const name = h('span', 'gs-pass-name', s.name);
    name.translate = false;
    const kicker = h('span', 'gs-pass-k', s.text);
    const quiet = [s.nemesis ? tr('notice.grudge.beat', { name: s.name }) : '', s.why, s.note].filter(Boolean).join(' · ');
    const txt = h('span', 'gs-card-t gs-pass-txt', kicker, s.nemesis ? null : name);
    const under = h('span', 'gs-card-l', quiet || null, s.sub ? reward(s.sub) : null);
    if (s.said) for (const part of [txt, under]) part.setAttribute('aria-hidden', 'true');
    return card('s', `gs-pass k-grudge${s.nemesis ? ' is-nemesis' : ''}`, txt, under, s.said ? srWithName(s.said, s.name) : null);
  }
  const ic = TOAST_ICON[s.tone];
  // An unlocked mountain's snowflake sits on a swatch of that mountain's own sky (round 9: art.ts skyOf, every look's).
  const glyph = ic && s.biome ? h('span', 'gs-toast-sky', icon(ic)) : null;
  if (glyph && s.biome) glyph.style.background = skyOf(s.biome);
  // A mountain's name is never machine-translated, as on the title.
  let body: Kid[] = [s.text];
  if (s.tone === 'unlock' && s.name && s.text.startsWith(s.name)) {
    const nm = h('span', '', s.name);
    nm.translate = false;
    body = [nm, s.text.slice(s.name.length)];
  }
  // The line follows a spoken stop ("Ember Peak unlocked. Ride it from the title").
  return card('s', `gs-toast t-${s.tone}`, glyph, h('span', 'gs-card-t gs-toast-txt', ...body), s.sub ? h('span', 'gs-sr', '. ') : null, s.sub ? h('span', 'gs-card-l gs-toast-sub', s.sub) : null);
}

/** A screen-reader line with the ghost's handle in it kept out of machine translation, like the visible name it
 *  stands for. */
function srWithName(said: string, name: string): HTMLElement {
  const i = said.indexOf(name);
  if (i < 0) return h('span', 'gs-sr', said);
  const nm = h('span', '', name);
  nm.translate = false;
  return h('span', 'gs-sr', said.slice(0, i), nm, said.slice(i + name.length));
}

/**
 * A finale's payoff: a gift reward ("+10 gifts") in marigold with the gift glyph, a points reward ("+2,000 style") in
 * off-white, any words before it ("Clean sweep:") a step smaller.
 */
function payoff(sub: string): HTMLElement {
  const m = /^(.*?)\s*([+][\d,]+)\s+(gifts?|style)$/i.exec(sub);
  if (!m) return h('span', 'gs-card-l gs-fin-pay', h('span', 'gs-fin-pay-w', sub));
  const gift = m[3].toLowerCase().startsWith('gift');
  return h(
    'span',
    `gs-card-l gs-fin-pay${gift ? ' is-gift' : ''}`,
    m[1] ? h('span', 'gs-fin-pay-pre', m[1]) : null,
    gift ? icon('gift') : null,
    h('span', 'gs-fin-pay-n gs-num', m[2]),
    h('span', 'gs-fin-pay-w', m[3]),
  );
}

/** A reward line ("+10 gifts"): the gift glyph, the number, the word. */
function reward(sub: string): HTMLElement {
  const m = /^([+]?[\d,]+)\s+(.+)$/.exec(sub);
  const parts = m ? [h('span', 'gs-pass-gift-n gs-num', m[1]), h('span', 'gs-pass-gift-w', m[2])] : [h('span', 'gs-pass-gift-n', sub)];
  return h('span', 'gs-pass-gift', icon('gift'), ...parts);
}

/** Every card comes in the same way: from the top edge, 10 px and from nothing; a danger faster. */
function enter(el: HTMLElement, s: Spec): void {
  play(el, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: s.type === 'warn' ? 140 : 240, easing: EASE_OUT });
}
