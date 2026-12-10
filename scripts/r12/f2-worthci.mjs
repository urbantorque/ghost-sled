// Round 12, f2 (notes/r12-f2.md, "The worth bar"): the worth table's reader. For each feel-worth.ts file in a folder
// (its rows the paired rides, one with a verb taken away and one without), the mean seconds each verb gains, clean (hits
// taken out) and whole, with its 95% interval (1.96 standard errors of the paired differences), and how often it was used.
//   node scripts/r12/f2-worthci.mjs <folder of feel-worth.ts output, e.g. shots/r12/f2/feel/worth>
import { readFileSync, readdirSync } from 'node:fs';
const dir = process.argv[2];
const ci = (a) => { const n = a.length; const m = a.reduce((s, v) => s + v, 0) / n; const sd = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)); const h = 1.96 * sd / Math.sqrt(n); return `${m.toFixed(2)} (${(m - h).toFixed(2)} to ${(m + h).toFixed(2)})`; };
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const d = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
  console.log(`\n${f}: ${d.rows.length} pairs`);
  for (const t of Object.keys(d.rows[0].worth)) {
    const clean = d.rows.map((r) => r.clean[t]).filter(Number.isFinite);
    const whole = d.rows.map((r) => r.worth[t]).filter(Number.isFinite);
    const used = d.rows.filter((r) => r.uses[t] > 0).length;
    const uses = d.rows.reduce((s, r) => s + r.uses[t], 0) / d.rows.length;
    console.log(`  ${t.padEnd(8)} clean ${ci(clean).padEnd(25)} whole ${ci(whole).padEnd(25)} used on ${used}/${d.rows.length}, ${uses.toFixed(1)} a run`);
  }
}
