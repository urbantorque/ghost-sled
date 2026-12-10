import type { SimEvent } from '../sim/sim';
import type { MomentVerb } from '../sim/moments';
import type { FirstKind, GameUI, HintKind, HowToRow, HudTeach } from '../ui/contract';
import { LESSON_RUN } from './hints';

// Round 11 (teach1, T1 to T4: DECISIONS 435, notes/r11-teach0.md 7): the game layer's half of the teaching map, beside
// the lesson coach (hints.ts). What a run has to teach and when it may, kept out of app.ts:
//   - the lantern joins the HUD on run 1 once its three lessons are done (or its first cell lights), and from the start
//     on every later run; the boost's key cap from the moment its tip has shown;
//   - a thing met for the first time on the save gets its middle card once: the first lit cell ("Lantern lit / Gold
//     lights fill it"), the first ward ("Your lantern saved you / It took the crash"), the first combo paid once run 1's
//     lessons are done ("Combo +4,296 / Moves fill your lantern");
//   - charge reaching the lantern sends a mote to it: each light taken, and a style move's share (the sim's own
//     count of skill charge, so a mote is never shown for charge that did not land);
//   - the combo's lantern cell: the skill charge its moves have sent since it began;
//   - the tips' moments the coach reads: the next charm gate's distance, the lamplit line's and the gift's first moments
//     (the mech1 lane's events, `{ type: 'mech', what: 'lamp' | 'lineOut' | 'lineLit' | 'gift' }`);
//   - the rows of "How to ride" the save has been taught.
// The save keeps what has been met in its lesson counts (save.hints, any key), so it needs no new field: 'card.lantern',
// 'card.ward', 'card.combo'. A save past its first ten runs (round 10's, or a player who has ridden on) met them all.
//
// No DOM, render or audio imports: the UI is reached only through the contract.

/** Round 11 (T3, "a set piece"): the move a set piece's verb asks for, where a lesson teaches it: Mirror Lake's long
 *  slide is a drift, Old Town's and Petal Steps' stomps are landings, the Blossom Leap's trick a spin. */
export const PIECE_LESSON: Partial<Record<MomentVerb, HintKind>> = { slide: 'drift', steps: 'stomp', flourish: 'spin' };

/** A save that has ridden this many runs has met everything the first ten runs teach. */
export const SEASONED_RUNS = 10;
/** The first combo's card waits for a combo worth keeping (hud.ts COMBO_STAKE): a small one is said on the line. */
export const FIRST_COMBO_POINTS = 1500;

/** A lamp taken this long (s) after the last one starts a new line. */
export const LINE_GAP_S = 4;

/** Round 11 (clear4): on run 1 the lantern comes onto the HUD this long (s) after its three lessons are done (the jump's
 *  check has had its moment), or when a cell lights. It came with the combo's tip, the race card and two passes in 1.3 s. */
export const LANTERN_IN_S = 1.5;

/** Round 11 (first2): the combo's first card waits this long (s) after a save (the save's card has that moment). */
export const WARD_COMBO_GAP_S = 3;

/** The lit lantern's card, refused, is asked for again this often (s) while a cell is lit. (Round 11, first2: 0.1, so a
 *  card refused in the air goes up at the landing: at 0.5 it missed a run of short landings for 5 s.) */
export const LIT_RETRY_S = 0.1;

/** Round 11 (first2): a run past a save's first whose first charm gate stands near the start holds its mood's reveal and
 *  its start-line call until the gate is ridden (app.ts liftStart; which gate holds: voice.ts holdGateZ, HOLD_GATE_M).
 *  Then they wait this long (ticks) more, so the take line has its moment before the reveal hides the callout line,
 *  and a run still held this long (ticks) lets them go. (Round 12, q1: round 11's 200 m rule, startGateZ and
 *  START_HOLD_M, is gone: the critics' recheck n13.) */
export const START_AFTER_GATE_TICKS = 90;
export const START_HOLD_MAX_TICKS = 20 * 60;

/** The save's lesson counts, where the first-time cards are kept too. */
export type Counts = Record<string, number>;

/** The key a first-time card is kept under in save.hints. */
export const cardKey = (what: FirstKind): string => `card.${what}`;

/** Whether a save has met a first-time thing already: its card shown, or the save is past its first ten runs, or (the
 *  lantern) round 10 showed its card on run 2. */
export function firstMet(what: FirstKind, h: Counts, runs: number): boolean {
  if ((h[cardKey(what)] ?? 0) > 0) return true;
  if (runs > SEASONED_RUNS) return true;
  return what === 'lantern' && runs >= 2 && (h.dash ?? 0) > 0;
}

/** Run 1's three lessons are learned (steer, crouch, jump). */
export function firstLessonsDone(h: Counts): boolean {
  return (h.steer ?? 0) > 0 && (h.crouch ?? 0) > 0 && (h.pop ?? 0) > 0;
}

