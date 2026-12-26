import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidGhostName } from '../src/bot/names';
import { PoolGhost, fallsOf } from '../src/bot/pool';
import { MOUNTAINS } from '../src/sim/mountains';
import { isBigRecord, isCoreRecord, isTracksRecord, isWindowRecord, recordFromString, replayRecord } from '../src/sim/replay';
import { SIM_VERSION } from '../src/sim/sim';

// Bundled pools are produced by scripts/generate-ghosts.ts. Every stored ghost must still replay to
// exactly the score and distance it claims; if the sim changes, regenerate the pools.
// (Round 12, p1: turned round at F3. The pools are made on the window, so every record carries bit 30, and each replays
// to the hash its own ride ended on. Round 11's pools, without the bit, are tests/fixtures/pools-r11: tests/r12p1.test.ts
// replays every one of them.)

interface PoolFile {
  version: number;
  simVersion: number;
  mountain: string;
  seed: number;
  /** FNV-1a over the hashes its riders' own rides ended on (round 12, F3: generate-ghosts.ts). */
  hashes: string;
  ghosts: PoolGhost[];
}

const dir = join(process.cwd(), 'src', 'data', 'ghosts');
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];

describe('bundled ghost pools', () => {
  if (!files.length) {
    it.skip('no pool files present (run npx tsx scripts/generate-ghosts.ts)', () => {});
    return;
  }

  it('has a pool for every mountain', () => {
    // The game falls back to an empty pool (no rivals at all) for a missing file.
    for (const m of MOUNTAINS) expect(files, m.id).toContain(`${m.id}.json`);
  });

  for (const f of files) {
    describe(f, () => {
      const pool = JSON.parse(readFileSync(join(dir, f), 'utf8')) as PoolFile;

      it('matches the current sim version and its mountain', () => {
        expect(pool.version).toBe(1);
        expect(pool.simVersion).toBe(SIM_VERSION);
        const m = MOUNTAINS.find((mm) => mm.id === pool.mountain);
        expect(m, pool.mountain).toBeDefined();
        expect(pool.seed).toBe(m?.seed);
        expect(f).toBe(`${pool.mountain}.json`);
        expect(pool.ghosts.length).toBeGreaterThan(0);
      });

      it('has unique names and runs in race order, weakest first', () => {
        const names = pool.ghosts.map((g) => g.name.toLowerCase());
        expect(new Set(names).size).toBe(names.length);
        for (const g of pool.ghosts) expect(isValidGhostName(g.name), g.name).toBe(true);
        const race = (g: (typeof pool.ghosts)[number]): number => (g.finishTick >= 0 ? 1e7 - g.finishTick : g.distance);
        for (let i = 1; i < pool.ghosts.length; i++) expect(race(pool.ghosts[i])).toBeGreaterThanOrEqual(race(pool.ghosts[i - 1]));
        // Every pace has company: a real spread of finish times, and some who never got there.
        const times = pool.ghosts.filter((g) => g.finishTick >= 0).map((g) => g.finishTick);
        expect(Math.max(...times) / Math.min(...times)).toBeGreaterThan(1.2);
      });

      it('every record decodes and replays to its stored score and distance, and to the hash its own ride ended on', () => {
        const hashes: number[] = [];
        for (const g of pool.ghosts) {
          const r = recordFromString(g.record);
          expect(r.seed).toBe(pool.seed);
          expect(r.name).toBe(g.name);
          expect(r.sled).toBe(g.sled);
          expect(r.chaos.mood).toBe(g.mood);
          expect(r.chaos.event).toBe(g.event);
          expect(r.ticks).toBe(g.ticks);
          expect(r.score).toBe(g.score);
          expect(r.distance).toBe(g.distance);
          expect(g.falls, g.name).toEqual(fallsOf(r));
          const sim = replayRecord(r);
          expect(sim.tick, g.name).toBe(g.ticks);
          expect(sim.score, g.name).toBe(g.score);
          expect(sim.s.finishTick, g.name).toBe(g.finishTick);
          expect(Math.round(sim.distance * 10) / 10, g.name).toBe(g.distance);
          hashes.push(sim.hash() >>> 0);
        }
        // (Round 12, p1, F3: generate-ghosts.ts keeps the digest of the hashes its riders' own rides ended on, and writes
        // no pool whose replays end anywhere else. A stale pool fails here as well as above.)
        expect(digest(hashes), f).toBe(pool.hashes);
      });

      it('every record is ridden on the rules the game rides: the window, the core ride, the big walls and the Ghost Tracks (DECISIONS 516)', () => {
        for (const g of pool.ghosts) expect([isWindowRecord(g.record), isCoreRecord(g.record), isBigRecord(g.record), isTracksRecord(g.record)], g.name).toEqual([true, true, true, true]);
      });

      it('nobody in it never got down (DECISIONS 516)', () => {
        expect(pool.ghosts.filter((g) => g.finishTick < 0).map((g) => g.name)).toEqual([]);
      });
    });
  }
});

/** FNV-1a (32 bits) over a pool's hashes in its order, each four bytes low first, as hex: generate-ghosts.ts hashDigest. */
function digest(hashes: readonly number[]): string {
  let h = 0x811c9dc5;
  for (const v of hashes)
    for (let k = 0; k < 4; k++) {
      h ^= (v >>> (8 * k)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h.toString(16).padStart(8, '0');
}
