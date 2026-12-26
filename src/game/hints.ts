import type { HintKind } from '../ui/contract';
import { RANK, type Ask, type Voice } from './voice';
import { doneTailMs } from '../ui/timing';

const ASKS = new Map<HintKind, Ask>();

/** Round 12 (q1): the lesson done and still in sight (app.ts updateHints): one ticked done while it was said (`wasSaid`)
 *  keeps the low place for its check and the boost's cost (doneTailMs); the tail ends when a lesson is said again
 *  (`said`) or its time is up. */
export function lessonTail(tail: { k: HintKind; until: number } | null, done: HintKind | undefined, wasSaid: HintKind | null, said: HintKind | null, now: number): { k: HintKind; until: number } | null {
  if (done && wasSaid === done) tail = { k: done, until: now + doneTailMs(done) };
  if (tail && (said !== null || now >= tail.until)) tail = null;
  return tail;
}

/** Round 12 (q1): a lesson to the Voice (game/voice.ts): the low place, rank 85, one Ask a kind. The gate's lesson is its
 *  row's caption: under the row while it stands (one choice and its words), alone in the low when it does not. The jump's
 *  is said at a lip, which will not wait: right of way. */
export function lessonAsk(k: HintKind): Ask {
  let a = ASKS.get(k);
  if (!a) {
    a = { id: `lesson:${k}`, place: 'low', rank: RANK.lesson, words: k, under: k === 'charm' ? 'row' : undefined, right: k === 'pop' ? true : undefined };
    ASKS.set(k, a);
  }
  return a;
}

/**
 * Round 12 (q1): the coach's lesson asks the Voice `v` for the low place: true while it stands. Refused inside the 1.5 s,
 * it holds back new things under it until it goes up (Voice.reserve; Q0: a lesson known to be coming keeps the budget,
 * so it never waits behind a landing's name). The combo's lesson brings its chip (DECISIONS 462): the chip stands under it,
 * part of it, taught or not (hud.ts chipWanted). (The critics' recheck, n1: the lesson waited for the chip and the chip
 * for the lesson, and with hints on only the first combo's card taught the combo.)
 */
export function askLesson(v: Voice, k: HintKind): boolean {
  // (One a first run leaves unsaid keeps nothing back for itself.)
  if (v.held(lessonAsk(k))) return false;
  if (v.state(lessonAsk(k))) return true;
  if (v.on && v.t - v.lastNew < v.newsMs(RANK.lesson)) v.reserve(RANK.lesson);
  return false;
}

// Teach-move lessons: which one the HUD shows this frame, and for how long, as players reach each verb.
// The app feeds the frame's state and the save's lifetime counts (h); the coach keeps the per-run
// state (what is up, for how long, how often each has shown) and says when the shown lesson changes.
//
// Round 10 (D1): one lesson at a time, each at the moment the course asks for it, gated by the run it belongs to
// (notes/r10-sketch.md 4):
//   run 1   steer at the gate; "Hold to crouch" on the first straight; "Release to jump" from a second before a lip
//           while the button is held. Nothing else is taught on a first ride.
//   run 2   the boost, once a lantern is lit, on the snow and out of a set piece.
//   run 3   the landing, a beat before touchdown on a long flight.
//   run 4+  one new lesson a run at most, in this order: the drift on a bend, a spin and a flip on long flights,
//           riding behind a ghost.
// A lesson goes once the player has done it (the save's lesson counts), or when its time is up. It never repeats in
// a burst: a lesson that has gone waits REST_S before it may come back, and any lesson waits GAP_S after another.
// Each has a few showings a run, and one shown in RETIRE_RUNS runs and never taken up is not shown again (the
// landing, a timing aid, has RETIRE_RING_RUNS). The run 1 lessons keep asking on later runs until learned or retired.
// Kinds keep their save keys: the jump is 'pop', the boost 'dash', the landing 'stomp'.
//
// Round 11 (teach1, T3: DECISIONS 435, notes/r11-teach0.md 7): the first-time tips join the lessons in the one lane,
// one at a time, under the same rests and gaps. Each waits for a quiet moment (on the snow, out of a set piece, no
// danger, set piece or first-time card in the card slot, the avalanche not chasing, and for the boost no rider within
// 10 m) and is dropped when its moment passes:
//   the boost   moves to the first quiet lit cell once run 1's three lessons are done or spent (else run 2's first);
//   the gate    "Ride through a charm" as a run's first charm gate comes up, from run 2;
//   the wake    "Stay in their wake" the first time in a ghost's wake, from run 2 (it left the run 4 lessons);
//   the line    the lamplit line's first lamp, and the ghosts' gift's first light (the mech1 lane's moments and words).
// Each is up TIP_UP_S, twice a run, three runs at most (TIP_RETIRE_RUNS), and done once its act is done (a boost, a
// charm taken, a wake held) or, for the line and the gift, once read.
//
// Pure: no DOM, render or audio imports.

/** A lesson stays up at least this long (s) against an ordinary change of mind. */
export const HINT_HOLD_S = 1.2;
/** A lesson that has gone waits this long (s) before it may show again, and any lesson waits GAP_S after another
 *  went: today's stomp cue had shown six times in 6 s. */
export const REST_S = 6;
export const GAP_S = 1.2;
/** Round 11 (clear5): the boost's done pill stays up this long (s): its ticked instruction, then its cost (hint.ts DONE_MS
 *  and BOOST_DONE_MS, and its fade). No lesson starts until it has gone. */
export const BOOST_DONE_S = 2.7;
/** The steer lesson: this long (s) on screen at a showing, and at most this many showings a run. After the first it
 *  shows only to a rider who is astray (off the corridor) and has still never steered. */
export const STEER_UP_S = 8;
export const STEER_SHOWS = 3;
/** ...and once it has gone it stays gone this long (s), so a rider sat in the bank does not see it blink. */
export const STEER_REST_S = 20;
/** Round 11 (clear3, item 8): a run opens with the lens flying in from the title's shot, the rider a speck under it,
 *  and "Steer" was up over the speck. No lesson comes up until the lens has first come within LENS_NEAR_M of the
 *  rider (camera.ts riderGapNow), or LENS_WAIT_S into the run if it never does. */
