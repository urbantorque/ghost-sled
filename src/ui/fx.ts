import type { BankTier, StampPart } from '../game/beats';
import { BANK_CHIP_MS, BANK_ROLL_MS, BANK_TICKS, rollValue } from '../game/stake';
import type { StyleTone } from './contract';
import { h } from './dom';
import { fmt } from './fmt';
import { isNewsKey, LEAD_KEY, PAID_WAIT_MS, type Hud, type SideWord } from './hud';
import { tr } from './deck/hud';
import { styleWords } from './deck/names';
import { LANDING_RUN, scoreSaid } from '../game/reached';
import { DEST, NEWS_MS, RACE_WAIT_MS, RANK, voice as theVoice, type Sys, type Voice } from '../game/voice';
import { play, reduced, SPRING } from './motion';

// The one callout line (round 10, D2 and D3): what just happened, four words or fewer, under the race pill and the
// combo at top centre, gone within 2 s. Passes, being passed, landings, tricks, a combo paid or lost, falls and race
// news all speak here, in one size and one style; nothing crosses the middle of the screen. (Until round 10 a perfect
// landing was a stamp beside the rider and a cash-in a figure that flew to the score: both are lines here now.)
//
// The slot holds one line. A newcomer that ranks at least as high takes its place (once the old line's exit has
// finished), except that a payoff line ('best', 'big', a perfect landing, 'In the flow') only just landed holds for
// HOLD_MS against a lower-ranked, equal or 'lost' newcomer, which waits its turn. Race words (Fx.side) hold HOLD_MS
// against the next race word, which replaces it in place when it tells the same story (the same ghost, one slingshot
// burst) and otherwise waits. Every number carries its label ("Backflip +600"); "×" belongs to the combo's multiplier
// alone, so a label that repeats merges into its line with summed points and a row of small pips for the count. While
// the combo shows (hud.ts), a trick's points fold into its figure and the trick takes no line of its own.
//
// A combo paid is "Combo +4,296": the figure rolls up from the combo's points to what the multiplier made of them in
// equal ticks (src/game/stake.ts, the bank sound's clock in src/audio/cues.ts), and the score shows under the time
// for 2 s (Hud.showScore). A lost combo is "Combo lost" with the figure it was worth.

const MAX_LINES = 1;
const LIFE_MS = 1150;
const OUT_MS = 220;
/** Once something newer lands, an older line stays at most this long. */
const OLDER_MS = 800;
const COLLAPSE_MS = 140;
/** A paid combo's line holds until its figure has rolled up and been read, never past 2 s on screen. */
const BANK_LIFE_MS = 1750;
/**
 * The longest a line stays on screen before its exit starts, however often a repeat folds into it (its exit, OUT_MS,
 * brings it under 2 s, D3). A repeat that would leave its line less than FOLD_MIN_MS goes up as a line of its own.
 */
export const LINE_MAX_MS = 1800;
const FOLD_MIN_MS = 450;
/**
 * A line that waits out the old line's exit starts this much after it: the two animations start on
 * their own frames, and the old line's ease-in keeps most of its opacity till its last frames.
 */
const ENTRY_SLACK_MS = 24;
/** Lines that arrived this soon before a perfect landing belong to it (a late landing comes 5 ticks on). */
const LANDING_MS = 160;
/** A minor label back within this long resumes its running total and count. */
const RESUME_MS = 1500;
/** Count pips past this many would only add noise: the points carry the rest. */
const MAX_PIPS = 5;
/**
 * A payoff line ('best': New ground, New best; 'big': a trick, In the flow; a perfect landing) keeps the slot this long
 * against a lower-ranked, 'lost' or equal newcomer: a Sketchy landing 0.2 s after New ground waits its turn instead of
 * erasing it, so does a New best one frame after it. A race word on the side line holds this long against the next race
 * word too (Fx.side).
 */
export const HOLD_MS = 600;
/** Round 11 (clear5): a loss's own line (a wipeout, "Comet’s Tail: no saves", a combo lost) keeps the slot this long against
 *  a race word, which waits its turn: "Wipeout: lantern not lit" was cut 0.5 s up by "avalanche29 passed you", and a
 *  reader of reading 2 never learned why the lantern had not saved them. */
export const LOST_HOLD_MS = 1200;
/** A line a loss retires (a crash, a lost combo, a broken streak) fades this fast. */
export const RETIRE_MS = 120;
/**
 * A line that has waited this long behind payoff lines is dropped: its moment has passed. Long
 * enough to wait out two holds back to back (New ground, then a New best that waited for it).
 */
const QUEUE_STALE_MS = 2 * HOLD_MS + 250;
/** Lines born this close together came in one frame's beats (the next frame is 16 ms or more on). */
export const SAME_FRAME_MS = 8;
/** At most this many lines wait their turn. */
const QUEUE_MAX = 2;
/**
 * Round 11 (teach1, T1): a ward's line ("Your lantern saved you") never loses the slot. It waits at most WARD_WAIT_MS
 * behind a race word, and the paid combo the same ward banks ("Combo +3,768") waits WARD_HOLD_MS behind it: in round
 * 10 that combo's line took the slot in 5 of the 6 wards whose line was missed (notes/r11-teach0.md 6).
 */
export const WARD_WAIT_MS = 600;
/** Round 11 (clear4): a line this young (ms) as the combo comes up is the combo's first move: its points go to the figure. */
const COMBO_FOLD_MS = 300;
export const WARD_HOLD_MS = 1000;

/** Round 12 (q3): how long your pass back of a rider whose pass of you was shown waits for its turn (ms): past a set
 *  piece's card, which outlasted RACE_WAIT_MS on m1's sheet ("Your best passed you" the last word said). The next step
 *  withdraws it if it still waits (Fx.placeStepped). */
export const OWED_WAIT_MS = RACE_WAIT_MS + 1500;
/** Round 11 (clear5): a charm's take line's whole life (ms), held against everything but a forced line (Fx.take). Its
 *  line is the longest the HUD says ("Guardian Wisp charm: a save each stage"), so it gets LINE_MAX_MS. */
export const TAKE_LIFE_MS = LINE_MAX_MS;
/** Round 12 (q5, qa's sweep): a paid line's ordinary wait for its turn (ms), and the time after which a new combo's chip
 *  retires a pay's line still waiting (Fx.bankChip): the two must be one, so they are. */
export const PAID_LINE_WAIT_MS = NEWS_MS + 1000;

const RANK_OF: Record<StyleTone, number> = { lost: 0, normal: 1, big: 2, best: 2.5, perfect: 3 };
/**
 * 'In the flow' (a 'big' line with is-flow) ranks over your best's lines and under a perfect landing: New ground just
 * after it waits out its hold instead of erasing it.
 */
const FLOW_RANK = 2.75;

/** A line's rank on the slot: its tone's, or the flow line's own. */
function rankOf(c: { tone: StyleTone; flow?: boolean }): number {
  return c.flow === true ? FLOW_RANK : RANK_OF[c.tone];
}

/**
 * Whether a newcomer may take the one-line slot now or must wait behind the line on it. A 'best', 'perfect' or 'big'
 * line younger than HOLD_MS holds against a 'lost', lower-ranked or equal-ranked newcomer; `force` (a crash's lost
 * combo, 'In the flow') always takes the slot. Fx.line asks for 'lost', 'best', 'perfect' and race-word newcomers, and
 * for a 'big' one over a 'big' line; any other lower-ranked plain or trick line meets the rank gate and stays out.
 */
export function admit(top: { tone: StyleTone; born: number; flow?: boolean } | null | undefined, tone: StyleTone, now: number, force = false, race = false): 'show' | 'queue' {
  if (force || !top) return 'show';
  if (race && top.tone === 'lost' && now - top.born < LOST_HOLD_MS) return 'queue';
  // A trick line from this same frame (a sketchy landing's own spin, then its Streak broken; a landing's two tricks) has
  // had no moment yet: the later beat of the frame takes the slot, as the director ordered them. A best line holds from
  // its first frame (New ground and New best crossed in one frame), and so does a perfect landing.
  const age = now - top.born;
  // 'In the flow' holds from its birth too, even while it waits out the line it replaced (born ahead of now): the
  // director pushes it last in its frame, so no same-frame trick outranks it.
  const held = age < HOLD_MS && (top.tone === 'best' || top.tone === 'perfect' || top.flow === true || (top.tone === 'big' && age >= SAME_FRAME_MS));
  return held && (tone === 'lost' || RANK_OF[tone] <= rankOf(top)) ? 'queue' : 'show';
}

