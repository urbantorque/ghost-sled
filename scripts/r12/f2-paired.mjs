// Round 12, f2 (notes/r12-f2.md, "Still kind, and room above cruise"): two feel-lab.ts files paired ride for ride (the
// same pilot, mountain and seed): the median change in finish time by pilot, the falls a ride, and the share of a run
// cut off at the cap (`capCut`, a share already) for the mid, novice and expert pilots. Reads only.
//   node scripts/r12/f2-paired.mjs <round 11 lab.json> <window lab.json>
import { readFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const key = (r) => `${r.pilot}/${r.id}/${r.seed}/${r.take ?? ''}`;
const ib = new Map(b.rides.map((r) => [key(r), r]));
const med = (x) => { const s = [...x].sort((p, q) => p - q); const i = (s.length - 1) / 2; return (s[Math.floor(i)] + s[Math.ceil(i)]) / 2; };
for (const p of ['clumsy', 'novice', 'mid', 'expert', 'bot15', 'bot45', 'bot80']) {
  const ratios = [], ta = [], tb = [];
  let fa = 0, fb = 0, n = 0;
  for (const r of a.rides.filter((x) => x.pilot === p)) {
    const s = ib.get(key(r));
    if (!s) continue;
    n++;
    fa += r.falls ?? 0;
    fb += s.falls ?? 0;
    if (r.finished && s.finished) { ratios.push(s.seconds / r.seconds); ta.push(r.seconds); tb.push(s.seconds); }
  }
  console.log(`${p.padEnd(7)} paired ${n}, both finished ${ratios.length}: window/r11 median of ratios ${(100 * (med(ratios) - 1)).toFixed(1)}%, of medians ${(100 * (med(tb) / med(ta) - 1)).toFixed(1)}% (${med(ta).toFixed(1)} to ${med(tb).toFixed(1)} s), falls a ride ${(fa / n).toFixed(2)} to ${(fb / n).toFixed(2)}`);
}
for (const [name, d] of [['r11', a], ['window', b]]) {
  for (const p of ['mid', 'novice', 'expert']) {
    const sh = d.rides.filter((r) => r.pilot === p && r.seconds > 0).map((r) => (r.capCut ?? 0));
    const mean = sh.reduce((x, y) => x + y, 0) / sh.length;
    console.log(`${name} ${p}: capCut share of a run, mean ${(100 * mean).toFixed(1)}%, max ${(100 * Math.max(...sh)).toFixed(1)}% (${sh.length} rides)`);
  }
}
