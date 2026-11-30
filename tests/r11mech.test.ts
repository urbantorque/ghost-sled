import { describe, expect, it } from 'vitest';
import { courseFacts, digest } from '../scripts/r9/fivedigest';
import { classic } from '../scripts/playtest/labpilots';
import { ChaosEvent, type ChaosRoll, Mood } from '../src/sim/chaos';
import { Course, courseFor } from '../src/sim/course';
import { type MechConfig, GiftWatch, POWER_CLOAK, POWER_GUST, POWER_LURE, mothPower, mothRows, riskLines } from '../src/sim/mech';
import { gateX, machineZ, pathX } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { Sim } from '../src/sim/sim';

// Round 11, milestone 0 (the mech0 lane, notes/r11-mech0.md): the lab's candidate mechanics behind SimConfig.mech. Absent
// (as in every Sim the game makes) nothing moves: tests/five.test.ts holds the five, the Dailies and every roll. Here: a
// config that names no candidate changes nothing either; each candidate rides the same twice; its placements are pure in
// the course and leave the course as it was; a moth's roll is the same for everyone who takes it from the same place.

const ROLL: ChaosRoll = { mood: Mood.None, event: ChaosEvent.None, seed: 0x5eed };
const seedOf = (id: string): number => MOUNTAINS.find((m) => m.id === id)!.seed;

/** The mid pilot's ride (the lab's, with a lantern spent now and then), with the mechanic's config: the last hash. */
function ride(seed: number, mech?: MechConfig): { hash: number; score: number; tick: number; stats: unknown } {
  const sim = new Sim(mech ? { seed, chaos: ROLL, sled: 0, mech } : { seed, chaos: ROLL, sled: 0 });
  const pilot = classic('mid', sim, 1234, { gateX, pathX, machineZ });
  let k = 0;
  while (!sim.s.crashed && !sim.finished && sim.tick < 300 * 60) {
    const o = pilot();
    sim.step((o.steer | 0) | (o.action ? 16 : 0) | (++k % 900 === 0 ? 64 : 0));
    // (A ghost's gift now and then, as the lab's watch would give one.)
    if (mech?.kind === 'gifts' && k % 1200 === 0) sim.gift();
  }
  return { hash: sim.hash(), score: sim.score, tick: sim.tick, stats: sim.mx ? JSON.stringify(sim.mx.stats) : null };
}

describe('round 11 lab mechanics (behind SimConfig.mech)', () => {
  it('a config naming no candidate and paying no combo rides as no config does', () => {
    const a = ride(seedOf('pinecrest'));
    const b = ride(seedOf('pinecrest'), {});
    expect(b.hash).toBe(a.hash);
    expect(b.score).toBe(a.score);
    expect(b.tick).toBe(a.tick);
  }, 60_000);

  for (const mech of [{ kind: 'moths' }, { kind: 'risk' }, { kind: 'gifts' }, { comboPays: 1 }] as MechConfig[]) {
    it(`${JSON.stringify(mech)}: the same ride twice is the same ride, and it does something`, () => {
      const seed = seedOf('frostfang');
      const a = ride(seed, mech);
      const b = ride(seed, mech);
      expect(b).toEqual(a);
      // (A lamplit line off the safe line is never met by a pilot who rides the line: then the ride is round 10's.)
      if (mech.kind === 'risk' && JSON.parse(a.stats as string).riskLamps === 0) expect(a.hash).toBe(ride(seed).hash);
      else expect(a.hash).not.toBe(ride(seed).hash);
    }, 60_000);
  }

  it('the moths and the lamplit lines are pure in the course, and leave it as it was', () => {
    const seed = seedOf('sakura');
    const before = digest(courseFacts(seed));
    const fresh = new Course(seed);
    const rows = mothRows(fresh);
    const lines = riskLines(fresh);
    expect(JSON.stringify(rows)).toBe(JSON.stringify(mothRows(courseFor(seed))));
    expect(JSON.stringify(lines)).toBe(JSON.stringify(riskLines(courseFor(seed))));
    expect(rows.length).toBeGreaterThan(0);
    expect(digest(courseFacts(seed))).toBe(before);
  }, 60_000);

  it('every mountain stands moth rows, each with a moth on the line', () => {
    for (const m of MOUNTAINS) {
      const rows = mothRows(courseFor(m.seed));
      expect(rows.length, m.id).toBeGreaterThanOrEqual(3);
      for (const r of rows) expect(r.moths.some((q) => q.lane === 0), m.id).toBe(true);
    }
  });

  it("a moth's power is the same for the same course, roll, row, lane and standing, and the back draws more gusts", () => {
    const count = (stand: number): number[] => {
      const n = [0, 0, 0, 0];
      for (let row = 0; row < 400; row++) n[mothPower(seedOf('ember'), 77, row, row % 3 - 1, stand)]++;
      return n;
    };
    expect(mothPower(1, 2, 3, 0, 1)).toBe(mothPower(1, 2, 3, 0, 1));
    const front = count(0);
    const back = count(2);
    expect(front[POWER_GUST] + front[POWER_CLOAK] + front[POWER_LURE]).toBe(400);
    expect(back[POWER_GUST]).toBeGreaterThan(front[POWER_GUST]);
    expect(front[POWER_LURE]).toBeGreaterThan(back[POWER_LURE]);
  });

  it('a ghost gives once, passed close, and never to a rider not clean', () => {
    const w = new GiftWatch(1);
    const ghost = { x: 0, z: 100, riding: true };
    expect(w.step({ x: 0.5, z: 99, riding: true, clean: true }, [ghost])).toEqual([]);
    expect(w.step({ x: 0.5, z: 101, riding: true, clean: true }, [ghost])).toEqual([0]);
    expect(w.step({ x: 0.5, z: 99, riding: true, clean: true }, [ghost])).toEqual([]);
    expect(w.step({ x: 0.5, z: 101, riding: true, clean: true }, [ghost])).toEqual([]);
    const u = new GiftWatch(1);
    u.step({ x: 0.5, z: 99, riding: true, clean: false }, [ghost]);
    expect(u.step({ x: 0.5, z: 101, riding: true, clean: false }, [ghost])).toEqual([]);
    const far = new GiftWatch(1);
    far.step({ x: 3, z: 99, riding: true, clean: true }, [ghost]);
    expect(far.step({ x: 3, z: 101, riding: true, clean: true }, [ghost])).toEqual([]);
  });
});
