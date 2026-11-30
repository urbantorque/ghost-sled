// Round 11, mech0: one ride of each pilot with each candidate on one mountain, alone and raced (a quick look).
//   npx tsx scripts/r11/mech-sanity.ts [mountain]
import { MOUNTAINS } from '../../src/sim/mountains';
import { fieldAround, poolTracks, ride, seedOf, variantOf } from './mechlib';

const id = process.argv[2] ?? 'pinecrest';
const def = MOUNTAINS.find((m) => m.id === id)!;
const t0 = performance.now();
const tracks = poolTracks(id);
console.log(`pool ${tracks.length} tracks in ${((performance.now() - t0) / 1000).toFixed(1)} s; finishers ${tracks.filter((g) => g.finishTick > 0).length}`);
for (const pilot of ['mid', 'novice', 'expert', 'clumsy']) {
  const solo = ride(pilot, def, seedOf(0), variantOf('off'), null);
  const field = fieldAround(tracks, solo.seconds);
  for (const v of ['off', 'moths', 'risk', 'gifts', 'combo1']) {
    for (const raced of [false, true]) {
      const r = ride(pilot, def, seedOf(0), variantOf(v), raced ? field : null);
      console.log(`${pilot.padEnd(7)} ${v.padEnd(7)} ${raced ? 'raced' : 'alone'} fin ${r.finished ? 'y' : 'n'} ${r.seconds.toFixed(1)}s falls ${r.falls} wards ${r.wards} dashes ${r.dashes} lit ${r.lit.toFixed(0)} lanterns ${r.lanterns} steals ${r.steals} shows ${r.showdowns} place ${r.place}/${r.of} ${r.usTick.toFixed(1)}us ${r.mech ? JSON.stringify(r.mech) : ''}`);
    }
  }
}