/**
 * What a race word for the side line does with the line on it (Fx.side). Over a race word younger than HOLD_MS it
 * replaces that line in place when it tells the same story (the same ghost, or one slingshot burst), and otherwise
 * waits its turn, so a burst never wipes a word unread. Anything else: it goes through the line slot.
 */
export function sideAction(top: { race?: string; born: number } | null | undefined, key: string, now: number): 'show' | 'replace' | 'queue' {
  if (!top || top.race === undefined || now - top.born >= HOLD_MS) return 'show';
  return top.race === key ? 'replace' : 'queue';
}

/** Whether the line on the slot is a race word still inside its HOLD_MS (a minor line stays out). */
/**
 * How long a line that went up at `up` stays once a repeat folds into it at `now` (ms): a fresh line's life, cut so it
 * leaves by LINE_MAX_MS on screen; 0 when that would leave it less than FOLD_MIN_MS (the repeat goes up on its own).
 */
export function foldLife(up: number, now: number): number {
  const left = Math.min(LIFE_MS, up + LINE_MAX_MS - now);
  return left >= FOLD_MIN_MS ? left : 0;
}

export function raceHolds(top: { race?: string; born: number } | null | undefined, now: number): boolean {
  return top !== null && top !== undefined && top.race !== undefined && now - top.born < HOLD_MS;
}

/**
 * A trick of yours lands on the line: the race word on it steps back into the queue if it has not had
 * its moment (younger than HOLD_MS) and has not stepped back before. Returns its stale clock (when it
 * first arrived), or null when it is retired instead (a second trick on it, or not a young race word).
 */
export function stepBackAt(prev: { race?: string; born: number; arrived: number; stepped: boolean } | null | undefined, now: number): number | null {
  if (!prev || prev.race === undefined || prev.stepped || now - prev.born >= HOLD_MS) return null;
  return Math.min(prev.arrived, now);
}

/** Whether a waiting line (or race word) that first arrived at `at` still has its moment. */
export function queueFresh(at: number, now: number): boolean {
  return now - at <= QUEUE_STALE_MS;
}

/**
 * A paid combo's figure at `ms` after its line went up: the combo's own points until the multiplier's chip would have
 * slammed on (BANK_CHIP_MS), then equal ticks up to what the multiplier made of them, as the bank's sound counts them
 * (src/audio/cues.ts bankRoll). A bank with nothing to multiply shows its points at once.
 */
export function bankFigure(b: { points: number; mult: number; origin: number; tier: BankTier }, ms: number): number {
  const multiply = b.tier > 0 && b.mult >= 2 && b.origin > 0 && b.origin < b.points;
  if (!multiply) return b.points;
  const ticks = BANK_TICKS[b.tier];
  const roll = Math.max(1, BANK_ROLL_MS[b.tier]);
  const i = ms < BANK_CHIP_MS ? 0 : Math.min(ticks, Math.floor(((ms - BANK_CHIP_MS) * ticks) / roll) + 1);
  return rollValue(b.origin, b.points, i, ticks);
}

// (The run perfect landings are named on is reached.ts's LANDING_RUN, which Details reads too.)
/** The callout for drafting a ghost (the names deck's `style.draft`): its line is said once a spell, as the HUD deck's
 *  "In a ghost's wake". (Round 10: a lantern taking a hit is the director's own line now, `hud.call.saved`.) */
const DRAFT = styleWords('draft');
const DISPLAY: Record<string, () => string> = { [DRAFT]: () => tr('hud.call.draft') };

/** Round 12 (q1): what a line is to the Voice (game/voice.ts): its rank, when it arrives, how long it may wait for the
 *  top, and where its fact goes if it never gets it. The beat router tags the lines whose meaning it knows (Fx.as). */
export interface LineTag {
  rank: number;
  sys?: Sys;
  wait?: number;
  dest?: string;
  right?: boolean;
  /** Rides under this thing (the finish's "Finish +N" under its card). */
  joins?: string;
  /** Its wait does not run while this stands (the charm's take waits out the avalanche's chase). */
  outlasts?: string;
  /** While it stands, nothing of this kind comes up (your fall's line and riders' names). */
  hush?: string;
  /** Part of what it joins (voice.ts Ask.part): not new of its own. Joining a line on the slot, its words go under that
   *  line's, in the same callout (a wreck's pass under the crash's line). */
  part?: boolean;
  /** Round 12 (q2): runs once the line is on the screen (a named jump's kind is said once shown, not once asked: the
   *  critics' recheck v3). */
  shown?: () => void;
}

/** Round 12 (q1): your save's line ("Your lantern saved you") is your own crash's, as a fall's is: right of way, and while
 *  it stands no rider's name comes up (a smoke on touch had "Old Wren" drawn over it). */
export const WARD_TAG: Readonly<LineTag> = { rank: RANK.fall, right: true, wait: 600, dest: DEST.results, hush: 'name' };

/** A line the beat router did not tag, by what it is. */
export function lineTag(tone: StyleTone, race: string | undefined, o: { force?: boolean; take?: boolean; flow?: boolean }): LineTag {
  // (Round 12, q1: the charm's take waits out a 1.5 s gap and the avalanche's chase: what the charm does is said, or it is
  // How to Ride's.)
  if (o.take) return { rank: RANK.take, wait: NEWS_MS + 1000, dest: DEST.howTo, outlasts: 'danger' };
  // (A race word or a race's result waits out one 1.5 s gap: at 1 s, a lower thing new 0.5 s before dropped it.)
  if (race !== undefined) return { rank: RANK.raceWord, sys: 'race', wait: RACE_WAIT_MS, dest: DEST.place };
  if (tone === 'lost') return { rank: RANK.paid, wait: 1000, dest: DEST.detailsPoints };
  if (o.flow) return { rank: RANK.chip, wait: 1000, dest: DEST.combo };
  if (tone === 'best') return { rank: RANK.score, wait: 1000, dest: DEST.results };
  return { rank: RANK.landing, wait: 400, dest: DEST.combo };
}

/** Options of the line slot's entry point (Fx.line). */
interface LineOpts {
  force?: boolean;
  race?: string;
  again?: boolean;
  back?: number;
  who?: string;
  stepped?: boolean;
  flow?: boolean;
  wrap?: boolean;
  life?: number;
  take?: boolean;
  /** Round 12 (q1): the Voice granted it: the slot's own waiting rules are the Voice's now. */
  granted?: boolean;
  /** Its id with the Voice. */
  vid?: string;
  /** Its tag with the Voice (else Fx.as's, else lineTag). */
  tag?: LineTag;
  /** Called with the line once it is on the slot (at once, or when the Voice grants it). */
  made?: (c: Callout) => void;
  /** Round 12 (q3): a paid combo's line (cashIn): it never folds with another line, nor another into it. */
  bank?: boolean;
  /** Round 12 (q3): a place step's reason (SideWord.step): the next step retires it (placeStepped). */
  step?: boolean;
}

interface Callout {
  wrap: HTMLElement;
  inner: HTMLElement;
  label: string;
  tone: StyleTone;
  count: number;
  points: number;
  countEl: HTMLElement;
  ptsEl: HTMLElement;
  tEl: HTMLElement;
  /** A race word on the side line (Fx.side): what it is about (SideWord.key), and the name it shows. */
  race?: string;
  who?: string;
  /** 'In the flow' (Fx.flowIn): its own look and rank (FLOW_RANK). */
  flow: boolean;
  born: number;
  /** When it went on screen (after any wait for the old line's exit): a fold never keeps it past LINE_MAX_MS from here. */
  up: number;
  /**
   * A race word: when it first arrived (its stale clock, kept however often it waits again), and
   * whether a trick of yours already stepped it back off the line once (a second one retires it).
   */
  arrived: number;
  stepped: boolean;
  /** performance.now() at which the callout is due to leave. */
  due: number;
  anim: Animation | null;
  timer: number;
  /** A paid combo's figure rolling up (cashIn): its frame loop. */
  raf: number;
  /** Round 11: a ward's line (Fx.ward): a paid combo waits behind it. */
  ward?: boolean;
  /** Round 11 (clear5): a charm's take line (Fx.take): it holds its whole life. */
  take?: boolean;
  /** Round 12 (q1): its id with the Voice. */
  vid?: string;
  /** Round 12 (q3): a paid combo's line (LineOpts.bank). */
  bank?: boolean;
  /** Round 12 (q3): a place step's reason (LineOpts.step). */
  step?: boolean;
}

