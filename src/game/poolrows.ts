import type { PoolGhostData } from './ghostdata';

// Round 10, the load lane: a bundled pool rider as the pool index keeps it (poolindex.json, pools.ts): every field
// but the record, as an array, so no key is repeated four hundred times. Pure: scripts/pool-index.ts writes rows
// with it, pools.ts reads them back.

/** The order of a rider's fields in an index row. */
export const INDEX_FIELDS = ['name', 'score', 'distance', 'ticks', 'finishTick', 'sled', 'mood', 'event', 'falls', 'stageTicks'] as const;

export type IndexRow = [string, number, number, number, number | null, number, number, number, number[] | null, number[] | null];

/** A pool rider as the index keeps it. */
export function indexRow(g: PoolGhostData): IndexRow {
  return [g.name, g.score, g.distance, g.ticks, g.finishTick ?? null, g.sled, g.mood, g.event, g.falls ?? null, g.stageTicks ?? null];
}

/** An index row as a pool rider with no record yet (a field the pool's file did not have stays absent). */
export function fromRow(r: IndexRow): PoolGhostData {
  // (In the pool file's key order, so a rider reads the same however it is printed.)
  const g = { name: r[0], score: r[1], distance: r[2], ticks: r[3] } as PoolGhostData;
  if (r[4] !== null) g.finishTick = r[4];
  g.sled = r[5];
  g.mood = r[6];
  g.event = r[7];
  if (r[8] !== null) g.falls = r[8];
  g.record = '';
  if (r[9] !== null) g.stageTicks = r[9];
  return g;
}