/** What the HUD may show of the lantern this run (HudTeach): on run 1 once its lessons are done; the key cap once the
 *  boost's tip has shown or a boost has been spent. */
export function hudTeachOf(h: Counts, seen: Counts, runs: number): HudTeach {
  // (Round 11, clear3: and the wake and the drift once taught, so no style word comes before its lesson.)
  const met = (k: string): boolean => (h[k] ?? 0) > 0 || (seen[k] ?? 0) > 0 || runs > SEASONED_RUNS;
  // (Round 11, clear3: a move done by chance before its lesson's run does not name it: "Max drift +700" on run 2 named a
  // thing taught on run 4. Its tip shown teaches it at once.)
  const taught = (k: HintKind): boolean => (seen[k] ?? 0) > 0 || runs > SEASONED_RUNS || ((h[k] ?? 0) > 0 && runs >= (LESSON_RUN[k] ?? 0));
  return { lantern: runs >= 1 || firstLessonsDone(h), boost: (seen.dash ?? 0) > 0 || (h.dash ?? 0) > 0 || runs > SEASONED_RUNS, ward: firstMet('ward', h, runs), lit: firstMet('lantern', h, runs), wake: taught('draft'), drift: taught('drift'), combo: firstMet('combo', h, runs) || met('combo'), gift: taught('gift') };
}

/** The rows of "How to ride" a save has been taught, in the sheet's order: each once its lesson or tip has shown (or
 *  been done), so nothing on it is new to the player. */
export function taughtRows(h: Counts, seen: Counts, runs: number): HowToRow[] {
  const met = (k: string): boolean => (h[k] ?? 0) > 0 || (seen[k] ?? 0) > 0 || runs > SEASONED_RUNS;
  const out: HowToRow[] = [];
  if (met('steer')) out.push('steer');
  if (met('crouch')) out.push('crouch');
  if (met('pop')) out.push('jump');
  if (met('stomp') && runs >= 2) out.push('land');
  if (firstMet('lantern', h, runs) || met('dash')) out.push('lantern');
  if (met('dash')) out.push('boost');
  if (firstMet('ward', h, runs)) out.push('saved');
  if (firstMet('combo', h, runs) || met('combo')) out.push('combo');
  if (met('charm')) out.push('charm');
  if (met('draft')) out.push('wake');
  if (met('drift')) out.push('drift');
  if (met('spin')) out.push('spin');
  if (met('flip')) out.push('flip');
  if ((h.line ?? 0) > 0 || (seen.line ?? 0) > 0 || (h.lineMissed ?? 0) > 0 || (seen.lineMissed ?? 0) > 0) out.push('line');
  if ((h.gift ?? 0) > 0 || (seen.gift ?? 0) > 0) out.push('gift');
  return out;
}

/** The few sim facts a frame of teaching reads (a structural slice of Sim, so tests can stand one in). */
export interface TeachSim {
  readonly s: { readonly z: number; readonly lantern: number };
  readonly stats: { readonly litBySkill: number };
  readonly combo: { readonly active: boolean };
  readonly charmGates?: ReadonlyArray<{ readonly z: number; readonly lane: number; readonly offers: readonly number[] }>;
}

export class Teacher {
  /** The run's number less one (the save's runs before it). */
  private runs = 0;
  private teach: HudTeach = { lantern: false, boost: false };
  private sent = false;
  /** The sim's skill charge as of the last frame, and as the running combo began. */
  private skillWas = 0;
  private comboFrom = -1;
  /** Round 11 (first2): the running (or last) combo's moves lit a whole cell, and the cells lit as they did. */
  private comboLit = false;
  private comboCells = 0;
  /** Run seconds, and when this run met the save's first lamplit line and first gift (-1: not yet). */
  private clock = 0;
  private lineAt = -1;
  private giftAt = -1;
  private missAt = -1;
  /** Round 11 (clear4): when this run last took a gold light with the lantern on the HUD (the lights' tip's moment), and
   *  how long run 1's lessons have been done with the lantern still off the HUD. */
  private lightAt = -1;
  private doneFor = 0;
  /** When this run last took a lamp (a lamp after LINE_GAP_S without one is a new line's first). */
  private lastLamp = -1e9;
  /** A combo paid into this run's points (the results' points line); one paid this frame. */
  paid = false;
  paidNow = false;
  /** Round 11 (first2): when this run's lantern (or a charm) last took a crash. */
  private wardAt = -1e9;
  /** Round 11 (first2): the lantern's charge as of the last frame. */
  private lanternNow = 0;
  /** When the lit lantern's card was last asked for (a set piece holding the slot refuses it: it is asked again). */
  private litAsked = -1e9;