export class Fx {
  readonly el: HTMLElement;
  private readonly slot: HTMLElement;
  /** Live callouts, oldest first. Leaving ones are removed from this list when they start to go. */
  private items: Callout[] = [];
  /** Running totals of minor labels by text, so one interrupted by another can pick up again. */
  private readonly recent = new Map<string, { points: number; count: number; at: number }>();
  /**
   * Tricks of the last moment (spins, flips), kept even after a newer one took the slot: a landing fires its tricks in
   * one frame, and a perfect landing's line counts their points with its own.
   */
  private tricks: Array<{ label: string; points: number; at: number }> = [];
  /** 'In the flow' waiting for a young perfect landing to have its moment (flowIn), or null. */
  private flowWait: string | null = null;
  /** Lines waiting behind a young payoff line (admit), oldest first, and the timer for the first. */
  private readonly queued: Array<{ label: string; points: number; tone: StyleTone; at: number; race?: string; who?: string; stepped?: boolean }> = [];
  private queueTimer = 0;
  /** When the line leaving the slot finishes its exit: the next one fades in only then. */
  private exitUntil = 0;
  /** Round 11: a ward's line waiting out a race word (its timer), and when the ward's line went up. */
  private wardTimer = 0;
  private wardAt = -1e9;
  /** A paid combo waiting behind a ward's line. (Round 11, clear4: the biggest one waiting, `bankWait`, is the one said: a
   *  smaller combo banked just after replaced a save's 14,928 with "Combo +120", and the crash looked to eat the points.) */
  private bankTimer = 0;
  private bankWait: Parameters<Fx['cashIn']>[0] | null = null;
  /** Round 11 (clear5): a charm gate not yet ridden is close (Fx.archNear): its arches' tags hold the moment. */
  private arch = false;
  /** Called when a line comes or goes (the occluder cache). */
  onLayout: () => void = () => undefined;
  /** Round 12 (q1): the Voice every new line asks (game/voice.ts); off outside a run, when the slot's own rules hold. */
  voice: Voice = theVoice;
  private seq = 0;
  private tagNext: LineTag | null = null;
  /** Round 12 (q1): the Voice id of the line last asked (cashIn: the score joins its paid line). */
  private lastVid = '';
  /** Round 12 (q3): the Voice id of the last paid combo's line, standing or waiting (cashIn retires it). */
  private bankVid = '';
  /** Round 12 (q4): when the last paid line was asked (foldIntoCombo retires it only past its ordinary wait). */
  private bankAt = -1e9;
  /** Round 12 (q3): the Voice ids of the place's last step's words, standing or waiting (placeStepped retires them). */
  private readonly stepVids: string[] = [];
  /** Round 12 (q1): the Voice id of the last loss line asked ("Combo lost"): a wreck's pass rides it (wreckTag). */
  private lostVid = '';

  constructor(
    parent: HTMLElement,
    private readonly hud: Hud,
  ) {
    // (The layer that held the landing stamp and the cash-in's figure: kept, empty, so the overlay's layers and the
    // captures' selectors stand.)
    this.el = h('div', 'gs-fx');
    this.el.setAttribute('aria-hidden', 'true');
    parent.append(this.el);
    this.slot = hud.calloutSlot;
    hud.onComboIn = () => this.foldIntoCombo();
  }

  /** Round 11 (clear4): the combo has come up: the line that started it, just up, gives its points to the combo's figure.
   *  "Jumped over it +150" beside "x2 900 points" read as two sums that disagree. */
  private foldIntoCombo(): void {
    // (Round 12, q4: a new combo's chip has come up: the last pay's line, still waiting past the ordinary wait, NEWS_MS and a
    // second, goes, its figure to Details, as a new pay retires it (retireBank). Only a line given PAID_WAIT_MS, its chip
    // out of sight (cashIn), waits that long, and it never comes up late beside the next combo. Inside the ordinary wait it
    // waits on, as before: on a desk the gate's row hushes lines only, the chip stands beside the row, and the line comes
    // once the row goes, the critic's minor 1.)
    if (this.bankVid !== '' && this.voice.waits(this.bankVid) && performance.now() - this.bankAt > PAID_LINE_WAIT_MS) this.retireBank();
    const top = this.items[this.items.length - 1];
    if (!top || top.race !== undefined || top.ward === true || top.points <= 0 || top.raf !== 0 || (top.tone !== 'normal' && top.tone !== 'big')) return;
    if (performance.now() - top.born > COMBO_FOLD_MS) return;
    top.points = 0;
    this.fill(top);
  }

  /** The rider's projected position (the callout line no longer follows it; kept for the overlay's wiring). */
  setRider(_x: number, _y: number): void {}

  /** Round 12 (q1): the next line's tag with the Voice (the beat router knows what a beat's line is). */
  as(t: LineTag): this {
    this.tagNext = t;
    return this;
  }

  /** A style callout. The multiplier is not repeated per line: the combo carries it. */
  pop(label: string, points: number, tone: StyleTone, who?: string): void {
    if (tone === 'perfect') this.perfect(points);
    else this.line(label, points, tone, { who });
  }

  /** Round 8: a charm gate's offers as it comes up, each charm's name and gist, left to right as its arches stand. It
   *  is a choice to read, so it is never held out as a minor line, and on a phone it takes two lines rather than
   *  shrinking past reading. */
  gate(label: string): void {
    this.line(label, 0, 'normal', { wrap: true, force: true });
  }

  /**
   * Round 11 (clear5, DECISIONS 441): a charm's take line ("Guardian Wisp charm: a save each stage"). It takes the slot
   * at once and holds its whole life (TAKE_LIFE_MS). A race word on the line is retired, not stepped back: one cut by a
   * take came back 0.6 s later over it (clear4's pair 24). A race word or a payoff arriving while it is up waits behind
   * it, and goes stale there if its moment passes (the place says a pass). Only a forced line (a save, a crash's lost
   * combo) takes the slot from it.
   */
  take(label: string): void {
    this.line(label, 0, 'big', { force: true, take: true, life: TAKE_LIFE_MS, made: (c) => (c.take = true) });
  }

  /**
   * Round 11 (clear5, DECISIONS 441): a charm gate not yet ridden is within ARCH_WIN_M (on), or not (UI.archAhead). While
   * it is, its arches' tags win over a pass line: a pass, being passed, a slingshot or the lead is not said (Fx.side),
   * and those waiting are dropped. The place and the race pill still say it.
   */
  archNear(on: boolean): void {
    if (on === this.arch) return;
    this.arch = on;
    if (!on) return;
    for (let i = this.queued.length - 1; i >= 0; i--) {
      const r = this.queued[i].race;
      if (r !== undefined && !isNewsKey(r)) this.queued.splice(i, 1);
    }
  }

  /**
   * 'In the flow' (the director's flow-in beat), the run's momentum reward, from run 11 (the word list names the flow
   * there; before it nothing is said): its own line, vermillion (the player's colour, and flow's) at a size over a
   * trick's, ranked over your best's lines. It never waits in the queue: it takes the line at once, unless a perfect
   * landing has only just landed, which it waits out. Once the flow it names has gone out (Hud.flowOn), a line still
   * waiting is dropped.
   */
  flowIn(label: string): void {
    if (!this.hud.flowNamed) return;
    const text = label.trim() || tr('hud.call.flow');
    const top = this.items[this.items.length - 1];
    if (top && top.tone === 'perfect' && performance.now() - top.born < HOLD_MS) {
      this.flowWait = text;
      window.setTimeout(() => this.releaseFlow(), Math.max(0, top.born + HOLD_MS - performance.now()));
      return;
    }
    this.flowWait = null;
    this.line(text, 0, 'big', { force: true, flow: true });
  }