export const LENS_NEAR_M = 10;
export const LENS_WAIT_S = 2.5;
/** The crouch: asked for once the steer lesson has gone, on a straight with no lip close; up CROUCH_UP_S, twice a run
 *  (the second on the next straight). Held this long (s) on the snow, out of a drift, it is learned. */
export const CROUCH_AFTER_S = 2;
export const CROUCH_UP_S = 6;
export const CROUCH_SHOWS = 2;
export const CROUCH_HELD_S = 0.4;
/** ...and a crouch is not asked for with a lip closer than this (s): there is no time to hold before it. */
export const CROUCH_LIP_S = 2.5;
/** The jump: "Release to jump" from this long (s) before a lip while the button is held, at most this many lips a
 *  run. Never held near a lip, the crouch is asked for once more, at that lip (from LIP_REMIND_S out). */
export const JUMP_LIP_S = 1.1;
export const JUMP_AIR_TICKS = 12;
/** A hop off the snow this short (s) is still riding on it: rollers lift the sled for a frame or two. */
export const HOP_S = 0.12;
export const LIP_SHOWS = 3;
export const LIP_REMIND_S = 2.3;
/** The boost: up this long (s), twice a run. */
export const BOOST_UP_S = 6;
export const BOOST_SHOWS = 2;
/** Round 11 (clear3): on run 1 the boost's tip waits for this many cells lit, so the tip never spends the only save. */
export const BOOST_CELLS_RUN1 = 2;
/** Round 12 (q3): the boost's tip starts only after this long (s) with nothing between it and its moment: a beat in which
 *  a fall or a save still stops it (m1's sheet: "Tap here to boost" up 0.2 s before a crash's save took a cell, read as
 *  the tap's doing). (DECISIONS 530: 1 s until 26 December 2026: a ride half in the air had one such second a race.) */
export const BOOST_SETTLE_S = 0.3;
/** Round 12 (q3): and never within this long (s) after a fall or a save. */
export const BOOST_CALM_S = 3;
/** The landing: from this long (s) before touchdown, on a flight of at least FLIGHT_S all told, three times a run. */
export const LAND_CUE_S = 0.9;
export const FLIGHT_S = 1.2;
export const LAND_SHOWS = 3;
/** The run 4 lessons: each up this long (s) on the snow (the air lessons until touchdown), twice a run. */
export const LATE_UP_S = 6;
export const LATE_SHOWS = 2;
/** The drift waits this long (s) into a run. The draft waits DRAFT_AFTER_S. */
export const DRIFT_AFTER_S = 6;
export const DRAFT_AFTER_S = 20;
/** A spin or a flip needs this long (s) still to fall to be tried. */
export const SPIN_TTL_S = 0.9;
/** A lesson shown in this many runs and never taken up is not shown again. The landing is a timing aid more than a
 *  lesson, so it has longer. */
export const RETIRE_RUNS = 2;
export const RETIRE_RING_RUNS = 4;
/** Round 11: a first-time tip (the boost, the gate, the wake, the line, the gift) is up this long (s), twice a run, in
 *  three runs at most. */
export const TIP_UP_S = 6;
/** Round 11 (first2): the combo's tip starts only with this share of its clock still to run. */
export const COMBO_TIP_CLOCK = 0.6;
/** Round 11 (clear3): on run 1, and this long (s) after its three lessons are done, when the lantern comes onto the HUD:
 *  with both at one landing, the tip came up beside the lantern, a combo, a pass, a landing's line and a race pill, all
 *  in 0.2 s. */
export const COMBO_AFTER_S = 3;
export const TIP_SHOWS = 2;
export const TIP_RETIRE_RUNS = 3;
/** The tips. */
/** Round 11 (clear5): a sled this long (s) off the course is told the way back; once back, it may be told again after
 *  BACK_REST_S. */
export const OFF_RUN_S = 1;
export const BACK_REST_S = 4;
export const TIPS: readonly HintKind[] = ['dash', 'charm', 'wall', 'tracks', 'draft', 'line', 'lineMissed', 'gift', 'combo', 'lights'];
/** The gate's tip shows from this far out (m, about 2 s at speed), and not once it is this close. */
export const GATE_TIP_M = 60;
export const GATE_LATE_M = 12;
/** (22 December 2026, DECISIONS 504) A lit wall's tip: from this far out (m) until this far along it. */
export const WALL_TIP_M = 85;
export const WALL_TIP_PAST_M = 25;
/** (DECISIONS 527) The tracks' tip: once the sled has been this long (s) on open snow with a track in reach, this far (s)
 *  into a run (on run 1, once the first twenty seconds have had their two lessons); held in a track this long, it is done. */
export const TRACKS_OFF_S = 1.5;
export const TRACKS_AFTER_S = 6;
export const TRACKS_AFTER_RUN1_S = 20;
export const TRACKS_HELD_S = 1;
/** On a big wall, the jump's lesson from this far up it (0 to 1). */
export const WALL_JUMP_AT = 0.5;
/** No lesson from this long (s) before the finish line. */
export const LINE_QUIET_S = 5;
/** Round 12 (q2, the critics' second recheck d6): from this far out (m), a gate whose tip may still show keeps the boost's
 *  tip from starting: up, the boost's would stand into the gate's second, which it took (575 m, no start hold). */
export const GATE_SOON_M = 2 * GATE_TIP_M;
/** The wake's tip is done once the rider has stayed in a wake this long (s) with it up. It waits this long (s) into a
 *  run: at the start the field rides together, in one another's wakes, under the mood's reveal, a race card and the
 *  run's first gate (at 110 m; Lanternfall's stands at 575 m from a save's run 2, well past the ten seconds). */
export const WAKE_HOLD_S = 1.5;
export const WAKE_AFTER_S = 10;
/** A line's or a gift's tip may come this long (s) after its moment; read this long (s), it is done. */
export const MOMENT_TIP_S = 6;
export const TIP_READ_S = 2;
/** Round 11 (T3, "a set piece"): a set piece asking for a move not yet learned shows that move's lesson while it runs,
 *  on any run, this many times a run at most; a landing's cue there comes on a flight this short (s) as well. */
export const PIECE_SHOWS = 3;
export const PIECE_FLIGHT_S = 0.5;
/** The run (0-based, the save's runs before it) each lesson belongs to. (Round 11: the boost from run 1, at its first
 *  quiet lit cell; the gate and the wake from run 2.) */
