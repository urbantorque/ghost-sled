// What each mountain's ground is, section by section, on the big walls' course: where tracks can split.
import { MOUNTAINS } from '../../src/sim/mountains';
import { courseFor, type CourseRules } from '../../src/sim/course';
import { momentPlays } from '../../src/sim/moments';

const rules = (process.argv[3] ? Number(process.argv[3]) : 2) as CourseRules;
const only = process.argv[2];
for (const m of MOUNTAINS) {
  if (only && only !== 'all' && m.id !== only) continue;
  const c = courseFor(m.seed, false, rules);
  c.section(0);
  console.log(`\n${m.id}: finish ${c.finishZ}, stages ${c.stages.map((s) => s.z1).join(' ')}`);
  let z = 0;
  const rows: string[] = [];
  while (z < c.finishZ) {
    const s = c.section(z);
    const mid = (s.z0 + s.z1) / 2;
    rows.push(`${Math.round(s.z0)}-${Math.round(s.z1)} ${s.kind}${s.gate ? '*' : ''} hw${c.halfWidth(mid).toFixed(1)} lim${c.edgeLimit(mid).toFixed(1)}`);
    z = s.z1 + 0.01;
  }
  console.log(rows.join(' | '));
  console.log('  leaps', c.leaps.map((l) => `${Math.round(l.z)}..${Math.round(l.land1)}`).join(' '), ' ledges', c.ledges.map((l) => `${l.kind}:${Math.round(l.z)}`).join(' '));
  console.log('  pipes', c.pipes.map((p) => `${p.z0}-${p.z1}`).join(' '), ' sets', momentPlays(c).map((p) => `${p.verb}:${Math.round(p.z0)}-${Math.round(p.z1)}`).join(' '));
}
