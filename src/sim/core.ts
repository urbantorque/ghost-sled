// The core ride (22 December 2026, DECISIONS 504): the rules a run rides with SimConfig.core, the record's bit 31.
//
// The design review's finding: a rider who never touched a key finished every mountain, and beat the lab's novice on
// four of the eight. What the hands did hardly mattered, and the walls, the best thing on the course, paid no speed.
//
//   drive    How hard the rider is working the sled, 0 to 1. Carving from side to side, tucking, drifting, riding a wall
//            and landing well build it; it runs down on its own. The air's drag is read off it, so a sled left alone is
//            the slowest thing on the mountain and one that is ridden is quick.
//   walls    Climbing a bank stores speed. Dropping back in pays it, and letting the button go up there throws the sled
//            off the wall, higher the more it has stored, and back over the course.
//   feel     Four of the feel lab's switches (feel.ts): a boost pays in the air, a drift let go hops low instead of
//            popping, earned speed over the cap eases off instead of being cut, and a fall is up sooner.
//
// Absent, not one statement of a run changes: every hook in sim.ts reads Sim.c first (tests/core.test.ts).
// Pure: no DOM, render or audio imports.

import type { FeelConfig } from './feel';
import { Rng, hash32 } from './prng';

/** The feel lab's switches the core ride names. A core record replays on these: once one ships they never change. */
export const CORE_FEEL: FeelConfig = { airBoost: true, lowDrift: true, softCap: true, quickUp: true };

/** The drag's multiple with no drive and with all of it. */
export const DRAG_IDLE = 1.5;
export const DRAG_DRIVEN = 0.83;

/** Drive a second, by what the rider is doing, and what it loses doing nothing. */
export const DRIVE = {
  carve: 0.42,
  tuck: 0.3,
  drift: 0.5,
  wall: 0.9,
  fade: 0.13,
  /** A turn builds drive for this long (ticks); then it wants the other way. A held key is not carving. */
  carveTicks: 75,
  /** A tuck builds no more than this: a button held all the way down is not riding either. */
  tuckMost: 0.3,
  /** At once: a perfect landing, a clean one, a light. */
  perfect: 0.3,
  clean: 0.12,
  light: 0.03,
} as const;

/** What a carve keeps: the share of round 12's slip loss a core turn costs (a turn should not be a brake). */
export const CARVE_LOSS = 0.45;
/** How much of the ease back to the course's line is left when the keys are let go. */
export const LINE_EASE = 0.7;

export const WALL = {
  /** Past the course's edge by this much the sled is on the wall (m), and back under this it has dropped in. */
  on: 0.5,
  off: 0.15,
  /** The most a wall stores (s of climbing), and the least that pays. */
  full: 1.1,
  least: 0.22,
  /** Speed for a wall dropped out of (m/s): at the least, and more for all of it. */
  pay: 4,
  payMore: 10,
  /** A wall tires: this long up there (ticks) and it gives no more, and it takes this long back on the course to pay in
   *  full again. (A key held one way hugged the wall for half the mountain, and beat a rider who rode it.) */
  tires: 130,
  rests: 200,
  /** Climbed again before it has rested this far, it gives nothing. */
  ready: 0.5,
  /** The drag of the deep snow past the edge once the wall is spent. */
  deep: 1.2,
  /** The wall's push back down while the rider steers up it. */
  hold: 0.6,
  /** A climb sweeps round before this height past the edge (m), turned at up to this (m/s2) with its speed kept: a sled
   *  used to be thrown at the edge's limit and lose a third of it. And how much harder a wall holds a sled than snow. */
  top: 4.6,
  sweep: 24,
  grip: 6,
  /** What a turn costs up there, as CARVE_LOSS. */
  loss: 0.12,
  /** Off the wall: the pop's multiple, the height the store adds (m/s) and the way back over the course (m/s). */
  pop: 1.25,
  lift: 4.2,
  across: 5.5,
} as const;

/** How far up a wall's light line runs over the course's edge at its top (m). */
export const WALL_LINE_TOP = 3.4;

/** The six power-ups a core run's gates deal, in the ids of the charms they stand in for (the record's pool, lanes and a
 *  Long Night's carry keep their form). None of the 24 charms' own rules run on a core run (Sim.has is false there). */
export const POWER = {
  /** Glide wings: a fall is slow, and carries. */
  wings: 17,
  /** Giant snowball: it grows as you ride; grown, it goes through whatever you hit. */
  ball: 19,
  /** Ghost grapple: a ghost ahead reels you in. */
  hook: 2,
  /** Avalanche: a wave takes you, now and from each stage line. */
  wave: 4,
  /** Wall runner: a wall fills at once, pays more and throws you further. */
  wall: 14,
  /** Spring runners: every pop is a leap. */
  spring: 10,
} as const;
export const CORE_POOL = (1 << POWER.wings) | (1 << POWER.ball) | (1 << POWER.hook) | (1 << POWER.wave) | (1 << POWER.wall) | (1 << POWER.spring);
/** A save's first run is offered the two that need no telling. */
export const CORE_FIRST_POOL = (1 << POWER.wave) | (1 << POWER.spring);