export const LESSON_RUN: Readonly<Partial<Record<HintKind, number>>> = { steer: 0, crouch: 0, pop: 0, dash: 0, stomp: 2, drift: 3, spin: 3, flip: 3, draft: 1, charm: 1, wall: 0, tracks: 0, line: 0, lineMissed: 0, gift: 0, combo: 0, lights: 0 };
/** From run 4, one of these a run, in this order. (Round 11: the wake left for run 2's tip.) */
export const LATE: readonly HintKind[] = ['drift', 'spin', 'flip'];
/** Times the player must do each to have learned it (the save's lesson counts). */
const LEARN: Readonly<Partial<Record<HintKind, number>>> = { steer: 1, crouch: 1, pop: 1, dash: 1, stomp: 2, drift: 1, spin: 1, flip: 1, draft: 1, charm: 1, wall: 2, tracks: 1, line: 1, lineMissed: 1, gift: 1, combo: 1, lights: 1 };

/** The lifetime lesson counts (save.hints). */
export type HintCounts = Partial<Record<HintKind, number>>;

export interface HintFrame {
  /** Real seconds this frame. */
  dt: number;
  /** Seconds since the run started (the coach's own clock: hintTimer). */
  timer: number;
  /** Round 11 (clear3): the lens is within LENS_NEAR_M of the rider (undefined: not known, read as near). */
  lensNear?: boolean;
  steered: boolean;
  grounded: boolean;
  drifting: boolean;
  /** The action is held. */
  action: boolean;
  drafting: boolean;
  airTicks: number;
  /** Predicted seconds to touchdown (Infinity on the ground or unknown). */
  ttl: number;
  /** Runs played (0 on a first run). */
  runs: number;
  /** How far down the run, metres. */
  z: number;
  /** A kicker's lip is ahead on the line, within reach. */
  kickerAhead: boolean;
  /** Seconds to that lip at this speed (Infinity with none in reach). */
  lipIn?: number;
  /** The course's line runs straight ahead: a crouch pays here. */
  straight?: boolean;
  /** The course's line bends ahead: a drift's place. */
  bend?: boolean;
  /** The button was held through a kicker's lip: teach the release on the next approach. */
  heldLip: boolean;
  /** A ghost is 2 to 25 m ahead (a slipstream to try). */
  draftTarget: boolean;
  /** The avalanche owns the lower screen. */
  chased: boolean;
  /** Rolling through a wipeout: airborne or not, there is nothing to teach until you are back up. */
  tumbling?: boolean;
  /** A whole lantern is lit (a boost to spend), and the run has boosted at least once. */
  lit?: boolean;
  /** Round 11 (clear3): whole cells of the lantern lit (undefined: not known, read as enough). */
  cells?: number;
  /** A power taken from a ghost waits in the lantern (core.ts CAUGHT): a boost fires it. */
  power?: boolean;
  dashed?: boolean;
  /** Round 12 (q3): the run's saves so far (the sim's stats.wards, read only): a rise is a save, whatever it cost. */
  wards?: number;
  /** A set piece is being ridden: no boost lesson over it. */
  setPiece?: boolean;
  /** Off the corridor: in the bank or against the edge. A rider there who has never steered needs telling. */
  astray?: boolean;
  /** Round 11 (clear5): seconds the sled has been off the course, past its edge and slow (app.ts offRunFor; 0 on it). */
  offRun?: number;
  /** A grab is held (kept for the app's frame; no lesson reads it now). */
  grabbing?: boolean;
  /** Round 11: a rider within 10 m (the race pill up for nearness): no boost tip over a race. */
  near?: boolean;
  /** Round 11: the card slot holds a danger, a set piece or a first-time card, or one has only just gone (ui tipQuiet). */
  busy?: boolean;
  /** Round 11: metres to the next charm gate not yet ridden (Infinity with none). */
  gateIn?: number;
  /** In a ghost's track; and seconds on open snow with one in reach (app.ts offTracksFor). */
  onTracks?: boolean;
  offTracks?: number;
  /** Metres to the next lit wall (core.ts), or along it (under 0); Infinity with none. */
  wallIn?: number;
  /** Round 11 (first2): the run's start is held for its first gate (app.ts liftStart): the gate's is the only tip. */
  gateFirst?: boolean;
  /** Round 11: a combo worth keeping is running (three moves or more): its tip, "Keep jumping for combos". */
  combo?: boolean;
  /** Round 11 (first2): the share of the running combo's clock still to run (0 to 1): its tip starts only with time on it,
   *  so it is never up 0.3 s before the combo pays. */
  comboClock?: number;
  /** Round 11 (first2): a race to the banner is on: the wake's tip waits. */
  racing?: boolean;
  /** Seconds to the finish line at this speed (Infinity: far off): nothing is taught in the last of it. */
  lineSoon?: number;
  /** How far up a big wall the sled is riding (0 at its foot to 1 at its rim); null off one. */
  upWall?: number | null;
  /** Round 11 (clear4): you lead the race (1st): the wake's tip waits. "Stay in their wake" while 1st read as an order to
   *  drop back. */
  leading?: boolean;
  /** Round 11 (first2): a combo paid this frame (the sim's comboBank): the combo's tip goes with its check. */
  comboPaid?: boolean;
  /** The run says one thing at a time and no points (voice.ts Voice.brief). */
  brief?: boolean;
  /** Round 11 (first2): the lantern's first card has been seen ("Lantern lit / Gold lights fill it"; teach.ts firstMet),
   *  or the save is past it. False: the boost's tip waits, so it never asks to spend a cell before the card says what
   *  fills one. */
  litCard?: boolean;
  /** Round 11: the lesson the set piece being ridden (or a second away) asks for, when it needs a move: the drift on a
   *  slide, the landing on steps, a spin for a trick to land. */
  piece?: HintKind | null;
  /** Round 11: seconds since this run met the save's first lamplit line, and its first gift (Infinity: not met). */
  lineSince?: number;
  giftSince?: number;
  /** Round 11: seconds since this run met a lamplit line after the save's first was put out or passed (mech1's
   *  "lineMissed" tip; Infinity: not met). */
  missSince?: number;
  /** Round 11 (clear4): seconds since a gold light was last taken with the lantern on the HUD, while the save has not read
   *  the lights' tip (Infinity: none). */
  lightsSince?: number;
  /** Round 11 (clear4): a race card has just gone up on the card slot: no tip starts under it. */
  raceCard?: boolean;
  /** Round 12 (q1): whether the Voice has room for this lesson now (the low place, the budget, the 1.5 s rule); asked
   *  every frame a lesson waits to come up (game/voice.ts). Undefined: room always. */
  may?: (k: HintKind) => boolean;
}

