import type { PoolGhostData } from './ghostdata';
import INDEX from './poolindex.json';
import { type IndexRow, fromRow } from './poolrows';
import { withSlowRiders } from './slowriders';

// The bundled ghost pools (src/data/ghosts), split for the first load (round 10, the load lane, P2). The pools were
// 357 KiB of the first script, all eight in it twice over (app.ts's glob and twelve.ts), and the title reads only
// their names, scores, times and falls: the ladders on its cards, The Twelve's times, the medals, the graveyards.
// So the first script carries a small index of every rider without the record (poolindex.json, written by
// scripts/pool-index.ts and checked against the pools by tests/pools.test.ts), and each mountain's records are a chunk
// of their own. The title's own mountain is asked for as the app is made, beside the world's build, so its reel has
// them before the first frame; the rest come one at a time once the title is up (the app's idle queue). A run, and the
// reel, wait for theirs (poolReady, loadPool): a switch or a Ride before they land is held a moment, never lost.
//
// Pure apart from the chunks' fetches: no DOM, render or audio imports.

const ROWS = (INDEX as unknown as { pools: Record<string, IndexRow[]> }).pools ?? {};

/** Each mountain's whole pool file, a chunk of its own (rolldown splits each JSON a glob names lazily). */
const CHUNKS = import.meta.glob('../data/ghosts/*.json', { import: 'default' }) as Record<string, () => Promise<{ ghosts?: PoolGhostData[] }>>;

const full = new Map<string, PoolGhostData[]>();
const summary = new Map<string, PoolGhostData[]>();
const asked = new Map<string, Promise<boolean>>();

/** The mountains the index holds (the bundled pools' ids). */
export const POOL_IDS: readonly string[] = Object.keys(ROWS);

/** The pool's riders as the index has them, without records (the files' order). */
export function indexPool(id: string): PoolGhostData[] {
  return (ROWS[id] ?? []).map(fromRow);
}

/** A bundled mountain's pool with its slow riders (made once). Once its records have come (loadPool) every rider
 *  carries one; until then the same riders in the same order, each with an empty record: names, scores, times,
 *  falls and stage times are all there, which is what the title, the ladders and the graveyards read. Anything that
 *  rides or replays a record waits on poolReady. */
export function poolFor(id: string): PoolGhostData[] {
  const f = full.get(id);
  if (f) return f;
  let s = summary.get(id);
  if (!s) summary.set(id, (s = withSlowRiders(indexPool(id), id, false)));
  return s;
}

/** Whether a mountain's records are in (a mountain with no bundled pool has none to wait for). */
export function poolReady(id: string): boolean {
  return full.has(id) || !(id in ROWS);
}

/** Fetches a mountain's records, once; resolves true when they are in (at once for a mountain with none to fetch, the
 *  Daily's or the Cup's). A failed fetch resolves false and can be asked for again. */
export function loadPool(id: string): Promise<boolean> {
  if (poolReady(id)) return Promise.resolve(true);
  let p = asked.get(id);
  if (p) return p;
  const key = Object.keys(CHUNKS).find((k) => k.endsWith(`/${id}.json`));
  if (!key) return Promise.resolve(false);
  p = CHUNKS[key]().then(
    (data) => {
      full.set(id, withSlowRiders(data.ghosts ?? [], id));
      summary.delete(id);
      return true;
    },
    () => {
      asked.delete(id);
      return false;
    },
  );
  asked.set(id, p);
  return p;
}

/** Today's Race's riders (DECISIONS 520), a file for every hill and sled the day can pick (scripts/today-pools.ts). */
const DAYS = import.meta.glob('../data/today/*.json', { import: 'default' }) as Record<string, () => Promise<{ ghosts?: PoolGhostData[] }>>;

/** The day's twelve riders, all on its sled; empty where the file cannot be had. */
export function loadDay(hill: string, sled: number): Promise<PoolGhostData[]> {
  const ask = DAYS[`../data/today/${hill}-${sled}.json`];
  return ask ? ask().then((d) => d.ghosts ?? [], () => []) : Promise.resolve([]);
}
