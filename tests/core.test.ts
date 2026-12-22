import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { classic, scripted } from '../scripts/playtest/labpilots';
import { CORE_FIRST_POOL, CORE_POOL, POWER, coreOffers, corePool } from '../src/sim/core';
import { archFamily } from '../src/render/charmglyphs';
import { charmFamily } from '../src/sim/charms';
import { Course } from '../src/sim/course';
import { InputRecorder } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, isCoreRecord, isWindowRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { Sim } from '../src/sim/sim';

// The core ride (22 December 2026, DECISIONS 504; src/sim/core.ts): what it promises, and that a run without it is the
// run it was.

type Any = any;
const poolOf = (dir: string[], id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), ...dir, `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;
const BEFORE = ['tests', 'fixtures', 'pools-r12'];
const NOW = ['src', 'data', 'ghosts'];
const cfg = (m: number, k = 0, core = true): Any => ({ seed: MOUNTAINS[m].seed, chaos: { mood: 0, event: 0, seed: 0x1234 + k }, sled: 0, window: true, mech: { lines: false }, ...(core ? { core: true } : {}) });

describe('the arches at a gate', () => {
  const six = Object.values(POWER) as number[];

  it('never wear one look, whichever two power-ups stand there', () => {
    expect(six).toHaveLength(6);
    for (const a of six) for (const b of six) if (a !== b) expect(archFamily([a, -1, b], 0), `${a} beside ${b}`).not.toBe(archFamily([a, -1, b], 2));
  });

  it('wear their own family where the gate has one of each', () => {
    for (const o of [[0, 16, 8], [8, 16, 0]]) for (let l = 0; l < 3; l++) expect(archFamily(o, l)).toBe(charmFamily(o[l]));
  });
});

describe('without the core ride nothing moved', () => {
  // Printed by the build before it (git af58aaff) on round 12's own pools, kept byte for byte in the fixtures.
  const WAS: Record<string, number[]> = {"pinecrest":[1279991740,3304224549,2819802622],"frostfang":[4256341645,3352884656,615458276],"ember":[515303881,594375356,737746661],"sakura":[4101128507,1017104919,2210910259],"lanternfall":[47650885,822564657,2795561528],"oldrun":[391661806,3669011040,553090954],"gullhaven":[2539245091,544435609,1988668514],"gablefall":[1957577655,2390265674,3770381992]};
  for (const m of MOUNTAINS)
    it(`${m.id}: round 12's records ride to the hashes the build before printed`, () => {
      const g = poolOf(BEFORE, m.id);
      expect([0, 1, 20].map((i) => replayRecord(recordFromString(g[i].record)).hash())).toEqual(WAS[m.id]);
    }, 60_000);

  it('the crests and the tighter bends are the core ride\'s alone', () => {
    const a = new Course(MOUNTAINS[0].seed, false, false);
    const b = new Course(MOUNTAINS[0].seed, false, true);
    let dx = 0;
    let dy = 0;
    for (let z = 700; z < 4000; z += 25) {
      dx = Math.max(dx, Math.abs(a.centerX(z) - b.centerX(z)));
      dy = Math.max(dy, Math.abs(a.baseY(z) - b.baseY(z)));
    }
    expect(dx).toBeGreaterThan(1);
    expect(dy).toBeGreaterThan(1);
  });
});

describe('its record', () => {
  const rec = (over: Partial<RunRecord> = {}): RunRecord => {
    const r = new InputRecorder();
    for (let i = 0; i < 240; i++) r.push(i % 60 < 30 ? 1 : 7);
    return { seed: MOUNTAINS[0].seed, chaos: { mood: 0, event: 0, seed: 7 }, sled: 0, mech: { lines: false }, window: true, core: true, inputs: r.encode(), ticks: r.tickCount, score: 1, distance: 1, name: 'Core', ...over };
  };

  it('carries bit 31 there and back, beside the window\'s, and rides the same ride', () => {
    const s = recordToString(rec());
    expect(isCoreRecord(s)).toBe(true);
    expect(isWindowRecord(s)).toBe(true);
    const back = recordFromString(s);
    expect(back.core).toBe(true);
    expect(recordToString(back)).toBe(s);
    expect(replayRecord(back).hash()).toBe(replayRecord(rec()).hash());
    expect(replayRecord(back).hash()).not.toBe(replayRecord(rec({ core: undefined })).hash());
    expect(isCoreRecord(recordToString(rec({ core: undefined })))).toBe(false);
  });

  it('is refused without the window beside it', () => {
    expect(() => recordToString(rec({ window: undefined }))).toThrow();
  });

  it('is what every bundled ghost was ridden under', () => {
    for (const m of MOUNTAINS) for (const g of poolOf(NOW, m.id)) expect(isCoreRecord(g.record), m.id).toBe(true);
  });
});