export interface HintStep {
  /** The lesson to show, when it changed this frame (null hides it); undefined: no change. */
  show?: HintKind | null;
  /** Lessons the frame taught by doing (the app counts them into save.hints). */
  learned: HintKind[];
  /** A lesson shown for the first time this run (the app counts the run into save.hintsSeen). */
  seen?: HintKind;
  /** The lesson that was up went because the player did it (its check flashes as it goes). */
  done?: HintKind;
}

export class HintCoach {
  shown: HintKind | null = null;
  private hold = 0;
  private up = 0;
  /** Showings of each lesson this run. */
  private shows = new Map<HintKind, number>();
  /** Seconds since each lesson last went this run, and since any did. */
  private since = new Map<HintKind, number>();
  /** Round 12 (q1): seconds this run each tip was wanted and the Voice refused it: its moment's window does not run
   *  meanwhile (the lights' tip met its 6 s behind landing lines). */
  private refused = new Map<HintKind, number>();
  /** Round 12 (q1): each moment tip's since-clock last frame: run back, it is a new moment, and its refused time starts at
   *  nought (the critics' recheck n7, n22: time refused at one gold light stretched the next one's window). */
  private momentAt = new Map<HintKind, number>();
  private sinceAny = Infinity;
  /** The steer lesson's own clock since it went (its STEER_REST_S). */
  private sinceSteer = Infinity;
  /** The lessons shown this run (each counts the run once). */
  private seenRun = new Set<HintKind>();
  /** Seconds the button has been held on the snow, out of a drift (the crouch). */
  private heldFor = 0;
  /** The crouch asked for again at a lip this run. */
  private lipReminded = false;
  /** Lips the jump lesson has stood at this run. */
  private lips = 0;
  /** A lip was within reach last frame (a new approach counts a new lip). */
  private lipNear = false;
  /** From run 4: the one new lesson this run, once one has shown. */
  private late: HintKind | null = null;
  /** Seconds the sled has been off the snow (0 on it). */
  private air = 0;
  /** Round 11: seconds in a ghost's wake without a break (the wake's tip is done once it is held). */
  private wakeFor = 0;
  private trackFor = 0;
  /** Round 11 (clear3): the lens has come to the rider this run (LENS_NEAR_M); kept once it has. */
  private lensIn = false;
  /** Round 11 (clear3): seconds since run 1's three lessons were done (COMBO_AFTER_S). */
  private doneFor = 0;
  /** Round 12 (q3): seconds since a fall or a save (a tumble, a ward, or a cell gone with no boost), and the cells and
   *  wards last frame. */
  private calm = Infinity;
  private lastCells: number | undefined = undefined;
  private lastWards: number | undefined = undefined;
  /** Round 12 (q3): seconds the boost's tip has had its moment, not yet up (BOOST_SETTLE_S). */
  private boostFor = 0;

  /** A new run: nothing up, the per-run caps start over. */
  reset(): void {
    this.calm = Infinity;
    this.lastCells = undefined;
    this.lastWards = undefined;
    this.boostFor = 0;
    this.wakeFor = 0;
    this.trackFor = 0;
    this.lensIn = false;
    this.doneFor = 0;
    this.shown = null;
    this.hold = 0;
    this.up = 0;
    this.shows.clear();
    this.since.clear();
    this.refused.clear();
    this.momentAt.clear();
    this.sinceAny = Infinity;
    this.sinceSteer = Infinity;
    this.seenRun.clear();
    this.heldFor = 0;
    this.lipReminded = false;
    this.lips = 0;
    this.lipNear = false;
    this.late = null;
    this.air = 0;
  }

  /** The shown lesson was learned (its count went up): it goes at once. */
  drop(): void {
    if (this.shown) this.gone(this.shown);
    this.shown = null;
    this.hold = 0;
    this.up = 0;
  }

  private gone(k: HintKind): void {
    this.since.set(k, 0);
    this.sinceAny = 0;
    if (k === 'steer') this.sinceSteer = 0;
  }

