import type { GhostKind, HudModel, HudTeach, MirrorRect, ScreenRect, StyleTone, UIHandlers } from './contract';
import { Mood, moodInfo } from '../sim/chaos';
import { btn, Flag, h, kbd, Layer, padBtn, sr, Txt, type Ctx } from './dom';
import { clock } from '../game/standing';
import { fmt, kindCls, NBSP, ordinal } from './fmt';
import { icon } from './icons';
import { keyOf } from './keycaps';
import { bump, EASE_OUT, play, reduced } from './motion';
import { pageBeat } from './pagebeat';
import { ride } from './presence';
import { figures, figuresAllowed, type Fig } from './figures';
import { tr } from './deck/hud';
import { CHIP_BOX, pushBox, pushRect } from './rects';
import { eventWords } from './deck/names';
import { Motes, type MoteKind } from './motes';
import './teach.css';
import { DEST, hushes, NEWS_MS, placeSteps, RANK, voice, type Ask, type Voice } from '../game/voice';
import { scoreSaid } from '../game/reached';

/** Round 12 (q1): the avalanche's gap under this (m) is the danger, right of way with the Voice (Q0's rank 100). */
const DANGER_ASK_M = 20;
/** Round 12 (q2): a first cell this far gold (of 100) reads as filling: a fall says "no cell full", not "not lit". */
const LANTERN_PART = 10;
/** Round 12 (q1, Q3): a pass waits this long (ms) for the place's step it is the reason for; past it, it was undone or
 *  the place said it, and it is dropped to the place. */
const PASS_WHY_MS = 3500;
/** Round 12 (q4, m1b's seventh finding): how long after a save (the lantern's or a charm's ward, which keeps the sled
 *  riding at 84% of its speed, sim.ts WARD_KEEP) a rider's pass of you is the crash's: a step down made of such passes
 *  says "The crash slowed you". m1b's run 1 went from 2nd to 6th 3.6 to 8.5 s after "Your lantern saved you", and
 *  nothing said why. Six seconds, on the pass, not the step (the critic of q4, M3): in 48 bot rides cut to 84% at 40,
 *  70 and 100 s on every mountain, the speed lost came back to within 1 m/s of the same ride uncut at a median 6.0 s
 *  (quartiles 3.7 and 8.7 s); a rider passing after that passes for their own speed. The step that says it comes up to
 *  PASS_WHY_MS after its pass, as any step does. Eight seconds on the step, as before, said it for a pass made before
 *  the crash. */
export const SLOW_WHY_MS = 6000;
/** Round 12 (q1, Q3): a showdown's or a duel's result about a rider says what a pass of that rider would, this long
 *  (ms) after: the pass is not said again (the showdown over the duel over the pass). */
const RIVAL_OVER_PASS_MS = 2500;
/** Round 12 (q1): the pass words that are a race's or a duel's result, said as they come (flashPass); every other is a
 *  pass, said as its step's reason. */
/** Round 12 (q1): whether the combo's chip is wanted this frame: a combo running that is worth keeping (or whose chip is
 *  up), taught on the save, or brought by its lesson standing now (DECISIONS 462). */
export function chipWanted(active: boolean, up: boolean, worth: boolean, taught: boolean | undefined, lessonUp: boolean): boolean {
  return active && (up || worth) && (taught !== false || lessonUp);
}

/** Round 12 (q3): whether the live combo's chip is held this frame (its clock alone in its place, Hud.update): wanted,
 *  not standing, and it has stood this combo (`st.stood`, kept here: set as it stands, cleared once its combo is not
 *  wanted). Gone and back, a chip given way to a pass line or a card read as a combo lost (m1's Q6c, both critics). */
export function chipHeld(st: { stood: boolean }, want: boolean, live: boolean, voiceOn: boolean): boolean {
  if (live) st.stood = true;
  else if (!want) st.stood = false;
  return voiceOn && want && !live && st.stood;
}

/** Round 12 (q3): one frame of the combo's chip (Hud.update): `live`, standing as its combo runs; `held`, given way to a
 *  higher thing in the top, its clock alone in its place (chipHeld); `yields`, held under a gate's row that hushes chips
 *  (archtags.ts ROW_HUSH_CHIP), out of sight; `paid`, holding a pay's figure (PaidHold). `want`: the chip is wanted
 *  (chipWanted); `fresh`: a new combo worth keeping runs. Under a row that hushes chips a live chip asks for nothing and a
 *  paid figure waits. Written into `out`, the caller's (no object a frame, the critics' recheck r2), and returned. */
export function chipFrame(out: ChipFrame, st: { stood: boolean }, hold: PaidHold, ask: Ask, want: boolean, fresh: boolean, now: number, v: Voice = voice): ChipFrame {
  const rowHolds = v.on && hushes(v.holderAsk('low')?.hush, 'chip');
  out.live = want && !rowHolds && v.state(ask);
  out.held = chipHeld(st, want, out.live, v.on);
  out.paid = !rowHolds && hold.frame(now, out.live || out.held, fresh, v);
  out.yields = out.held && rowHolds;
  return out;
}
/** Round 12 (q3): one frame of the combo's chip (chipFrame). */
export interface ChipFrame {
  live: boolean;
  held: boolean;
  yields: boolean;
  paid: boolean;
}

/** Round 12 (q3): the paid chip's figure, written on each frame it stands whose figure is not the one written
 *  (`st.pts`, the caller's; -1 when not paid), so a second pay while the first's figure stands shows its own: written
 *  only as the chip turned paid, "Combo +161" stood under "+666" (the critic's q1). Its words are made only when the
 *  figure changes (the critics' recheck r2). True when it wrote. */
export function writePaid(t: Txt, paid: boolean, pts: number, st: { pts: number }): boolean {
  if (!paid) {
    st.pts = -1;
    return false;
  }
  if (pts === st.pts) return false;
  st.pts = pts;
  return t.str(tr('hud.combo.plus', { n: fmt(pts) }));
}

export const RIVAL_WORDS: ReadonlySet<string> = new Set(['lineWon', 'duelWon', 'heldOff']);

/** Round 12 (q1): the HUD's asks of the Voice, one each, rewritten in place by the frame (Hud.update): no object a frame. */
export function hudAsks(): Record<'toLine' | 'pill' | 'raceLine' | 'combo' | 'danger' | 'score' | 'paid', Ask> {
  return {
    // (Under the pill when it stands: a close finish keeps its rider, Q0's 38 over the pill alone otherwise.)
    toLine: { id: 'toline', place: 'top', rank: RANK.toLine, words: 'toline', under: 'pill', settle: 150 },
    pill: { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: '', settle: 150 },
    raceLine: { id: 'raceline', place: 'top', rank: RANK.pillLine, words: 'raceline', joins: 'pill', sys: 'race', settle: 150 },
    // (Under its lesson while that stands, part of it: the lesson brings the chip, DECISIONS 462.)
    // (Round 12, q3: a chip, for the gate's row's hush where the row meets it, archtags.ts.)
    combo: { id: 'combo', place: 'top', rank: RANK.chip, words: 'combo', settle: 150, under: 'lesson:combo', part: true, kind: 'chip' },
    // (In the top's corner: your fall's line or a save stands beside it.)
    danger: { id: 'danger', place: 'top', rank: RANK.chase, words: 'avalanche', corner: true },
    // (Under the time, holding no place: counted as any thing with words; under what pays it, uncounted, update.)
    score: { id: 'score', place: 'side', rank: RANK.score, words: 'score', settle: 150 },
    // (The chip as it leaves holding a paid combo's figure: beside the places, the chip's own id, so a chip standing goes
    // on standing, its words changing in place, not new. DECISIONS 462.)
    paid: { id: 'combo', place: 'side', rank: RANK.paid, words: 'combo', kind: 'chip' },
  };
}

// In-run HUD (round 10, D2): a racer reads it at a glance. Four things stay on screen, place and time first:
//   - top left, the place as the lead figure ("2nd of 6"), the time under it;
//   - top right, the lantern (round 11: on run 1 once its three lessons are done or a cell lights, from the start on
//     every later run) and pause.
// Everything else shows when it matters and goes again:
//   - the score, under the time, for 2 s after a combo pays into it;
//   - the line to the finish, an ink chip with the flag, in the last 300 m;
//   - the race pill at top centre ("Juno Vale 3 m ahead"), while a rider is within 10 m, a race to a line of light is
//     on, or in the last 300 m, and for 2 s after none of these holds;
//   - the combo, once it is worth keeping (3 moves or 1,500 at stake): "×3 3,291 points" over its clock, "Don't fall"
//     while a big one's clock runs out;
//   - one callout line under the pill or the card (Fx), four words or fewer, gone within 2 s: passes, landings,
//     tricks, falls ("You passed Old Wren", "Perfect landing", "Combo +4,296", "2 falls left").
// The one card slot is the notices' band (notices.ts): it docks over the race pill, which waits for it.
//
// What left the HUD (notes/r10-sketch.md 3): the bare score figure, the distance, the stage line (a card at each
// stage), the get-up pips (a callout after a fall), the mood chip and the event countdown (the reveal and the danger
// card say them), "at stake", "FLOW" before run 11, the drift and slipstream pills (the moves are callouts), the
// landing stamp and the cash-in across the middle (the callout line), the crown and "level", "neck and neck" and
// "Duel" on the pill.
//
// The DOM is written as little as it can be (DECISIONS 205 and 217): nodes are built once and each value is diffed, so
// a frame where nothing changed touches nothing. The running figures (the time, the lantern's fill, the combo's clock)
// land on the page's shared beat; fills move by transform. Only the time changes several times a second, and on Low
// the canvas draws it (figures.ts).
//
// The avalanche unit is the one instrument a chase adds: the mirror and its meter hang in the top-right corner under
// the lantern and pause in landscape, beside them on a phone held upright (contract C2).

/**
 * Airborne and nothing new for this long: the combo fades back by half (hush), so the jump against the sun is the
 * picture. Any new beat brings it back at once. (The callout line is not hushed: a line faded to a trace was neither
 * read nor gone.)
 */
export const HUSH_AFTER_MS = 450;
/** The mirror's rect outlives the chase by the world's fade-out, and goes out with the telegraph. */
const MIRROR_HOLD_MS = 900;
const WARN_HOLD_MS = 4500;
/** A rank change shows once it has held this long; rank ticks animate at most this often. */
export const RANK_SETTLE_MS = 180;
const TICK_GAP_MS = 500;
/** How long a place change shows its arrow and count after "of 6" steps out for it. */
const DELTA_MS = 1500;
/** Round 11 (first2): a first-time card waits this long (ms) after a race to the banner is decided. */
const RACE_AFTER_MS = 1500;
/** A gained place turns its numeral mint once its punch has peaked, for this long (the colour snaps). */
const GAIN_DELAY_MS = 200;
const GAIN_MS = 800;
/** A snuffed flow's ring and tag go grey, then fade out over this long. */
export const FLOW_SNUFF_MS = 150;
/**
 * The gap number changes only once the gap is a metre from the shown number, and each number holds at
 * least GAP_DWELL_MS (C12): the race maths' half-metre jitter never shimmers "13 m" and "14 m".
 */
export const GAP_HOLD_M = 1;
export const GAP_DWELL_MS = 250;
/**
 * At a run's start the tracks come ready one by one ("1st of 2", "of 4", "of 6" inside half a second): the place
 * shows once the field's count has held OF_STABLE_MS, or OF_WAIT_MS after it first came, so its first numbers are
 * the field's.
 */
export const OF_STABLE_MS = 350;
export const OF_WAIT_MS = 1000;
/** The race pill shows while the rider it names is this close (m), and stays this long after (ms). */
export const PILL_NEAR_M = 10;
export const PILL_LINGER_MS = 2000;
/** Round 11 (clear3): and not in a run's first moment (s, on the run's clock). Its first frames still carry a rider from
 *  before the start, and every run from the second opened on one 25 to 146 m away ("Bram Oakhollow 91 m behind you"). */
export const PILL_SETTLE_S = 0.6;
/** The last stretch (m): the line to the finish joins the time, and the pill keeps its rider to the line. */
export const FINISH_M = 300;
/** How often the course strip's dots move (ms): under a pixel a step at the pace of a run. */
const COURSE_MS = 250;
/** The combo shows once it is worth keeping: this many moves, or this much at stake. */
export const COMBO_MOVES = 3;
export const COMBO_STAKE = 1500;
/** How long the score stays under the time once a combo has paid into it. */
export const SCORE_MS = 2000;
/** Round 12 (q1): how long the score may wait for what pays it to come up: a paid line waits 2.5 s (fx.ts cashIn), the
 *  paid chip PAID_WAIT_MS. */
const SCORE_WAIT_MS = NEWS_MS + 3600;
/** Round 12 (q1): a paid combo's chip holds its figure this long once up (a paid line's life, fx.ts BANK_LIFE_MS), and is
 *  wanted up to PAID_WAIT_MS for it to come up: twice a paid line's 2.5 s, so it comes after a line that is dropped. A
 *  new thing just before the bank and another in the next settle (a rider's tag, then a lamplit line's card) held it
 *  past 2.5 s, and the bank left nothing on screen (keys run 11 in the recheck's second look). */
export const PAID_MS = 1750;
/** Round 12 (q2, decision 7 at the critics' recheck): a cleared thing's name on the combo chip's line, under its clock
 *  ("Jumped a log"): how long it stands, and how long it waits for a chip to stand (a landing's bank or a combo coming up
 *  is drawn the frame after its beat). */
export const CHIP_SAY_MS = 1500;
export const CHIP_SAY_WAIT_MS = 250;
export const PAID_WAIT_MS = 5000;

/**
 * Round 12 (q1): the running score with the Voice (DECISIONS 462): it stands while due, beside the places and counted,
 * or riding under what pays it (the paid line, the finish card), part of it and uncounted. Apart from the DOM: the HUD
 * runs it, and so does a test's stand-in.
 */
export class ScoreRide {
  /** When it goes, once up (`ms` from when it came up). */
  private until = -1e9;
  /** Until when it may wait to come up. */
  private due = -1e9;
  private ms = 0;
  private up = false;
  /** Whether its line has stood beside it this ride (its time runs again from then). */
  private met = false;
  private join = '';
  private alt = '';
  constructor(readonly ask: Ask) {}

  /** Up for `ms` from when it comes up, riding `join` if given, or `alt` (the paid chip) while that stands and `join`
   *  does not: the chip comes at the bank, the line may wait 2.5 s or be dropped (four banks of five under set pieces'
   *  cards, touch run 11 in the recheck's sitting). A call with nothing to ride ("New best score" as the finish sets one)
   *  keeps a ride still due: unjoined, the score counted and the finish card and "Finish +N" filled the two things, so it
   *  waited for "Finish +N" to go (the same run, 1.7 s). */
  show(now: number, ms: number, join?: string, alt?: string): void {
    if (join !== undefined || !(this.up || now < this.due)) {
      this.join = join ?? '';
      this.alt = '';
      this.met = false;
    }
    if (alt !== undefined) this.alt = alt;
    this.ms = Math.max(ms, this.up || now < this.due ? this.ms : 0);
    if (this.up) this.until = Math.max(this.until, now + ms);
    else this.due = Math.max(this.due, now + Math.max(ms, SCORE_WAIT_MS));
  }

  reset(): void {
    this.until = -1e9;
    this.due = -1e9;
    this.up = false;
    this.met = false;
    this.join = '';
    this.alt = '';
  }

  /** This frame: true while the score stands. Riding what pays it, it waits for that thing and comes up with it, part of
   *  it, uncounted, its time counted from then (a paid line held 1.5 s by the one-new-thing rule left it 0.5 s), and
   *  again from when its line comes up if the chip brought it first. Once up it is one of the HUD's four, under the time,
   *  and stays its time if that thing goes first (a higher card may take a paid line after its 0.6 s: the score went with
   *  it at 0.8 s, run 11 in the recheck's sitting); taken, it asks again until its time is out, as before. */
  frame(now: number, v: Voice = voice): boolean {
    if (this.up ? now >= this.until : now >= this.due) {
      this.up = false;
      return false;
    }
    const a = this.ask;
    const lineUp = this.join !== '' && v.stands(this.join);
    // (With nothing else to ride, a bank before the combo is taught, it rides the chip too: alone, lessons new every
    // 1.5 s refused it, and the chip came 3.5 s on without it. Touch run 11 in the second look.)
    const host = !lineUp && this.alt !== '' && v.stands(this.alt) ? this.alt : this.join;
    if (this.up && lineUp && !this.met) {
      this.met = true;
      this.until = Math.max(this.until, now + this.ms);
    }
    const j = host !== '';
    a.joins = j && !this.up ? host : undefined;
    a.part = j ? true : undefined;
    a.size = j ? 0 : undefined;
    const ok = v.state(a);
    if (ok && !this.up) {
      this.up = true;
      this.met = lineUp;
      this.until = now + this.ms;
    }
    return ok;
  }
}

