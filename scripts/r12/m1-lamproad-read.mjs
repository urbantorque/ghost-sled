// Round 12, the m1 lane: reads m1-lamproad.ts's trace. By the first gate's place: the Lamp Road won of ridden, by
// variant; the charm the first gate gave and the Lamp Road's odds with each; the rider's speed, lantern and line at the
// card; each dark lamp's fate (lit, passed out of reach and by how far, passed cold, passed in a fall); and the rides
// paired by seed and variant (won at one place and lost at the other, both ways).
//   node scripts/r12/m1-lamproad-read.mjs <trace.json> [<trace.json> ...]
import { readFileSync } from 'node:fs';

const rides = process.argv.slice(2).flatMap((f) => {
  const j = JSON.parse(readFileSync(f, 'utf8'));
  return j.rides.map((r) => ({ ...r, tag: `${r.gate}${j.nocharm ? ' no charm' : ''}` }));
});
const won = (r) => !!(r.end && r.end.outcome === 'won');
const pct = (a, b) => (b ? `${a} of ${b} (${Math.round((100 * a) / b)}%)` : '-');
const tags = [...new Set(rides.map((r) => r.tag))];
const med = (xs) => {
  const s = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
console.log('## The Lamp Road won, by the first gate\'s place and variant\n');
console.log('| First gate | all | both | row | halves |');
console.log('| --- | --- | --- | --- | --- |');
for (const t of tags) {
  const R = rides.filter((r) => r.tag === t);
  const v = (k) => R.filter((r) => r.variant === k);
  console.log(`| ${t} | ${pct(R.filter(won).length, R.length)} | ${pct(v('both').filter(won).length, v('both').length)} | ${pct(v('row').filter(won).length, v('row').length)} | ${pct(v('halves').filter(won).length, v('halves').length)} |`);
}
console.log('\n## The charm the first gate gave, and the Lamp Road with it (row and halves only: the bot never wins both)\n');
for (const t of tags) {
  const R = rides.filter((r) => r.tag === t && r.variant !== 'both');
  const by = new Map();
  for (const r of R) {
    const k = r.gate1 ? r.gate1.pick : 'not taken';
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(r);
  }
  const line = [...by.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, xs]) => `${k} ${xs.filter(won).length}/${xs.length}`).join(', ');
  const lanes = [0, 1, 2].map((l) => R.filter((r) => r.gate1 && r.gate1.lane === l).length).join('/');
  console.log(`- ${t}: lanes L/M/R ${lanes}; ${line}`);
}
console.log('\n## At the card and the start (row and halves), median: speed, lantern, line off the safe line; won and lost\n');
console.log('| First gate | won: v at card, lantern, off line | lost: v at card, lantern, off line | v at start won / lost |');
console.log('| --- | --- | --- | --- |');
for (const t of tags) {
  const R = rides.filter((r) => r.tag === t && r.variant !== 'both' && r.card);
  const W = R.filter(won);
  const L = R.filter((r) => !won(r));
  const f = (xs) => `${med(xs.map((r) => r.card.v))}, ${med(xs.map((r) => r.card.lantern))}, ${med(xs.map((r) => Math.abs(r.card.x)))}`;
  console.log(`| ${t} | ${f(W)} | ${f(L)} | ${med(W.map((r) => r.start && r.start.v))} / ${med(L.map((r) => r.start && r.start.v))} |`);
}
console.log('\n## Each dark lamp passed (row and halves): lit, out of reach (by how far over the reach), cold, in a fall\n');
console.log('| First gate | lamps | lit | out of reach | median metres over | cold | in a fall | rides with no lamp lit |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const t of tags) {
  const R = rides.filter((r) => r.tag === t && r.variant !== 'both');
  const L = R.flatMap((r) => r.lamps.map((l) => ({ ...l, reach: r.reach })));
  const out = L.filter((l) => !l.lit && l.dx !== null && Math.abs(l.dx) > l.reach);
  console.log(`| ${t} | ${L.length} | ${L.filter((l) => l.lit).length} | ${out.length} | ${med(out.map((l) => Math.abs(l.dx) - l.reach))?.toFixed(2)} | ${L.filter((l) => !l.lit && l.cold).length} | ${L.filter((l) => !l.lit && l.tumble).length} | ${R.filter((r) => r.lamps.length && !r.lamps.some((l) => l.lit)).length} |`);
}
console.log('\n## Paired by seed and variant (row and halves)\n');
for (let a = 0; a < tags.length; a++)
  for (let b = a + 1; b < tags.length; b++) {
    const A = new Map(rides.filter((r) => r.tag === tags[a] && r.variant !== 'both').map((r) => [`${r.i}|${r.v}`, r]));
    let wl = 0;
    let lw = 0;
    let ww = 0;
    let ll = 0;
    for (const r of rides.filter((x) => x.tag === tags[b] && x.variant !== 'both')) {
      const o = A.get(`${r.i}|${r.v}`);
      if (!o) continue;
      const k = `${won(o) ? 'w' : 'l'}${won(r) ? 'w' : 'l'}`;
      if (k === 'wl') wl++;
      else if (k === 'lw') lw++;
      else if (k === 'ww') ww++;
      else ll++;
    }
    // (McNemar's exact two-sided p on the discordant pairs.)
    const n = wl + lw;
    const k = Math.min(wl, lw);
    let p = 0;
    const C = (n, k) => {
      let c = 1;
      for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
      return c;
    };
    for (let i = 0; i <= k; i++) p += C(n, i) / 2 ** n;
    p = Math.min(1, 2 * p);
    console.log(`- ${tags[a]} against ${tags[b]}: won at both ${ww}, won only at ${tags[a]} ${wl}, won only at ${tags[b]} ${lw}, lost at both ${ll}; McNemar p ${p.toFixed(3)}`);
  }