  /** A run begins: the save's runs before it and its lesson counts. */
  begin(runs: number, h: Counts, seen: Counts, sim: TeachSim, ui: GameUI, hintsOff = false): void {
    this.runs = runs;
    this.hintsOff = hintsOff;
    this.skillWas = sim.stats.litBySkill;
    this.comboFrom = -1;
    this.comboLit = false;
    this.wardAt = -1e9;
    this.lanternNow = sim.s.lantern;
    this.paidNow = false;
    this.clock = 0;
    this.lineAt = -1;
    this.giftAt = -1;
    this.missAt = -1;
    this.lightAt = -1;
    this.doneFor = 0;
    this.lastLamp = -1e9;
    this.paid = false;
    this.sent = false;
    this.teach = hudTeachOf(h, seen, runs);
    this.send(ui);
  }

  /** Round 12 (q1): hints are off: no tip teaches the combo, so its chip stands from the first combo worth keeping (a
   *  combo paid leaves its figure: the score is hidden on the first ten runs). */
  private hintsOff = false;

  private send(ui: GameUI): void {
    this.sent = true;
    ui.teach?.({ ...this.teach, combo: this.teach.combo === true || this.hintsOff });
  }

  /** The lesson counts changed (a lesson learned, a tip shown): what the HUD has been taught may have too. */
  sync(h: Counts, seen: Counts, ui: GameUI): void {
    const t = hudTeachOf(h, seen, this.runs);
    // (Round 11, clear4: on run 1 the lantern comes in on its own beat, frame(), not with whatever tip shows first.)
    if (this.runs < 1) t.lantern = false;
    // (Once in, the lantern and the key cap stay for the run.)
    t.lantern ||= this.teach.lantern;
    t.boost ||= this.teach.boost;
    t.ward ||= this.teach.ward;
    t.lit ||= this.teach.lit;
    t.wake ||= this.teach.wake;
    t.drift ||= this.teach.drift;
    t.combo ||= this.teach.combo;
    if (this.sent && t.lantern === this.teach.lantern && t.boost === this.teach.boost && t.ward === this.teach.ward && t.lit === this.teach.lit && t.wake === this.teach.wake && t.drift === this.teach.drift && t.combo === this.teach.combo) return;
    this.teach = t;
    this.send(ui);
  }

  /** Round 12 (q1): a first-time card cleared before it was ever on stage (Notices.onUnshown): not met after all, so the
   *  next moment asks for it again (the critics' recheck n5). What the HUD heard stays for the run. */
  unmet(what: FirstKind, h: Counts): void {
    if (this.runs > SEASONED_RUNS) return;
    delete h[cardKey(what)];
  }

  /** A first-time card, once a save: true when it is shown (and kept as met). */
  first(what: FirstKind, h: Counts, ui: GameUI, n?: number): boolean {
    if (firstMet(what, h, this.runs)) return false;
    if (what === 'combo' && (this.runs < 1 && !firstLessonsDone(h))) return false;
    // (Round 11, first2: "Moves fill it too" follows "Gold lights fill it": the combo's card waits for the lantern's. A
    // first capture had the combo's card 13 s before the lantern's, and its "too" pointed at nothing.)
    if (what === 'combo' && !firstMet('lantern', h, this.runs)) return false;
    // (Round 11, first2: and on the first two runs, for a combo whose moves lit a cell, so "Moves fill it too" comes as
    // the meter fills. Run 1's first combo card came just after a boost had emptied it: "the meter doesn't move".)
    // (And with a cell still lit as it pays: a boost between spent it, and the card stood over an empty meter.)
    if (what === 'combo' && this.runs < 2 && (!this.comboLit || this.lanternNow < 100)) return false;
    if (what === 'combo' && this.clock - this.wardAt < WARD_COMBO_GAP_S) return false;
    if (!(ui.first?.(what, n) ?? false)) return false;
    h[cardKey(what)] = 1;
    // (Round 11, first2: the HUD hears it at once. It heard only at the next tip shown or learned, so a fall 3 s after
    // the save's card said "Wipeout", not "Wipeout: lantern empty", over an empty lantern.)
    const ward = this.teach.ward === true || what === 'ward';
    const lit = this.teach.lit === true || what === 'lantern';
    // (Round 12, q1: and the combo's, whose chip waits for it: it heard only at the next tip, and with hints off never.)
    const combo = this.teach.combo === true || what === 'combo';
    if (ward !== (this.teach.ward === true) || lit !== (this.teach.lit === true) || combo !== (this.teach.combo === true)) {
      this.teach = { ...this.teach, ward, lit, combo };
      this.send(ui);
    }
    return true;
  }

