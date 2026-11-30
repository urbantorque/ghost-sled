// Round 11, mech1: how hard the bumps are that meet a lamplit line under way (a lamp taken, the line not yet lit or
// out): each bump's blow square to the thing hit (vn, m/s), for the brush rule (mech.ts MECH_TUNE.brush). Read only.
//   npx tsx scripts/r11/mech-knocks.ts [--seeds 4]
import { MOUNTAINS } from '../../src/sim/mountains';
import { packInput } from '../../src/sim/input';
import { Sim, TRACK_BANK, TRACK_DAMP, wallYaw } from '../../src/sim/sim';
import { gateX, machineZ, pathX } from '../../src/sim/moments';
import { classic, spenderFor, trickster } from '../playtest/labpilots';
import { POOL, mechHands, mechSpend, pct, rollOf, seedOf } from './mechlib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const SEEDS = +(argv[argv.indexOf('--seeds') + 1] || 4);
const KIT = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };
const vns: Record<string, number[]> = { mid: [], novice: [], expert: [] };
for (const m of MOUNTAINS) {
  for (const pilot of ['mid', 'novice', 'expert'] as const) {
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const sim = new Sim({ seed: m.seed, chaos: rollOf(seed), sled: 0, charmPool: POOL, mech: { lines: true }, mechTune: { brush: 1e9 } }) as Any;
      const base = pilot === 'novice' ? classic('novice', sim, seed, KIT) : trickster(pilot, sim, seed, KIT);
      const p = mechHands(base, sim, pilot, seed);
      const spend = mechSpend(spenderFor(pilot, sim, seed), sim, pilot, false);
      while (!sim.s.crashed && !sim.finished && sim.tick < 400 * 60) {
        const o = p();
        const on = sim.mx.lampAt > 0;
        sim.step(packInput(o.steer | 0, o.action, false, spend()));
        p.after?.();
        if (on) for (const e of sim.events) if (e.type === 'bump') vns[pilot].push(sim.mx.lastVn);
      }
    }
  }
}
for (const [k, v] of Object.entries(vns)) console.log(`${k}: ${v.length} bumps on a line under way; vn p10 ${pct(v, 0.1).toFixed(1)} p50 ${pct(v, 0.5).toFixed(1)} p90 ${pct(v, 0.9).toFixed(1)}; under 3: ${v.filter((x) => x < 3).length}, under 5: ${v.filter((x) => x < 5).length}, under 7: ${v.filter((x) => x < 7).length}`);
