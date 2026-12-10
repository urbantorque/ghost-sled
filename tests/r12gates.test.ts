import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { FIRST_GATE_Z, START_GATE_Z } from '../src/sim/charms';
import { rollChaos } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { rollForVariant } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { Sim, type SimConfig } from '../src/sim/sim';
import { trialConfig, trialFor, trialMountain } from '../src/game/trial';
import { APPROACH, FLIGHT, PAST, PIECE_GAP, THROWN_VY, groundAt } from '../scripts/r12/gateground';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454): the first charm gate's place, inside the window. Run 1 keeps 110 m;
// from run 2 four named mountains' first gates stand where the field has spread, on fair ground (charms.ts FIRST_GATE_Z).
// Pinecrest, Gullhaven, Gablefall, the Old Run, a Daily and a Cup keep 110 m in wave A. A run without the window keeps
// 110 m everywhere.

const POOL = (1 << 24) - 1;
const cfg = (seed: number, win: boolean, firstRun = false): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, ...(firstRun ? { firstRun: true } : {}), ...(win ? { mech: { lines: true }, window: true } : {}) });
/** The first mountain whose gate moves. */
const MOVED = MOUNTAINS.find((m) => m.id in FIRST_GATE_Z)!;
// (The critics' pass moved them onto fair ground: notes/r12-f2.md "The first gate's place, on fair ground". Pinecrest and
// Gullhaven went back to 110 m.)
const WANT: Record<string, number> = { pinecrest: 110, frostfang: 575, ember: 880, sakura: 620, lanternfall: 540, gullhaven: 110, gablefall: 110, oldrun: 110 };

