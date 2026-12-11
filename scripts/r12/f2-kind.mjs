// Round 12, f2 (notes/r12-f2.md, "Still kind" and room above cruise): read off feel-lab.ts's output, light. For each lab
// file given: the clumsy pilot's finish rate, and per mountain the field's spread as round 11 measured it, the p90 over
// the p10 of the finish times of the bots (the nine skills) and the lab's pilots (novice, mid, expert, bot15, bot45,
// bot80); and the best against the middling (bot80 against bot45, the expert against mid) on each mountain.
//   node scripts/r12/f2-kind.mjs <lab.json> [<lab.json> ...]
import { readFileSync } from 'node:fs';

const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const med = (a) => q(a, 0.5);
const pc = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : '-');
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(readFileSync(f, 'utf8'));
  const cl = d.rides.filter((r) => r.pilot === 'clumsy');
  console.log(`\n${f}\n  seeds ${d.seeds}, clumsy ${d.clumsy}: clumsy finish ${cl.filter((r) => r.finished).length}/${cl.length} (${pc(cl.filter((r) => r.finished).length / Math.max(1, cl.length))})`);
  const rows = [];
  for (const id of d.ids) {
    const t = [
      ...d.spread.filter((s) => s.id === id && s.finished).map((s) => s.seconds),
      ...d.rides.filter((r) => r.id === id && r.finished && ['novice', 'mid', 'expert', 'bot15', 'bot45', 'bot80'].includes(r.pilot)).map((r) => r.seconds),
    ];
    const sec = (p) => med(d.rides.filter((r) => r.id === id && r.pilot === p && r.finished).map((r) => r.seconds));
    const fin = (p) => d.rides.filter((r) => r.id === id && r.pilot === p).length;
    rows.push({ id, n: t.length, spread: q(t, 0.9) / q(t, 0.1), bot: sec('bot45') / sec('bot80') - 1, pilot: sec('mid') / sec('expert') - 1, b45: sec('bot45'), b80: sec('bot80'), mid: sec('mid'), exp: sec('expert'), nb: fin('bot80') });
  }
  for (const r of rows) console.log(`  ${r.id.padEnd(12)} p90/p10 ${r.spread.toFixed(3)} (${r.n} times)  best vs mid: bot80 ${pc(r.bot)} (${r.b80.toFixed(1)} vs ${r.b45.toFixed(1)} s), expert ${pc(r.pilot)} (${r.exp.toFixed(1)} vs ${r.mid.toFixed(1)} s)`);
  console.log(`  mean p90/p10 ${(rows.reduce((a, r) => a + r.spread, 0) / rows.length).toFixed(3)}`);
}
