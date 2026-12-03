// Round 11, the course2 lane: a mountain's leaps (their lips) and its set pieces' first metres, for the tells' distances.
//   npx tsx scripts/playtest/r11-course2-lips.ts pinecrest
import { courseFor } from '../../src/sim/course';
import { MOUNTAINS } from './r9-courselib';

for (const m of MOUNTAINS) {
  if (!process.argv.slice(2).includes(m.id)) continue;
  const c = courseFor(m.seed);
  console.log(m.id, 'leaps', c.leaps.map((l) => `${Math.round(l.z)}`).join(' '));
  for (const z of [500, 560, 620, 640, 660, 1685, 1760, 1790, 1830, 3326, 3400, 3445, 3480]) console.log(`z ${z} ground ${c.ground(c.centerX(z), z).toFixed(1)} base ${c.baseY(z).toFixed(1)}`);
}
