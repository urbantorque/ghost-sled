// Round 12, f2 (notes/r12-f2.md, "The First Drop's first try"; the critics' n2): what moved the First Drop's odds on
// the window. Reads s0-odds.ts files ridden on Pinecrest with one change at a time (the first gate's place, the lamplit
// lines, the window) and prints each piece's won of met by pilot, the First Drop by variant, and the first-try pilot's
// First Drop losses by the ring each first missed (its `at`, 1 to 3, and where).
//   node scripts/r12/f2-n2.mjs <file.json>...
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const files = process.argv.slice(2);
const pct = (w, m) => (m ? `${String(Math.round((100 * w) / m)).padStart(3)}% (${w}/${m})` : '   -');
for (const f of files) {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  console.log(`\n${basename(f)}  window ${!!j.window}`);
  const by = new Map();
  for (const r of j.rides)
    for (const p of r.pieces) {
      if (!p.met) continue;
      const k = `${p.key}|${r.pilot}`;
      const c = by.get(k) ?? { w: 0, m: 0, v: {} };
      c.m++;
      if (p.outcome === 'won') c.w++;
      const cv = (c.v[p.variant] ??= { w: 0, m: 0 });
      cv.m++;
      if (p.outcome === 'won') cv.w++;
      by.set(k, c);
    }
  const first = {};
  let lost = 0;
  for (const r of j.rides)
    if (r.pilot === 'first')
      for (const p of r.pieces)
        if (p.key === 'firstdrop' && p.met && p.outcome !== 'won') {
          lost++;
          const m = p.misses?.[0];
          const k = m ? `ring ${m.at}` : 'none';
          first[k] = (first[k] ?? 0) + 1;
        }
  if (lost) console.log(`  the first try's First Drop losses ${lost}, the first ring missed: ${Object.entries(first).sort().map(([k, x]) => `${k} ${x}`).join(', ')}`);
  for (const [k, c] of [...by].sort()) {
    const [key, pilot] = k.split('|');
    const vs = Object.entries(c.v).map(([v, x]) => `${v} ${pct(x.w, x.m)}`).join(', ');
    console.log(`  ${key.padEnd(10)} ${pilot.padEnd(6)} ${pct(c.w, c.m)}${key === 'firstdrop' ? `   ${vs}` : ''}`);
  }
}