  /** The landing has had its moment: 'In the flow' that waited for it takes the line. */
  private releaseFlow(): void {
    const text = this.flowWait;
    this.flowWait = null;
    if (text === null || !this.hud.flowOn) return;
    this.line(text, 0, 'big', { force: true, flow: true });
  }

  /**
   * A race word (Hud.onSideLine): a pass, being passed, race news, the lead. It holds HOLD_MS against the next race
   * word, which replaces it in place when it tells the same story (sideAction) and otherwise waits its turn. It is
   * about the race, not your tricks: it never folds into a landing. `back` is when it first arrived and `stepped`
   * whether a trick already stepped it back once, for a word coming back from the queue: it goes stale QUEUE_STALE_MS
   * after it first arrived, however often it waited.
   */
  side(w: SideWord, back?: number, stepped = false): void {
    const text = w.text.trim();
    // (A tag set for this word goes with it, said or not: the critics' recheck n12, a race news tag left here tagged the
    // next save's line.)
    if (text === '') {
      this.tagNext = null;
      return;
    }
    // (Round 11, clear5, DECISIONS 441: inside ARCH_WIN_M of a gate the arches' tags win over a pass line: it is not
    // said, the place and the pill say it. "Old Wren passed you" stood over the tags 60 m out. News still is.)
    if (this.arch && !isNewsKey(w.key) && !this.voice.on) {
      this.tagNext = null;
      return;
    }
    // (Round 12, q1: a rider past your wreck rides the crash's own line while it stands, part of it, so it adds no new
    // thing; alone it waits its turn. Either way, said or dropped, the results' crash line names it. DECISIONS 462.)
    if (w.wreck === true && this.voice.on) this.tagNext = this.wreckTag();
    const now = performance.now();
    const top = this.items[this.items.length - 1];
    const act = sideAction(top, w.key, now);
    // (Round 11, clear4: a rider passing you is never stepped back after a line of yours cuts it short: as stepped already,
    // the next line retires it. "Pip Thistle passed you" came back twice in a crash's pile-up. Your own pass may be.)
    // (Round 11, clear5: nor is the lead, nor any big race word, a race won or a duel's end: "You took the lead" came back
    // 1.2 s after a "Combo +2,778" cut it, and "You got there first" 1.1 s after a save's line, each read as a second
    // time. The place says it.)
    if (w.by === true || w.key === LEAD_KEY || w.tone === 'big') stepped = true;
    // (Round 12, q3: a step's words wait out one 1.5 s gap as any race word, RACE_WAIT_MS, an owed pass back OWED_WAIT_MS;
    // the next step settles them, Fx.placeStepped. They say so once shown, SideWord.shown. Waiting at most 0.85 s, as
    // ccc26304 had it, they were dropped whenever anything new went up in the 0.65 s before the step: the critics'
    // recheck r1, run 11 by keys said 2 and dropped 15.)
    if (w.step === true && this.voice.on) {
      const tag = this.tagNext ?? lineTag(w.tone, w.key, {});
      this.tagNext = { ...tag, wait: w.owed === true ? Math.max(tag.wait ?? 0, OWED_WAIT_MS) : tag.wait, shown: w.shown };
    }
    if (top && act === 'replace') {
      this.tagNext = null;
      this.relabel(top, text, w.tone, now, w.name, back ?? now);
      if (w.step === true) {
        top.step = true;
        if (top.vid !== undefined) this.stepVids.push(top.vid);
        w.shown?.();
      } else if (top.step === true) {
        // (Round 12, q3: a step's words replaced in place by a race's result are that result now, said as it comes: the next
        // step does not retire them, the critic's q7.)
        top.step = false;
        const i = top.vid !== undefined ? this.stepVids.indexOf(top.vid) : -1;
        if (i >= 0) this.stepVids.splice(i, 1);
      }
    }
    else if (top && act === 'queue' && !this.voice.on) this.queue(text, 0, w.tone, top.born + HOLD_MS - now, w.key, back, w.name, stepped);
    else this.line(text, 0, w.tone, { race: w.key, back, who: w.name, stepped, step: w.step });
  }

  /** Round 12 (q3): the place stepped (Hud.onPlaceStep), with its words `w` (null: the place says it). The last step's
   *  words go: waiting, withdrawn (their fact the place's); standing on the line, they take the new step's words in place
   *  (relabel: the same line, its life again, a new thing to the Voice, Voice.relabel), or with none they go. So a step's
   *  words are never left beside a later step's place: m1's sheet had "You took the lead" up beside 3rd, and "Juno Vale
   *  passed you" said 1.7 s after the step it explained (the critics' q3 and r1). Under a lesson's or the gate's row's
   *  reserve the old words go, and the place says the step. A rider past your wreck still rides the crash's line
   *  (Fx.side). */
  placeStepped(w: SideWord | null = null): void {
    const top = this.items[this.items.length - 1];
    let take: Callout | undefined;
    for (const id of this.stepVids) {
      const c = this.items.find((x) => x.vid === id);
      if (c) {
        if (take === undefined && c === top && w !== null && w.wreck !== true && w.text.trim() !== '' && this.voice.on) take = c;
        else this.leave(c, true);
      } else if (this.voice.waits(id)) {
        if (this.voice.log) this.voice.dropped({ id, words: 'pass', dest: DEST.place }, 'cut');
        this.voice.cancel(id);
      }
    }
    this.stepVids.length = 0;
    if (w === null) return;
    if (take === undefined) {
      this.side(w);
      return;
    }
    this.tagNext = null;
    const text = w.text.trim();
    // (Round 12, q3, the critics' second recheck s1: new words are a new thing, and the Voice is told, so the next new
    // thing, a card waiting or a rider's tag, gives them their read time. Where no new thing may come, the old words go.)
    if (take.vid !== undefined && !this.voice.relabel(take.vid, text)) {
      this.leave(take, true);
      if (this.voice.log) this.voice.dropped({ id: take.vid, words: text, dest: DEST.place }, 'room');
      return;
    }
    const now = performance.now();
    this.relabel(take, text, w.tone, now, w.name, now);
    take.race = w.key;
    take.step = true;
    if (take.vid !== undefined) this.stepVids.push(take.vid);
    w.shown?.();
  }

  /** Round 12 (q1): a wreck's pass's tag: a race word whose fact is the results' crash line, part of the crash's own
   *  line ("Combo lost") while that stands on the slot. */
  private wreckTag(): LineTag {
    // (The crash's line standing, or still waiting for its turn: the pass goes with it, when it goes.)
    const host = this.lostVid !== '' && (this.voice.stands(this.lostVid) || this.voice.waits(this.lostVid)) ? this.lostVid : undefined;
    return host !== undefined ? { rank: RANK.raceWord, sys: 'race', wait: RACE_WAIT_MS, dest: DEST.results, joins: host, part: true } : { rank: RANK.raceWord, sys: 'race', wait: RACE_WAIT_MS, dest: DEST.results };
  }

  /** Round 12 (q1): a part's words under a line standing on the slot, in its callout; the line holds while both are read. */
  private joinLine(c: Callout, text: string, who: string | undefined): void {
    const sub = h('span', 'gs-call-sub');
    setLabel(sub, text, who);
    c.inner.append(sub);
    c.inner.classList.add('has-sub');
    this.arm(c, Math.max(this.remaining(c), LIFE_MS));
  }

  /**
   * A loss owns its beat (a crash, a lost combo, a broken streak, a sketchy landing): a perfect landing's line still up
   * goes in a fast fade, so a "Perfect landing" never shares the screen with it.
   */
  retireStamp(): void {
    for (const c of this.items.slice()) if (c.tone === 'perfect') this.leave(c, true);
    this.flowWait = null;
    this.exitUntil = Math.max(this.exitUntil, performance.now() + RETIRE_MS);
  }

