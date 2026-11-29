import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROSTER } from '../src/bot/roster';
import type { PoolGhostData } from '../src/game/ghostdata';
import { POOL_IDS, indexPool, loadPool, poolFor, poolReady } from '../src/game/pools';
import { withSlowRiders } from '../src/game/slowriders';
import { duelRecord, homeTime, poolStanding, riderTimeOn } from '../src/game/twelve';
import { MOUNTAINS } from '../src/sim/mountains';

// Round 10, the load lane: the first script carries the pools' index (src/game/poolindex.json, every rider without the
// record) and fetches each mountain's records as a chunk (src/game/pools.ts). The index must say exactly what the pool
// files say, or the title's ladders and The Twelve's times would differ before and after the records land. If this
// fails after the pools change, run `npx tsx scripts/pool-index.ts`.

const dir = join(process.cwd(), 'src/data/ghosts');
const file = (id: string): PoolGhostData[] => (JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts;
const strip = (pool: readonly PoolGhostData[]): object[] => pool.map(({ record: _r, ...rest }) => JSON.parse(JSON.stringify(rest)));
const ids = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.replace(/\.json$/, ''))
  .sort();

describe('the pools index', () => {
  it('holds every bundled pool, and only those', () => {
    expect([...POOL_IDS].sort()).toEqual(ids);
    expect(ids.length).toBe(MOUNTAINS.length);
  });

  for (const id of ids) {
    it(`says what ${id}'s pool file says, but the records`, () => {
      const raw = file(id);
      expect(raw.length).toBeGreaterThan(40);
      // Every bundled rider has a record: twelve.ts reads a row of the index as a record of the pool.
      for (const g of raw) expect(g.record.length, g.name).toBeGreaterThan(20);
      expect(strip(indexPool(id))).toEqual(strip(raw));
      for (const g of indexPool(id)) expect(g.record).toBe('');
    });

    it(`gives ${id}'s slow riders the same names, times and order before its records come`, async () => {
      const before = poolFor(id);
      const want = withSlowRiders(file(id), id);
      expect(before.length).toBe(want.length);
      expect(strip(before)).toEqual(strip(want));
      expect(await loadPool(id)).toBe(true);
      expect(poolReady(id)).toBe(true);
      const after = poolFor(id);
      expect(after.map((g) => g.record)).toEqual(want.map((g) => g.record));
      expect(strip(after)).toEqual(strip(want));
    });
  }

  it('reads The Twelve\'s times as the pools did', () => {
    for (const r of ROSTER) {
      const home = MOUNTAINS[r.home].id;
      const g = duelRecord(file(home), r);
      expect(homeTime(r), r.name).toBe(g ? poolStanding(g).time : null);
      for (const m of ids) {
        const h = duelRecord(file(m), r);
        expect(riderTimeOn(r, m), `${r.name} on ${m}`).toBe(h ? poolStanding(h).time : null);
      }
    }
  });

  it('has no records to wait for on a mountain with no bundled pool', async () => {
    expect(poolReady('daily')).toBe(true);
    expect(await loadPool('daily')).toBe(true);
  });
});
