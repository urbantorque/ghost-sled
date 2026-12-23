import { CATCH, CAUGHT, HOOK } from './core';
import { LogEvent } from './input';
import type { Sim } from './sim';

// Rivals (round 8, G3's record part): the rules that decide a showdown, a spirit steal and a slipstream from two
// riders' places, tick by tick. The live game calls them with the ghosts' replays; the ghost generator calls them
// with earlier pool runs; both hand what they decide to the sim the same way, as a log token (input.ts LogEvent) or
// the draft bit, so a run replays exactly and a ghost can do anything a player can.
//
//   showdown  ride level with an eligible rival for two seconds and a showdown starts: a marker 300 m past the
//             further of you, and the first there takes a lantern cell and the points (LogEvent.Showdown). A fall
//             does not end it; the finish line before the marker is the marker. One at a time, ten seconds apart,
//             three a run at most and once a rival.
//   steal     pass a rival within 0.6 m (centre to centre, across the run), both riding and you clean: a wisp is
//             taken and feeds your lantern (LogEvent.Steal). Once a rival, twice a run at most.
//   draft     in a rival's slipstream: 1.5 to 14 m behind it and inside a cone around its line.
//   gift      round 11 (DECISIONS 435): on a run opened with the new rules (the record's bit 28) the steal is the ghosts'
//             gift in its place: pass a rival within 1.5 m, both riding and you clean, and it lights your lantern, once
//             a rival and eight a run at most. The same token carries it (LogEvent.Steal); the sim pays it as a gift.
//
// Pure: no DOM, render or audio imports. Nothing here is state of a run: a watcher lives beside one.

/** A rider as the rules see it. `riding`: not in a fall, not wrecked, not over the line. `clean`: no bump, ward or
 *  rescue still shaking it. `finished`: over the line (it has reached any marker). */
export interface RiderPoint {
  x: number;
  y: number;
  z: number;
  riding: boolean;
  clean: boolean;
  finished: boolean;
  /** (The big walls' rules: it can take a power-up now, holding none.) */
  hands?: boolean;
}

export const SHOWDOWN_LEVEL_TICKS = 120;
export const SHOWDOWN_DZ = 3;
export const SHOWDOWN_DX = 8;
export const SHOWDOWN_RUN = 300;
export const SHOWDOWN_GAP_TICKS = 600;
export const SHOWDOWN_MAX = 3;
/** Round 8: within 0.6 m, at most STEAL_MAX a run. A metre and no cap gave the pool's ghosts five a run: riders who
 *  hold the same line pass within a metre all the time, and a steal should be a thing done on purpose. */
export const STEAL_DX = 0.6;
export const STEAL_MAX = 2;
/** What they give (sim.ts reads these): a showdown won lights a whole cell, a steal a third of one. */
export const SHOWDOWN_UNITS = 100;
export const STEAL_UNITS = 34;
export const SHOWDOWN_POINTS = 1000;
export const STEAL_POINTS = 300;
/** Round 11: the gift, the steal's visible replacement (mech.ts MECH_TUNE holds what it pays). Within a sled and a half
 *  across the run, centre to centre: close enough to mean it, wide enough that a rider can aim for it. */
export const GIFT_DX = 1.5;
export const GIFT_MAX = 8;
/** No gift in a run's first three seconds: the field starts bunched on one line, and riders crossing in the start's
 *  jostle gave one or two at once, for nothing done (round 11's first stills). */
export const GIFT_FROM_TICK = 180;

export type RivalEvent =
  | { type: 'showdown'; phase: 'start'; rival: number; markerZ: number }
  | { type: 'showdown'; phase: 'won' | 'lost'; rival: number; markerZ: number }
  | { type: 'steal'; rival: number }
  /** Round 11: a ghost's gift, on a run with the new rules (its token is the steal's). */
  | { type: 'gift'; rival: number }
  /** The big walls' rules: the power-up a ghost carried, caught in its trail (its tokens are LogEvent.CatchWave on). */
  | { type: 'catch'; rival: number; power: number };

/** What each rival carries (core.ts POWER, -1 nothing), and its going. */
export interface Carried {
  of(i: number): number;
  take(i: number): void;
}

/** The log's token for a power-up caught. */
export function catchToken(power: number): LogEvent {
  return (LogEvent.CatchWave + Math.max(0, CAUGHT.indexOf(power))) as LogEvent;
}

/** A sim's rider as the rules see it. */
export function riderPoint(sim: Sim): RiderPoint {
  const s = sim.s;
  return { x: s.x, y: s.y, z: s.z, riding: !s.crashed && !s.finished && s.tumble === 0, clean: s.tumble === 0 && s.wobble === 0 && s.ghost === 0, finished: s.finished, hands: sim.b && sim.held < 0 };
}

/** In `them`'s slipstream (the game's rule since round 2, now here so a pool ghost drafts the same way). */
export function draftsOn(me: { x: number; y: number; z: number }, them: { x: number; y: number; z: number }, hook = false): boolean {
  const ahead = them.z - me.z;
  // (The core ride's ghost grapple, core.ts HOOK: it takes a ghost from further off.)
  if (hook) return ahead >= 1.5 && ahead <= HOOK.ahead && Math.abs(them.x - me.x) <= HOOK.wide && Math.abs(them.y - me.y) <= HOOK.tall;
  if (ahead < 1.5 || ahead > 14) return false;
  if (Math.abs(them.x - me.x) > 1.8 + ahead * 0.06) return false;
  return Math.abs(them.y - me.y) <= 3;
}

/** Near enough behind a carrier to be taking what it carries (core.ts CATCH). */
export function tucksIn(me: { x: number; y: number; z: number }, them: { x: number; y: number; z: number }): boolean {
  const ahead = them.z - me.z;
  return ahead >= CATCH.near && ahead <= CATCH.far && Math.abs(them.x - me.x) <= CATCH.wide + ahead * CATCH.flare && Math.abs(them.y - me.y) <= CATCH.tall;
}

