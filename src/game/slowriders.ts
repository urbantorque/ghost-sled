import { uniqueGhostName } from '../bot/names';
import { Rng, hashString } from '../sim/prng';
import { recordFromString, recordToString } from '../sim/replay';
import type { PoolGhostData } from './ghostdata';
import { recordStanding } from './standing';

// The slow end of the race. Bots are good: the slowest of them finishes a descent in about 2:30, and a
// beginner in 3:30 had nobody near them, so the field rode away in the first seconds and the ladder had
// one rung for everybody between 2:35 and 4:00. Making a bot ride badly only makes it crash (a weaving
// bot wrecked rather than finished slower, measured), so a slow rider here is a real finisher's run
// replayed at a steady slower pace. Ghosts are never colliders, so only where they are at a tick matters,
// and the record itself replays exactly as it always did: the pace is applied to its playback.
//
// Each slow rider is its own record under its own name, so the field, the grudge and the ladder, which
// all tell riders apart by record, need to know nothing about any of this. A saved grudge comes back to
// its pace because the same pool always makes the same riders.

/** Each slow rider's time is this much over the next one's: close enough to fill a pack at any pace. (Round 8:
 *  1.02 from 1.035, and holes from 1.04 from 1.07: the novice's runs had one rider every 5 s past the pool.) */
const STEP = 1.02;
/** The slowest time a slow rider rides, seconds: past this nobody is racing. */
const SLOWEST = 300;
/** Runs the slow riders are made from: the pool's slowest finishers, so they ride like beginners. */
const BASES = 6;
/** A gap in the pool's own finish times this wide or wider (one time over the next) is filled too. */
const HOLE = 1.04;

const paces = new Map<string, number>();

/** The rate a record plays at: 1 for every real run. */
export function paceOf(record: string): number {
  return paces.get(record) ?? 1;
}

/** A saved time this far over its record's own is a slow rider's (a real run's saved time is its own, to the tick). */
const SAVED_SLOW = 1.005;
/** The ticks a bot rides on past the line (bot.ts COAST_TICKS): its record's header counts them, so a field rider's run
 *  ends this long after it finished. Every finisher in round 11's pools, the bundled ones and the Daily's and the Cup's
 *  coasts them whole (tests/r12p1.test.ts). */
export const BOT_COAST_TICKS = 480;

/**
 * Round 12, p1, after F3: a slow rider saved as a grudge or a called rider before the pools were made again rides an
 * old base run that no pool makes now, so no pace is set for its record and it would ride at its base's own speed:
 * about 150 s where it beat you at about 250 s. Its saved finish time gives the pace back: the record's own finish over
 * the time saved. A grudge or a call is always a field rider (never you or a friend), a bot's run, which finished
 * BOT_COAST_TICKS before its header's end, and whose saved time is its finish at the pace it rode (ghosts.ts
 * realStanding). A real rider's record finishes in its saved time and keeps 1, and a record a pool already paced keeps
 * the pool's. The record still replays exactly as it always did (DECISIONS 201); only its playback slows.
 */
export function paceFromSaved(record: string, time: number | undefined): void {
  if (!record || paces.has(record) || typeof time !== 'number' || !(time > 0)) return;
  let own: number | null = null;
  try {
    const r = recordFromString(record);
    own = recordStanding(r).time === null ? null : (r.ticks - BOT_COAST_TICKS) / 60;
  } catch {
    return;
  }
  if (own === null || !(own > 0) || time < own * SAVED_SLOW) return;
  paces.set(record, own / time);
}

const race = (g: PoolGhostData): number => (typeof g.finishTick === 'number' && g.finishTick > 0 ? 1e7 - g.finishTick : g.distance);

/** The pool with slow riders filling the race down to SLOWEST, in race order, weakest first. The same
 *  pool and salt always make the same riders. (Round 10, the load lane: with `records` false the pool is a
 *  pool index's riders, records not in yet (pools.ts), and the slow riders come out the same in every field
 *  but the record, left empty: names, times, stage times and order do not depend on it.) */
export function withSlowRiders(pool: readonly PoolGhostData[], salt: string, records = true): PoolGhostData[] {
  const finishers = pool.filter((g) => typeof g.finishTick === 'number' && g.finishTick > 0).sort((a, b) => race(a) - race(b));
  if (finishers.length === 0) return [...pool];
  const rng = new Rng(hashString('slow/' + salt));
  const taken = new Set(pool.map((g) => g.name.toLowerCase()));
  const rows: PoolGhostData[] = [];
  // (Round 8: made from plain runs, no mood and no event, where the pool has enough. A field takes plain
  // riders into any run, but a mood's riders only into that mood's, so a hole filled from a Comet run was
  // still a hole in every plain field: Lanternfall's slow end was one plain rider between 140 and 167 s.)
  const plain = finishers.filter((g) => !g.mood && !g.event);
  const from = plain.length >= BASES ? plain : finishers;
  const bases = from.slice(0, BASES);
  const secs = (g: PoolGhostData): number => g.finishTick! / 60;
  // Where the pool's own slow end has a hole (a beginner bot that tumbled twice finishes well behind the
  // next), slow riders fill it too, each made from the slowest finisher still faster than it.
  const targets: number[] = [];
  const fastest = [...from].reverse();
  for (let i = 1; i < fastest.length; i++) {
    const a = secs(fastest[i - 1]);
    const b = secs(fastest[i]);
    if (b / a < HOLE) continue;
    for (let t = a * STEP; t < b / 1.02; t *= STEP) targets.push(t);
  }
  for (let t = secs(from[0]) * STEP; t <= SLOWEST; t *= STEP) targets.push(t);
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const under = from.filter((g) => secs(g) < target * 0.999);
    const base = target > secs(from[0]) ? bases[i % bases.length] : under[0];
    if (!base) continue;
    const pace = base.finishTick! / 60 / target;
    let rec = null;
    if (records) {
      try {
        rec = recordFromString(base.record);
      } catch {
        // A stale pool has no replays to slow down.
        return [...pool];
      }
    }
    const name = uniqueGhostName(rng, taken);
    const record = rec ? recordToString({ ...rec, name }) : '';
    if (rec) paces.set(record, pace);
    rows.push({
      ...base,
      name,
      record,
      ticks: Math.round(base.ticks / pace),
      finishTick: Math.round(base.finishTick! / pace),
      stageTicks: base.stageTicks?.map((t) => Math.round(t / pace)),
    });
  }
  return [...pool, ...rows].sort((a, b) => race(a) - race(b));
}
