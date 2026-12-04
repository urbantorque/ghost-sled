// Round 11, the looks lane (notes/r11-looks.md): r11-looks-time.sh's probes as one table. For each probe: the run's frame
// rate, its frames over 33, 50 and 100 ms, the GPU's median and p95, and the scale the scaler drew at (its share of the
// run's frames at each scale, and the scale it held over each 100 m of the course, for picking a stretch to shoot).
//   node scripts/playtest/r11-looks-digest.mjs <probe.json> ...
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const read = (f) => {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const rows = [];
const byZ = {};
for (const f of process.argv.slice(2)) {
  let r;
  try {
    r = read(f);
  } catch (e) {
    rows.push(`| ${basename(f, '.json')} | unreadable: ${String(e).slice(0, 60)} |`);
    continue;
  }
  const s = r.sums.run;
  const L = r.L;
  const [a, b] = r.windows.run;
  // The scale at each frame: the probe logs each change with the frame's index.
  const scaleAt = new Array(L.dts.length);
  let cur = L.scales.length ? L.scales[0].from : r.meta.scale;
  let k = 0;
  for (let i = 0; i < L.dts.length; i++) {
    while (k < L.scales.length && L.scales[k].i <= i) cur = L.scales[k++].to;
    scaleAt[i] = cur;
  }
  const share = {};
  let total = 0;
  for (let i = a; i < b; i++) {
    share[scaleAt[i]] = (share[scaleAt[i]] || 0) + L.dts[i];
    total += L.dts[i];
  }
  const shares = Object.entries(share)
    .sort((x, y) => y[0] - x[0])
    .map(([sc, t]) => `${sc} ${Math.round((100 * t) / total)}%`)
    .join(', ');
  const steps = L.scales.filter((x) => x.i >= a && x.i < b).length;
  const name = basename(f, '.json');
  let post = {};
  try {
    post = JSON.parse(r.marks.post);
  } catch {}
  rows.push(`| ${name} | ${s.fps} | ${s.over33} | ${s.over50} | ${s.over100} | ${s.max} | ${s.gpu50} / ${s.gpu95} | ${shares} | ${steps} | ${post.seed ?? '-'} | ${(r.errors || []).length} |`);
  // The scale held over each 100 m (the most frames' scale in it).
  const zs = {};
  for (let i = a; i < b; i++) {
    const z = L.z[i];
    if (z < 0) continue;
    const bin = Math.floor(z / 100) * 100;
    (zs[bin] ??= {})[scaleAt[i]] = ((zs[bin] ??= {})[scaleAt[i]] || 0) + 1;
  }
  byZ[name] = Object.entries(zs)
    .map(([bin, c]) => `${bin}:${Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]}`)
    .join(' ');
}
console.log('| probe | fps | over 33 | over 50 | over 100 | longest ms | GPU p50 / p95 ms | time at each scale | steps | seed | errors |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) console.log(r);
console.log('\nThe scale held over each 100 m (metre:scale):');
for (const [n, z] of Object.entries(byZ)) console.log(`${n}: ${z}`);
