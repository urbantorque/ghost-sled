import { paceOf } from './slowriders';
import { fieldPowers } from '../sim/core';
import { type RiderPoint, type RivalEvent, RivalWatch, draftsOn } from '../sim/rivals';
import { riderByName } from '../bot/roster';
import { type Course, type Ramp, courseFor } from '../sim/course';
import { isCoreRecord, isTracksRecord } from '../sim/replay';
import { greatLift } from './shortrun';
import type { GhostKind } from '../ui/contract';
import type { GhostRole } from './beats';
import { AIR_RATE, OPENER_HEAD, OPENER_AIR, OPENER_MIN, IDLE_MAX, PACE_MAX, PACE_MIN, openerEnd, openerLead, openerOf, openerRate, PACE_AIM, PACE_EVERY, PACE_FROM, easeSpeed, idleOffset, ownOnMap, paceRate, playedOnMap, PACE_OPEN, GUARD_AIR, GUARD_HUNT_AIM, GUARD_LETS_GO, GUARD_SHOULDER, guardLast, GUARD_IDLE, GUARD_OPEN, guardGap, guardRate, PACK_AIR, PACK_MAX, PACK_MIN, packGap, reading, slowMap, stringOffset } from './pacer';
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
  SAMPLE_EVERY,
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
  /** It rides in the pack: in its real place, drawn in to where you can see it (pacer.ts packGap). */
  pack?: boolean;
  /** One of The Twelve you race head to head (pacer.ts guardGap): where they go into the last stretch, metres off you. */
  duel?: { lead: number };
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
  /** Set once a rider reading you has been read: its clock from then on. */
  warp: Warp | null;
  /** Every clock it has ridden on, in order (from, at, rate: three numbers a reading), and the surge it had
   *  before the first: the highlight reel asks where it was at a tick of the race that was (poseThen). */
  warps?: number[];
  swing0?: number;
  /** The power-up it carries (core.ts POWER), or -1: yours once you have ridden in its trail (rivals.ts RivalWatch). */
  power: number;
  /** The rate a rider reading you rides at, under the air's. */
  rate: number;
  /** A guard's: the seconds it has been brought back at you by, this run (pacer.ts guardLast). */
  spent?: number;
  own: OwnRun | null;
  /** The same of every rider: `own` is this one, for a rider whose clock is moved. */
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

export type RaceEvent = { type: 'pass'; track: GhostTrack; first: boolean } | { type: 'passedBy'; track: GhostTrack } | { type: 'crashed'; track: GhostTrack };

export function emptyPose(): GhostPose {
  return { x: 0, y: 0, z: 0, heading: 0, airYaw: 0, airPitch: 0, lean: 0, speed: 0, carve: 0, grounded: true, drifting: false, dashing: false, warded: false, fall: 0, done: false, sinceDone: 0, finished: false, move: 0, grab: 0, tier: 0 };
}

/** A track's place in the race order. */
export function trackStanding(t: Pick<GhostTrack, 'finishTick' | 'distance'>): Standing {
  return { time: t.finishTick >= 0 ? t.finishTick / 60 : null, distance: t.distance };
}

/** A track's real run, whatever it rode against you. A rider reading you finishes where your race took it,
 *  which your results show, but a grudge or a rematch rides this. (One of The Twelve is raced as they rode against you.) */