  /**
   * The line slot's one entry point. `force` (a crash's lost combo) never waits behind a payoff line; `race` marks a
   * race word (Fx.side); `again` is a line coming back from the queue, and `back` when a race word first arrived (it
   * keeps its place and stale clock if it waits again); `stepped`: a trick already stepped that race word back off the
   * line once; `flow`: 'In the flow' (flowIn), which comes with `force`; `life`: how long it stays (a paid combo's).
   */
  private line(label: string, points: number, tone: StyleTone, o: LineOpts = {}): Callout | null {
    const raw = label.trim();
    const tag = o.tag ?? this.tagNext;
    this.tagNext = null;
    if (raw === '' || raw === '0') return null;
    const now = performance.now();
    const race = o.race;
    const flow = o.flow === true;
    const top = this.items[this.items.length - 1];
    // Round 12 (q1): with the Voice on, a new line asks it; what the slot's own rules decided (what waits behind what,
    // what steps back) is the Voice's: its rank, the 0.6 s a line has against a higher one, and the 1.5 s rule.
    const g = o.granted === true;
    if (this.voice.on && !g) return this.ask(raw, points, tone, o, tag ?? lineTag(tone, race, o), now);
    // Drafting a ghost is said once a spell; its later ticks reach the combo's figure alone.
    if (!g && raw === DRAFT && race === undefined) {
      if (this.hud.draftSaid) {
        this.remember(raw, points, 1, now);
        return null;
      }
      this.hud.draftSaid = true;
    }
    const text = DISPLAY[raw]?.() ?? raw;
    // A trick goes into the next perfect landing's line, if one follows in the same moment.
    if (!g && tone === 'big' && race === undefined && !o.again && !flow) this.noteTrick(text, points, now);
    // While the combo shows, a trick's points fold into its figure: the trick takes no line of its own. Words with no
    // points ("1 km", "Survived Tumbler's Gate") still speak.
    if (!g && this.hud.comboShown && points > 0 && race === undefined && !o.force && !o.wrap && (tone === 'normal' || tone === 'big')) {
      if (tone === 'normal') this.remember(text, points, 1, now);
      return null;
    }
    // Something new on the stack: a hushed callout line and combo come back at once (Hud.beat).
    this.hud.beat();
    // A race word on the line, or a perfect landing just landed, owns the moment: a minor line stays out under it. Its
    // points still reach the combo, and its running total is kept.
    if (!g && tone === 'normal' && race === undefined && !o.wrap && (raceHolds(top, now) || (top?.tone === 'perfect' && now - top.born < HOLD_MS))) {
      this.remember(text, points, 1, now);
      return null;
    }

    // (Round 11, clear5: a charm's take line holds its whole life. Anything but a forced line waits behind it, as long as
    // it is up.)
    if (!g && top !== undefined && top.take === true && !o.force && now < top.due) {
      if (tone === 'normal' && race === undefined) {
        this.remember(text, points, 1, now);
        return null;
      }
      this.queue(text, points, tone, top.due - now, race, o.back, o.who, o.stepped);
      return null;
    }
    // A repeat of the newest label folds into it: one line with summed points and a count pip more.
    const fold = !g && top !== undefined && o.bank !== true && top.bank !== true && top.label === text && (top.tone === 'lost') === (tone === 'lost') && top.raf === 0 && foldLife(top.up, now) > 0;
    // A loss line, a second best, a perfect landing, a race word, or a payoff over a payoff waits behind a payoff line
    // that has only just landed rather than erasing it, and takes the slot once that line has had its moment.
    const waits = tone === 'lost' || tone === 'best' || tone === 'perfect' || race !== undefined || (tone === 'big' && top?.tone === 'big' && top.race === undefined);
    if (!g && !fold && waits && top && admit(top, tone, now, o.force, race !== undefined) === 'queue') {
      this.queue(text, points, tone, top.born + (race !== undefined && top.tone === 'lost' ? LOST_HOLD_MS : HOLD_MS) - now, race, o.back, o.who, o.stepped);
      return null;
    }
    if (top && fold) return this.foldTop(top, text, points, tone, now);

    // The slot is full and every line on it outranks this one (a slipstream tick under a backflip): it is not shown, so
    // the bigger line keeps the moment. Its points still reach the combo. A race word has waited out the hold instead,
    // and takes the slot, and so does a forced line.
    if (!g && !o.force && tone !== 'lost' && race === undefined && this.items.length >= MAX_LINES && this.items.every((c) => RANK_OF[c.tone] > RANK_OF[tone])) {
      if (tone === 'normal') this.remember(text, points, 1, now);
      return null;
    }

    // A minor label back within a moment picks up its running total.
    let count = 1;
    let pts = points;
    if (tone === 'normal') {
      const r = this.recent.get(text);
      if (r && now - r.at < RESUME_MS) {
        count += r.count;
        pts += r.points;
      }
      this.remember(text, points, 1, now);
    }

    const inner = h('div', `gs-call is-${tone}`);
    // A race word, or any long line, shrinks to fit a phone's width (style.css .is-fit, --len its letter count).
    if (race !== undefined) inner.classList.add('is-race');
    if (flow) inner.classList.add('is-flow');
    // (Round 8: a charm gate's offers line may take two lines on a phone, and fits as two.)
    if (o.wrap) inner.classList.add('is-gate');
    if (fits(text, race)) {
      inner.classList.add('is-fit');
      inner.style.setProperty('--len', String(text.length));
      // (A rider's name in a long line gives way first: the rest of the line keeps --rest letters' room.)
      if (o.who && text.includes(o.who)) inner.style.setProperty('--rest', String(text.length - o.who.length));
    }
    const countEl = h('span', 'gs-call-count');
    const tEl = h('span', 'gs-call-t');
    setLabel(tEl, text, o.who);
    inner.append(h('span', 'gs-call-label', tEl, countEl));
    const ptsEl = h('span', 'gs-call-pts gs-num');
    inner.append(ptsEl);

    const wrap = h('div', 'gs-call-wrap', inner);
    this.slot.append(wrap);
    const item: Callout = { wrap, inner, label: text, tone, count, points: pts, countEl, ptsEl, tEl, race, who: o.who, flow, born: now, up: now, arrived: o.back ?? now, stepped: o.stepped === true, due: 0, anim: null, timer: 0, raf: 0, vid: o.vid, bank: o.bank, step: o.step };
    this.fill(item);

    // Beyond the line limit, the lowest-ranked (then the oldest) collapses. The previous newest becomes the older line
    // and leaves early, unless it outranks the newcomer. A race word that has not had its moment yet steps back into
    // the queue and comes back once the trick has held. It keeps the stale clock of its first arrival, and steps back
    // once: a second trick on it retires it, so one race word never prints three or four times.
    const prev = this.items[this.items.length - 1];
    const story = prev?.race;
    // (Round 11, clear5: a charm's take retires the race word it cuts: Fx.take.)
    const back = !g && race === undefined && o.take !== true ? stepBackAt(prev, now) : null;
    if (prev && story !== undefined && back !== null && !this.queued.some((q) => q.race === story)) this.queue(prev.label, 0, prev.tone, HOLD_MS, story, back, prev.who, true);
    this.items.push(item);
    this.cap(MAX_LINES);
    if (prev && this.items.includes(prev) && rankOf(prev) <= rankOf(item)) this.arm(prev, Math.min(OLDER_MS, this.remaining(prev)));

    // The line it replaces finishes its exit first: the newcomer holds at nothing till then, and its hold counts from
    // there.
    const left = this.exitUntil - performance.now();
    const delay = left > 0 ? Math.round(left + ENTRY_SLACK_MS) : 0;
    const life = o.life ?? LIFE_MS;
    item.born = now + delay;
    item.up = now + delay;
    item.anim = play(inner, holdFrames(tone, flow, life), { duration: life, delay, easing: 'linear', fill: 'both' }, true);
    this.arm(item, life + delay);
    this.onLayout();
    o.made?.(item);
    return item;
  }

  /** A repeat of the newest label folds into it: one line with summed points and a count pip more (words in place). */
  private foldTop(top: Callout, text: string, points: number, tone: StyleTone, now: number): Callout {
    top.count += 1;
    top.points += points;
    if (RANK_OF[tone] > rankOf(top)) {
      top.inner.classList.replace(`is-${top.tone}`, `is-${tone}`);
      top.tone = tone;
    }
    if (top.tone === 'normal') this.remember(text, points, 1, now);
    this.fill(top);
    top.anim?.cancel();
    const life = foldLife(top.up, now);
    top.anim = play(top.inner, refreshFrames(top.tone), { duration: life, easing: 'linear', fill: 'forwards' }, true);
    this.arm(top, life);
    this.onLayout();
    return top;
  }

