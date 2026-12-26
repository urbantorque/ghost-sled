import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIRST_CLEAN_M, FIRST_RUN_PACE, type FieldInput, finishZOfKey, pickField, poolTime } from '../src/game/field';
import type { PoolGhostData } from '../src/game/ghostdata';
import { RUNG_GIFTS, STAGES, TOP_GIFTS, boardMark, boardOf, medalsHeld, settleClimb, spotOn, stageMedal } from '../src/game/ladder';
import { OPENER_END_T, OPENER_MUTED_S, openerEnd, openerHeldS } from '../src/game/pacer';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { poolFor } from '../src/game/pools';
import { SAVE_KEY, SaveStore, defaultSave } from '../src/game/save';
import { settleGrudge } from '../src/game/settle';
import { START_TICKS } from '../src/game/race';
import { BOT_COAST_TICKS, paceFromSaved, paceOf, withSlowRiders } from '../src/game/slowriders';
import { withheldRiders } from '../src/game/twelve';
import { RACE_FROM_S, raceFromFor } from '../src/game/voice';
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
        const held = [1, 1, 1];
        held[i] = 3;
        d.climb = { [m.id]: { v: SIM_VERSION, rung: 40, stages: [...held], medal: 1 } };
        const atStart = { ...d.climb[m.id], stages: [...held] };
        // This run: slow on every stage (a whole minute a stage over the old bronze), so it earns no medal at all (DECISIONS 517).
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
  // (DECISIONS 516: the Ghost Tracks' pools are quicker than any before them, so no best held ranks higher on today's board
  // than on an older one and nothing is lifted by them. The rule is for boards that differ the other way, so it is ridden
  // that way round here: a Climb placed on today's board, met by an older one.)
  const boards = (id: string) => {
    const z = finishZOfKey(id);
    return { z, old: boardOf(poolFor(id), z), now: boardOf(withSlowRiders(oldPool(id), id, false), z) };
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

  // (The critic's minor 4: a best is saved at the crash or the line (app.ts persistRun), the Climb only at the results
  // (showResults). A tab closed between leaves a best the Climb never settled. On the board the Climb was last settled
  // on, the next settle pays those rungs, as before F3; only a Climb from another board, or from before boards were
  // marked (Climb.b), is lifted, and once.)
  it('a best saved by a run whose results never came is paid at the next settle on the same board, once', () => {
    let tried = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const now = boardOf(poolFor(m.id), z);
      for (let t = 110; t <= 200; t += 2) {
        const was = spotOn(now, { time: t + 6, distance: z });
        const best = { time: t, distance: z };
        const held = spotOn(now, best);
        if (was.rank === null || held.rank === null || held.rank >= was.rank) continue;
        const climb = { v: SIM_VERSION, b: boardMark(now), rung: was.rank, ...(was.top ? { top: true } : {}), medal: 3 };
        const d = defaultSave('Rider');
        d.climb = { [m.id]: { ...climb } };
        // The next run betters nothing: its best is the one the closed tab saved.
        const run = { standing: { time: 299, distance: z }, best, bestBefore: best, ticks: [], rides: 9 };
        const o = settleClimb(d, m.id, now, SIM_VERSION, { ...climb }, run);
        const top = held.top && !was.top;
        expect(o.credit, `${m.id} ${t}`).toBe((was.rank - held.rank) * RUNG_GIFTS + (top ? TOP_GIFTS : 0));
        expect(d.climb[m.id].rung, `${m.id} ${t}`).toBe(held.rank);
        expect(d.climb[m.id].b, `${m.id} ${t}`).toBe(boardMark(now));
        expect(settleClimb(d, m.id, now, SIM_VERSION, { ...climb }, run).credit, `${m.id} ${t}: once`).toBe(0);
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(100);
  });

  it('a Climb from before boards were marked is lifted once and marked; from then its board pays as any other', () => {
    let tried = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const { old, now } = boards(m.id);
      for (let t = 110; t <= 200; t += 2) {
        const best = { time: t, distance: z };
        const was = spotOn(old, best);
        const held = spotOn(now, best);
        if (was.rank === null || held.rank === null || held.rank >= was.rank) continue;
        // (A gold on the whole run held, as in the cases above, so a run that betters the best earns rungs alone.)
        const climb = { v: SIM_VERSION, rung: was.rank, medal: 3 };
        const d = defaultSave('Rider');
        d.climb = { [m.id]: { ...climb } };
        const gifts = d.gifts;
        const o = settleClimb(d, m.id, now, SIM_VERSION, { ...climb }, { standing: { time: 299, distance: z }, best, bestBefore: best, ticks: [], rides: 9 });
        expect(o.credit, `${m.id} ${t}`).toBe(0);
        expect(d.gifts, `${m.id} ${t}`).toBe(gifts);
        expect(d.climb[m.id].rung, `${m.id} ${t}`).toBe(held.rank);
        expect(d.climb[m.id].b, `${m.id} ${t}`).toBe(boardMark(now));
        // The next run, from the marked Climb, betters its best by 4 s: paid for the rungs from where the best stood.
        const after = { time: t - 4, distance: z };
        const got = spotOn(now, after);
        const atStart = { ...d.climb[m.id] };
        const o2 = settleClimb(d, m.id, now, SIM_VERSION, atStart, { standing: after, best: after, bestBefore: best, ticks: [], rides: 10 });
        const top = got.top && !held.top;
        expect(o2.credit, `${m.id} ${t}`).toBe(Math.max(0, held.rank - (got.rank ?? held.rank)) * RUNG_GIFTS + (top ? TOP_GIFTS : 0));
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(100);
  });

  it("a board's mark is the same from the pool's index and its loaded chunk, and differs between the boards", () => {
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const loaded = withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${m.id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, m.id, false);
      expect(boardMark(boardOf(loaded, z)), m.id).toBe(boardMark(boardOf(poolFor(m.id), z)));
      expect(boardMark(boardOf(withSlowRiders(oldPool(m.id), m.id, false), z)), m.id).not.toBe(boardMark(boardOf(poolFor(m.id), z)));
    }
  });

  it("a save's Climb keeps its board's mark through a load, and a mark that is not one is dropped", () => {
    const d = defaultSave('Rider');
    d.climb = { pinecrest: { v: SIM_VERSION, rung: 30, b: '1a2b3c4d' }, frostfang: { v: SIM_VERSION, rung: 20, b: 7 as unknown as string }, ember: { v: SIM_VERSION, rung: 10 } };
    const real = new Map<string, string>([[SAVE_KEY, JSON.stringify(d)]]);
    const storage = { getItem: (k: string) => real.get(k) ?? null, setItem: (k: string, v: string) => void real.set(k, v), removeItem: (k: string) => void real.delete(k), key: () => null, clear() {}, length: 0 };
    const back = new SaveStore(storage as unknown as Storage, 'Rider').data;
    expect(back.climb?.pinecrest).toEqual({ v: SIM_VERSION, rung: 30, b: '1a2b3c4d' });
    expect(back.climb?.frostfang).toEqual({ v: SIM_VERSION, rung: 20 });
    expect(back.climb?.ember).toEqual({ v: SIM_VERSION, rung: 10 });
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

  // (The critic's major 1: a grudge saved before F3 keeps its old record while the run's goal promises the same name's
  // new one: a duel of The Twelve, the rung above, a rematch (each the pool's record), or a call saved before, with the
  // grudge the pool's rider since. One rides: the promised rider, the goal the button named.)
  it('a grudge and the promised rider of one name on different records: one rides, the promised rider', () => {
    let checked = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const now = bundled(m.id);
      const before = new Map(oldPool(m.id).map((g) => [g.name, g]));
      for (const g of now) {
        const saved = before.get(g.name);
        if (!g.record || !saved || saved.record === g.record || !(saved.distance > 0) || !(g.distance > 0)) continue;
        const old = { name: saved.name, score: saved.score, record: saved.record, distance: saved.distance };
        const fresh = { name: g.name, score: g.score, record: g.record, distance: g.distance };
        const anchor = poolTime(g, z);
        for (const [grudge, promised] of [
          [old, fresh],
          [fresh, old],
        ]) {
          const out = pickField(input(now, z, anchor, { grudge, promised }));
          const named = out.filter((p) => p.name === g.name);
          expect(named.length, `${m.id} ${g.name}`).toBe(1);
          expect(named[0].record, `${m.id} ${g.name}`).toBe(promised.record);
          expect(named[0].kind, `${m.id} ${g.name}`).toBe('pool');
          expect(out.some((p) => p.kind === 'grudge'), `${m.id} ${g.name}`).toBe(false);
        }
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });

  it("a grudge on the promised rider's own record rides once, as the grudge, as it always did", () => {
    let checked = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const now = bundled(m.id);
      for (const g of now.filter((q) => q.record && q.distance > 0).slice(0, 12)) {
        const who = { name: g.name, score: g.score, record: g.record, distance: g.distance };
        const out = pickField(input(now, z, poolTime(g, z), { grudge: who, promised: who }));
        const named = out.filter((p) => p.name === g.name);
        expect(named.length, `${m.id} ${g.name}`).toBe(1);
        expect(named[0].kind, `${m.id} ${g.name}`).toBe('grudge');
        checked++;
      }
    }
    expect(checked).toBe(MOUNTAINS.length * 12);
  });
});

describe('a slow rider saved as the grudge or the call before F3 (slowriders.ts paceFromSaved, field.ts check)', () => {
  // (The critic's major 2: a slow rider is a base's record under another name, played slower (slowriders.ts paceOf, by
  // the exact record). F3 made every base again, so a slow rider saved before has no pace, rode at its base's speed,
  // about 150 s where it beat you at about 250, and was placed by that. Round 11's slow riders here are rebuilt as the
  // old build made them: the base's record under the slow rider's name, each its own exact bytes.)
  const oldSlow = (id: string): Array<{ row: PoolGhostData; record: string }> => {
    const pool = oldPool(id);
    const names = new Set(pool.map((g) => g.name));
    const out: Array<{ row: PoolGhostData; record: string }> = [];
    for (const row of withSlowRiders(pool, id, false)) {
      if (names.has(row.name)) continue;
      const bases = pool.filter((g) => g.score === row.score && g.distance === row.distance && g.mood === row.mood && g.event === row.event && g.sled === row.sled && (g.finishTick ?? 0) > 0);
      if (bases.length !== 1) continue;
      out.push({ row, record: recordToString({ ...recordFromString(bases[0].record), name: row.name }) });
    }
    return out;
  };
  const input = (pool: readonly PoolGhostData[], finishZ: number, anchor: number, p: Partial<FieldInput>): FieldInput => ({ pool, finishZ, kind: 'pool', mood: Mood.None, event: ChaosEvent.None, count: 8, anchor, seed: 7, bestScore: 0, you: null, grudge: null, friend: null, ...p });
  const bundled = (id: string): PoolGhostData[] => withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, id, false);

  it('rides at the pace it beat you at, from its saved time, and the field places it there; its inputs are untouched', () => {
    let n = 0;
    let slowest = 0;
    for (const m of MOUNTAINS) {
      const z = finishZOfKey(m.id);
      const now = bundled(m.id);
      for (const { row, record } of oldSlow(m.id)) {
        // (Its saved time: its finish at the pace it rode, ghosts.ts realStanding.)
        const saved = row.finishTick! / 60;
        const ticks = recordFromString(record).ticks;
        const own = (ticks - BOT_COAST_TICKS) / 60;
        expect(paceOf(record), `${m.id} ${row.name}`).toBe(1);
        expect(own, `${m.id} ${row.name}`).toBeLessThan(saved);
        const grudge = { name: row.name, score: row.score, record, distance: row.distance, time: saved };
        const was = pickField(input(now, z, saved, { grudge })).find((p) => p.kind === 'grudge');
        expect(was?.time, `${m.id} ${row.name}: before, its header's time, the base's and its coast`).toBeCloseTo(ticks / 60, 3);
        paceFromSaved(record, saved);
        expect(paceOf(record), `${m.id} ${row.name}`).toBeCloseTo(own / saved, 9);
        const is = pickField(input(now, z, saved, { grudge })).find((p) => p.kind === 'grudge');
        expect(Math.abs((is?.time ?? 0) - saved), `${m.id} ${row.name}`).toBeLessThan(0.01);
        // DECISIONS 201: the record itself, its inputs and its run, is the one saved.
        expect(is?.record, `${m.id} ${row.name}`).toBe(record);
        slowest = Math.max(slowest, saved / own);
        n++;
      }
    }
    expect(n).toBeGreaterThan(80);
    // (Not a rounding: the slowest rode near twice its base's time.)
    expect(slowest).toBeGreaterThan(1.5);
  });

  it('every finisher a bot made rides its whole coast past the line, so its header ends BOT_COAST_TICKS after it finished', () => {
    let n = 0;
    for (const m of MOUNTAINS)
      for (const g of [...oldPool(m.id), ...(JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${m.id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts])
        if ((g.finishTick ?? 0) > 0) {
          expect(g.ticks - g.finishTick!, `${m.id} ${g.name}`).toBe(BOT_COAST_TICKS);
          expect(recordFromString(g.record).ticks, `${m.id} ${g.name}`).toBe(g.ticks);
          n++;
        }
    expect(n).toBeGreaterThan(800);
  });

  it("a real rider's record keeps its own pace, and a record a pool paces keeps the pool's", () => {
    for (const m of MOUNTAINS) {
      for (const g of oldPool(m.id).filter((q) => (q.finishTick ?? 0) > 0).slice(0, 6)) {
        paceFromSaved(g.record, g.finishTick! / 60);
        expect(paceOf(g.record), `${m.id} ${g.name}`).toBe(1);
      }
      const paced = withSlowRiders(oldPool(m.id).map((g) => ({ ...g, record: recordToString({ ...recordFromString(g.record), name: `${g.name} ${m.id}` }) })), `p1-${m.id}`).find((g) => paceOf(g.record) !== 1);
      if (!paced) continue;
      const pace = paceOf(paced.record);
      paceFromSaved(paced.record, (paced.finishTick! / 60) * 1.3);
      expect(paceOf(paced.record), m.id).toBe(pace);
    }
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
    // (22 December 2026, DECISIONS 504: read on the pools it was found on, now the fixtures, and at the pace it was found at:
    // 144 since DECISIONS 535.)
    const paces = FIRST_RUN_PACE as Record<string, number>;
    const now = paces.pinecrest;
    const pool = withSlowRiders((JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r12', 'pinecrest.json'), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts, 'pinecrest');
    const pip = pool.find((g) => g.name === 'Pip Thistle');
    expect(pip?.falls?.[0]).toBe(83);
    try {
      for (const pace of [now, 138]) for (const seed of seeds) {
        paces.pinecrest = pace;
        const out = pickField(first(pool, 'pinecrest', seed));
        expect(out[out.length - 1].name, `${seed}`).not.toBe('Pip Thistle');
        const blind = pickField(first(noFalls(pool), 'pinecrest', seed));
        if (pace === 138) expect(blind[blind.length - 1].name, `${seed}`).toBe('Pip Thistle');
      }
    } finally {
      paces.pinecrest = now;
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

  // (The critic's minor 6: the app reads the race's held seconds from the runs a save has finished, at the run's start,
  // for the director and the field. A new save's next run is its run 1.)
  it('the seconds a run holds its race, from the runs the save has finished (voice.ts raceFromFor), read once by the app', () => {
    expect(raceFromFor(0)).toBe(20);
    expect(raceFromFor(1)).toBe(6);
    expect(raceFromFor(2)).toBe(0);
    expect(raceFromFor(49)).toBe(0);
    const app = readFileSync(join(process.cwd(), 'src', 'game', 'app.ts'), 'utf8');
    expect(app.includes('RACE_FROM_S')).toBe(false);
    expect(app.split('raceFromFor(d.runs)').length - 1).toBe(2);
  });

  // (The critic's major 3: only a save's run 1 lays riders who read you, and it is Pinecrest's unless a friend's link
  // opened the game, which makes run 1 on the link's mountain, any of the eight. There, until 40 s, the line pilot's run
  // came off the podium on the Old Run on 4 of 12 seeds where it had on 12, Lanternfall 8 where 12, Frostfang 4 where
  // 6. That run keeps round 8's 20 s, as before; a save's own run 1 has its 40. The critic's second read, minor 2: it goes
  // by the run's mountain, so a link that leaves run 1 on Pinecrest, a friend's there or a stale Daily's, keeps its 40.)
  it("a run 1 a link put on another mountain keeps round 8's opener; run 1 on Pinecrest has its 40 s", () => {
    expect(openerEnd(openerHeldS(raceFromFor(0), false))).toBe((20 + OPENER_END_T) * 60);
    expect(openerEnd(openerHeldS(raceFromFor(0), true))).toBe(OPENER_END_T * 60);
    for (const runs of [1, 2, 9]) for (const elsewhere of [false, true]) expect(openerEnd(openerHeldS(raceFromFor(runs), elsewhere)), `${runs} ${elsewhere}`).toBe(OPENER_END_T * 60);
    const app = readFileSync(join(process.cwd(), 'src', 'game', 'app.ts'), 'utf8');
    expect(app.includes("this.ghosts.raceFromS = openerHeldS(raceFromFor(d.runs), this.mountain.id !== 'pinecrest');")).toBe(true);
    expect(MOUNTAINS[0].id).toBe('pinecrest');
  });

  // (The critic's second read, minor 3: the app gives a saved grudge and call their pace, on the bundled mountains only.)
  it('the app paces a saved grudge and call on the eight bundled mountains, never the rider of a Daily', () => {
    const app = readFileSync(join(process.cwd(), 'src', 'game', 'app.ts'), 'utf8');
    expect(app.includes('const bundledPool = POOL_IDS.includes(this.mountain.id);')).toBe(true);
    expect(app.includes('if (bundledPool && grudge) paceFromSaved(grudge.record, grudge.time);')).toBe(true);
    expect(app.includes('if (bundledPool && call) paceFromSaved(call.record, call.time);')).toBe(true);
    expect(app.split('paceFromSaved(').length - 1).toBe(2);
  });

  // (The critic's second read, minor 1: a grudge saved before F3 that sat out for the promised rider of its name did not
  // ride, and a grudge that does not ride is taken for stale: the election retired it, and a nemesis lost its streak with
  // no line. Set aside, it waits unchanged.)
  it('a grudge that sat out for its namesake keeps its tally; a stale one is still replaced', () => {
    const rec = (name: string): string => recordToString({ ...recordFromString(oldPool('pinecrest')[0].record), name });
    const atStart = { name: 'Bram Oakhollow', score: 1200, record: rec('Bram Oakhollow'), them: 4, streak: 4, by: 30, distance: 4500, time: 140 };
    const ahead = [{ name: 'Tavi Rook', score: 1300, record: rec('Tavi Rook'), distance: 4500, time: 141, kind: 'pool' as const, role: 'pack' as const }];
    const o = { youDistance: 4500, youTime: 143, rode: null, next: ahead[0], ahead };
    const aside = settleGrudge(atStart, { ...o, aside: true });
    expect(aside.grudge).toEqual(atStart);
    expect(aside.retired).toBeUndefined();
    expect(aside.line).toBeNull();
    const stale = settleGrudge(atStart, o);
    expect(stale.grudge?.name).toBe('Tavi Rook');
    expect(stale.retired).toEqual(atStart);
  });

  // (The critic's note 8: the opener is the last reader (pacer.ts openerOf), and a promised rider or a grudge picked on
  // its merits does not read you. The clean pick is one who does, so the opener is still the last role's, clean. No run
  // 1 has either today.)
  it("a promised rider or a grudge in the last role's window: the last role's pick still reads you, the opener", () => {
    let tried = 0;
    let clean = 0;
    for (const m of MOUNTAINS) {
      const pool = full(m.id);
      const byRecord = new Map(pool.map((g) => [g.record, g]));
      for (const seed of seeds.slice(0, 4)) {
        const blind = pickField(first(pool, m.id, seed));
        const last = blind[blind.length - 1];
        const who = { name: last.name, score: last.score, record: last.record, distance: last.distance ?? 0 };
        for (const p of [{ promised: who }, { grudge: who }]) {
          const out = pickField(first(pool, m.id, seed, p));
          expect(out.filter((q) => q.name === who.name).length, `${m.id} ${seed}`).toBe(1);
          const opener = out[out.length - 1];
          expect(opener.reads, `${m.id} ${seed}`).toBe(true);
          expect(opener.record, `${m.id} ${seed}`).not.toBe(who.record);
          if (!fellBy(byRecord.get(opener.record), FIRST_CLEAN_M)) clean++;
          tried++;
        }
      }
    }
    expect(tried).toBe(MOUNTAINS.length * 8);
    expect(clean).toBeGreaterThanOrEqual(tried - 4);
  });
});
