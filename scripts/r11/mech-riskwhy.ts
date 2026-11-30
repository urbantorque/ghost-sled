// Round 11, mech0: why the mid pilot meets a lamplit line or not (where it is as it passes the first lamp).
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { spenderFor, trickster } from '../playtest/labpilots';
import { gateX, machineZ, pathX } from '../../src/sim/moments';
import { mechHands, mechSpend, POOL, rollOf, seedOf } from './mechlib';
import { packInput } from '../../src/sim/input';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
for (const id of (process.argv[2] ?? 'pinecrest,frostfang,ember').split(',')) {
  const def = MOUNTAINS.find((m) => m.id === id)!;
  for (let i = 0; i < 4; i++) {
    const sim = new Sim({ seed: def.seed, chaos: rollOf(seedOf(i)), sled: 0, charmPool: POOL, mech: { kind: 'risk' } } as Any) as Any;
    const p = mechHands(trickster('mid', sim, seedOf(i), { gateX, pathX, machineZ }), sim, 'mid', seedOf(i));
    const spend = mechSpend(spenderFor('mid', sim, seedOf(i)), sim, 'mid', false);
    const seen = new Set<number>();
    while (!sim.s.crashed && !sim.finished && sim.tick < 400 * 60) {
      const o = p();
      sim.step(packInput(o.steer | 0, o.action, false, spend()));
      const m = sim.mx;
      for (const l of m.lines) {
        const L = l.lamps[0];
        if (!seen.has(l.index) && sim.s.z >= L.z) {
          seen.add(l.index);
          const s = sim.s;
          console.log(`${id} seed ${i} line ${l.index} at ${L.z.toFixed(0)} off ${(L.x - sim.course.safeX(L.z)).toFixed(1)}: dx ${(s.x - L.x).toFixed(2)} grounded ${s.grounded} wobble ${s.wobble} dash ${s.dash} ghost ${s.ghost} tumble ${s.tumble} piece ${sim.mo.active} lampAt ${m.lineAt === l.index ? m.lampAt : 'past'} speed ${s.speed.toFixed(1)}`);
        }
      }
    }
  }
}
