// Round 11, mech0: what one ride of each pilot costs on this machine (sizing the sweep).
import { MOUNTAINS } from '../../src/sim/mountains';
import { ride, seedOf, variantOf } from './mechlib';
const def = MOUNTAINS.find((m) => m.id === (process.argv[2] ?? 'pinecrest'))!;
for (const pilot of ['clumsy', 'novice', 'mid', 'expert']) {
  const t0 = performance.now();
  const r = ride(pilot, def, seedOf(1), variantOf('off'), null);
  const ms = performance.now() - t0;
  console.log(`${pilot.padEnd(7)} ${(ms / 1000).toFixed(2)} s wall for ${r.seconds.toFixed(0)} s ridden; sim ${r.usTick.toFixed(1)} us/tick, all ${((ms * 1000) / (r.seconds * 60)).toFixed(1)} us/tick`);
}
