// Round 12, the g0 lane: a g0probe.js result's frames over time, in runs of n (60 by default): the median and the max of
// the GPU's frame and the scene's in each, and the metre it was ridden at. A burst of another page's work on the GPU shows
// as a step that the stretch of run does not explain.
//   node scripts/playtest/g0/g0time.cjs <json> [n]
const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
const i = s.indexOf('{"');
const j = s.indexOf('"{');
const r = j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(s.slice(j, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
const n = Number(process.argv[3]) || 60;
const rows = r.rows || [];
const cols = r.cols || [];
const at = (k) => cols.indexOf(k);
const med = (v) => (v.length ? v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)] : NaN);
console.log(`${r.name}: ${rows.length} frames, cols ${cols.join(',')}`);
for (let k = 0; k < rows.length; k += n) {
  const part = rows.slice(k, k + n);
  const t = part.map((x) => x[at('total')]);
  const sc = part.map((x) => x[at('scene')]);
  const z = part.map((x) => x[at('z')]);
  console.log(`${String(k).padStart(5)} z ${Math.round(z[0])}-${Math.round(z[z.length - 1])}  total ${med(t).toFixed(2)} (max ${Math.max(...t).toFixed(2)})  scene ${med(sc).toFixed(2)}`);
}
