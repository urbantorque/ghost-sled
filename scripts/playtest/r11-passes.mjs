// Round 11, the perf0 lane: an r11-matrix.js probe run with `gpuPasses` (every renderer.render call in a GPU timer
// query of its own): the GPU's milliseconds a frame for each pass (by its target and scene), second by second from the
// first frame the world drew, so a slow stretch is put down to the pass that carries it.
//   node scripts/playtest/r11-passes.mjs <probe.json> [seconds=30]
import { readFileSync } from 'node:fs';
const s = readFileSync(process.argv[2], 'utf8');
const q = s.indexOf('"{');
const o = s.indexOf('{"');
const R = q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
const L = R.L;
const N = Number(process.argv[3] || 30);
const frames = new Map();
for (const [i, label, ms] of L.passes || []) {
  const f = frames.get(i) || new Map();
  f.set(label, (f.get(label) || 0) + ms);
  frames.set(i, f);
}
const drawn = [...frames.keys()].sort((a, b) => a - b);
if (!drawn.length) { console.log('no passes'); process.exit(0); }
const t0 = L.ft[drawn[0]];
const run = R.marks.run != null ? L.ft[R.marks.run] : null;
console.log(`${process.argv[2].split(/[\\/]/).pop()}: tier ${R.meta.tier}, ${R.meta.mountain}; the run starts ${run ? ((run - t0) / 1000).toFixed(1) : '-'} s after the world first drew`);
const labels = new Map();
for (const f of frames.values()) for (const [k, v] of f) labels.set(k, (labels.get(k) || 0) + v);
const top = [...labels].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k]) => k);
console.log('s | total | ' + top.map((k) => k.slice(0, 28)).join(' | '));
for (let sec = 0; sec < N; sec++) {
  const idx = drawn.filter((i) => L.ft[i] - t0 >= sec * 1000 && L.ft[i] - t0 < (sec + 1) * 1000);
  if (!idx.length) continue;
  const med = (arr) => { const a = [...arr].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
  const tot = med(idx.map((i) => [...frames.get(i).values()].reduce((x, y) => x + y, 0)));
  const per = top.map((k) => med(idx.map((i) => frames.get(i).get(k) || 0)).toFixed(2));
  console.log(`${run && L.ft[idx[0]] >= run ? 'R' : 'T'}${sec} | ${tot.toFixed(1)} | ${per.join(' | ')}`);
}
