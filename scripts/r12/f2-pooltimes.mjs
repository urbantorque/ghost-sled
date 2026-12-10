// Round 12, f2 (notes/r12-f2.md, "Scratch pools on the window"): the finish times (finishTick / 60: p10, median, p90)
// and score medians of the bundled pools against a scratch folder of generate-ghosts.ts --out, by mountain. Reads only.
//   node scripts/r12/f2-pooltimes.mjs <scratch pools folder>
import { readFileSync } from 'node:fs';
const ROOT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled';
const dir = process.argv[2];
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo); };
const read = (f) => JSON.parse(readFileSync(f, 'utf8')).ghosts;
const row = (g) => {
  const t = g.filter((x) => x.finishTick > 0).map((x) => x.finishTick / 60);
  return { p10: q(t, 0.1), med: q(t, 0.5), p90: q(t, 0.9), sc: q(g.map((x) => x.score), 0.5), fin: t.length, n: g.length };
};
let worst = 0;
for (const id of ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall']) {
  const a = row(read(`${ROOT}/src/data/ghosts/${id}.json`));
  const b = row(read(`${dir}/${id}.json`));
  const d = (100 * (b.med / a.med - 1));
  worst = Math.max(worst, Math.abs(d));
  const f = (x) => x.toFixed(1);
  console.log(`| ${id} | ${f(a.p10)} / ${f(a.med)} / ${f(a.p90)} | ${f(b.p10)} / ${f(b.med)} / ${f(b.p90)} | ${(a.p90 / a.p10).toFixed(3)} to ${(b.p90 / b.p10).toFixed(3)} | ${Math.round(a.sc).toLocaleString('en-GB')} to ${Math.round(b.sc).toLocaleString('en-GB')} | median ${d >= 0 ? '+' : ''}${d.toFixed(1)}%, finished ${b.fin}/${b.n} (bundled ${a.fin}/${a.n})`);
}
console.log(`widest median move ${worst.toFixed(1)}%`);
