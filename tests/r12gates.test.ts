import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { FIRST_GATE_Z, START_GATE_Z } from '../src/sim/charms';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { Sim, type SimConfig } from '../src/sim/sim';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454): the first charm gate's place, inside the window. Run 1 keeps 110 m;
// from run 2 the named mountains' first gates stand where the field has spread (charms.ts FIRST_GATE_Z). Gablefall, the
// Old Run, a Daily and a Cup keep 110 m in wave A. A run without the window keeps 110 m everywhere.

const POOL = (1 << 24) - 1;
const cfg = (seed: number, win: boolean, firstRun = false): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, ...(firstRun ? { firstRun: true } : {}), ...(win ? { mech: { lines: true }, window: true } : {}) });
const WANT: Record<string, number> = { pinecrest: 500, frostfang: 500, ember: 500, sakura: 500, lanternfall: 650, gullhaven: 450, gablefall: 110, oldrun: 110 };

describe("round 12: the first charm gate's place", () => {
  it('from run 2 inside the window, each mountain has its own; run 1 and every run without the window 110 m', () => {
    for (const m of MOUNTAINS) {
      expect(new Sim(cfg(m.seed, true)).charmGates[0].z, m.id).toBe(WANT[m.id]);
      expect(new Sim(cfg(m.seed, true, true)).charmGates[0].z, m.id).toBe(START_GATE_Z);
      expect(new Sim(cfg(m.seed, false)).charmGates[0].z, m.id).toBe(START_GATE_Z);
    }
    expect(START_GATE_Z).toBe(110);
    expect(Object.keys(FIRST_GATE_Z).sort()).toEqual(['ember', 'frostfang', 'gullhaven', 'lanternfall', 'pinecrest', 'sakura']);
  });

  it("a Daily's first gate stays at 110 m in wave A", () => {
    const seed = dailySeed('2026-12-09');
    expect(new Sim(cfg(seed, true)).charmGates[0].z).toBe(START_GATE_Z);
  });

  it('the place is the run\'s: the course every run of the seed shares keeps 110 m, and the later gates stay', () => {
    const m = MOUNTAINS[0];
    const moved = new Sim(cfg(m.seed, true));
    const plain = new Sim(cfg(m.seed, false));
    expect(courseFor(m.seed).charmGateZs[0]).toBe(START_GATE_Z);
    expect(moved.charmGates.slice(1).map((g) => g.z)).toEqual(plain.charmGates.slice(1).map((g) => g.z));
    expect(moved.charmGates[0].x).toBe(courseFor(m.seed).safeX(500));
  });

  it('the lamplit lines stand clear of the first gate where the run has it (mech.ts busyOf)', () => {
    for (const m of MOUNTAINS) {
      const sim = new Sim(cfg(m.seed, true));
      const z = sim.charmGates[0].z;
      for (const line of sim.mx!.lines) for (const l of line.lamps) expect(l.z < z - 45 || l.z > z + 10, `${m.id} lamp at ${l.z}`).toBe(true);
    }
  });

  it('a gate at its new place deals its offers and is ridden through, as at 110 m', () => {
    const m = MOUNTAINS[0];
    const sim = new Sim(cfg(m.seed, true));
    const bot = new Bot(sim, { skill: 0.6, seed: 5, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
    let picked = false;
    while (!sim.s.crashed && sim.s.z < 560 && sim.tick < 60 * 60) {
      sim.step(bot.input());
      bot.observe();
      for (const e of sim.events) if (e.type === 'charm' && e.gate === 0) picked = true;
    }
    expect(sim.charmGates[0].offers.some((o) => o >= 0)).toBe(true);
    expect(picked || sim.charmGates[0].lane >= 0).toBe(true);
  });
});