  /** This frame's sim events and state: motes to the lantern, the combo's charge, the tips' moments. */
  frame(dt: number, events: readonly SimEvent[], sim: TeachSim, h: Counts, ui: GameUI): void {
    this.clock += dt;
    this.paidNow = false;
    for (const e of events) {
      if (e.type === 'light' && e.gain > 0) {
        ui.lanternGain?.('light', e.gain);
        if (this.teach.lantern && (h.lights ?? 0) < 1) this.lightAt = this.clock;
      }
      else if (e.type === 'comboBank' && e.points > 0) this.paid = this.paidNow = true;
      else if (e.type === 'ward') this.wardAt = this.clock;
      else if (e.type === 'mech') {
        // (The mech1 lane's moments: a line's first lamp, a ghost's gift. Only the save's first of each is a tip's.)
        if (e.what === 'lamp' && this.lineAt < 0 && (h.line ?? 0) < 1) this.lineAt = this.clock;
        if (e.what === 'gift' && this.giftAt < 0 && (h.gift ?? 0) < 1) this.giftAt = this.clock;
        // (mech1's "lineMissed": the save's first line put out or passed, said once at the next line's first lamp.)
        if (e.what === 'lineOut') h['line.out'] = 1;
        else if (e.what === 'lamp' && this.missAt < 0 && (h['line.out'] ?? 0) > 0 && (h.lineMissed ?? 0) < 1 && this.lastLamp < this.clock - LINE_GAP_S) this.missAt = this.clock;
        if (e.what === 'lamp') this.lastLamp = this.clock;
      }
    }
    this.lanternNow = sim.s.lantern;
    // (Round 11, clear4: run 1's lantern onto the HUD, LANTERN_IN_S after its lessons are done, or as a cell lights.)
    if (!this.teach.lantern && this.runs < 1) {
      this.doneFor = firstLessonsDone(h) ? this.doneFor + dt : 0;
      if (this.doneFor >= LANTERN_IN_S || sim.s.lantern >= 100) {
        this.teach = { ...this.teach, lantern: true };
        this.send(ui);
        // (After reading 1: its arrival is the lights' tip's moment, so the meter never comes in without words. It
        // waited for a gold light taken in a quiet moment, and came at 28 s over a full meter.)
        if ((h.lights ?? 0) < 1) this.lightAt = this.clock;
      }
    }
    const skill = sim.stats.litBySkill;
    const moved = skill > this.skillWas + 0.5;
    if (sim.combo.active) {
      if (this.comboFrom < 0) this.comboLit = false;
      if (moved && events.some((e) => e.type === 'lantern' && e.phase === 'lit')) {
        this.comboLit = true;
        this.comboCells = Math.floor(sim.s.lantern / 100);
      } else if (this.comboLit && Math.floor(sim.s.lantern / 100) < this.comboCells) this.comboLit = false;
      // (Round 11, first2: a cell spent since (a boost, a save) takes it back: "Moves fill it too" came over a meter
      // that had lit a cell and spent it on a boost 2 s before, and both readers saw "the meter doesn't move".)
    }
    if (moved) {
      ui.lanternGain?.('move', skill - this.skillWas);
      this.skillWas = skill;
    } else if (skill < this.skillWas) this.skillWas = skill;
    if (sim.combo.active) {
      if (this.comboFrom < 0) this.comboFrom = skill;
    } else this.comboFrom = -1;
    // The first lit cell's card, refused while a set piece held the slot (a set piece won lights a lantern), is asked
    // for again while a cell is still lit, so it is said once the piece is ridden.
    if (sim.s.lantern >= 100 && this.clock - this.litAsked >= LIT_RETRY_S && !firstMet('lantern', h, this.runs)) {
      this.litAsked = this.clock;
      this.first('lantern', h, ui);
    }
  }

  /** The lantern charge the running combo's moves have sent (0 with none running). */
  comboCharge(sim: TeachSim): number {
    return this.comboFrom < 0 ? 0 : Math.max(0, sim.stats.litBySkill - this.comboFrom);
  }

  /** Metres to the next charm gate not yet ridden that offers something (Infinity with none). */
  gateIn(sim: TeachSim): number {
    for (const g of sim.charmGates ?? []) {
      if (g.lane >= 0 || !g.offers.some((o) => o >= 0)) continue;
      const d = g.z - sim.s.z;
      if (d >= -2) return d;
    }
    return Infinity;
  }

  /** Seconds since this run met the save's first lamplit line, and its first gift (Infinity: not met). */
  get lineSince(): number {
    return this.lineAt < 0 ? Infinity : this.clock - this.lineAt;
  }

  get missSince(): number {
    return this.missAt < 0 ? Infinity : this.clock - this.missAt;
  }

  get giftSince(): number {
    return this.giftAt < 0 ? Infinity : this.clock - this.giftAt;
  }

  /** Round 11 (clear4): seconds since a gold light was last taken with the lantern on the HUD (Infinity: none yet). */
  get lightsSince(): number {
    return this.lightAt < 0 ? Infinity : this.clock - this.lightAt;
  }
}
