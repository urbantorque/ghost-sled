import { type ChaosEvent, Mood } from '../sim/chaos';
import type { BiomeId } from '../sim/mountains';
import type { RivalEvent } from '../sim/rivals';
import type { StyleKind } from '../sim/scoring';
import { CHARM, CHARMS, SYNERGIES } from '../sim/charms';
import { charmTakeLine } from './charmcopy';
import { TRICKS } from '../sim/tricks';
import { charmName, flipWords, graveName, legendWords, nm, overWords, stageName, styleWords, synergyWords, trickCallWords } from '../ui/deck/names';
import { tr } from '../ui/deck/hud';
import type { LampLine } from '../sim/mech';
import { FIRST_RUN_STOMP, FREE_TUMBLE_Z, LANTERN, type Sim, type SimEvent } from '../sim/sim';
import type { GhostKind, StyleTone } from '../ui/contract';
import { CRASH_PACK_NEAR_M, IDLE_FEEL, NAMED, POP_DEFER, WHISKER_GAP, WHISKER_SPEED, type Beat, type BeatLogEntry, type BeatOf, type Feel, type GhostRef } from './beats';
import { FinaleTracker } from './finales';
import type { GhostPose, GhostTrack, RaceEvent } from './ghosts';
import { GRAVE_GIFTS, GRAVE_PAST, type Graveyard } from './graveyards';
import type { Marquee } from './marquee';
import type { RunGoal } from './goals';
import { FLOW_FULL, skillMult } from './intensity';
import { friendBeatenText } from './progress';
import { figure, placeAtFinish } from './standing';
import { CHAIN_TICKS, DUEL_GIFTS, DuelTracker, ExtraGifts, GAP_DWELL_S, GapReadout, gapSecs, LAST_STRETCH_M, LEVEL_IN_M, PASS_GIFTS, SLING_TICKS, START_TICKS, callPick, classifyPass, ladderIndex, rivalPick, steadyNext } from './race';
import { BANK_MS, bankHeader, bankTier, fuseLevel } from './stake';
import { StompStreak, stompTitle } from './streak';
import { planShots, type Shot } from './shots';
import { APEX_CURVE, APEX_S, CRASH_CURVE, closeFinishOf, FALL_HOLD_S, FALL_STOP_S, FinishClock, LAMPLIT_HOLD_S, STOMP_HOLD_SCALE, stompHoldS, TimeScale, WIN_CURVE } from './timescale';

// The director: turns this frame's sim events, race events and sim state into Beats (named moments)
// and continuous Feel, once per frame, before any consumer runs. The app hands the same beat list to
// ui.beats, audio.beats (before that frame's audio.simEvent calls) and world.frame. Beats never touch
// the economy: the app credits their `gifts` into passBonus, never sim.score.
//
// Pure: no DOM, render or audio imports (types only).

/** The slow hero frame: the shortest flight that gets one (seconds), where in the flight it starts, the
 *  least it waits after the lip, how long before touchdown it must be over, and how far past the lip a
 *  take-off still counts as that leap's (metres). */
export const HERO_MIN_FLIGHT = 1.9;
export const HERO_AT = 0.42;
export const HERO_IN_MIN = 0.45;
export const HERO_HOME = 0.5;
const HERO_LIP_PAST = 14;

/** A save's first run keeps its first seconds to one idea at a time (round 8): no start-line call, no slipstream or
 *  slingshot callout and no mission or unlock pop before this (s). A pass is still called. */
export const FIRST_QUIET_S = 15;

/** Round 12 (q2, R1): the goals said on the snow: a rider (the call's card when it names them), your grudge, the next
 *  mountain's ghosts, a medal, your best. A friend's challenge, The Twelve's duel and last race have cards of their own;
 *  a first time here is Ride's alone. */
export const GOAL_CARD: ReadonlySet<RunGoal['kind']> = new Set(['rider', 'grudge', 'unlock', 'medal', 'best']);

/** Round 12 (q2, R1): in the last stretch the goal's rider holds the pill while this near (s at your speed). */
export const GOAL_HOLD_S = 3;
/** Round 12 (q2, the critic's n2): once held, the goal's rider keeps the pill to this many seconds away, so a speed
 *  swinging across GOAL_HOLD_S does not flip the pill, the edge chip and the ring between riders. */
export const GOAL_LEAVE_S = 4.5;
/** Round 12 (q2, the critics' recheck c2): a rider ahead within this (s at your speed) is the race for the next place:
 *  the goal's rider behind you gives the pill to them. */
export const GOAL_AHEAD_S = 1;
/** Round 12 (q2, the critics' second recheck k2): and takes it back only once no rider is ahead within this, GAP_DWELL_S
 *  on end: a rider hovering at GOAL_AHEAD_S, the speed moving with the snow, swapped the pill, the ring, the camera's
 *  rival and the edge chip frame by frame. */
export const GOAL_BACK_S = 1.3;

/** Round 12 (q2, R1): whether a rider of the field is the run's goal: the rider it names, or your best for a best. */
export function isGoalRider(g: RunGoal, e: { name: string; kind: GhostKind }): boolean {
  if (g.kind === 'best') return e.kind === 'you';
  return (g.kind === 'rider' || g.kind === 'grudge' || g.kind === 'friend' || g.kind === 'duel') && !!g.name && e.kind !== 'you' && e.name === g.name;
}

/** Round 12 (q2): a save's first run names nothing it jumped before this (s): nothing new speaks in run 1's first 20 s
 *  (DECISIONS 454). Its clears before then keep "Jumped over it". */
export const OVER_FROM_S = 20;

/** Round 11 (first2): a showdown held behind the run's start (DirectorRun.callHeld) is said when the hold lifts only
 *  while its rider is still within this (m) of you, either way; further, the race is already decided and it is never
 *  said (its card, its line, its banner, its result). Run 2's capture: "Beat Your best in 120 m" with your best 31 m
 *  behind, a race to someone already beaten. */
export const SHOWDOWN_STALE_M = 15;

/** Round 11 (first2): a wipeout this far (m) before a graveyard, up to GRAVE_PAST past it, is a fall there: it is not
 *  survived ("Survived Tumbler's Gate" two seconds after a wipeout at Tumbler's Gate). */
export const GRAVE_FELL_M = 60;

/** Round 11 (clear5): a graveyard is said survived this far (m) past it, not GRAVE_PAST's 20, and a save there (the
 *  lantern's or a charm's) is a fall there too. Run 2's capture: "Survived Tumbler's Gate", then "Your lantern saved you"
 *  0.3 s later, the save 23 m past it. */
export const GRAVE_SURE_M = 40;

/** Seconds until an airborne sled comes down, marched over the real ground as the landing ring does
 *  (5 at most). Reads the sim and changes nothing in it. */
export function flightSeconds(sim: Sim): number {
  const s = sim.s;
  if (s.grounded) return 0;
  const g = sim.gravity;
  const step = 1 / 60;
  let x = s.x;
  let y = s.y;
  let z = s.z;
  let vy = s.vy;
  for (let t = step; t <= 5; t += step) {
    vy -= g * step;
    x += s.vx * step;
    y += vy * step;
    z += s.vz * step;
    if (y <= sim.course.ground(x, z)) return t;
  }
  return 5;
}
//
// Each frame, in order: the batch is pre-scanned (a landing's 'perfect' style comes before its land
// event, a bank before its bump, a lost combo before its crash, a slingshot before the pass it
// carries); New ground (so the 'you' wreck right on it is muted); duels; the race (passes, wipeouts,
// the lead); the sim events in order (stomps, near misses, drift releases, banks, finales, the
// crash); then the state beats (New best, Best combo pace, a friend beaten, kilometres, the stomp
// metronome, ghosts' tricks, the start-line call, mission and unlock pops); then Feel, the HUD and
// audio fields. After the crash the race is over (no race events), but the ghosts that were behind
// you ride on past your wreck: each one says so once (a passedBy beat with wreck: true). The finish
// line ends the race too: its frame is the race's last, and the coast after it is a lap of honour.

/** Round 12 (q1): run seconds from which the start-line call may come: after the reveal card, or once a held start is
 *  lifted, and never before the race arrives (raceFromS). */
export function callAtS(run: Pick<DirectorRun, 'callFromS' | 'hasReveal' | 'revealLeaveS' | 'raceFromS'>): number {
  return Math.max(run.callFromS ?? (run.hasReveal ? run.revealLeaveS + 0.3 : 0.6), run.raceFromS ?? 0);
}

export interface DirectorRun {
  mood: Mood;
  event: ChaosEvent;
  triggerZ: number;
  hasReveal: boolean;
  /** Seconds of run time until the reveal card leaves. */
  revealLeaveS: number;
  /** Round 11 (first2): the start-line call waits while this is true: the run's first gate comes first, and the mood's
   *  reveal after it (app.ts liftStart, then Director.liftStart). */
  callHeld?: boolean;
  /** Round 11 (first2): run seconds from which the start-line call may come, once a held start is lifted. */
  callFromS?: number;
  /** Round 12 (q1): run seconds the race arrives on this run (game/voice.ts RACE_FROM_S: run 2 at 6 s): the start-line
   *  call waits for it, so its card is not asked before it may stand and dropped. */
  raceFromS?: number;
  bestDistAtStart: number;
  /** Your best's finish time, seconds (null or absent: it did not finish). With one there is no
   *  distance to beat: the best's band and 'New ground' stand down, and your best is a time. */
  bestTimeAtStart?: number | null;
  /** The clock at each stage line on your best, seconds. */
  bestSplitsAtStart?: readonly number[] | null;
  bestScoreAtStart: number;
  bestComboAtStart: number;
  grudgeAtStart: { name: string; record: string; them: number; streak: number } | null;
  /** time: their finish in seconds; absent, they did not finish, and `distance` is the target. */
  friend: { name: string; distance: number; time?: number | null } | null;
  lifetimePassed: number;
  unlockLadder: Array<{ id: string; name: string; biome: BiomeId; need: number }>;
  /** Called at 2 Hz; returns missions newly met (progress.missionsCrossed). */
  missionsCrossed?: () => Array<{ id: string; text: string; reward: number }>;
  /** The mountain's graveyards (graveyards.ts, the cairns the world placed): ridden 20 m past alive,
   *  each is a graveyard beat once per run. */
  graveyards?: ReadonlyArray<Graveyard>;
  /** The run's marquee moments (marquee.ts), in order down the course. */
  marquee?: ReadonlyArray<Marquee>;
  /** Round 12 (q2, R1): the run's goal (game/goals.ts runGoal, app.ts this.goal): said once after the start-line call,
   *  by the call itself when it names the goal's rider (goalCall); its rider holds the pill in the last stretch. */
  goal?: RunGoal | null;
  /** The one of The Twelve this run races head to head, by the name on their track (DECISIONS 518): the line is won or
   *  lost to them, whatever the place in the rest of the field. */
  rival?: string | null;
  /** The start's one line is the app's own (a race with one of The Twelve, a Trial): no call and no goal's card after it. */
  said?: boolean;
}

export interface DirectorFrame {
  /** Round 8: what the field's rival rules decided this frame (rivals.ts: a showdown started, won or lost, a wisp
   *  stolen), the rider by its index in the run's tracks. Kept on `rivalEvents` for the lanes that draw them. */
  rivals?: readonly { tick: number; e: RivalEvent }[];
  /** 'finished': over the line, coasting (the results may be up). */
  phase: 'run' | 'crashed' | 'finished';
  /** Real seconds this frame (0 while frozen). */
  dt: number;
  sim: Sim;
  /** This frame's drained sim events, with the tick each came from. */
  events: ReadonlyArray<{ tick: number; e: SimEvent }>;
  /** This frame's race events (empty outside the run phase). */
  race: ReadonlyArray<RaceEvent>;
  tracks: ReadonlyArray<GhostTrack>;
  /** Ghost poses at the frame's render tick (sim.tick - 1 + alpha in a run). */
  poses: ReadonlyMap<number, GhostPose | null>;
  /** The rider's z as the app renders it this frame (lerpSnap's view.z, at the same render tick as
   *  the poses), so every gap the director measures (the rival pill's, the duels', the choir's) is on
   *  one time base. Omitted: sim.s.z, for poses at the integer tick. Against the integer tick the
   *  pill's gap was biased 0.41 m and jumped by more than 0.3 m on 83% of frames ('13 m' / '14 m'). */
  riderZ?: number;
  standings: { next: { track: GhostTrack; gap: number } | null; rank: number; of: number };
  /** passedThisRun.size after this frame's race bookkeeping. */
  passedThisRun: number;
  settledPassed: number;
  timeToLand: number;
  /** How far along the catch of a ghost's power-up is (0 to 1). */
  tuck?: number;
  airTicks: number;
  reduced: boolean;
}

export interface DirectorOutput {
  /** Reused array: consumers never keep it. */
  beats: Beat[];
  feel: Feel;
  /** HUD pill and FrameView.rival (C1/C11). gap: the gap as shown (C12, GapReadout: whole metres,
   *  held), the one number the pill (HudModel.nextGhost.gap) and the edge chip read; raw: the race
   *  maths' gap this frame. s (round 12, q2): in the last stretch (LAST_STRETCH_M), the gap in seconds, held (gapSecs):
   *  the pill and the edge chip read it in place of the metres. */
  rival: { id: number; gap: number; raw: number; s?: number } | null;
  /** The gap beside the place (DECISIONS 522; HudModel.nextGhost): the rider you race for the gate or by a friend's link,
   *  else the next ahead, or the next behind when you lead, however far. gap: as shown, held, in steps of 5 m from 40 m
   *  and 10 m from 100 m. s: in the last stretch, in seconds, held. */
  next: { id: number; gap: number; s?: number } | null;
  /** duel: a duel is open on the rival. hold: a duel's result holds the rival on its ghost (the
   *  director's RIVAL_HOLD_S, on its own clock): the HUD gates other ghosts' pill flashes on it. */
  hud: { stake: number; fuse: number; pace: boolean; duel: boolean; hold: boolean; bestIn: number | null; countdown: { event: ChaosEvent; metres: number } | null };
  /** choir: AudioFrame.choir, 0..3 ghosts you passed this run still riding within 150 m behind.
   *  drafting: in a slipstream or riding a slingshot's boost (intensity holds its boost term at 0). */
  audio: { flow: number; driftCharge: number; skillMult: number; skillChain: number; earnedFlow: number; race: number; duel: number; shoulder: { amt: number; pan: number } | null; fuse: number; streak: number; countIn: boolean; lift: number; choir: number; drafting: boolean };
}

/** Telemetry keeps the most recent entries of a run. */
const LOG_MAX = 4096;
/** Stomp hit-stop by streak (1, 2, 3, 4, 5+), seconds on the sim feed at 0.35. */
const STOMP_STOP = [0.13, 0.15, 0.17, 0.19, 0.19];
/** Round 12 (b1, the critics' recheck): the fall's stop's tag (TimeScale.cancelFeed ends it at the line). */
const FALL_STOP_TAG = 'fall';
const HITSTOP_SCALE = 0.35;
/** A max drift's release (tier 3) freezes the feed longer than a single stomp (STOMP_STOP[0]) and
 *  under a double: at 0.07 s it landed weaker than the stomp it outranks. Tiers 1 and 2 have none. */
const DRIFT3_STOP = 0.14;
/** A perfect landing this soon (ticks) after a yeti hop keeps the 'Yeti hop' title. */
const YETI_TITLE_TICKS = 90;
/** Wipeout news: a ghost ahead within this many metres, or behind within WIPE_BEHIND (no duel). */
const WIPE_AHEAD = 200;
const WIPE_BEHIND = 25;
/** A duel's result names that ghost's moment: its wreck passed or its wipeout this soon after (ticks)
 *  says nothing more. */
const DUEL_AFTER_TICKS = 120;
/** The lead beat: from this tick, with this many ghosts in the race; re-armed after losing it this long. */
const LEAD_TICKS = 600;
const LEAD_GHOSTS = 3;
const LEAD_REARM_TICKS = 300;
/** Round 11 (clear3): the lead is said once it has been held this long (ticks): a lead of half a second, lost to two
 *  riders in the next two, was "You took the lead" over 2nd, 3rd and 4th. */
const LEAD_HOLD_TICKS = 45;
/** Round 11 (clear3): a rider who passed you is not said passing you again this soon (ticks) with no pass of yours said
 *  between: "Old Wren passed you" twice in a second read as a repeat. */
const SAID_BY_TICKS = 600;
/** The start-line call: the rival (pill, C11 ring, chip) stays on its ghost this long (s), a quarter
 *  second under the HUD's call flash (CALL_MS, POP_DEFER.call), which starts a frame or more after the
 *  beat: held for the whole flash, the pill showed the call's ghost for 130 to 220 ms after the flash
 *  ended before it named the nearest rider. Given up when its ghost is not ready this long after its
 *  moment, or after the first track of the field got ready, whichever is later (a slow cold load had
 *  no track ready for 11 s, and the run never got its call). With no track ready at all it waits at
 *  most CALL_LATE_S. */
const CALL_HOLD_S = POP_DEFER.call / 1000 - 0.25;
const CALL_GIVE_UP_S = 6;
const CALL_LATE_S = 30;
/** A finale banner holds the queue this long (s). */
const FINALE_HOLD_S = 3;
/** A new mountain is a run's biggest news, and usually lands on a pass in a busy pack (often mid
 *  duel): it waits this long (s) for a clear moment, where a mission gives up after POP_DEFER.giveUp. */
const UNLOCK_GIVE_UP_S = 12;
/** A mission pop waits this long (s) for a clear moment, counted only while it is at the head of the
 *  queue (a mission met with the unlock waits its turn behind it without losing time: 'Pass a ghost'
 *  popped in only half of fresh first runs while its clock ran from the pass). */
const MISSION_GIVE_UP_S = 8;
/** Whatever waits, a pop more than this long (s) after its moment is dropped: late news is worse
 *  than none. */
const POP_LATE_S = 15;
/** After an unlock pop the next pop goes up as the unlock's banner leaves: it is on screen for
 *  UNLOCK_BANNER_S (notices TOAST_MS + 400), and the next arrives AFTER_UNLOCK_S later, inside its
 *  200 ms exit, so the band hands straight over and one banner shows at a time. With the usual
 *  POP_DEFER.spacing, 'Pass a ghost' (met on the same pass as the unlock) came 6 s after its pass
 *  and missed 4 of 30 short first runs. */
