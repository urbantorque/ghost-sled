// Round 11, mech1: where the lamplit lines hang on the eight mountains and a few Dailies, and how long laying them takes
// (each course fresh, so nothing is cached). Read only.
//   npx tsx scripts/r11/mech-probe.ts
import { Course } from '../../src/sim/course';
import { lampLines } from '../../src/sim/mech';
import { planMoments } from '../../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../../src/sim/mountains';

const list = [...MOUNTAINS.map((m) => ({ id: m.id, seed: m.seed })), ...['2026-12-01', '2026-12-02', '2026-12-03'].map((k) => ({ id: `daily ${k}`, seed: dailySeed(k) }))];
for (const m of list) {
  const c = new Course(m.seed);
  c.section(0);
  planMoments(c);
  const t0 = performance.now();
  const lines = lampLines(c);
  const ms = performance.now() - t0;
  console.log(`${m.id.padEnd(17)} finish ${c.finishZ.toFixed(0)}  stages ${c.stages.map((s) => `${s.z0.toFixed(0)}-${s.z1.toFixed(0)}`).join(' ')}  laid in ${ms.toFixed(1)} ms`);
  for (const l of lines) {
    const a = l.lamps[0];
    const b = l.lamps[l.lamps.length - 1];
    console.log(`   s${l.stage} ${l.ground.padEnd(5)} z ${a.z.toFixed(0)}-${b.z.toFixed(0)} side ${l.side > 0 ? '+' : '-'} off ${(a.x - c.safeX(a.z)).toFixed(1)}..${(b.x - c.safeX(b.z)).toFixed(1)} threads ${l.threads} y-ground ${l.lamps.map((q) => (q.y - c.ground(q.x, q.z)).toFixed(1)).join(',')} ry ${l.lamps.map((q) => q.ry.toFixed(1)).join(',')}`);
  }
}
