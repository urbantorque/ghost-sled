import { paceOf } from './slowriders';
import { CAUGHT, fieldPowers } from '../sim/core';
import { type RiderPoint, type RivalEvent, RivalWatch, draftsOn } from '../sim/rivals';
import { riderByName } from '../bot/roster';
import { type Course, type Ramp, courseFor } from '../sim/course';
import { isCoreRecord, isTracksRecord } from '../sim/replay';
import { greatLift } from './shortrun';
import type { GhostKind } from '../ui/contract';
import type { GhostRole } from './beats';
import { AIR_RATE, OPENER_HEAD, OPENER_AIR, OPENER_MIN, IDLE_MAX, PACE_MAX, PACE_MIN, openerEnd, openerLead, openerOf, openerRate, PACE_AIM, PACE_EVERY, PACE_FROM, easeSpeed, idleOffset, ownOnMap, paceRate, playedOnMap, PACE_OPEN, reading, type Slip, slipMap, slowMap, stringOffset } from './pacer';
import { slipsFor } from './gates';
import { hashString } from '../sim/prng';
import { FINISH_Z, type Standing } from './standing';
import {
  F_AIRPITCH,
  F_AIRYAW,
  F_CARVE,
  F_FLAGS,
  F_HEADING,
  F_LEAN,
  F_SPEED,
  F_X,
  F_Y,
  F_Z,
  FLAG_DASHING,
  FLAG_DRIFTING,
  FLAG_WARDED,
  FLAG_FALLING,
  FLAG_DOWN,
  FLAG_UP,
  FLAG_GROUNDED,
  unpackTrick,
  FRAME_STRIDE,
  PoolGhostData,
  SAMPLE_EVERY,
  type TrialTallyData,
  WorkerIn,
  WorkerOut,
} from './ghostdata';

// Ghost race management on the main thread: picks the field, asks the worker for trajectories,
// answers "where is ghost N at tick T", detects overtakes and slipstreams. Ghosts are never
// colliders; the only way they touch the sim is the logged draft bit.

export interface GhostEntry {
  id: number;
  name: string;
  kind: GhostKind;
  score: number;
  record: string;
  /** The field's role for this ghost (field.ts pickField); absent for an unplanned pick. */
  role?: GhostRole;
  /** A grudge promoted to nemesis (three wins in a row). */
  nemesis?: boolean;
  /** Your rival for the run (field.ts rivalOf). */
  rival?: boolean;
  /** It reads your pace as you ride (pacer.ts). */
  reads?: boolean;
  /** One of The Twelve you race head to head (gates.ts rivalPace): the rate its record plays at, and the seconds its slips
   *  give back. */
  duel?: { pace: number; lost: number };
  /** Whether its record rode the core ride's ramps (read once, ramped). */
  core?: boolean;
  /** And whether it rode the course as it stands now, its big walls where they are (read once, walled). */
  big?: boolean;
}

const ramped = (e: GhostEntry): boolean => (e.core ??= isCoreRecord(e.record));
const walled = (e: GhostEntry): boolean => (e.big ??= isTracksRecord(e.record));

/** A rider reading you: its clock from here on, in its own ticks. */
export interface Warp {
  from: number;
  at: number;
  rate: number;
}

/** What the worker read off a run, in the run's own ticks: a rider reading you moves on from these. */
interface OwnRun {
  ticks: number;
  crashTick: number;
  finishTick: number;
  stageTicks: number[];
  tricks: Int32Array;
}

export interface GhostTrack {
  entry: GhostEntry;
  ready: boolean;
  frames: Float32Array | null;
  /** The rate its run plays at: 1, or under it for a slow rider (slowriders.ts). */
  pace: number;
  /** How far ahead of its own pace a pack rider surges, in played ticks (negative: it fades first). */
  swing: number;
  /** The played tick its surges end on: its finish, or the end of its run. */
  swingEnd: number;
  /** A slow rider's race tick at each sample, flying near true speed (pacer.ts slowMap), else null. */
  map: Float32Array | null;
  /** Where it slips, in its own ticks (pacer.ts slipMap). */
  slips: readonly Slip[];
  /** Set once a rider reading you has been read: its clock from then on. */
  warp: Warp | null;
  /** Every clock it has ridden on, in order (from, at, rate: three numbers a reading), and the surge it had
   *  before the first: the highlight reel asks where it was at a tick of the race that was (poseThen). */
  warps?: number[];
  swing0?: number;
  /** The power-up it carries (core.ts POWER), or -1: yours once you have ridden in its trail (rivals.ts RivalWatch). */
  power: number;
  /** The tick it was brought in beside you at a stage line (relay), or -1: from then on it rides its own run from there. */
  joined: number;
  /** The rate a rider reading you rides at, under the air's. */
  rate: number;
  own: OwnRun | null;
  /** The same of every rider, for one brought in at a stage line (relay), whose `own` it becomes. */
  read: OwnRun | null;
  samples: number;
  ticks: number;
  crashTick: number;
  /** The tick it crossed the finish line, -1 for a run that did not finish. */
  finishTick: number;
  /** The tick it crossed each stage line it reached. */
  stageTicks: number[];
  distance: number;
  tricks: Int32Array | null;
  /** +1 player ahead, -1 ghost ahead, 0 undecided. */
  status: number;
  passed: boolean;
  passedTimes: number;
  crashSeen: boolean;
}

export interface GhostPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  airYaw: number;
  airPitch: number;
  lean: number;
  speed: number;
  carve: number;
  grounded: boolean;
  drifting: boolean;
  /** Spending a lantern: a dash (its record says so), and a ward's moment after a hit. */
  dashing: boolean;
  warded: boolean;
  /** A fall (round 7), as the sim's SledState.fall: 0 riding, 1 tumbling to a stop, 2 down, 3 getting up. */
  fall: number;
  /** Past the end of its run: crashed (or stopped past the line) at the last sample. */
  done: boolean;
  /** Seconds since it crashed, for the fade-out. */
  sinceDone: number;
  /** Over the finish line at this tick: a run that ended well (no wreck to mark). */
  finished: boolean;
  /** Round 8: in the air, the trick posed (tricks.ts TRICK; 0 none), a grab's side (-1, 1; 0 none) and its tier, as
   *  its record rode it (ghostdata.ts packTrick), so its glass takes the rider's trick poses. */
  move: number;
  grab: number;
  tier: number;
}

export type RaceEvent = { type: 'pass'; track: GhostTrack; first: boolean } | { type: 'joined'; track: GhostTrack } | { type: 'passedBy'; track: GhostTrack } | { type: 'crashed'; track: GhostTrack };

/** The stage relay (GhostRace.relay): nobody within this long (s) of you brings one in; */
export const RELAY_NEAR_S = 1.5;
/** one at least this far off (s), out of your sight; */
export const RELAY_FAR_S = 3.5;
/** this far ahead of you (s, and m at least); */
export const RELAY_AHEAD_S = 1.1;
export const RELAY_AHEAD_M = 26;
/** with at least this much run (m) to the line left; */
export const RELAY_LEAST_M = 700;
/** and the one whose pace over it is nearest this share of the seconds your last stage took: a touch quicker. */
export const RELAY_PACE = 0.98;