const UNLOCK_BANNER_S = 2.6;
const AFTER_UNLOCK_S = 0.1;
/** ...and no duel opens until a little after that, so a mission waiting behind the unlock goes up
 *  first (a duel opening 0.1 s before it, under the unlock's 2.5 s POP_BANNER_S, held 'Pass a ghost'
 *  a further 2.5 s on a phone run). */
const UNLOCK_DUEL_S = UNLOCK_BANNER_S + AFTER_UNLOCK_S + 0.1;
/** An open duel holds a waiting pop only this long (s) after it opened: the duel lives in the rival
 *  pill, the pop in the notice slot (opening duels ran 6 to 13 s and starved the first mission). */
const DUEL_POP_BLOCK_S = 2.5;
/** A duel's result keeps the rival (pill, C11 ring, chip) on its ghost this long (s), the pill's result
 *  flash, and no new duel opens meanwhile: the next one opens only once it can be named. The HUD's own
 *  hold mirrors it (hud.ts DUEL_HOLD_MS, on the wall clock): change the two together. out.hud.hold
 *  carries the director's (from the stamp's end when a landing stamp holds the flash, STAMP_S). */
const RIVAL_HOLD_S = 1.5;
/** The perfect-landing stamp holds every pass flash while it is up (fx.ts STAMP_MS): a duel's result
 *  that lands under it flashes once it has gone, so its hold starts there. Held from the beat, it ended
 *  0.6 s into the flash and the grudge's banner cut 'Held off' (s109). */
const STAMP_S = 1.5;
/** ...and a stamp landing over a result's flash this young (s) steps the flash back to play again once
 *  the stamp has gone (hud.ts REQUEUE_MS): its hold starts over there (s214: the banner went up over
 *  'Duel won fox84' replaying 3.7 s late). */
const REQUEUE_S = 0.45;
/** Your best beaten in a duel, the crossing already behind you: its 'Passed Your best' waits this long
 *  (s) at most, once the result's hold is over, for it to be clear behind you (C12's level band).
 *  Pushed with the result, it claimed a pass at the 8 s cap that had not happened ('PASSED Your best',
 *  then 'Your best neck and neck', then 'PASSED Your best' again for real). */
const YOU_CLEAR_S = 6;
/** A chained pass's strong flash in the rival pill (ticks; hud.ts STRONG_MS 1,500). */
const BURST_FLASH_TICKS = 90;
/** Once no duel holds a waiting grudge settle, bursts and a pop's banner hold it at most this long (s):
 *  a pass streak through the bunch kept it back, a mission went up first, and the banner came 5.3 s
 *  after its pass. */
const SETTLE_BURST_MAX_S = 3;
/** The rival pill never names a wreck or a ghost further back than this (m). */
const RIVAL_BEHIND_M = 150;
/** The guard of a gate, this far behind you, gives the corner's gap to the next to catch or on your heels, and has it
 *  back within the second (m). */
const GUARD_LEAVE_M = 20;
const GUARD_BACK_M = 12;
/** New best this soon (s) after New ground waits that long after it: each gets its own moment. */
const NEW_GROUND_GAP_S = 1.2;
/** While a pop waits, a new duel opens no sooner than this (s) after the last one resolved: in a
 *  bunched pack one duel opened 0.02 s after another for 22 s straight, and the run's unlock (and a
 *  mission) never found the 1.4 s of quiet they wait for. */
const DUEL_POP_GAP_S = 2.2;
/** ...and no duel opens under a pop's banner (notices TOAST_MS 2,200 plus its exit): the banner band
 *  covers the race row, so an opening duel there would never be seen. The grudge's banner (GRUDGE_MS
 *  2,000 plus its exit) holds duels and pops as long, a nemesis's (NEMESIS_MS 2,600) NEMESIS_BANNER_S. */
const POP_BANNER_S = 2.5;
const NEMESIS_BANNER_S = 2.9;
/** New best this soon after New ground waits until this long (s) after it. New best crossed by a bank
 *  (or due while one is on screen) waits for the bank's whole cash-in, its tier's BANK_MS (stake.ts):
 *  under a 1,900 ms 'NEW BEST COMBO' bank a 1.25 s wait printed 'new best' twice. */
const NEW_BEST_DEFER_S = 1.25;
/** Ghost tricks: whispered within this window (m, ahead/behind), at most one per WHISPER_S. */
const TRICK_AHEAD = 60;
const TRICK_BEHIND = 20;
const WHISPER_S = 1.5;
/** Flow display (the sim's flow is untouched). Earned from skill moves only: a draft or a slingshot is
 *  the pack's speed (a novice drafting and slinging through the start bunch reached the beat at 13.5 s
 *  of a first run). 'In the flow' at 2.9 with 3 kinds: the shown flow approaches the sim's whole-number
 *  targets from below, so a chain of 12 to 15 sat on 2.99999 under a 3.0 line and live skilled play
 *  never fired it. The glow is full at FLOW_FULL (3.5). From FLOW_SNUFF_MIN shown, a bump, a sketchy
 *  landing or a lost combo snuffs it (the flow it earned goes out; earning starts over). */
const FLOW_SMOOTH_S = 0.2;
const FLOW_IN_AT = 2.9;
const FLOW_IN_KINDS = 3;
/** ...one of them a trick: a spin or flip in the air, or a gate. The pack's drafting holds the combo
 *  open, so jumps, landings, carves and near misses alone piled up a novice's flow: 3 of 22 first
 *  runs named the beat on air, clean and perfect landings (the glow still shows what they earned). */
const FLOW_IN_TRICKS: ReadonlySet<StyleKind> = new Set<StyleKind>(['spin', 'flip', 'trick', 'gate']);
const FLOW_SNUFF_MIN = 1.2;
const SNUFF_S = 0.15;
const FLOW_PULSE_S = 0.3;
/** Audio lifts: New ground for the rest of the run, an avalanche escape decaying over 8 s. */
const LIFT_NEW_GROUND = 0.08;
const LIFT_AVALANCHE = 0.2;
const LIFT_AVALANCHE_S = 8;
/** The stomp metronome: downward crossings of timeToLand (s) and their ladder steps. */
const TICK_AT = [0.6, 0.45, 0.3, 0.15];
const TICK_STEP = [2, 3, 4, 5];
const SHOULDER_M = 10;
const SHOULDER_ASIDE_M = 7;
/** The ghost choir: passed ghosts still riding this close behind you (m) sing, at most CHOIR_MAX. */
const CHOIR_BEHIND = 150;
const CHOIR_MAX = 3;
/** A ghost riding past your wreck has gone by once it leads it by this much (m): the race's own
 *  hysteresis (ghosts.ts race), so a wreck pass reads like a live one. */
const WRECK_PASS_M = 0.8;
/** Round 8: a charm gate is named this far out (m), about 7 s at cruise and 6 at the cap: the arches' outlines read
 *  from about 150 m, so the line comes first. A run that starts nearer than GATE_CALL_LATE_M names none. */
const GATE_CALL_M = 280;
const GATE_CALL_LATE_M = 60;

