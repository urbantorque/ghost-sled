// Round 11, mech1: how long laying the lamplit lines takes once the course's chunks are made (a run makes them as it
// goes; the line's search reads every chunk of the course). Read only.
//   npx tsx scripts/r11/mech-laytime.ts
import { CHUNK_LEN, Course } from '../../src/sim/course';
import { lampLines } from '../../src/sim/mech';
import { planMoments } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';

for (let pass = 0; pass < 2; pass++) {
  for (const m of MOUNTAINS) {
    const c = new Course(m.seed);
    const t0 = performance.now();
    c.section(0);
    planMoments(c);
    const t1 = performance.now();
    for (let k = 0; k * CHUNK_LEN < c.finishZ + 400; k++) c.chunk(k);
    const t2 = performance.now();
    lampLines(c);
    const t3 = performance.now();
    if (pass) console.log(`${m.id.padEnd(12)} plan ${(t1 - t0).toFixed(1)} ms, chunks ${(t2 - t1).toFixed(1)} ms, lines ${(t3 - t2).toFixed(1)} ms`);
  }
}
