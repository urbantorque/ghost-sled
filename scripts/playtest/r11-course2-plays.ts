// Round 11, the course2 lane: prints a course's set pieces as the sim lays them (z0, z1, the lip, the far line, the
// gates, the steps), for the lens's focus and the place pieces. Node only.
//   npx tsx scripts/playtest/r11-course2-plays.ts [mountain ids]
import { courseFor } from '../../src/sim/course';
import { MOUNTAINS } from './r9-courselib';
import { momentPlays } from '../../src/sim/moments';

const only = process.argv.slice(2);
for (const m of MOUNTAINS) {
  if (only.length && !only.includes(m.id)) continue;
  const c = courseFor(m.seed);
  for (const p of momentPlays(c)) {
    const g = p.gates.map((q) => `${Math.round(q.z)}${q.amp > 0 ? 's' : ''}`).join(',');
    console.log(`${m.id} ${p.key} ${p.verb}:${p.style} ${p.variantKey} z0 ${Math.round(p.z0)} z1 ${Math.round(p.z1)} lip ${Math.round(p.lip)} far ${Math.round(p.far)} speed ${p.speed} gates [${g}] steps [${p.steps.map(Math.round).join(',')}] targets ${p.targets.length}`);
  }
}