function styleTone(kind: string, points: number): StyleTone {
  if (kind === 'perfect') return 'perfect';
  if (points >= 300 || kind === 'flip' || kind === 'spin' || kind === 'trick' || kind === 'yetiHop' || kind === 'avalanche') return 'big';
  return 'normal';
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** A survived wipeout's one short line: what it cost. The free stretch costs nothing. */
/** Round 12, the window (Director.lineStep, the critics' recheck2 d1): a rider grounded this high over the course's base
 *  (m) is up on Gablefall's roofs, as the bot's lampAim reads it. The street stands at 0 and the roofs at 6 m or more;
 *  only the drifts between are in the band, and a rider read on the ground alone changes ground there and nowhere else
 *  (scripts/r12/f3-ground-lab.ts: 8 rides from 1,400 to 1,720 m, 3 changes, each a climb or a drop). */
export const LINE_ROOF_H = 2;

/** Whether a line is on the ground of a rider last grounded on `roofSide` (Director.roofSide): a roof line for a rider on
 *  the roofs of its side, a street line for one on the street, and every other line for everyone. */
export function onLineGround(ln: Pick<LampLine, 'ground' | 'side'>, roofSide: -1 | 0 | 1): boolean {
  if (ln.ground === 'roof') return roofSide === ln.side;
  if (ln.ground === 'street') return roofSide === 0;
  return true;
}

export function tumbleText(free: boolean, left: number): string {
  if (free) return tr('say.tumble');
  return tr('say.tumbleLeft', { n: Math.max(0, left) });
}

function trickWord(halfTurns: number, flips: number): string | null {
  if (flips > 0) return flipWords(flips);
  if (halfTurns > 0) return nm('trick.call.spin', { deg: halfTurns * 180 });
  return null;
}

interface Pop {
  beat: BeatOf<'missionPop'> | BeatOf<'unlockPop'>;
  /** Run clock when it was met (the hard cap counts from here). */
  since: number;
  /** Seconds it has waited at the head of the queue (the give-up clock). */
  waited: number;
}

export class Director {
  readonly time: TimeScale;
  /** Round 12 (b1, R3): the finish's eased clock. The app steps it each frame over the line (its tick poses the ghosts);
   *  the world reads it through Feel. A new run resets it. */
  readonly finish = new FinishClock();
  /** Round 12 (b1, R3): the close finish at this run's line, or null. */
  private close: Feel['close'] = null;
  /** A mirrored run (the modes lane): the picture is flipped, so a gate's offers are named left to right as the
   *  player sees its arches, the sim's order turned round. */
  mirrored = false;
  /** Telemetry ring (window.__gs.director.log), cleared on beginRun. */
  readonly log: BeatLogEntry[] = [];
  private readonly shown = new Set<number>();
  private readonly beats: Beat[] = [];
  private readonly feel: Feel = { ...IDLE_FEEL };
  private readonly out: DirectorOutput;
  private readonly simEvents: SimEvent[] = [];
  private readonly streak = new StompStreak();
  private readonly duels = new DuelTracker();
  private readonly finales = new FinaleTracker();
  private readonly extras = new ExtraGifts();
  private run: DirectorRun | null = null;
  /** Real seconds of this run (frozen frames excluded). */
  private clock = 0;
  private lastTick = 0;
  /** The latest landing's tricks, for the spin and flip labels. */
  private lastLand: { halfTurns: number; flips: number } | null = null;
  /** Round 12 (q2): a window run's clears in this flight, their points, said at its landing (sayOver). */
  private overHeld: number | null = null;
  /** Round 12 (q2, decision 3 at the critics' recheck): a crash or a fall since the last takeoff: the sim keeps a flight's
   *  list until a landing, so a landing after it names nothing from the list (the critic's n6). */
  private overFell = false;
  /** Round 12 (q2): the goal's rider holds the pill in the last stretch (GOAL_HOLD_S in, GOAL_LEAVE_S out). */
  private goalHeld = false;
  /** Round 12 (q2, k2): the goal's rider behind has given the pill to a rider just ahead (GOAL_AHEAD_S, GOAL_BACK_S), and
   *  since when no rider has been ahead within GOAL_BACK_S (-1: one is). */
  private goalYield = false;
  private goalYieldOut = -1;
  /** Round 12 (q2): the rival's gap in seconds in the last stretch, held (gapSecs): whose, the figure, since when. */
  private readonly secs = { id: -1, v: Number.NaN, at: -1e9 };
  private lastReleaseTier = 0;
  private yetiHopTick = -1e9;
  private grudgeDone = false;

  // Race.
  private readonly ledBy2m = new Set<number>();
  private readonly passedYou = new Set<number>();
  private lastSlingTick = -1e9;
  /** The latest boost was a slingshot (cleared once its pool runs dry or another boost comes). */
  private slingBoost = false;
  private lastShownPassTick = -1e9;
  private chainN = 0;
  private ladderN = 0;
  private leadArmed = true;
  private leadLost = 0;
  /** Round 11 (clear3): ticks held in the lead (LEAD_HOLD_TICKS), and the riders whose pass of you went unsaid (a
   *  start-line jostle, inside a duel): winning that place back is no news either. */
  private leadFor = 0;
  private unsaidBy = new Set<number>();
  /** Round 11 (clear3): riders whose pass of you was said, and when, with none of yours said since (SAID_BY_TICKS). */
  private saidBy = new Map<number, number>();
  private leading = false;
  private call: { id: number; at: number } | null = null;
  private callDone = false;
  /** Round 12 (q2, R1): the run's goal has been said (by the call, or its own card), or will not be. */
  private goalDone = false;
  /** A field is lined up for the start-line call but its ghost is not ready yet (pops wait for it). */
  private callWaiting = false;
  /** Run clock when the first track of the field was ready (-1 until then). */
  private fieldReadyAt = -1;
  /** The nearest ghost the pill named last frame (held through a bunched pack), and since when. */
  private heldNext: number | null = null;
  private heldSince = -1e9;
  /** The duel just resolved: the rival stays on its ghost until `until` (run clock). */
  private rivalHold: { id: number; until: number } | null = null;
  /** Round 8: the charm gates already named as they came up, and the showdown under way (its ghost's entry id). */
  private readonly gatesCalled = new Set<number>();
  private showdownId: number | null = null;
  /** Round 11 (first2): a showdown that started while the run's start was held for its first gate (DirectorRun.callHeld):
   *  its start beat (its race card) is said once the hold is lifted, so a race card and the gate never share the start. */
  private heldShowdown: BeatOf<'showdown'> | null = null;
  /** Round 11 (first2): a held showdown never said (SHOWDOWN_STALE_M): its rider's entry id, and the tick a quiet one was
   *  won (its points' line, the sim's style a tick on, is quiet too). */
  private quietShowdown: number | null = null;
  private quietWonTick = -1e9;
  /** Round 11 (first2): the lit cells as the last frame ended (-1 before a run's first frame). */
  private cellsSeen = -1;

  /** Round 11 (first2): a race to a line of light is on (said or held): the wake's tip waits, as "Stay in their wake"
   *  under "Beat Old Wren in 310 m" read as two orders at once. */
  get bannerRace(): boolean {
    return this.showdownId !== null;
  }
  /** Run clock when the open duel opened. */
  private duelOpenAt = -1e9;
  /** Sim tick each ghost's duel last resolved won or held off. */
  private readonly duelEnd = new Map<number, number>();
  /** Slung passes in the current burst (one slingshot through the pack is one growing moment). */
  private slungN = 0;
  private lastSlungPassTick = -1e9;
  /** Gifts the grudge's passes and settle have credited this run (its premium is paid once). */
  private grudgePaid = 0;
  /** The grudge's settle, decided (and paid for) but held while another moment owns the race row: an
   *  open duel, a duel result's hold, a slung or chain burst still counting, a pop's banner. The rose
   *  banner covers the race row for 2.2 s, and on second runs it landed on the opening duel's result
   *  and on 'Slung past Your best' in the start bunch, which then never showed. */
  private settleWait: BeatOf<'grudgeSettled'> | null = null;
  /** Run clock since which no duel (open, or its result's hold) holds the waiting settle. */
  private settleFreeAt = -1e9;
  /** Run clock until which the grudge's banner covers the race row (no duel opens, no pop goes up). */
  private settleBannerUntil = -1e9;
  /** Your best's 'Passed Your best' after a duel resolved neck and neck (YOU_CLEAR_S). */
  private youClear: { id: number; until: number } | null = null;
  /** When the duel's 'Passed Your best' went up (a waiting settle lets it flash first). */
  private youPassAt = -1e9;
  /** Your best's ghosts edged past in a muted start-line jostle: rides your own line, so the jostle at
   *  2 s used up its first pass and the real overtake later read 'Took back Your best' for 0 gifts. Its
   *  next pass is still its first (pays the base, reads 'Passed Your best'). */
  private readonly youJostled = new Set<number>();
  /** The rider's z on the poses' time base this frame (DirectorFrame.riderZ, else sim.s.z). */
  private rz = 0;
  /** The rival's gap as shown (C12): the pill and the edge chip read this one held number. */
  private readonly gapRead = new GapReadout();
  /** The corner's gap: its own held figure, seconds and rider (nextRider). */
  private readonly nextRead = new GapReadout(true);
  private readonly nextSecs = { id: -1, v: Number.NaN, at: -1e9 };
  private nextId: number | null = null;
  private nextSince = -1e9;

  // Milestones.
  private newGroundTick = -1e9;
  private newGroundAt = -1;
  private newBestDone = false;
  private newBestAt = -1;
  private paceDone = false;
  private friendDone = false;
  private kmDone = 0;
  /** The next marquee moment, the one being ridden (-1 none), and what stood at its start. */
  private mqNext = 0;
  private mqIn = -1;
  private mqLights = 0;
  private mqHits = 0;
  /** Round 11: the last lamplit line whose card went up (its index, -1 none). */
  private lineCalled = -1;
  /** Round 12, the window (lineStep): the roofs the rider was last seen on the ground of (1 right, -1 left), 0 the street. */
  private roofSide: -1 | 0 | 1 = 0;
  /** The slow hero frame (shots.ts): the course its leap was planned for, the leap, the tick the frame
   *  starts and the tick it ends (-1 none), and whether this run has had it. */
  private shotCourse: unknown = null;
  private heroLeap: Shot | null = null;
  private apexTick = -1;
  private apexOut = -1;
  private apexDone = false;
  /** Hits so far this run: wards, wipeouts and bumps (a moment is clean with none inside it). */
  private hits = 0;
  /** Wards and wipeouts this run (a clean finish has none). */
  falls = 0;
  /** What each moment came to this run, for the results and mastery. */
  readonly marqueeDone: Array<{ key: string; name: string; took: number; total: number; clean: boolean; won: boolean }> = [];
  private avalancheAt = -1;
  private bestBank = 0;
  /** Run clock until which a bank's cash-in is on screen (New best waits for it). */
  private bankUntil = -1;

  // Flow and skill.
  private skillChain = 0;
  /** The skill moves earning the shown flow: the combo's skill chain since its start or the last snuff. */
  private flowChain = 0;
  private perfects = 0;
  private readonly kinds = new Set<StyleKind>();
  private earnCap = 0;
  private flowShown = 0;
  private flowInDone = false;
  private snuffAt = -1;
  private snuffFrom = 0;
  private pulseAt = -1;

  // Crash.
  private crashT = -1;
  /** The line has been crossed: the race ended on that frame. */
  private lineCrossed = false;
  private finishT = -1;
  /** The pack past your wreck: each ghost that was riding behind you on the first crashed frame, with
   *  its gap to the wreck last frame (m, - = behind), until it rides past (or stops). */
  private readonly wreckBehind = new Map<number, number>();
  /** The first crashed frame has recorded who was behind. */
  private wreckSeen = false;
  private wreckN = 0;

  // Pops.
  private readonly pops: Pop[] = [];
  private readonly unlockDone = new Set<string>();
  private teased = false;
  private pollAt = 0;
  private lastPopAt = -1e9;
  /** The last pop was an unlock: the next follows as its banner leaves (UNLOCK_BANNER_S). */
  private lastPopUnlock = false;
  private lastStompAt = -1e9;
  private lastPassAt = -1e9;
  private lastNewsAt = -1e9;
  private lastFinaleAt = -1e9;
  private lastDuelEndAt = -1e9;
  /** 'In the flow' was named: a pop waits POP_DEFER.flow after it (the line waits out a stamp first),
   *  until that combo's flow is over (a new combo or a snuff). */
  private lastFlowAt = -1e9;

  // Ghost tricks and the stomp metronome.
  private readonly cursors = new Map<number, number>();
  private lastWhisperAt = -1e9;
  private readonly ticked = [false, false, false, false];
  private prevTtl = NaN;

  // Graveyards survived this run (index into run.graveyards) and the choir: ghosts you passed with a
  // shown, live pass or beat in a duel (the jostle and the wreck pass never sing).
  private readonly gravesDone = new Set<number>();
  /** Round 11 (first2): the distance of this run's last wipeout. */
  private fellAt = -1e9;
  private readonly choirIds = new Set<number>();

  /** reduced: prefers-reduced-motion, handed to the time scale (the app also reads it into each frame). */
  constructor(reduced: () => boolean) {
    this.time = new TimeScale(reduced);
    this.out = {
      beats: this.beats,
      feel: this.feel,
      rival: null,
      next: null,
      hud: { stake: 0, fuse: 0, pace: false, duel: false, hold: false, bestIn: null, countdown: null },
      audio: { flow: 0, driftCharge: 0, skillMult: 1, skillChain: 0, earnedFlow: 0, race: 0, duel: 0, shoulder: null, fuse: 0, streak: 0, countIn: false, lift: 0, choir: 0, drafting: false },
    };
  }

  /** Ghost ids passed with a shown (non-muted) pass this run. */
  get shownPasses(): ReadonlySet<number> {
    return this.shown;
  }

  /** The run's best stomp streak. */
  get bestStreak(): number {
    return this.streak.best;
  }

  /** The grudge was settled this run (its grudgeSettled beat fired): a shown pass of it, a duel with
   *  it won or held off, or riding past where its whole run ended. The save's settlement reads this
   *  as 'passed', so the results never settle a grudge the run did not show settled (a start-line
   *  jostle past it is no overtake). A settle still held for its moment is not yet: the crash pushes
   *  it first. */
  get grudgeSettled(): boolean {
    return this.grudgeDone && this.settleWait === null;
  }

  /** A results line for an event the run never reached ('The yeti was 220 m away.'), else null. */
  eventNote(sim: Sim): string | null {
    return this.finales.eventNote(sim);
  }

  /** Ghosts that have ridden past your wreck since the crash (their passedBy beats said so). */
  get wreckPassed(): number {
    return this.wreckN;
  }

  /** A ghost that was behind you at the crash still rides within `near` metres behind the wreck, as
   *  of the last frame: the results wait for it to go by (the app caps the wait, CRASH_PACK_MAX_MS). */
  wreckPending(near = CRASH_PACK_NEAR_M): boolean {
    if (this.wreckBehind.size === 0) return false;
    for (const gap of this.wreckBehind.values()) if (gap >= -near) return true;
    return false;
  }

  /** The results are up: the crash beat is over, and the ghosts still to ride past the wreck go by
   *  without a word (the card owns the screen and its sounds). */
  endCrash(): void {
    this.wreckBehind.clear();
    this.wreckSeen = true;
  }

  /** Marquee moments: the title as one comes up (about two seconds out), the score as it is ridden out. */
  private marqueeStep(sim: Sim): void {
    const list = this.run?.marquee;
    if (!list) return;
    const s = sim.s;
    if (this.mqIn >= 0) {
      const m = list[this.mqIn];
      if (sim.distance >= m.z1 || s.finished) {
        const took = sim.stats.lights - this.mqLights;
        const clean = this.hits === this.mqHits;
        const won = (sim.stats.momentMask & (1 << m.index)) !== 0;
        this.marqueeDone.push({ key: m.key, name: m.name, took, total: m.total, clean, won });
        this.push({ type: 'marquee', tick: sim.tick, phase: 'exit', key: m.key, name: m.name, verb: m.verb, line: m.line, cam: m.cam, light: m.light, side: m.side, took, total: m.total, clean, won }, sim);
        this.mqIn = -1;
      }
      return;
    }
    const m = list[this.mqNext];
    if (!m || s.finished) return;
    if (sim.distance >= m.z0 - Math.max(20, s.speed * 2.2)) {
      this.mqIn = this.mqNext++;
      this.mqLights = sim.stats.lights;
      this.mqHits = this.hits;
      this.push({ type: 'marquee', tick: sim.tick, phase: 'enter', key: m.key, name: m.name, verb: m.verb, line: m.line, cam: m.cam, light: m.light, side: m.side, took: 0, total: m.total, clean: true, won: false }, sim);
    }
  }

  /** Round 11: a lamplit line comes into sight. Its card goes up about four seconds out (140 m at the least), so it is
   *  read while the lamps are still small, and has become the chip that counts before the rider reaches the gap.
   *  Round 12, the window (f3, the critics' p7 and recheck2 d1): Gablefall's street line hangs down the cobbles from
   *  1,590 m and round 11's roof line on the roofs from 1,706 m. One card for each, in turn, gave a rider up on the
   *  roofs the street line's card and the roof line's only 1.5 s out; a card for the next line once the first's was up
   *  put the roof's at the street line's door, read as the street's. So a street or roof line's card goes up only for a
   *  rider on its ground (onLineGround): a rider on the roofs has the roof line's four seconds out, the street line's
   *  passing with none, and a rider on the street the street line's, and the roof line's only once up there. Every
   *  other line is everyone's, as before. Round 11's runs card as they did, tick for tick. */
  private lineStep(sim: Sim): void {
    const m = sim.mx;
    if (!m || m.lineAt >= m.lines.length) return;
    if (!sim.w) {
      if (m.lampAt === 0) this.cardLine(sim, m.lines[m.lineAt]);
      return;
    }
    // (Read on the ground only: a jump off the cobbles is not the roofs.)
    const s = sim.s;
    if (s.grounded && s.tumble === 0 && !s.crashed) {
      this.roofSide = s.y - sim.course.baseY(s.z) >= LINE_ROOF_H ? (s.x >= sim.course.centerX(s.z) ? 1 : -1) : 0;
    }
    // The line in hand while it waits for its first lamp, then the one after it: the first on the rider's ground.
    for (let k = m.lineAt; k < m.lines.length && k <= m.lineAt + 1; k++) {
      const ln = m.lines[k];
      if ((k === m.lineAt && m.lampAt !== 0) || ln.index <= this.lineCalled || !onLineGround(ln, this.roofSide)) continue;
      this.cardLine(sim, ln);
      return;
    }
  }

  /** A line's card, once it is four seconds out (140 m at the least), and never inside 25 m. */
  private cardLine(sim: Sim, ln: LampLine): void {
    if (ln.index <= this.lineCalled) return;
    const s = sim.s;
    const ahead = ln.lamps[0].z - s.z;
    if (s.finished || ahead > Math.max(140, s.speed * 4)) return;
    this.lineCalled = ln.index;
    // (A line already on top of the rider, after a fall or a revive, gets no card: its chip still counts.)
    if (ahead < 25) return;
    this.push({ type: 'lamplit', tick: sim.tick, phase: 'near', line: ln.index, n: 0, of: ln.lamps.length, why: null, ground: ln.ground, side: ln.side }, sim);
  }

  /** The slow hero frame at the top of the biggest leap's flight (round 7). Leaving that lip, the flight is
   *  marched over the real ground: one long enough gets the frame at about two fifths of the way, never
   *  inside its last half second, so the landing is judged at full speed. Once a run. The beat goes out
   *  under reduced motion too; only the slow motion is dropped. */
  private heroFrameStep(sim: Sim, evs: readonly SimEvent[], motion: boolean): void {
    if (this.shotCourse !== sim.course) {
      this.shotCourse = sim.course;
      // (A course with no leaps to read, as a test's stand-in, has no frame.)
      this.heroLeap = Array.isArray(sim.course.leaps) ? (planShots(sim.course).find((q) => q.kind === 'wide') ?? null) : null;
    }
    const leap = this.heroLeap;
    if (!leap) return;
    const s = sim.s;
    const up = !s.grounded && !s.crashed && s.tumble === 0 && !s.finished;
    if (!this.apexDone && s.z >= leap.z0 && s.z <= leap.at + HERO_LIP_PAST) {
      for (const e of evs) {
        if (e.type !== 'takeoff') continue;
        const flight = flightSeconds(sim);
        if (flight < HERO_MIN_FLIGHT) break;
        const inS = Math.max(HERO_IN_MIN, Math.min(flight * HERO_AT, flight - APEX_S - HERO_HOME));
        this.apexDone = true;
        this.apexTick = sim.tick + Math.round(inS * 60);
        this.push({ type: 'heroFrame', tick: sim.tick, phase: 'lip', key: leap.key, inS, secs: APEX_S }, sim);
        break;
      }
    }
    if (this.apexTick >= 0 && (!up || sim.tick >= this.apexTick)) {
      this.apexTick = -1;
      if (up) {
        if (motion) this.time.curve(APEX_CURVE, 'render');
        this.apexOut = sim.tick + Math.round(APEX_S * 60);
        this.push({ type: 'heroFrame', tick: sim.tick, phase: 'apex', key: leap.key, inS: 0, secs: APEX_S }, sim);
      } else this.push({ type: 'heroFrame', tick: sim.tick, phase: 'out', key: leap.key, inS: 0, secs: 0 }, sim);
    } else if (this.apexOut >= 0 && (!up || sim.tick >= this.apexOut)) {
      this.apexOut = -1;
      this.push({ type: 'heroFrame', tick: sim.tick, phase: 'out', key: leap.key, inS: 0, secs: 0 }, sim);
    }
  }

  /** Round 11 (first2): a run's start held for its first gate is lifted (app.ts liftStart): the start-line call may come
   *  once a reveal shown now (`leaveS` until it leaves, 0 with none) has gone. */
  liftStart(leaveS: number): void {
    const r = this.run;
    if (!r || !r.callHeld) return;
    r.callHeld = false;
    r.callFromS = this.clock + (leaveS > 0 ? leaveS + 0.3 : 0);
  }

  beginRun(r: DirectorRun): void {
    this.run = r;
    this.log.length = 0;
    this.shown.clear();
    this.clock = 0;
    this.lastTick = 0;
    this.lastLand = null;
    this.overHeld = null;
    this.overFell = false;
    this.secs.id = -1;
    this.lastReleaseTier = 0;
    this.yetiHopTick = -1e9;
    this.grudgeDone = false;
    this.streak.reset();
    this.duels.reset();
    this.finales.begin(r.event, r.triggerZ);
    this.extras.reset();
    this.ledBy2m.clear();
    this.passedYou.clear();
    this.lastSlingTick = -1e9;
    this.slingBoost = false;
    this.lastShownPassTick = -1e9;
    this.chainN = 0;
    this.ladderN = 0;
    this.leadArmed = true;
    this.leadLost = 0;
    this.leadFor = 0;
    this.unsaidBy.clear();
    this.saidBy.clear();
    this.leading = false;
    this.call = null;
    this.callDone = false;
    this.goalDone = false;
    this.goalHeld = false;
    this.goalYield = false;
    this.goalYieldOut = -1;
    this.callWaiting = false;
    this.fieldReadyAt = -1;
    this.heldNext = null;
    this.heldSince = -1e9;
    this.rivalHold = null;
    this.gatesCalled.clear();
    this.showdownId = null;
    this.heldShowdown = null;
    this.quietShowdown = null;
    this.quietWonTick = -1e9;
    this.cellsSeen = -1;
    this.duelOpenAt = -1e9;
    this.duelEnd.clear();
    this.slungN = 0;
    this.lastSlungPassTick = -1e9;
    this.grudgePaid = 0;
    this.settleWait = null;
    this.settleFreeAt = -1e9;
    this.settleBannerUntil = -1e9;
    this.youClear = null;
    this.youPassAt = -1e9;
    this.gapRead.reset();
    this.nextRead.reset();
    this.nextSecs.id = -1;
    this.nextId = null;
    this.nextSince = -1e9;
    this.youJostled.clear();
    this.newGroundTick = -1e9;
    this.newGroundAt = -1;
    this.newBestDone = false;
    this.newBestAt = -1;
    this.paceDone = false;
    this.friendDone = false;
    this.kmDone = 0;
    this.mqNext = 0;
    this.mqIn = -1;
    this.lineCalled = -1;
    this.roofSide = 0;
    this.apexTick = this.apexOut = -1;
    this.apexDone = false;
    this.hits = 0;
    this.falls = 0;
    this.marqueeDone.length = 0;
    this.avalancheAt = -1;
    this.bestBank = 0;
    this.bankUntil = -1;
    this.resetSkill();
    this.flowShown = 0;
    this.pulseAt = -1;
    this.crashT = -1;
    this.lineCrossed = false;
    this.finishT = -1;
    this.finish.reset();
    this.close = null;
    this.resetWreck();
    this.pops.length = 0;
    this.unlockDone.clear();
    this.teased = false;
    this.pollAt = 0;
    this.lastPopUnlock = false;
    this.lastPopAt = this.lastStompAt = this.lastPassAt = this.lastNewsAt = this.lastFinaleAt = this.lastDuelEndAt = this.lastFlowAt = -1e9;
    this.cursors.clear();
    this.lastWhisperAt = -1e9;
    this.ticked.fill(false);
    this.prevTtl = NaN;
    this.gravesDone.clear();
    this.fellAt = -1e9;
    this.choirIds.clear();
    Object.assign(this.feel, IDLE_FEEL);
  }

  /** Resets the streak, the flow cap, the skill chain, the time scale (the crash curve) and the pack
   *  past the wreck (the ghosts ride again from where they were); keeps the run's snapshots, passes,
   *  milestones and the popped set. */
  revive(): void {
    this.streak.revive();
    this.duels.crash();
    this.finales.revive();
    this.time.reset();
    this.resetSkill();
    this.flowShown = 0;
    this.crashT = -1;
    this.resetWreck();
    this.newBestAt = -1;
    this.rivalHold = null;
    this.youClear = null;
    this.ticked.fill(false);
    this.prevTtl = NaN;
  }

  private resetWreck(): void {
    this.wreckBehind.clear();
    this.wreckSeen = false;
    this.wreckN = 0;
  }

  private resetSkill(): void {
    this.skillChain = 0;
    this.flowChain = 0;
    this.perfects = 0;
    this.kinds.clear();
    this.earnCap = 0;
    this.flowInDone = false;
    this.lastFlowAt = -1e9;
    this.snuffAt = -1;
  }

  /** Round 8: the rival rules' events of the last frame (rivals.ts), as they came: for the lanes that draw the
   *  showdown's marker and the steal. No beat or UI of the director's own yet. */
  readonly rivalEvents: { tick: number; e: RivalEvent }[] = [];

  step(f: DirectorFrame): DirectorOutput {
    const beats = this.beats;
    beats.length = 0;
    const sim = f.sim;
    this.rivalEvents.length = 0;
    if (f.rivals) this.rivalEvents.push(...f.rivals);
    // (Round 11, clear5: a showdown never said, won this frame, wins in silence even when the sim's own line for it comes
    // in the same frame: the style lines below are read before rivalsAndGates marks the quiet win. Clear4's third reading
    // had "First to the pillars +1,100" with no race card and no line before it, the race held behind the run's start and
    // its rider 17 m back when the hold lifted.)
    for (const { tick, e } of this.rivalEvents) {
      if (e.type !== 'showdown' || e.phase !== 'won') continue;
      const id = f.tracks[e.rival]?.entry.id;
      if (id !== undefined && (this.quietShowdown === id || this.heldShowdown?.ghost.id === id)) this.quietWonTick = tick;
    }
    const s = sim.s;
    const run = this.run;
    const dt = Math.max(0, f.dt);
    this.clock += dt;
    const now = this.clock;
    const dTicks = Math.max(0, sim.tick - this.lastTick);
    this.lastTick = sim.tick;
    const live = f.phase === 'run' && !s.crashed;
    const haunted = run !== null && run.mood === Mood.Haunted;
    const motion = !f.reduced;
    // Every gap to a ghost pose is taken against the rider on the poses' own time base.
    const rz = f.riderZ !== undefined && Number.isFinite(f.riderZ) ? f.riderZ : s.z;
    this.rz = rz;

    // ---- Pre-scan the batch.
    const evs = this.simEvents;
    evs.length = 0;
    let lostStake = 0;
    const bumpTicks: number[] = [];
    const bankTicks: number[] = [];
    for (const p of f.events) {
      evs.push(p.e);
      const e = p.e;
      if (e.type === 'boost') {
        if (e.source === 'slingshot') this.lastSlingTick = Math.max(this.lastSlingTick, p.tick);
        this.slingBoost = e.source === 'slingshot';
      } else if (e.type === 'comboBank') bankTicks.push(p.tick);
      else if (e.type === 'bump') bumpTicks.push(p.tick);
      else if (e.type === 'comboLost') lostStake = e.points;
    }

    // Who has ever led you by 2 m (a start-line jostle is an edge past one that never did).
    if (live) {
      for (const t of f.tracks) {
        const p = f.poses.get(t.entry.id);
        if (p && !p.done && p.z - rz >= 2) this.ledBy2m.add(t.entry.id);
      }
    }

    // ---- New ground first: the 'you' wreck that sits right on it is then muted (it owns the beat).
    const line = this.bestLine();
    if (live && run && this.newGroundAt < 0 && line >= 150 && sim.distance > line) {
      this.newGroundAt = now;
      this.newGroundTick = sim.tick;
      this.push({ type: 'newGround', tick: sim.tick, z: line, say: { label: tr('say.newGround'), points: 0, tone: 'best' } }, sim);
    }

    // ---- Duels, stepped with whole sim ticks.
    const resolved = new Map<number, 'won' | 'heldOff'>();
    if (live) {
      const gaps: Array<{ id: number; gap: number; live: boolean; over: boolean }> = [];
      for (const t of f.tracks) {
        if (!t.ready) continue;
        const p = f.poses.get(t.entry.id);
        if (!p) continue;
        // Over the finish line it is out of the fight, and it won: a duel never reads that as a wreck.
        gaps.push({ id: t.entry.id, gap: p.z - rz, live: !p.done && !p.finished, over: p.finished });
      }
      // A duel's result holds the rival on its ghost (the pill's flash): the next opens once it can be named.
      // A grudge settle waiting its turn goes first, and no duel opens under its banner.
      const holding = this.rivalHold !== null && now < this.rivalHold.until;
      const canOpen =
        !holding &&
        this.settleWait === null &&
        now >= this.settleBannerUntil &&
        (this.pops.length === 0 || now - this.lastDuelEndAt >= DUEL_POP_GAP_S) &&
        now - this.lastPopAt >= (this.lastPopUnlock ? UNLOCK_DUEL_S : POP_BANNER_S);
      for (const d of this.duels.step(dTicks, sim.tick, gaps, canOpen)) {
        const t = f.tracks.find((k) => k.entry.id === d.id);
        if (!t) continue;
        const ghost = this.ref(t, f, sim);
        if (d.phase === 'open') this.duelOpenAt = now;
        else this.lastDuelEndAt = now;
        // The result's hold starts once the race row is free: after a landing stamp, or a pop or settle
        // banner that went up mid duel (the result waits under it and plays after it, and the waiting
        // settle and the next pop wait out its hold, so a lost duel with your best is never cut).
        if (d.phase === 'won' || d.phase === 'heldOff' || d.phase === 'lost') this.rivalHold = { id: d.id, until: Math.max(now, this.lastStompAt + STAMP_S, this.bannerUntil()) + RIVAL_HOLD_S };
        if (d.phase === 'won' || d.phase === 'heldOff') {
          resolved.set(d.id, d.phase);
          this.duelEnd.set(d.id, sim.tick);
          this.choirIds.add(d.id);
          // You beat it where it could be seen: a shown pass (missions count it).
          const seenBefore = this.shown.has(d.id);
          this.shown.add(d.id);
          // Beating the grudge in a duel settles it (its passes were muted while the duel ran). One
          // moment: the banner goes up with the result, and carries its word on the sub-line (the
          // result's own flash waits under the banner and is spent there).
          if (t.entry.kind === 'grudge') this.settle(t, ghost, sim, haunted, d.phase === 'won' ? tr('say.wonRace') : tr('say.heldOff'), true);
          const gifts = this.extras.take(DUEL_GIFTS * (haunted ? 2 : 1));
          this.push({ type: 'duel', tick: sim.tick, phase: d.phase, ghost, gifts }, sim);
          this.lastPassAt = now;
          // Your best, beaten in a duel with the crossing behind you: 'Passed Your best' (C7) gets its
          // moment once the result's flash has had its hold and the ghost is clear behind you (C12's
          // level band; YOU_CLEAR_S at most). The pass itself was muted inside the duel, and a duel with
          // your own line runs long. Pushed with the result, at the 8 s cap, it claimed a pass inside
          // the neck-and-neck band (then 'PASSED Your best' again for real), and in the same frame it
          // took the pill from 'Held off Your best', which never showed. Only jostled at the start, its
          // first pass is this one: it pays the base, and it is spent. With the crossing still to come,
          // the race's own first pass is the moment. Passed (and shown) before its duel opened, it has had
          // its 'Passed Your best': the result is the moment (it read 'Passed Your best' twice).
          if (t.entry.kind === 'you' && t.status === 1 && !seenBefore) this.youClear = { id: d.id, until: now + RIVAL_HOLD_S + YOU_CLEAR_S };
        } else {
          const b: BeatOf<'duel'> = { type: 'duel', tick: sim.tick, phase: d.phase, ghost, gifts: 0 };
          if (d.over) b.over = true;
          this.push(b, sim);
          if (d.phase === 'lost') {
            this.push({ type: 'raceNews', tick: sim.tick, ghost, news: 'pulledAway', text: tr(d.over ? 'hud.call.finishedFirst' : 'hud.call.pulledAway', { name: ghost.kind === 'you' ? tr('hud.pill.best') : ghost.name }), pan: Math.max(-0.7, Math.min(0.7, ghost.dx / 10)), gain: 0.6 }, sim);
            this.lastNewsAt = now;
          }
        }
      }
    }

    // ---- The race.
    let passedNow: GhostRef | null = null;
    for (const ev of f.race) {
      const t = ev.track;
      const id = t.entry.id;
      if (ev.type === 'crashed') {
        // A duel ghost going down is the duel's result (won), not news.
        if (this.duels.open === id || resolved.has(id) || this.afterDuel(id, sim.tick)) continue;
        const p = f.poses.get(id);
        if (!p) continue;
        const gap = p.z - rz;
        const ghost = this.ref(t, f, sim);
        const behind = gap < 0;
        // The grudge wiping out behind you settles it, and the wipeout is the banner's sub-line: one
        // moment, not a banner over nothing followed by a quiet line.
        if (live && behind && t.entry.kind === 'grudge' && !this.grudgeDone) {
          this.settle(t, ghost, sim, haunted, tr('say.wipedBehind'));
          this.lastNewsAt = now;
          continue;
        }
        if (behind ? -gap > WIPE_BEHIND || this.duels.open !== null : gap > WIPE_AHEAD) continue;
        const text = behind
          ? tr('say.wipeoutBehind', { name: t.entry.kind === 'you' ? tr('hud.pill.best') : t.entry.name })
          : t.entry.kind === 'you'
            ? tr('say.bestWipeout')
            : tr('say.wipeout', { name: t.entry.name });
        this.push({ type: 'raceNews', tick: sim.tick, ghost, news: behind ? 'wipeoutBehind' : 'wipeout', text, pan: Math.max(-0.7, Math.min(0.7, ghost.dx / 10)), gain: Math.max(0, Math.min(1, 1 - Math.abs(gap) / 300)) }, sim);
        this.lastNewsAt = now;
      } else if (ev.type === 'pass') {
        const ghost = this.ref(t, f, sim);
        const wreck = t.crashSeen;
        // Your best edged past in the start bunch still has its first pass to give.
        const first = ev.first || this.youJostled.has(id);
        const liveFirst = first && !wreck;
        const chainN = liveFirst && sim.tick - this.lastShownPassTick <= CHAIN_TICKS ? this.chainN + 1 : 1;
        const slungN = sim.tick - this.lastSlungPassTick <= SLING_TICKS ? this.slungN + 1 : 1;
        const c = classifyPass({
          tick: sim.tick,
          first,
          ghost,
          wreck,
          everLedBy2m: this.ledBy2m.has(id),
          lastSlingTick: this.lastSlingTick,
          lastShownPassTick: this.lastShownPassTick,
          chainN,
          slungN,
          passedYouBefore: this.passedYou.has(id),
          duel: resolved.get(id) ?? null,
          haunted,
          newGroundTick: this.newGroundTick,
        });
        // Passes with the duel ghost still pay a first pass but say nothing: the duel's result will (or
        // just did: the wreck of a ghost that crashed out of its duel is that result's, not a 'Beat').
        // (Round 11, clear3: and a place won back from a rider whose pass of you was never said: "You passed vik_rides" twice
        // in a second, nothing between.)
        const muted = c.muted || (this.duels.open === id && !resolved.has(id)) || (wreck && this.afterDuel(id, sim.tick)) || (c.word === 'tookBack' && this.unsaidBy.has(id));
        this.unsaidBy.delete(id);
        // (The burst counts before the settle below, which waits while one still counts.)
        if (!muted) {
          this.saidBy.delete(id);
          if (c.word === 'slung') {
            this.slungN = slungN;
            this.lastSlungPassTick = sim.tick;
          }
          if (liveFirst) {
            this.chainN = chainN;
            this.lastShownPassTick = sim.tick;
          }
        }
        // Settled before its pass flash: the banner the pass then names (and pays: the grudge's premium
        // is paid once, by the settle, never by a start-line jostle).
        if (!muted && t.entry.kind === 'grudge') this.settle(t, ghost, sim, haunted);
        let base = c.gifts;
        if (t.entry.kind === 'grudge') {
          base = Math.min(base, Math.max(0, this.grudgeTotal(t, haunted) - this.grudgePaid));
          this.grudgePaid += base;
        }
        // A muted start-line jostle of your best pays nothing yet and keeps its first pass for later.
        if (t.entry.kind === 'you' && c.word === 'jostle') {
          base = 0;
          this.youJostled.add(id);
        } else this.youJostled.delete(id);
        // Extras (slung, chained) are a shown moment's: a pass muted inside its own duel pays only its base.
        const gifts = base + (muted ? 0 : this.extras.take(c.extra));
        let ladder = this.ladderN;
        if (!muted && !wreck) ladder = ++this.ladderN;
        const li = ladderIndex(Math.max(1, ladder));
        this.push({ type: 'pass', tick: sim.tick, ghost, word: c.word, text: c.text, first: ev.first, chain: liveFirst && !muted ? chainN : 0, ladder: Math.max(1, ladder), octave: li.octave, gifts, muted }, sim);
        if (!muted) {
          this.shown.add(id);
          if (!wreck) this.choirIds.add(id);
          this.lastPassAt = now;
          passedNow = ghost;
        }
      } else if (ev.type === 'passedBy') {
        this.passedYou.add(id);
        const saidAt = this.saidBy.get(id);
        const again = saidAt !== undefined && sim.tick - saidAt <= SAID_BY_TICKS;
        const muted = this.duels.open === id || (sim.tick < START_TICKS && !this.ledBy2m.has(id)) || again;
        if (muted) this.unsaidBy.add(id);
        else {
          this.unsaidBy.delete(id);
          this.saidBy.set(id, sim.tick);
        }
        this.push({ type: 'passedBy', tick: sim.tick, ghost: this.ref(t, f, sim), muted }, sim);
      }
    }
    if (f.phase === 'crashed') this.wreckPasses(f, sim);

    // The race ends on the line. An open duel closes with no result (the time is the result), and a
    // grudge that had not reached the line by now has been beaten to it, in plain sight.
    if (live && s.finished && !this.lineCrossed) {
      this.lineCrossed = true;
      this.duels.crash();
      if (!this.grudgeDone) {
        for (const t of f.tracks) {
          if (t.entry.kind !== 'grudge' || !t.ready || (t.finishTick >= 0 && t.finishTick < s.finishTick)) continue;
          this.settle(t, this.ref(t, f, sim), sim, haunted, tr('say.beatenToLine'));
        }
      }
    }

    // A grudge you only edged past (a muted jostle, a pass inside its duel) is settled for sure once
    // you ride past where its whole run ended: it can never come back. While it still rides behind you
    // (off screen), the settle waits for its wipeout (above), so the banner lands on something. One
    // that finished has no wreck to pass: it stays ahead wherever it stopped.
    if (live && !this.grudgeDone) {
      for (const t of f.tracks) {
        if (t.entry.kind !== 'grudge' || !t.ready || t.distance <= 0 || t.finishTick >= 0 || sim.distance <= t.distance) continue;
        const p = f.poses.get(t.entry.id);
        if (p && !p.done) continue;
        this.settle(t, this.ref(t, f, sim), sim, haunted);
      }
    }
    // A settle held for its moment goes up once nothing else owns the race row; the run's end pushes
    // it at once (its gifts, the happytime and the results' settlement all come with the beat).
    if (this.settleWait && (!live || s.finished || !this.settleHeld(sim.tick, now))) this.pushSettle(this.settleWait, sim, now);
    if (this.youClear) this.yourBestClear(f, sim, now, live, haunted);

    // Taking the lead: rank 1 after 10 s with 3 or more ghosts, one still riding. Once, or again after
    // losing it for 5 s.
    if (live) {
      const first = f.standings.rank === 1 && f.standings.of - 1 >= LEAD_GHOSTS && this.anyLive(f);
      const lead = first && sim.tick >= LEAD_TICKS;
      // (Round 11, clear3: 1st already as the 10 s come is not taking the lead: "You took the lead" was said with the
      // place standing at 1st for seconds.)
      if (first && !lead) this.leadArmed = false;
      this.leadFor = lead ? this.leadFor + dTicks : 0;
      if (lead) {
        this.leadLost = 0;
        if (!this.leading && this.leadArmed && this.leadFor >= LEAD_HOLD_TICKS) {
          this.leadArmed = false;
          this.push({ type: 'lead', tick: sim.tick, of: f.standings.of }, sim);
        }
      } else if (f.standings.rank !== 1) {
        this.leadLost += dTicks;
        if (this.leadLost >= LEAD_REARM_TICKS) this.leadArmed = true;
      }
      // (Held: `leading` is the lead as said, so the line comes once, as the hold is met.)
      this.leading = lead && this.leadFor >= LEAD_HOLD_TICKS;
    }

    // ---- The sim events, in order. Finales go where the event they answer sits.
    const finales = this.finales.step(sim, evs, dt);
    const placed = new Array<boolean>(finales.length).fill(false);
    const placeFinales = (src: SimEvent) => {
      for (let i = 0; i < finales.length; i++) {
        if (!placed[i] && this.finales.sources[i] === src) {
          placed[i] = true;
          this.pushFinale(finales[i], sim, now, motion);
        }
      }
    };
    // (Round 11, first2: the lit cells as each event came, so a save that spent none, a charm's, is told from the lantern's.)
    let cells = this.cellsSeen;
    for (const p of f.events) {
      if (p.e.type === 'bump' || p.e.type === 'ward' || (p.e.type === 'tumble' && p.e.phase === 'start')) this.hits++;
      if (p.e.type === 'ward' || (p.e.type === 'tumble' && p.e.phase === 'start')) this.falls++;
      if (p.e.type === 'lantern' || p.e.type === 'dash') cells = p.e.cells;
      // A ward is the lantern taking a hit: said once, in the callout slot. (Round 11, teach1: on a line of its own that
      // never loses the slot, ui/fx.ts ward; the save's first is a card instead. Round 11, first2: a hit taken by a charm,
      // Guardian Wisp's or Last Lamp's, with no cell spent, is the charm's: "Your charm saved you", never the lantern's
      // card. A reader saw "Your lantern saved you" with the lantern still full and a charm that had promised "a free hit".)
      if (p.e.type === 'ward') {
        // (Round 11, clear5: a save is a fall, for the graveyards' "Survived".)
        this.fellAt = sim.distance;
        // (Round 12, q2: a flight the lantern saved crashed, and its landing names nothing, as a crash's or a fall's: seen
        // at the recheck's sitting, "Jumped a pine" under the figure the save banked, beside "Your lantern saved you".)
        this.overFell = true;
        const charm = cells >= 0 && p.e.cells >= cells;
        cells = p.e.cells;
        // (Round 11, clear3: the charm by its name, the one the arch's pick named.)
        const by = !charm ? '' : sim.charms?.includes(CHARM.wisp) ? charmName('wisp') : sim.charms?.includes(CHARM.lamp) ? charmName('lamp') : '';
        const label = !charm ? tr('hud.call.saved') : by ? tr('hud.call.charmSavedBy', { charm: by }) : tr('hud.call.charmSaved');
        this.push({ type: 'callout', tick: p.tick, source: charm ? 'charmWard' : 'ward', say: { label, points: 0, tone: 'big' } }, sim);
      }
      const e = p.e;
      switch (e.type) {
        case 'moment': {
          // A set piece's verb as the sim plays it (src/sim/moments.ts).
          const m = this.run?.marquee?.find((q) => q.index === e.index);
          // (Round 12, q2: with what a decision paid, on a window run: the chip's line names a lit lantern.)
          const paid = typeof e.paid === 'number' ? { paid: e.paid, due: e.due ?? 0, lit: e.lit === true, short: e.short ?? -1 } : null;
          if (m) this.push({ type: 'moment', tick: p.tick, key: m.key, verb: m.verb, phase: e.phase, n: e.n, of: e.of, ...paid }, sim);
          // (Round 12, b1: a set piece won eases the picture's own motion, never the sim: timescale.ts WIN_CURVE. The critics'
          // review: only with its beat, so never an ease with no win to see; and never over a curve still playing, a ward's
          // or a hero frame's, which it would have cut short: the ward's time is today's.)
          if (m && e.phase === 'won' && motion && !this.time.curveLive('render')) this.time.curve(WIN_CURVE, 'render');
          break;
        }
        case 'legend': {
          // The run's legend (src/sim/moments.ts), as the sim plays it: every consumer hears the same beat.
          const lg = sim.legend;
          if (lg) this.push({ type: 'legend', tick: p.tick, phase: e.phase, key: lg.key, name: legendWords(lg).name, line: legendWords(lg).line, kind: lg.kind, side: lg.side, n: e.n }, sim);
          break;
        }
        case 'chaos':
          placeFinales(e);
          break;
        case 'style': {
          this.skill(e.kind, e.chain);
          if (e.kind === 'yetiHop') {
            this.yetiHopTick = p.tick;
            placeFinales(e);
            break;
          }
          // The avalanche's 2,000 is shown once, by its finale banner.
          if (e.kind === 'avalanche') break;
          if (e.kind === 'perfect') {
            this.stomp(p.tick, e.points, f, sim, motion);
            break;
          }
          if (e.kind === 'nearMiss') {
            const whisker = (e.gap ?? Infinity) < WHISKER_GAP && s.speed >= WHISKER_SPEED;
            if (whisker && motion) this.time.pulse(HITSTOP_SCALE, 0.05, 'feed');
            this.push(
              {
                type: 'nearMiss',
                tick: p.tick,
                grade: whisker ? 'whisker' : 'near',
                gap: e.gap ?? 1,
                side: e.side ?? 1,
                x: e.x ?? s.x,
                z: e.z ?? s.z,
                obs: e.obs ?? 'pine',
                speed: s.speed,
                say: whisker ? { label: tr('say.veryNear'), points: e.points, tone: 'big' } : { label: styleWords('nearMiss'), points: e.points, tone: 'normal' },
              },
              sim,
            );
            break;
          }
          // (Round 12, q2: on a window run a clear is said at the flight's landing, by what it jumped: sayOver.)
          if (e.kind === 'cleared' && sim.w) {
            this.overHeld = (this.overHeld ?? 0) + e.points;
            break;
          }
          let label = styleWords(e.kind);
          // Every number on a callout carries its label, and "x" is the combo multiplier's alone.
          if (e.kind === 'spin' && this.lastLand && this.lastLand.halfTurns > 0) label = nm('trick.call.spin', { deg: this.lastLand.halfTurns * 180 });
          if (e.kind === 'flip' && this.lastLand) label = flipWords(Math.max(1, this.lastLand.flips));
          if (e.kind === 'drift') label = this.lastReleaseTier >= 3 ? styleWords('drift.max') : this.lastReleaseTier === 2 ? styleWords('drift.big') : label;
          // (Round 8: a named trick is called by its own name, from the event: tricks.ts; one new to the run says so.
          // A showdown won and a stolen wisp say what happened.)
          if (e.trick) label = trickCallWords(TRICKS[e.trick]?.key ?? '', e.halfTurns ?? 0, e.flips ?? 0, e.late === true);
          if (e.trick && e.fresh) label = nm('trick.call.new', { name: label });
          // (Round 8, a quiet first run: its first FIRST_QUIET_S seconds call no slipstream or slingshot.)
          if ((e.kind === 'draft' || e.kind === 'slingshot') && sim.config?.firstRun && p.tick < FIRST_QUIET_S * 60) break;
          // (Round 11, first2: a showdown never said wins in silence: the points still count.)
          if (e.kind === 'showdown' && p.tick - this.quietWonTick <= 10) break;
          if (e.kind === 'showdown') label = styleWords('showdown');
          // (Round 11: a gift is said by its pass, as the pass's own line, beatsui.ts: no line of its own here. Round 11,
          // first2: so is a wisp taken on a run without the new rules, a round 10 record replayed: "Light stolen" is gone.)
          else if (e.kind === 'gift' || e.kind === 'steal') break;
          this.push({ type: 'callout', tick: p.tick, source: e.kind, say: { label, points: e.points, tone: styleTone(e.kind, e.points) } }, sim);
          break;
        }
        case 'land':
          this.lastLand = { halfTurns: e.halfTurns, flips: e.flips };
          this.sayOver(e.over, p.tick, sim, e.botched === true);
          if (e.quality === 'perfect') break; // (its stomp came with the 'perfect' style event)
          if (e.quality === 'sketchy') {
            const r = this.streak.land('sketchy', false, p.tick);
            // A botched landing puts out the flow it had earned: 'Flow broken' is then its line (a broken
            // streak keeps its own, and the snuff goes without words).
            const snuff = this.canSnuff();
            if (r.broke >= 3) this.push({ type: 'streakBroken', tick: p.tick, was: r.broke, say: { label: tr('hud.call.streakBroken'), points: 0, tone: 'lost' } }, sim);
            else if (!snuff) this.push({ type: 'callout', tick: p.tick, source: 'sketchy', say: { label: tr('say.rough'), points: 0, tone: 'lost' } }, sim);
            if (snuff) this.snuff(p.tick, sim, now, r.broke < 3);
          } else this.streak.land(e.quality, e.late, p.tick);
          break;
        case 'drift':
          if (e.phase === 'release') {
            this.lastReleaseTier = e.tier;
            if (e.tier >= 1) {
              const tier = Math.min(3, e.tier) as 1 | 2 | 3;
              if (tier === 3 && motion) this.time.pulse(HITSTOP_SCALE, DRIFT3_STOP, 'feed');
              this.push({ type: 'driftRelease', tick: p.tick, tier, x: s.x, z: s.z, heading: s.heading, driftDir: s.driftDir }, sim);
            }
          } else if (e.phase === 'start') this.lastReleaseTier = 0;
          break;
        case 'comboBank': {
          const bump = bumpTicks.includes(p.tick);
          // Graded against your best combo at the start, or this run's best bank once one beat it (a
          // second bank under the first is no new best). A save with no best combo yet grades by size
          // alone: a first record is no news, or every bigger bank of a first run would slam tier 3.
          const best = this.comboBest(run?.bestComboAtStart ?? 0);
          const tier = bankTier(e.points, this.skillChain, best);
          const header = bankHeader(e.points, tier, best);
          if (!bump && motion) {
            if (tier === 2) this.time.pulse(HITSTOP_SCALE, 0.06, 'feed');
            else if (tier === 3) this.time.pulse(HITSTOP_SCALE, 0.08, 'feed');
          }
          this.push({ type: 'bank', tick: p.tick, points: e.points, mult: e.mult, origin: Math.round(e.points / Math.max(1, e.mult)), tier, header, bump }, sim);
          this.bestBank = Math.max(this.bestBank, e.points);
          this.bankUntil = Math.max(this.bankUntil, now + BANK_MS[tier] / 1000);
          // A bump knocked the combo out of you: the flow it earned goes out with it.
          if (bump && this.canSnuff()) this.snuff(p.tick, sim, now, true);
          if (bump) this.earnCap = 0;
          this.skillChain = 0;
          this.flowChain = 0;
          this.perfects = 0;
          break;
        }
        case 'bump': {
          const side = this.bumpSide(sim, e.id);
          this.push({ type: 'bump', tick: p.tick, side, bank: bankTicks.includes(p.tick) }, sim);
          break;
        }
        case 'comboLost': {
          // The same measure as the banks: a combo under one this run already banked is no best.
          const best = this.comboBest(run?.bestComboAtStart ?? 0);
          const isBest = best > 0 && e.points > best;
          this.push({ type: 'comboLost', tick: p.tick, points: e.points, stake: e.points, best: isBest, crack: e.points >= 300, say: { label: isBest ? tr('hud.call.bestComboLost') : tr('hud.call.comboLost'), points: e.points, tone: 'lost' } }, sim);
          // The crash took the combo, and its flow goes out with it (the glow, the scarf's puff, the
          // wind's bend), without words: the crash and 'Combo lost' own the line.
          if (this.canSnuff()) this.snuff(p.tick, sim, now, false);
          this.skillChain = 0;
          this.flowChain = 0;
          this.perfects = 0;
          break;
        }
        case 'takeoff':
          this.overFell = false;
          break;
        case 'crash':
          this.overHeld = null;
          this.overFell = true;
          this.streak.crash();
          this.duels.crash();
          this.newBestAt = -1;
          if (motion) this.time.curve(CRASH_CURVE, 'render');
          this.crashT = 0;
          this.push({ type: 'crash', tick: p.tick, cause: e.cause, stake: lostStake, orbitFrom: this.orbitFrom(f, sim) }, sim);
          break;
        case 'tumble': {
          // (Round 11, clear3: and under Second Wind, whose falls cost nothing: "2 falls left" beside "unlimited falls".)
          const unlimited = sim.charms?.includes(CHARM.second) === true;
          const free = s.z < FREE_TUMBLE_Z || unlimited;
          // Down in the snow: a stomp streak ends here, as it does at a crash. One short line says what
          // it cost; the run goes on, so no crash beat follows.
          if (e.phase === 'start') this.streak.crash();
          if (e.phase === 'start') this.overHeld = null;
          if (e.phase === 'start') this.overFell = true;
          if (e.phase === 'start') this.fellAt = sim.distance;
          // (Round 12, b1: the hit of a fall stops the world a moment; in a tumble the rider has nothing to steer.)
          if (e.phase === 'start' && motion) this.time.pulse(HITSTOP_SCALE, FALL_STOP_S, 'feed', FALL_STOP_TAG);
          if (e.phase === 'start' && motion) this.time.pulse(STOMP_HOLD_SCALE, FALL_HOLD_S, 'render');
          const b: BeatOf<'tumble'> = { type: 'tumble', tick: p.tick, phase: e.phase, cause: e.cause, left: e.left, free, x: sim.s.x, z: sim.s.z };
          // (Round 11, clear3: a fall with a cell lit under Comet's Tail, which never lets the lantern save you: said why.)
          // (Round 11, clear5: by the cells lit as the event came, not the lantern at the frame's end: the fall had drained
          // it by then, and a full lantern emptied on a fall said only "Wipeout".)
          if (e.phase === 'start' && sim.charms?.includes(CHARM.comet) && (cells > 0 || sim.s.lantern >= LANTERN)) b.noSave = true;
          if (unlimited) b.unlimited = true;
          if (e.phase === 'start') b.say = { label: tumbleText(free, e.left), points: 0, tone: 'lost' };
          this.push(b, sim);
          break;
        }
        case 'scrape':
          this.push({ type: 'scrape', tick: p.tick, side: e.side, speed: e.speed }, sim);
          break;
        case 'stage': {
          const st = sim.course.stages;
          // (The run's own last stage: a short first run ends at the first line, and its moment is the finish.)
          const last = e.index === sim.endStage;
          const seconds = e.tick / 60;
          const best = run?.bestSplitsAtStart?.[e.index];
          this.push({ type: 'stage', tick: p.tick, index: e.index, name: stageName(st[e.index]), last, seconds, vsGhost: this.splitGhost(f, e.index, e.tick), vsBest: best === undefined ? null : seconds - best }, sim);
          // Its flash is a banner over the race row: no duel opens under it, and pops wait it out. The
          // last line's moment is the finish.
          if (!last) this.settleBannerUntil = Math.max(this.settleBannerUntil, now + POP_BANNER_S);
          break;
        }
        case 'finish': {
          const place = placeAtFinish(f.tracks, e.tick);
          this.finishT = 0;
          // (Round 12, b1, the critics' review and recheck: the fall's stop, this lane's, ends at the line, its picture half
          // playing on. Today's stops begun before the line, a stomp's, a combo banked on it, a ward's, play out as today.)
          this.time.cancelFeed(FALL_STOP_TAG);
          // (Round 12, b1: a rider within half a second either way makes it a close finish: its beat, its wait.)
          this.close = closeFinishOf(f.tracks, e.tick);
          this.finish.setClose(this.close !== null && motion);
          const bt = run?.bestTimeAtStart;
          const pb = typeof bt === 'number' ? e.tick / 60 < bt : (run?.bestDistAtStart ?? 0) > 0;
          const them = run?.rival ? f.tracks.find((t) => t.ready && t.entry.name === run.rival) : undefined;
          const duel = them ? { duel: them.finishTick >= 0 && them.finishTick < e.tick ? ('lost' as const) : ('won' as const) } : {};
          this.push({ type: 'finish', tick: p.tick, bonus: e.bonus, seconds: e.tick / 60, rank: place.rank, of: place.of, pb, ...(this.close ? { close: this.close } : {}), ...duel }, sim);
          break;
        }
        case 'grind':
          this.push({ type: 'grind', tick: p.tick, phase: e.phase, id: e.id }, sim);
          break;
        case 'charm': {
          // Round 8: a charm taken by riding through its arch. The arch answers with light; the line names it.
          const g = sim.charmGates?.[e.gate];
          // (Round 10, D1: on a first ride the arch answers with light and says nothing; charms are named from run 2.)
          if (e.id >= 0) this.push({ type: 'charmGate', tick: p.tick, phase: 'take', gate: e.gate, offers: g ? g.offers : [], id: e.id, lane: e.lane, ...(sim.config?.firstRun ? {} : { say: { label: charmTakeLine(e.id), points: 0, tone: 'big' as const } }) }, sim);
          break;
        }
        case 'mech': {
          // Round 11: a lamplit line's lamp, its lantern lit, or the line out (the card and the chip say it; a lit line
          // also says itself on the callout line, by its style event).
          const ln = sim.mx?.lines.find((q) => q.index === e.line);
          if (!ln || e.what === 'gift') break;
          // (Round 11, clear5: a first lamp missed under a boost was the boost's doing: no lamp is taken boosting. The touch
          // sheet's reader saw a boost, then a line that counted nothing, and could not say why.)
          const why = e.what === 'lineOut' && e.n === 0 && e.why === 'miss' && sim.s.dash > 0 ? 'boost' : (e.why ?? null);
          this.push({ type: 'lamplit', tick: p.tick, phase: e.what === 'lamp' ? 'lamp' : e.what === 'lineLit' ? 'lit' : 'out', line: ln.index, n: e.n, of: ln.lamps.length, why, ground: ln.ground, side: ln.side }, sim);
          // (Round 12, b1: a line lit holds the picture a moment, as a stomp's does: the render channel only.)
          if (e.what === 'lineLit' && motion) this.time.pulse(STOMP_HOLD_SCALE, LAMPLIT_HOLD_S, 'render');
          break;
        }
        case 'power': {
          // (Caught, it is named, and the lantern wears its name until a boost fires it.)
          const name = charmName(CHARMS[e.id]?.key ?? '');
          if (e.phase === 'caught') this.push({ type: 'charmGate', tick: p.tick, phase: 'take', gate: -1, offers: [], id: e.id, lane: 1, say: { label: tr('hud.call.caught', { name }), points: 0, tone: 'big' } }, sim);
          else this.push({ type: 'power', tick: p.tick, phase: e.phase, id: e.id }, sim);
          break;
        }
        case 'synergy': {
          // A named pair is called once, as its second half is taken.
          const syn = SYNERGIES[e.id];
          if (syn) this.push({ type: 'synergy', tick: p.tick, id: e.id, name: synergyWords(syn.key).name, say: { label: synergyWords(syn.key).name, points: 0, tone: 'big' } }, sim);
          break;
        }
        default:
          break;
      }
    }
    this.cellsSeen = Math.floor(sim.s.lantern / 100);
    this.streak.tick(sim.tick);
    if (f.phase === 'run') this.rivalsAndGates(f, sim, live);
    for (let i = 0; i < finales.length; i++) if (!placed[i]) this.pushFinale(finales[i], sim, now, motion);

    // ---- State beats.
    const c = sim.combo;
    const stake = c.active ? Math.round(c.pending * c.multiplier) : 0;
    if (live && run) {
      // New best: the first time the score passes the best this mountain had at the start (once per
      // run, never again after a revive). A bank that crossed it (or any cash-in still on screen)
      // lands first: New best waits out its tier's whole BANK_MS, so 'new best' never reads twice.
      if (!this.newBestDone && run.bestScoreAtStart > 0 && sim.score > run.bestScoreAtStart) {
        this.newBestDone = true;
        this.newBestAt = now;
      }
      if (this.newBestAt >= 0 && this.newBestAt < this.bankUntil) this.newBestAt = this.bankUntil;
      // New ground just had its moment (an early save often crosses both together): New best waits.
      // New ground less than NEW_GROUND_GAP_S of riding away holds it too, then goes first.
      if (this.newBestAt >= 0 && this.newGroundAt >= 0 && this.newBestAt - this.newGroundAt < NEW_GROUND_GAP_S) this.newBestAt = this.newGroundAt + NEW_BEST_DEFER_S;
      else if (this.newBestAt >= 0 && now >= this.newBestAt && this.newGroundAt < 0 && line >= 150) {
        const left = line - sim.distance;
        if (left > 0 && left < Math.max(0, s.speed) * NEW_GROUND_GAP_S) this.newBestAt = now + 0.05;
      }
      if (this.newBestAt >= 0 && now >= this.newBestAt) {
        this.newBestAt = -1;
        // 'New best score': the score's best, never read as the distance's ('Best in 60 m' counts down
        // to that one, and 'New ground' says when you pass it).
        this.push({ type: 'newBest', tick: sim.tick, score: sim.score, say: { label: tr('hud.call.newBest'), points: 0, tone: 'best' } }, sim);
      }
      if (!this.paceDone && run.bestComboAtStart >= 1000 && stake > run.bestComboAtStart) {
        this.paceDone = true;
        this.push({ type: 'bestComboPace', tick: sim.tick, stake, say: { label: tr('hud.call.paceBest'), points: 0, tone: 'best' } }, sim);
      }
      const fr = run.friend;
      if (fr && !this.friendDone && this.friendPast(fr, s.finished, s.finishTick, sim.distance)) {
        this.friendDone = true;
        const standing = { time: fr.time ?? null, distance: fr.distance };
        this.push({ type: 'friendBeaten', tick: sim.tick, name: fr.name, distance: fr.distance, say: { label: friendBeatenText(fr.name, standing), points: 0, tone: 'big' } }, sim);
      }
      this.marqueeStep(sim);
      this.lineStep(sim);
      this.heroFrameStep(sim, evs, motion);
      const km = Math.floor(sim.distance / 1000);
      if (km > this.kmDone) {
        this.kmDone = km;
        this.push({ type: 'km', tick: sim.tick, km, say: { label: tr('say.km', { km }), points: 0, tone: 'big' } }, sim);
      }
      // A graveyard ridden 20 m past alive: survived, once per run (a revive keeps what was survived).
      const graves = run.graveyards;
      if (graves) {
        for (let i = 0; i < graves.length; i++) {
          const g = graves[i];
          if (this.gravesDone.has(i) || sim.distance < g.z + Math.max(GRAVE_PAST, GRAVE_SURE_M)) continue;
          this.gravesDone.add(i);
          if (this.fellAt >= g.z - GRAVE_FELL_M && this.fellAt <= g.z + Math.max(GRAVE_PAST, GRAVE_SURE_M)) continue;
          const gifts = this.extras.take(GRAVE_GIFTS);
          this.push({ type: 'graveyard', tick: sim.tick, name: graveName(g.name), fell: g.fell, gifts, say: { label: tr('say.survived', { name: graveName(g.name) }), points: 0, tone: 'big' } }, sim);
        }
      }
      this.metronome(f, sim);
      this.tricks(f, sim, now);
      this.raceCall(f, sim, now);
      this.goalCall(f, sim);
    }
    if (!live) this.pops.length = 0;

    // ---- Continuous state for this frame.
    const feel = this.feel;
    const earned = Math.min(s.flow, this.earnCap);
    if (dt > 0) this.flowShown += (earned - this.flowShown) * (1 - Math.exp(-dt / FLOW_SMOOTH_S));
    // The snuff's display cap takes the glow to 0 over 0.15 s; then the shown flow starts again from
    // nothing (so the next move never flashes the old glow back).
    if (this.snuffAt >= 0 && now - this.snuffAt >= SNUFF_S) {
      this.snuffAt = -1;
      this.flowShown = Math.min(this.flowShown, earned);
    }
    let shown = this.flowShown;
    if (this.snuffAt >= 0) shown = Math.min(shown, Math.max(0, this.snuffFrom * (1 - (now - this.snuffAt) / SNUFF_S)));
    if (live && !this.flowInDone && shown >= FLOW_IN_AT && this.kinds.size >= FLOW_IN_KINDS && this.trickIn()) {
      this.flowInDone = true;
      this.lastFlowAt = now;
      this.pulseAt = now;
      this.push({ type: 'flow', tick: sim.tick, phase: 'in', say: { label: tr('hud.call.flow'), points: 0, tone: 'big' } }, sim);
    }
    // The pops go last: one never goes up on the frame 'In the flow' is named.
    if (live && run) this.queuePops(f, sim, now, dt, passedNow);
    const fk = Math.pow(smoothstep(0.5, FLOW_FULL, shown), 0.8);
    if (this.crashT >= 0) this.crashT += dt * this.time.render;
    if (this.finishT >= 0) this.finishT += dt * this.time.render;

    feel.reduced = f.reduced;
    feel.flow = fk;
    feel.flowPulse = this.pulseAt >= 0 ? Math.max(0, 1 - (now - this.pulseAt) / FLOW_PULSE_S) : 0;
    feel.driftCharge = s.drifting ? Math.max(0, Math.min(1, s.driftCharge / 2.4)) : 0;
    feel.driftTier = s.drifting ? s.driftTier : 0;
    feel.streak = this.streak.n;
    feel.timeFeed = this.time.feed;
    feel.timeRender = this.time.render;
    feel.shakeScale = this.time.shake;
    feel.crashT = this.crashT;
    feel.finishT = this.finishT;
    feel.finish = this.finish.on ? this.finish : null;
    feel.close = this.close;
    feel.duelId = this.duels.open;
    if (run && line >= 150) {
      const k = this.newGroundAt >= 0 ? Math.max(0, 1 - (now - this.newGroundAt) / 0.6) : 0;
      const bl = feel.bestLine;
      if (bl && bl.distance === line) {
        bl.z = line;
        bl.k = k;
      } else feel.bestLine = { z: line, k, distance: line };
    } else feel.bestLine = null;
    const fr = run?.friend;
    // A friend who finished is a time to beat: there is no spot on the snow to mark.
    if (fr && fr.distance > 0 && !this.friendDone && typeof fr.time !== 'number') {
      if (!feel.friendLine || feel.friendLine.name !== fr.name || feel.friendLine.distance !== fr.distance) feel.friendLine = { z: fr.distance, name: fr.name, distance: fr.distance };
    } else feel.friendLine = null;

    const out = this.out;
    // One rival for the pill, the C11 ring and the camera: an open duel, a duel's result while it
    // flashes, the start-line call, else the nearest riding ghost ahead (or behind within 150 m).
    const duelId = this.duels.open;
    const callUp = this.call && now - this.call.at < CALL_HOLD_S ? this.call.id : null;
    if (this.rivalHold && now >= this.rivalHold.until) this.rivalHold = null;
    const held = this.riderGap(this.heldNext, f);
    let steady = steadyNext(held, this.nearestRider(f), now - this.heldSince);
    // A duel about to open (DuelTracker.soon): the pill keeps the ghost it names, or takes the duel's,
    // rather than naming a third for the quarter second before the duel takes the pill back.
    const soon = duelId === null ? this.duels.soon : null;
    if (soon !== null && held && steady && steady.id !== held.id && steady.id !== soon) steady = held;
    const sid = steady ? steady.id : null;
    if (sid !== this.heldNext) {
      this.heldNext = sid;
      this.heldSince = now;
    }
    // (Round 8: a showdown holds the pill and its ring on its rival, ahead of any duel, so the player sees who they
    // race and who leads the race to the marker is its gap.)
    // (Round 12, q2, R1: in the last stretch the run's goal rider holds the pill while within GOAL_HOLD_S of you.)
    const goalUp = this.goalInStretch(f, sim, now);
    const rv = rivalPick(goalUp ?? steady, this.gapOf(this.showdownId ?? duelId, f), this.gapOf(callUp, f), this.gapOf(this.rivalHold ? this.rivalHold.id : null, f));
    // One number for the pill and the edge chip, held on this clock (C12); the race maths keep raw.
    if (rv) out.rival = { id: rv.id, gap: this.gapRead.show(rv.id, rv.gap, now), raw: rv.gap };
    // (Round 12, q2, R3: the last stretch says the gap in seconds, one held number for the pill and the edge chip.)
    const left = sim.lineZ - sim.distance;
    if (rv && out.rival && left > 0 && left <= LAST_STRETCH_M) {
      if (this.secs.id !== rv.id) {
        this.secs.id = rv.id;
        this.secs.v = Number.NaN;
      }
      const v = gapSecs(rv.gap, s.speed, this.secs.v, now - this.secs.at);
      if (v !== this.secs.v) {
        this.secs.v = v;
        this.secs.at = now;
      }
      out.rival.s = v;
    } else this.secs.id = -1;
    if (!rv) {
      out.rival = null;
      this.gapRead.reset();
    }
    out.next = this.nextGap(f, s.speed, left, now);

    const timerFrac = c.window > 0 ? c.timer / c.window : 0;
    const draining = c.active && s.grounded && !s.drifting && !s.drafting;
    out.hud.stake = stake;
    out.hud.fuse = fuseLevel(stake, timerFrac, draining);
    out.hud.pace = this.paceDone && c.active && run !== null && run.bestComboAtStart >= 1000 && stake > run.bestComboAtStart;
    out.hud.duel = duelId !== null && this.showdownId === null;
    out.hud.hold = duelId === null && this.rivalHold !== null && rv !== null && rv.id === this.rivalHold.id;
    out.hud.bestIn = null;
    if (run && line >= 150 && this.newGroundAt < 0 && !s.crashed) {
      const d = line - sim.distance;
      if (d > 0 && d <= 250) out.hud.bestIn = Math.max(10, Math.ceil(d / 10) * 10);
    }
    out.hud.countdown = this.finales.countdown(sim);

    const a = out.audio;
    a.flow = fk;
    a.driftCharge = feel.driftCharge;
    a.skillChain = this.skillChain;
    a.skillMult = skillMult(this.skillChain);
    a.earnedFlow = earned;
    a.race = live && (duelId !== null || this.anyNear(f, 8)) ? 0.06 : 0;
    a.duel = duelId !== null ? this.duels.amount : 0;
    a.shoulder = live && !s.drafting ? this.shoulder(f, sim) : null;
    a.fuse = out.hud.fuse;
    a.streak = this.streak.n;
    a.countIn = run !== null && run.hasReveal && now < run.revealLeaveS;
    a.lift = (this.newGroundAt >= 0 ? LIFT_NEW_GROUND : 0) + (this.avalancheAt >= 0 ? LIFT_AVALANCHE * Math.max(0, 1 - (now - this.avalancheAt) / LIFT_AVALANCHE_S) : 0);
    a.choir = live ? this.choir(f) : 0;
    // The latest boost was a slingshot and its pool still pushes: the pack's speed, not skill.
    if (this.slingBoost && !((s.boostPool ?? 0) > 0.2)) this.slingBoost = false;
    a.drafting = s.drafting || this.slingBoost;
    return out;
  }

  /** The ghost choir: ghosts you passed this run (shown, live, or beaten in a duel) that are still
   *  riding, behind you and within CHOIR_BEHIND metres; 0..CHOIR_MAX. */
  private choir(f: DirectorFrame): number {
    let n = 0;
    for (const id of this.choirIds) {
      const p = f.poses.get(id);
      if (!p || p.done || p.finished) continue;
      const back = this.rz - p.z;
      if (back > 0 && back <= CHOIR_BEHIND && ++n >= CHOIR_MAX) break;
    }
    return n;
  }

  /** The pack past your wreck. The first crashed frame records every ghost riding behind you; from
   *  then on each one that leads the wreck by WRECK_PASS_M says '<name> passed you' once (a passedBy
   *  beat with wreck: true, unmuted) and is dropped, as is one that stops riding. These beats pay
   *  nothing and touch no race bookkeeping (no retake, no Took back after a revive): the race itself
   *  is over, and a revive rides on from where the ghosts were. */
  private wreckPasses(f: DirectorFrame, sim: Sim): void {
    const rz = this.rz;
    if (!this.wreckSeen) {
      this.wreckSeen = true;
      for (const t of f.tracks) {
        if (!t.ready) continue;
        const p = f.poses.get(t.entry.id);
        if (p && !p.done && p.z - rz < 0) this.wreckBehind.set(t.entry.id, p.z - rz);
      }
      return;
    }
    if (this.wreckBehind.size === 0) return;
    for (const id of this.wreckBehind.keys()) {
      const t = f.tracks.find((k) => k.entry.id === id);
      const p = f.poses.get(id);
      if (!t || !p || p.done) {
        this.wreckBehind.delete(id);
        continue;
      }
      const gap = p.z - rz;
      if (gap <= WRECK_PASS_M) {
        this.wreckBehind.set(id, gap);
        continue;
      }
      this.wreckBehind.delete(id);
      this.wreckN++;
      this.push({ type: 'passedBy', tick: sim.tick, ghost: this.ref(t, f, sim), muted: false, wreck: true }, sim);
    }
  }

  // ------------------------------------------------------------------ pieces

  /** The distance your best set out to beat, or 0: a best that finished is a time, not a spot. */
  private bestLine(): number {
    const run = this.run;
    return run && typeof run.bestTimeAtStart !== 'number' ? run.bestDistAtStart : 0;
  }

  /** You have beaten the friend's run: past a distance, or over the line ahead of their time. */
  private friendPast(fr: NonNullable<DirectorRun['friend']>, finished: boolean, finishTick: number, distance: number): boolean {
    if (typeof fr.time === 'number') return finished && finishTick / 60 < fr.time;
    return fr.distance > 0 && (distance > fr.distance || finished);
  }

  /** A stage line's split against your rival, while it reached this line; else the ghost just ahead
   *  of you there, or, in the lead, the one just behind (your best has its own figure). Ghosts that
   *  never reached this line are out of it. */
  private splitGhost(f: DirectorFrame, index: number, tick: number): BeatOf<'stage'>['vsGhost'] {
    const rival = f.tracks.find((t) => t.entry.rival && t.ready);
    const line = rival?.stageTicks?.[index];
    if (rival && line !== undefined) return { name: rival.entry.name, kind: rival.entry.kind, delta: (tick - line) / 60 };
    let ahead: GhostTrack | null = null;
    let behind: GhostTrack | null = null;
    for (const t of f.tracks) {
      const k = t.stageTicks?.[index];
      if (!t.ready || t.entry.kind === 'you' || k === undefined) continue;
      if (k <= tick) {
        if (!ahead || k > ahead.stageTicks[index]) ahead = t;
      } else if (!behind || k < behind.stageTicks[index]) behind = t;
    }
    const t = ahead ?? behind;
    return t ? { name: t.entry.name, kind: t.entry.kind, delta: (tick - t.stageTicks[index]) / 60 } : null;
  }

  /** A style event's part in the live combo's skill: drafting and slingshots (the pack's speed, not a
   *  move) never count, as a step or as a kind. A new combo starts over. */
  private skill(kind: StyleKind, chain: number): void {
    if (chain <= 1) {
      this.skillChain = 0;
      this.flowChain = 0;
      this.perfects = 0;
      this.kinds.clear();
      this.flowInDone = false;
      this.lastFlowAt = -1e9;
    }
    if (kind === 'draft' || kind === 'slingshot') return;
    this.skillChain++;
    this.flowChain++;
    this.kinds.add(kind);
    if (kind === 'perfect') this.perfects++;
    this.earnCap = this.flowChain / 4 + 0.5 * this.perfects;
  }

  /** A trick (FLOW_IN_TRICKS) is among the kinds earning the shown flow. */
  private trickIn(): boolean {
    for (const k of this.kinds) if (FLOW_IN_TRICKS.has(k)) return true;
    return false;
  }

  /** The shown flow is high enough to be put out, and no snuff is already taking it down. */
  private canSnuff(): boolean {
    return this.flowShown >= FLOW_SNUFF_MIN && this.snuffAt < 0;
  }

  /** The glow goes to 0 over SNUFF_S and the flow's earning starts over: the moves before it no longer
   *  count toward the cap, the kinds or 'In the flow'. */
  private snuffDisplay(now: number): void {
    this.snuffAt = now;
    this.snuffFrom = this.flowShown;
    this.earnCap = 0;
    this.flowChain = 0;
    this.perfects = 0;
    this.kinds.clear();
    this.flowInDone = false;
    this.lastFlowAt = -1e9;
  }

  /** 'Flow broken': the snuff's beat (the scarf's puff and the wind's bend), with its line when `say`.
   *  The line is a loss, as the 'Sketchy' it stands in for: a plain line would be held out of the one
   *  line slot by the landing's own trick line or a stamp still up, and never show. */
  private snuff(tick: number, sim: Sim, now: number, say: boolean): void {
    this.snuffDisplay(now);
    const b: BeatOf<'flow'> = { type: 'flow', tick, phase: 'snuff' };
    if (say) b.say = { label: tr('say.flowBroken'), points: 0, tone: 'lost' };
    this.push(b, sim);
  }

  /** What beating the grudge is worth in all: 10, or 20 for a nemesis; x2 in Haunted Hollow. */
  private grudgeTotal(t: GhostTrack, haunted: boolean): number {
    return (t.entry.nemesis ? 20 : 10) * (haunted ? 2 : 1);
  }

  /** The grudge settled, once per run: the banner ('Grudge settled' or 'Nemesis down'). paid is what
   *  the app credits here: the whole of grudgeTotal less what its passes already paid (a start-line
   *  jostle pays only a pass's base), so the premium is paid once. `sub` names a merged moment (its
   *  wipeout behind you, its duel's result) on the beat's say, for the banner's sub-line. The banner
   *  waits while another moment owns the race row (settleHeld), unless `fold`: it is that moment
   *  itself (the grudge's own duel result), and a settle already waiting goes up with it. */
  private settle(t: GhostTrack, ghost: GhostRef, sim: Sim, haunted: boolean, sub?: string, fold = false): void {
    if (this.grudgeDone) {
      const w = this.settleWait;
      if (fold && w) {
        if (sub) w.say = { label: sub, points: 0, tone: 'normal' };
        this.pushSettle(w, sim, this.clock);
      }
      return;
    }
    this.grudgeDone = true;
    const g = this.run?.grudgeAtStart;
    const nemesis = !!t.entry.nemesis;
    const total = this.grudgeTotal(t, haunted);
    const paid = Math.max(0, total - this.grudgePaid);
    this.grudgePaid = Math.max(this.grudgePaid, total);
    const b: BeatOf<'grudgeSettled'> = { type: 'grudgeSettled', tick: sim.tick, ghost, nemesis, after: g ? (nemesis ? Math.max(g.streak, g.them) : g.them) : 1, paid };
    if (sub) b.say = { label: sub, points: 0, tone: 'normal' };
    this.settleFreeAt = this.clock;
    if (!fold && this.settleHeld(sim.tick, this.clock)) this.settleWait = b;
    else this.pushSettle(b, sim, this.clock);
  }

  /** Another moment owns the race row, and the grudge's banner (over that row for 2.2 s) would hide it:
   *  an open duel or its result's hold; then, for SETTLE_BURST_MAX_S at most, a slung or chain burst
   *  whose latest pass still flashes (the slung burst's SLING_TICKS count, a chained pass's
   *  BURST_FLASH_TICKS) or a pop's banner. (A chain counts on for CHAIN_TICKS, but a chained pass after
   *  the banner went up waits under it and plays after it; held for the whole window, the banner and
   *  the opening duel behind it came 5.5 s late.) */
  private settleHeld(tick: number, now: number): boolean {
    if (this.duels.open !== null || (this.rivalHold !== null && now < this.rivalHold.until)) {
      this.settleFreeAt = now;
      return true;
    }
    if (now - this.settleFreeAt >= SETTLE_BURST_MAX_S) return false;
    return (
      // 'Passed Your best' (C7) still to come after its duel, or flashing: the banner follows it.
      this.youClear !== null ||
      now - this.youPassAt < BURST_FLASH_TICKS / 60 ||
      tick - this.lastSlungPassTick <= SLING_TICKS ||
      (this.chainN >= 2 && tick - this.lastShownPassTick <= BURST_FLASH_TICKS) ||
      now - this.lastPopAt < (this.lastPopUnlock ? UNLOCK_BANNER_S : POP_BANNER_S)
    );
  }

  /** When the banner over the race row now (a pop's or a grudge settle's) leaves. */
  private bannerUntil(): number {
    return Math.max(this.settleBannerUntil, this.lastPopAt + (this.lastPopUnlock ? UNLOCK_BANNER_S : POP_BANNER_S));
  }

  private pushSettle(b: BeatOf<'grudgeSettled'>, sim: Sim, now: number): void {
    this.settleWait = null;
    b.tick = sim.tick;
    this.settleBannerUntil = now + (b.nemesis ? NEMESIS_BANNER_S : POP_BANNER_S);
    this.push(b, sim);
  }

  /** 'Passed Your best' (C7) for a duel it lost: its first pass, if a start-line jostle kept it, pays
   *  the base now and is spent. */
  private passYourBest(ghost: GhostRef, sim: Sim, haunted: boolean): void {
    const owed = this.youJostled.delete(ghost.id) ? PASS_GIFTS * (haunted ? 2 : 1) : 0;
    const ladder = ++this.ladderN;
    this.lastPassAt = this.youPassAt = this.clock;
    this.push({ type: 'pass', tick: sim.tick, ghost, word: 'yourBest', text: tr('say.pass.passed'), first: false, chain: 0, ladder, octave: ladderIndex(ladder).octave, gifts: owed, muted: false }, sim);
  }

  /** Your best, beaten in a duel with the crossing behind you: 'Passed Your best' once the result's
   *  hold is over and it is clear behind (C12's level band); let go if it gets back past you, wrecks,
   *  or YOU_CLEAR_S runs out. */
  private yourBestClear(f: DirectorFrame, sim: Sim, now: number, live: boolean, haunted: boolean): void {
    const w = this.youClear;
    if (!w) return;
    const t = f.tracks.find((k) => k.entry.id === w.id);
    const p = f.poses.get(w.id);
    if (!live || !t || !p || p.done || t.status === -1 || now > w.until) {
      this.youClear = null;
      return;
    }
    if (this.rivalHold && now < this.rivalHold.until) return;
    if (p.z < this.rz - LEVEL_IN_M) {
      this.youClear = null;
      this.passYourBest(this.ref(t, f, sim), sim, haunted);
    }
  }

  /** A perfect landing's stamp: its streak, title and lead parts, and the hit-stop that grows. */
  private stomp(tick: number, points: number, f: DirectorFrame, sim: Sim, motion: boolean): void {
    let late = false;
    for (const p of f.events) if (p.tick === tick && p.e.type === 'land' && p.e.quality === 'perfect') late = p.e.late;
    const n = this.streak.land('perfect', late, tick).n;
    // 'PERFECT LANDING' over 'STOMP +250', and a streak's title over 'PERFECT +250' ('DOUBLE STOMP',
    // 'STOMP STREAK 5'): no word is said twice on one stamp, and the title alone counts the streak.
    // A yeti hop keeps its title; its 1,500 is the hop's own finale stamp ('+1,500 style'), shown once.
    // Inside a streak its lead carries the streak's title instead ('YETI HOP / DOUBLE STOMP +250').
    const yeti = tick - this.yetiHopTick >= 0 && tick - this.yetiHopTick <= YETI_TITLE_TICKS;
    const lead: Array<{ label: string; points: number }> = [{ label: n >= 2 && yeti ? stompTitle(n) : tr('say.perfect'), points }];
    if (motion) this.time.pulse(HITSTOP_SCALE, STOMP_STOP[Math.min(n, STOMP_STOP.length) - 1] ?? 0.13, 'feed');
    // (Round 8: and the picture holds on the impact for a beat, longer for a streak: timescale.ts stompHoldS.)
    if (motion) this.time.pulse(STOMP_HOLD_SCALE, stompHoldS(n), 'render');
    this.lastStompAt = this.clock;
    const h = this.rivalHold;
    if (h && this.clock - (h.until - RIVAL_HOLD_S) < REQUEUE_S) h.until = this.clock + STAMP_S + RIVAL_HOLD_S;
    const s = sim.s;
    this.push({ type: 'stomp', tick, streak: n, late, title: yeti ? styleWords('yetiHop') : stompTitle(n), lead, x: s.x, z: s.z, heading: s.heading, yetiHop: yeti }, sim);
  }

  private pushFinale(b: BeatOf<'finale'>, sim: Sim, now: number, motion: boolean): void {
    const g = b.gifts > 0 ? this.extras.take(b.gifts) : 0;
    if (g !== b.gifts) {
      // The run's extras ran out: the line says only what was credited.
      b.gifts = g;
      if (b.outcome === 'caught' && b.sub) b.sub = g > 0 ? tr('say.finale.sweep', { n: g }) : tr('say.finale.sweepBare');
      else if (b.outcome === 'rode') b.sub = g > 0 ? tr('say.finale.gifts', { n: g }) : null;
    }
    if (b.stamp && motion) this.time.pulse(HITSTOP_SCALE, 0.1, 'feed');
    if (b.outcome === 'outran') this.avalancheAt = now;
    if (b.banner) this.lastFinaleAt = now;
    this.push(b, sim);
  }

  /** Which way a bump knocked you: away from the obstacle (its nearest point; a log is a segment). */
  private bumpSide(sim: Sim, id: number): -1 | 1 {
    const s = sim.s;
    const course = (sim as Partial<Sim>).course;
    if (!course) return 1;
    const k = Math.floor(id / 256);
    for (const ci of [k, k - 1, k + 1]) {
      if (ci < 0) continue;
      const o = course.chunk(ci).obstacles.find((ob) => ob.id === id);
      if (!o) continue;
      let px = o.x;
      if (o.x2 !== o.x || o.z2 !== o.z) {
        const ex = o.x2 - o.x;
        const ez = o.z2 - o.z;
        const t = Math.max(0, Math.min(1, ((s.x - o.x) * ex + (s.z - o.z) * ez) / (ex * ex + ez * ez)));
        px = o.x + ex * t;
      }
      return px > s.x ? -1 : 1;
    }
    return 1;
  }

  /** The bearing (sim heading convention) of the nearest live ghost within 60 m behind or abreast. */
  private orbitFrom(f: DirectorFrame, sim: Sim): number | null {
    const s = sim.s;
    let best = Infinity;
    let out: number | null = null;
    for (const t of f.tracks) {
      const p = f.poses.get(t.entry.id);
      if (!p || p.done) continue;
      const dz = p.z - this.rz;
      if (dz > 3 || dz < -60) continue;
      const dx = p.x - s.x;
      const d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        out = Math.atan2(dx, dz);
      }
    }
    return out;
  }

  /** The stomp metronome: ticks as the landing ring closes, the open note on the stomp window. */
  private metronome(f: DirectorFrame, sim: Sim): void {
    if (sim.s.grounded || f.airTicks <= 14 || !Number.isFinite(f.timeToLand)) {
      if (sim.s.grounded) {
        this.ticked.fill(false);
        this.prevTtl = NaN;
      }
      return;
    }
    // (Round 8: on a save's first run the stomp window opens 0.25 s out, not 0.15: the ladder moves with it, so the
    // open tick still lands as the ring burns gold.)
    const ttl = f.timeToLand - (sim.config?.firstRun ? FIRST_RUN_STOMP / 60 - TICK_AT[TICK_AT.length - 1] : 0);
    const flight = f.airTicks / 60 + f.timeToLand;
    if (Number.isNaN(this.prevTtl)) {
      // The first look at this flight: crossings already behind it stay silent.
      for (let i = 0; i < TICK_AT.length; i++) if (ttl <= TICK_AT[i]) this.ticked[i] = true;
      this.prevTtl = ttl;
      return;
    }
    for (let i = 0; i < TICK_AT.length; i++) {
      if (this.ticked[i]) continue;
      if (i === 0 && flight <= 0.8) continue;
      if (this.prevTtl > TICK_AT[i] && ttl <= TICK_AT[i]) {
        // (Latched for the flight: a re-prediction that jumps back up never repeats a tick.)
        for (let j = 0; j <= i; j++) this.ticked[j] = true;
        this.push({ type: 'stompTick', tick: sim.tick, step: TICK_STEP[i], open: i === TICK_AT.length - 1 }, sim);
        break;
      }
    }
    this.prevTtl = ttl;
  }

  /** Ghosts show off: a rival near you landing a trick is whispered, at most once per 1.5 s. */
  private tricks(f: DirectorFrame, sim: Sim, now: number): void {
    const tick = sim.tick;
    let fired = now - this.lastWhisperAt < WHISPER_S;
    for (const t of f.tracks) {
      const tr = t.tricks;
      if (!t.ready || !tr || tr.length < 4) continue;
      const id = t.entry.id;
      const n = tr.length >> 2;
      let i = this.cursors.get(id);
      if (i === undefined) {
        // First seen (the worker's reply may land mid-run): tricks already behind it stay quiet.
        i = 0;
        while (i < n && tr[i * 4] <= tick) i++;
        this.cursors.set(id, i);
        continue;
      }
      while (i < n && tr[i * 4] <= tick) {
        const q = tr[i * 4 + 1];
        const word = trickWord(tr[i * 4 + 2], tr[i * 4 + 3]);
        i++;
        if (fired) continue;
        const p = f.poses.get(id);
        if (!p || p.done) continue;
        const gap = p.z - this.rz;
        if (gap > TRICK_AHEAD || gap < -TRICK_BEHIND) continue;
        fired = true;
        this.lastWhisperAt = now;
        this.push({ type: 'ghostTrick', tick, ghost: this.ref(t, f, sim), quality: q === 1 ? 'perfect' : q === 2 ? 'sketchy' : 'clean', word, x: p.x, y: p.y, z: p.z }, sim);
      }
      this.cursors.set(id, i);
    }
  }

  /**
   * Round 12 (q2): a window run's clears, said at the flight's landing (the land event's `over`). The first clear of a
   * kind in a run names it ("Jumped a log"), once the first run's quiet start (OVER_FROM_S) is past; any other is today's
   * "Jumped over it". A fall or a crash before the landing says nothing of them (the points were counted).
   */
  private sayOver(over: readonly string[] | undefined, tick: number, sim: Sim, botched = false): void {
    const points = this.overHeld;
    this.overHeld = null;
    if (points === null) return;
    // (A botched landing names nothing: its fall's line takes the top, and the kind stays to be named; the critic's n7.
    // A crash or a fall since the takeoff names nothing either: the sim keeps a flight's list until a landing, so its
    // head may be an earlier flight's; the critic's n6, decision 3 at the critics' recheck. The latest first; the router
    // names the first kind not yet shown, and marks it once shown: the critics' recheck v3.)
    const quiet = botched || this.overFell || (sim.config?.firstRun === true && tick < OVER_FROM_S * 60);
    const kinds = quiet ? [] : [...new Set([...(over ?? [])].reverse())].filter((k) => overWords(k) !== null);
    if (kinds.length > 0) {
      this.push({ type: 'callout', tick, source: 'cleared', over: kinds, say: { label: overWords(kinds[0]) ?? styleWords('cleared'), points, tone: 'normal' } }, sim);
      return;
    }
    this.push({ type: 'callout', tick, source: 'cleared', say: { label: styleWords('cleared'), points, tone: styleTone('cleared', points) } }, sim);
  }

  /** The best combo a bank must beat to be news: your best at the start, raised by this run's banks;
   *  none (0) on a save with no best combo yet. */
  private comboBest(atStart: number): number {
    return atStart > 0 ? Math.max(atStart, this.bestBank) : 0;
  }

  /** The start-line call, on the first frame its ghost is ready (after the reveal card, if any). */
  // (Round 12, q1: and not before the race arrives, callAtS.)
  private raceCall(f: DirectorFrame, sim: Sim, now: number): void {
    const run = this.run;
    if (this.callDone || !run) return;
    // (Round 8, a quiet first run: a save's first run makes no start-line call; the steer lesson is its first idea.)
    if (sim.config?.firstRun) {
      this.callDone = true;
      this.callWaiting = false;
      return;
    }
    // (DECISIONS 523: the start says one line. The app has said it.)
    if (run.said) {
      this.callDone = this.goalDone = true;
      this.callWaiting = false;
      return;
    }
    // (Round 11, first2: a start held for its first gate calls no one until it is lifted, and then after its reveal.)
    if (run.callHeld) return;
    const at = callAtS(run);
    const field = f.tracks.map((t) => ({ id: t.entry.id, kind: t.entry.kind, role: t.entry.role, ready: t.ready, nemesis: t.entry.nemesis, rival: t.entry.rival }));
    if (this.fieldReadyAt < 0 && field.some((g) => g.ready)) this.fieldReadyAt = now;
    // Some ghost in the field will get the call once it is ready: pops wait for it, though not past the
    // usual give-up while no track has loaded at all (the call itself may still come late).
    this.callWaiting = callPick(field.map((g) => ({ ...g, ready: true })), run.bestDistAtStart) !== null && (this.fieldReadyAt >= 0 || now <= at + CALL_GIVE_UP_S);
    if (now < at) return;
    const pick = callPick(field, run.bestDistAtStart);
    if (!pick) {
      const giveUp = this.fieldReadyAt >= 0 ? Math.max(at, this.fieldReadyAt) + CALL_GIVE_UP_S : at + CALL_LATE_S;
      if (now > giveUp) {
        this.callDone = true;
        this.callWaiting = false;
      }
      return;
    }
    const t = f.tracks.find((k) => k.entry.id === pick.id);
    if (!t) return;
    // (Round 11, first2: a call held past the start comes once the field has spread: it names only a rider still ahead.
    // "Catch Old Wren" to a rider in 1st with Old Wren behind read as the game not knowing where anyone was.)
    if (run.callFromS !== undefined || (run.raceFromS ?? 0) > 0) {
      const p = f.poses.get(pick.id);
      if (!p || p.z <= this.rz + 2) {
        this.callDone = true;
        this.callWaiting = false;
        return;
      }
    }
    this.callDone = true;
    this.callWaiting = false;
    // (One line, DECISIONS 523: what the run is for, when it has a goal to say, else who to catch. A friend's race and your
    // nemesis are their own reason, and come before it.)
    const rg = run.goal;
    if (rg && GOAL_CARD.has(rg.kind) && pick.word !== 'racing' && pick.word !== 'nemesis' && !isGoalRider(rg, t.entry) && ((rg.kind !== 'rider' && rg.kind !== 'grudge') || f.tracks.some((k) => isGoalRider(rg, k.entry)))) return;
    this.goalDone = true;
    this.call = { id: pick.id, at: now };
    const ghost = this.ref(t, f, sim);
    const name = t.entry.kind === 'you' ? tr('hud.pill.best') : t.entry.name;
    // (Read out: who to race and why, each a sentence of the deck's.)
    let sr = tr(`sr.call.${pick.word}`, { name });
    const g = run.grudgeAtStart;
    if (t.entry.rival) sr += ` ${tr('sr.call.rival', { name })}`;
    if (t.entry.kind === 'friend' && run.friend) sr += ` ${tr('sr.call.rode', { name, figure: figure({ time: run.friend.time ?? null, distance: run.friend.distance }) })}`;
    else if (t.entry.kind === 'grudge' && g) sr += ` ${g.streak >= 2 ? tr('sr.call.beatRuns', { name, n: g.streak }) : tr('sr.call.beatLast', { name })}`;
    else if (t.entry.kind === 'you') sr += ` ${tr('sr.call.best', { figure: figure({ time: run.bestTimeAtStart ?? null, distance: run.bestDistAtStart }) })}`;
    // (Round 12, q2, R1: a call naming the run's goal is the goal's card.)
    // (Round 12, q2, the critics' recheck s8: a best from before the update says so on the card, as Ride did.)
    const goal = rg && GOAL_CARD.has(rg.kind) && isGoalRider(rg, t.entry) ? { time: rg.time ?? null, ...(rg.old ? { old: true } : {}) } : undefined;
    this.push({ type: 'raceCall', tick: sim.tick, ghost, word: pick.word, sr, ...(goal ? { goal } : {}) }, sim);
  }

  /**
   * Round 12 (q2, R1): the run's goal, once, in the start-line call's place (raceCall) or when no call could be made: the
   * race has arrived (callAtS).
   * Never on a save's first run (its goal is Ride's alone), nor for The Twelve's duel or last race, whose start cards say
   * them.
   */
  private goalCall(f: DirectorFrame, sim: Sim): void {
    const run = this.run;
    if (this.goalDone || !run || !this.callDone || this.callWaiting) return;
    this.goalDone = true;
    const g = run.goal;
    if (!g || !GOAL_CARD.has(g.kind) || sim.config?.firstRun) return;
    const t = f.tracks.find((k) => isGoalRider(g, k.entry));
    // (A rider goal whose rider is not in the field this run is not said: there is no one to beat on the snow.)
    if ((g.kind === 'rider' || g.kind === 'grudge') && !t) return;
    const kind: GhostKind = g.kind === 'best' ? 'you' : t ? t.entry.kind : 'pool';
    this.push({ type: 'goal', tick: sim.tick, goal: g, kind }, sim);
  }

  /** Mission and unlock pops: polled at 2 Hz, then held until nothing else owns the moment. */
  private queuePops(f: DirectorFrame, sim: Sim, now: number, dt: number, passed: GhostRef | null): void {
    const run = this.run;
    if (!run) return;
    if (sim.tick >= START_TICKS && now >= this.pollAt) {
      this.pollAt = now + 0.5;
      for (const m of run.missionsCrossed?.() ?? []) this.pops.push({ beat: { type: 'missionPop', tick: sim.tick, id: m.id, text: m.text, reward: m.reward }, since: now, waited: 0 });
    }
    // Unlocks live: jostle and wreck passes count, as they do when the run settles. But the new
    // mountain is news only once you have overtaken someone you saw: start-line jostles alone never
    // pop it (they still count toward it, and the results still show it).
    const have = run.lifetimePassed + f.passedThisRun;
    let tease: { name: string } | null = null;
    for (const u of run.unlockLadder) {
      if (this.unlockDone.has(u.id)) continue;
      if (have >= u.need) {
        if (this.shown.size === 0) continue;
        this.unlockDone.add(u.id);
        this.pops.push({ beat: { type: 'unlockPop', tick: sim.tick, id: u.id, name: u.name, biome: u.biome }, since: now, waited: 0 });
      } else if (!tease && u.need - have === 1) tease = u;
    }
    // The tease is news about the field, not about the ghost whose pass set it up: it names no ghost
    // (id -1, no name), so the HUD never takes it for a duel ghost's own news and flashes it, nameless,
    // in that duel's pill (C1/C11).
    if (passed && tease && !this.teased) {
      this.teased = true;
      this.push({ type: 'raceNews', tick: sim.tick, ghost: { id: -1, name: '', kind: 'pool', dx: 0 }, news: 'unlockTease', text: tr('say.tease', { mountain: tease.name }), pan: 0, gain: 0 }, sim);
      this.lastNewsAt = now;
    }
    // (Round 8: a showdown holds the top of the HUD until it is decided: pops wait, their clocks stopped, so the
    // rival pill and its gap are never covered on the run to the marker. ART.md 10: one banner at a time.)
    if (this.showdownId !== null) {
      for (const q of this.pops) q.since += dt;
      return;
    }
    // Only the head of the queue (a waiting unlock, else the oldest mission) runs its give-up clock;
    // anything more than POP_LATE_S after its moment goes regardless.
    const head = this.pops.findIndex((q) => q.beat.type === 'unlockPop');
    if (this.pops.length) this.pops[Math.max(0, head)].waited += dt;
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i];
      if (p.waited > (p.beat.type === 'unlockPop' ? UNLOCK_GIVE_UP_S : MISSION_GIVE_UP_S) || now - p.since > POP_LATE_S) this.pops.splice(i, 1);
    }
    if (!this.pops.length) return;
    const clear =
      now - this.lastStompAt >= POP_DEFER.stomp / 1000 &&
      now - this.lastPassAt >= POP_DEFER.pass / 1000 &&
      now - this.lastNewsAt >= POP_DEFER.news / 1000 &&
      // 'In the flow' waits out a stamp and then has the line to itself for about a second.
      now - this.lastFlowAt >= POP_DEFER.flow / 1000 &&
      // An open duel holds a pop only while it is fresh (it lives in the pill; the pop in the notice slot).
      (this.duels.open === null || now - this.duelOpenAt >= DUEL_POP_BLOCK_S) &&
      // A duel's result keeps its flash; the grudge's banner keeps the band, and goes first once only a
      // burst holds it back (behind a long duel, a pop goes up mid duel as before).
      !(this.rivalHold !== null && now < this.rivalHold.until) &&
      now >= this.settleBannerUntil &&
      !(this.settleWait !== null && this.duels.open === null) &&
      // The start-line call goes first: a pop waits while its ghost gets ready, then while it shows.
      !(this.callWaiting && !this.callDone) &&
      !(this.call && now - this.call.at < POP_DEFER.call / 1000) &&
      now - this.lastFinaleAt >= FINALE_HOLD_S &&
      !this.finales.pending &&
      // (Round 8: a save's first run holds its pops for its first FIRST_QUIET_S seconds.)
      !(sim.config?.firstRun && sim.tick < FIRST_QUIET_S * 60) &&
      now - this.lastPopAt >= (this.lastPopUnlock ? UNLOCK_BANNER_S + AFTER_UNLOCK_S : POP_DEFER.spacing / 1000);
    if (!clear) return;
    // A waiting unlock goes before any mission.
    const p = this.pops.splice(Math.max(0, this.pops.findIndex((q) => q.beat.type === 'unlockPop')), 1)[0];
    p.beat.tick = sim.tick;
    this.lastPopAt = now;
    this.lastPopUnlock = p.beat.type === 'unlockPop';
    this.push(p.beat, sim);
  }

  /** Shoulder wind: the nearest live ghost closing on you from behind, within SHOULDER_M and SHOULDER_ASIDE_M aside
   *  (DECISIONS 533: from 6 and 4, so a leader hears the one whose light is on the snow, render/huntlight.ts). */
  private shoulder(f: DirectorFrame, sim: Sim): { amt: number; pan: number } | null {
    const s = sim.s;
    let best: GhostPose | null = null;
    let bg = Infinity;
    for (const t of f.tracks) {
      const p = f.poses.get(t.entry.id);
      if (!p || p.done) continue;
      const back = this.rz - p.z;
      if (back <= 0 || back >= SHOULDER_M || Math.abs(p.x - s.x) >= SHOULDER_ASIDE_M) continue;
      if (back < bg) {
        bg = back;
        best = p;
      }
    }
    if (!best) return null;
    const k = 1 - bg / SHOULDER_M;
    return { amt: k * k, pan: Math.max(-0.85, Math.min(0.85, (best.x - s.x) / 3)) };
  }

  /** A duel with this ghost resolved won or held off within DUEL_AFTER_TICKS. */
  private afterDuel(id: number, tick: number): boolean {
    const t = this.duelEnd.get(id);
    return t !== undefined && tick - t <= DUEL_AFTER_TICKS;
  }

  private anyNear(f: DirectorFrame, m: number): boolean {
    for (const t of f.tracks) {
      const p = f.poses.get(t.entry.id);
      if (p && !p.done && Math.abs(p.z - this.rz) < m) return true;
    }
    return false;
  }

  private anyLive(f: DirectorFrame): boolean {
    for (const t of f.tracks) {
      const p = f.poses.get(t.entry.id);
      if (p && !p.done) return true;
    }
    return false;
  }

  /** A ghost's gap (ghost minus rider, + = ahead), pose and rider on the same render tick. */
  private gapOf(id: number | null, f: DirectorFrame): { id: number; gap: number } | null {
    if (id === null) return null;
    const p = f.poses.get(id);
    return p ? { id, gap: p.z - this.rz } : null;
  }

  /** Round 12 (q2, R1): the run's goal rider in the last stretch, still riding and within GOAL_HOLD_S of you (kept to
   *  GOAL_LEAVE_S once held), else null. */
  private goalInStretch(f: DirectorFrame, sim: Sim, now: number): { id: number; gap: number } | null {
    const g = this.run?.goal;
    if (!g || (g.kind !== 'rider' && g.kind !== 'grudge' && g.kind !== 'friend' && g.kind !== 'best')) return null;
    const left = sim.lineZ - sim.distance;
    if (!(left > 0 && left <= LAST_STRETCH_M)) {
      this.goalYield = false;
      return null;
    }
    const t = f.tracks.find((k) => k.ready && isGoalRider(g, k.entry));
    const r = t ? this.riderGap(t.entry.id, f) : null;
    const v = Math.max(8, sim.s.speed);
    // (The critics' recheck c2: behind you, the goal's rider gives way to a rider just ahead, the race for the next place:
    // run 11 by keys held Bram Oakhollow behind for the last 7 s with Cleo_on_Fire 0.3 s ahead, unnamed. The second
    // recheck's k2: in at GOAL_AHEAD_S, back once no rider is ahead within GOAL_BACK_S for GAP_DWELL_S, and the goal's
    // rider kept in range through it, to GOAL_LEAVE_S once held.)
    const near = r !== null && r.gap < 0 ? this.nearestRider(f) : null;
    const ahead = near !== null && near.gap > 0 && near.id !== r?.id ? near.gap / v : Number.POSITIVE_INFINITY;
    if (r === null || r.gap >= 0) this.goalYield = false;
    else if (!this.goalYield) {
      this.goalYield = ahead <= GOAL_AHEAD_S;
      this.goalYieldOut = -1;
    } else if (ahead <= GOAL_BACK_S) this.goalYieldOut = -1;
    else if (this.goalYieldOut < 0) this.goalYieldOut = now;
    else if (now - this.goalYieldOut >= GAP_DWELL_S) this.goalYield = false;
    const within = r !== null && Math.abs(r.gap) / v <= (this.goalHeld ? GOAL_LEAVE_S : GOAL_HOLD_S);
    this.goalHeld = within;
    return within && !this.goalYield ? r : null;
  }

  /** A ghost the rival pill may name: still riding (a ghost over the line has left the race), and ahead
   *  or no more than RIVAL_BEHIND_M behind. */
  private riderGap(id: number | null, f: DirectorFrame): { id: number; gap: number } | null {
    if (id === null) return null;
    const p = f.poses.get(id);
    if (!p || p.done || p.finished) return null;
    const gap = p.z - this.rz;
    return gap >= -RIVAL_BEHIND_M ? { id, gap } : null;
  }

  /** A rider still riding and how far ahead of you (m, behind under 0), however far, or null. */
  private openGap(id: number | null, f: DirectorFrame): { id: number; gap: number } | null {
    const p = id === null ? undefined : f.poses.get(id);
    return !p || p.done || p.finished ? null : { id: id!, gap: p.z - this.rz };
  }

  /** Who the gap beside the place is to: a race to the pillars' rider; the guard of a gate, or a friend whose link this
   *  answers, while they still ride and are in the race with you; else the next ahead (the place's own next step), or the
   *  next behind with nobody ahead, held through a bunched pack (steadyNext). (DECISIONS 530: "4th of 9, 36 m ahead of
   *  Bram" named the one rider there was nothing left to do about: well behind you, the guard gives the line to the next
   *  one to catch or, in front, to whoever is on your heels, and takes it back as they close.) */
  private nextRider(f: DirectorFrame, now: number): { id: number; gap: number } | null {
    const raced = f.tracks.find((t) => t.ready && (t.entry.duel !== undefined || t.entry.kind === 'friend'));
    const named = this.openGap(this.showdownId, f) ?? this.openGap(raced ? raced.entry.id : null, f);
    let ahead: { id: number; gap: number } | null = null;
    let behind: { id: number; gap: number } | null = null;
    for (const t of f.tracks) {
      const g = t.ready ? this.openGap(t.entry.id, f) : null;
      if (!g) continue;
      if (g.gap > 0) {
        if (!ahead || g.gap < ahead.gap) ahead = g;
      } else if (!behind || g.gap > behind.gap) behind = g;
    }
    if (named && named.gap > (named.id === this.nextId ? -GUARD_LEAVE_M : -GUARD_BACK_M)) return named;
    return steadyNext(this.openGap(this.nextId, f), ahead ?? behind, now - this.nextSince);
  }

  /** That gap as the corner shows it: one held figure, in metres, or seconds in the last stretch. */
  private nextGap(f: DirectorFrame, speed: number, left: number, now: number): DirectorOutput['next'] {
    const g = this.nextRider(f, now);
    if ((g ? g.id : null) !== this.nextId) {
      this.nextId = g ? g.id : null;
      this.nextSince = now;
    }
    if (!g) {
      this.nextRead.reset();
      this.nextSecs.id = -1;
      return null;
    }
    const gap = this.nextRead.show(g.id, g.gap, now);
    const k = this.nextSecs;
    if (left <= 0 || left > LAST_STRETCH_M) {
      k.id = -1;
      return { id: g.id, gap };
    }
    if (k.id !== g.id) {
      k.id = g.id;
      k.v = Number.NaN;
    }
    const v = gapSecs(g.gap, speed, k.v, now - k.at);
    if (v !== k.v) {
      k.v = v;
      k.at = now;
    }
    return { id: g.id, gap, s: v };
  }

  /** The nearest riding ghost ahead, else the nearest riding ghost behind within RIVAL_BEHIND_M, else
   *  none: a wreck, or a ghost a kilometre back, is no race ('fjord348 1974 m behind'). */
  private nearestRider(f: DirectorFrame): { id: number; gap: number } | null {
    let ahead: { id: number; gap: number } | null = null;
    let behind: { id: number; gap: number } | null = null;
    for (const t of f.tracks) {
      if (!t.ready) continue;
      const g = this.riderGap(t.entry.id, f);
      if (!g) continue;
      if (g.gap > 0) {
        if (!ahead || g.gap < ahead.gap) ahead = g;
      } else if (!behind || g.gap > behind.gap) behind = g;
    }
    return ahead ?? behind;
  }

  /** How many fifths of a catch have been heard. */
  private tuckN = 0;

  /** A ghost as beats name it. dx: ghost x minus rider x in sim metres (0 without a pose). */
  /** Round 8: the gates and the field's rival rules, as beats. A charm gate coming up is named once, its three
   *  offers left to right as its arches stand (GATE_CALL_M out, or at once if a run starts nearer). A showdown's start,
   *  its result and a stolen wisp come from the rival rules' events (director.rivalEvents), each naming its rider;
   *  while a showdown runs, its rival holds the pill (rivalPick reads `showdownId`), so who leads is the pill's gap. */
  private rivalsAndGates(f: DirectorFrame, sim: Sim, live: boolean): void {
    const s = sim.s;
    if (live) {
      // (A sim built before round 8, or a test's stand-in, has no gates.)
      for (const g of sim.charmGates ?? []) {
        if (g.lane >= 0 || this.gatesCalled.has(g.index)) continue;
        if (!g.offers.some((o) => o >= 0)) break;
        if (g.z - s.z > GATE_CALL_M) break;
        this.gatesCalled.add(g.index);
        if (g.z - s.z < GATE_CALL_LATE_M) break;
        // (Round 10, D1: not named on a first ride. Round 11, teach1: never named on the callout line: each arch wears its
        // gist as a tag, render/archtags.ts, and the run's first gate from run 2 has its tip, 'Ride through one'. The
        // beat stays for its sound.)
        this.push({ type: 'charmGate', tick: sim.tick, phase: 'near', gate: g.index, offers: g.offers, id: -1, lane: -1 }, sim);
        break;
      }
    }
    // (Round 11, first2: a showdown's start held for the run's first gate is said once the hold is lifted.)
    const held = this.heldShowdown;
    // (Once the reveal has gone too: a race card waiting behind it went stale, "180 m" with the line 90 m off.)
    if (held && !this.run?.callHeld && this.clock >= (this.run?.callFromS ?? 0) - 0.3) {
      this.heldShowdown = null;
      if (this.showdownId === held.ghost.id) {
        // (Its rider already well ahead or well behind: no longer a race, so never said, and the pill is the field's.)
        const p = f.poses.get(held.ghost.id);
        if (!p || Math.abs(p.z - sim.s.z) > SHOWDOWN_STALE_M) {
          this.quietShowdown = held.ghost.id;
          this.showdownId = null;
        } else this.push({ ...held, tick: sim.tick, ahead: p.z - this.rz }, sim);
      }
    }
    // (A carrier's trail: a note a fifth, climbing.)
    const fifth = f.tuck ? Math.min(5, Math.floor(f.tuck * 5) + 1) : 0;
    if (live && fifth > this.tuckN) this.push({ type: 'tuck', tick: sim.tick, n: fifth }, sim);
    this.tuckN = fifth;
    for (const { tick, e } of this.rivalEvents) {
      const t = f.tracks[e.rival];
      if (!t) continue;
      const ghost = this.ref(t, f, sim);
      // (A wisp stolen and a showdown won are called by the sim's own style line, with their points: 'Wisp stolen',
      // 'Showdown won'.)
      // (A power-up caught is the sim's own event, said there; a thread of light runs from the ghost that had it.)
      if (e.type === 'steal' || e.type === 'catch') {
        this.push({ type: 'steal', tick, ghost }, sim);
        continue;
      }
      // (Round 11: a gift draws as a steal did, a thread of the ghost's light to the rider; it says itself by its style.)
      if (e.type === 'gift') {
        this.push({ type: 'steal', tick, ghost, gift: true }, sim);
        continue;
      }
      const who = ghost.kind === 'you' ? tr('hud.pill.best') : ghost.name;
      if (e.phase === 'start') {
        this.showdownId = t.entry.id;
        // (Round 11, clear5: where its rider is, for the card's words.)
        const at = f.poses.get(t.entry.id);
        const b: BeatOf<'showdown'> = { type: 'showdown', tick, phase: 'start', ghost, markerZ: e.markerZ, ahead: at ? at.z - this.rz : undefined, say: { label: tr('say.raceToBanner'), points: 0, tone: 'big' } };
        if (this.run?.callHeld) this.heldShowdown = b;
        else this.push(b, sim);
      } else {
        // (Round 11, first2: one never said ends in silence too, as does one that ended while its start was still held:
        // a race card and its result in the same moment read as a race from nowhere.)
        if (this.quietShowdown === t.entry.id || this.heldShowdown?.ghost.id === t.entry.id) {
          if (this.showdownId === t.entry.id) this.showdownId = null;
          this.quietShowdown = null;
          this.heldShowdown = null;
          if (e.phase === 'won') this.quietWonTick = tick;
          continue;
        }
        this.showdownId = null;
        // (The result owns the rival pill for a moment, as a duel's does: ART.md 10.)
        this.rivalHold = { id: t.entry.id, until: this.clock + RIVAL_HOLD_S };
        if (e.phase === 'won') this.push({ type: 'showdown', tick, phase: 'won', ghost, markerZ: e.markerZ }, sim);
        else this.push({ type: 'showdown', tick, phase: 'lost', ghost, markerZ: e.markerZ, say: { label: tr('hud.call.lightLost', { name: who }), points: 0, tone: 'normal' } }, sim);
      }
    }
  }

  private ref(t: GhostTrack, f: DirectorFrame, sim: Sim): GhostRef {
    const p = f.poses.get(t.entry.id);
    const ref: GhostRef = { id: t.entry.id, name: t.entry.name, kind: t.entry.kind, dx: p ? p.x - sim.s.x : 0 };
    if (t.entry.role) ref.role = t.entry.role;
    return ref;
  }

  private push(b: Beat, sim: Sim): void {
    this.beats.push(b);
    const muted = (b.type === 'pass' || b.type === 'passedBy') && b.muted;
    const entry: BeatLogEntry = { t: sim.tick / 60, type: b.type, named: NAMED.has(b.type) && !muted };
    if (b.say) entry.label = b.say.label;
    switch (b.type) {
      case 'stomp':
        entry.label = b.title;
        entry.tier = b.streak;
        break;
      case 'pass':
        entry.label = b.ghost.name;
        entry.word = b.word;
        entry.gifts = b.gifts;
        break;
      case 'passedBy':
        entry.label = b.ghost.name;
        // (A ghost riding past your wreck, for telemetry: the log has no field of its own for it.)
        if (b.wreck) entry.grade = 'wreck';
        break;
      case 'grudgeSettled':
      case 'raceCall':
        entry.label = b.ghost.name;
        break;
      case 'raceNews':
        entry.label = b.text;
        break;
      case 'duel':
        entry.label = b.ghost.name;
        entry.grade = b.phase;
        entry.gifts = b.gifts;
        break;
      case 'bank':
        entry.tier = b.tier;
        break;
      case 'driftRelease':
        entry.tier = b.tier;
        break;
      case 'nearMiss':
        entry.grade = b.grade;
        break;
      case 'flow':
        entry.grade = b.phase;
        break;
      case 'finale':
        entry.label = b.text;
        entry.gifts = b.gifts;
        entry.grade = String(b.grade);
        break;
      case 'finish':
        entry.grade = `${b.rank}/${b.of}${b.pb ? ' pb' : ''}`;
        break;
      case 'missionPop':
        entry.label = b.text;
        break;
      case 'unlockPop':
        entry.label = b.name;
        break;
      case 'graveyard':
        entry.gifts = b.gifts;
        break;
      default:
        break;
    }
    if (this.log.length >= LOG_MAX) this.log.shift();
    this.log.push(entry);
  }
}
