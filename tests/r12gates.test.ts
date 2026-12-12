import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { FIRST_GATE_Z, START_GATE_Z } from '../src/sim/charms';
import { rollChaos } from '../src/sim/chaos';
import { CHUNK_LEN, courseFor } from '../src/sim/course';
import { rollForVariant } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { Sim, type SimConfig } from '../src/sim/sim';
import { trialConfig, trialFor, trialMountain } from '../src/game/trial';
import { HOLD_GATE_M, holdGateZ } from '../src/game/voice';
import { APPROACH, FLIGHT, type Flown, PAST, PIECE_GAP, RIDES, SPAN, airOf, approachFor, flightShare, gateRides, groundAt, speedAt } from '../scripts/r12/gateground';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454): the first charm gate's place, inside the window. From run 2 a named
// mountain's first gate may stand where the field has spread, on fair ground (charms.ts FIRST_GATE_Z); in wave A no
// mountain had such a place. Wave B (f3, notes/r12-f3.md "The first gate's place"): none either. Lanternfall's 575 m
// passes the main lane's reading of the throws (no more of the rides thrown over its approach than over 110 m's), the
// field's spread and the sight line over the snow, but the game draws the Cloud Sea's sheet over its arches, so it waits
// on their draw order; its evidence is held here on the place set by hand (HELD), as the lab's `s0-odds.ts --gate` sets
// one. A run without the window keeps 110 m always, and so does run 1.

const POOL = (1 << 24) - 1;
const cfg = (seed: number, win: boolean, firstRun = false): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, ...(firstRun ? { firstRun: true } : {}), ...(win ? { mech: { lines: true }, window: true } : {}) });
// (The critics' pass moved four onto fair ground, and Pinecrest and Gullhaven went back to 110 m. The recheck held each
// place to two seconds' approach at speed with no throw anywhere over it, and none stood: notes/r12-f2.md "The first
// gate's place, on fair ground".)
/** A place set by hand for the machinery's tests (Lanternfall at 540 m, the critics' pass's place), the table's put
 *  back after. */
const LAB = { id: 'lanternfall', z: 540 };
const MOVED = MOUNTAINS.find((m) => m.id === LAB.id)!;
/** Run fn with FIRST_GATE_Z[id] set to z (undefined: no place), the table as it was after. */
function placed<T>(id: string, z: number | undefined, fn: () => T): T {
  const places = FIRST_GATE_Z as Record<string, number>;
  const was = places[id];
  if (z === undefined) delete places[id];
  else places[id] = z;
  try {
    return fn();
  } finally {
    if (was === undefined) delete places[id];
    else places[id] = was;
  }
}
const withPlace = <T>(fn: () => T): T => placed(LAB.id, LAB.z, fn);
/** The places held to the rule here: the table's, and Lanternfall's 575 m, which passes it and waits on the arches'
 *  draw order (charms.ts FIRST_GATE_Z). */
const HELD: Record<string, number> = { lanternfall: 575, ...FIRST_GATE_Z };