/**
 * Round 12 (q1): a combo paid: the chip leaves holding its figure ("+4,284", DECISIONS 462), on every run, taught or not,
 * so the trace never waits on the top or the score. It stays where the chip stood (the chip's own id, its words changing
 * in place), else comes beside the places; under the paid line while that stands, part of it. Wanted PAID_WAIT_MS to come
 * up, then held PAID_MS. Apart from the DOM: the HUD runs it, and so does a test's stand-in.
 */
export class PaidHold {
  pts = 0;
  private due = -1e9;
  private at = -1;
  /** Round 12 (q4): the thing it rides under says this pay's figure (its paid line, or the combo's card that this pay
   *  brought): the chip gives way while that stands. */
  private own = true;
  constructor(readonly ask: Ask) {}

  paid(points: number, now: number, under?: string, own = true): void {
    if (points <= 0) return;
    this.pts = Math.round(points);
    this.due = now + PAID_WAIT_MS;
    this.at = -1;
    this.own = own;
    this.ask.under = under;
    this.ask.part = under !== undefined ? true : undefined;
  }

  reset(): void {
    this.pts = 0;
  }

  /** Round 12 (q2): the chip has come up holding the figure (and has not gone). */
  get up(): boolean {
    return this.pts > 0 && this.at >= 0;
  }

  /** This frame: true while the chip holds the figure. `live`: the chip is up for a running combo; `fresh`: a new combo
   *  worth keeping runs (the hold gives way to it). Round 12 (q4, m1b's second finding): one bank, one figure on screen.
   *  While its own paid line stands the line says the figure, and the chip gives way to it; once the line has stood, the
   *  chip is done. "+120" over "Combo +120", and "+3,192" over "Combo +798" as the line counted up, were one pay said
   *  twice (8 times a form in runs 1 to 3). The chip still holds the figure, bare, while its line waits or when it is
   *  dropped: F5's items 5 and 6, its word and its wait, are untouched. */
  frame(now: number, live: boolean, fresh: boolean, v: Voice = voice): boolean {
    if (fresh) this.pts = 0;
    if (live || this.pts <= 0) return false;
    // (Its own line up: the figure is the line's, and the chip is done. Under the combo's card that says another pay's
    // figure, it stands beside the card as before, the critic's M6: "+300" under "Combo +1,240".)
    const line = this.ask.under;
    if ((this.at < 0 ? now >= this.due : now >= this.at + PAID_MS) || (line !== undefined && this.own && v.on && v.stands(line))) {
      this.pts = 0;
      return false;
    }
    const up = v.state(this.ask);
    if (up && this.at < 0) this.at = now;
    return up;
  }
}
/** Round 11 (clear3): the gap (px) kept between the card slot and a corner, and the least room it is ever given. */
const BAND_GAP_PX = 8;
const BAND_MIN_PX = 240;
/** "Your best in 100 m": said once, as your best distance here comes this close. */
export const BEST_IN_M = 100;
/** The runs things arrive on (DECISIONS 413): the flow named from run 11. Round 11 (DECISIONS 435): the lantern is on
 *  from the start of run 2 on, and on run 1 once its lessons are done or a cell lights; the boost's key cap once its
 *  tip has shown, on any run (HudTeach). */
export const LANTERN_RUN = 2;
export const FLOW_RUN = 11;
/** Round 11: a cell that has just lit rings once; a ward cracks the cell it spent for this long (ms). */
export const CRACK_MS = 1400;
/** Round 11 (first2): a fall with the lantern empty flickers its empty cells this long (ms). */
export const EMPTY_HIT_MS = 900;
/** A move's mote at most this often (ms). */
export const MOVE_GAP_MS = 160;

/** Moods with a dark sky: navy pills there get a moon-blue hairline so their edges hold (style.css, ART.md 10). */
const NIGHT = new Set<Mood>([Mood.Lantern, Mood.Comet, Mood.Haunted]);

/** Your own best run is never named by your name (contract C7): it is "Your best", in gold-white. */
function shownName(name: string, kind: GhostKind): string {
  return kind === 'you' ? tr('hud.pill.best') : name;
}

/**
 * A rider's name where a line names them in passing ("Beat Juno in 140 m"): the first word of a name of two, unless that
 * word is no name on its own (three letters or fewer: "Old" of Old Wren, "Pip" of Pip Thistle), then the whole name;
 * your best is "Your best".
 */
export function callName(name: string, kind: GhostKind): string {
  const n = shownName(name, kind).trim().replace(/\s+/g, ' ');
  if (kind === 'you') return n;
  const first = n.split(' ')[0] ?? n;
  return first.length <= 3 ? n : first;
}

/**
 * The whole metres the rival pill shows for a gap of `a` m, given the number it shows now and how long
 * (ms) it has shown it (C12). The race maths jitter about half a metre frame to frame, so the number
 * moves only once the gap is GAP_HOLD_M from it, and never twice within GAP_DWELL_MS.
 */
export function gapShown(a: number, last: number, age = Number.POSITIVE_INFINITY): number {
  const r = Math.max(1, Math.round(a));
  if (!Number.isFinite(last) || last < 1) return r;
  if (age < GAP_DWELL_MS || Math.abs(a - last) < GAP_HOLD_M) return last;
  return r;
}

/**
 * The whole metres the rival pill shows for a signed `gap` (C12). The game holds the gap it sends at
 * the source in whole metres (the edge chip rounds the same number), and the pill shows that number
 * unchanged, so the two always read alike; a gap with a fraction is the race maths' own, and the pill
 * holds it itself (gapShown).
 */
export function pillGap(gap: number, last: number, age = Number.POSITIVE_INFINITY): number {
  const a = Math.abs(gap);
  return Number.isInteger(gap) ? Math.max(1, a) : gapShown(a, last, age);
}

/**
 * Round 12 (q2, decision 7): a cleared thing's name on the chip's line belongs to the chip it was drawn on: a live combo,
 * kept as that combo pays ('live' to 'p...'), or a paid figure. Given the key it was drawn under and the chip's now
 * ('' for no chip), the key it keeps, or null when the line goes.
 */
export function sayKeep(was: string, now: string): string | null {
  if (was === 'live' && now.startsWith('p')) return now;
  return now !== '' && now === was ? was : null;
}

/** The chip's name line between frames (Hud.update): the chip it was drawn on (sayKeep), until when it stands, and
 *  whether it shows this frame. */
export interface SayLine {
  key: string;
  until: number;
  on: boolean;
}

/**
 * Round 12 (q2, the critics' second recheck k1): one frame of the chip's name line, apart from the DOM. A waiting name
 * (`wantUntil`, when its wait is out; null for none) is drawn only on a live combo's chip, the one its landing's points
 * went into; a paid figure standing as it lands was banked before it, so the name is missed and goes to its own line with
 * its points (BeatRouter). One drawn keeps to its chip as that combo pays (sayKeep), and none shows while "Don't fall"
 * burns or the reveal hides the chip (`burning`). `chip` is the chip's key this frame: 'live', 'p' and the paid figure, or
 * '' for none. Writes `line`; says 'draw', 'miss' or null.
 */
export function sayStep(line: SayLine, wantUntil: number | null, chip: string, burning: boolean, now: number): 'draw' | 'miss' | null {
  let act: 'draw' | 'miss' | null = null;
  if (wantUntil !== null && chip === 'live' && !burning) {
    act = 'draw';
    line.key = chip;
    line.until = now + CHIP_SAY_MS;
  } else if (wantUntil !== null && now >= wantUntil) act = 'miss';
  if (now < line.until) {
    const keep = sayKeep(line.key, chip);
    if (keep === null) line.until = -1e9;
    else line.key = keep;
  }
  line.on = chip !== '' && !burning && now < line.until;
  return act;
}

/**
 * Round 12 (q2, the critics' recheck c1): what the race pill says this frame, apart from the DOM (the HUD draws it, and a
 * test runs it with the real Voice): its rider's name, the side and the gap beside it. A new rider waits RANK_SETTLE_MS
 * (a bunched pack swaps the nearest ghost) and then the 1.5 s rule (Voice.change), except a race's rider, at once, and a
 * pill coming up, which brings its rider, side and figure on its first frame: one that had hidden came back for 1.6 to
 * 1.8 s on the rider it last named, with that rider's metres, in the last 300 m ("Pip Thistle 4 m ahead" from 24 s
 * before, then "vik_rides side by side"). The gap beside a name is always that rider's own.
 */
export class PillWords {
  wantName = '';
  wantNameAt = 0;
  /** The rider the pill names ('' before any). */
  nameShown = '';
  /** 1 the rider is ahead, -1 behind, 0 side by side (2 before any). */
  side = 2;
  /** The figure shown (NaN to draw anew), when it last changed (GAP_DWELL_MS), and its unit: seconds in the last 300 m. */
  gap = Number.NaN;
  gapAt = -1e9;
  secs = false;
  /** This frame's changes, for the HUD to draw: the name (drawn while it stands), the unit, the side, the figure's text. */
  drawName = false;
  newUnit = false;
  newSide = false;
  text: string | null = null;

  reset(): void {
    this.nameShown = '';
    this.side = 2;
    this.gap = Number.NaN;
  }

  /** `appearing`: the pill comes up this frame; `duel`: a race's rider; `empty`: no name is drawn yet. */
  frame(g: { name: string; gap: number; secs?: number }, now: number, appearing: boolean, duel: boolean, empty: boolean, v: Voice = voice): void {
    this.drawName = this.newUnit = this.newSide = false;
    this.text = null;
    if (g.name !== this.wantName) {
      this.wantName = g.name;
      this.wantNameAt = now;
    }
    if ((appearing || duel || now - this.wantNameAt >= RANK_SETTLE_MS || empty) && (g.name === this.nameShown || appearing || v.change('pill', g.name, duel))) {
      if (g.name !== this.nameShown) {
        // A new name brings its own gap in the same frame.
        this.nameShown = g.name;
        this.side = 2;
        this.gap = Number.NaN;
      }
      this.drawName = true;
    }
    if (g.name !== this.nameShown) return;
    // (Round 12, q2, R3: in the last 300 m the gap is in seconds, what the line will say: "Juno Vale 0.4 s ahead". The
    // director's one held number, the edge chip's too: director.ts out.rival.s. Only under the name it is drawn for: a
    // name still settling keeps its metres; the critic's n1.)
    const secs = g.secs !== undefined;
    if (secs !== this.secs) {
      this.secs = secs;
      this.gap = Number.NaN;
      this.newUnit = true;
    }
    // Side by side under 1.5 m, with a little hysteresis so the readout does not flicker at the edge.
    const a = Math.abs(g.gap);
    const side = a < (this.side === 0 ? 1.9 : 1.5) ? 0 : g.gap > 0 ? 1 : -1;
    if (side !== this.side) {
      this.side = side;
      this.gap = Number.NaN;
      this.newSide = true;
    }
    // The game's held gap as it is (the edge chip's number), or the HUD's own hold on a raw gap.
    const r = side === 0 ? -1 : g.secs !== undefined ? g.secs : pillGap(g.gap, this.gap, now - this.gapAt);
    if (r !== this.gap) {
      this.gap = r;
      this.gapAt = now;
      this.text = side === 0 ? '' : this.secs ? r.toFixed(1) : String(r);
    }
  }

  /** The words as they stand ("vik_rides 2.7 s ahead"), for a test. */
  words(): string {
    if (this.nameShown === '') return '';
    const w = this.side === 0 ? ` ${tr('hud.pill.even')}` : `${this.secs ? this.gap.toFixed(1) : String(this.gap)}${tr(this.secs ? 'hud.unit.sGap' : 'hud.unit.mGap')}${tr(this.side > 0 ? 'hud.pill.ahead' : 'hud.pill.behind')}`;
    return `${this.nameShown} ${w.trim()}`.replace(/\s+/g, ' ');
  }
}

/** Whether the field's count has settled at a run's start (OF_STABLE_MS), or waited long enough. */
export function placeSettled(firstAt: number, changedAt: number, now: number): boolean {
  return now - changedAt >= OF_STABLE_MS || now - firstAt >= OF_WAIT_MS;
}

/**
 * Whether a wanted place shows now: the first place shown, one that has held RANK_SETTLE_MS (a bunched
 * pack swaps places every frame), or any on a wreck pass's frame (`wreck`, Hud.rankNow), so the place
 * steps with the "passed you" line.
 */
export function rankSettled(lastRank: number, wantAt: number, now: number, wreck: boolean): boolean {
  return lastRank < 0 || wreck || now - wantAt >= RANK_SETTLE_MS;
}

/**
 * Metres from the rider to the finish line, read from the stage line's model (its progress is the distance over the
 * line's z, app.ts), or null before the run has moved.
 */
export function metresToLine(distance: number, progress: number): number | null {
  if (progress >= 1) return 0;
  if (!(progress > 0) || !(distance > 0)) return null;
  return Math.max(0, distance / progress - distance);
}

/** Whether the race pill wants to show: a rider within PILL_NEAR_M, a race on, or the last FINISH_M. */
export function pillWanted(gap: number | null, race: boolean, toLine: number | null): boolean {
  if (gap === null) return false;
  return race || Math.abs(gap) <= PILL_NEAR_M || (toLine !== null && toLine <= FINISH_M);
}

/** Whether a combo running is worth showing: COMBO_MOVES moves, or COMBO_STAKE at stake. */
export function comboWorth(chain: number, stake: number): boolean {
  return chain >= COMBO_MOVES || stake >= COMBO_STAKE;
}

/** Whether the lantern is on the HUD (round 11): from the start of run 2 on; on run 1 once its three lessons are done
 *  (`taught`) or a cell has lit. */
export function lanternShown(run: number, litThisRun: boolean, taught = false): boolean {
  return run >= LANTERN_RUN || litThisRun || taught;
}

/** A race word for the callout line: its text, its tone, and what it is about (a ghost, or a sling burst). */
export interface SideWord {
  text: string;
  tone: StyleTone;
  /** The ghost's model name, or SLUNG_KEY for a slingshot burst: a newer word with the same key replaces it. */
  key: string;
  /** The name as shown ("Your best"): it keeps its own case in the line. */
  name?: string;
  /** Round 11 (clear4): a rider passing you: cut short by a line of yours, it is not stepped back (Fx.side). */
  by?: boolean;
  /** Round 12 (q1): a rider past your wreck: it rides the crash's own line (Fx.side). */
  wreck?: boolean;
  /** Round 12 (q3): a place step's reason (Hud.placeWhy): the next step withdraws it if it waits, or takes its line in
   *  place if it stands (Fx.placeStepped). */
  step?: boolean;
  /** Round 12 (q3): your pass back of a rider whose pass of you was shown: it waits longer for its turn (Fx.OWED_WAIT_MS). */
  owed?: boolean;
  /** Round 12 (q3): runs once the word is on the screen (a step's rider who passed you is owed a pass back only once
   *  that pass was seen: PassBook.shown, the critic's q7). */
  shown?: () => void;
}

/** Round 12 (q3): the side line's key for a step of two or more places ("2 riders passed you"). */
export const MANY_KEY = '\u0000many';

/** Round 12 (q3): what a place step from `prev` to `r` says, given the pass waiting `w` (its reason, Hud.flashPass) and
 *  `seen`, the riders the passes since the last step account for the way the place went (PassBook.seen): 'lead' ("You
 *  took the lead"), 'pass' (its rider by name), 'many' (a step of two or more places, by how many, when that many passes
 *  were seen: never one rider's name, m1's "down two places with one name"), or 'none' (the place says it: a step of two
 *  with fewer passes seen is ghosts coming ready, the critic's q4, and no rider went by). */
export function stepSays(prev: number, r: number, w: { lead: boolean; passed: boolean; at: number } | null, now: number, whyMs: number, seen: number): 'lead' | 'pass' | 'many' | 'none' {
  if (prev < 0 || r === prev) return 'none';
  const agrees = w !== null && (w.lead ? r === 1 : w.passed ? r < prev : r > prev) && now - w.at <= whyMs;
  if (agrees && w.lead) return 'lead';
  if (Math.abs(r - prev) >= 2) return seen >= Math.abs(r - prev) ? 'many' : 'none';
  return agrees ? 'pass' : 'none';
}

/** The pass a place step waits to say as its reason (Hud.flashPass): its rider, which way, when, and its word. */
type PassWhy = { name: string; kind: GhostKind; passed: boolean; lead: boolean; at: number; word: string };

/** Round 12 (q3): a run's passes between the place's steps (Hud): who you passed and who passed you since the last step
 *  (a step of two or more places is said by how many only when that many went by, stepSays), and the riders whose pass of
 *  you was seen and not yet answered by yours of them (`owed`: your pass back of one is the step's reason before any but
 *  the pill's rider, Hud.flashPass). */
export class PassBook {
  readonly owed = new Set<string>();
  /** (Each rider by when the pass came: round 12, q4, a step's passes since a save, bySince.) */
  private readonly past = new Map<string, number>();
  private readonly by = new Map<string, number>();

  reset(): void {
    this.owed.clear();
    this.past.clear();
    this.by.clear();
  }

  /** A pass in the run, plain or a race's result: `passed`, you passed them. A pass undone before the step cancels its
   *  rider's: the count is the passes that stood. */
  pass(name: string, passed: boolean, at = performance.now()): void {
    const back = passed ? this.by : this.past;
    if (back.has(name)) back.delete(name);
    else (passed ? this.past : this.by).set(name, at);
  }

