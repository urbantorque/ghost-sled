// Round 12, f3 (the follow-up's draw order): every named mountain's charm gates on a run (round 11, and the window's
// run 1 and run 2), for the draw-order check against each mountain's see-through layers.
//   npx tsx scripts/r12/f3-gatelist.ts
import { Sim } from '../../src/sim/sim';
import { MOUNTAINS } from '../../src/sim/mountains';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
for (const def of MOUNTAINS.filter((m) => m.id !== 'daily')) {
  const row: string[] = [];
  for (const [label, w] of [['r11', {}], ['w1', { window: true, firstRun: true }], ['w2', { window: true, firstRun: false }]] as const) {
    const sim = new Sim({ seed: def.seed, chaos: 0, sled: 0, ...w } as Any) as Any;
    row.push(`${label} ${(sim.charmGates as Any[]).map((g) => g.z.toFixed(0)).join(',')}`);
  }
  console.log(def.id.padEnd(12), row.join(' | '));
}