describe("round 12: the first charm gate's place", () => {
  it('from run 2 inside the window, each mountain has its own; run 1 and every run without the window 110 m', () => {
    for (const m of MOUNTAINS) {
      expect(new Sim(cfg(m.seed, true)).charmGates[0].z, m.id).toBe(WANT[m.id]);
      expect(new Sim(cfg(m.seed, true, true)).charmGates[0].z, m.id).toBe(START_GATE_Z);
      expect(new Sim(cfg(m.seed, false)).charmGates[0].z, m.id).toBe(START_GATE_Z);
    }
    expect(START_GATE_Z).toBe(110);
    expect(Object.keys(FIRST_GATE_Z).sort()).toEqual(['ember', 'frostfang', 'lanternfall', 'sakura']);
  });

  it("a Daily's first gate stays at 110 m in wave A", () => {
    const seed = dailySeed('2026-12-09');
    expect(new Sim(cfg(seed, true)).charmGates[0].z).toBe(START_GATE_Z);
  });

  it('the place is the run\'s: the course every run of the seed shares keeps 110 m, and the later gates stay', () => {
    const m = MOVED;
    const moved = new Sim(cfg(m.seed, true));
    const plain = new Sim(cfg(m.seed, false));
    expect(courseFor(m.seed).charmGateZs[0]).toBe(START_GATE_Z);
    expect(moved.charmGates.slice(1).map((g) => g.z)).toEqual(plain.charmGates.slice(1).map((g) => g.z));
    expect(moved.charmGates[0].x).toBe(courseFor(m.seed).safeX(FIRST_GATE_Z[m.id]));
  });

  it('the lamplit lines stand clear of the first gate where the run has it (mech.ts busyOf)', () => {
    for (const m of MOUNTAINS) {
      const sim = new Sim(cfg(m.seed, true));
      const z = sim.charmGates[0].z;
      for (const line of sim.mx!.lines) for (const l of line.lamps) expect(l.z < z - 45 || l.z > z + 10, `${m.id} lamp at ${l.z}`).toBe(true);
    }
  });

  it('a gate at its new place deals its offers and is ridden through, as at 110 m', () => {
    const m = MOVED;
    const sim = new Sim(cfg(m.seed, true));
    const bot = new Bot(sim, { skill: 0.6, seed: 5, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
    let picked = false;
    while (!sim.s.crashed && sim.s.z < FIRST_GATE_Z[m.id] + 60 && sim.tick < 60 * 60) {
      sim.step(bot.input());
      bot.observe();
      for (const e of sim.events) if (e.type === 'charm' && e.gate === 0) picked = true;
    }
    expect(sim.charmGates[0].offers.some((o) => o >= 0)).toBe(true);
    expect(picked || sim.charmGates[0].lane >= 0).toBe(true);
  });
});

describe("round 12: the moved first gate's ground (the critics' n1 and n3)", () => {
  // The course's own gates stand on ground the course keeps for them: 110 m inside the start's clear zone, the rest on a
  // stage line's threshold (tests/charmgates.test.ts). The window moves the first one onto ordinary course, which keeps
  // nothing clear for it, so its place is held here to the same ground: within the three arches' span of the safe line
  // and from two seconds above it to the arches' depth past it, nothing standing, no kicker, mogul, vent, rail, drop
  // (a ledge, a lip and its landing) or gully, no ice on a lane, wide enough for three arches as a threshold is, and no
  // set piece or legend within 30 m (scripts/r12/gateground.ts groundAt). The course is the seed's alone: the roll
  // (mood, event, variant, legend) moves nothing on the ground, and a mirrored run is the same course read the other way.
  const ROLLS = Array.from({ length: 16 }, (_, k) => rollChaos((0x9e3779b9 * (k + 1)) >>> 0, k + 1));

  it('every roll and every Trial sets the gate where FIRST_GATE_Z says, and the ground there is fair', () => {
    const bad: string[] = [];
    const near = (z0: number, z1: number, want: number): boolean => z1 + PIECE_GAP > want - APPROACH && z0 - PIECE_GAP < want + PAST;
    for (const [id, want] of Object.entries(FIRST_GATE_Z)) {
      const m = MOUNTAINS.find((q) => q.id === id)!;
      const course = courseFor(m.seed);
      for (const [k, chaos] of ROLLS.entries()) {
        for (const v of [0, 1, 2]) {
          const sim = new Sim({ seed: m.seed, chaos: rollForVariant(course, chaos, v), sled: 0, charmPool: POOL, mech: { lines: true }, window: true });
          if (sim.charmGates[0].z !== want) bad.push(`${id} roll ${k} variant ${v}: gate at ${sim.charmGates[0].z}`);
          // (The roll's own: its variants' set pieces and its legend, wherever they stand on this roll.)
          for (const p of sim.plays) if (near(p.z0, p.z1, want)) bad.push(`${id} roll ${k} variant ${v}: set piece ${p.key} ${p.z0}`);
          if (sim.legend && near(sim.legend.z0, sim.legend.z1, want)) bad.push(`${id} roll ${k}: legend ${sim.legend.key}`);
        }
      }
      for (const why of groundAt(course, want)) bad.push(`${id} ${want} m: ${why}`);
    }
    // A Trial rides its mountain's own seed (trial.ts trialConfig) with a roll of its own, mirrored or not: the mirror is
    // the picture's and the steering's, never the sim's (modes.ts).
    for (let w = 1; w <= 52; w++) {
      const t = trialFor(`2027-W${String(w).padStart(2, '0')}`);
      const want = FIRST_GATE_Z[trialMountain(t).id];
      if (want === undefined) continue;
      const sim = new Sim(trialConfig(t, 0, true));
      if (sim.charmGates[0].z !== want) bad.push(`Trial 2027-W${w} on ${trialMountain(t).id}: gate at ${sim.charmGates[0].z}`);
    }
    expect(bad).toEqual([]);
  });

  it("the check sees what stood under the old places: the leap's landing, the gully, the ice under the arches", () => {
    const at = (id: string, z: number): string => groundAt(courseFor(MOUNTAINS.find((q) => q.id === id)!.seed), z).join('; ');
    expect(at('lanternfall', 650)).toMatch(/drop/);
    expect(at('gullhaven', 450)).toMatch(/gully/);
    expect(at('frostfang', 500)).toMatch(/iceblock/);
  });

  it('no bot is thrown over one by the ground: the arch is chosen, not flown over (a pop is the rider\'s own)', () => {
    for (const [id, want] of Object.entries(FIRST_GATE_Z)) {
      const m = MOUNTAINS.find((q) => q.id === id)!;
      for (const [skill, k] of [[0.3, 1], [0.45, 4], [0.6, 2], [0.9, 3]] as const) {
        const sim = new Sim({ seed: m.seed, chaos: ROLLS[k], sled: 0, charmPool: POOL, mech: { lines: true }, window: true });
        const bot = new Bot(sim, { skill, seed: (m.seed ^ k) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
        let up = -1;
        let vy0 = 0;
        let crossed = -1;
        let thrown = 0;
        while (!sim.s.crashed && sim.tick < 60 * 90) {
          sim.step(bot.input());
          bot.observe();
          if (!sim.s.grounded && up < 0) {
            up = sim.tick;
            vy0 = sim.s.vy;
          }
          if (crossed < 0 && sim.s.z >= want) crossed = sim.tick;
          if (sim.s.grounded) {
            if (crossed >= 0) {
              thrown = up >= 0 && up <= crossed && vy0 < THROWN_VY ? sim.tick - up : 0;
              break;
            }
            up = -1;
          }
        }
        expect(crossed, `${id} at ${skill}`).toBeGreaterThan(0);
        expect(thrown, `${id} at ${skill}: thrown ${thrown} ticks over the gate`).toBeLessThan(FLIGHT);
      }
    }
  }, 60_000);
});
