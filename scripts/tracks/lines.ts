// The Ghost Tracks' geometry on each mountain: the stretches, how sharply each track turns, what stands how near it, and
// what the walls come to. npx tsx scripts/tracks/lines.ts [id]
import { MOUNTAINS } from '../../src/sim/mountains';
import { CHUNK_LEN, courseFor } from '../../src/sim/course';
import { NARROW, WIDE } from '../../src/sim/ghosttracks';

const only = process.argv[2];
for (const m of MOUNTAINS) {
  if (only && m.id !== only) continue;
  const c = courseFor(m.seed, false, 3);
  const t = c.tracks!;
  console.log(`\n${m.id}: ${t.spans.length} stretches, stage ends ${c.stages.map((s) => Math.round(s.z1)).join(' ')}, walls ${c.pipes.map((p) => `${p.z0}-${p.z1}`).join(' ')} = ${((100 * c.pipes.reduce((a, p) => a + p.z1 - p.z0, 0)) / c.finishZ).toFixed(0)}%`);
  console.log('  ' + t.spans.map((s) => `${s.z0}-${s.z1}${s.kind[0]}${s.side > 0 ? '+' : '-'}`).join(' '));
  for (const kind of [WIDE, NARROW] as const) {
    const x = (z: number): number => (kind === WIDE ? t.wideX(z) : t.narrowX(z));
    let worst = 0;
    let at = 0;
    let near = Infinity;
    let nearAt = 0;
    let out = 0;
    let packed = 0;
    for (let z = 10; z < c.finishZ; z++) {
      if (!t.packed(kind, z)) continue;
      packed++;
      // Sideways acceleration at 34 m/s over a 12 m chord, against the course's own way.
      const off = (at: number): number => x(at) - (c.kit ? c.centerX(at) : 0);
      const a = Math.abs(off(z + 6) - 2 * off(z) + off(z - 6)) / 36;
      if (a > worst) { worst = a; at = z; }
      if (Math.abs(x(z) - c.centerX(z)) > c.halfWidth(z) + 0.01 && c.pipeK(z) === 0 && !c.kit) out++;
      for (const k of [-1, 0, 1]) for (const o of c.chunk(Math.max(0, Math.floor(z / CHUNK_LEN) + k)).obstacles) {
        if (Math.abs(o.z - z) > 0.5 && o.z2 === o.z) continue;
        if (o.z2 !== o.z && (z < Math.min(o.z, o.z2) - 0.5 || z > Math.max(o.z, o.z2) + 0.5)) continue;
        const d = Math.min(Math.abs(o.x - x(z)), Math.abs(o.x2 - x(z))) - o.r;
        if (d < near) { near = d; nearAt = z; }
      }
    }
    console.log(`  ${kind === WIDE ? 'wide  ' : 'narrow'} packed ${packed} m, tightest ${(worst * 42 * 42).toFixed(1)} m/s2 at ${at}, nearest solid ${near.toFixed(2)} m at ${nearAt}${out ? `, ${out} m past the edge` : ''}`);
  }
  let rocks = 0;
  for (const s of t.spans) if (s.kind === 'snow') for (let k = Math.floor(s.z0 / CHUNK_LEN); k <= Math.floor(s.z1 / CHUNK_LEN); k++) for (const o of c.chunk(k).obstacles) if (o.z >= s.z0 && o.z < s.z1 && Math.abs(o.x - t.narrowX(o.z)) - o.r < 2.4) rocks++;
  console.log(`  beside the narrow one: ${rocks} things close by`);
}