/** Watches one rider against a field, tick by tick. `duel(i)`: may rival i be met in a showdown (open choice 4:
 *  The Twelve's riders, your grudge, a friend's link, your own best); `steal(i)`: may a wisp be taken from it. `gifts`:
 *  round 11's rules, the gift in the steal's place (GIFT_DX, GIFT_MAX); absent, round 8's steal as it always was. */
export class RivalWatch {
  private level: number[];
  private prevDz: number[];
  private dueled: boolean[];
  private stolen: boolean[];
  private lastEnd = -100000;
  private count = 0;
  private steals = 0;
  /** The showdown under way: its rival and marker, or null. */
  active: { rival: number; markerZ: number; t0: number } | null = null;

  constructor(
    readonly size: number,
    private readonly duel: (i: number) => boolean,
    private readonly steal: (i: number) => boolean,
    private readonly finishZ: number,
    private readonly gifts = false,
    private readonly carried: Carried | null = null,
  ) {
    this.level = new Array(size).fill(0);
    this.prevDz = new Array(size).fill(NaN);
    this.dueled = new Array(size).fill(false);
    this.stolen = new Array(size).fill(false);
  }

  /** The catch under way: whose trail, and how far along it is (0 to 1); `rival` -1 with none. */
  readonly tuck = { rival: -1, k: 0 };

  /** Riding in a carrier's trail for CATCH.ticks takes what it carries; out of it, or in another's, that runs back. */
  private tucked(me: RiderPoint, them: readonly (RiderPoint | null)[], out: RivalEvent[]): void {
    const c = this.carried!;
    const t = this.tuck;
    let on = -1;
    if (me.hands === true && me.riding && me.z >= CATCH.from) {
      for (let i = 0; i < this.size; i++) {
        const r = them[i];
        if (!r || !r.riding || c.of(i) < 0 || !tucksIn(me, r)) continue;
        // (The one being caught first, then the nearest.)
        if (i === t.rival) {
          on = i;
          break;
        }
        if (on < 0 || r.z < them[on]!.z) on = i;
      }
    }
    if (on >= 0 && (t.rival === on || t.k <= 0)) {
      t.rival = on;
      t.k += 1 / CATCH.ticks;
    } else t.k = Math.max(0, t.k - CATCH.cool / CATCH.ticks);
    if (t.k >= 1 && t.rival >= 0) {
      const power = c.of(t.rival);
      c.take(t.rival);
      out.push({ type: 'catch', rival: t.rival, power });
      t.k = 0;
    }
    if (t.k <= 0) t.rival = -1;
  }

  /** Showdowns started this run. */
  get showdowns(): number {
    return this.count;
  }

  /** Round 11: may rival i still give a gift this run (not given yet, and the run's gifts not all given)? The world's
   *  ghost brightens as you come in range of one that may (render/ghosts.ts). */
  canGive(i: number): boolean {
    return this.gifts && !this.stolen[i] && this.steals < GIFT_MAX;
  }

  /** One tick: `me` and each rival where it is now (null for one not in the race this tick). */
  step(tick: number, me: RiderPoint, them: readonly (RiderPoint | null)[]): RivalEvent[] {
    const out: RivalEvent[] = [];
    if (this.carried) this.tucked(me, them, out);
    const a = this.active;
    if (a) {
      const r = them[a.rival];
      const mine = me.finished || me.z >= a.markerZ;
      const theirs = !!r && (r.finished || r.z >= a.markerZ);
      if (mine || theirs) {
        // (Both there on one tick: the one further past it.)
        const won = mine && (!theirs || (r !== null && me.z > r.z));
        out.push({ type: 'showdown', phase: won ? 'won' : 'lost', rival: a.rival, markerZ: a.markerZ });
        this.active = null;
        this.lastEnd = tick;
      }
    }
    for (let i = 0; i < this.size; i++) {
      const r = them[i];
      if (!r) {
        this.level[i] = 0;
        this.prevDz[i] = NaN;
        continue;
      }
      const dz = me.z - r.z;
      const dx = Math.abs(me.x - r.x);
      const both = me.riding && r.riding;
      // A steal: you pass it, close across the run, both riding and you clean. (Round 11: a gift, wider and more often.)
      const was = this.prevDz[i];
      const g = this.gifts;
      if (!this.stolen[i] && this.steals < (g ? GIFT_MAX : STEAL_MAX) && was < 0 && dz >= 0 && dx <= (g ? GIFT_DX : STEAL_DX) && both && me.clean && (!g || tick >= GIFT_FROM_TICK) && this.steal(i)) {
        this.stolen[i] = true;
        this.steals++;
        out.push({ type: g ? 'gift' : 'steal', rival: i });
      }
      this.prevDz[i] = dz;
      // Level: the run of ticks side by side.
      if (both && !this.dueled[i] && Math.abs(dz) <= SHOWDOWN_DZ && dx <= SHOWDOWN_DX && this.duel(i)) this.level[i]++;
      else this.level[i] = 0;
      if (!this.active && this.level[i] >= SHOWDOWN_LEVEL_TICKS && this.count < SHOWDOWN_MAX && tick - this.lastEnd >= SHOWDOWN_GAP_TICKS) {
        const markerZ = Math.min(this.finishZ, Math.max(me.z, r.z) + SHOWDOWN_RUN);
        this.active = { rival: i, markerZ, t0: tick };
        this.dueled[i] = true;
        this.count++;
        this.level[i] = 0;
        out.push({ type: 'showdown', phase: 'start', rival: i, markerZ });
      }
    }
    return out;
  }
}
