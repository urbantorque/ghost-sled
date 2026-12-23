import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runBot } from '../src/bot/bot';
import { courseFor } from '../src/sim/course';
import { packInput } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { PIPE, PIPE_SITES, RIDE, pipeRise, swingAt } from '../src/sim/pipes';
import { isBigRecord, isCoreRecord, isWindowRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { Sim } from '../src/sim/sim';

// The big walls (DECISIONS 507, sim/pipes.ts): where they stand, how one rides, and that nothing from before them moves.

const FIVE = MOUNTAINS.filter((m) => PIPE_SITES[courseFor(m.seed).biome]);
const FROST = MOUNTAINS[1].seed;
const rules = { mech: { lines: false }, window: true, core: true } as const;
const newSim = (seed: number, big = true): Sim => new Sim({ seed, chaos: { mood: 0, event: 0, seed: 7 }, sled: 0, charmPool: 0, charmGates: 1, ...rules, ...(big ? { big: true } : {}) });

/** Rides from just above a mountain's first big wall, up it at `want` metres past the floor, letting go when `letGo` says. */
function climb(seed: number, want: number, letGo: (sim: Sim) => boolean, ticks = 60 * 12): { sim: Sim; walls: string[]; top: number; landed: string[] } {
  const sim = newSim(seed);
  const c = sim.course;
  const w = c.bigWalls[0];
  const walls: string[] = [];
  const landed: string[] = [];
  let top = 0;
  while (sim.s.z < w.z0 - 30 && sim.tick < 60 * 90) sim.step(packInput(Math.max(-0.4, Math.min(0.4, (c.safeX(sim.s.z + 14) - sim.s.x) / 14 - sim.s.velHeading) * 1), true, false));
  for (let t = 0; t < ticks && c.pipes[0].z1 > sim.s.z; t++) {
    const s = sim.s;
    const z = s.z + s.speed * 0.4;
    const x = c.centerX(z) + w.side * (c.halfWidth(z) + want);
    const steer = s.grounded && walls.every((p) => p !== 'launch') ? Math.max(-1, Math.min(1, (Math.atan2(x - s.x, 22) - s.velHeading) * 3.2)) : 0;
    sim.step(packInput(steer, !letGo(sim), false));
    for (const e of sim.events) {
      if (e.type === 'wall') walls.push(e.phase);
      if (e.type === 'land') landed.push(e.quality);
    }
    top = Math.max(top, Math.abs(s.x - c.centerX(s.z)) - c.halfWidth(s.z));
  }
  return { sim, walls, top, landed };
}

describe('where the big walls stand', () => {
  it('every one of the five has at least one, on bare ground between its set pieces and gates', () => {
    expect(FIVE.length).toBe(5);
    for (const m of FIVE) {
      const c = courseFor(m.seed, false, 2);
      expect(c.pipes.length, m.id).toBeGreaterThan(0);
      const sim = newSim(m.seed);
      for (const p of c.pipes) {
        expect(p.z1 - p.z0).toBeGreaterThanOrEqual(PIPE.least);
        for (const play of sim.plays) expect(play.z0 >= p.z1 || play.z1 <= p.z0, `${m.id} ${play.name} at ${p.z0}`).toBe(true);
        for (const g of c.stageGates) expect(g.z < p.z0 || g.z > p.z1, m.id).toBe(true);
        // Nothing stands on it.
        for (let i = Math.floor(p.z0 / 60); i <= p.z1 / 60; i++) for (const o of c.chunk(i).obstacles) expect(o.z < p.z0 || o.z > p.z1, `${m.id} ${o.kind} at ${o.z}`).toBe(true);
      }
    }
  });

  it('the course either side of one is the core ride\'s to the metre, and a swing starts and ends at none', () => {
    for (const m of FIVE) {
      const c = courseFor(m.seed, false, 2);
      const old = courseFor(m.seed, false, true);
      expect(old.pipes.length).toBe(0);
      expect(c.finishZ).toBe(old.finishZ);
      for (let z = 0; z < c.finishZ; z += 7) {
        if (c.pipeK(z) > 0) continue;
        expect(c.centerX(z), `${m.id} ${z}`).toBeCloseTo(old.centerX(z), 9);
        expect(c.halfWidth(z)).toBe(old.halfWidth(z));
        expect(c.baseY(z)).toBeCloseTo(old.baseY(z), 6);
      }
      for (const p of c.pipes) expect(Math.abs(swingAt(p, p.z0)) + Math.abs(swingAt(p, p.z1))).toBe(0);
    }
  });

  it('is an arc, steeper all the way up, over 11 m high at its top', () => {
    let last = 0;
    for (let e = 0.5; e <= PIPE.top; e += 0.5) {
      const rise = pipeRise(e) - pipeRise(e - 0.5);
      expect(rise).toBeGreaterThan(last);
      last = rise;
    }
    expect(pipeRise(PIPE.top)).toBeGreaterThan(11);
  });
});

describe('riding one', () => {
  it('climbs, launches across on the release, and lands clean on the wall opposite', () => {
    const r = climb(FROST, 17, (s) => s.onBig && s.grip < 0.2);
    expect(r.walls.slice(0, 3)).toEqual(['on', 'launch', 'on']);
    expect(r.top).toBeGreaterThan(14);
    expect(r.landed[0]).not.toBe('sketchy');
    expect(r.sim.s.falls).toBe(0);
  });

  it('held too long, the grip goes, and there is no launch and no pay left in it', () => {
    const r = climb(FROST, 17, () => false);
    expect(r.walls.slice(0, 2)).toEqual(['on', 'slip']);
    expect(r.walls).not.toContain('launch');
  });

  it('height is speed: a rider up the wall is through the canyon before one on its floor', () => {
    const time = (want: number, go: (s: Sim) => boolean): number => {
      const r = climb(FROST, want, go);
      const c = r.sim.course;
      while (r.sim.s.z < c.pipes[0].z1 + 60 && r.sim.tick < 60 * 120) r.sim.step(packInput(0, true, false));
      return r.sim.tick;
    };
    expect(time(17, (s) => s.onBig && s.grip < 0.2)).toBeLessThan(time(-7, () => false));
  });

  it('grip lasts between two and four seconds', () => {
    expect(RIDE.gripTop).toBeGreaterThan(1.5);
    expect(RIDE.gripFoot).toBeLessThanOrEqual(4);
  });
});

describe('without the big walls nothing moved', () => {
  // (The core ride's own pools, DECISIONS 504 to 506, kept byte for byte: a ghost link or a rival's record from before the
  // walls rides as it was ridden. All 409 were checked against their pools' digests when these were set aside.)
  for (const m of MOUNTAINS)
    it(`${m.id}: the core ride's records end on the score, the tick and the metre they were kept with`, () => {
      const pool = JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-core', `${m.id}.json`), 'utf8')) as { ghosts: Array<{ record: string; score: number; ticks: number; finishTick: number; distance: number }> };
      for (const i of [0, 16, 33, pool.ghosts.length - 1]) {
        const g = pool.ghosts[i];
        expect(isBigRecord(g.record)).toBe(false);
        const sim = replayRecord(recordFromString(g.record));
        expect([sim.score, sim.tick, sim.s.finishTick, Math.round(sim.distance * 10) / 10]).toEqual([g.score, g.ticks, g.finishTick, g.distance]);
      }
    }, 60_000);
});

describe('the record (format 5)', () => {
  const run = runBot(FROST, { mood: 0, event: 0, seed: 11 }, { name: 'wall', seed: 5, skill: 0.9, sled: 0 }, 60 * 200, undefined, { window: true, core: 2 });
  const text = recordToString({ ...run.record, name: 'wall' });

  it('carries the rule, replays to its own hash, and still reads as a core and a window record', () => {
    const back = recordFromString(text);
    expect(back.big).toBe(true);
    expect([isBigRecord(text), isCoreRecord(text), isWindowRecord(text)]).toEqual([true, true, true]);
    expect(replayRecord(back).hash()).toBe(run.sim.hash());
  });

  it('a run without the rule keeps format 4 and reads as none of it; a big one off the core ride cannot be written', () => {
    const plain = recordToString({ ...run.record, name: 'wall', big: undefined });
    expect(isBigRecord(plain)).toBe(false);
    expect(recordFromString(plain).big).toBeUndefined();
    expect(() => recordToString({ ...run.record, name: 'wall', core: undefined })).toThrow();
  });
});