  /**
   * Round 12 (q1): a new line asks the Voice. What stays in place first: a draft's spell said once, a trick noted for its
   * landing, a trick's points into the combo's figure while it shows, and the same words as the line up folded into it.
   * Then it waits for the top with its tag; granted, it goes up (line, granted); cut by a higher rank once it has had its
   * 0.6 s, it goes fast; dropped, its points were counted all the same.
   */
  private ask(raw: string, points: number, tone: StyleTone, o: LineOpts, tag: LineTag, now: number): Callout | null {
    const race = o.race;
    if (raw === DRAFT && race === undefined) {
      if (this.hud.draftSaid) {
        this.remember(raw, points, 1, now);
        return null;
      }
      this.hud.draftSaid = true;
    }
    const text = DISPLAY[raw]?.() ?? raw;
    if (tone === 'big' && race === undefined && !o.again && o.flow !== true) this.noteTrick(text, points, now);
    if (this.hud.comboShown && points > 0 && race === undefined && !o.force && !o.wrap && (tone === 'normal' || tone === 'big')) {
      if (tone === 'normal') this.remember(text, points, 1, now);
      return null;
    }
    const top = this.items[this.items.length - 1];
    // (Round 12, q3: never a paid combo's line, either way: m1's critics read "Combo +16,226" beside the chip's "+666",
    // two combos' pay folded into one figure no chip ever showed.)
    if (top && o.bank !== true && top.bank !== true && top.label === text && (top.tone === 'lost') === (tone === 'lost') && top.raf === 0 && foldLife(top.up, now) > 0) return this.foldTop(top, text, points, tone, now);
    const id = `line:${++this.seq}`;
    this.lastVid = id;
    if (o.step === true) this.stepVids.push(id);
    if (tone === 'lost') this.lostVid = id;
    this.voice.event(
      // (The take is the gate's own last word: the row's hush, which keeps the callout line empty while it stands, is not
      // for it, and in the settle the gate is ridden it goes first by rank, over the stage card.)
      { id, place: 'top', rank: tag.rank, sys: tag.sys, wait: tag.wait, dest: tag.dest, right: tag.right, words: text, kind: o.take ? undefined : 'line', joins: tag.joins, outlasts: tag.outlasts, hush: tag.hush, part: tag.part, size: tag.part === true ? 0 : undefined },
      {
        show: () => {
          // (A part of a line on the slot goes under its words, in its callout: one line, the crash's.)
          const host = tag.part === true && tag.joins !== undefined ? this.items.find((c) => c.vid === tag.joins) : undefined;
          if (host) {
            this.joinLine(host, text, o.who);
            tag.shown?.();
            return;
          }
          if (!this.line(raw, points, tone, { ...o, granted: true, vid: id })) this.voice.done(id);
          else tag.shown?.();
        },
        cut: () => {
          const c = this.items.find((x) => x.vid === id);
          if (c) this.leave(c, true);
          // (Round 12, q4: a paid line cut short by a higher thing gives its figure back to the chip, which gave way to it
          // while it stood, hud.ts PaidHold: the figure stays on screen, one at a time. Not a line that has stood its
          // NEWS_MS, which has said it, nor one cut by a fall, a save or a loss line: after the crash "+8,568" came back
          // beside the wipeout or "Combo lost", the critic's M5.)
          const by = this.voice.cutBy;
          const fell = by !== null && (by.rank === RANK.fall || (this.lostVid !== '' && by.id === this.lostVid));
          if (c && o.bank === true && !fell && performance.now() - c.born < NEWS_MS) this.hud.paid?.(points);
        },
        drop: () => {
          if (tone === 'normal') this.remember(text, points, 1, performance.now());
        },
      },
    );
    return null;
  }

  /**
   * A newer race word of the same story takes the line in place ("You passed Mika" over "You passed Tess" in one
   * slingshot burst, or "Tess passed you" over "You passed Tess"): a bump, and its hold starts again. `arrived` is
   * when the newer word first arrived (its stale clock, should a trick step it back).
   */
  private relabel(c: Callout, text: string, tone: StyleTone, now: number, who: string | undefined, arrived: number): void {
    c.label = text;
    c.who = who;
    c.arrived = arrived;
    c.stepped = false;
    setLabel(c.tEl, text, who);
    c.inner.classList.toggle('is-fit', fits(text, c.race));
    c.inner.style.setProperty('--len', String(text.length));
    if (tone !== c.tone) {
      c.inner.classList.replace(`is-${c.tone}`, `is-${tone}`);
      c.tone = tone;
    }
    // A line still waiting out the old line's exit simply enters with the newer words.
    if (c.born <= now) {
      c.born = now;
      c.up = now;
      c.anim?.cancel();
      c.anim = play(c.inner, refreshFrames(c.tone), { duration: LIFE_MS, easing: 'linear', fill: 'forwards' }, true);
      this.arm(c, LIFE_MS);
    }
    this.onLayout();
  }

  /**
   * A loss line, a second best, a payoff over a payoff or a race word waits its turn behind a payoff line (or a race
   * word behind a race word): it goes up once that line has held HOLD_MS. Two wait at most, in order. A repeat of a
   * waiting label refreshes it in place, and so does a newer race word of the same story. A crash's lost combo (force)
   * or the HUD going away drops them. `back` is when it first arrived (its stale clock), for one coming back from the
   * head of the queue, which keeps its place in line; `stepped`: a race word a trick already stepped back once.
   */
  private queue(label: string, points: number, tone: StyleTone, ms: number, race?: string, back?: number, who?: string, stepped = false): void {
    const at = back ?? performance.now();
    const same = this.queued.find((q) => (race !== undefined ? q.race === race : q.race === undefined && q.label === label));
    if (same) {
      same.label = label;
      same.who = who;
      same.points = points;
      same.tone = tone;
      same.at = Math.max(same.at, at);
      same.stepped = stepped;
    } else {
      // One back from the head of the queue (or stepping back off the line) keeps its place in line.
      if (back !== undefined) this.queued.unshift({ label, points, tone, at, race, who, stepped });
      else this.queued.push({ label, points, tone, at, race, who, stepped });
      // Over the limit, a news line goes first, then the oldest.
      while (this.queued.length > QUEUE_MAX) {
        const n = this.queued.findIndex((q) => isNewsKey(q.race));
        this.queued.splice(n >= 0 ? n : 0, 1);
      }
    }
    this.armQueue(ms);
  }

  private armQueue(ms: number): void {
    window.clearTimeout(this.queueTimer);
    this.queueTimer = window.setTimeout(() => this.flushQueue(), Math.max(0, ms));
  }

  /** The oldest waiting line takes the slot (it may wait again behind a newer payoff line). */
  private flushQueue(): void {
    const q = this.queued.shift();
    // Stale once it has waited about a second: by then the moment it named has passed.
    if (q && queueFresh(q.at, performance.now())) {
      if (q.race !== undefined) this.side({ text: q.label, tone: q.tone, key: q.race, name: q.who }, q.at, q.stepped === true);
      else this.line(q.label, q.points, q.tone, { again: true });
    }
    if (this.queued.length > 0) {
      const top = this.items[this.items.length - 1];
      this.armQueue(top ? top.born + HOLD_MS - performance.now() : 0);
    }
  }

  private dropQueued(): void {
    this.queued.length = 0;
    window.clearTimeout(this.queueTimer);
  }

  /** Keeps at most `n` lines: the weakest (then the oldest) goes. */
  private cap(n: number): void {
    while (this.items.length > n) this.leave(this.weakest(this.items[this.items.length - 1]), true);
  }

  /** Notes a trick for the next perfect landing's line (same label sums), dropping stale ones. */
  private noteTrick(label: string, points: number, now: number): void {
    this.tricks = this.tricks.filter((t) => now - t.at <= LANDING_MS);
    const t = this.tricks.find((x) => x.label === label);
    if (t) t.points += points;
    else this.tricks.push({ label, points, at: now });
  }

