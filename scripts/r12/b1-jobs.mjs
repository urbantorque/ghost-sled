// Round 12, the b1 lane (notes/r12-b1.md): the jobs files for scripts/r12/b1-shots.sh. The reward rides (from
// b1-plan.ts's picks, by hand), the three set pieces' rides (round 11's looks lane's rides and ticks, sp-plan.json),
// the lamplit line (the pilot carried through the first line) and the close finishes.
//   node scripts/r12/b1-jobs.mjs <out dir/> <after|before|reduced>
import { writeFileSync, mkdirSync } from 'node:fs';

const [out, which] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:4952/';
const OFFS = [-6, 6, 18, 36, 60];
// [name, m, demo, { kind: tick }]
const RIDES = [
  ['ff48', 1, 48, { lit: 596, 'won-held': 2557, 'won-race': 3990, tumble: 4586, getup: 4676, 'won-counted': 6680, land: 8203 }],
  ['ff50', 1, 50, { ward: 4582 }],
  ['em41', 2, 41, { 'won-race': 2532, 'won-counted': 6364 }],
  ['em39', 2, 39, { 'won-air': 4266 }],
  ['em42', 2, 42, { land: 4848 }],
  ['pc46', 0, 46, { tumble: 917, getup: 1007, lit: 1223, ward: 1329, land: 5849, 'won-air': 7654 }],
  ['sk42', 3, 42, { 'won-air': 2211 }],
  ['sk48', 3, 48, { land: 809 }],
];
// Round 11's looks lane's motion strips of the three (the card's moment, six frames 15 ticks apart to the peak, just
// after it was decided).
const S3 = [
  ['sp-caldera', 2, 14, [3648, 3886, 3901, 3916, 3931, 3946, 3961, 4128]],
  ['sp-emberstreet', 2, 5, [4966, 5278, 5293, 5308, 5323, 5338, 5353, 5514]],
  ['sp-petals', 3, 9, [1473, 1827, 1842, 1857, 1872, 1887, 1902, 2089]],
];
const reduced = which === 'reduced';
const dir = `${out}${which}/`;
mkdirSync(dir, { recursive: true });
const lines = [];
const rides = reduced ? RIDES.filter((r) => ['ff48', 'ff50', 'em39'].includes(r[0])) : RIDES;
for (const [name, m, demo, ks] of rides) {
  const kinds = {};
  const shots = [];
  for (const [k, t] of Object.entries(ks)) {
    kinds[k] = { tick: t };
    OFFS.forEach((o, i) => shots.push({ name: `${name}-${k}-${i + 1}`, tick: t + o }));
  }
  lines.push(`${name}|sp|${JSON.stringify({ base: BASE, out: dir, m, demo, reduced, kinds, shots })}`);
}
lines.push(`lamps|sp|${JSON.stringify({ base: BASE, out: dir + 'lamps-', m: 0, demo: null, extra: '&lamps', reduced, pin: { line: 0, v: 24, lead: 70 } })}`);
if (!reduced) for (const [name, m, demo, ticks] of S3) lines.push(`${name}|sp|${JSON.stringify({ base: BASE, out: dir, m, demo, reduced, shots: ticks.map((t, i) => ({ name: `${name}-s${i + 1}`, tick: t })) })}`);
const gaps = which === 'after' ? [null, 0.15, 1.2, -0.25, 2.4, 0.4, -1.6, -0.1, -0.8, 0.3] : [0.2, -0.3];
if (which !== 'before') lines.push(`close|close|${JSON.stringify({ base: BASE, out: dir + 'fin-', m: 0, reduced, gaps })}`);
else lines.push(`close|close|${JSON.stringify({ base: BASE, out: dir + 'fin-', m: 0, reduced, gaps: [0.2, 1.2] })}`);
writeFileSync(`${dir}jobs.txt`, lines.join('\n') + '\n');
console.log(`${lines.length} jobs -> ${dir}jobs.txt`);
