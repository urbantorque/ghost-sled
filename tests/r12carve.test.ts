import { describe, expect, it } from 'vitest';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { FEEL_NAMES, FEEL_SWITCHES, FEEL_TUNE, WINDOW_FEEL, type FeelConfig } from '../src/sim/feel';
import { feelSwitches } from '../src/game/feeldev';
import { InputRecorder, packInput } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, replayRecord } from '../src/sim/replay';
import { Sim, type SimConfig } from '../src/sim/sim';

// Round 12, f2 (notes/r12-f2.md): the carve's candidate, carvePay (feel.ts), built the way F0 built its candidates: off,
// named by no record, turned on only by the lab and the dev feel build. A carve held 1.1 s pays a little speed into the
// boost pool and again each second held; today a carve pays style and no speed.

const roll = { mood: Mood.None, event: ChaosEvent.None, seed: 0x1234 };
const pine = MOUNTAINS[0];

/** Pinecrest from the start: straight for 4 s to build speed, then the steer held hard one way 2.5 s (a carve), then on. */
function carveRun(feel?: FeelConfig): { pool: number[]; carves: number; rec: RunRecord; hash: number } {
  const cfg: SimConfig = { seed: pine.seed, chaos: roll, sled: 0, ...(feel ? { feel } : {}) };
  const sim = new Sim(cfg);
  const r = new InputRecorder();
  const pool: number[] = [];
  let carves = 0;
  for (let t = 0; t < 60 * 8; t++) {
    const b = t >= 240 && t < 390 ? packInput(7, false, false) : packInput(4, false, false);
    r.push(b);
    const before = sim.s.boostPool;
    sim.step(b);
    if (sim.s.boostPool > before + 1e-9) pool.push(t);
    for (const e of sim.events) if (e.type === 'style' && e.kind === 'carve') carves++;
  }
  const rec: RunRecord = { seed: cfg.seed, chaos: cfg.chaos, sled: cfg.sled, inputs: r.encode(), ticks: r.tickCount, score: sim.score, distance: sim.distance, name: 'Lab' };
  return { pool, carves, rec, hash: sim.hash() };
}

describe("round 12: the carve's candidate", () => {
  it('is off: in no config the game makes, not in the window, not among F0\'s seven', () => {
    expect(FEEL_SWITCHES).toContain('carvePay');
    expect(FEEL_NAMES as readonly string[]).not.toContain('carvePay');
    expect(WINDOW_FEEL).toEqual({});
    expect(FEEL_TUNE.carveBoost).toBe(2);
  });

  it('a carve held pays speed into the pool with it on, and nothing without', () => {
    const off = carveRun();
    const on = carveRun({ carvePay: true });
    expect(off.carves).toBeGreaterThan(0);
    expect(on.carves).toBe(off.carves);
    expect(on.pool.length).toBeGreaterThan(off.pool.length);
    expect(on.hash).not.toBe(off.hash);
    // (The same run twice, and its own record replayed with the switch it rode, end on one hash.)
    expect(carveRun({ carvePay: true }).hash).toBe(on.hash);
    expect(replayRecord({ ...on.rec, feel: { carvePay: true } }).hash()).toBe(on.hash);
  });

  it('the dev feel build names it as it names F0\'s switches', () => {
    expect(feelSwitches('carvePay').sim).toEqual({ carvePay: true });
  });
});
