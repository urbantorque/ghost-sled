// Round 11, mech1: one look at each mountain with the final rules: the mid, expert and novice pilots raced, what the
// lines did (met, lit, out and why) and the gifts. Read only; a quick check, not the lab's sweep.
//   npx tsx scripts/r11/mech-sanity.ts [--mountains pinecrest,oldrun] [--seeds 2] [--variant final]
import { MOUNTAINS } from '../../src/sim/mountains';
import { fieldAround, poolTracks, ride, seedOf, variantOf } from './mechlib';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '2');
const V = variantOf(opt('variant', 'final'));
for (const id of IDS) {
  const def = MOUNTAINS.find((m) => m.id === id)!;
  const tracks = poolTracks(id);
  for (const pilot of ['mid', 'expert', 'novice']) {
    const anchor = ride(pilot, def, seedOf(100), variantOf('off'), null).seconds;
    const field = fieldAround(tracks, anchor);
    for (let i = 0; i < SEEDS; i++) {
      const off = ride(pilot, def, seedOf(i), variantOf('off'), field);
      const r = ride(pilot, def, seedOf(i), V, field);
      const m = r.mech;
      const outs = Object.entries(m.outs).filter(([, n]) => (n as number) > 0).map(([k, n]) => `${k} ${n}`).join(', ');
      console.log(`${id.padEnd(12)} ${pilot.padEnd(6)} s${i} ${r.finished ? 'fin' : 'DNF'} ${r.seconds.toFixed(1)}s (off ${off.seconds.toFixed(1)}) place ${r.place}/${r.of} (off ${off.place}) lines ${r.lines} met ${m.met} lit ${m.lit} out ${m.out}${outs ? ` (${outs})` : ''} lamps ${m.lamps} gifts ${m.gifts} (${m.giftUnits} u) steals off ${off.steals}`);
    }
  }
}
