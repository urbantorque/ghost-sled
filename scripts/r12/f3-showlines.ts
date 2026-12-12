// Round 12, f3: the lamplit lines on a mountain with and without the window (and with a moved first gate), lamp by
// lamp.   npx tsx scripts/r12/f3-showlines.ts gablefall oldrun lanternfall:575
import { courseFor } from '../../src/sim/course';
import { lampLines } from '../../src/sim/mech';
import { MOUNTAINS } from '../../src/sim/mountains';

for (const a of process.argv.slice(2).length ? process.argv.slice(2) : ['gablefall', 'oldrun']) {
  const [id, g] = a.split(':');
  const m = MOUNTAINS.find((q) => q.id === id)!;
  const c = courseFor(m.seed);
  for (const [w, gate0] of [[false, 110], [true, 110], ...(g ? [[true, +g]] : [])] as [boolean, number][]) {
    console.log(`${id} ${w ? 'window' : 'round 11'}, first gate ${gate0} m:`);
    for (const l of lampLines(c, gate0, w))
      console.log(`  #${l.index} stage ${l.stage} ${l.ground} side ${l.side}: ${l.lamps.map((p) => `${Math.round(p.z)}@${(p.x - c.centerX(p.z)).toFixed(1)}`).join(' ')}`);
  }
}
