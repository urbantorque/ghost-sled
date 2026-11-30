// Round 11, mech0: each pilot's pace (metres a second since the gate over the mountain's cruise) at the moths it takes,
// alone, to set where the roll reads front, middle and back.
import { MOUNTAINS } from '../../src/sim/mountains';
import { pct, ride, seedOf, variantOf } from './mechlib';
const ids = (process.argv[2] ?? 'pinecrest,ember,oldrun,gullhaven').split(',');
for (const pilot of ['clumsy', 'novice', 'mid', 'expert']) {
  const paces: number[] = [];
  const secs: number[] = [];
  for (const id of ids) {
    const def = MOUNTAINS.find((m) => m.id === id)!;
    for (let i = 0; i < 4; i++) {
      const r = ride(pilot, def, seedOf(i), variantOf('moths'), null);
      paces.push(...r.mech.paces);
      secs.push(r.seconds);
    }
  }
  console.log(`${pilot.padEnd(7)} moths ${paces.length}  pace p10 ${pct(paces, 0.1).toFixed(3)} p25 ${pct(paces, 0.25).toFixed(3)} p50 ${pct(paces, 0.5).toFixed(3)} p75 ${pct(paces, 0.75).toFixed(3)} p90 ${pct(paces, 0.9).toFixed(3)}  secs p50 ${pct(secs, 0.5).toFixed(0)}`);
}