export function realStanding(t: Pick<GhostTrack, 'own' | 'pace' | 'finishTick' | 'distance'> & { entry?: GhostEntry }): Standing {
  return t.own && !t.entry?.duel ? { time: t.own.finishTick >= 0 ? t.own.finishTick / t.pace / 60 : null, distance: t.distance } : trackStanding(t);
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

export class GhostManager {
  tracks: GhostTrack[] = [];
  private worker: Worker | null = null;
  private generation = 0;
  /** Reading your pace (pacer.ts): the next reading's tick, your place and speed at the last one. */
  private paceAt = PACE_FROM;
  private paceZ = 0;
  private paceTick = 0;
  private paceV = 0;
  private readers = 0;
  /** Any rider of this field rides in the pack. */
  private packed = false;
  private guarded = false;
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
      if (t.entry.reads || t.entry.pack || t.entry.duel) t.own = t.read;
      // (Round 8, the first pass: a first run's opener left the line a moment before you, pacer.ts OPENER_HEAD.)
      if (t.entry.reads && this.tracks.filter((k) => k.entry.reads).indexOf(t) === openerOf(this.readers)) {
        t.warp = { from: 0, at: OPENER_HEAD, rate: t.rate };
        t.warps = [0, OPENER_HEAD, t.rate];
        t.swing0 = t.swing;
        t.swing = 0;
        this.retime(t, t.read, t.warp);
      }
      t.ready = m.samples > 0;
      if (this.tracks.every((k) => k.ready)) this.onReady?.();
    } else if (m.type === 'error') {
      const t = this.tracks.find((k) => k.entry.id === m.id);
      if (t) this.tracks.splice(this.tracks.indexOf(t), 1);
      console.warn('[ghosts] replay failed', m.message);
    }
  }

  /** Start a new race field. Ids are namespaced per generation so stale replies are ignored. */
  setField(entries: Omit<GhostEntry, 'id'>[]): void {
    this.generation++;
    this.tracks = entries.map((e, i) => ({
      entry: { ...e, id: this.generation * 1000 + i },
      pace: paceOf(e.record),
      swing: 0,
      swingEnd: 0,
      map: null,
      warp: null,
      power: -1,
      rate: paceOf(e.record),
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
    this.packed = this.tracks.some((t) => t.entry.pack);
    this.guarded = this.tracks.some((t) => t.entry.duel);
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
    if ((this.readers === 0 && !this.packed && !this.guarded) || tick < this.paceAt) return;
    this.paceAt = tick + PACE_EVERY;
    // (The opener reads your speed now, not the eased one: it looks over its shoulder.)
    const vNow = tick > this.paceTick ? ((z - this.paceZ) * 60) / (tick - this.paceTick) : 0;
    this.paceV = easeSpeed(this.paceV, z, this.paceZ, tick - this.paceTick);
    this.openerPeak = Math.max(this.openerPeak, this.paceV);
    this.paceZ = z;
    this.paceTick = tick;
    if (this.packed) this.packRide(tick, z, riding, finishZ);
    if (this.guarded) this.guardRide(tick, z, riding, finishZ);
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
      this.rewarp(t, t.own, tick, own, flying ? Math.max(t.rate, waiting || (waits && t.rate < PACE_MIN) ? OPENER_AIR : AIR_RATE) : t.rate);
    }
  }

  /** From this tick on a rider rides on another clock, and what still lies ahead of it moves with that. */
  private rewarp(t: GhostTrack, o: OwnRun, tick: number, at: number, rate: number): void {
    t.warp = { from: tick, at, rate };
    if (!t.warps) {
      t.warps = [];
      t.swing0 = t.swing;
    }
    t.warps.push(tick, at, rate);
    t.swing = 0;
    this.retime(t, o, t.warp);
  }

  /** Where a rider is on its real run at a tick, whatever clock it is shown on. */
  private realZ(t: GhostTrack, tick: number): number {
    const own = clock({ pace: t.pace, swing: t.swing0 ?? t.swing, swingEnd: t.swingEnd, map: t.map, warp: null }, tick);
    const i = Math.max(0, Math.min(t.samples - 1, Math.round(own / SAMPLE_EVERY - 1)));
    return t.frames![i * FRAME_STRIDE + F_Z];
  }

  /** The pack (pacer.ts packGap): each rider heads for its real place, drawn in to where you can see it. */
  private packRide(tick: number, z: number, riding: boolean, finishZ: number): void {
    // (Read where both will be PACE_AIM ticks on, so a rider about to fall on its real run is already coming back to you.)
    const aim = z + (this.paceV * PACE_AIM) / 60;
    const pack = this.tracks.filter((t) => t.entry.pack && t.ready && t.frames && t.own).map((t) => ({ t, gap: this.realZ(t, tick + PACE_AIM) - aim }));
    for (const { t, gap } of pack) {
      const own = clock(t, tick);
      const o = t.own!;
      if (own >= (o.finishTick >= 0 ? o.finishTick : o.ticks)) continue;
      const s = Math.max(0, Math.min(t.samples - 1, Math.round(own / SAMPLE_EVERY - 1)));
      const order = pack.filter((q) => q.t !== t && q.gap > 0 === gap > 0 && Math.abs(q.gap) < Math.abs(gap)).length;
      const to = aim + packGap(gap, order);
      // (Over the line there is nothing to aim at: the last seconds are ridden at the pace it has.)
      if (!riding) t.rate = paceRate(t.rate, t.pace);
      else if (to < finishZ) t.rate = paceRate(t.rate, (this.ownAt(t, to, s) - own) / PACE_AIM, PACK_MIN, PACK_MAX);
      const flying = (t.frames![s * FRAME_STRIDE + F_FLAGS] & FLAG_GROUNDED) === 0;
      this.rewarp(t, o, tick, own, flying ? Math.max(t.rate, PACK_AIR) : t.rate);
    }
  }

  /** One of The Twelve you race head to head (pacer.ts GUARD_OPEN): beside you until the last stretch, then on at the pace
   *  they have ridden the race at. */
  private guardRide(tick: number, z: number, riding: boolean, finishZ: number): void {
    const aim = z + (this.paceV * PACE_AIM) / 60;
    for (const t of this.tracks) {
      if (!t.entry.duel || !t.ready || !t.frames || !t.own) continue;
      const own = clock(t, tick);
      if (own >= (t.own.finishTick >= 0 ? t.own.finishTick : t.own.ticks)) continue;
      const s = Math.max(0, Math.min(t.samples - 1, Math.round(own / SAMPLE_EVERY - 1)));
      const answers = riding && reading(z, finishZ, GUARD_OPEN);
      const hunts = answers && (t.entry.duel.lead >= -GUARD_SHOULDER || reading(z, finishZ, GUARD_OPEN + GUARD_LETS_GO)) && t.frames[s * FRAME_STRIDE + F_Z] < z;
      t.rate = guardRate(t.rate, answers ? (this.ownAt(t, aim + guardGap(t.entry.duel.lead, aim, finishZ) + GUARD_IDLE * this.leftAlone, s) - own) / PACE_AIM : guardLast((own - 60 * (t.spent ?? 0)) / Math.max(1, tick), t.spent ?? 0), hunts ? (this.ownAt(t, z + (this.paceV * GUARD_HUNT_AIM) / 60 - GUARD_SHOULDER, s) - own) / GUARD_HUNT_AIM : 0);
      if (t.rate > 1) t.spent = (t.spent ?? 0) + ((t.rate - 1) * PACE_EVERY) / 60;
      const flying = (t.frames[s * FRAME_STRIDE + F_FLAGS] & FLAG_GROUNDED) === 0;
      this.rewarp(t, t.own, tick, own, flying ? Math.max(t.rate, GUARD_AIR) : t.rate);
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
        if (!this.pose(tracks[i], tick, pose) || (pose.done && !pose.finished)) {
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
    const out: RaceEvent[] = [];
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
  }
}
