// Round 11, mech0: where each candidate's placements fall on the eight mountains (no rides). Read-only.
//   npx tsx scripts/r11/mech-probe.ts
import { courseFor } from '../../src/sim/course';
import { MOUNTAINS } from '../../src/sim/mountains';
import { mothRows, riskLines } from '../../src/sim/mech';

for (const m of MOUNTAINS) {
  const c = courseFor(m.seed);
  const rows = mothRows(c);
  const lines = riskLines(c);
  console.log(`${m.id.padEnd(12)} finish ${c.finishZ.toFixed(0)}  stages ${c.stages.map((s) => `${s.z0.toFixed(0)}-${s.z1.toFixed(0)}`).join(' ')}`);
  console.log(`  moth rows ${rows.length}: ${rows.map((r) => `${r.z.toFixed(0)}(s${r.stage},${r.moths.map((q) => q.lane).join('')})`).join(' ')}`);
  console.log(`  lamplit lines ${lines.length}: ${lines.map((l) => `${l.lamps[0].z.toFixed(0)}-${l.lamps[l.lamps.length - 1].z.toFixed(0)}(s${l.stage}, side ${l.side}, off ${(l.lamps[0].x - c.safeX(l.lamps[0].z)).toFixed(1)}, threads ${l.threads}${l.edge ? " edge" : ""})`).join(' ')}`);
}