  /** The points of this landing's tricks, taken (they are counted once, on the landing's line). */
  private takeTricks(now: number): number {
    let n = 0;
    for (const t of this.tricks) if (now - t.at <= LANDING_MS) n += t.points;
    this.tricks.length = 0;
    return n;
  }

  /** Adds to a minor label's running total (it restarts once the label has been away too long). */
  private remember(text: string, points: number, n: number, now: number): void {
    const r = this.recent.get(text);
    if (!r) {
      this.recent.set(text, { points, count: n, at: now });
      return;
    }
    const live = now - r.at < RESUME_MS;
    r.points = live ? r.points + points : points;
    r.count = live ? r.count + n : n;
    r.at = now;
  }

  /** The HUD is going away (results): the callout line goes with it. */
  clear(): void {
    this.flowWait = null;
    this.tagNext = null;
    this.lostVid = '';
    window.clearTimeout(this.wardTimer);
    window.clearTimeout(this.bankTimer);
    this.bankWait = null;
    this.wardTimer = 0;
    this.wardAt = -1e9;
    this.arch = false;
    this.dropQueued();
    this.exitUntil = 0;
    this.recent.clear();
    this.tricks.length = 0;
    for (const c of this.items.splice(0)) {
      window.clearTimeout(c.timer);
      cancelAnimationFrame(c.raf);
      c.anim?.cancel();
      c.wrap.remove();
    }
    this.onLayout();
  }

  /**
   * Writes the count and points of a callout. The count is a row of small pips (CSS draws --n of them), never "x3":
   * "×" is the combo multiplier's alone.
   */
  private fill(c: Callout): void {
    const n = Math.min(MAX_PIPS, c.count);
    c.countEl.hidden = n < 2;
    if (n >= 2) c.countEl.style.setProperty('--n', String(n));
    c.ptsEl.textContent = c.points !== 0 ? (c.tone === 'lost' ? '-' : '+') + fmt(Math.abs(c.points)) : '';
    c.ptsEl.hidden = c.points === 0;
  }

  /** The live line to drop for a newcomer: the lowest rank, the oldest among equals. */
  private weakest(except: Callout): Callout {
    let w: Callout | null = null;
    for (const c of this.items) if (c !== except && (!w || rankOf(c) < rankOf(w))) w = c;
    return w ?? this.items[0];
  }

  private remaining(c: Callout): number {
    return Math.max(0, c.due - performance.now());
  }

  private arm(c: Callout, ms: number): void {
    window.clearTimeout(c.timer);
    c.due = performance.now() + ms;
    c.timer = window.setTimeout(() => this.leave(c, false), ms);
  }

  /**
   * Takes a callout out of the slot. The line rises a little as it fades, and its row collapses (a CSS grid row easing
   * to zero), so the line below slides up into its place. `fast` is the collapse for a bumped line.
   */
  private leave(c: Callout, fast: boolean): void {
    const i = this.items.indexOf(c);
    if (i < 0) return;
    this.items.splice(i, 1);
    if (c.vid !== undefined) this.voice.done(c.vid);
    window.clearTimeout(c.timer);
    cancelAnimationFrame(c.raf);
    c.raf = 0;
    c.anim?.cancel();
    c.anim = null;
    this.onLayout();
    // Bumped in the same frame it was made (several style events on one landing): never seen, so there is nothing to
    // animate.
    if (fast && performance.now() - c.born < 50) {
      c.wrap.remove();
      return;
    }
    c.wrap.classList.add('is-gone', fast ? 'is-fast' : 'is-slow');
    this.exitUntil = Math.max(this.exitUntil, performance.now() + (fast ? COLLAPSE_MS : OUT_MS));
    // (Round 8: the words fade first and the line rises after. The row closes on an ease-out, fast at the start, so
    // with the fade on an ease-in two leaving lines met while both still read, printed over each other.)
    const a = fast
      ? play(c.inner, [{ opacity: 1, transform: 'none' }, { opacity: 0.12, transform: 'translateY(-3px) scale(0.94)', offset: 0.4 }, { opacity: 0, transform: 'translateY(-6px) scale(0.9)' }], { duration: COLLAPSE_MS, easing: 'linear', fill: 'forwards' })
      : play(c.inner, leaveFrames(c.tone), { duration: OUT_MS, easing: 'linear', fill: 'forwards' });
    const rm = () => {
      c.wrap.remove();
      this.onLayout();
    };
    if (a) a.onfinish = rm;
    else rm();
  }

  /**
   * A perfect landing (the sim's 'perfect' style line): "Perfect landing" with its points and the points of the tricks
   * this same landing made, counted once.
   */
  private perfect(points: number): void {
    const now = performance.now();
    this.line(this.landingWord(1), points + this.takeTricks(now), 'perfect');
  }

  /** A perfect landing is named from run 3, when it is taught (DECISIONS 413); before, it is a good landing. */
  private landingWord(streak: number): string {
    if (this.hud.runNo < LANDING_RUN) return tr('hud.call.goodLanding');
    return streak >= 2 ? tr('hud.call.perfectRow', { n: streak }) : tr('hud.call.perfect');
  }

  /**
   * A perfect landing (the director's stomp beat): "Perfect landing", and from the second in a row "2 perfect landings",
   * with the points of its parts and of this landing's tricks.
   */
  stomp(_title: string, lead: ReadonlyArray<StampPart>, streak: number): void {
    const now = performance.now();
    const pts = lead.reduce((n, p) => n + Math.max(0, p.points), 0) + this.takeTricks(now);
    this.line(this.landingWord(Math.max(1, Math.round(streak))), pts, 'perfect');
  }

  /** A finale said on the line ("Yeti hop +1,500"): its title with the points of its parts. */
  stamp(title: string, parts: ReadonlyArray<StampPart>): void {
    const raw = title.trim();
    if (raw === '') return;
    this.tricks.length = 0;
    this.line(raw, parts.reduce((n, p) => n + Math.max(0, p.points), 0), 'big');
  }

  /**
   * Round 11 (teach1, T1): a lit lantern took a crash: "Your lantern saved you", in the lantern's marigold, on a line
   * that never loses the slot. A race word younger than its hold keeps the line at most WARD_WAIT_MS more; the combo the
   * ward banks waits behind it (cashIn).
   */
  ward(label: string): void {
    const text = label.trim();
    if (text === '') return;
    const now = performance.now();
    window.clearTimeout(this.wardTimer);
    this.wardAt = now;
    const top = this.items[this.items.length - 1];
    // (Round 12, q1: with the Voice on, a save is right of way: it goes at once.)
    const wait = top && top.race !== undefined && !this.voice.on ? Math.min(WARD_WAIT_MS, top.born + HOLD_MS - now) : 0;
    // (Its own tag always, as the fall's line: never one left pending, the critics' recheck n12.)
    const tag = WARD_TAG;
    this.tagNext = null;
    const go = (): void => {
      this.wardTimer = 0;
      this.wardAt = performance.now();
      this.line(text, 0, 'big', {
        force: true,
        life: LIFE_MS + 250,
        tag,
        made: (c) => {
          c.ward = true;
          c.inner.classList.add('is-ward');
        },
      });
    };
    if (wait > 0) this.wardTimer = window.setTimeout(go, wait);
    else go();
  }

  /** Combo paid at tier 0 (the game's direct comboBank call). */
  bank(points: number, mult: number): void {
    this.cashIn({ points, mult, origin: Math.round(points / Math.max(1, mult)), tier: 0, header: null, bump: false });
  }