  /** A rider's pass of you is on the screen (its step's words shown): they are owed your pass back. */
  shown(name: string): void {
    this.owed.add(name);
  }

  /** A race's or a duel's result, said as it comes: the rider's pass of you is answered. */
  answered(name: string): void {
    this.owed.delete(name);
  }

  /** How many riders the passes since the last step account for, the way the place went (`up`: it rose). */
  seen(up: boolean): number {
    return up ? this.past.size : this.by.size;
  }

  /** Round 12 (q4): how many riders the passes of you since the last step account for that came from `t0` to `t1` (a
   *  save and SLOW_WHY_MS after it): a step down is the crash's only when all its passes came after the save. */
  bySince(t0: number, t1: number): number {
    let n = 0;
    for (const at of this.by.values()) if (at >= t0 && at <= t1) n++;
    return n;
  }

  /** The place stepped: every rider you passed since the last is answered (by name, in a count, or by the place alone),
   *  and the count starts again. */
  stepped(): void {
    for (const n of this.past.keys()) this.owed.delete(n);
    this.past.clear();
    this.by.clear();
  }
}

/** The side line's key for a slingshot burst: a newer pass in the burst replaces the last in place. */
export const SLUNG_KEY = '\u0000slung';
/** The side line's key for "You took the lead" (Hud.lead). */
export const LEAD_KEY = '\u0000lead';
/** News lines' side-line keys start with this (newsKey). */
const NEWS_KEY = 'news\u0000';

/** A news line's side-line key: news about a ghost replaces only older news about it, never a pass word. */
export function newsKey(name: string, text: string): string {
  return `${NEWS_KEY}${name || text}`;
}

/** Whether a side-line key is a news line's (it is the first dropped when the line's queue is full). */
export function isNewsKey(key: string | undefined): boolean {
  return key !== undefined && key.startsWith(NEWS_KEY);
}

/** Pass words that are worth a bigger punch: chains, slings, duel results. */
// (Round 11, first2: 'lineWon', the grudge beaten to the line, is the finish's own 'You beat Mila'.)
const STRONG_WORDS = new Set(['double', 'triple', 'streak', 'slung', 'duelWon', 'heldOff', 'lineWon']);

export class Hud {
  readonly layer: Layer;
  readonly el: HTMLElement;
  readonly scoreEl: HTMLElement;
  readonly comboEl: HTMLElement;
  /** The one callout line, under the race pill and the combo (Fx lays its lines out here). */
  readonly calloutSlot: HTMLElement;
  /** Called whenever something visible changed size or came and went (the occluder cache). */
  onLayout: () => void = () => undefined;
  /** A race word for the callout line (the UI wires this to Fx.side): passes, being passed, news, the lead. */
  onSideLine: (w: SideWord) => void = () => undefined;
  /** Round 12 (q3): the place stepped in a run, with the step's words (null: the place says it). The UI wires this to
   *  Fx.placeStepped: the last step's words go, or take these in place. */
  onPlaceStep: (w: SideWord | null) => void = () => undefined;
  /** A line of the HUD's own for the callout line (Fx.pop): falls left, your best near. */
  onCallout: (label: string, tone: StyleTone) => void = () => undefined;
  /** Round 11 (clear4): the combo has just come up (Fx folds the line that started it into its figure). */
  onComboIn: () => void = () => undefined;

  private readonly tl: HTMLElement;
  private readonly tr: HTMLElement;
  private readonly tc: HTMLElement;
  private readonly clockT: Txt;
  private readonly clockEl: HTMLElement;
  /** The course strip (the greenlight review): how far down you are, the stage ends, and a dot a ghost. */
  private readonly courseEl: HTMLElement;
  private readonly courseTrack = h('span', 'gs-course-track');
  private courseDots: HTMLElement[] = [];
  private courseMarks: readonly number[] | null = null;
  private courseAt = 0;
  private readonly score: Txt;
  private readonly scoreOn: Flag;
  private readonly scoreBest: Flag;
  /** Until when the score shows under the time (SCORE_MS after a combo paid), and the last score written. */
  /** Round 11 (clear4): from the finish (its bonus in) to the results the score's figure holds (holdScore). */
  private scoreHeldFrom = Infinity;
  private scoreHeldUntil = -1e9;
  private lastScore = 0;
  private lastDistance = 0;
  private readonly lineEl: HTMLElement;
  private readonly lineOn: Flag;
  private readonly lineNum: Txt;
  /** The lantern: three cells whose fill is the charge, ready (a lantern lit), boosting, and a ward's flash. */
  private readonly lanternEl: HTMLButtonElement;
  private readonly lanFills: HTMLElement[] = [];
  private readonly lanOn: Flag;
  private readonly lanReady: Flag;
  private readonly lanDash: Flag;
  private readonly lanTaught: Flag;
  /** The power-up in the lantern: held until a boost fires it, then its share left as last drawn (-1 with none). */
  private readonly lanHeld: Flag;
  private readonly lanFiring: Flag;
  private lanLeft = -1;
  private readonly lanWord: Txt;
  private readonly lanKey: Txt;
  private lanShown = -1;
  private lanWards = -1;
  private lanLit = -1;
  private lanSig = 0;
  /** Lit at least once this run (run 1 shows the lantern from then, if its lessons have not brought it already). */
  private litThisRun = false;
  /** The run this is (1 for a save's first), and whether the boost has been taught (its tip shown, HudTeach). */
  private run = 99;
  private boostTaught = true;
  /** Round 11 (teach1): what the save has been taught (ui teach), the boosts seen this run, the cells full as last
   *  drawn (a bit each), the charge as last drawn, and the crack's timer. */
  private taught: HudTeach = { lantern: false, boost: false };
  private lanDashes = -1;
  private fullMask = 0;
  private lanCharge = 0;
  private crackTimer = 0;
  private emptyTimer = 0;
  /** The motes that carry charge to the lantern, and the lit ring over the cells. */
  private readonly motes: Motes;
  private readonly lanRing: HTMLElement;
  /** Where the cells and the combo's own cell stand (CSS px), read with the HUD's other rects (measure). */
  private readonly cellAt: Array<{ x: number; y: number }> = [];
  private comboAt: { x: number; y: number } | null = null;
  private boxesRead = false;
  /** Round 11 (clear3): the room (px) the card slot has between the corners on its row, last written to --band-room. */
  private bandRoom = -1;
  /** DECISIONS 447: the frame that writes a new --band-room (roomForBand), 0 when none waits. */
  private bandRaf = 0;
  /** The rider on screen (setRider), for the motes. */
  private riderX = Number.NaN;
  private riderY = Number.NaN;
  /** The combo's own lantern cell: the charge its moves have sent. */
  private readonly comboLanFill: HTMLElement;
  private readonly comboLan: Flag;
  private comboCharge = -1;
  /** When a move's mote was last sent. */
  private moveAt = -1e9;
  private readonly race: HTMLElement;
  private readonly placeEl: HTMLElement;
  private readonly placeOn: Flag;
  private readonly placeFirst: Flag;
  /** A place change: an arrow and the count in the "of 7" slot (same width). Mint and up on a gain, dim and down on a loss. */
  private readonly placeUp: Flag;
  private readonly placeDown: Flag;
  private readonly placeDelta: Txt;
  private readonly placeDeltaEl: HTMLElement;
  private deltaTimer = 0;
  /** Places gained (positive) or lost (negative) while the arrow is up: a second change adds to it. */
  private deltaSum = 0;
  private readonly rankEl: HTMLElement;
  private gainTimer = 0;
  private readonly rankNum: Txt;
  private readonly rankSuf: Txt;
  private readonly of: Txt;
  private readonly nextEl: HTMLElement;
  private readonly nextOn: Flag;
  private readonly nextName: Txt;
  private readonly nextGap: Txt;
  private readonly nextWord: Txt;
  /** Round 12 (q2, R3): the gap's unit, metres or (the last 300 m) seconds. */
  private readonly nextUnit: Txt;
  private readonly nextAhead: Flag;
  private readonly nextBehind: Flag;
  private readonly nextEven: Flag;
  private readonly nextFriend: Flag;
  /** Until when the pill lingers after its reason to show has gone. */
  private pillUntil = -1e9;
  /** A race to a line of light (the showdown): its rider, where its line is (z), and how far it was at the start. */
  private readonly raceTo = { name: '', z: 0, from: 0 };
  private readonly raceLineEl: HTMLElement;
  private readonly raceLineOn: Flag;
  private readonly raceLineT: Txt;
  private readonly raceBar: HTMLElement;
  private raceFill = -1;
  /** Round 11 (clear5): the race line says "Stay ahead" (its rider beside or behind you). */
  private raceStay = false;
  private readonly comboOn: Flag;
  private readonly comboLow: Flag;
  private readonly comboPts: Txt;
  private readonly multEl: HTMLElement;
  private readonly mult: Txt;
  private readonly multX1: Flag;
  private readonly comboPace: Flag;
  /** Round 12 (q1): the chip holds a paid combo's figure as it leaves (paid). */
  private readonly comboPaidF: Flag;
  /** Round 12 (q2, decision 7): a cleared thing's name on the chip's line (chipSay), and its wait for a chip. */
  private readonly comboSay: Txt;
  private readonly comboSayF: Flag;
  private sayWant: { words: string; until: number; shown: () => void; missed: () => void } | null = null;
  /** The name line: the chip it was drawn on ('live', or 'p' and the paid figure) and until when (sayStep). */
  private readonly sayLine: SayLine = { key: '', until: -1e9, on: false };
  /** The combo was worth its chip last frame (chipWanted), whether or not the Voice let it stand. */
  private chipWantF = false;
  /** Round 12 (q3): this combo's chip has stood (a live chip given way after is held, not gone; chipHeld). */
  private readonly chipStood = { stood: false };
  /** Round 12 (q3): the chip's frame (chipFrame writes it), and the paid figure last written (writePaid): no object a
   *  frame. */
  private readonly chipF: ChipFrame = { live: false, held: false, yields: false, paid: false };
  private readonly paidSt = { pts: -1 };
  /** Round 12 (q3): the live chip held: its clock alone in its place (is-held); under the gate's row, nothing (is-yield). */
  private readonly comboHeldF: Flag;
  private readonly comboYieldF: Flag;
  private readonly comboBar: HTMLElement;
  /** Round 12 (q3): the chip's clock track: a held chip's box (measure). */
  private readonly comboTrack: HTMLElement;
  /** In the flow (from run 11): the multiplier chip's vermillion ring and the "Flow" tag beside it. */
  private readonly flowOnF: Flag;
  private readonly flowSnuff: Flag;
  private readonly flowTag: HTMLElement;
  private readonly flowFlare: HTMLElement;
  private flowTimer = 0;
  private readonly dangerEl: HTMLElement;
  private readonly dangerOn: Flag;
  private readonly dangerUrgent: Flag;
  private readonly dangerGap: Txt;
  private readonly dangerGapEl: HTMLElement;
  private readonly wall: HTMLElement;
  private readonly chased: Flag;
  /** The last few metres: the bottom edge of the screen darkens a little (opacity only). */
  private readonly edgeOn: Flag;
  /**
   * The avalanche unit: the mirror box (the world draws the inset into its rect) with its label tab
   * on the top edge, and the meter set into its bottom edge (in portrait the meter rides in the race
   * row instead).
   */
  private readonly avEl: HTMLElement;
  private readonly mirrorBox: HTMLElement;
  private readonly avDodge: Flag;
  /** Round 12 (q1): the chase's instrument given way (the Voice): its words go, its mirror and its bar stay. */
  private readonly avHushed: Flag;
  /** The stack's secondary parts are quiet (hush): airborne, nothing new. */
  private readonly hush: Flag;
  /** The last new beat on the stack (a callout, a pass, a multiplier step). */
  private beatAt = -1e9;
  /** When the rider last left the snow (ride.air going true), or -1 on the ground. */
  private airAt = -1;
  private lastChain = -1;
  private lastBand = -1;
  private readonly live: HTMLElement;
  /** Lines said in this task, written to the live region together (say). */
  private readonly sayQ: string[] = [];

  private lastMult = 0;
  private lastRank = -1;
  private lastOf = -1;
  private wantRank = -1;
  private wantAt = 0;
  private tickAt = 0;
  /** Round 12 (q1, Q3): the place's last step, since when the place shown has been out of date (-1: it is not), the
   *  report's last frame (ms), the pass waiting to be the next step's reason, and the last rival result said. */
  private steppedAt = -1e9;
  private staleAt = -1;
  private placeAt = -1;
  private passWhy: PassWhy | null = null;
  /** Round 12 (q3): the run's passes between steps, and the riders owed a pass back (PassBook). */
  private readonly book = new PassBook();
  private rivalSaid = { name: '', at: -1e9 };
  /** Round 12 (q2): the pill's words (PillWords): its rider, side and gap. */
  private readonly pw = new PillWords();
  /** A ghost rode past your wreck this frame (rankNow): the wanted place shows at once. */
  private rankNowF = false;
  /** Round 12 (q1): and with the Voice, only a wreck's pass steps the calm place without its hold (wreckNow): a pass said
   *  in the run waits its 1 s as any change does. */
  private wreckNowF = false;
  /** Round 12 (q4): when the run's last save came (slowedNow), until a step down has said it (stepWord). */
  private slowAt = -1e9;
  /** Round 12 (q4, the critic's minor 5): the rider of a duel or a race to a line now, by name ('' none): a pass by them is
   *  named, never said as the crash's. */
  private duelName = '';
  /** Round 12 (q1): the HUD's asks of the Voice (hudAsks). */
  private readonly asks = hudAsks();
  /** Round 12 (q1): the score's stand with the Voice, riding what pays it (ScoreRide). */
  private readonly scoreRide = new ScoreRide(this.asks.score);
  /** Round 12 (q1): a paid combo's figure on the chip as it leaves (PaidHold). */
  private readonly paidHold = new PaidHold(this.asks.paid);
  /** At a run's start, the place waits for the field's count to settle (placeSettled). */
  private placeReady = false;
  private ofFirstAt = -1;
  private ofChangedAt = 0;
  private ofN = 0;
  private lastKind: GhostKind | null = null;
  private lastTimer = -1;
  private lastDanger = -1;
  private lastLine = -1;
  private lastMood = -1;
  /** "Your best in 100 m" has been said this run. */
  private bestSaid = false;
  /** A drafting spell's line has been said ("In a ghost's wake"): once a spell. */
  draftSaid = false;
  private drafting = false;
  /** The running figures have been drawn once: the first never waits for the beat. */
  private figured = false;
  /** Low draws the time in the canvas (figures.ts): the DOM keeps its box, with its text clear, written when its
   *  length changes and once a second for a reader. */
  private canvasFigs = false;
  private readonly figsOk = figuresAllowed();
  private figDomAt = 0;
  private figLen = 0;
  private lastGapLen = 0;
  /** Phone held upright: the chase's meter rides in the race row (set on resize). */
  private portrait = false;
  /** Avalanche meter width (contract C2 with the rear-view mirror), set on resize. */
  private meterW = 0;
  /** The wall's front edge travels between these (px from the meter's left): the hazard disc's edge and the rider badge's. */
  private wallMin = 30;
  private wallMax = 200;
  /** The rider badge's left edge. */
  private badgeL = 200;
  /** The gap number's size: its width is estimated from it and the digit count, never read from layout. */
  private gapF = 22;
  private wallX = Number.NaN;
  private gapX = Number.NaN;
  private dangerOffAt = -1e9;
  private warnedAt = -1e9;
  /**
   * Layout read in measure() (after the browser's own layout pass, never forced): the mirror's rect
   * for the world and the unit's box for the rider check.
   */
  private readonly mirror: MirrorRect = { x: 0, y: 0, w: 0, h: 0 };
  private readonly avBox: ScreenRect = { x0: 0, y0: 0, x1: 0, y1: 0 };
  private inTimer = 0;