/** The big walls' rules (22 December 2026): no arches. Three of the six are carried by ghosts; ride in one's trail and it is
 *  yours, held in the lantern until a boost fires it. In the order of their log tokens (input.ts LogEvent.CatchWave on). */
export const CAUGHT: readonly number[] = [POWER.wave, POWER.wings, POWER.wall];
/** Ticks in a carrier's trail to take what it carries (out of it, they run back at `cool` a tick), the light it brings, and
 *  the pull of any trail (m/s2; 1.5 before). Its trail is longer and wider than the slipstream's (from `near` to `far` m
 *  behind it, `wide` m to a side and `flare` more a metre back, `tall` m up or down): at 35 m/s a sled closing on a ghost was
 *  through the slipstream before a catch was done. Nothing is caught under `from` m: the pack leaves the line together, and
 *  a rider who had not yet chosen anything had a power a second in (23 December 2026). */
export const CATCH = { from: 160, ticks: 48, cool: 0.3, units: 50, pull: 2.4, near: 0.4, far: 20, wide: 2.3, flare: 0.07, tall: 4 } as const;
/** What a fired power does: the wings' first lift (m/s) and how long they last (ticks); how long the wall runners wait for a
 *  wall (ticks). The avalanche is WAVE, and it goes through what it meets. */
export const FIRED = { lift: 9.5, wings: 420, wall: 2700 } as const;
/** The big walls' wings fly the slope: `high` metres over the snow, up or down to it at most `climb` and `dive` m/s against
 *  it, and once their time is up down to it at `down`, slowing to `touch` as they set the sled on it (m/s2: `turn`). */
export const WINGING = { high: 9, climb: 4, dive: 5, down: 9, touch: 1.6, turn: 26 } as const;

/** What each rider of a field of `n` carries (core.ts POWER, -1 nothing), dealt by `seed`: three carry one each, every
 *  power once, then one in two of the rest. `only`: all of them the one (a save's first run: the avalanche needs no telling). */
export function fieldPowers(n: number, seed: number, only = -1): number[] {
  const rng = new Rng(hash32(seed >>> 0, n, 0xca7c));
  const order = Array.from({ length: n }, (_, i) => i);
  const out = new Array<number>(n).fill(-1);
  const deal = [...CAUGHT];
  for (let k = 0; order.length; k++) {
    const i = order.splice(rng.int(0, order.length - 1), 1)[0];
    if (k >= 3 && rng.chance(0.5)) continue;
    out[i] = only >= 0 ? only : k < 3 ? deal.splice(rng.int(0, deal.length - 1), 1)[0] : CAUGHT[rng.int(0, 2)];
  }
  return out;
}

/** The pool a core run deals from: what it was handed of the six, or all six. */
export function corePool(pool: number): number {
  const p = pool & CORE_POOL;
  return (p !== 0 ? p : CORE_POOL) >>> 0;
}

/** A core gate's offers by lane: two of the pool not yet held, one either side, and nothing on the line between them. (The
 *  middle arch gave a rider who never steered a power-up at every gate, worth 40 s a run; one is steered for now.) */
export function coreOffers(chaosSeed: number, gate: number, pool: number, held: readonly number[]): [number, number, number] {
  const rng = new Rng(hash32(chaosSeed >>> 0, gate, 0xc04e));
  const free = Object.values(POWER).filter((id) => (pool & (1 << id)) !== 0 && !held.includes(id));
  const take = (): number => (free.length ? free.splice(rng.int(0, free.length - 1), 1)[0] : -1);
  const a = take();
  return [a, -1, take()];
}

/** The wings' push and the wave's are whole from this much drive. (A sled nobody steers drifted through an arch on one roll
 *  in five, and the wings alone flew it down 50 s quicker. So an arch gives it nothing, sim.ts `ridden`, and a rider who
 *  takes one and lets go gets the lesser part of it.) */
export const POWER_DRIVE = 0.5;
/** A glide holds for `ticks`, then the sled falls as any does. (The snow falls away faster than the wings sink, so without a
 *  limit one hop on the Old Run was 24 s in the air.) */
export const WINGS = { gravity: 0.42, sink: 7, push: 0.3, ticks: 75 } as const;
/** Ticks to grow, and the speed a smash pays (m/s). */
export const BALL = { grow: 420, pay: 4 } as const;
/** How far ahead and how wide a ghost can be hooked (m), and the pull (m/s2). */
export const HOOK = { ahead: 48, wide: 7, tall: 9, pull: 7 } as const;
/** How long the wave runs (ticks), its push (m/s2) and the share of the drag left in it. */
export const WAVE = { ticks: 540, push: 3.4, drag: 0.6 } as const;
export const RUNNER = { fill: 2.2, pay: 1.35, lift: 1.4 } as const;
export const SPRING = 1.55;
