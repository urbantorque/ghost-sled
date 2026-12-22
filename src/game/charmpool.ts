import { CORE_FIRST_POOL } from '../sim/core';
import { almanacGates, almanacPool } from './almanac';
import type { SaveData } from './save';

// What a run's charm gates may offer, how many stand, and whether this is a save's very first run (round 8): the
// three things the save decides for SimConfig. One getter each: the Almanac widens the pool and opens the gates
// (almanac.ts almanacPool, almanacGates). The record carries all three, so a run replays as it was dealt.

/**
 * (22 December 2026, DECISIONS 504: the avalanche and the spring runners now, the two that need no telling.)
 * Round 11 (teach1, DECISIONS 435): a save's very first run offers only charms that leave the lantern's rules alone, so
 * the lantern it meets on run 1 fills, lights, boosts and saves as the run teaches it. Of the six starters that is
 * Long Stride and Owl's Breath: Comet's Tail never wards, Second Wind empties it on a fall, Guardian Wisp fills it
 * slower and takes the first hit, Hearthstone gives it back after a boost. With no survival charm the middle arch
 * stands empty, so the safe line rides through with nothing taken (run 1 says nothing of charms: DECISIONS 413). A
 * game-layer pool: the record carries it, so the run replays as it was dealt and the sim is untouched.
 */
export const FIRST_RUN_POOL = CORE_FIRST_POOL;

/** The charms this rider may be offered (charms.ts, a 24-bit mask): the six starters, widened page by page; on a save's
 *  first run only the two that leave the lantern alone (FIRST_RUN_POOL). */
export function charmPoolOf(save: SaveData): number {
  const pool = almanacPool(save);
  return firstRunOf(save) ? (pool & FIRST_RUN_POOL) >>> 0 || pool : pool;
}

/** How many charm gates stand this run (1: only the start's). The Almanac opens the second (page 1) and third (page 4). */
export function charmGatesOf(save: SaveData): 1 | 2 | 3 {
  return almanacGates(save);
}

/** A fresh save's very first run: its stomp window is wider (sim.ts FIRST_RUN_STOMP). */
export function firstRunOf(save: SaveData): boolean {
  return save.runs === 0;
}