describe('its gates', () => {
  it('deal two of the six, one either side, and leave the line between them empty', () => {
    expect(Object.keys(POWER)).toHaveLength(6);
    for (let seed = 1; seed < 200; seed++) {
      const o = coreOffers(seed * 7919, seed % 3, CORE_POOL, []);
      expect(o[1]).toBe(-1);
      expect(o[0]).not.toBe(o[2]);
      for (const id of [o[0], o[2]]) expect(CORE_POOL & (1 << id)).not.toBe(0);
    }
  });

  it('never deal one already held, and deal a first run its two', () => {
    for (let seed = 1; seed < 100; seed++) {
      expect(coreOffers(seed, 1, CORE_POOL, [POWER.wave, POWER.wings]).filter((x) => x === POWER.wave || x === POWER.wings)).toEqual([]);
      expect([...coreOffers(seed, 0, corePool(CORE_FIRST_POOL), [])].filter((x) => x >= 0).sort((a, b) => a - b)).toEqual([POWER.wave, POWER.spring].sort((a, b) => a - b));
    }
  });
});

/** The ride's clock (s): its finish, or null for a run that ended short of it. */
function ride(m: number, k: number, pilot: 'nothing' | 'left' | 'right' | 'tuck' | 'novice' | 'mid'): number | null {
  const sim = new Sim(cfg(m, k)) as Any;
  const held = pilot === 'left' ? -1 : pilot === 'right' ? 1 : 0;
  const f: Any = pilot === 'novice' || pilot === 'mid' ? classic(pilot, sim, 7 + k) : scripted(() => held, () => pilot === 'tuck')(sim);
  while (!sim.finished && !sim.s.crashed && sim.tick < 24_000) {
    const i = f();
    sim.step((i.steer & 15) | (i.action ? 16 : 0));
    f.after?.();
  }
  return sim.finished ? sim.tick / 60 : null;
}

describe('the hands pay', () => {
  // (The finding it answers: a sled nobody touched beat the lab's novice on four mountains of eight.)
  for (let m = 0; m < MOUNTAINS.length; m++)
    it(`${MOUNTAINS[m].id}: a sled left alone is slower than a novice, and far slower than a mid rider`, () => {
      const alone = ride(m, 0, 'nothing') ?? 999;
      const novice = [0, 1, 2].map((k) => ride(m, k, 'novice') ?? 999).sort((a, b) => a - b)[1];
      const mid = [0, 1, 2].map((k) => ride(m, k, 'mid') ?? 999).sort((a, b) => a - b)[1];
      expect(novice).toBeLessThan(alone);
      expect(mid).toBeLessThan(alone * 0.92);
      // (One key held all the way hugged a wall, and beat the novice on five: core.ts WALL.tires, DRIVE.tuckMost.)
      for (const held of ['left', 'right', 'tuck'] as const) expect(ride(m, 0, held) ?? 999, held).toBeGreaterThan(mid);
    }, 60_000);
});

describe('a wall', () => {
  /** One ride down to 300 m past a wall, up it or past it: the seconds from its foot. */
  function wall(m: number, w: Any, up: boolean): number {
    const sim = new Sim(cfg(m)) as Any;
    const s = sim.s;
    const c = sim.course;
    let t0 = 0;
    while (s.z < w.z0 + 300 && sim.tick < 12_000) {
      if (!t0 && s.z > w.z0 - 60) t0 = sim.tick;
      const u = s.z - w.z0;
      let tx = c.safeX(s.z + 14);
      if (up && u > -60 && u < 30 && sim.wallStore < 0.95) tx = c.centerX(s.z + 14) + w.side * (c.halfWidth(s.z + 14) + 3.2);
      const err = Math.atan2(tx - s.x, 14) - s.velHeading;
      sim.step(err > 0.05 ? Math.min(8, 4 + Math.ceil(err * 10)) : err < -0.05 ? Math.max(0, 4 - Math.ceil(-err * 10)) : 4);
    }
    return (sim.tick - t0) / 60;
  }

  // (The first three of each: a ride down to each, twice.)
  for (let m = 0; m < 5; m++)
    it(`${MOUNTAINS[m].id}: climbed and dropped out of, it is quicker than the snow beside it`, () => {
      const walls = ((new Sim(cfg(m)) as Any).course.wallRuns as Any[]).slice(0, 3);
      expect(walls).toHaveLength(3);
      const saved = walls.map((w) => wall(m, w, false) - wall(m, w, true));
      expect(saved.reduce((x, y) => x + y, 0) / walls.length).toBeGreaterThan(0.5);
      expect(saved.filter((x) => x > 0).length).toBeGreaterThanOrEqual(2);
    }, 60_000);
});