describe("round 12: the first charm gate's place", () => {
  it('in wave B every run keeps 110 m: from run 2 inside the window too, and run 1 and every run without it', () => {
    expect(FIRST_GATE_Z).toEqual({});
    for (const m of MOUNTAINS) {
      expect(new Sim(cfg(m.seed, true)).charmGates[0].z, m.id).toBe(START_GATE_Z);
      expect(new Sim(cfg(m.seed, true, true)).charmGates[0].z, m.id).toBe(START_GATE_Z);
      expect(new Sim(cfg(m.seed, false)).charmGates[0].z, m.id).toBe(START_GATE_Z);
    }
    expect(START_GATE_Z).toBe(110);
  });

  it("with Lanternfall's gate at 575 m its run 2 would start as any other (q1's far-gate path, nothing held); today every run 2 is held at 110 m", () => {
    placed('lanternfall', HELD.lanternfall, () => expect(holdGateZ(new Sim(cfg(MOVED.seed, true)))).toBe(-1));
    expect(HELD.lanternfall).toBeGreaterThan(HOLD_GATE_M);
    expect(holdGateZ(new Sim(cfg(MOVED.seed, true, true)))).toBe(START_GATE_Z);
    for (const m of MOUNTAINS) expect(holdGateZ(new Sim(cfg(m.seed, true))), m.id).toBe(START_GATE_Z);
  });

  it('a place, once set, is taken from run 2 inside the window only: run 1 and a run without the window keep 110 m', () => {
    withPlace(() => {
      expect(new Sim(cfg(MOVED.seed, true)).charmGates[0].z).toBe(LAB.z);
      expect(new Sim(cfg(MOVED.seed, true, true)).charmGates[0].z).toBe(START_GATE_Z);
      expect(new Sim(cfg(MOVED.seed, false)).charmGates[0].z).toBe(START_GATE_Z);
    });
    expect(new Sim(cfg(MOVED.seed, true)).charmGates[0].z).toBe(START_GATE_Z);
  });

  it("a Daily's first gate stays at 110 m", () => {
    const seed = dailySeed('2026-12-09');
    expect(new Sim(cfg(seed, true)).charmGates[0].z).toBe(START_GATE_Z);
  });

  it('the place is the run\'s: the course every run of the seed shares keeps 110 m, and the later gates stay', () => {
    withPlace(() => {
      const moved = new Sim(cfg(MOVED.seed, true));
      const plain = new Sim(cfg(MOVED.seed, false));
      expect(moved.charmGates[0].z).toBe(LAB.z);
      expect(courseFor(MOVED.seed).charmGateZs[0]).toBe(START_GATE_Z);
      expect(moved.charmGates.slice(1).map((g) => g.z)).toEqual(plain.charmGates.slice(1).map((g) => g.z));
      expect(moved.charmGates[0].x).toBe(courseFor(MOVED.seed).safeX(LAB.z));
    });
  });

  it('the lamplit lines stand clear of the first gate where the run has it (mech.ts busyOf)', () => {
    const clear = (m: (typeof MOUNTAINS)[number]): void => {
      const sim = new Sim(cfg(m.seed, true));
      const z = sim.charmGates[0].z;
      for (const line of sim.mx!.lines) for (const l of line.lamps) expect(l.z < z - 45 || l.z > z + 10, `${m.id} lamp at ${l.z}`).toBe(true);
    };
    for (const m of MOUNTAINS) clear(m);
    withPlace(() => clear(MOVED));
  });

  it('a gate at a place set by hand deals its offers and is ridden through, as at 110 m', () => {
    withPlace(() => {
      const sim = new Sim(cfg(MOVED.seed, true));
      const bot = new Bot(sim, { skill: 0.6, seed: 5, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
      let picked = false;
      while (!sim.s.crashed && sim.s.z < LAB.z + 60 && sim.tick < 60 * 60) {
        sim.step(bot.input());
        bot.observe();
        for (const e of sim.events) if (e.type === 'charm' && e.gate === 0) picked = true;
      }
      expect(sim.charmGates[0].z).toBe(LAB.z);
      expect(sim.charmGates[0].offers.some((o) => o >= 0)).toBe(true);
      expect(picked || sim.charmGates[0].lane >= 0).toBe(true);
    });
  });
});

describe("round 12: the moved first gate's ground (the critics' n1 and n3; the recheck's n1, n3, n17 and n33)", () => {
  // The course's own gates stand on ground the course keeps for them: 110 m inside the start's clear zone, the rest on a
  // stage line's threshold (tests/charmgates.test.ts). The window moves the first one onto ordinary course, which keeps
  // nothing clear for it, so its place is held here to fair ground (scripts/r12/gateground.ts). Its approach is two
  // seconds at the fastest the bots meet the place, Comet Night and the Comet Bob among them, and from there to the
  // arches' depth past it: within the three arches' span of the safe line nothing standing (a log read along its whole
  // length), no kicker, mogul, vent, rail, drop (a ledge, a lip and its landing) or gully, no ice on a lane, wide enough
  // for three arches as a threshold is, no set piece or legend within 30 m, and no flight of FLIGHT ticks or more that
  // the ground made, nor a crash out of a flight, anywhere over it. The course is the seed's alone: the roll (mood, event,
  // variant, legend) moves nothing on the ground, and a mirrored run is the same course read the other way.
  const ROLLS = Array.from({ length: 16 }, (_, k) => rollChaos((0x9e3779b9 * (k + 1)) >>> 0, k + 1));
  const mountain = (id: string) => MOUNTAINS.find((q) => q.id === id)!;
  /** Each moved place's rides, the scan's (gateground.ts gateRides) on each of its RIDES, 60 m past the arches' depth:
   *  far enough that a flight begun inside it is read to 0.75 s at any speed a ride meets there. */
  const seen = new Map<string, Flown[]>();
  const rides = (id: string): Flown[] => {
    let r = seen.get(id);
    if (!r) {
      r = placed(id, HELD[id], () => gateRides(mountain(id).seed, HELD[id] + PAST + 60));
      seen.set(id, r);
    }
    return r;
  };
  const approachOf = (id: string): number => approachFor(speedAt(rides(id), HELD[id]));

  it('every roll and every Trial sets the gate where the table says, and the ground over its approach at speed is fair (HELD: the table and 575 m)', () => {
    const bad: string[] = [];
    for (const [id, want] of Object.entries(HELD)) placed(id, want, () => {
      const course = courseFor(mountain(id).seed);
      const a = approachOf(id);
      expect(a, id).toBeGreaterThan(APPROACH);
      const near = (z0: number, z1: number): boolean => z1 + PIECE_GAP > want - a && z0 - PIECE_GAP < want + PAST;
      for (const [k, chaos] of ROLLS.entries()) {
        for (const v of [0, 1, 2]) {
          const sim = new Sim({ seed: mountain(id).seed, chaos: rollForVariant(course, chaos, v), sled: 0, charmPool: POOL, mech: { lines: true }, window: true });
          if (sim.charmGates[0].z !== want) bad.push(`${id} roll ${k} variant ${v}: gate at ${sim.charmGates[0].z}`);
          // (The roll's own: its variants' set pieces and its legend, wherever they stand on this roll.)
          for (const p of sim.plays) if (near(p.z0, p.z1)) bad.push(`${id} roll ${k} variant ${v}: set piece ${p.key} ${p.z0}`);
          if (sim.legend && near(sim.legend.z0, sim.legend.z1)) bad.push(`${id} roll ${k}: legend ${sim.legend.key}`);
        }
      }
      for (const why of groundAt(course, want, a)) bad.push(`${id} ${want} m, from ${a} m above: ${why}`);
      // A Trial rides its mountain's own seed (trial.ts trialConfig) with a roll of its own, mirrored or not: the mirror
      // is the picture's and the steering's, never the sim's (modes.ts).
      for (let w = 1; w <= 52; w++) {
        const t = trialFor(`2027-W${String(w).padStart(2, '0')}`);
        if (trialMountain(t).id !== id) continue;
        const sim = new Sim(trialConfig(t, 0, true));
        if (sim.charmGates[0].z !== want) bad.push(`Trial 2027-W${w} on ${id}: gate at ${sim.charmGates[0].z}`);
      }
    });
    // (And with the table as it stands, every Trial's gate where the table has it: 110 m on all eight today.)
    for (let w = 1; w <= 52; w++) {
      const t = trialFor(`2027-W${String(w).padStart(2, '0')}`);
      const want = FIRST_GATE_Z[trialMountain(t).id] ?? START_GATE_Z;
      const sim = new Sim(trialConfig(t, 0, true));
      if (sim.charmGates[0].z !== want) bad.push(`Trial 2027-W${w} on ${trialMountain(t).id}: gate at ${sim.charmGates[0].z}`);
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('a place set by hand is taken on every roll, variant and Trial of its mountain', () => {
    const bad: string[] = [];
    let trials = 0;
    withPlace(() => {
      const course = courseFor(MOVED.seed);
      for (const [k, chaos] of ROLLS.entries()) {
        for (const v of [0, 1, 2]) {
          const sim = new Sim({ seed: MOVED.seed, chaos: rollForVariant(course, chaos, v), sled: 0, charmPool: POOL, mech: { lines: true }, window: true });
          if (sim.charmGates[0].z !== LAB.z) bad.push(`roll ${k} variant ${v}: gate at ${sim.charmGates[0].z}`);
        }
      }
      for (let w = 1; w <= 52; w++) {
        const t = trialFor(`2027-W${String(w).padStart(2, '0')}`);
        if (trialMountain(t).id !== LAB.id) continue;
        trials++;
        const sim = new Sim(trialConfig(t, 0, true));
        if (sim.charmGates[0].z !== LAB.z) bad.push(`Trial 2027-W${w}: gate at ${sim.charmGates[0].z}`);
      }
    });
    expect(trials).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  }, 60_000);

  it("the check sees what stood under the old places: the leap's landing, the gully, the ice, the pillars, a lantern, a log's near end", () => {
    const at = (id: string, z: number, approach = APPROACH): string => groundAt(courseFor(mountain(id).seed), z, approach).join('; ');
    expect(at('lanternfall', 650)).toMatch(/drop/);
    expect(at('gullhaven', 450)).toMatch(/gully/);
    expect(at('frostfang', 500)).toMatch(/iceblock/);
    // (The first critics' places, from two seconds above at the speeds the scan measured there: 46, 47 and 46 m/s.)
    expect(at('frostfang', 575, 93)).toMatch(/iceblock/);
    expect(at('sakura', 620, 95)).toMatch(/pillar/);
    expect(at('lanternfall', 540, 93)).toMatch(/lantern/);
    // A log is a capsule, read along its length: a log with one end outside the arches' span and the other inside it
    // stands in an outer arch (Ember's at 223 m lies from 9.0 to 5.4 m left of the line).
    const ember = courseFor(mountain('ember').seed);
    const logs = Array.from({ length: Math.ceil(400 / CHUNK_LEN) }, (_, i) => ember.chunk(i).obstacles)
      .flat()
      .filter((o) => o.kind === 'log' && Math.abs(o.x - ember.safeX(o.z)) >= SPAN + o.r && Math.abs(o.x2 - ember.safeX(o.z2)) < SPAN + o.r);
    expect(logs.length).toBeGreaterThan(0);
    for (const o of logs) expect(groundAt(ember, Math.round(o.z) + 10, 30).join('; ')).toMatch(/log at/);
  });

  it("Lanternfall's 575 m (HELD) is thrown over by one ride of 96 (Comet Night on the Comet Bob, 463 to 490 m): it fails f2's rule as written, and 590 m, its approach reaching the leap's lip, throws most", () => {
    const r = rides('lanternfall');
    const a = approachOf('lanternfall');
    expect(groundAt(courseFor(mountain('lanternfall').seed), 575, a)).toEqual([]);
    const thrown = r.filter((f) => Math.max(...f.thrown.subarray(575 - a, 575 + PAST + 1)) >= FLIGHT);
    expect(thrown.length).toBe(1);
    // (And past the arches the leap's lip at 605 m throws most rides: 590 m, its approach reaching the lip, fails.)
    expect(flightShare(r, 590 - approachFor(speedAt(r, 590)), 590 + PAST, FLIGHT)).toBeGreaterThan(0.5);
  }, 60_000);

  it("the check sees a throw over the approach, not only over the line: Ember's 880 m, landed on just above the arches", () => {
    const r = airOf(mountain('ember').seed, 900, { rides: [RIDES[0]] });
    const a = approachFor(speedAt(r, 880));
    expect(flightShare(r, 880 - a, 880 + PAST, FLIGHT)).toBeGreaterThan(0.5);
    // (Over the line itself and 10 m above it, the first check's reach, no ride was in a throw.)
    expect(flightShare(r, 870, 885, FLIGHT)).toBe(0);
  }, 60_000);

  /** The rides thrown over a place's approach (a flight the ground made of FLIGHT ticks or more, or a crash out of one),
   *  of rides ridden with the first gate where FIRST_GATE_Z has it then. */
  const thrownOver = (r: Flown[], z: number, a: number): number => r.filter((f) => Math.max(...f.thrown.subarray(z - a, z + PAST + 1)) >= FLIGHT).length;

  it("a moved gate throws no more of the rides over its approach, ridden with the gate there, than 110 m throws over its own with the gate at 110 m (wave B's reading, the main lane's; a pop is the rider's own)", () => {
    for (const [id, want] of Object.entries(HELD)) {
      const r = rides(id);
      expect(r.length, id).toBe(2 * RIDES.length * 4 * 3);
      for (const f of r) expect(f.reach, `${id}: a ride stopped at ${f.reach} m`).toBeGreaterThanOrEqual(want + PAST);
      const moved = thrownOver(r, want, approachOf(id));
      const today = placed(id, undefined, () => {
        const r0 = gateRides(mountain(id).seed, START_GATE_Z + PAST + 60);
        return thrownOver(r0, START_GATE_Z, approachFor(speedAt(r0, START_GATE_Z)));
      });
      expect(moved, `${id}: ${moved} thrown over ${want} m's approach, ${today} over 110 m's`).toBeLessThanOrEqual(today);
      // (Lanternfall: 1 to 22, the figures in notes/r12-f3.md.)
      if (id === 'lanternfall') expect([moved, today]).toEqual([1, 22]);
    }
  }, 120_000);

  it("Sakura keeps 110 m: clear at 455 m at the speed riders meet it with the gate at 110 m, but with the gate there they meet it faster, its two seconds' approach reaches back into the kicker that starts at 352 m, and Comet Night's riders going for the arches are thrown over them, more than 110 m throws", () => {
    const seed = mountain('sakura').seed;
    const course = courseFor(seed);
    const r0 = placed('sakura', undefined, () => gateRides(seed, 455 + PAST + 60));
    const today = thrownOver(r0, START_GATE_Z, approachFor(speedAt(r0, START_GATE_Z)));
    expect(groundAt(course, 455, approachFor(speedAt(r0, 455)))).toEqual([]);
    placed('sakura', 455, () => {
      const r = gateRides(seed, 455 + PAST + 60);
      const a = approachFor(speedAt(r, 455));
      expect(groundAt(course, 455, a).join('; ')).toMatch(/kicker at 352/);
      expect(thrownOver(r, 455, a)).toBeGreaterThan(today);
    });
  }, 120_000);
});