export function emptyPose(): GhostPose {
  return { x: 0, y: 0, z: 0, heading: 0, airYaw: 0, airPitch: 0, lean: 0, speed: 0, carve: 0, grounded: true, drifting: false, dashing: false, warded: false, fall: 0, done: false, sinceDone: 0, finished: false, move: 0, grab: 0, tier: 0 };
}

/** A track's place in the race order. */
export function trackStanding(t: Pick<GhostTrack, 'finishTick' | 'distance'>): Standing {
  return { time: t.finishTick >= 0 ? t.finishTick / 60 : null, distance: t.distance };
}

/** A track's real run, whatever it rode against you. A rider reading you finishes where your race took it,
 *  which your results show, but a grudge or a rematch rides this. */
export function realStanding(t: Pick<GhostTrack, 'own' | 'pace' | 'finishTick' | 'distance'>): Standing {
  return t.own ? { time: t.own.finishTick >= 0 ? t.own.finishTick / t.pace / 60 : null, distance: t.distance } : trackStanding(t);
}

let nextReq = 1;

/** Round 12 (the g1 lane, G3): how long the results hold the bot jobs (ms) after they come up: none. The jobs run from
 *  the results' first frame, in the bots' kept worker, on every way into the results (a run's end, the reel's, the ride
 *  home's). G3 first held them 2.1 s (the story's button beat, ui/sequence.ts STORY_TIMING.BUTTON_MS, and a frame) to
 *  keep the story's first seconds clear; no frame figure showed that gain (the results' first half second was 50 ms on
 *  both builds), and its cost was measured: the Cup's rivals 1.3 s later on mains (batch 10b), and on battery the
 *  fields starved, a job begun at every results and ended by the next run before it finished (batch 14). With f2's
 *  window the jobs are 37% longer and the title no longer finishes the Daily's before Ride, so a 3 s stay would have
 *  left a held job about 1 s (the main lane's call at round-12's merge; notes/r12-g1.md). The constant and jobsWait stay
 *  the knob. (r1's settle signal, the story's "button" beat, starts nothing here. A finish's wait, b1's 3 or 4.5 s,
 *  comes before the results and holds the jobs as a run does.) */
export const JOBS_AFTER_RESULTS_MS = 0;

/** Round 12 (the g1 lane, G3): whether the bot jobs wait (GhostManager.holdJobs), by the phase and the time: they run on
 *  the boot and the title, and on the results from JOBS_AFTER_RESULTS_MS after the results came up (`resultsAt`, a
 *  frame's time: at once while it is 0); a run, the reel and the ride home hold them (round 11's rule,
 *  notes/r11-perf.md 3a and 3f). */
export function jobsWait(phase: string, now: number, resultsAt: number): boolean {
  if (phase === 'title' || phase === 'boot') return false;
  return !(phase === 'results' && now - resultsAt >= JOBS_AFTER_RESULTS_MS);
}

/** Round 12 (DECISIONS 454, f2): the rules every bot job's riders ride: the window (the record's bit 30) beside round
 *  11's rules with their lines. The player rides the window too (windowrules.ts liveRules), but the lines only from run
 *  6, and not at all on the dev server's ?r11rules or ?r10rules, which this constant does not follow: a field before run
 *  6 rides lines its player does not have (notes/r12-f2.md, "The fields' lamplit lines"). */
export const JOB_WINDOW = true;
/** And the course those riders ride: the Ghost Tracks' (sim/ghosttracks.ts). */
const JOB_RULES = 3;

/** A Daily's or a Cup's pool job, as the worker is asked it: with the rules its riders ride (ghostdata.ts WorkerIn). */
export function poolAsk(reqId: number, seed: number, count: number, salt: number, budgetRuns?: number, maxTicks?: number): Extract<WorkerIn, { type: 'pool' }> {
  return { type: 'pool', reqId, seed, count, salt, budgetRuns, maxTicks, window: JOB_WINDOW, core: JOB_RULES };
}

/** The week's Trial field job, with the rules its riders ride. */
export function trialAsk(reqId: number, week: string, maxTicks?: number): Extract<WorkerIn, { type: 'trial' }> {
  return { type: 'trial', reqId, week, maxTicks, window: JOB_WINDOW, core: JOB_RULES };
}

/** A pack rider's surge, as a share of its run: over three swings that is about 17% either side of its
 *  own speed, or 2.5 s at a two-minute pace. A field spaced by finish time only ever drifts apart, so the
 *  riders around you trade places instead. They still finish on their real time, and your best, your
 *  grudge and a friend are never touched: those are promises. */
const PACK_SWING = 0.018;
const SWINGS = 3;

type Clocked = Pick<GhostTrack, 'pace' | 'swing' | 'swingEnd'> & Partial<Pick<GhostTrack, 'map' | 'warp'>>;

/** A track's place in its own run at a tick of this race. */
export function clock(t: Clocked, tick: number): number {
  if (t.warp) return t.warp.at + (tick - t.warp.from) * t.warp.rate;
  const played = t.swing !== 0 && tick > 0 && tick < t.swingEnd ? tick + t.swing * Math.sin((Math.PI * SWINGS * tick) / t.swingEnd) : tick;
  return t.map ? ownOnMap(t.map, played, t.pace) : played * t.pace;
}

/** The tick of this race a track reaches a place in its own run: the inverse of clock. */
export function unclock(t: Clocked, at: number): number {
  if (t.warp) return Math.round(t.warp.from + (at - t.warp.at) / t.warp.rate);
  const flat = t.map ? playedOnMap(t.map, at, t.pace) : at / t.pace;
  if (t.swing === 0) return Math.round(flat);
  const reach = Math.abs(t.swing) + 2;
  let lo = flat - reach;
  let hi = flat + reach;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (clock(t, m) < at) lo = m;
    else hi = m;
  }
  return Math.round((lo + hi) / 2);
}

/** Round 11 (the smooth1 lane): a bot job (GhostManager.botJob). Round 12 (the g1 lane, G3): its message, made for its
 *  request (`reqId` 0 while not posted to the bots' worker), how it reads the worker's answers (true once it was
 *  answered, and settled), and how it fails. (The j1 lane: and how far it has got in the worker it was posted to.) */
interface BotJob extends JobPace {
  ask: (reqId: number) => WorkerIn;
  reqId: number;
  take: (m: WorkerOut) => boolean;
  fail: () => void;
}

/** Round 12 (the j1 lane): how far a bot job has got in the worker it was posted to, as the page has heard it. `posted`
 *  is when it was posted (performance.now(), ms); `done` of `of` the steps its worker last told (0 of 0 until it first
 *  tells); `told` each word, its steps done and the time its worker told it on the worker's own clock (ms; only the
 *  differences are read); `heard` when the page heard its first word and its last, on the page's clock (0 before). */