  /** What this frame wants on screen. */
  want(f: HintFrame, h: HintCounts, seen: HintCounts = {}): { want: HintKind | null; learned: HintKind[] } {
    const learned: HintKind[] = [];
    const n = (k: HintKind): number => h[k] ?? 0;
    // (On the snow, or in a hop over a roller too short to be a flight: a crouch held over a bump is still held.)
    const snow = f.grounded || this.air <= HOP_S;
    const known = (k: HintKind): boolean => n(k) >= (LEARN[k] ?? 1);
    // Shown in enough earlier runs and never taken up: retired (this run's own showing is not counted).
    const gone = (k: HintKind): boolean => (seen[k] ?? 0) - (this.seenRun.has(k) ? 1 : 0) >= (k === 'stomp' ? RETIRE_RING_RUNS : TIPS.includes(k) ? TIP_RETIRE_RUNS : RETIRE_RUNS);
    const shows = (k: HintKind): number => this.shows.get(k) ?? 0;
    const up = (k: HintKind): boolean => this.shown === k;
    // May show now: its run has come, it is not learned or retired, and it is not resting.
    // (One message at a time, DECISIONS 511: a run that says no points teaches none, nor the lamplit line's name.)
    const open = (k: HintKind): boolean => !(f.brief === true && (k === 'combo' || k === 'line' || k === 'lineMissed')) && f.runs >= (LESSON_RUN[k] ?? 0) && !known(k) && !gone(k) && (up(k) || ((this.since.get(k) ?? Infinity) >= REST_S && this.sinceAny >= GAP_S));
    const lip = f.lipIn ?? (f.kickerAhead ? JUMP_LIP_S : Infinity);
    let want: HintKind | null = null;

    // Steer: at once, for its time; back only to a rider off the corridor who has still never steered.
    const steerLeft = up('steer') ? this.upFor('steer') < STEER_UP_S : shows('steer') < STEER_SHOWS;
    const steerNeed = up('steer') || (shows('steer') === 0 && !gone('steer')) || (f.astray === true && this.sinceSteer >= STEER_REST_S);
    if (!known('steer') && steerLeft && steerNeed && lip > LIP_REMIND_S) want = 'steer';
    if (f.steered && !known('steer')) {
      learned.push('steer');
      want = null;
    }
    const steerDone = known('steer') || learned.includes('steer') || (shows('steer') > 0 && !up('steer'));

    // Round 11 (clear5): off the course, the way back. A save at the edge carries the sled on across the slope, up the bank
    // and into the trees, and seven riders went by with nothing said. From OFF_RUN_S off it until it is back on, with the
    // steer lesson's keys; again after BACK_REST_S. Never learned or retired: it is the moment's.
    const off = f.offRun ?? 0;
    if (!want && steerDone && (up('back') ? off > 0 : off >= OFF_RUN_S && (this.since.get('back') ?? Infinity) >= BACK_REST_S)) want = 'back';

    // Crouch: held on the snow, out of a drift, for CROUCH_HELD_S.
    this.heldFor = f.action && snow && !f.drifting ? this.heldFor + f.dt : 0;
    if (this.heldFor >= CROUCH_HELD_S && !known('crouch')) learned.push('crouch');
    const crouchKnown = known('crouch') || learned.includes('crouch');

    // The jump: while held, a lip a second away.
    const lipNow = snow && lip <= LIP_REMIND_S;
    if (lipNow && !this.lipNear && !up('pop')) this.lips++;
    this.lipNear = lipNow;
    const jumpOpen = (!known('pop') || f.heldLip) && (up('pop') || this.lips <= LIP_SHOWS);
    if (!want && jumpOpen && snow && f.action && lip <= JUMP_LIP_S && (up('pop') || this.sinceAny >= 0.3)) want = 'pop';
    // (It stays up off the lip for JUMP_AIR_TICKS: a release just after rolling off still pops, and the app's count of
    // that pop is what says the jump was done.)
    if (!want && up('pop') && !f.grounded && f.airTicks <= JUMP_AIR_TICKS) want = 'pop';
    // ...never held as a lip comes: hold first, once a run, at that lip.
    if (!want && !known('pop') && !gone('crouch') && snow && !f.action && lip <= LIP_REMIND_S && lip > 0.6 && (up('crouch') || (!this.lipReminded && (crouchKnown || shows('crouch') > 0) && this.sinceAny >= GAP_S))) want = 'crouch';
    // ...else on a straight with no lip close, once the steer lesson is over.
    const crouchLeft = up('crouch') ? this.upFor('crouch') < CROUCH_UP_S : shows('crouch') < CROUCH_SHOWS;
    // (23 December 2026: a power just caught is the next thing to learn, before the crouch away from a lip: a first run held
    // an avalanche to its line with nothing said. It is caught at a ghost's back, so a rider near does not hold the
    // boost's tip up either.)
    const spare = f.runs >= 1 || f.cells === undefined || f.cells >= BOOST_CELLS_RUN1;
    const fire = f.power === true && f.lit === true && spare && open('dash') && (up('dash') ? this.upFor('dash') < BOOST_UP_S : shows('dash') === 0) && !known('dash');
    if (!want && !crouchKnown && !(fire && !up('crouch')) && open('crouch') && crouchLeft && steerDone && f.timer >= CROUCH_AFTER_S && snow && !f.drifting && (up('crouch') || (f.straight !== false && lip > CROUCH_LIP_S))) want = 'crouch';
    if (want === 'crouch' && crouchKnown && lip > LIP_REMIND_S) want = null;

    // Round 11: a tip waits for a quiet moment: on the snow, out of a set piece and of a busy card slot, and (for the
    // boost and the line) no rider within 10 m. The gate's tip stands with the field near (a run's first gate comes
    // 110 m from the start, the pack still together; Lanternfall's, from a save's run 2, at 575 m, the field spread);
    // the wake's and the gift's moments are a ghost close by.
    // (A lamplit line's own tips stand with its own card and chip in the slot, and with riders near: the line is its own
    // moment, a couple of seconds long.)
    const own = (k: HintKind): boolean => k === 'line' || k === 'lineMissed';
    // (Round 11, first2: while a run's start is held for its first gate, that gate's tip is the only one: a combo's tip
    // and a race card beside the arches made run 2's first seconds the crowded ones.)
    // (Round 11, clear4: nor does one start under a race card just up: the race card, two passes, the place, the lantern
    // and the combo's tip came in 1.3 s at 15 to 17 s of run 1.)
    // (And, up, the boost's stands through a hop: it can be pressed in the air.)
    const quiet = (k: HintKind): boolean => (snow || (k === 'dash' && up(k))) && !f.drifting && !f.setPiece && (own(k) || !f.busy) && (up(k) || !(f.near && k === 'dash' && f.power !== true && f.runs < 1)) && (up(k) || f.raceCard !== true) && !(f.gateFirst === true && k !== 'charm');
    // Run 1's three lessons done, or spent for the run (none of them can show again): the boost may come.
    const firstDone =
      f.runs >= 1 ||
      ((known('steer') || learned.includes('steer') || shows('steer') >= STEER_SHOWS || (shows('steer') > 0 && !up('steer'))) &&
        (crouchKnown || shows('crouch') >= CROUCH_SHOWS) &&
        (known('pop') || this.lips > LIP_SHOWS));
    this.doneFor = firstDone ? this.doneFor + f.dt : 0;

    // The gate (from run 2): "Ride through a charm" as the run's next gate comes up, until it is ridden.
    // (Round 12, q2, the critics' second recheck d6: before the boost's, so the boost's never takes the gate's second; and,
    // up, it stands whatever the moment does: a hop, a card or a rider by in its last metres took it with no check, e2.)
    const gateIn = f.gateIn ?? Infinity;
    const gateLeft = up('charm') ? this.upFor('charm') < TIP_UP_S && gateIn <= GATE_TIP_M : shows('charm') < TIP_SHOWS && gateIn <= GATE_TIP_M && gateIn > GATE_LATE_M;
    if (!want && open('charm') && gateLeft && (up('charm') || quiet('charm'))) want = 'charm';
    // (A gate whose tip may still show, coming up: GATE_SOON_M.)
    const gateSoon = open('charm') && !up('charm') && shows('charm') < TIP_SHOWS && gateIn <= GATE_SOON_M && gateIn > GATE_LATE_M;

    // The wall (22 December 2026): the signature move, as a lit wall comes up, from run 1 once its lessons are done. Up, it
    // stands until the wall is ridden (the app counts it) or behind.
    const wallIn = f.wallIn ?? Infinity;
    const wallNow = wallIn <= WALL_TIP_M && wallIn > -WALL_TIP_PAST_M;
    if (!want && open('wall') && firstDone && wallNow && (up('wall') || (shows('wall') < LIP_SHOWS && wallIn > 20 && quiet('wall')))) want = 'wall';

    // The tracks (DECISIONS 527): "Tracks are faster" to a rider on open snow beside one: the snow shows where they run, and
    // nothing said why to ride there. Held in one with it up, it is done.
    this.trackFor = f.onTracks === true ? this.trackFor + f.dt : 0;
    if (up('tracks') && this.trackFor >= TRACKS_HELD_S && !known('tracks')) learned.push('tracks');
    const tracksLeft = up('tracks') ? this.upFor('tracks') < TIP_UP_S : shows('tracks') < TIP_SHOWS && (f.offTracks ?? 0) >= TRACKS_OFF_S && f.timer >= (f.runs >= 1 ? TRACKS_AFTER_S : TRACKS_AFTER_RUN1_S);
    if (!want && open('tracks') && !learned.includes('tracks') && tracksLeft && steerDone && quiet('tracks')) want = 'tracks';

    // The boost (round 11: from run 1): a lantern lit, run 1's lessons done, a quiet moment on the snow.
    if (f.dashed && !known('dash')) learned.push('dash');
    const boostLeft = up('dash') ? this.upFor('dash') < BOOST_UP_S : shows('dash') < BOOST_SHOWS;
    // (On a straight, as the brief has it: a new player boosting into a bend crashed, and read the boost as the crash.)
    // (Round 11, first2: and after the lantern's card. A capture had "Press to boost" 0.6 s before "Lantern lit / Gold
    // lights fill it": the card, refused in the air, came at the next landing, and the tip had taken that landing first.
    // DECISIONS 530: run 1 only. From run 2 the card can go a whole race without a free slot, and it held this tip off for
    // 102 of the 111 s a lantern was lit. Nor for a straight: over half of a ride is bends, and up, it stood through them.)
    // (Round 11, clear3, DECISIONS 437: on run 1, with two cells lit, spend one and keep one. At the first lit cell the
    // game's own advice spent the only save, and "Wipeout: lantern empty" followed: `spare`.)
    // (Round 12, q2, d6: and not with a gate's tip coming up, GATE_SOON_M: the gate's is the moment's.)
    const boostMay = !want && open('dash') && !learned.includes('dash') && boostLeft && f.lit && spare && (f.runs >= 1 || f.litCard !== false || f.power === true) && quiet('dash') && steerDone && (firstDone || f.power === true) && (up('dash') || f.runs >= 1 || f.straight !== false) && (up('dash') || !gateSoon);
    // (Round 12, q3: not around a fall or a save, BOOST_CALM_S after one and BOOST_SETTLE_S of its moment first.)
    // (A hop pauses it: a jump is part of the ride; anything else that takes the moment starts it again.)
    this.boostFor = this.calm === 0 || up('dash') ? 0 : boostMay ? this.boostFor + f.dt : f.grounded ? 0 : this.boostFor;
    if (boostMay && this.calm > 0 && (up('dash') || (this.calm >= BOOST_CALM_S && this.boostFor >= BOOST_SETTLE_S))) want = 'dash';


    // The wake (from run 2): "Stay in their wake" the first time in one; held WAKE_HOLD_S with it up, it is done.
    this.wakeFor = f.drafting ? this.wakeFor + f.dt : 0;
    if (up('draft') && this.wakeFor >= WAKE_HOLD_S && !known('draft')) learned.push('draft');
    const wakeLeft = up('draft') ? this.upFor('draft') < TIP_UP_S : shows('draft') < TIP_SHOWS;
    if (!want && open('draft') && !learned.includes('draft') && wakeLeft && f.drafting && (up('draft') || f.timer >= WAKE_AFTER_S) && quiet('draft') && f.racing !== true && (up('draft') || f.leading !== true)) want = 'draft';

    // Round 11 (clear4): the lights' tip, "Gold lights fill it" under the lantern, at a gold light taken once the lantern is
    // on the HUD: how it fills, said before its card says what it is for. Read TIP_READ_S, it is done. (Before the combo's:
    // what fills the lantern comes before what a combo adds to it.)
    if (up('lights') && this.upFor('lights') >= TIP_READ_S && !known('lights')) learned.push('lights');
    const lightsSince = f.lightsSince ?? Infinity;
    const lightsRefused = this.refusedFor('lights', lightsSince);
    const lightsLeft = up('lights') ? this.upFor('lights') < TIP_UP_S : shows('lights') < TIP_SHOWS && lightsSince - lightsRefused <= MOMENT_TIP_S;
    // (Round 12, q2, q1's item 11: in the lantern's order, how it fills while the first cell fills: never over a lit
    // cell, which the lantern's card says next. On run 1 it came at 28 s over a full meter.)
    const filling = f.cells === undefined || f.cells < 1;
    if (!want && open('lights') && !learned.includes('lights') && lightsLeft && firstDone && quiet('lights') && (up('lights') || filling)) want = 'lights';

    // The combo (round 11, T2 and T3): the first combo worth keeping, once run 1's lessons are done, "Keep jumping
    // for combos": what keeps it growing and its name (in round 10's and teach0's captures no combo was lost on screen in
    // a whole capture, and how one is lost stayed a guess). Read TIP_READ_S, it is done; it goes when its combo does.
    // (Round 11, first2: once read it stays with its combo, and its check comes only as the combo pays. Gone with its
    // check at the read, it ticked over a rider face down in the snow: "it marked the lesson done as I fell".)
    if (up('combo') && this.upFor('combo') >= TIP_READ_S && !known('combo')) learned.push('combo');
    const comboLeft = up('combo') ? this.upFor('combo') < TIP_UP_S : shows('combo') < TIP_SHOWS;
    if (!want && (open('combo') || up('combo')) && comboLeft && f.combo === true && firstDone && (f.runs >= 1 || this.doneFor >= COMBO_AFTER_S) && quiet('combo') && (up('combo') || (f.comboClock ?? 1) >= COMBO_TIP_CLOCK)) want = 'combo';

    // The lamplit line's and the ghosts' gift's first moments (the mech1 lane's): shortly after, once quiet; read
    // TIP_READ_S, each is done.
    for (const k of ['line', 'lineMissed', 'gift'] as const) {
      const since = (k === 'line' ? f.lineSince : k === 'lineMissed' ? f.missSince : f.giftSince) ?? Infinity;
      if (up(k) && this.upFor(k) >= TIP_READ_S && !known(k)) learned.push(k);
      const refused = this.refusedFor(k, since);
      const left = up(k) ? this.upFor(k) < TIP_UP_S : shows(k) < TIP_SHOWS && since - refused <= MOMENT_TIP_S;
      // (Round 11, first2: the gift's tip waits for run 1's lessons, as the boost's does: the lantern it fills is on the
      // HUD only from then, and a capture had "Pass ghosts close" 9 s into run 1 with no lantern in sight.)
      // (And with a ghost ahead to pass: "Pass ghosts close" in 1st with nobody near asked what could not be done.)
      if (!want && open(k) && !learned.includes(k) && left && quiet(k) && (k !== 'gift' || (firstDone && (up(k) || f.draftTarget === true)))) want = k;
    }

    // Round 11 (T3, "a set piece"): a set piece asking for a move the player has not learned teaches it as it plays, on
    // any run and before its run would (Mirror Lake's drift and Old Town's landings are on run 1): the move's own
    // lesson, in its own words and keys, at its own moment. The piece's card is up; this is the lane at the foot.
    const flight = f.airTicks / 60 + (Number.isFinite(f.ttl) ? f.ttl : 0);
    const pk = f.piece ?? null;
    if (!want && pk && !known(pk) && (up(pk) || (shows(pk) < PIECE_SHOWS && (this.since.get(pk) ?? Infinity) >= REST_S && this.sinceAny >= GAP_S))) {
      if (pk === 'drift' && snow && !f.drifting && (!up(pk) || this.upFor(pk) < LATE_UP_S)) want = 'drift';
      else if (pk === 'stomp' && !f.grounded && (up(pk) || (f.ttl <= LAND_CUE_S && flight >= PIECE_FLIGHT_S))) want = 'stomp';
      else if (pk === 'spin' && !f.grounded && f.airTicks > 6 && (up(pk) || f.ttl > SPIN_TTL_S)) want = 'spin';
    }

    // Run 3: the landing, on a long flight, a beat before touchdown.
    if (!want && open('stomp') && (up('stomp') || shows('stomp') < LAND_SHOWS) && !f.grounded && f.ttl <= LAND_CUE_S && flight >= FLIGHT_S) want = 'stomp';
    if (up('stomp') && !f.grounded && !want) want = 'stomp';

    // Run 4 on: one new lesson a run, each at its moment, in LATE's order.
    if (!want && f.runs >= 3) {
      for (const k of LATE) {
        if (this.late && this.late !== k) continue;
        if (!this.late && !this.lateTurn(k, f, h, seen)) continue;
        if (!open(k) || learned.includes(k)) continue;
        const left = up(k) ? (snow && this.upFor(k) < LATE_UP_S) || (!f.grounded && (k === 'spin' || k === 'flip')) : shows(k) < LATE_SHOWS;
        if (!left) continue;
        if (k === 'drift' && snow && !f.drifting && f.timer >= DRIFT_AFTER_S && (up(k) || f.bend === true)) want = k;
        else if (k === 'spin' && !f.grounded && f.airTicks > 6 && (up(k) || f.ttl > SPIN_TTL_S)) want = k;
        else if (k === 'flip' && !f.grounded && f.airTicks > 6 && known('spin') && (up(k) || f.ttl > SPIN_TTL_S)) want = k;
        if (want) break;
      }
    }

    // On a big wall nothing of the flat's is taught: only the wall itself and, high on it with the button down, the jump.
    const upWall = f.upWall ?? null;
    if (upWall !== null && want !== 'wall') want = jumpOpen && f.action && upWall >= WALL_JUMP_AT ? 'pop' : null;
    // Nor anything as the line comes: "Keep jumping for combos" stood over riders crossing it.
    if ((f.lineSoon ?? Infinity) < LINE_QUIET_S) want = null;
    if (f.chased || f.tumbling) want = null;
    // (Round 11, clear3: nothing comes up over the run's opening shot until the lens has come to the rider; a lesson
    // learned meanwhile still counts.)
    if (want && !up(want) && !this.lensIn) want = null;
    return { want, learned };
  }

