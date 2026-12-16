import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIRST_CLEAN_M, FIRST_RUN_PACE, type FieldInput, finishZOfKey, pickField, poolTime } from '../src/game/field';
import type { PoolGhostData } from '../src/game/ghostdata';
import { RUNG_GIFTS, STAGES, TOP_GIFTS, boardOf, medalsHeld, settleClimb, spotOn, stageMedal } from '../src/game/ladder';
import { OPENER_END_T, OPENER_MUTED_S, openerEnd } from '../src/game/pacer';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { poolFor } from '../src/game/pools';
import { SAVE_KEY, SaveStore, defaultSave } from '../src/game/save';
import { START_TICKS } from '../src/game/race';
import { withSlowRiders } from '../src/game/slowriders';
import { withheldRiders } from '../src/game/twelve';
import { RACE_FROM_S } from '../src/game/voice';
import { MOUNTAINS } from '../src/sim/mountains';
import { isWindowRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { SIM_VERSION } from '../src/sim/sim';

// Round 12, p1 (F3 with no handling switch, DECISIONS 454 item 2; notes/r12-p1.md): the bundled pools are made again on
// the window, and nothing a save holds is taken away. Round 11's pools, as round 12 bundled them until F3, are kept byte
// for byte in tests/fixtures/pools-r11: every record in them still replays exactly (item 6), and the other tests that
// replay round 10's records read them there (r11open, r12feel, r12window). A stage medal a player already earned stays
// earned on the new pools' medal times, and no sim version moves, so no Climb, best, grudge or link is archived.

const FIXTURE = join(process.cwd(), 'tests', 'fixtures', 'pools-r11');
const oldPool = (id: string): PoolGhostData[] => (JSON.parse(readFileSync(join(FIXTURE, `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts;

/** sha256 (its first 16 hex) of each kept file, as bundled at f7bc2c3a (round-12 before F3). */
const KEPT: Record<string, string> = {
  pinecrest: '3c6eda5bc4cfe785',
  frostfang: '128b802347a41d0e',
  ember: '1273e9b9d767e72e',
  sakura: 'f192c70d063e1ec1',
  lanternfall: 'ffc01846e417b3f9',
  oldrun: 'cb76c7e77a8ff423',
  gullhaven: '91361616beb11387',
  gablefall: '50262ce23839ec62',
};

/** FNV-1a over each pool's replay hashes in the file's order (scripts/r12/p1-poolcheck.ts), read on f7bc2c3a before F3
 *  touched a pool (notes/r12-p1.md, "Old records"). */
const REPLAYED: Record<string, string> = {
  pinecrest: '7ec6f837',
  frostfang: 'e286619f',
  ember: '0423e477',
  sakura: 'd5b160b4',
  lanternfall: 'f229967a',
  oldrun: 'dc57f6af',
  gullhaven: '53c26fd5',
  gablefall: 'a251008d',
};

function digest(hashes: readonly number[]): string {
  let h = 0x811c9dc5;
  for (const v of hashes)
    for (let k = 0; k < 4; k++) {
      h ^= (v >>> (8 * k)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h.toString(16).padStart(8, '0');
}

describe("round 11's pools, kept: every record without bit 30 still replays exactly (F3, item 6)", () => {
  it('the kept files are the pools round 12 bundled until F3, byte for byte', () => {
    for (const m of MOUNTAINS) expect(createHash('sha256').update(readFileSync(join(FIXTURE, `${m.id}.json`))).digest('hex').slice(0, 16), m.id).toBe(KEPT[m.id]);
  });

  for (const m of MOUNTAINS) {
    it(`${m.id}: each record carries no bit 30, encodes again to its own bytes, and replays to its ticks, score, distance, finish and hash`, () => {
      const hashes: number[] = [];
      for (const g of oldPool(m.id)) {
        expect(isWindowRecord(g.record), g.name).toBe(false);
        const rec = recordFromString(g.record);
        expect(rec.window, g.name).toBeUndefined();
        expect(recordToString(rec), g.name).toBe(g.record);
        const sim = replayRecord(rec);
        expect(sim.tick, g.name).toBe(g.ticks);
        expect(sim.score, g.name).toBe(g.score);
        expect(sim.s.finishTick, g.name).toBe(g.finishTick);
        expect(Math.round(sim.distance * 10) / 10, g.name).toBe(g.distance);
        hashes.push(sim.hash() >>> 0);
      }
      expect(digest(hashes), m.id).toBe(REPLAYED[m.id]);
    }, 60_000);
  }
});

describe('a stage medal a player has already earned stays earned on the pools made again', () => {
  it('no sim version moves (the pools are made at the one the game reads), so a Climb earned before F3 loads whole', () => {
    expect(SIM_VERSION).toBe(10);
    const d = defaultSave('Rider');
    d.climb = Object.fromEntries(MOUNTAINS.map((m) => [m.id, { v: SIM_VERSION, rung: 30, stages: [3, 2, 1], medal: 2 }]));
    const real = new Map<string, string>([[SAVE_KEY, JSON.stringify(d)]]);
    const storage = { getItem: (k: string) => real.get(k) ?? null, setItem: (k: string, v: string) => void real.set(k, v), removeItem: (k: string) => void real.delete(k), key: () => null, clear() {}, length: 0 };
    const back = new SaveStore(storage as unknown as Storage, 'Rider').data;
    for (const m of MOUNTAINS) expect(medalsHeld(back.climb?.[m.id]), m.id).toEqual({ stages: [3, 2, 1], run: 2 });
    expect(back.archive?.climb ?? {}).toEqual({});
  });

  it('a gold earned on a stage of the old medal times is kept after a run on the new ones that earns less, and pays nothing again', () => {
    let tried = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const before = boardOf(withSlowRiders(oldPool(m.id), m.id, false), z);
      const after = boardOf(poolFor(m.id), z);
      for (let i = 0; i < STAGES; i++) {
        const was = before.stages[i];
        const now = after.stages[i];
        if (!was || !now) continue;
        // A stage time that earned gold on the old times, at the old gold line: on the new ones, whatever it earns.
        const gold = was[2];
        const earns = stageMedal(gold, now);
        const d = defaultSave('Rider');
        const held = [0, 0, 0];
        held[i] = 3;
        d.climb = { [m.id]: { v: SIM_VERSION, rung: 40, stages: [...held], medal: 1 } };
        const atStart = { ...d.climb[m.id], stages: [...held] };
        // This run: slow on every stage (a whole minute a stage over the old bronze), so it earns no stage medal.
        const slow = before.stages.map((t) => Math.round(((t ? t[0] : 100) + 60) * 60));
        const ticks = slow.map((_, k) => slow.slice(0, k + 1).reduce((a, b) => a + b, 0));
        const standing = { time: ticks[STAGES - 1] / 60, distance: z };
        const gifts = d.gifts;
        const o = settleClimb(d, m.id, after, SIM_VERSION, atStart, { standing, best: standing, bestBefore: standing, ticks, rides: 5 });
        expect(o.stageMedals, `${m.id} stage ${i + 1}`).toEqual([0, 0, 0]);
        expect(medalsHeld(d.climb[m.id]).stages[i], `${m.id} stage ${i + 1}: gold held (the new times give that line ${earns})`).toBe(3);
        expect(medalsHeld(d.climb[m.id]).run, m.id).toBe(1);
        expect(o.fresh, m.id).toEqual([]);
        expect(d.gifts - gifts, `${m.id} stage ${i + 1}: nothing paid again`).toBe(0);
        tried++;
      }
    }
    expect(tried).toBe(MOUNTAINS.length * STAGES);
  });
});

describe('a Climb kept from before, on the board made again (ladder.ts settleClimb)', () => {
  // (F3, p1: the rung a save holds was placed on round 11's board. Where the held best ranks higher on the new one, the
  // first settle there used to pay those rungs, say "You beat" their riders and give the top, on a run that bettered
  // nothing: on Pinecrest 368 of 397 held bests from its fastest finisher to 300 s, up to 115 gifts. Now that rank is
  // held, as an old save's is.)
  const boards = (id: string) => {
    const z = finishZOfKey(id);
    return { z, old: boardOf(withSlowRiders(oldPool(id), id, false), z), now: boardOf(poolFor(id), z) };
  };

  it('a run that betters nothing is paid nothing, beats nobody and takes no top, wherever the new board ranks the held best', () => {
    let lifted = 0;
    for (const m of MOUNTAINS) {
      const { z, old, now } = boards(m.id);
      for (let t = 100; t <= 300; t += 0.5) {
        const best = { time: t, distance: z };
        const was = spotOn(old, best);
        const held = spotOn(now, best);
        if (was.rank === null || held.rank === null) continue;
        const atStart = { v: SIM_VERSION, rung: was.rank, ...(was.top ? { top: true } : {}), medal: 3 };
        const d = defaultSave('Rider');
        d.climb = { [m.id]: { ...atStart } };
        const gifts = d.gifts;
        const o = settleClimb(d, m.id, now, SIM_VERSION, atStart, { standing: { time: 299, distance: z }, best, bestBefore: best, ticks: [], rides: 9 });
        expect(o.credit, `${m.id} ${t}`).toBe(0);
        expect(d.gifts, `${m.id} ${t}`).toBe(gifts);
        expect(o.beaten, `${m.id} ${t}`).toEqual([]);
        expect(o.topNow, `${m.id} ${t}`).toBe(false);
        expect(o.rankWas, `${m.id} ${t}`).toBe(Math.min(was.rank, held.rank));
        if (held.rank < was.rank) lifted++;
      }
    }
    // (Not empty: the boards do differ where the held bests are.)
    expect(lifted).toBeGreaterThan(500);
  });

  it('a run that betters its best is paid for the rungs it climbs on the new board, from where the held best stood on it', () => {
    let tried = 0;
    for (const m of MOUNTAINS) {
      const { z, old, now } = boards(m.id);
      for (let t = 105; t <= 200; t += 1) {
        const before = { time: t, distance: z };
        const after = { time: t - 4, distance: z };
        const was = spotOn(old, before);
        const held = spotOn(now, before);
        const got = spotOn(now, after);
        if (was.rank === null || held.rank === null || got.rank === null) continue;
        const atStart = { v: SIM_VERSION, rung: was.rank, ...(was.top ? { top: true } : {}), medal: 3 };
        const d = defaultSave('Rider');
        d.climb = { [m.id]: { ...atStart } };
        const o = settleClimb(d, m.id, now, SIM_VERSION, atStart, { standing: after, best: after, bestBefore: before, ticks: [], rides: 9 });
        const from = Math.min(was.rank, held.rank);
        const top = got.top && !was.top && !held.top;
        expect(o.credit, `${m.id} ${t}`).toBe(Math.max(0, from - got.rank) * RUNG_GIFTS + (top ? TOP_GIFTS : 0));
        expect(o.beaten.length, `${m.id} ${t}`).toBe(Math.max(0, from - got.rank));
        expect(o.topNow, `${m.id} ${t}`).toBe(top);
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(400);
  });
});

describe("a grudge or a called rider saved before F3, and the pool's rider of that name (field.ts pickField)", () => {
  // (F3, p1: every pool rider's name comes back with a new record. A grudge or a call saved before keeps its old record,
  // which still rides; the pool's rider of the same name is never laid beside it.)
  const input = (pool: readonly PoolGhostData[], finishZ: number, anchor: number, p: Partial<FieldInput>): FieldInput => ({ pool, finishZ, kind: 'pool', mood: Mood.None, event: ChaosEvent.None, count: 8, anchor, seed: 7, bestScore: 0, you: null, grudge: null, friend: null, ...p });
  // (The bundled files with their slow riders, records and all: poolFor is the index until a mountain's chunk loads,
  // every record empty, and a field is never laid from it.)
  const bundled = (id: string): PoolGhostData[] => withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, id, false);

  for (const as of ['grudge', 'promised'] as const)
    it(`one name rides once, as the saved ${as === 'grudge' ? 'grudge' : 'call'}'s own record`, () => {
      let wouldRide = 0;
      let checked = 0;
      for (const m of MOUNTAINS) {
        const z = finishZOfKey(m.id);
        const now = bundled(m.id);
        const before = new Map(oldPool(m.id).map((g) => [g.name, g]));
        for (const g of now) {
          const saved = before.get(g.name);
          if (!saved || saved.record === g.record || !(saved.distance > 0)) continue;
          const who = { name: saved.name, score: saved.score, record: saved.record, distance: saved.distance };
          // Paces round the pool rider's own, each a field it is laid in without the saved rider (the case the rule is
          // for), up to three of them.
          const t = poolTime(g, z);
          let n = 0;
          for (let k = -20; k <= 20 && n < 3; k++) {
            const anchor = t * (1 + k / 100);
            if (!pickField(input(now, z, anchor, {})).some((p) => p.record === g.record)) continue;
            wouldRide++;
            n++;
            const out = pickField(input(now, z, anchor, as === 'grudge' ? { grudge: who } : { promised: who }));
            const named = out.filter((p) => p.name === g.name);
            expect(named.length, `${m.id} ${g.name} ${anchor}`).toBe(1);
            expect(named[0].record, `${m.id} ${g.name} ${anchor}`).toBe(saved.record);
            expect(out.some((p) => p.record === g.record), `${m.id} ${g.name} ${anchor}`).toBe(false);
          }
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(300);
      expect(wouldRide).toBeGreaterThan(100);
    });
});

describe("a first run's opener (field.ts FIRST_CLEAN_M, pacer.ts openerEnd): Pinecrest's first minute after F3", () => {
  // (p1, after F3: the opener of a first run is its last reader, the quickest record (pacer.ts openerOf), and for its
  // first seconds it never rides faster than that record. On the pools made on the window Pinecrest's was Pip Thistle,
  // whose record falls at 83 m, and every pilot passed it in the start's muted seconds. And a save's run 1 holds its race
  // until 20 s (voice.ts RACE_FROM_S), so the pass the opener gives must come after that to be seen.)
  const full = (id: string): PoolGhostData[] => withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, id);
  const first = (pool: readonly PoolGhostData[], id: string, seed: number, p: Partial<FieldInput> = {}): FieldInput => ({ pool, finishZ: finishZOfKey(id), kind: 'pool', mood: Mood.None, event: ChaosEvent.None, count: 5, anchor: 0, seed, bestScore: 0, you: null, grudge: null, friend: null, key: id, withheld: withheldRiders(undefined), ...p });
  const seeds = Array.from({ length: 12 }, (_, k) => 1234 + 37 * k);
  const fellBy = (g: PoolGhostData | undefined, m: number): boolean => !!g && (g.falls ?? []).some((f) => f < m);
  const noFalls = (pool: readonly PoolGhostData[]): PoolGhostData[] => pool.map((g) => ({ ...g, falls: [] }));

  it('the opener is taken with a clean start where its window has one; the rest of the field is laid as before', () => {
    let opened = 0;
    for (const m of MOUNTAINS) {
      const pool = full(m.id);
      const byRecord = new Map(pool.map((g) => [g.record, g]));
      for (const seed of seeds) {
        const out = pickField(first(pool, m.id, seed));
        const readers = out.filter((p) => p.reads);
        expect(readers.length, m.id).toBeGreaterThanOrEqual(3);
        const opener = readers[readers.length - 1];
        // Laid as if no rider had ever fallen: the same field but for the opener.
        const blind = pickField(first(noFalls(pool), m.id, seed));
        expect(out.slice(0, -1).map((p) => p.record), `${m.id} ${seed}`).toEqual(blind.slice(0, -1).map((p) => p.record));
        if (opener.record !== blind[blind.length - 1].record) {
          // Moved only off a record that fell in its start, onto one that did not.
          expect(fellBy(byRecord.get(blind[blind.length - 1].record), FIRST_CLEAN_M), `${m.id} ${seed}`).toBe(true);
          expect(fellBy(byRecord.get(opener.record), FIRST_CLEAN_M), `${m.id} ${seed}`).toBe(false);
        }
        if (!fellBy(byRecord.get(opener.record), FIRST_CLEAN_M)) opened++;
      }
    }
    expect(opened).toBe(MOUNTAINS.length * seeds.length);
  });

  it("Pinecrest's opener is no longer the record that fell at 83 m; it was before the rule", () => {
    const pool = full('pinecrest');
    const pip = pool.find((g) => g.name === 'Pip Thistle');
    expect(pip?.falls?.[0]).toBe(83);
    for (const seed of seeds) {
      const out = pickField(first(pool, 'pinecrest', seed));
      expect(out[out.length - 1].name, `${seed}`).not.toBe('Pip Thistle');
      const blind = pickField(first(noFalls(pool), 'pinecrest', seed));
      expect(blind[blind.length - 1].name, `${seed}`).toBe('Pip Thistle');
    }
  });

  it('only a first run: a field laid across your runs takes a rider that fell in its start as it did', () => {
    for (const m of MOUNTAINS) {
      const pool = full(m.id);
      const a = FIRST_RUN_PACE[m.id];
      for (const seed of seeds.slice(0, 4)) {
        const later = { anchor: a, recent: [a * 1.02, a * 0.98, a] };
        expect(pickField(first(pool, m.id, seed, later)).map((p) => p.record), `${m.id} ${seed}`).toEqual(pickField(first(noFalls(pool), m.id, seed, later)).map((p) => p.record));
      }
    }
  });

  it("run 1's opener answers you for 20 s once its race is there; run 2's and from run 3 as round 8 timed them", () => {
    expect(OPENER_MUTED_S * 60).toBe(START_TICKS);
    expect(RACE_FROM_S[1]).toBe(20);
    expect(openerEnd(RACE_FROM_S[1])).toBe((20 + OPENER_END_T) * 60);
    expect(openerEnd(RACE_FROM_S[2])).toBe(OPENER_END_T * 60);
    expect(openerEnd(RACE_FROM_S[3] ?? 0)).toBe(OPENER_END_T * 60);
    expect(openerEnd(0)).toBe(1200);
  });
});