export interface JobPace {
  posted: number;
  done: number;
  of: number;
  told: [number, number][];
  heard: [number, number];
}

/** Round 12 (the j1 lane, DECISIONS 473): the share of its time a bot job has run from which a run's start lets it
 *  finish beside the run (GhostManager.holdJobs), its field kept as if it had finished on the results; under it the job
 *  is ended, as before, and begun again at the next results. */
export const JOB_KEPT_FROM = 0.5;

/** Round 12 (the j1 lane, its critic's j1): the share of its steps a job must have told to be let finish, whatever its
 *  time reads, so a misread never leaves more than 70% of a job beside a run. Half a job's time came with 31 to 51% of
 *  its steps told (33 whole jobs at 1x, 4x and 6x, notes/r12-j1.md): at 30% the floor ends none of them at half. */
export const JOB_KEPT_STEPS = 0.3;

/** Round 12 (the j1 lane, its critic's j1): a job's own time, with stalls left out (a worker frozen by an app switch, a
 *  frozen tab or a sleeping laptop, while the page's clock runs on). Each stretch of it counts at most what its steps
 *  would take at the job's rate now, times JOB_STRETCH: the stretch between two words by the steps between them, the
 *  stretch since its last word as JOB_QUIET_STEPS (a ride is two), the stretch from its post to its first word as
 *  JOB_START_STEPS. On this laptop (notes/r12-j1.md, 1715 words of 78 jobs at 1x, 4x and 6x) a stretch between two
 *  words on the worker's clock was at most 3.3 times its steps at the rate (99% under 1.7); the last word at a hold was
 *  at most 1.5 rides old; a new worker's first word, on a busy page, came at most 10.9 rides after its post. */
export const JOB_STRETCH = 4;
export const JOB_QUIET_STEPS = 2 * JOB_STRETCH;
export const JOB_START_STEPS = 32;

/** A job silent this long (its words' steps at its rate now, and this many ms at least) is stalled: under half, so a run's
 *  start ends it and the next results begin it again, as before the lane. On this laptop the page heard a job's words at
 *  most 3.9 rides apart (7.7 steps, 1.2 s, a long frame at 4x; 99% under 1.5 rides): twenty steps is ten rides, more
 *  than twice that; and 2 s holds it on a fast worker beside a page whose frame runs long. */
export const JOB_STALL_STEPS = 20;
export const JOB_STALL_MS = 2000;

/** Round 12 (the j1 lane): the share of its time a bot job in flight has run, from its own progress on this device: the
 *  time it has run, against that and the time its steps not yet told would take at the rate it tells them now, over the
 *  later half of its steps told (a step a ride or a replay, bot/pool.ts RIDE_STEPS). Its worker's start and its first
 *  rides' set-up and warm-up are time it has run, but no part of the rate: on a slow CPU a new worker's first ride took
 *  three of its later ones, and a rate from its first word read a job at half its time as 39 to 45%; over the later
 *  half, 47 to 49% (notes/r12-j1.md). No constant and no other job's time: a slow CPU tells its steps slowly, and its
 *  time left is as long. The rate is the worker's own (its times in its words), so a page too busy to hear each word as
 *  it comes reads it right. The time it has run is the page's since its post, but with stalls left out (JOB_STRETCH),
 *  and a job silent too long is stalled and counts 0 (JOB_STALL_STEPS). A job told fewer than two words, or whose
 *  words' times cannot time its rate (a clock coarser than its steps), has no rate yet and counts 0; one that has told
 *  its last step, 1. A replay costs about half a ride or less (two steps a ride), so the time left errs long if at all. */
export function jobShare(j: JobPace, now: number): number {
  if (j.of <= 0) return 0;
  if (j.done >= j.of) return 1;
  const w = j.told;
  const n = w.length;
  if (n < 2) return 0;
  const [done, lastAt] = w[n - 1];
  // (From its first word at half its steps told so far, or the word before its last.)
  let k = 0;
  while (k < n - 2 && w[k][0] * 2 < done) k++;
  const [from, fromAt] = w[k];
  // (A clock clamped coarser than its steps can read a stretch of them as no time: no rate, not "no time left".)
  if (done <= from || lastAt <= fromAt) return 0;
  const step = (lastAt - fromAt) / (done - from);
  const quiet = Math.max(0, now - j.heard[1]);
  if (quiet > Math.max(JOB_STALL_STEPS * step, JOB_STALL_MS)) return 0;
  let ran = Math.min(j.heard[0] - j.posted, JOB_START_STEPS * step) + Math.min(quiet, JOB_QUIET_STEPS * step);
  for (let i = 1; i < n; i++) ran += Math.min(w[i][1] - w[i - 1][1], JOB_STRETCH * step * (w[i][0] - w[i - 1][0]));
  // (Words the page heard late, behind a long frame, would count their wait twice: never more than the page's own time.)
  ran = Math.min(ran, now - j.posted);
  const left = (j.of - done) * step;
  return ran > 0 ? ran / (ran + left) : 0;
}

/** Whether a job a run finds in flight is let finish: from half its time (jobShare, JOB_KEPT_FROM) with 30% of its steps
 *  told (JOB_KEPT_STEPS). So at most half a job rides beside the run, and usually less; and were its time misread, never
 *  more than 70% of it. */
export function jobKept(j: JobPace, now: number): boolean {
  return j.of > 0 && j.done >= JOB_KEPT_STEPS * j.of && jobShare(j, now) >= JOB_KEPT_FROM;
}

/** Round 12 (the j1 lane): whether a run's start may let a job past half finish (jobKept), by the save's runs before
 *  it: on every run but a fresh save's first. Per save, not per session: a save's results offer the Daily only from its
 *  third run (goals.ts DAILY_FROM_RUNS), so the title's Daily finished beside a fresh save's run 1 is no field it could
 *  ride next, and that ride keeps every core. A returning save's first ride of a session does carry a title's job past
 *  half: that is what gives a quick title "Today's Daily" on run 2 (the main lane's call, notes/r12-j1.md). */
export function jobsMayFinish(runs: number): boolean {
  return runs > 0;
}

