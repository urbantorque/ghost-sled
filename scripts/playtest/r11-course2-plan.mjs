// Round 11, wave B, the course2 lane (notes/r11-course2.md): the re-sort's shots. Course1's plan (course0's catalogue
// with its frames 0.67 s before each peak: the same pool riders at the same ticks) and, for "same stage or not" by
// DECISIONS 436's measure, two frames a stage drawn from the stage's whole length (seeded, not its seams), shot by the
// rider each mountain's stage frames already come from.
//   node scripts/playtest/r11-course2-plan.mjs <course1 plan-all.json> <out plan.json> [--seed 436]
// The new frames are named st2-<mountain>-<stage>-p and -q; course0's a, b, c stay for the stages' strips.
import { readFileSync, writeFileSync } from 'node:fs';

const [src, out] = process.argv.slice(2);
const seedAt = process.argv.indexOf('--seed');
let seed = seedAt > 0 ? +process.argv[seedAt + 1] : 436;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
// Each stage's metres (course0's stage table, notes/r11-course0.md section 2).
const LINES = {
  pinecrest: [0, 1450, 2950, 4500],
  frostfang: [0, 1450, 2950, 4500],
  ember: [0, 1450, 2950, 4500],
  sakura: [0, 1450, 2950, 4500],
  lanternfall: [0, 1450, 2950, 4500],
  oldrun: [0, 950, 1950, 3000],
  gullhaven: [0, 1550, 3150, 4800],
  gablefall: [0, 900, 1850, 2800],
};
const plan = JSON.parse(readFileSync(src, 'utf8'));
const picked = {};
for (const [id, l] of Object.entries(LINES)) {
  const run = plan.find((r) => r.id === id && r.shots.some((s) => /^st-/.test(s.name)));
  if (!run) throw new Error(`no stage run for ${id}`);
  for (let st = 1; st <= 3; st++) {
    // (Clear of the start house and the finish's board, which say "first" and "last" on their own; anywhere else in the
    // stage, seams included, at least a fifth of the stage apart.)
    const lo = l[st - 1] + (st === 1 ? 140 : 20);
    const hi = l[st] - (st === 3 ? 140 : 20);
    let p = 0;
    let q = 0;
    for (let k = 0; k < 200; k++) {
      p = lo + rnd() * (hi - lo);
      q = lo + rnd() * (hi - lo);
      if (Math.abs(p - q) >= (l[st] - l[st - 1]) / 5) break;
    }
    const [a, b] = p < q ? [p, q] : [q, p];
    run.shots.push({ name: `st2-${id}-${st}-p`, z: Math.round(a) }, { name: `st2-${id}-${st}-q`, z: Math.round(b) });
    (picked[id] ??= []).push([Math.round(a), Math.round(b)]);
  }
}
writeFileSync(out, JSON.stringify(plan, null, 1));
for (const [id, ps] of Object.entries(picked)) console.log(id.padEnd(12), ps.map(([a, b]) => `${a}/${b}`).join('  '));
