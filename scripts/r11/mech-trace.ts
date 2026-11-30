// Round 11, mech1: where a pilot rides through each lamplit line of a mountain: at each lamp's z, the sled's offset
// across from the lamp, its height under or over it, and whether it was on the snow. Read only; for laying and tuning.
//   npx tsx scripts/r11/mech-trace.ts --mountain gullhaven [--pilot mid] [--seed 0] [--variant final]
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { classic, clumsy, spenderFor, trickster } from '../playtest/labpilots';
import { gateX, machineZ, pathX } from '../../src/sim/moments';
import { TRACK_BANK, TRACK_DAMP, wallYaw } from '../../src/sim/sim';
import { packInput } from '../../src/sim/input';
import { POOL, mechHands, mechSpend, rollOf, seedOf, variantOf } from './mechlib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const def = MOUNTAINS.find((m) => m.id === opt('mountain', 'gullhaven'))!;
const pilot = opt('pilot', 'mid');
const seed = seedOf(+opt('seed', '0'));
const v = variantOf(opt('variant', 'final'));
const KIT = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };
const sim = new Sim({ seed: def.seed, chaos: rollOf(seed), sled: 0, charmPool: POOL, mech: v.mech, mechTune: v.tune }) as Any;
const base = pilot === 'clumsy' ? clumsy(sim, seed) : pilot === 'novice' ? classic('novice', sim, seed, KIT) : trickster(pilot as 'mid' | 'expert', sim, seed, KIT);
const p = mechHands(base, sim, pilot, seed, argv.includes('--ignore'));
const spend = mechSpend(spenderFor(pilot, sim, seed), sim, pilot, argv.includes('--ignore'));
const lines = sim.mx.lines;
let li = 0;
let k = 0;
while (!sim.s.crashed && !sim.finished && sim.tick < 900 * 60) {
  const o = p();
  const prevZ = sim.s.z;
  sim.step(packInput(o.steer | 0, o.action, false, spend()));
  p.after?.();
  for (const e of sim.events) if (e.type === 'mech') console.log(`   t ${(sim.tick / 60).toFixed(1)} ${e.what} n ${e.n}${e.why ? ` ${e.why}` : ''}${e.gain ? ` +${e.gain}` : ''}`);
  const line = lines[li];
  if (!line) continue;
  const lamp = line.lamps[k];
  if (prevZ < lamp.z && sim.s.z >= lamp.z) {
    const s = sim.s;
    console.log(`${def.id} line ${line.index} (${line.ground}) lamp ${k + 1}: dx ${(s.x - lamp.x).toFixed(2)} dy ${(s.y + 0.5 - lamp.y).toFixed(2)} (ry ${lamp.ry.toFixed(1)}) ${s.grounded ? 'snow' : 'air'} v ${s.speed.toFixed(1)} over street ${(s.y - sim.course.baseY(s.z)).toFixed(1)}`);
    k++;
    if (k >= line.lamps.length) {
      k = 0;
      li++;
    }
  }
}
console.log(`done ${(sim.tick / 60).toFixed(1)} s, lit ${sim.mx.stats.lit} of ${lines.length}`);