export class GhostManager {
  tracks: GhostTrack[] = [];
  private worker: Worker | null = null;
  private poolWaiters = new Map<number, (g: PoolGhostData[]) => void>();
  private generation = 0;
  /** Reading your pace (pacer.ts): the next reading's tick, your place and speed at the last one. */
  private paceAt = PACE_FROM;
  private paceZ = 0;
  private paceTick = 0;
  private paceV = 0;
  private readers = 0;
  /** Your quickest reading this run (the opener sees you slow against it, pacer.ts openerLead). */
  private openerPeak = 0;
  /** How far the sled has been left to itself, 0 to 1 (pacer.ts leftAlone): the riders reading it ride on. Set a frame. */
  leftAlone = 0;
  /** Round 12, p1: the seconds this run holds its race, for its opener (voice.ts raceFromFor: a save's run 1 until 20 s,
   *  run 2 until 6 s; pacer.ts openerHeldS: none on a run 1 a friend's link opened), set by the app as each run starts:
   *  on a save's own run 1 the opener answers you until 20 s after it (pacer.ts openerEnd). */
  raceFromS = 0;
  /** The stage whose line this race ends on (a short first run, shortrun.ts), or null for the course's own finish. Set
   *  before the field: every place, pass and margin then reads each rider at the line you race to. */
  lineStage: number | null = null;
  /** A short first run's great ramp (course.ts GREAT_RAMP): its riders' records were ridden without it, so they are
   *  lifted over it as you are (shortrun.ts greatLift). Null on every other run. */
  great: Ramp | null = null;
  onReady: (() => void) | null = null;
  /** Round 11 (the smooth1 lane): the bot jobs (the Daily's, the Cup's and the Trial's riders) not yet answered, and
   *  whether a run holds them (holdJobs). Round 12 (the g1 lane, G3): in the order asked, all in one worker of their own
   *  (`bots`), made once and kept while it idles, so the results no longer start a worker a job. */
  private readonly jobs: BotJob[] = [];
  private jobsHeld = false;
  private bots: Worker | null = null;

