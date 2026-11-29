import type { HintKind } from '../ui/contract';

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
// Pure: no DOM, render or audio imports.

/** A lesson stays up at least this long (s) against an ordinary change of mind. */
export const HINT_HOLD_S = 1.2;
/** A lesson that has gone waits this long (s) before it may show again, and any lesson waits GAP_S after another
 *  went: today's stomp cue had shown six times in 6 s. */
export const REST_S = 6;
export const GAP_S = 1.2;
/** The steer lesson: this long (s) on screen at a showing, and at most this many showings a run. After the first it
 *  shows only to a rider who is astray (off the corridor) and has still never steered. */
export const STEER_UP_S = 8;
export const STEER_SHOWS = 3;
/** ...and once it has gone it stays gone this long (s), so a rider sat in the bank does not see it blink. */
export const STEER_REST_S = 20;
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
/** The run (0-based, the save's runs before it) each lesson belongs to. */
export const LESSON_RUN: Readonly<Partial<Record<HintKind, number>>> = { steer: 0, crouch: 0, pop: 0, dash: 1, stomp: 2, drift: 3, spin: 3, flip: 3, draft: 3 };
/** From run 4, one of these a run, in this order. */
export const LATE: readonly HintKind[] = ['drift', 'spin', 'flip', 'draft'];
/** Times the player must do each to have learned it (the save's lesson counts). */
const LEARN: Readonly<Partial<Record<HintKind, number>>> = { steer: 1, crouch: 1, pop: 1, dash: 1, stomp: 2, drift: 1, spin: 1, flip: 1, draft: 1 };

/** The lifetime lesson counts (save.hints). */
export type HintCounts = Partial<Record<HintKind, number>>;

export interface HintFrame {
  /** Real seconds this frame. */
  dt: number;
  /** Seconds since the run started (the coach's own clock: hintTimer). */
  timer: number;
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
  dashed?: boolean;
  /** A set piece is being ridden: no boost lesson over it. */
  setPiece?: boolean;
  /** Off the corridor: in the bank or against the edge. A rider there who has never steered needs telling. */
  astray?: boolean;
  /** A grab is held (kept for the app's frame; no lesson reads it now). */
  grabbing?: boolean;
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

  /** A new run: nothing up, the per-run caps start over. */
  reset(): void {
    this.shown = null;
    this.hold = 0;
    this.up = 0;
    this.shows.clear();
    this.since.clear();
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
    const gone = (k: HintKind): boolean => (seen[k] ?? 0) - (this.seenRun.has(k) ? 1 : 0) >= (k === 'stomp' ? RETIRE_RING_RUNS : RETIRE_RUNS);
    const shows = (k: HintKind): number => this.shows.get(k) ?? 0;
    const up = (k: HintKind): boolean => this.shown === k;
    // May show now: its run has come, it is not learned or retired, and it is not resting.
    const open = (k: HintKind): boolean => f.runs >= (LESSON_RUN[k] ?? 0) && !known(k) && !gone(k) && (up(k) || ((this.since.get(k) ?? Infinity) >= REST_S && this.sinceAny >= GAP_S));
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
    if (!want && !crouchKnown && open('crouch') && crouchLeft && steerDone && f.timer >= CROUCH_AFTER_S && snow && !f.drifting && (up('crouch') || (f.straight !== false && lip > CROUCH_LIP_S))) want = 'crouch';
    if (want === 'crouch' && crouchKnown && lip > LIP_REMIND_S) want = null;

    // Run 2: the boost, a lantern lit, on the snow, out of a drift and out of a set piece.
    if (f.dashed && !known('dash')) learned.push('dash');
    const boostLeft = up('dash') ? this.upFor('dash') < BOOST_UP_S : shows('dash') < BOOST_SHOWS;
    if (!want && open('dash') && !learned.includes('dash') && boostLeft && f.lit && snow && !f.drifting && !f.setPiece && steerDone) want = 'dash';

    // Run 3: the landing, on a long flight, a beat before touchdown.
    const flight = f.airTicks / 60 + (Number.isFinite(f.ttl) ? f.ttl : 0);
    if (!want && open('stomp') && (up('stomp') || shows('stomp') < LAND_SHOWS) && !f.grounded && f.ttl <= LAND_CUE_S && flight >= FLIGHT_S) want = 'stomp';
    if (up('stomp') && !f.grounded && !want) want = 'stomp';

    // Run 4 on: one new lesson a run, each at its moment, in LATE's order.
    if (f.drafting && !known('draft')) learned.push('draft');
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
        else if (k === 'draft' && f.timer >= DRAFT_AFTER_S && (up(k) || f.draftTarget)) want = k;
        if (want) break;
      }
    }

    if (f.chased || f.tumbling) want = null;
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

  private upFor(k: HintKind): number {
    return this.shown === k ? this.up : 0;
  }

  /** Steps the coach; `show` is set when the lesson on screen changes. */
  step(f: HintFrame, h: HintCounts, seen: HintCounts = {}): HintStep {
    for (const [k, v] of this.since) this.since.set(k, v + f.dt);
    if (!this.shown) this.sinceAny += f.dt;
    if (this.shown !== 'steer') this.sinceSteer += f.dt;
    this.air = f.grounded ? 0 : this.air + f.dt;
    const { want, learned } = this.want(f, h, seen);
    this.hold = Math.max(0, this.hold - f.dt);
    if (this.shown) this.up += f.dt;
    // A lesson the player is doing goes at once, without the hold: steering, holding for the crouch (counted when
    // it has been held long enough), the boost spent, a drift under way, a slipstream. (The jump, the landing and the
    // air lessons are counted by the app from the sim's events, which drops them: drop(true).) A lesson whose moment
    // has passed goes at once too: off the lip, on touchdown, the lantern spent another way.
    const s = this.shown;
    const done =
      s !== null &&
      ((s === 'steer' && f.steered) ||
        (s === 'crouch' && learned.includes('crouch')) ||
        (s === 'dash' && f.dashed === true) ||
        (s === 'drift' && f.drifting) ||
        (s === 'draft' && f.drafting));
    const over = s !== null && (((s === 'spin' || s === 'flip' || s === 'stomp') && f.grounded) || (s === 'dash' && !f.lit) || (s === 'pop' && (f.airTicks > JUMP_AIR_TICKS || (!f.action && this.air <= HOP_S))));
    // (A lip will not wait: the jump, or the crouch asked for again at a lip, takes the lane from any lesson's hold.)
    const urgent = want !== s && (want === 'pop' || (want === 'crouch' && this.lipNear));
    const swap = this.hold <= 0 || f.chased || f.tumbling || done || over || urgent;
    if (want === this.shown || !swap) return { learned };
    if (s) this.gone(s);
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