  constructor(parent: HTMLElement, ctx: Ctx, hd: UIHandlers) {
    this.el = h('div', 'gs-hud');
    this.layer = new Layer(this.el, 200);

    // Top left: where you stand. The place leads ("2nd of 6"), the time under it; the score for 2 s after a combo
    // pays; the line to the finish in the last 300 m.
    const numEl = h('span', 'gs-place-num');
    const sufEl = h('span', 'gs-place-suf');
    this.rankEl = h('span', 'gs-place-n gs-num', numEl, sufEl);
    const ofEl = h('span', 'gs-place-of gs-num');
    this.rankNum = new Txt(numEl);
    this.rankSuf = new Txt(sufEl);
    this.of = new Txt(ofEl);
    // A place change reads as an arrow and the count right after the numeral for a moment, in the "of 7" slot, which
    // steps out for it, so the block never changes width. Never a sign: "5th −2" read as losing places mid-pass.
    const deltaN = h('span', 'gs-place-dn');
    this.placeDelta = new Txt(deltaN);
    this.placeDeltaEl = h('span', 'gs-place-delta gs-num', icon('tri', 'gs-place-dir'), deltaN);
    this.placeDeltaEl.setAttribute('aria-hidden', 'true');
    this.placeEl = h('div', 'gs-place', h('span', 'gs-place-nwrap', this.rankEl), h('span', 'gs-place-tail', ofEl, this.placeDeltaEl));
    this.placeOn = new Flag(this.placeEl);
    this.placeFirst = new Flag(this.placeEl, 'is-first');
    this.placeUp = new Flag(this.placeEl, 'is-up');
    this.placeDown = new Flag(this.placeEl, 'is-down');
    this.clockEl = h('div', 'gs-clock gs-num');
    this.clockT = new Txt(this.clockEl);
    this.scoreEl = h('div', 'gs-score gs-num');
    this.score = new Txt(this.scoreEl);
    this.scoreOn = new Flag(this.scoreEl);
    this.scoreBest = new Flag(this.scoreEl, 'is-best');
    const lineN = h('b', 'gs-num');
    this.lineNum = new Txt(lineN);
    const lineWords = tr('hud.line', { m: '\u0000' }).split('\u0000');
    this.lineEl = h('div', 'gs-toline', icon('flag', 'gs-toline-ico'), lineWords[0] || null, lineN, lineWords[1] ?? null);
    this.lineOn = new Flag(this.lineEl);
    this.courseEl = h('div', 'gs-course', this.courseTrack, icon('flag', 'gs-course-flag'));
    this.courseEl.setAttribute('aria-hidden', 'true');
    this.tl = h('div', 'gs-hud-tl', this.placeEl, sr(tr('hud.clock.sr')), this.clockEl, this.courseEl, this.scoreEl, this.lineEl);

    // Top right: the lantern, pause. The pause button never keeps focus, even after a keyboard press: on resume, focus
    // must not come back to it, or Space (the action key) would press it again instead of reaching the game.
    const pause: HTMLButtonElement = btn(
      ctx,
      {
        cls: 'gs-btn-soft gs-pausebtn',
        icon: 'pause',
        aria: tr('hud.pause'),
        onClick: () => {
          pause.blur();
          hd.onPause(true);
        },
      },
      kbd(tr('hud.key.pause'), 'gs-key-keys'),
      h('kbd', 'gs-kbd gs-key-pad gs-pad-start', tr('hud.pad.pause')),
    );
    // The lantern: three cells that fill with spirit light. A lit one is a boost (E, Enter, Q, the right mouse button,
    // or a tap on it) or, kept, it takes a hit for you. On touch it is a round button over the right thumb with its
    // word under it (style.css). Once the boost is taught it says "Lantern" beside the cells and its key cap says what
    // the key does, "E Boost" (round 10, wave B, DECISIONS 425).
    const cells = [0, 1, 2].map(() => {
      const fill = h('span', 'gs-lan-fill');
      this.lanFills.push(fill);
      return h('span', 'gs-lan-cell', fill);
    });
    const lanW = h('span', 'gs-lan-w');
    this.lanWord = new Txt(lanW);
    const lanK = kbd(tr('hud.lantern.boost', { key: keyOf('KeyE') }), 'gs-lan-key gs-key-keys');
    this.lanKey = new Txt(lanK);
    // (Round 11: a cell that lights rings once, over the cells and outside the cell's own clip: teach.css.)
    this.lanRing = h('span', 'gs-lan-ring');
    this.lanRing.setAttribute('aria-hidden', 'true');
    this.lanternEl = h(
      'button',
      'gs-lantern',
      h('span', 'gs-lan-cells', ...cells, this.lanRing),
      lanW,
      lanK,
      padBtn(tr('hud.pad.boost'), 'gs-lan-key gs-key-pad'),
    ) as HTMLButtonElement;
    this.lanternEl.type = 'button';
    this.lanternEl.setAttribute('aria-label', tr('hud.lantern.sr', { n: 0 }));
    this.lanternEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hd.onSpirit?.();
    });
    this.lanternEl.addEventListener('click', (e) => {
      // A keyboard press on the focused button (pointer taps already fired on pointerdown).
      if (e.detail === 0) hd.onSpirit?.();
      this.lanternEl.blur();
    });
    this.lanOn = new Flag(this.lanternEl);
    this.lanReady = new Flag(this.lanternEl, 'is-ready');
    this.lanDash = new Flag(this.lanternEl, 'is-dash');
    this.lanTaught = new Flag(this.lanternEl, 'is-taught');
    this.lanHeld = new Flag(this.lanternEl, 'is-held');
    this.lanFiring = new Flag(this.lanternEl, 'is-firing');
    this.tr = h('div', 'gs-hud-tr', this.lanternEl, pause);

    // Top centre: the race pill (the card docks over it, notices.ts), the combo, and the one callout line under them.
    // The pill: the ghost's glyph, the name, and the gap as a positive number with its word (contract C12), on a solid
    // chip in its kind colour for a rider ahead, as an outline for one you lead. Under it, while a race to a line of
    // light runs, how far it has to go ("Beat Juno in 140 m") and a bar.
    const nameEl = h('span', 'gs-next-name');
    nameEl.translate = false;
    const gapNum = h('span', 'gs-next-n gs-num');
    const gapWord = h('span', 'gs-next-w');
    const gapUnit = h('span', 'gs-next-u', tr('hud.unit.mGap'));
    const gapEl = h('span', 'gs-next-gap', gapNum, gapUnit, gapWord);
    this.nextName = new Txt(nameEl);
    this.nextGap = new Txt(gapNum);
    this.nextWord = new Txt(gapWord);
    this.nextUnit = new Txt(gapUnit);
    // A friend's challenge ghost wears the same small mint "vs" badge as its row on the results card.
    const vsEl = h('span', 'gs-next-vs', tr('hud.pill.vs'));
    vsEl.setAttribute('aria-hidden', 'true');
    this.nextEl = h('div', 'gs-next gs-pill k-ghost', h('span', 'gs-next-ico', icon('ghost')), nameEl, vsEl, gapEl);
    this.nextOn = new Flag(this.nextEl);
    this.nextAhead = new Flag(this.nextEl, 'is-ahead');
    this.nextBehind = new Flag(this.nextEl, 'is-behind');
    this.nextEven = new Flag(this.nextEl, 'is-even');
    this.nextFriend = new Flag(this.nextEl, 'is-friend');
    this.raceBar = h('i', 'gs-raceline-fill');
    const raceT = h('span', 'gs-raceline-t gs-num');
    this.raceLineT = new Txt(raceT);
    this.raceLineEl = h('div', 'gs-raceline', h('span', 'gs-raceline-bar', this.raceBar), raceT);
    this.raceLineOn = new Flag(this.raceLineEl);
    this.race = h('div', 'gs-race', this.nextEl);

    // The combo, once worth keeping: the multiplier on a chip, what it pays with its word, its clock draining left to
    // right, and the one risk in words while a big one's clock runs out ("Don't fall", amber: time, never a reward).
    const multN = h('span', 'gs-combo-mult-n');
    this.flowFlare = h('span', 'gs-combo-flare');
    this.multEl = h('span', 'gs-combo-mult gs-num', h('span', 'gs-combo-ring'), this.flowFlare, multN);
    this.mult = new Txt(multN);
    this.multX1 = new Flag(this.multEl, 'is-x1');
    const ptsEl = h('span', 'gs-combo-pts gs-num');
    this.comboPts = new Txt(ptsEl);
    this.comboBar = h('div', 'gs-combo-bar');
    // The "Flow" tag hangs off the chip's right (out of the row's flow, so the total never shifts). From run 11.
    this.flowTag = h('span', 'gs-combo-flow', tr('hud.combo.flow'));
    this.flowTag.setAttribute('aria-hidden', 'true');
    // Round 11 (teach1, T2): a small lantern cell on the chip fills with the charge this combo's moves have sent (its
    // motes fly on from it to the lantern), once the lantern is on the HUD: a combo's moves fill your lantern.
    this.comboLanFill = h('span', 'gs-combo-lan-fill');
    const comboLanEl = h('span', 'gs-combo-lan', this.comboLanFill);
    comboLanEl.setAttribute('aria-hidden', 'true');
    const comboRow = h('div', 'gs-combo-row', this.multEl, ptsEl, h('span', 'gs-combo-w', tr('hud.combo.points')), comboLanEl, this.flowTag);
    const sayEl = h('div', 'gs-combo-say');
    this.comboSay = new Txt(sayEl);
    this.comboTrack = h('div', 'gs-combo-track', this.comboBar);
    this.comboEl = h('div', 'gs-combo', comboRow, this.comboTrack, h('div', 'gs-combo-fuse', tr('hud.combo.fuse')), sayEl);
    this.comboEl.dataset.fuse = '0';
    this.comboOn = new Flag(this.comboEl);
    this.comboLow = new Flag(this.comboEl, 'is-low');
    this.comboPace = new Flag(this.comboEl, 'is-pace');
    this.comboPaidF = new Flag(this.comboEl, 'is-paid');
    this.comboHeldF = new Flag(this.comboEl, 'is-held');
    this.comboYieldF = new Flag(this.comboEl, 'is-yield');
    this.comboSayF = new Flag(this.comboEl, 'has-say');
    this.flowOnF = new Flag(this.comboEl, 'is-flow');
    this.flowSnuff = new Flag(this.comboEl, 'is-snuff');
    this.comboLan = new Flag(this.comboEl, 'has-lan');
    this.calloutSlot = h('div', 'gs-callouts');
    this.calloutSlot.setAttribute('aria-hidden', 'true');

    // Avalanche unit (contract C2 with the WebGL rear-view mirror): it hangs in the top-right corner,
    // under the lantern and pause in landscape and beside them on a phone held upright, off the centre
    // column where the rider meets the low sun. One compact block: an AVALANCHE tab on the mirror's
    // top edge, and the meter set into its bottom edge. The mirror box is empty: the world draws the
    // inset into its rect (mirrorRect()). The meter is a proportional bar: from the hazard (an ink disc
    // at the left end) the wall, a dark fill with an icy front, advances over a lighter ticked track
    // toward the rider badge at the right end, so a full bar plainly means caught. The gap in metres
    // rides in the open track between the wall and the rider, or on the wall just behind its front once
    // the track is too short for it. On a phone held upright the meter takes the race pill's place in the
    // race row (fit()). Screen readers get the appearance and the urgent moment through the live region.
    const gapN = h('span', 'gs-danger-n');
    this.dangerGapEl = h('span', 'gs-danger-gap gs-num', gapN, h('span', 'gs-danger-m', tr('hud.unit.m')));
    this.dangerGap = new Txt(gapN);
    this.wall = h('div', 'gs-danger-wall');
    this.dangerEl = h('div', 'gs-danger', h('div', 'gs-danger-clip', this.wall), icon('avalanche', 'gs-danger-ico'), this.dangerGapEl, h('span', 'gs-danger-you', icon('rider')));
    // Hidden on the meter itself, not only through the unit: in portrait fit() moves it into the race
    // row, outside the unit, where it would read out a bare "34 m" that changes every metre.
    this.dangerEl.setAttribute('aria-hidden', 'true');
    this.dangerOn = new Flag(this.dangerEl);
    this.dangerUrgent = new Flag(this.dangerEl, 'is-urgent');
    const avLabel = h('div', 'gs-av-label', icon('avalanche'), h('span', 'gs-av-label-t', eventWords('avalanche').name));
    this.mirrorBox = h('div', 'gs-av-mirror', avLabel);
    this.avEl = h('div', 'gs-av', this.mirrorBox, this.dangerEl);
    this.avEl.setAttribute('aria-hidden', 'true');
    this.avDodge = new Flag(this.avEl, 'is-dodge');
    this.tc = h('div', 'gs-hud-tc', this.race, this.raceLineEl, this.comboEl, this.calloutSlot);
    const edge = h('div', 'gs-av-edge');
    this.edgeOn = new Flag(edge);

    this.chased = new Flag(this.el, 'is-chased');
    this.avHushed = new Flag(this.el, 'gs-av-hushed');
    this.hush = new Flag(this.el, 'is-hush');

    this.live = h('div', 'gs-sr');
    this.live.setAttribute('role', 'status');
    this.live.setAttribute('aria-live', 'polite');

    this.el.append(edge, this.tl, this.tr, this.tc, this.avEl, this.live);
    parent.append(this.el);
    this.motes = new Motes(this.el);
    window.addEventListener('resize', () => this.fit());
    this.fit();
  }

  /**
   * The HUD comes up for a run. `run` is the run's number (1 for a save's first ride; anything 11 or more is a seasoned
   * save), so the lantern, the boost's key and the flow's word arrive on their runs (DECISIONS 413).
   */
  show(run?: number): void {
    // (A revive comes back up with no number: it is the same run.)
    if (run !== undefined) this.run = Math.max(1, Math.round(run));
    // (Round 11: the key cap from the boost's tip on, on any run: HudTeach, sent by the game as a run begins.)
    this.boostTaught = this.taught.boost;
    this.lanTaught.set(this.boostTaught);
    this.lanWord.str(tr('hud.lantern'));
    // (The player's own key, read each run: the layout map answers after the HUD is built.)
    this.lanKey.str(tr('hud.lantern.boost', { key: keyOf('KeyE') }));
    if (this.layer.show()) {
      this.lanShown = this.lanWards = this.lanLit = this.lanDashes = -1;
      this.fullMask = 0;
      // (Round 11, clear3: its cells empty as it comes in. They kept the last run's light until the first frame drew them,
      // and run 2 opened on a lantern lit two and a half cells that emptied at once.)
      for (const f of this.lanFills) {
        f.style.transform = 'scaleY(0)';
        f.parentElement!.classList.remove('is-full', 'is-crack');
      }
      this.comboCharge = -1;
      this.boxesRead = false;
      this.litThisRun = false;
      this.lanOn.set(lanternShown(this.run, false, this.taught.lantern));
      this.lastMult = 0;
      this.lastRank = -1;
      this.wantRank = -1;
      this.steppedAt = -1e9;
      this.staleAt = -1;
      this.placeAt = -1;
      this.passWhy = null;
      this.book.reset();
      this.slowAt = -1e9;
      this.rivalSaid.at = -1e9;
      this.placeReady = false;
      this.ofFirstAt = -1;
      this.pw.reset();
      this.sayWant = null;
      this.sayLine.until = -1e9;
      this.sayLine.key = '';
      this.sayLine.on = false;
      this.chipWantF = false;
      this.chipStood.stood = false;
      // (Round 11, smooth3: and the name the pill last showed. It stayed in the pill, and a run's first rider waited
      // RANK_SETTLE_MS to replace it with the pill already up: run 2 opened on the last run's rider and gap.)
      this.nextName.str('');
      this.pillUntil = -1e9;
      this.raceTo.name = '';
      this.raceEndAt = -1e9;
      this.raceLineOn.set(false);
      this.rankNowF = false;
      this.scoreRide.reset();
      this.paidHold.reset();
      this.scoreOn.set(false);
      this.lastLine = -1;
      this.lastMood = -1;
      this.lineOn.set(false);
      this.bestSaid = false;
      this.draftSaid = false;
      this.drafting = false;
      this.flowState('off');
      this.figured = false;
      this.courseAt = 0;
      this.fit();
      // The corners slide in from their edges (style.css): the rects are read again once they rest.
      window.clearTimeout(this.inTimer);
      this.inTimer = window.setTimeout(() => this.layer.open && this.onLayout(), 520);
    }
  }

  /** The boost has been taught (its tip is up): the lantern says its name and its key cap "E Boost" from now on. */
  setBoostTaught(): void {
    if (this.boostTaught) return;
    this.boostTaught = true;
    this.lanTaught.set(true);
    this.lanLit = -1;
    this.onLayout();
  }

  /**
   * Round 11 (teach1, T1): what the save has been taught (the game sends it as a run begins and as it changes). On
   * run 1 the lantern comes onto the HUD once its three lessons are done (from its corner, as the corners came at the
   * run's start); the key cap once the boost's tip has shown.
   */
  teach(t: HudTeach): void {
    this.taught = { ...t };
    // (Sent before the HUD comes up for a run: show() reads it. Mid-run it only ever adds.)
    if (!this.layer.open) return;
    if (t.boost) this.setBoostTaught();
    if (!this.layer.open || !lanternShown(this.run, this.litThisRun, t.lantern)) return;
    this.lanternIn();
  }

  /** The lantern comes onto the HUD mid-run: from its corner, once. */
  private lanternIn(): boolean {
    if (!this.lanOn.set(true)) return false;
    this.boxesRead = false;
    if (!reduced()) play(this.lanternEl, [{ opacity: 0, transform: 'translateY(-8px) scale(0.92)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE_OUT });
    this.onLayout();
    return true;
  }

  /**
   * Round 11 (teach1, T1 and T2): charge reached the lantern (the game's lanternGain). A light taken flies a mote from
   * the rider to the cell it fills; a move's share flies from the combo's own cell while the combo shows, else from the
   * rider. Nothing flies to a lantern not on the HUD.
   */
  gain(from: 'light' | 'move', amount: number): void {
    if (!this.lanOn.on || !this.layer.open || amount <= 0) return;
    // (A move's share arrives a few times a second while drafting: a stream, never a flood.)
    if (from === 'move' && performance.now() - this.moveAt < MOVE_GAP_MS) return;
    this.moveAt = performance.now();
    const to = this.cellBox(Math.min(2, Math.floor(this.lanCharge / 100)));
    if (!to) return;
    const src = from === 'move' && this.comboOn.on && this.comboLan.on && this.comboAt ? this.comboAt : Number.isFinite(this.riderX) ? { x: this.riderX, y: this.riderY - 22 } : null;
    if (src) this.motes.fly(from, src.x, src.y, to.x, to.y);
  }

  /** The centre of a cell, as last read with the HUD's rects (measure, after the browser's own layout pass: a mote
   *  never forces one), or null until it has been. */
  private cellBox(i: number): { x: number; y: number } | null {
    const c = this.boxesRead ? this.cellAt[i] : undefined;
    return c && Number.isFinite(c.x) ? c : null;
  }

  /** Reads where the cells and the combo's cell stand (measure, after layout). */
  private readBoxes(): void {
    this.boxesRead = true;
    for (let i = 0; i < 3; i++) {
      const r = this.lanFills[i].parentElement!.getBoundingClientRect();
      this.cellAt[i] = r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: Number.NaN, y: Number.NaN };
    }
    const c = this.comboLanFill.parentElement!.getBoundingClientRect();
    this.comboAt = c.width > 0 ? { x: c.left + c.width / 2, y: c.top + c.height / 2 } : null;
  }

  /** A lantern's light sent back to the sled (a boost), or arcing to it and ringing round it (a ward). */
  private sendBack(kind: MoteKind, cell: number): void {
    const from = this.cellBox(Math.max(0, Math.min(2, cell)));
    if (!from || !Number.isFinite(this.riderX)) return;
    this.motes.fly(kind, from.x, from.y, this.riderX, this.riderY - 18);
  }

  hide(): void {
    // (Round 12, q1: the run is over: the Voice lets everything through again, the results' and the title's words. A pass
    // still waiting for its step is dropped, logged: the results' crash line names a rider past your wreck.)
    if (this.passWhy && voice.log) voice.dropped({ id: 'pass', words: this.passWhy.name || tr('hud.call.lead'), dest: DEST.results }, 'end');
    this.passWhy = null;
    this.paidHold.reset();
    voice.stop();
    this.layer.hide();
    this.motes.clear();
    window.clearTimeout(this.crackTimer);
    this.flowState('off');
    window.clearTimeout(this.deltaTimer);
    figures.score.text = '';
    figures.on = false;
    this.deltaSum = 0;
    this.placeUp.set(false);
    this.placeDown.set(false);
    this.scoreBest.set(false);
    this.el.parentElement?.classList.remove('gs-night', 'gs-chase-p');
    // (Round 11, clear3: the corners have gone, so the card slot has the row again.)
    if (this.bandRaf) cancelAnimationFrame(this.bandRaf);
    this.bandRaf = 0;
    this.el.parentElement?.style.removeProperty('--band-room');
    this.bandRoom = -1;
    this.onLayout();
  }

  /** True from 'In the flow' until the flow goes out (flowState): a flow line still waiting may play. */
  get flowOn(): boolean {
    return this.flowOnF.on && !this.flowSnuff.on;
  }

  /** The run this is (1 for a save's first ride). */
  get runNo(): number {
    return this.run;
  }

  /** How far down the run the rider is (the model's distance, the course's z), as of the last update. */
  get distanceNow(): number {
    return this.lastDistance;
  }

  /** The flow is named from run 11 (the word list): before then neither its line nor its tag shows. */
  get flowNamed(): boolean {
    return this.run >= FLOW_RUN;
  }

  /**
   * The flow state on the multiplier chip, from the flow beats (the beat router), from run 11. 'on' ('In the flow'):
   * a vermillion ring round the chip and a "Flow" tag beside it, the ring's flare ringing out once. 'snuff': both
   * snap grey and fade out over FLOW_SNUFF_MS. 'off' (the combo paid or was lost, the crash, the HUD going): both go at
   * once. Reduced motion: the ring and the tag, with no flare.
   */
  flowState(s: 'on' | 'snuff' | 'off'): void {
    window.clearTimeout(this.flowTimer);
    if (s === 'on') {
      if (!this.flowNamed) return;
      const was = this.flowOn;
      this.flowSnuff.set(false);
      this.flowOnF.set(true);
      if (!was && !reduced()) play(this.flowFlare, [{ opacity: 0.95, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5, 1.9)' }], { duration: 620, easing: EASE_OUT });
      this.onLayout();
      return;
    }
    if (!this.flowOnF.on) return;
    if (s === 'snuff') {
      this.flowSnuff.set(true);
      this.flowTimer = window.setTimeout(() => this.flowState('off'), FLOW_SNUFF_MS);
      return;
    }
    this.flowOnF.set(false);
    this.flowSnuff.set(false);
    this.onLayout();
  }

  /**
   * Round 12 (q2, decision 7 at the critics' recheck): a cleared thing's name rides what the landing already brings, the
   * live combo's chip its points went into: on its line under the clock, CHIP_SAY_MS, part of the chip and no new thing
   * of its own ("×3 3,291 points" over "Jumped a log"), kept as that combo pays. It waits CHIP_SAY_WAIT_MS for the live
   * chip; `shown` runs once it is drawn, `missed` if none stood (a paid figure standing alone was banked before it: the
   * second recheck's k1, sayStep). "Don't fall" keeps the line while it burns: the one risk in words is never covered,
   * and the name is missed. A newer name takes a waiting one's place, the older missed.
   */
  chipSay(words: string, shown: () => void, missed: () => void): void {
    const was = this.sayWant;
    this.sayWant = { words, until: performance.now() + CHIP_SAY_WAIT_MS, shown, missed };
    was?.missed();
  }

  /** Round 12 (q2, decision 8 at the critics' recheck): the reveal has left (Notices.onRevealGone). A paid figure the chip
   *  held under it goes with it: never seen, it is not news after. A live combo comes back: it is the run's state. */
  revealGone(): void {
    if (this.paidHold.up) this.paidHold.reset();
  }

  /** Round 12 (q2, decision 7): a live combo's chip stands, or one is due: the landing's points are in it, and its name
   *  rides it. A paid figure is not: it was banked before the landing (the critics' second recheck k1, sayStep). */
  get chipNear(): boolean {
    return (this.comboOn.on && !this.comboPaidF.on) || this.chipWantF;
  }

  /** Round 12 (q4, m1b's third finding): the live combo's chip is wanted and was not standing last frame (held under a
   *  higher thing in the top, or out of sight under a gate's row): a pay now comes with no chip in sight (Fx.cashIn). */
  get chipUnseen(): boolean {
    return this.chipWantF && !this.chipF.live;
  }

  /** True while the combo is up: a trick line of the combo folds into its figure instead of taking the line. */
  get comboShown(): boolean {
    return this.comboOn.on && !this.comboPaidF.on;
  }

  /** Round 12 (q1): a combo paid `points`: the chip leaves holding the figure (DECISIONS 462), on every run, taught or not:
   *  the trace of a paid combo never waits on the top or the score. */
  paid(points: number, under?: string, own = true): void {
    // (Under the paid line while that stands, part of it: one payout, one new thing. `own`: that host says this figure.)
    this.paidHold.paid(points, performance.now(), under, own);
  }

  /** True while an avalanche chases you: the callout slot keeps to one line above the mirror. */
  get isChased(): boolean {
    return this.chased.on;
  }

  /**
   * The mirror's rect in CSS px, top-left origin, while an avalanche chases you; null otherwise
   * (contract C2). Read from the last layout, so it costs nothing per frame. The object is reused.
   * The mirror sits in its slot from the chase's first frame, its nameplate and meter with it
   * (contract C9): there is no opening enlargement.
   */
  mirrorRect(): MirrorRect | null {
    // The rect is out from the avalanche's telegraph (the world may start fading the inset in on the
    // chase's first frame, before this frame's HUD update) until the world's fade-out after the chase,
    // so the inset never flashes at the renderer's fallback spot. The unit never moves in between.
    const now = performance.now();
    const live = this.dangerOn.on || now - this.dangerOffAt < MIRROR_HOLD_MS || now - this.warnedAt < WARN_HOLD_MS;
    if (!live || !this.layer.open || this.mirror.w <= 0) return null;
    return this.mirror;
  }

  /** Low tier draws no mirror picture: the avalanche unit drops the empty glass and keeps chip and meter. */
  setMirror(on: boolean): void {
    if (this.el.classList.contains('gs-no-mirror') !== on) return;
    this.el.classList.toggle('gs-no-mirror', !on);
    this.onLayout();
  }

  /** The avalanche was telegraphed: the chase (and the mirror) starts in about three seconds. */
  expectChase(): void {
    this.warnedAt = performance.now();
  }

  /**
   * The rider's projected position (about head height). The unit sits well above the rider by
   * layout; if a big air ever lifts the rider up under it anyway, the meter and its tag step back.
   */
  setRider(x: number, y: number): void {
    this.riderX = x;
    this.riderY = y;
    const b = this.avBox;
    this.avDodge.set(this.dangerOn.on && y - 34 < b.y1 + 6 && x > b.x0 - 28 && x < b.x1 + 28);
  }

  /** The HUD's own type size (--u on .gs-hud and .gs-notices in style.css): it grows with the height on wide screens. */
  hudPx(): number {
    const w = window.innerWidth;
    const hh = window.innerHeight;
    return w >= hh ? Math.max(14, Math.min(22, 7.5 + 0.0125 * hh)) : Math.max(14, Math.min(18, 8 + 0.009 * Math.min(w, hh)));
  }

  /**
   * A new beat on the top-centre stack (a callout line, a pass, a multiplier step): the hushed parts
   * come back at once, and stay up until the beat has had its moment.
   */
  beat(): void {
    this.beatAt = performance.now();
    this.hush.set(false);
  }

  /**
   * A combo paid into the score: the score shows under the time for SCORE_MS, counting what comes in meanwhile. A
   * mid-run New best shows it in gold-white (your best's colour).
   */
  showScore(best = false, ms = SCORE_MS, join?: string, chip = false): void {
    // (Round 12, q1: not in the first ten runs, reached.ts SCORE_RUN, unless a points Trial or a score mission is in force:
    // the combo's own figure says what a combo paid, and the results the points.)
    if (!scoreSaid(this.run, voice.points)) return;
    const now = performance.now();
    // (Round 12, q1: riding what pays it, DECISIONS 462.)
    this.scoreRide.show(now, ms, join, chip ? this.asks.paid.id : undefined);
    if (!(now >= this.scoreHeldFrom && now < this.scoreHeldUntil)) this.score.str(tr('hud.score', { n: Math.round(this.lastScore) }));
    // (Round 12, q1: with the Voice on, it comes up at the frame's update once the Voice lets it, update.)
    if (this.scoreOn.on) bump(this.scoreEl, 1.08, 220);
    else if (!voice.on) this.scoreIn();
    if (best) this.scoreBest.set(true);
  }

  private scoreIn(): void {
    if (!this.scoreOn.set(true)) return;
    if (!reduced()) play(this.scoreEl, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE_OUT });
    this.onLayout();
  }

  /**
   * Round 11 (clear4): the finish: the score's figure takes the finish's bonus, then holds until the results (`ms`). The
   * sled coasting past the line still counts metres, and the figure ticking on under the finish card read as the run
   * still scoring.
   */
  holdScore(ms: number, settleMs = 300): void {
    const now = performance.now();
    this.scoreHeldFrom = now + settleMs;
    this.scoreHeldUntil = now + ms;
  }

  /** Best combo pace: the combo's figure turns gold-white (your best's colour) and punches once. */
  paceHit(): void {
    this.comboPace.set(this.comboOn.on);
    if (this.comboOn.on) bump(this.comboEl, 1.12, 360);
  }

  /** Round 11 (clear3): whether the save has been taught the wake, the drift and the combo (HudTeach): a style word
   *  waits for its lesson. A HUD sent no teaching (tests, the harness) says them all. */
  get wakeTaught(): boolean {
    return this.taught.wake !== false;
  }
  get driftTaught(): boolean {
    return this.taught.drift !== false;
  }
  get comboTaught(): boolean {
    return this.taught.combo !== false;
  }
  get giftTaught(): boolean {
    return this.taught.gift !== false;
  }

  /** Round 11 (first2): the lantern is on the HUD with no cell lit, so a fall now is not one it can take; said only once
   *  the save has met the lantern's save. (Before it, "Wipeout: lantern empty" three seconds after the boost's tip had
   *  spent the only cell read as the game's own advice making the rider crash.) */
  get lanternEmpty(): boolean {
    return this.lanOn.on && this.lanLit === 0 && this.taught.ward === true;
  }

  /** Round 12 (q2, q1's item 11): no cell lit, but the first part gold (a tenth or more): a fall says no cell is full. */
  get lanternPart(): boolean {
    return this.lanternEmpty && this.lanCharge >= LANTERN_PART;
  }

  /** Round 11 (first2): the lantern is on the HUD and its card ("Lantern lit / Gold lights fill it") has been met, so a
   *  ghost's light has a thing to point at. */
  get lanternShown(): boolean {
    return this.lanOn.on && this.taught.lit === true;
  }

  /**
   * Round 11 (first2): a fall with the lantern empty ("Wipeout: lantern empty"). Its empty cells show it: their rims
   * flicker off-white twice and the box gives a short shake, so the line points at the lantern itself (the new-player
   * critic read a ward and a wipeout two seconds apart as the lantern lying). No new thing on the HUD; transform and
   * opacity only, and reduced motion keeps the flicker's end state without the shake.
   */
  lanternSpent(): void {
    if (!this.lanOn.on) return;
    const el = this.lanternEl;
    // (Restart the cells' flicker if it is still running: the class is read again on the next frame. Only then: the
    // forced layout fell on the crash's frame on every empty-lantern wipeout, qa's guidelines sweep, DECISIONS 444.)
    if (el.classList.contains('is-empty-hit')) {
      el.classList.remove('is-empty-hit');
      void el.offsetWidth;
    }
    el.classList.add('is-empty-hit');
    window.clearTimeout(this.emptyTimer);
    this.emptyTimer = window.setTimeout(() => el.classList.remove('is-empty-hit'), EMPTY_HIT_MS);
    if (!reduced()) play(el, [{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '-3px 0' }, { translate: '2px 0' }, { translate: '0 0' }], { duration: 420, easing: EASE_OUT });
  }

  /** Taking the lead: one line, and screen readers hear it. */
  lead(): void {
    // The place steps to 1st on this frame, with its line: "You took the lead" is never read beside "2nd".
    this.rankNow();
    // (Round 12, q1, Q3: in a run the line is the place's step's reason, said with it: placeWhy.)
    if (voice.on) {
      this.passWhy = { name: '', kind: 'pool', passed: true, lead: true, at: performance.now(), word: 'passed' };
      return;
    }
    this.say(tr('hud.call.lead'));
    this.onSideLine({ text: tr('hud.call.lead'), tone: 'big', key: LEAD_KEY });
  }

  /**
   * A ghost rode past your wreck (a wreck passedBy beat; the beat router calls this before its line).
   * The standings cross at 0 m, before the director's wreck pass, so the new place is already wanted:
   * it shows in this frame's update with no RANK_SETTLE_MS. One shot: the next update spends it.
   */
  rankNow(): void {
    this.rankNowF = true;
  }

  /** Round 12 (q1): the pass the beat router just routed was a rider past your wreck (a wreck passedBy beat): with the
   *  Voice, the calm place steps for it without its 1 s hold. */
  wreckNow(): void {
    this.wreckNowF = true;
  }

  /** Round 12 (q4): the lantern or a charm took a crash (a ward): the sled rides on slower, and the next step down inside
   *  SLOW_WHY_MS says so (stepWord). */
  slowedNow(): void {
    this.slowAt = performance.now();
  }

  /** Round 12 (q1): the rider the pill names now ('' with no pill): race news of this rider is the pill's. */
  get pillName(): string {
    return this.nextOn.on ? this.pw.nameShown : '';
  }

  /**
   * A race to a line of light started (the showdown): the pill keeps its rider while it runs, and under it how far the
   * line is ("Beat Juno in 140 m") with a bar. `markerZ` is where the line stands, `z` where you are as it starts.
   */
  raceStart(name: string, markerZ: number, z: number): void {
    this.raceTo.name = name;
    this.raceTo.z = markerZ;
    this.raceTo.from = Math.max(1, markerZ - z);
    this.raceFill = -1;
  }

  /** The race to the line of light is decided (or the HUD lost track of it). */
  /** Round 11 (first2): a race to a line of light is on (its line under the pill), or was decided under
   *  RACE_AFTER_MS ago (its result's moment: "Juno Vale got there first" and "Lantern lit" came in the same instant). */
  get racingToLine(): boolean {
    return this.raceTo.name !== '' || performance.now() - this.raceEndAt < RACE_AFTER_MS;
  }

  private raceEndAt = -1e9;

  raceEnd(): void {
    if (this.raceTo.name === '') return;
    this.raceTo.name = '';
    this.raceEndAt = performance.now();
    if (this.raceLineOn.set(false)) this.onLayout();
  }

  /**
   * Polite screen-reader announcement. A live region only speaks when its text changes, so the same
   * words twice in a row (a second "Avalanche close behind") get a trailing no-break space.
   */
  say(text: string): void {
    // One frame's beats can say several things in one task ("You passed Mika", then "You took the lead"), and a live
    // region reads only its last text, so a task's lines are written once, together.
    if (this.sayQ.push(text) > 1) return;
    queueMicrotask(() => {
      const t = this.sayQ.join('. ');
      this.sayQ.length = 0;
      this.live.textContent = this.live.textContent === t ? t + NBSP : t;
    });
  }

  /**
   * A pass, said on the callout line ("You passed Old Wren"), or being passed, quieter ("Old Wren passed you"); the
   * place's arrow and count say how many. Your own best run is "Your best" here too (contract C7). A slingshot burst
   * is one line that the newest pass in it replaces in place. A duel's result is its own words ("You left Mila behind",
   * "You held off Mila"), and the finish its own ("You beat Mila"). Screen readers hear it as it is said; in a run a pass
   * is said with its step (placeWhy), and a step with no pass said is heard as the place.
   */
  flashPass(name: string, kind: GhostKind, passed: boolean, _text = '', word = 'passed'): void {
    // (Round 12, q1, Q3: in a run a plain pass is the place's reason, said with the step once the change has held, for
    // the biggest stake: the pill's rider over another. A pass undone inside the second is never said. A showdown's or a
    // duel's result is said as it comes, and a pass of its rider after it is not said again.)
    if (voice.on) {
      // (A double pass, a slingshot's and the rest are passes: only a race's or a duel's result is said as it comes.)
      // (Round 12, q3: every pass is counted for the step's "how many"; a race's result answers its rider's pass of you.)
      this.book.pass(name, passed);
      if (passed && RIVAL_WORDS.has(word)) {
        this.rivalSaid = { name, at: performance.now() };
        this.book.answered(name);
      } else {
        if (performance.now() - this.rivalSaid.at < RIVAL_OVER_PASS_MS && this.rivalSaid.name === name) return;
        const w = this.passWhy;
        // (Round 12, q3: the biggest stake keeps the step's reason: the pill's rider, and your pass back of a rider whose
        // pass of you was said. m1's sheet had "Your best passed you" and then "12.3 s ahead of your best" on the stage
        // card, the pass back never said.)
        const keeps = (n: string, p: boolean): boolean => n === this.pw.wantName || (p && this.book.owed.has(n));
        if (!w || w.lead || keeps(name, passed) || !keeps(w.name, w.passed)) this.passWhy = { name, kind, passed, lead: false, at: performance.now(), word };
        return;
      }
    }
    this.sayPass(name, kind, passed, word);
  }

  /** Round 12 (q1, Q3): the place stepped from `prev` to `r`: the pass waiting that the step agrees with is its reason,
   *  one line; a step with none says nothing more than the place. */
  private placeWhy(prev: number, r: number, now: number, of: number): void {
    const w = this.passWhy;
    this.passWhy = null;
    // (Round 12, q3: the passes this step accounts for, and every rider you passed since the last step answered, said here
    // or not: the critic's q7, a pass back said in a count, or by the place alone, left its rider owed and a later pass of
    // them first.)
    const seen = this.book.seen(r < prev);
    // (Your pass back of a rider whose pass of you was shown waits longer for its turn, read before the step answers it.)
    const owed = w !== null && w.passed && !w.lead && this.book.owed.has(w.name);
    // (Round 12, q4: the passes of you from the save on, read before the step answers them.)
    const bySave = this.slowAt > -1e8 ? this.book.bySince(this.slowAt, this.slowAt + SLOW_WHY_MS) : 0;
    this.book.stepped();
    if (prev < 0) return;
    // (Round 12, q3: the last step's words go with it, waiting or standing, or take this step's words in place: m1's sheet
    // had "You took the lead" up beside 3rd, and "Juno Vale passed you" said 1.7 s after the step it explained, beside
    // the 3rd it had made.)
    this.onPlaceStep(this.stepWord(stepSays(prev, r, w, now, PASS_WHY_MS, seen), prev, r, w, of, owed, bySave));
  }
  /** Round 12 (q3): a place step's words, said to screen readers here (null: the place says it, "3rd of 6"). */
  private stepWord(says: 'lead' | 'pass' | 'many' | 'none', prev: number, r: number, w: PassWhy | null, of: number, owed: boolean, bySave = 0): SideWord | null {
    // (Round 12, q4, m1b's seventh finding: the first step down after a save made of passes that came inside SLOW_WHY_MS
    // of it says why, in place of the words it had, "The crash slowed you": the same line, so nothing new comes for it.
    // The place's tick says how many; the riders after it are named as before. Never a pass made before the save (the
    // critic's M3: Juno passing you, then the crash, then the step), a wreck's pass, which rides the crash's own line, a
    // duel's or a race's rider, named as before (minor 5), nor a step the place alone says.)
    const slow = this.slowAt > -1e8;
    const late = (at: number): boolean => at >= this.slowAt && at - this.slowAt <= SLOW_WHY_MS;
    const crash = slow && r > prev && !this.wreckNowF && (says === 'many' ? bySave >= r - prev : says === 'pass' && w !== null && !w.passed && !w.lead && late(w.at) && w.name !== this.duelName);
    if (crash) {
      this.slowAt = -1e9;
      if (w && !w.lead && voice.log) voice.dropped({ id: 'pass', words: w.name, dest: DEST.place }, 'room');
      const t = tr('hud.call.slowed');
      this.say(t);
      // (The critic's M4: a reader hears how many, or who, as the step said it before: "The crash slowed you. 3 riders
      // passed you". The screen's line stays the four words.)
      if (says === 'many') this.say(tr('hud.call.passedByN', { n: r - prev }));
      else if (w) this.say(tr('hud.call.passedBy', { name: shownName(w.name, w.kind) }));
      // (Round 12, q5, qa's sweep: a step of one said so is owed its pass back once on the screen, as the same step said by
      // the rider's name is, passWord's `shown`: the reader heard the name.)
      const owedBy = says === 'pass' && w ? w.name : null;
      return { text: t, tone: 'normal', key: MANY_KEY, by: true, step: true, shown: owedBy !== null ? () => this.book.shown(owedBy) : undefined };
    }
    if (says === 'many') {
      // (Round 12, q3: a step of two or more places is never one rider's: it says how many, as the place's tick does.)
      if (w && !w.lead && voice.log) voice.dropped({ id: 'pass', words: w.name, dest: DEST.place }, 'room');
      const n = Math.abs(r - prev);
      const t = tr(r < prev ? 'hud.call.passedN' : 'hud.call.passedByN', { n });
      this.say(t);
      return { text: t, tone: 'normal', key: MANY_KEY, by: r > prev || undefined, wreck: this.wreckNowF || undefined, step: true };
    }
    if (says === 'none' || w === null) {
      if (w && voice.log) voice.dropped({ id: 'pass', words: w.name || tr('hud.call.lead'), dest: DEST.place }, 'room');
      // (Screen readers hear the step as the place: "3rd of 6".)
      this.say(`${ordinal(r)} ${tr('hud.place.of', { n: of })}`);
      return null;
    }
    if (says === 'lead') {
      this.say(tr('hud.call.lead'));
      return { text: tr('hud.call.lead'), tone: 'big', key: LEAD_KEY, step: true };
    }
    // (A rider past your wreck rides the crash's own line, Fx.side.)
    const word = this.passWord(w.name, w.kind, w.passed, w.word, this.wreckNowF, true);
    if (owed) word.owed = true;
    return word;
  }

  /** A pass's or a rival's line, said (flashPass; in a run, the place's step: placeWhy). */
  private sayPass(name: string, kind: GhostKind, passed: boolean, word: string): void {
    this.onSideLine(this.passWord(name, kind, passed, word));
  }
  /** A pass's words, said to screen readers here; `step`: a place step's reason. */
  private passWord(name: string, kind: GhostKind, passed: boolean, word: string, wreck = false, step = false): SideWord {
    const shown = shownName(name, kind);
    if (!passed) {
      const t = tr('hud.call.passedBy', { name: shown });
      this.say(t);
      // (Round 12, q3: owed a pass back once this pass is on the screen, not when it is asked: a word cut at the next step,
      // or dropped, was never seen, the critic's q7.)
      return { text: t, tone: 'normal', key: name, name: shown, by: true, wreck: wreck || undefined, step: step || undefined, shown: step ? () => this.book.shown(name) : undefined };
    }
    // (Round 10, wave B: inside a sentence your best is "your best", "You passed your best"; the tag keeps its capital.)
    const mid = kind === 'you' ? tr('say.yourBest') : shown;
    // (Round 11, first2: a duel won mid-run is 'You left Mila behind'; 'You beat Mila' is the finish's alone.)
    const t = word === 'lineWon' ? tr('hud.call.beat', { name: mid }) : word === 'duelWon' ? tr('hud.call.leftBehind', { name: mid }) : word === 'heldOff' ? tr('hud.call.heldOff', { name: mid }) : tr('hud.call.passed', { name: mid });
    this.say(t);
    return { text: t, tone: STRONG_WORDS.has(word) ? 'big' : 'normal', key: word === 'slung' ? SLUNG_KEY : name, name: shown, step: step || undefined };
  }

  /**
   * Race news on the callout line, quiet: the ghost's name in its kind colour and the rest in off-white ("Tess wiped
   * out", "Your best wiped out"). It never cuts a pass, waits behind one, and is the first thing dropped (Fx.side).
   */
  news(name: string, kind: GhostKind, text: string): void {
    const t = text.trim();
    if (t === '') return;
    this.say(t);
    this.onSideLine({ text: t, tone: 'normal', key: newsKey(name, t), name: shownName(name, kind) });
  }

  private setKind(kind: GhostKind): void {
    if (kind === this.lastKind) return;
    this.nextEl.classList.remove('k-ghost', 'k-grudge', 'k-you', 'k-friend');
    this.nextEl.classList.add(kindCls(kind));
    this.lastKind = kind;
  }

  /**
   * Avalanche unit size (contract C2, shared with the mirror in src/render/world.ts). Landscape: W
   * wide (about 19% of the screen, 196 to 246 px, so the horizon and the sun stay open), the mirror
   * W x 0.4 W, and the meter, inset 8 px from each side, set into its bottom edge. Portrait: the
   * mirror about 25% smaller hangs 6 px under the race row alone, and the meter rides in the race row
   * in the race pill's place, the race row's height. The gap numeral is 22 px on a phone. CSS stacks
   * the unit; measure() reads where it landed.
   */
  private fit(): void {
    const w = window.innerWidth;
    const portrait = w < window.innerHeight;
    const u = this.hudPx();
    // At least 196 px in landscape: on a phone held sideways 19% left the meter's track about 80 px long.
    const W = Math.round(portrait ? Math.min(0.31 * w, 124) : Math.min(Math.max(0.187 * w, 196), 246));
    // In portrait the meter is the race row's height (--race-h in style.css: 2.5 units, at least 36 px).
    const bar = portrait ? Math.round(Math.max(36, 2.5 * u)) : 34;
    const meter = portrait ? Math.round(Math.min(0.56 * w, 236)) : W - 16;
    const f = portrait ? 22 : Math.max(22, Math.min(34, 1.75 * u));
    this.meterW = meter;
    this.gapF = f;
    // The hazard disc and the rider badge (bar - 6 across, 3 px in from each end) bound the track.
    this.wallMin = bar - 3;
    this.badgeL = meter - 3 - (bar - 6);
    this.wallMax = this.badgeL;
    this.wallX = Number.NaN;
    this.gapX = Number.NaN;
    this.lastDanger = -1;
    if (portrait !== this.portrait || !this.dangerEl.parentElement) {
      this.portrait = portrait;
      this.el.classList.toggle('is-portrait', portrait);
      (portrait ? this.race : this.avEl).append(this.dangerEl);
      // Portrait: the mirror sits in the top row, left of the lantern (it moves with that pill); landscape:
      // the unit hangs in the top-right corner under them.
      if (portrait) this.tr.prepend(this.avEl);
      else this.tr.after(this.avEl);
    }
    this.el.parentElement?.classList.toggle('gs-chase-p', portrait && this.chased.on);
    this.el.style.setProperty('--av-w', `${W}px`);
    this.el.style.setProperty('--av-mh', `${Math.round(W * (portrait ? 0.36 : 0.4))}px`);
    this.el.style.setProperty('--av-bar', `${bar}px`);
    this.el.style.setProperty('--avm-w', `${meter}px`);
    this.el.style.setProperty('--av-num', `${Math.round(f)}px`);
    this.el.style.setProperty('--av-tab', `${Math.round(1.75 * Math.min(u, 17.5))}px`);
    // One tick every 10 m, counted back from the rider badge.
    this.el.style.setProperty('--av-tick', `${(((this.wallMax - this.wallMin) * 10) / 64).toFixed(2)}px`);
    this.onLayout();
  }

  /**
   * Pushes the viewport rects of every visible HUD element into `out` from index `n` and returns the
   * new count. Called by the UI once per layout change, after the frame's DOM writes.
   */
  measure(out: ScreenRect[], n: number): number {
    if (!this.layer.open) return n;
    this.readLayout();
    // (Round 11: where the motes fly to, read in the same pass.)
    this.readBoxes();
    if (this.canvasFigs) {
      this.placeFigure(this.clockEl, figures.clock);
      figures.on = true;
    }
    n = pushRect(out, n, this.tl);
    n = pushRect(out, n, this.tr);
    // (Round 12, q2, the critics' recheck c5: on touch the lantern is a button of its own over the right thumb, fixed,
    // outside the corner's box: the row of tags and the riders' tags stay off it as off the corners. On keys it stands
    // in the corner, inside its box, and this adds nothing.)
    n = pushRect(out, n, this.lanternEl);
    if (this.nextOn.on && !this.bandHides()) n = pushRect(out, n, this.nextEl);
    if (this.raceLineOn.on && !this.bandHides()) n = pushRect(out, n, this.raceLineEl);
    // (Round 12, q3: the chip's boxes are the chip's kind, CHIP_BOX: a gate's row that meets one and cannot clear it hushes
    // the chip, archtags.ts. A held chip is its clock alone, and that track is its box: a row or a rider's tag over it hid
    // the one sign its combo runs, the critic's q8. Out of sight under a row (is-yield), none.)
    if (this.comboOn.on && !this.comboHeldF.on) n = pushRect(out, n, this.comboEl, CHIP_BOX);
    else if (this.comboOn.on && !this.comboYieldF.on) n = pushRect(out, n, this.comboTrack, CHIP_BOX);
    // The "Flow" tag hangs outside the combo's box.
    if (this.comboOn.on && !this.comboHeldF.on && this.flowOnF.on) n = pushRect(out, n, this.flowTag, CHIP_BOX);
    for (const c of Array.from(this.calloutSlot.children)) if (!c.classList.contains('is-gone')) n = pushRect(out, n, c);
    if (this.dangerOn.on) {
      n = pushRect(out, n, this.mirrorBox);
      n = pushRect(out, n, this.dangerEl);
    }
    // (Round 11, clear3: after every read here, so its one write never forces a layout in the middle of them.)
    this.roomForBand();
    return n;
  }

  /**
   * Round 11 (clear3): the card slot, centred on the row the corners stand in, never runs under them. At 907 px a stage
   * card ("Timberline Glades 0:43.5 / 4.7 s ahead of KestrelHailstone 6.4 s ahead of your best") ran under the lantern's
   * first cell. The room between the corners is measured into --band-room, as the card's height is into --band-h, and
   * the card's width is held to it (its second line wraps). Where the slot stands below the corners (a phone held
   * upright) there is no limit. Reads first, one write only when it changes.
   */
  private roomForBand(): void {
    const ui = this.el.parentElement;
    const slot = ui?.querySelector<HTMLElement>(':scope > .gs-notices');
    if (!ui || !slot) return;
    const vw = window.innerWidth;
    const l = this.tl.getBoundingClientRect();
    const r = this.tr.getBoundingClientRect();
    const top = slot.getBoundingClientRect().top;
    const mid = vw / 2;
    let room = Infinity;
    if (r.width > 0 && r.bottom > top) room = Math.min(room, 2 * (r.left - mid) - 2 * BAND_GAP_PX);
    if (l.width > 0 && l.bottom > top) room = Math.min(room, 2 * (mid - l.right) - 2 * BAND_GAP_PX);
    const px = Number.isFinite(room) ? Math.max(BAND_MIN_PX, Math.floor(room)) : 0;
    if (px === this.bandRoom) return;
    this.bandRoom = px;
    // (DECISIONS 447: written on the next frame, before its layout, never here: written in the middle of the UI's
    // measure (ui.ts measureOcc), it made the reads after it (the notices', the hints') restyle and lay out the whole
    // UI at once, 10 to 34 ms a time at 6x on Low in the sitting. The occluders are marked again once it is in, so the
    // card's new width is read by the next measure, which finds the room unchanged and writes nothing.)
    if (this.bandRaf) return;
    if (typeof requestAnimationFrame !== 'function') return this.writeBand();
    this.bandRaf = requestAnimationFrame(() => {
      this.bandRaf = 0;
      this.writeBand();
      this.onLayout();
    });
  }

  /** The room roomForBand found, onto the UI (--band-room: the card's widest, style.css). */
  private writeBand(): void {
    const ui = this.el.parentElement;
    if (!ui) return;
    if (this.bandRoom > 0) ui.style.setProperty('--band-room', `${this.bandRoom}px`);
    else ui.style.removeProperty('--band-room');
  }

  /** Caches the mirror's rect and the unit's box. The unit is laid out even while hidden, so its rects are ready the
   *  frame they are needed. */
  private readLayout(): void {
    const m = this.mirrorBox.getBoundingClientRect();
    if (m.width > 0 && m.height > 0) {
      this.mirror.x = Math.round(m.left);
      this.mirror.y = Math.round(m.top);
      this.mirror.w = Math.round(m.width);
      this.mirror.h = Math.round(m.height);
    }
    const u = this.avEl.getBoundingClientRect();
    if (u.width > 0) {
      this.avBox.x0 = u.left;
      this.avBox.y0 = u.top;
      this.avBox.x1 = u.right;
      this.avBox.y1 = u.bottom;
    }
  }

  /** Where the canvas draws the time: its box and its face, read with the HUD's other rects (measure). */
  private placeFigure(el: HTMLElement, fig: Fig): void {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) return;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize) || 16;
    fig.x = r.left + (parseFloat(cs.paddingLeft) || 0);
    fig.y = r.top + (parseFloat(cs.paddingTop) || 0);
    fig.lh = parseFloat(cs.lineHeight) || size * 1.1;
    fig.size = size;
    fig.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px`;
    fig.ls = parseFloat(cs.letterSpacing) || 0;
  }

  /**
   * A card docks over the race pill while it shows (the pill fades out under it and waits). In a portrait chase the
   * row carries the avalanche meter, so the card docks under it instead.
   */
  private bandHides(): boolean {
    const c = this.el.parentElement?.classList;
    return c !== undefined && c.contains('gs-band-on') && !c.contains('gs-chase-p');
  }

  /**
   * The lantern's cells fill on the page's beat (decision 205); lighting, a boost and a ward show at once. Round 11
   * (teach1, T1): on run 1 it joins the HUD once its three lessons are done or the moment it is first lit (the game says
   * the first lit cell's card, "Lantern lit / Gold lights fill it"); from run 2 it is there from the start. A cell that
   * lights rings once; a boost sends the spent cell's light back to the sled; a ward cracks the cell it spent and arcs
   * its light to the rider, ringing round it.
   */
  private lantern(l: HudModel['lantern'], beat: boolean): boolean {
    let moved = false;
    const litWas = this.lanLit;
    this.lanCharge = l.charge;
    if (l.cells > 0 && !this.litThisRun) {
      this.litThisRun = true;
      moved = this.lanternIn() || moved;
    }
    if (!this.lanOn.on) {
      // (Off the HUD, its counts still follow, so nothing is drawn late when it comes in.)
      this.lanWards = l.wards;
      this.lanDashes = l.dashes;
      return moved;
    }
    const shown = Math.round(l.charge);
    if (beat && shown !== this.lanShown) {
      const first = this.lanShown < 0;
      this.lanShown = shown;
      let mask = 0;
      for (let i = 0; i < 3; i++) {
        const f = Math.max(0, Math.min(1, (l.charge - i * 100) / 100));
        this.lanFills[i].style.transform = `scaleY(${f.toFixed(3)})`;
        this.lanFills[i].parentElement!.classList.toggle('is-full', f >= 1);
        if (f >= 1) mask |= 1 << i;
      }
      // A cell that has just lit rings once over the cells (not the run's first drawing of a carried lantern).
      const lit = mask & ~this.fullMask;
      if (lit && !first && !reduced()) {
        const i = lit & 4 ? 2 : lit & 2 ? 1 : 0;
        this.lanRing.style.setProperty('--ring-i', String(i));
        play(this.lanRing, [{ opacity: 0.95, transform: 'translateX(-50%) scale(0.6)' }, { opacity: 0, transform: 'translateX(-50%) scale(1.7)' }], { duration: 560, easing: EASE_OUT });
      }
      this.fullMask = mask;
    }
    // A boost: the spent cell's light streaks back to the sled.
    if (this.lanDashes >= 0 && l.dashes > this.lanDashes) this.sendBack('spend', l.cells);
    this.lanDashes = l.dashes;
    this.lanReady.set(l.cells > 0);
    this.lanDash.set(l.dashing);
    if (l.cells !== this.lanLit) {
      // (A lantern lit is the filled cell's own lift, style.css gs-lan-lit: the pill holds still.)
      this.lanLit = l.cells;
      this.lanternEl.setAttribute('aria-label', this.boostTaught ? tr('hud.lantern.srBoost', { n: l.cells, key: keyOf('KeyE') }) : tr('hud.lantern.sr', { n: l.cells }));
    }
    // (Round 11, first2: a save that spent no cell, a charm's, cracks none and sends no light: the lantern did not take it.)
    if (this.lanWards >= 0 && l.wards > this.lanWards && litWas >= 0 && l.cells >= litWas) play(this.lanternEl, [{ filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }], { duration: 320, easing: EASE_OUT });
    else if (this.lanWards >= 0 && l.wards > this.lanWards) {
      play(this.lanternEl, [{ filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 420, easing: EASE_OUT });
      // (Round 11: the cell the ward spent cracks for a moment, and its light arcs to the rider and rings round it.)
      const cell = this.lanFills[Math.max(0, Math.min(2, l.cells))].parentElement!;
      for (const f of this.lanFills) f.parentElement!.classList.remove('is-crack');
      cell.classList.add('is-crack');
      window.clearTimeout(this.crackTimer);
      this.crackTimer = window.setTimeout(() => cell.classList.remove('is-crack'), CRACK_MS);
      this.sendBack('ward', l.cells);
    }
    this.lanWards = l.wards;
    // Round 8: a held charm's one signal is on the lantern itself (charmsignals.ts), a class each; the HUD grows
    // nothing else for it.
    // (The big walls' rules: the power-up it holds is its name until a boost fires it, then runs out under it.)
    const pw = l.power ?? null;
    const word = pw ? pw.name : tr('hud.lantern');
    if (this.lanWord.str(word)) {
      moved = true;
      if (pw?.held && !reduced()) play(this.lanternEl, [{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], { duration: 420, easing: EASE_OUT });
    }
    this.lanHeld.set(pw?.held === true);
    this.lanFiring.set(!!pw && !pw.held);
    if (pw && !pw.held && (beat || this.lanLeft < 0)) {
      this.lanLeft = pw.left;
      this.lanternEl.style.setProperty('--left', pw.left.toFixed(3));
    } else if (!pw) this.lanLeft = -1;
    const sig = l.sig ?? 0;
    if (sig !== this.lanSig) {
      const el = this.lanternEl.classList;
      for (const [bit, cls] of LAN_SIG) el.toggle(cls, (sig & bit) !== 0);
      this.lanSig = sig;
    }
    return moved;
  }

  /** The strip's dots, a few times a second: transforms alone, each on a row as wide as the strip (style.css). */
  private course(c: NonNullable<HudModel['course']>, you: number, now: number): void {
    if (now < this.courseAt) return;
    this.courseAt = now + COURSE_MS;
    if (c.marks !== this.courseMarks || this.courseDots.length !== c.ghosts.length + 1) {
      this.courseMarks = c.marks;
      const row = (cls: string): HTMLElement => h('i', `gs-course-at ${cls}`);
      const marks = c.marks.map((x) => {
        const el = row('is-mark');
        el.style.transform = `translateX(${(x * 100).toFixed(1)}%)`;
        return el;
      });
      this.courseDots = [...c.ghosts.map(() => row('is-ghost')), row('is-you')];
      this.courseTrack.replaceChildren(...marks, ...this.courseDots);
    }
    this.courseDots.forEach((el, i) => {
      const at = `translateX(${((i < c.ghosts.length ? c.ghosts[i] : you) * 100).toFixed(1)}%)`;
      if (el.style.transform !== at) el.style.transform = at;
    });
  }

  update(m: HudModel): void {
    let moved = false;
    this.lastScore = m.score;
    this.lastDistance = m.distance;
    const now = performance.now();
    // Low hands the time to the canvas (figures.ts); a change of tier mid-run swaps who draws it, and the box is
    // measured again.
    const canvas = figures.canvas && this.figsOk;
    if (canvas !== this.canvasFigs) {
      this.canvasFigs = canvas;
      this.el.classList.toggle('gs-figs', canvas);
      this.figured = false;
      this.figDomAt = 0;
      if (!canvas) figures.on = false;
      moved = true;
    }
    figures.score.text = '';
    figures.dist.text = '';
    const beat = pageBeat() || !this.figured;
    if (beat) {
      this.figured = true;
      if (this.clockFigure(clock(m.clock), now)) moved = true;
      if (this.scoreOn.on && !(now >= this.scoreHeldFrom && now < this.scoreHeldUntil)) this.score.str(tr('hud.score', { n: Math.round(m.score) }));
    }
    // The score goes back once its 2 s are up. (Round 12, q1: and stands while it is due by the Voice's leave, beside the
    // places, counted; riding under what pays it, uncounted, one of the HUD's four: the paid line, the finish card.)
    const scoreUp = this.scoreRide.frame(now);
    if (scoreUp && !this.scoreOn.on) {
      // (Its figure from the run's score as it comes up: the finish's bonus in, the critics' recheck n4.)
      this.score.str(tr('hud.score', { n: Math.round(m.score) }));
      this.scoreIn();
      moved = true;
    } else if (!scoreUp && this.scoreOn.on) {
      this.scoreOn.set(false);
      this.scoreBest.set(false);
      moved = true;
    }

    if (m.course && m.stage) this.course(m.course, m.stage.progress, now);

    // The last 300 m: the line to the finish joins the time, in 10 m steps.
    const toLine = m.stage ? metresToLine(m.distance, m.stage.progress) : null;
    // (Round 12, q1: in the top, asked of the Voice: Q0's rank 38, over the pill alone.)
    const near = toLine !== null && toLine <= FINISH_M && toLine > 0 && voice.state(this.asks.toLine);
    if (this.lineOn.set(near)) moved = true;
    // (Round 12, q2, R3: the score's lift is at the line: it comes up under the finish card, its part, the bonus in
    // (beatsui.ts finish). Riding the line to the finish it was a new thing in the last 12 s, counted as the brief counts:
    // 0.5 s and 5.0 s over two (keys, touch, run 11), where the HUD's count saw none. The critics' recheck v1.)
    if (near) {
      const step = Math.max(10, Math.ceil(toLine / 10) * 10);
      if (step !== this.lastLine) {
        this.lastLine = step;
        this.lineNum.str(tr('hud.line.m', { n: step }));
      }
    }

    // The mood has no chip now (the reveal says it), but bright moods seat the corners on a soft ink plate and night
    // moods give every navy pill a moon-blue hairline (style.css).
    if (m.mood !== this.lastMood) {
      this.lastMood = m.mood;
      this.el.dataset.mood = moodInfo(m.mood).key;
      this.el.parentElement?.classList.toggle('gs-night', NIGHT.has(m.mood));
    }

    if (this.lantern(m.lantern, beat)) moved = true;

    // Your best distance here, 100 m ahead: one gold-white line.
    const bi = m.bestIn ?? null;
    if (!this.bestSaid && bi !== null && bi > 0 && bi <= BEST_IN_M) {
      this.bestSaid = true;
      this.onCallout(tr('hud.call.bestIn', { m: `${BEST_IN_M}${NBSP}m` }), 'best');
    }

    // A drafting spell is said once ("In a ghost's wake"); it may be said again after a spell has ended.
    const drafting = m.draft > 0;
    if (drafting !== this.drafting) {
      this.drafting = drafting;
      if (!drafting) this.draftSaid = false;
    }

    // Race position. A new rank must hold for a moment before it shows (ghosts bunched at the start swap places every
    // frame), then it ticks: a gain rolls the new place up in mint, a loss drops it in. At a run's start the place waits
    // for the field's count to settle, so its first numbers are the field's ("6th of 6").
    const field = m.place.of > 1;
    if (field && !this.placeReady) {
      if (this.ofFirstAt < 0 || m.place.of !== this.ofN) {
        if (this.ofFirstAt < 0) this.ofFirstAt = now;
        this.ofN = m.place.of;
        this.ofChangedAt = now;
      }
      this.placeReady = placeSettled(this.ofFirstAt, this.ofChangedAt, now);
    }
    const showPlace = field && this.placeReady;
    if (this.placeOn.set(showPlace)) moved = true;
    // (Round 12, q4: a duel's or a race's rider passing you is named, never said as the crash's, stepWord.)
    const ng = m.nextGhost;
    this.duelName = ng !== null && (ng.duel === true || (this.raceTo.name !== '' && ng.name === this.raceTo.name)) ? ng.name : '';
    if (showPlace) {
      const r = m.place.rank;
      if (r !== this.wantRank) {
        this.wantRank = r;
        this.wantAt = now;
      }
      // (Round 12, q1, Q3: in a run the place is calm, voice.ts placeSteps; the report counts how long it is out of date.)
      if (voice.on) {
        this.staleAt = this.lastRank < 0 || r === this.lastRank ? -1 : this.staleAt < 0 ? now : this.staleAt;
        if (voice.t >= 6000 && this.placeAt >= 0) {
          const dt = Math.min(100, now - this.placeAt);
          voice.place.ms += dt;
          if (this.staleAt >= 0) {
            voice.place.staleMs += dt;
            // (From 6 s, as the share: before then the place does not step by design, PLACE_FROM_MS.)
            voice.place.longestMs = Math.max(voice.place.longestMs, now - Math.max(this.staleAt, now - (voice.t - 6000)));
          }
        }
        this.placeAt = now;
      }
      const settled = voice.on ? placeSteps(this.lastRank, this.wantAt, this.staleAt, this.steppedAt, voice.t, now, this.wreckNowF) : rankSettled(this.lastRank, this.wantAt, now, this.rankNowF);
      if (settled && (r !== this.lastRank || m.place.of !== this.lastOf)) {
        const prev = this.lastRank;
        if (r !== prev) {
          this.steppedAt = now;
          this.staleAt = -1;
          if (voice.on) this.placeWhy(prev, r, now, m.place.of);
        }
        this.lastRank = r;
        this.lastOf = m.place.of;
        const num = String(r);
        this.rankNum.str(num);
        this.rankSuf.str(ordinal(r).slice(num.length));
        this.placeFirst.set(r === 1);
        this.of.str(tr('hud.place.of', { n: m.place.of }));
        moved = true;
        if (prev > 0 && r !== prev) {
          const animate = now - this.tickAt > TICK_GAP_MS;
          if (animate) this.tickAt = now;
          this.tick(prev - r, animate);
        }
      } else if (m.place.of !== this.lastOf && m.place.of >= this.lastRank) {
        // The field's size is not a bunched rank: 'of N' follows each track that comes ready at once.
        this.lastOf = m.place.of;
        this.of.str(tr('hud.place.of', { n: m.place.of }));
        moved = true;
      }
    }
    this.rankNowF = false;
    this.wreckNowF = false;
    // (Round 12, q1: a pass whose step never came was undone, or the place said it: dropped to the place.)
    if (this.passWhy && now - this.passWhy.at > PASS_WHY_MS) {
      if (voice.log) voice.dropped({ id: 'pass', words: this.passWhy.name || tr('hud.call.lead'), dest: DEST.place }, 'room');
      this.passWhy = null;
    }

    // The race pill: the rider it names while that rider is within 10 m, a race is on, or in the last 300 m, and for
    // 2 s after. A new target's name has to hold for a moment (a bunched pack swaps the nearest ghost), except a
    // race's rider, which shows at once.
    const g = m.nextGhost;
    const racing = this.raceTo.name !== '' && g !== null && g.name === this.raceTo.name;
    const duel = g !== null && (g.duel === true || racing);
    const wanted = m.clock >= PILL_SETTLE_S && pillWanted(g ? g.gap : null, duel, toLine);
    if (wanted) this.pillUntil = now + PILL_LINGER_MS;
    // (Round 12, q1: asked of the Voice, which holds it until the race arrives (run 1 at 20 s, run 2 at 6 s) and gives the
    // top to what outranks it: with its race line it is one thing of two, rank 62; alone, 35. Its rider is chosen as
    // before (director.ts out.rival): the Voice hides the pill, never the choice. A new rider is a new thing: the name
    // changes on the 1.5 s rule, Voice.change; as it comes up it brings its rider's name at once.)
    const appearing = !this.nextOn.on;
    const pa = this.asks.pill;
    if (g !== null) {
      pa.rank = racing ? RANK.pillLine : RANK.pill;
      pa.words = appearing || this.pw.nameShown === '' ? g.name : this.pw.nameShown;
    }
    const showPill = g !== null && (wanted || now < this.pillUntil) && voice.state(pa);
    if (this.nextOn.set(showPill)) moved = true;
    if (g && showPill) {
      // (Round 12, q2, the critics' recheck c1: a pill coming up names its rider at once, with its side and figure.)
      const p = this.pw;
      p.frame(g, now, appearing, duel, this.nextName.el.textContent === '');
      if (p.drawName) {
        if (this.nextName.str(shownName(g.name, g.kind))) moved = true;
        this.setKind(g.kind);
        if (this.nextFriend.set(g.kind === 'friend')) moved = true;
      }
      if (p.newUnit) {
        this.nextUnit.str(tr(p.secs ? 'hud.unit.sGap' : 'hud.unit.mGap'));
        moved = true;
      }
      // The gap beside a name is that ghost's own: while a new name settles, the shown one keeps its last gap.
      if (g.name === p.nameShown) {
        const side = p.side;
        if (p.newSide) {
          this.nextAhead.set(side > 0);
          this.nextBehind.set(side < 0);
          this.nextEven.set(side === 0);
          moved = true;
        }
        if (this.nextWord.str(tr(side === 0 ? 'hud.pill.even' : side > 0 ? 'hud.pill.ahead' : 'hud.pill.behind'))) moved = true;
        if (p.text !== null) {
          this.nextGap.str(p.text);
          if (p.text.length !== this.lastGapLen) {
            this.lastGapLen = p.text.length;
            moved = true;
          }
        }
      }
    }
    // The race to a line of light: how far it has to go, under the pill, in 10 m steps.
    const raceOn = racing && showPill && voice.state(this.asks.raceLine);
    if (this.raceLineOn.set(raceOn)) moved = true;
    if (raceOn) {
      const left = Math.max(0, this.raceTo.z - m.distance);
      const step = Math.max(10, Math.ceil(left / 10) * 10);
      // (Round 11, clear5: with its rider behind you, by the pill's own side, "Stay ahead for 240 m": "Beat Juno in 240 m"
      // with Juno behind you asked for what was done. Side by side keeps the words it had, and a race starting level
      // says "Stay ahead", as its card does: in reading 1 the line flipped three times in 1.5 s as the rider went from
      // "side by side" to "2 m ahead" and back.)
      const stay = this.pw.side < 0 || (this.pw.side === 0 && (this.raceFill < 0 || this.raceStay));
      if (beat && (step !== this.raceFill || stay !== this.raceStay)) {
        this.raceFill = step;
        this.raceStay = stay;
        this.raceLineT.str(stay ? tr('hud.pill.raceStay', { m: `${step}${NBSP}m` }) : tr('hud.pill.race', { name: g.kind === 'you' ? tr('say.yourBest') : callName(g.name, g.kind), m: `${step}${NBSP}m` }));
        this.raceBar.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - left / this.raceTo.from)).toFixed(3)})`;
      }
    }

    // The combo, once it is worth keeping (3 moves or 1,500 at stake), until it pays or is lost: the multiplier, what
    // it pays with its word, its clock, and "Don't fall" while a big one's clock runs out. A combo not yet worth
    // keeping shows nothing: its tricks speak on the callout line.
    const c = m.combo;
    const stake = Math.round(c.stake ?? c.pending * c.mult);
    // (Round 12, q1: the chip arrives with its tip, taught on the save, HudTeach.combo, not each run's: Q0's model took
    // the tip once a run, and no chip stood on runs 2 and 3. Asked of the Voice: rank 50 in the top.)
    // (Round 12, q1: while the combo's lesson stands the chip is part of it, at its rank: the lesson brings it, taught or
    // not, hints.ts askLesson.)
    const lessonUp = voice.on && voice.stands('lesson:combo');
    this.asks.combo.rank = lessonUp ? RANK.lesson : RANK.chip;
    this.chipWantF = chipWanted(c.active, this.comboOn.on && !this.comboPaidF.on, comboWorth(c.chain, stake), this.taught.combo, lessonUp);
    // (Round 12, q3: where the gate's row meets the chip, an upright phone's column of tags under it (m1's 320x568
    // Lanternfall: "+6,335" over the middle tag from the row's rise to 1.6 s out), the row hushes chips, archtags.ts:
    // the chip asks for nothing until the row goes, its combo held.)
    // (Round 12, q3: a live combo's chip that has stood, given way to a higher thing in the top (a pass line, a card), keeps
    // its clock in its place, its words out of sight, until it has the top again: gone and back it read as a combo lost,
    // both of m1's Q6c critics. No words: not a thing to the Voice or the count; its clock a box the tags keep off.)
    // (Round 12, q1: a combo paid: the chip leaves holding its figure, beside the places, so the trace never waits on the
    // top: DECISIONS 462, the critics' recheck n3.)
    const cf = chipFrame(this.chipF, this.chipStood, this.paidHold, this.asks.combo, this.chipWantF, c.active && comboWorth(c.chain, stake), now);
    const live = cf.live;
    const held = cf.held;
    const paid = cf.paid;
    if (this.comboHeldF.set(held)) moved = true;
    if (this.comboYieldF.set(cf.yields)) moved = true;
    const showCombo = live || paid || held;
    if (this.comboPaidF.set(paid)) {
      moved = true;
      if (paid) {
        this.comboBar.style.transform = 'scaleX(0)';
        this.lastTimer = 0;
      }
    }
    if (writePaid(this.comboPts, paid, this.paidHold.pts, this.paidSt)) moved = true;
    if (this.comboOn.set(showCombo)) {
      moved = true;
      if (showCombo && !reduced()) play(this.comboEl, [{ opacity: 0, transform: 'translateY(-6px) scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE_OUT });
      if (live) this.onComboIn();
      if (!showCombo) this.comboPace.set(false);
    }
    if (live) {
      if (this.comboPts.num(stake)) {
        moved = true;
        this.beat();
      }
      if (this.multX1.set(c.mult < 2)) moved = true;
      if (this.mult.str(tr('hud.combo.x', { x: c.mult }))) {
        if (c.mult > this.lastMult && this.lastMult > 0) {
          bump(this.multEl, 1.25, 280);
          this.beat();
        }
        this.lastMult = c.mult;
      }
      // The clock's fill is written on the page's beat and glides between beats on the compositor (a 60 ms
      // transition, style.css).
      const t = Math.max(0, Math.min(1, c.timer));
      if (beat && Math.abs(t - this.lastTimer) > 0.004) {
        this.lastTimer = t;
        this.comboBar.style.transform = `scaleX(${t.toFixed(3)})`;
      }
      this.comboLow.set(t < 0.25);
      // The fuse, in bands (never a rate per frame, so the CSS loop never jumps phase every frame).
      const fuse = c.fuse ?? 0;
      const fb = fuse <= 0 ? 0 : fuse < 0.5 ? 1 : fuse < 0.8 ? 2 : 3;
      if (String(fb) !== this.comboEl.dataset.fuse) {
        if ((fb >= 1) !== (this.comboEl.dataset.fuse !== '0')) moved = true;
        this.comboEl.dataset.fuse = String(fb);
      }
      this.comboPace.set(c.pace === true || this.comboPace.on);
      // Round 11 (teach1, T2): the combo's own lantern cell, once the lantern is on the HUD: the charge its moves sent.
      if (this.comboLan.set(this.lanOn.on)) moved = true;
      const ch = Math.max(0, Math.min(100, Math.round(c.charge ?? 0)));
      if (beat && ch !== this.comboCharge) {
        this.comboCharge = ch;
        this.comboLanFill.style.transform = `scaleY(${(ch / 100).toFixed(2)})`;
      }
    } else {
      // (Held, its clock runs on in its place.)
      if (held) {
        const t = Math.max(0, Math.min(1, c.timer));
        if (beat && Math.abs(t - this.lastTimer) > 0.004) {
          this.lastTimer = t;
          this.comboBar.style.transform = `scaleX(${t.toFixed(3)})`;
        }
      }
      this.comboCharge = -1;
      this.lastMult = 0;
      this.comboLow.set(false);
      if (this.comboEl.dataset.fuse !== '0') this.comboEl.dataset.fuse = '0';
      // Flow is per combo: with no combo up there is no chip to ring, and the next combo starts clean.
      if (this.flowOnF.on && !c.active) this.flowState('off');
    }

    // (Round 12, q2, decision 7: a cleared thing's name on the chip's line, chipSay.)
    // (Not under the reveal, which hides the chip: gs-reveal-on.)
    const burning = (live && this.comboEl.dataset.fuse !== '0') || this.el.parentElement?.classList.contains('gs-reveal-on') === true;
    // (Only on the live chip, the one the landing's points went into: the second recheck's k1, "+12,448" over "Jumped a
    // pine" at keys run 1 of the sitting was a figure banked before the jump. The name goes with the chip it was drawn
    // on: "Jumped a pine" stood under the next paid figure, "+395", after a crash. sayStep.)
    const want = this.sayWant;
    const act = sayStep(this.sayLine, want ? want.until : null, paid ? 'p' + this.paidHold.pts : live ? 'live' : '', burning, now);
    if (want && act !== null) {
      this.sayWant = null;
      if (act === 'draw') {
        this.comboSay.str(want.words);
        want.shown();
      } else want.missed();
    }
    if (this.comboSayF.set(this.sayLine.on)) moved = true;

    // Avalanche: the wall advances over the track in proportion to the gap, and the gap number rides in
    // the open track between the wall's front and the rider badge (transform only).
    const d = m.danger;
    // (Round 12, q1: the chase's instrument holds the top under a set piece's card and your fall (rank 79); closing under
    // DANGER_ASK_M it is the danger, right of way. Given way, its words go from sight (its tab's name and the gap in
    // metres, gs-av-hushed): its mirror and its bar stand, so the wall's closing still reads, and the chase's layout
    // never moves. The label and the meter set their own visibility, which a hidden unit did not reach: Q6's count saw
    // the words stand beside the card.)
    const close = d !== null && d.gap < DANGER_ASK_M;
    const da = this.asks.danger;
    da.rank = close ? RANK.danger : RANK.chase;
    da.right = close;
    const avSaid = d === null || voice.state(da);
    this.avHushed.set(!avSaid);
    const wasChased = this.dangerOn.on;
    if (this.dangerOn.set(d !== null)) {
      moved = true;
      if (d) this.say(tr('hud.danger.sr', { n: Math.round(d.gap) }));
      else if (wasChased) this.dangerOffAt = performance.now();
    }
    if (this.chased.set(d !== null)) this.el.parentElement?.classList.toggle('gs-chase-p', this.portrait && d !== null);
    if (d) {
      const gap = Math.max(0, Math.round(d.gap));
      if (gap !== this.lastDanger && (beat || this.lastDanger < 0)) {
        this.lastDanger = gap;
        const num = String(gap);
        if (this.dangerGap.str(num)) moved = true;
        let band = 0;
        while (band < DANGER_BANDS.length && gap < DANGER_BANDS[band]) band++;
        if (band !== this.lastBand) {
          this.lastBand = band;
          this.avEl.dataset.band = String(band);
          this.edgeOn.set(band >= EDGE_BAND);
        }
        this.placeWall(gap, num.length);
      }
      if (this.dangerUrgent.set(gap < DANGER_URGENT) && gap < DANGER_URGENT) this.say(tr('hud.danger.close'));
    } else {
      this.dangerUrgent.set(false);
      this.edgeOn.set(false);
      this.lastBand = -1;
      this.lastDanger = -1;
    }

    // Hush: in the air with nothing new, the callout line and the combo fade back (opacity only, never their layout),
    // so the jump against the sun is the picture. A new trick, a pass or a callout brings them back at once (beat).
    if (c.active && c.chain !== this.lastChain) {
      if (this.lastChain >= 0 && c.chain > this.lastChain) this.beat();
      this.lastChain = c.chain;
    } else if (!c.active) this.lastChain = -1;
    if (ride.air) {
      if (this.airAt < 0) this.airAt = now;
    } else this.airAt = -1;
    this.hush.set(this.airAt >= 0 && now - this.airAt > 250 && now - this.beatAt > HUSH_AFTER_MS);

    if (moved) this.onLayout();
  }

  /** The time, on the beat. In the DOM it is written as it changes. With the canvas drawing it, the canvas gets the
   *  text and the DOM is written only when its length changes (its box depends on that alone: the numerals are
   *  tabular) or a second has gone by (so a reader's figure is never more than a second old). Returns whether the
   *  layout may have moved. */
  private clockFigure(s: string, now: number): boolean {
    const fig = figures.clock;
    if (!this.canvasFigs) {
      fig.text = '';
      if (!this.clockT.str(s)) return false;
    } else {
      fig.text = s;
      if (s.length === this.figLen && now - this.figDomAt < 1000) return false;
      this.figDomAt = now;
      this.clockT.str(s);
    }
    const moved = s.length !== this.figLen;
    this.figLen = s.length;
    return moved;
  }

  /**
   * The wall's front sits in proportion between the hazard disc (DANGER_FAR or more) and the rider
   * badge (caught). The gap number rides centred in the open track while it fits there; closer in
   * it rides on the wall, just behind the front, so the front itself is never covered. Its width is
   * estimated from its font size (tabular digits), so nothing reads layout.
   */
  private placeWall(gap: number, digits: number): void {
    const near = 1 - Math.min(1, gap / DANGER_FAR);
    const front = Math.round(this.wallMin + near * (this.wallMax - this.wallMin));
    const cw = 6 + this.gapF * (0.58 * digits + 0.42);
    const open = this.badgeL - front;
    const cx = Math.round(open >= cw + 10 ? (front + this.badgeL) / 2 : Math.max(this.wallMin + cw / 2 + 2, front - 6 - cw / 2));
    if (front !== this.wallX) {
      this.wallX = front;
      this.wall.style.transform = `translate3d(${front - this.meterW}px, 0, 0)`;
    }
    if (cx !== this.gapX) {
      this.gapX = cx;
      this.dangerGapEl.style.transform = `translate3d(${cx}px, 0, 0) translateX(-50%)`;
    }
  }

  /**
   * A place change of `delta` places (positive: gained). The arrow and the count stand after the numeral for a moment,
   * where "of 7" was (a second change while they show adds to the count). A gained place punches the numeral up and
   * holds it mint for a moment before it snaps back (white, or gold-white in first); a lost place drops the new numeral
   * in from above. Transform and opacity only: the colour snaps, it is never animated.
   */
  private tick(delta: number, animate: boolean): void {
    const gain = delta > 0;
    const live = this.placeUp.on || this.placeDown.on;
    this.deltaSum = live && (this.deltaSum > 0) === gain ? this.deltaSum + delta : delta;
    this.placeDelta.str(String(Math.abs(this.deltaSum)));
    this.placeUp.set(gain);
    this.placeDown.set(!gain);
    window.clearTimeout(this.deltaTimer);
    this.deltaTimer = window.setTimeout(() => {
      this.deltaSum = 0;
      this.placeUp.set(false);
      this.placeDown.set(false);
    }, DELTA_MS);
    if (!animate) return;
    play(this.placeDeltaEl, [{ opacity: 0, transform: `translateY(${gain ? 0.4 : -0.4}em)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
    if (!gain) {
      play(
        this.rankEl,
        [
          { transform: 'translateY(-0.6em)', opacity: 0.5 },
          { transform: 'translateY(0.08em)', opacity: 1, offset: 0.6 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, easing: 'ease-out' },
      );
      return;
    }
    // It never starts fully transparent: in a bunched field the place can change every few frames, and a restart from
    // zero left the block reading " of 6" for as long as the field stayed bunched.
    play(this.rankEl, [{ transform: 'scale(0.86)', opacity: 0.7 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    const el = this.rankEl;
    el.classList.remove('is-gain');
    window.clearTimeout(this.gainTimer);
    this.gainTimer = window.setTimeout(() => {
      el.classList.add('is-gain');
      this.gainTimer = window.setTimeout(() => el.classList.remove('is-gain'), GAIN_MS);
    }, GAIN_DELAY_MS);
  }
}

/** Round 8: the lantern's charm signals (charmsignals.ts SIG) and the class each puts on it (style.css). */
const LAN_SIG: ReadonlyArray<readonly [number, string]> = [
  [1, 'is-noward'],
  [2, 'is-halves'],
  [4, 'is-step'],
  [8, 'is-owed'],
  [16, 'is-feather'],
  [32, 'is-ember'],
  [64, 'is-lean'],
];

/**
 * The avalanche meter's scale: the wall's fill runs in proportion from the hazard disc (a gap this
 * large or more) to the rider badge (caught), so the bar reads without the number. It starts 45 m back.
 */
const DANGER_FAR = 64;
/** Under this gap the meter throbs and the mirror's rim pulses in a dark hazard tone. */
const DANGER_URGENT = 25;
/**
 * Urgency bands for the avalanche unit: the mirror's ring and the wall's icy front pulse faster and
 * glow brighter in each band down (style.css maps data-band to the beat), so 41 m and 15 m look
 * different without reading the digits. From band 4 the rim turns dark, and in band 5 the bottom edge
 * of the screen darkens a little as well.
 */
const DANGER_BANDS = [60, 44, 32, DANGER_URGENT, 12];
const EDGE_BAND = 5;

// (Round 10, the load2 lane: pushBox and pushRect are in rects.ts, so the title measures its panels without this file in
// the first script. They are exported from here as before.)
export { pushBox, pushRect };