  /** From run 4, whether a late lesson may claim this run: each before it in LATE is learned, retired or was met in
   *  an earlier run (so a player is never taught the flip before the drift has had its turn). */
  private lateTurn(k: HintKind, f: HintFrame, h: HintCounts, seen: HintCounts): boolean {
    for (const e of LATE) {
      if (e === k) return true;
      const learnt = (h[e] ?? 0) >= (LEARN[e] ?? 1);
      if (!learnt && (seen[e] ?? 0) - (this.seenRun.has(e) ? 1 : 0) <= 0) return false;
    }
    return f.runs >= 3;
  }

  /** Round 12 (q1): the seconds tip `k` was refused in its moment now (`since`: its since-clock), nought at a new moment. */
  private refusedFor(k: HintKind, since: number): number {
    const was = this.momentAt.get(k);
    this.momentAt.set(k, since);
    if (was !== undefined && since < was) this.refused.delete(k);
    return this.refused.get(k) ?? 0;
  }

  private upFor(k: HintKind): number {
    return this.shown === k ? this.up : 0;
  }

  /** Steps the coach; `show` is set when the lesson on screen changes. */
  step(f: HintFrame, h: HintCounts, seen: HintCounts = {}): HintStep {
    for (const [k, v] of this.since) this.since.set(k, v + f.dt);
    if (!this.shown) this.sinceAny += f.dt;
    if (this.shown !== 'steer') this.sinceSteer += f.dt;
    if (!this.lensIn && (f.lensNear !== false || f.timer >= LENS_WAIT_S)) this.lensIn = true;
    this.air = f.grounded ? 0 : this.air + f.dt;
    // (Round 12, q3: a fall or a save: a tumble, a ward (a Guardian Wisp's or a Last Lamp's costs no cell, a Stone Lantern's
    // half of one, the critic's q5), or a cell gone with no boost spending it.)
    const saved = (f.wards !== undefined && this.lastWards !== undefined && f.wards > this.lastWards) || (f.cells !== undefined && this.lastCells !== undefined && f.cells < this.lastCells && f.dashed !== true);
    this.lastCells = f.cells;
    this.lastWards = f.wards;
    this.calm = f.tumbling === true || saved ? 0 : this.calm + f.dt;
    const asked = this.want(f, h, seen);
    const learned = asked.learned;
    let want = asked.want;
    this.hold = Math.max(0, this.hold - f.dt);
    if (this.shown) this.up += f.dt;
    // A lesson the player is doing goes at once, without the hold: steering, holding for the crouch (counted when
    // it has been held long enough), the boost spent, a drift under way, a slipstream. (The jump, the landing and the
    // air lessons are counted by the app from the sim's events, which drops them: drop(true).) A lesson whose moment
    // has passed goes at once too: off the lip, on touchdown, the lantern spent another way.
    const s = this.shown;
    // (Round 11: the wake's tip is done once the wake is held; the line's and the gift's once read. The gate's is done
    // by the app, which counts a charm taken, and goes as its gate is ridden: its moment has passed.)
    const done =
      s !== null &&
      ((s === 'steer' && f.steered) ||
        (s === 'crouch' && learned.includes('crouch')) ||
        (s === 'dash' && f.dashed === true) ||
        (s === 'drift' && f.drifting) ||
        ((s === 'draft' || s === 'tracks' || s === 'line' || s === 'lineMissed' || s === 'gift' || s === 'lights') && learned.includes(s)) ||
        (s === 'combo' && f.comboPaid === true && f.tumbling !== true && ((h.combo ?? 0) >= (LEARN.combo ?? 1) || learned.includes('combo'))));
    const over =
      s !== null &&
      (((s === 'spin' || s === 'flip' || s === 'stomp') && f.grounded) ||
        // (Round 11, clear3: and on run 1 once a save has taken the spare cell. The third reading had "Press to boost" up
        // at two cells, a crash saved 0.4 s later, the boost spending the last, and "Wipeout: lantern empty" 4 s on.)
        // (Round 12, q3: and at once at a fall or a save, whatever it left lit: the tip is never read as the save's cause.)
        (s === 'dash' && (!f.lit || this.calm === 0 || (f.runs < 1 && f.cells !== undefined && f.cells < BOOST_CELLS_RUN1))) ||
        (s === 'pop' && (f.airTicks > JUMP_AIR_TICKS || (!f.action && this.air <= HOP_S))) ||
        (s === 'charm' && (f.gateIn ?? Infinity) > GATE_TIP_M) ||
        // (Round 11, clear3: not before its hold. Gone the frame the wake broke, "Stay in their wake" was up 0.1 s, a
        // flash nobody could read.)
        (s === 'draft' && !f.drafting && this.up >= HINT_HOLD_S) ||
        (s === 'combo' && f.combo !== true));
    // (A lip will not wait: the jump, or the crouch asked for again at a lip, takes the lane from any lesson's hold.)
    // (Round 12, q2, the critics' second recheck d6: and the gate's tip takes the boost's lane at once, its gate coming. The
    // boost's stands by the lantern and the gate's at the side, so no check is read as the other's.)
    const urgent = want !== s && (want === 'pop' || (want === 'crouch' && this.lipNear) || (want === 'charm' && s === 'dash' && !done));
    // (Round 11: a first-time card, a set piece or a danger taking the card slot sends a tip up at once: the card first.)
    // (Round 12, q2, e2: but for the gate's, up with its gate in reach: it stands until the gate is ridden, and the app ticks
    // it as the charm is taken (app.ts markHint). Gone a frame before, a fast ride's took no check. Only a chase, a tumble
    // or a lip takes it.)
    const gateHeld = s === 'charm' && (f.gateIn ?? Infinity) <= GATE_TIP_M;
    const yields = s !== null && TIPS.includes(s) && f.busy === true && !gateHeld;
    const swap = gateHeld ? f.chased || f.tumbling || urgent : this.hold <= 0 || f.chased || f.tumbling || done || over || urgent || yields;
    if (want === this.shown || !swap) return { learned };
    // (Round 11: never straight from one lesson or tip to another, but at a lip: the one that went, and its check, have
    // their GAP_S first. A crouch's check and "Ride through one" (now "Ride through a charm") shared the lane.)
    if (s !== null && want !== null && !urgent) want = null;
    // (Round 12, q1: a lesson coming up from nothing waits for the Voice's room: the low place, the two things, and one
    // new thing in 1.5 s. It waits as long as it is wanted; nothing is lost.)
    if (s === null && want !== null && f.may && !f.may(want)) {
      this.refused.set(want, (this.refused.get(want) ?? 0) + f.dt);
      return { learned };
    }
    if (s) this.gone(s);
    // (Round 11, clear5: the boost's done pill holds its instruction and then its cost under the lantern; "Gold lights fill
    // it" came up in the same place 0.4 s into its cost, its check showing at the new tip's edge, and read as ticked
    // before it was done.)
    if (s === 'dash' && done) this.sinceAny = GAP_S - BOOST_DONE_S;
    this.shown = want;
    this.hold = want ? HINT_HOLD_S : 0;
    this.up = 0;
    if (want) {
      this.shows.set(want, (this.shows.get(want) ?? 0) + 1);
      if (want === 'crouch' && this.lipNear && !f.action) this.lipReminded = true;
      if (f.runs >= 3 && LATE.includes(want)) this.late = want;
    }
    const out: HintStep = { show: want, learned };
    if (done && s) out.done = s;
    if (want && !this.seenRun.has(want)) {
      this.seenRun.add(want);
      out.seen = want;
    }
    return out;
  }
}