  /**
   * A combo paid (the director's bank beat), graded by tier (src/game/stake.ts): "Combo +4,296" on the line, the figure
   * rolling up from the combo's own points to what its multiplier made of them in the bank sound's ticks (bankFigure),
   * your best combo yet in gold-white; the score shows under the time for 2 s. Reduced motion shows the paid figure at
   * once.
   */
  cashIn(b: { points: number; mult: number; origin: number; tier: BankTier; header: 'best' | 'big' | null; bump: boolean }): void {
    // (Round 11: a ward's line, or one waiting out a race word, keeps the slot WARD_HOLD_MS; the combo it banked waits.)
    // (Round 11, clear5: and so does a charm's take line, its whole life: "Comet’s Tail charm: faster boosts, no saves"
    // went 0.5 s up for "Combo +6,055", and a reader of reading 2 never read the charm they had taken.)
    const take = this.items.find((c) => c.take === true && c.due > performance.now());
    // (Round 12, q1: a paid combo's line waits out a 1.5 s gap and a second more on every run: on the first ten it is the
    // combo's word, the score hidden; from run 11 the score rides it, so a line dropped is a bank with no score. In the
    // recheck's sitting, run 11 waiting 1 s, four of five paid lines were dropped.)
    // (Round 12, q4, m1b's third finding: a combo paid with its chip out of sight, held under the cards and lines that took
    // the top, keeps its line waiting as long as the chip waits, PAID_WAIT_MS: "×7 6,552 points" went under a gate's row,
    // and its "Combo +8,568" waited 2.5 s under a stage card and a set piece's card and was dropped, so the run's biggest
    // combo came back only as a bare figure 5.9 s later. The line is said as the top frees, and the chip gives way to it.)
    const tag = this.tagNext ?? { rank: RANK.paid, wait: this.hud.chipUnseen === true ? PAID_WAIT_MS : PAID_LINE_WAIT_MS, dest: DEST.detailsPoints };
    this.tagNext = null;
    const wardLeft = this.voice.on ? 0 : Math.max(this.wardAt + WARD_HOLD_MS - performance.now() + (this.wardTimer ? WARD_WAIT_MS : 0), take ? take.due - performance.now() : 0);
    if (wardLeft > 0) {
      this.hud.showScore();
      if (!this.bankWait || b.points > this.bankWait.points) this.bankWait = b;
      window.clearTimeout(this.bankTimer);
      this.bankTimer = window.setTimeout(() => {
        const w = this.bankWait;
        this.bankWait = null;
        if (w) this.cashIn(w);
      }, wardLeft);
      return;
    }
    // (A smaller one than the combo waiting is said by the score alone.)
    if (this.bankWait && this.bankWait.points > b.points) {
      this.hud.showScore();
      return;
    }
    const best = b.header === 'best';
    // The line it replaces is the combo's own story: it goes now. (Round 12, q1: with the Voice on, by its rank.)
    if (!this.voice.on) for (const c of this.items.slice()) if (c.race === undefined && c.tone !== 'lost') this.leave(c, true);
    const roll = (item: Callout): void => {
      if (reduced()) return;
      const t0 = performance.now() + Math.max(0, item.born - performance.now());
      let shown = -1;
      const step = () => {
        const v = bankFigure(b, performance.now() - t0);
        if (v !== shown) {
          shown = v;
          item.ptsEl.textContent = tr('hud.combo.plus', { n: fmt(v) });
        }
        item.raf = v < b.points ? requestAnimationFrame(step) : 0;
      };
      step();
    };
    // (Round 12, q3: one figure to a combo. A new pay retires the last one's line, standing or waiting: the chip holds the
    // newest pay, and m1's sheet had "Combo +16,065" wait behind the lantern's card while the chip took the next pay's
    // "+666", then go up under it. Its points are in the run's, on Details.)
    this.retireBank();
    const was = this.lastVid;
    this.bankAt = performance.now();
    // (From run 11 the score rides it: it stands BANK_LIFE_MS, so the score does its 1.5 s and more, the critics' recheck n4.)
    const life = b.tier > 0 || scoreSaid(this.hud.runNo, this.voice.points) ? BANK_LIFE_MS : LIFE_MS;
    this.line(tr(best ? 'hud.call.bestCombo' : 'hud.call.combo'), b.points, best ? 'best' : 'big', { force: true, life, tag, made: roll, bank: true });
    // (Round 12, q1: from run 11 the score rides the line that pays it, DECISIONS 462: joined to it, uncounted. And the chip
    // leaves holding the figure, under the line while it stands, alone if the line never gets the top.)
    const vid = this.voice.on && this.lastVid !== was ? this.lastVid : undefined;
    this.bankVid = vid ?? '';
    this.hud.showScore(false, undefined, vid, true);
    this.hud.paid?.(b.points, vid);
  }

  /** Round 12 (q3): the last paid combo's line goes: standing, at once (fast); waiting, withdrawn, its figure to Details. */
  private retireBank(): void {
    const id = this.bankVid;
    this.bankVid = '';
    if (id === '') return;
    const c = this.items.find((x) => x.vid === id);
    if (c) this.leave(c, true);
    else if (this.voice.waits(id)) {
      if (this.voice.log) this.voice.dropped({ id, words: tr('hud.call.combo'), dest: DEST.detailsPoints }, 'cut');
      this.voice.cancel(id);
    }
  }

  /**
   * A combo lost to a crash (the director's comboLost beat): "Combo lost" (or "Best combo lost") with the figure it was
   * worth. A perfect landing's line still up retires first.
   */
  lost(points: number, stake: number, best: boolean, _crack: boolean): void {
    this.retireStamp();
    this.dropQueued();
    this.line(tr(best ? 'hud.call.bestComboLost' : 'hud.call.comboLost'), stake > 0 ? stake : points, 'lost', { force: true });
  }
}

/**
 * Writes a callout's label. A ghost's name in it keeps its own case ("You passed Kai_on_Tour"): it is a handle, and a
 * handle is never machine-translated.
 */
function setLabel(el: HTMLElement, text: string, who?: string): void {
  const i = who ? text.lastIndexOf(who) : -1;
  if (!who || i < 0) {
    el.textContent = text;
    return;
  }
  const whoEl = h('span', 'gs-call-who', who);
  whoEl.translate = false;
  el.replaceChildren(text.slice(0, i), whoEl, text.slice(i + who.length));
}

/** Letters past which any callout line shrinks to fit a phone's width. Shorter lines keep their tone's size. */
const FIT_LEN = 18;

/** Whether a line gets the phone-width fit: every race word, and any long line. */
function fits(text: string, race: string | undefined): boolean {
  return race !== undefined || text.length > FIT_LEN;
}

/**
 * Enter and hold: in from above, 10 px and from nothing over about 240 ms, then held. The exit is a separate
 * animation. Every line is opaque within a few frames, so a callout never reads as faded or disabled. 'In the flow'
 * (`flow`) and a perfect landing punch a little; a loss lands with a short shake.
 */
function holdFrames(tone: StyleTone, flow: boolean, life: number): Keyframe[] {
  const at = (ms: number) => Math.min(0.99, ms / Math.max(1, life));
  if (tone === 'lost') {
    return [
      { opacity: 0, transform: 'translateY(-10px)', offset: 0 },
      { opacity: 1, transform: 'none', offset: at(160) },
      { opacity: 1, transform: 'translateX(-3px)', offset: at(220) },
      { opacity: 1, transform: 'translateX(2px)', offset: at(280) },
      { opacity: 1, transform: 'none', offset: at(340) },
      { opacity: 1, transform: 'none', offset: 1 },
    ];
  }
  const peak = flow || tone === 'perfect' ? 1.08 : 1;
  return [
    { opacity: 0, transform: 'translateY(-10px)', offset: 0, easing: SPRING },
    { opacity: 1, transform: `scale(${peak})`, offset: at(170) },
    { opacity: 1, transform: 'none', offset: at(260) },
    { opacity: 1, transform: 'none', offset: 1 },
  ];
}

/** A merged repeat: a quick bump from wherever the callout is, then hold again. */
function refreshFrames(tone: StyleTone): Keyframe[] {
  const peak = tone === 'lost' ? 1.04 : 1.08;
  return [
    { opacity: 1, transform: `scale(${peak})`, offset: 0 },
    { opacity: 1, transform: 'scale(1)', offset: 0.18 },
    { opacity: 1, transform: 'scale(1)', offset: 1 },
  ];
}

/** A line leaves the way it came: up and out over about 200 ms. */
function leaveFrames(_tone: StyleTone): Keyframe[] {
  return [
    { opacity: 1, transform: 'none' },
    { opacity: 0.12, transform: 'translateY(-4px)', offset: 0.5 },
    { opacity: 0, transform: 'translateY(-10px)' },
  ];
}
