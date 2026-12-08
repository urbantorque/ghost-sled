// Round 11, the main lane after the sitting (DECISIONS 447): r11-main-draws.js's output read, round 10 against round 11
// on one mountain. Draws a frame by 50 m stretch, and at the stretches both snapped (within 25 m), what each draws more
// of, by what it draws.
//   node scripts/playtest/r11-main-draws.mjs <out-dir> <r10-probe> <r11-probe>
import fs from 'node:fs';
import path from 'node:path';

const [dir, a, b] = process.argv.slice(2);
const read = (name) => {
  const t = fs.readFileSync(path.join(dir, `${name}.json`), 'utf8');
  const line = t.split('\n').find((x) => x.startsWith('"{') || x.startsWith('{'));
  const v = JSON.parse(line);
  return typeof v === 'string' ? JSON.parse(v) : v;
};
const A = read(a);
const B = read(b);
const byStretch = (o) => {
  const m = new Map();
  for (const [z, n] of o.frames.slice(1)) {
    const k = Math.floor(z / 50) * 50;
    const e = m.get(k) || { n: 0, d: 0 };
    e.n++;
    e.d += n;
    m.set(k, e);
  }
  return m;
};
const sa = byStretch(A);
const sb = byStretch(B);
console.log(`# ${A.mountain} on ${A.tier}: ${a} ${A.frames.length} frames, ${b} ${B.frames.length} frames`);
console.log('metres  draws a frame (round 10 / round 11)');
for (const k of [...new Set([...sa.keys(), ...sb.keys()])].sort((x, y) => x - y)) {
  const x = sa.get(k);
  const y = sb.get(k);
  console.log(`${String(k).padStart(6)}  ${x ? (x.d / x.n).toFixed(0).padStart(5) : '    -'} / ${y ? (y.d / y.n).toFixed(0).padStart(5) : '    -'}`);
}
const all = (o) => o.frames.slice(1).reduce((s, f) => s + f[1], 0) / Math.max(1, o.frames.length - 1);
console.log(`mean    ${all(A).toFixed(0).padStart(5)} / ${all(B).toFixed(0).padStart(5)}`);
// What round 11 draws more of, summed over the stretches both snapped.
const more = new Map();
let pairs = 0;
for (const s of B.snaps) {
  const r = A.snaps.reduce((best, x) => (Math.abs(x.z - s.z) < Math.abs((best?.z ?? 1e9) - s.z) ? x : best), null);
  if (!r || Math.abs(r.z - s.z) > 25) continue;
  pairs++;
  for (const k of new Set([...Object.keys(s.by), ...Object.keys(r.by)])) more.set(k, (more.get(k) || 0) + (s.by[k] || 0) - (r.by[k] || 0));
}
console.log(`\nby what is drawn, round 11 less round 10, a frame, over ${pairs} paired snaps:`);
[...more.entries()]
  .filter(([, v]) => v !== 0)
  .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
  .slice(0, +(process.env.TOP || 30))
  .forEach(([k, v]) => console.log(`${(v / Math.max(1, pairs)).toFixed(1).padStart(7)}  ${k}`));