  constructor() {
    try {
      this.worker = new Worker(new URL('../workers/ghost.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<WorkerOut>) => this.onMessage(e.data);
      this.worker.onerror = (e) => console.warn('[ghosts] worker error', e.message);
    } catch (err) {
      // (Round 11, DECISIONS 444: a note, not a warning: a browser with no Worker plays on without its rivals' worker, and
      // CrazyGames' QA reads warnings as faults. qa section 12.)
      console.info('[ghosts] worker unavailable', err);
    }
  }

  private onMessage(m: WorkerOut): void {
    if (m.type === 'trajectory') {
      const gen = Math.floor(m.id / 1000);
      if (gen !== this.generation) return;
      const t = this.tracks.find((k) => k.entry.id === m.id);
      if (!t) return;
      // A ghost's run plays at its own clock, so every time the worker read off it moves with that.
      t.frames = m.frames;
      t.samples = m.samples;
      const end = m.finishTick >= 0 ? m.finishTick : m.ticks;
      t.map = slowMap(m.frames, m.samples, t.pace, end);
      const lost = t.entry.duel ? slipsFor(t.entry.duel.lost) : null;
      if (lost?.n) ({ map: t.map, slips: t.slips } = slipMap(t.map, m.frames, m.samples, t.pace, end, lost.n, lost.each, hashString(t.entry.name)));
      t.swingEnd = Math.round(end / t.pace);
      if (t.entry.kind === 'pool' && t.entry.role) t.swing = PACK_SWING * t.swingEnd * (t.entry.id % 2 === 0 ? 1 : -1);
      const at = (tick: number): number => (tick < 0 ? tick : unclock(t, tick));
      t.ticks = at(m.ticks);
      t.crashTick = at(m.crashTick);
      t.finishTick = at(this.overLine(m));
      t.stageTicks = m.stageTicks.map(at);
      t.distance = m.distance;
      t.tricks = t.pace === 1 && t.swing === 0 ? m.tricks : m.tricks.map((v, i) => (i % 4 === 0 ? at(v) : v));
      t.read = { ticks: m.ticks, crashTick: m.crashTick, finishTick: m.finishTick, stageTicks: m.stageTicks, tricks: m.tricks };
      if (t.entry.reads) t.own = t.read;
      // (Round 8, the first pass: a first run's opener left the line a moment before you, pacer.ts OPENER_HEAD.)
      if (t.own && this.tracks.filter((k) => k.entry.reads).indexOf(t) === openerOf(this.readers)) {
        t.warp = { from: 0, at: OPENER_HEAD, rate: t.rate };
        t.warps = [0, OPENER_HEAD, t.rate];
        t.swing0 = t.swing;
        t.swing = 0;
        this.retime(t, t.own, t.warp);
      }
      t.ready = m.samples > 0;
      if (this.tracks.every((k) => k.ready)) this.onReady?.();
    } else if (m.type === 'pool') {
      this.poolWaiters.get(m.reqId)?.(m.ghosts);
      this.poolWaiters.delete(m.reqId);
    } else if (m.type === 'error') {
      if (m.id < 0) {
        this.poolWaiters.get(-m.id)?.([]);
        this.poolWaiters.delete(-m.id);
      } else {
        const t = this.tracks.find((k) => k.entry.id === m.id);
        if (t) this.tracks.splice(this.tracks.indexOf(t), 1);
        console.warn('[ghosts] replay failed', m.message);
      }
    }
  }

  /** Start a new race field. Ids are namespaced per generation so stale replies are ignored. */
  setField(entries: Omit<GhostEntry, 'id'>[]): void {
    this.generation++;
    this.tracks = entries.map((e, i) => ({
      entry: { ...e, id: this.generation * 1000 + i },
      pace: e.duel?.pace ?? paceOf(e.record),
      slips: [],
      swing: 0,
      swingEnd: 0,
      map: null,
      warp: null,
      joined: -1,
      power: -1,
      rate: e.duel?.pace ?? paceOf(e.record),
      own: null,
      read: null,
      ready: false,
      frames: null,
      samples: 0,
      ticks: 0,
      crashTick: -1,
      finishTick: -1,
      stageTicks: [],
      distance: 0,
      tricks: null,
      status: 0,
      passed: false,
      passedTimes: 0,
      crashSeen: false,
    }));
    this.paceAt = PACE_FROM;
    this.paceZ = 0;
    this.paceTick = 0;
    this.paceV = 0;
    this.readers = this.tracks.filter((t) => t.entry.reads).length;
    this.openerPeak = 0;
    this.leftAlone = 0;
    const msg: WorkerIn = { type: 'replay', jobs: this.tracks.map((t) => ({ id: t.entry.id, record: t.entry.record })) };
    if (this.worker && this.tracks.length) this.worker.postMessage(msg);
  }

  /** Reset race status for a fresh run with the same field (Run Again on the same ghosts). */
  resetRace(): void {
    for (const t of this.tracks) {
      t.status = 0;
      t.passed = false;
      t.passedTimes = 0;
      t.crashSeen = false;
    }
  }

  get allReady(): boolean {
    return this.tracks.every((t) => t.ready);
  }

  /** The race field with you in it: every ghost ready or still loading (a replay that failed or came
   *  back empty is out), plus you. standings() counts only the ready ones. */
  get fieldSize(): number {
    let n = 1;
    for (const t of this.tracks) if (t.ready || t.frames === null) n++;
    return n;
  }

  /** Round 8, the trials lane: the week's Trial field (trialfield.ts) in its own short-lived worker, as the Cup's pool
   *  is: its riders, and each one's tally for the medal's targets. Empty when the worker fails. */
  generateTrial(week: string, maxTicks?: number): Promise<{ ghosts: PoolGhostData[]; tallies: TrialTallyData[] }> {
    return new Promise((resolve) => {
      const none = { ghosts: [], tallies: [] };
      this.botJob(
        (reqId): WorkerIn => trialAsk(reqId, week, maxTicks),
        (m, reqId) => (m.type === 'trial' && m.reqId === reqId ? { ghosts: m.ghosts, tallies: m.tallies } : m.type === 'error' && m.id === -reqId ? none : undefined),
        none,
        resolve,
      );
    });
  }

  /**
   * Round 11 (the smooth1 lane): a bot job, started now, or once the run that holds the jobs is over (holdJobs). `ask`
   * makes its message, `answer` reads the worker's (undefined: not its answer), `fail` is what a worker that fails
   * gives. Round 12 (the g1 lane, G3): every job in one worker of the bots' own (so a race's replays never queue behind
   * them), made at the first job and kept while it idles; its jobs are posted in the order asked and answered in turn.
   * Until round 12 each job made a worker of its own, and every results screen made one again for each job a run had
   * stopped (holdJobs): a worker's start a job.
   */
  private botJob<T>(ask: (reqId: number) => WorkerIn, answer: (m: WorkerOut, reqId: number) => T | undefined, fail: T, resolve: (v: T) => void): void {
    const job: BotJob = { ask, reqId: 0, take: () => false, fail: () => undefined, posted: 0, done: 0, of: 0, told: [], heard: [0, 0] };
    const settle = (v: T): void => {
      const i = this.jobs.indexOf(job);
      if (i >= 0) this.jobs.splice(i, 1);
      resolve(v);
    };
    job.take = (m) => {
      if (!job.reqId) return false;
      const v = answer(m, job.reqId);
      if (v === undefined) return false;
      settle(v);
      return true;
    };
    job.fail = () => settle(fail);
    this.jobs.push(job);
    if (!this.jobsHeld) this.postJobs();
  }

  /** The jobs not yet posted, posted in order to the bots' worker (made now if there is none). A worker that cannot be
   *  made fails them all; one that fails fails the jobs posted to it, and the rest go to a new one. (Round 12, the j1
   *  lane: one at a time, the next once the last is answered, so a job let finish beside a run has none queued behind it
   *  in the worker. The jobs were mostly asked one after another already: the Cup's from the Daily's answer, the
   *  Trial's from the Cup's.) */
  private postJobs(): void {
    if (!this.jobs.length || this.jobs.some((j) => j.reqId)) return;
    let w = this.bots;
    if (!w) {
      try {
        w = new Worker(new URL('../workers/ghost.worker.ts', import.meta.url), { type: 'module' });
      } catch {
        for (const job of this.jobs.slice()) job.fail();
        return;
      }
      const made = w;
      made.onmessage = (e: MessageEvent<WorkerOut>) => {
        // (A worker this queue has ended answers nothing: its jobs are posted again, under new asks.)
        if (this.bots !== made) return;
        const m = e.data;
        if (m.type === 'progress') {
          const job = this.jobs.find((j) => j.reqId === m.reqId);
          if (job) {
            const t = performance.now();
            if (!job.told.length) job.heard[0] = t;
            job.heard[1] = t;
            job.done = m.done;
            job.of = m.of;
            job.told.push([m.done, m.at]);
          }
          return;
        }
        for (const job of this.jobs) {
          if (!job.take(m)) continue;
          // (The next job goes now, unless a run holds them: one let finish beside a run starts none after it.)
          if (!this.jobsHeld) this.postJobs();
          break;
        }
      };
      made.onerror = () => {
        made.terminate();
        if (this.bots !== made) return;
        this.bots = null;
        for (const job of this.jobs.filter((j) => j.reqId)) job.fail();
        if (!this.jobsHeld) this.postJobs();
      };
      this.bots = w;
    }
    const job = this.jobs[0];
    job.reqId = nextReq++;
    Object.assign(job, { posted: performance.now(), done: 0, of: 0, told: [], heard: [0, 0] });
    w.postMessage(job.ask(job.reqId));
  }

  /**
   * Round 11 (the smooth1 lane, notes/r11-perf.md 3a and 3f): the bot jobs never ride beside a run. A run that starts
   * stops every job in flight (its worker ended, the job kept), and the title or the results start them again from the
   * top: each is seconds of a core (2.7 s for the Daily's on this laptop when quiet, 56 s under load), and one beside a
   * run's first seconds cost High 16 to 18 more missed vsyncs. A job has no point to pause at, so one stopped is begun
   * again; it is made the same however often it is begun. Round 12 (the g1 lane, G3): the bots' worker is ended only
   * with a job in it; an idle one is kept, so the next results post to it with no worker to start. (The j1 lane,
   * DECISIONS 473: a job past half its time, jobKept, is let finish beside the run, in the kept worker, and settles as
   * it would have on the results, its field the same; the next job waits for the results. On a slow CPU the jobs were
   * ended at every Run Again and no field came between runs; on mains a quick title's Daily was ended a moment short.
   * Its price is the rest of that job beside the run's start: notes/r12-j1.md.)
   */
  holdJobs(on: boolean, mayFinish = true): void {
    if (on === this.jobsHeld) return;
    this.jobsHeld = on;
    if (!on) return this.postJobs();
    const job = this.jobs.find((j) => j.reqId);
    if (this.bots && job && !(mayFinish && jobKept(job, performance.now()))) {
      this.bots.terminate();
      this.bots = null;
      for (const j of this.jobs) j.reqId = 0;
    }
  }

  /** Runs the bot in its own short-lived worker so race replays are never queued behind it. */
  generatePool(seed: number, count: number, salt: number, budgetRuns?: number, maxTicks?: number): Promise<PoolGhostData[]> {
    return new Promise((resolve) => {
      this.botJob(
        (reqId): WorkerIn => poolAsk(reqId, seed, count, salt, budgetRuns, maxTicks),
        (m, reqId) => (m.type === 'pool' && m.reqId === reqId ? m.ghosts : m.type === 'error' && m.id === -reqId ? [] : undefined),
        [] as PoolGhostData[],
        resolve,
      );
    });
  }

  /** Interpolated pose of a ghost at a (fractional) sim tick. */
  pose(t: GhostTrack, tick: number, out: GhostPose): boolean {
    if (!t.ready || !t.frames || t.samples === 0) return false;
    const f = t.frames;
    const pos = clock(t, tick) / SAMPLE_EVERY - 1;
    const last = t.samples - 1;
    let i0 = Math.floor(pos);
    let a = pos - i0;
    if (i0 < 0) {
      i0 = 0;
      a = 0;
    }
    out.done = false;
    out.sinceDone = 0;
    out.finished = t.finishTick >= 0 && tick >= t.finishTick;
    if (i0 >= last) {
      i0 = last;
      a = 0;
      out.done = true;
      out.sinceDone = (tick - unclock(t, (last + 1) * SAMPLE_EVERY)) / 60;
    }
    const i1 = Math.min(last, i0 + 1);
    const o0 = i0 * FRAME_STRIDE;
    const o1 = i1 * FRAME_STRIDE;
    const l = (k: number) => f[o0 + k] + (f[o1 + k] - f[o0 + k]) * a;
    out.x = l(F_X);
    out.y = l(F_Y);
    out.z = l(F_Z);
    out.heading = l(F_HEADING);
    const flags0 = f[o0 + F_FLAGS];
    const flags1 = f[o1 + F_FLAGS];
    const sameAir = (flags0 & FLAG_GROUNDED) === (flags1 & FLAG_GROUNDED);
    out.airYaw = sameAir ? l(F_AIRYAW) : f[o1 + F_AIRYAW];
    out.airPitch = sameAir ? l(F_AIRPITCH) : f[o1 + F_AIRPITCH];
    out.lean = l(F_LEAN);
    out.speed = l(F_SPEED) * (t.warp ? t.warp.rate : t.map ? SAMPLE_EVERY / (t.map[i1 + 1] - t.map[i1]) : t.pace);
    out.carve = l(F_CARVE);
    out.grounded = (flags1 & FLAG_GROUNDED) !== 0;
    out.drifting = (flags1 & FLAG_DRIFTING) !== 0;
    out.dashing = (flags1 & FLAG_DASHING) !== 0;
    out.warded = (flags1 & FLAG_WARDED) !== 0;
    out.fall = flags1 & FLAG_FALLING ? 1 : flags1 & FLAG_DOWN ? 2 : flags1 & FLAG_UP ? 3 : 0;
    if (t.slips.length) {
      const own = (pos + 1) * SAMPLE_EVERY;
      for (const s of t.slips) if (own >= s.from && own < s.to) out.fall = own < s.from + (s.to - s.from) * 0.4 ? 1 : own < s.from + (s.to - s.from) * 0.7 ? 2 : 3;
    }
    unpackTrick(flags1, out);
    // (The core ride: a rider whose own record rode the ramp is where it was; one from the rules before is lifted.)
    if (this.great !== null && !ramped(t.entry)) {
      const up = greatLift(this.great, out.z, out.speed);
      out.y += up;
      if (up > 0.5 && out.z > this.great.z + this.great.len) out.grounded = false;
    }
    if (this.course !== null && this.course.pipeK(out.z) > 0 && !walled(t.entry)) this.ontoWalls(this.course, out);
    return true;
  }

  /** The course being ridden, for a rider whose record was ridden before its big walls (sim/pipes.ts). Set with the world's. */
  course: Course | null = null;

  /** Where a rider from before the big walls is on them: as far across the floor, or up the bank, as it was then. */
  private ontoWalls(c: Course, out: GhostPose): void {
    const old = courseFor(c.seed, false, true);
    const z = out.z;
    const off = out.x - old.centerX(z);
    const w0 = old.halfWidth(z);
    const w1 = c.halfWidth(z);
    const side = off < 0 ? -1 : 1;
    const e = off * side;
    const x = c.centerX(z) + side * (e <= w0 ? (e * w1) / w0 : w1 + e - w0);
    out.y += c.ground(x, z) - old.ground(out.x, z);
    out.x = x;
    out.heading += Math.atan(c.centerX(z + 1) - c.centerX(z) - old.centerX(z + 1) + old.centerX(z));
  }

  private thenWarp: Warp = { from: 0, at: 0, rate: 1 };

  /** A ghost's pose at a tick of the race as it was ridden: for a rider that read you, on the clock it
   *  had then, not the one it ended on (the highlight reel). Any other rider's is pose(). */
  poseThen(t: GhostTrack, tick: number, out: GhostPose): boolean {
    const h = t.warps;
    if (!h || h.length === 0) return this.pose(t, tick, out);
    const warp = t.warp;
    const swing = t.swing;
    if (tick < h[0]) {
      t.warp = null;
      t.swing = t.swing0 ?? 0;
    } else {
      // The last reading at or before the tick.
      let lo = 0;
      let hi = h.length / 3 - 1;
      while (lo < hi) {
        const m = (lo + hi + 1) >> 1;
        if (h[m * 3] <= tick) lo = m;
        else hi = m - 1;
      }
      const w = this.thenWarp;
      w.from = h[lo * 3];
      w.at = h[lo * 3 + 1];
      w.rate = h[lo * 3 + 2];
      t.warp = w;
    }
    const ok = this.pose(t, tick, out);
    t.warp = warp;
    t.swing = swing;
    return ok;
  }

  /** Course progress (z) of a ghost at a tick: where it stopped once it is done. */
  zAt(t: GhostTrack, tick: number): number {
    if (!t.ready || !t.frames) return 0;
    let i = Math.round(clock(t, tick) / SAMPLE_EVERY - 1);
    if (i < 0) i = 0;
    if (i >= t.samples) i = t.samples - 1;
    return t.frames[i * FRAME_STRIDE + F_Z];
  }

  /** A first run's riders read you (pacer.ts). Cheap and rare: once a quarter of a second, and never
   *  with no rider reading. riding is false once your run is over: they ride on at the rate they had. */
  pace(tick: number, z: number, riding: boolean, finishZ = FINISH_Z, open = PACE_OPEN): void {
    if (this.readers === 0 || tick < this.paceAt) return;
    this.paceAt = tick + PACE_EVERY;
    // (The opener reads your speed now, not the eased one: it looks over its shoulder.)
    const vNow = tick > this.paceTick ? ((z - this.paceZ) * 60) / (tick - this.paceTick) : 0;
    this.paceV = easeSpeed(this.paceV, z, this.paceZ, tick - this.paceTick);
    this.openerPeak = Math.max(this.openerPeak, this.paceV);
    this.paceZ = z;
    this.paceTick = tick;
    // (Round 9: the course's own line and last stage.)
    const reads = riding && reading(z, finishZ, open);
    const aim = z + (this.paceV * PACE_AIM) / 60;
    // (A save's short first run: the whole field waits for a rider who falls, as the opener does. On a whole mountain a
    // rider left behind by a fall has the length of it to be caught in; here the line comes first, shortrun.ts.)
    const waits = reads && this.lineStage !== null && this.leftAlone < 0.5;
    const least = waits ? OPENER_MIN : PACE_MIN;
    const most = PACE_MAX + (IDLE_MAX - PACE_MAX) * this.leftAlone;
    let i = 0;
    for (const t of this.tracks) {
      if (!t.entry.reads) continue;
      const k = i++;
      if (!t.ready || !t.frames || !t.own) continue;
      const own = clock(t, tick);
      const end = t.own.finishTick >= 0 ? t.own.finishTick : t.own.ticks;
      if (own >= end) continue;
      const s = Math.max(0, Math.min(t.samples - 1, Math.round(own / SAMPLE_EVERY - 1)));
      // (Round 8: past the readings, each rider eases back to its own record's pace.)
      // (The opener, a first run's first seconds: it answers the rider, pacer.ts openerRate.)
      const opening = reads && k === openerOf(this.readers) && tick < openerEnd(this.raceFromS);
      let waiting = false;
      if (opening) {
        const ahead = this.zAt(t, tick) > z;
        waiting = this.leftAlone < 0.5 && openerLead(vNow, this.openerPeak) < 0;
        t.rate = openerRate(t.rate, ahead ? (this.ownAt(t, z + (vNow * PACE_AIM) / 60 + openerLead(vNow, this.openerPeak), s) - own) / PACE_AIM : t.pace, ahead, t.pace, waiting);
      } else t.rate = reads ? paceRate(t.rate, (this.ownAt(t, aim + stringOffset(k, this.readers, aim, finishZ) + idleOffset(this.leftAlone, aim, finishZ), s) - own) / PACE_AIM, least, most) : paceRate(t.rate, t.pace);
      const flying = (t.frames[s * FRAME_STRIDE + F_FLAGS] & FLAG_GROUNDED) === 0;
      t.warp = { from: tick, at: own, rate: flying ? Math.max(t.rate, waiting || (waits && t.rate < PACE_MIN) ? OPENER_AIR : AIR_RATE) : t.rate };
      if (!t.warps) {
        t.warps = [];
        t.swing0 = t.swing;
      }
      t.warps.push(t.warp.from, t.warp.at, t.warp.rate);
      t.swing = 0;
      this.retime(t, t.own, t.warp);
    }
  }

  /** The big walls' rules: what each rider carries this run (core.ts fieldPowers), or nothing on any other rules. */
  deal(on: boolean, seed: number, only = -1): void {
    this.dealt = on;
    const p = on ? fieldPowers(this.tracks.length, seed, only) : [];
    this.tracks.forEach((t, i) => (t.power = p[i] ?? -1));
    this.watch = null;
  }

  private dealt = false;
  private readonly carries = new Map<number, number>();

  /** What each rider carries, by its entry id; null on rules without it. */
  get carried(): ReadonlyMap<number, number> | null {
    if (!this.dealt) return null;
    this.carries.clear();
    for (const t of this.tracks) this.carries.set(t.entry.id, t.power);
    return this.carries;
  }

  private watch: RivalWatch | null = null;

  /** The catch under way: the rider's entry id and how far along it is (0 to 1), or null. */
  get tuck(): { id: number; k: number } | null {
    const t = this.watch?.tuck;
    const e = t && t.rival >= 0 && t.k > 0 ? this.probed[t.rival] : undefined;
    return e ? { id: e.entry.id, k: t!.k } : null;
  }

  /** The riders the run's watch was made over, by its own index. */
  private probed: readonly GhostTrack[] = [];

  /**
   * The stage relay (22 December 2026): as you cross a stage line with nobody within RELAY_NEAR_S, a rider from the field
   * who is out of sight, ahead or behind, takes up the next stage just in front of you. It rides its own recorded run from
   * there, at its own pace; only where it starts moves. Never your best, a friend, a grudge or a rival: those are raced
   * from the top. One of The Twelve only when nobody else in the field can (a mountain's first visit is ridden mostly
   * against them, and was won alone); what each is judged on after the race is still its own real run (realStanding). `stageS`: the seconds your last stage took and its metres, for who rides most like you.
   */
  relay(tick: number, z: number, v: number, stageS: number, stageM: number, lineZ: number): GhostTrack | null {
    if (this.readers > 0 || lineZ - z < RELAY_LEAST_M || v < 8) return null;
    const gapS = (t: GhostTrack): number => (this.zAt(t, tick) - z) / v;
    for (const t of this.tracks) {
      if (!t.ready || clock(t, tick) >= t.samples * SAMPLE_EVERY) continue;
      if (Math.abs(gapS(t)) <= RELAY_NEAR_S) return null;
    }
    const aim = z + Math.max(RELAY_AHEAD_M, v * RELAY_AHEAD_S);
    let best: { t: GhostTrack; at: number; off: number } | null = null;
    for (const t of this.tracks) {
      const e = t.entry;
      if (!t.ready || !t.read || !t.frames || t.joined >= 0 || (e.kind !== 'pool' && e.kind !== 'daily') || e.rival || e.nemesis) continue;
      if (Math.abs(gapS(t)) < RELAY_FAR_S || (t.finishTick >= 0 && tick >= t.finishTick)) continue;
      const at = this.ownAt(t, aim, 0);
      const to = this.ownAt(t, Math.min(lineZ, aim + RELAY_LEAST_M), 0);
      // (It must ride the stretch: neither falling as it comes in nor stopping short of it.)
      if (to >= t.samples * SAMPLE_EVERY) continue;
      let falls = false;
      for (let k = Math.max(0, Math.round(at / SAMPLE_EVERY) - 2); k * SAMPLE_EVERY < at + 120; k++) if (k < t.samples && t.frames[k * FRAME_STRIDE + F_FLAGS] & (FLAG_FALLING | FLAG_DOWN | FLAG_UP)) falls = true;
      if (falls) continue;
      const theirs = (to - at) / 60 / t.rate / Math.min(lineZ - aim, RELAY_LEAST_M);
      const off = Math.abs(theirs / Math.max(1e-3, stageS / stageM) - RELAY_PACE) + (riderByName(e.name) !== null ? 1e3 : 0);
      if (!best || off < best.off) best = { t, at, off };
    }
    if (!best) return null;
    const t = best.t;
    const own = (t.own = t.read!);
    if (!t.warps) {
      t.warps = [];
      t.swing0 = t.swing;
    }
    t.warp = { from: tick, at: best.at, rate: t.rate };
    t.warps.push(tick, best.at, t.rate);
    t.swing = 0;
    // (What it had not reached as it was, and has now: as you cross.)
    for (let i = 0; i < own.stageTicks.length; i++) if (own.stageTicks[i] <= best.at && t.stageTicks[i] > tick) t.stageTicks[i] = tick;
    this.retime(t, own, t.warp);
    t.joined = tick;
    // (And it always brings something to take.)
    if (this.dealt && t.power < 0) t.power = CAUGHT[tick % CAUGHT.length];
    t.status = -1;
    this.news.push({ type: 'joined', track: t });
    return t;
  }

  /** Riders brought in since the last race(): told there. */
  private news: RaceEvent[] = [];

  /** The tick of its own run a rider reaches z, looking on from sample s. */
  private ownAt(t: GhostTrack, z: number, s: number): number {
    const f = t.frames!;
    let lo = s;
    let hi = t.samples - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (f[m * FRAME_STRIDE + F_Z] < z) lo = m;
      else hi = m;
    }
    return (hi + 1) * SAMPLE_EVERY;
  }

  /** The tick of this race a rider passed a place, metres, or null where it never did: for the gap at the results
   *  (gaplog.ts). A rider who read you is read back over every clock it rode on. */
  passedAt(t: GhostTrack, z: number): number | null {
    const f = t.frames;
    if (!f || t.samples < 2 || f[(t.samples - 1) * FRAME_STRIDE + F_Z] < z) return null;
    const hi = Math.max(1, this.ownAt(t, z, 0) / SAMPLE_EVERY - 1);
    const z0 = f[(hi - 1) * FRAME_STRIDE + F_Z];
    const z1 = f[hi * FRAME_STRIDE + F_Z];
    const own = (hi + (z1 > z0 ? Math.min(1, Math.max(0, (z - z0) / (z1 - z0))) : 1)) * SAMPLE_EVERY;
    const w = t.warps;
    if (!w || w.length === 0) return unclock(t, own);
    if (own < w[1]) return unclock({ pace: t.pace, swing: t.swing0 ?? 0, swingEnd: t.swingEnd, map: t.map, warp: null }, own);
    let k = 0;
    while (k + 3 < w.length && w[k + 4] <= own) k += 3;
    return w[k] + (own - w[k + 1]) / w[k + 2];
  }

  /** The tick a run crossed the line this race ends on (its own ticks), or -1 if it never did. */
  private overLine(o: Pick<OwnRun, 'finishTick' | 'stageTicks'>): number {
    return this.lineStage === null ? o.finishTick : (o.stageTicks[this.lineStage] ?? -1);
  }

  /** What still lies ahead of a rider reading you moves with its clock. What it has done stands. */
  private retime(t: GhostTrack, o: OwnRun, w: Warp): void {
    const ahead = (v: number): number => Math.round(w.from + (v - w.at) / w.rate);
    if (o.ticks > w.at) t.ticks = ahead(o.ticks);
    if (o.crashTick > w.at) t.crashTick = ahead(o.crashTick);
    const over = this.overLine(o);
    if (over > w.at) t.finishTick = ahead(over);
    for (let i = 0; i < o.stageTicks.length; i++) if (o.stageTicks[i] > w.at) t.stageTicks[i] = ahead(o.stageTicks[i]);
    const tr = t.tricks;
    if (tr) for (let i = 0; i < o.tricks.length; i += 4) if (o.tricks[i] > w.at) tr[i] = ahead(o.tricks[i]);
  }

  private poseTmp = emptyPose();

  /** Is the player in a live ghost's slipstream at this tick? (The rule is the sim's, rivals.ts draftsOn, so a pool
   *  ghost generated offline drafts its field the same way.) */
  draftProbe = (tick: number, x: number, y: number, z: number, hook = false): boolean => {
    const me = { x, y, z };
    for (const t of this.tracks) {
      if (!this.pose(t, tick, this.poseTmp) || this.poseTmp.done || this.poseTmp.finished) continue;
      if (draftsOn(me, this.poseTmp, hook)) return true;
    }
    return false;
  };

  /** Round 8: the field's showdowns and spirit steals for one run (rivals.ts), as a Run's rivalProbe. A showdown is
   *  met only with The Twelve's riders, your grudge, a friend's link and your own best; a wisp may be stolen from
   *  any rider in the field. Each event names its rider by the track's index in `tracks` as the run began. (Round 11:
   *  `gifts`, on a run with the new rules, the ghosts' gift in the steal's place.) (Round 12, the window: `duels` false
   *  starts no showdown at all, on the save's first run, whose lessons are not raced (windowrules.ts duelsOn, DECISIONS
   *  437). Its result travels as a token, so no record's replay changes with it.) */
  rivalProbe(finishZ: number, gifts = false, duels = true): (tick: number, me: RiderPoint) => readonly RivalEvent[] {
    const tracks = this.tracks.slice();
    const duel = (i: number): boolean => {
      if (!duels) return false;
      const e = tracks[i].entry;
      return e.kind === 'you' || e.kind === 'grudge' || e.kind === 'friend' || riderByName(e.name) !== null;
    };
    const watch = new RivalWatch(tracks.length, duel, () => true, finishZ, gifts, this.dealt ? { of: (i) => tracks[i].power, take: (i) => void (tracks[i].power = -1) } : null);
    this.watch = watch;
    this.probed = tracks;
    const them: (RiderPoint | null)[] = tracks.map(() => null);
    const pose = emptyPose();
    return (tick, me) => {
      for (let i = 0; i < tracks.length; i++) {
        // (Just brought in: not a rider you passed, nor one level with you, until it has ridden a moment.)
        if ((tracks[i].joined >= 0 && tick - tracks[i].joined < 45) || !this.pose(tracks[i], tick, pose) || (pose.done && !pose.finished)) {
          them[i] = null;
          continue;
        }
        them[i] = { x: pose.x, y: pose.y, z: pose.z, riding: !pose.done && !pose.finished && pose.fall === 0, clean: pose.fall === 0 && !pose.warded, finished: pose.finished };
      }
      return watch.step(tick, me, them);
    };
  }

  /** Update overtakes for the player's progress at a tick. */
  race(tick: number, playerZ: number): RaceEvent[] {
    const out: RaceEvent[] = this.news;
    this.news = [];
    for (const t of this.tracks) {
      if (!t.ready) continue;
      const gz = this.zAt(t, tick);
      const done = clock(t, tick) >= (t.samples + 1) * SAMPLE_EVERY - 1;
      // (A ghost that crashed, was revived and finished never wrecked for good.)
      if (done && !t.crashSeen && t.crashTick >= 0 && t.finishTick < 0) {
        t.crashSeen = true;
        out.push({ type: 'crashed', track: t });
      }
      // Over the line it has beaten you to it: it stays ahead wherever it stopped, and rolling past
      // where it stands is no pass (no gifts, no unlock credit).
      if (t.finishTick >= 0 && tick >= t.finishTick) {
        t.status = -1;
        continue;
      }
      const d = playerZ - gz;
      // Hysteresis so jostling side by side does not spam events.
      if (d > 0.8 && t.status !== 1) {
        if (t.status === -1 || (t.status === 0 && tick > 90)) {
          const first = !t.passed;
          t.passed = true;
          t.passedTimes++;
          out.push({ type: 'pass', track: t, first });
        }
        t.status = 1;
      } else if (d < -0.8 && t.status !== -1) {
        if (t.status === 1 && !done) out.push({ type: 'passedBy', track: t });
        t.status = -1;
      }
    }
    return out;
  }

  /** Nearest ghost ahead (or nearest behind when leading), and race place. */
  standings(tick: number, playerZ: number): { next: { track: GhostTrack; gap: number } | null; rank: number; of: number } {
    let best: { track: GhostTrack; gap: number } | null = null;
    let behindBest: { track: GhostTrack; gap: number } | null = null;
    let ahead = 0;
    let n = 0;
    for (const t of this.tracks) {
      if (!t.ready) continue;
      n++;
      const gap = this.zAt(t, tick) - playerZ;
      if (gap > 0) {
        ahead++;
        if (!best || gap < best.gap) best = { track: t, gap };
      } else if (!behindBest || gap > behindBest.gap) behindBest = { track: t, gap };
    }
    return { next: best ?? behindBest, rank: ahead + 1, of: n + 1 };
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.bots?.terminate();
    this.bots = null;
  }
}
