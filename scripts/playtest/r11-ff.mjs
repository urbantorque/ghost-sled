// Round 11, the perf0 lane: the run's first frame in parts, from an r11-matrix.js probe with `timers` (and a trace): the
// frames from the click on Ride to the run's tenth, each with its interval, the GPU's time, the frame callback's, the
// shader waits and uploads in it, the timed App methods that fell in it (ms), and the Long Animation Frames over it with
// their scripts. With the trace, r11-digest.mjs names the rest (CPU samples by source function).
//   node scripts/playtest/r11-ff.mjs <probe.json>
import { readFileSync } from 'node:fs';
const s = readFileSync(process.argv[2], 'utf8');
const q = s.indexOf('"{');
const o = s.indexOf('{"');
const R = q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
const L = R.L;
const first = L.ph.indexOf(1);
console.log(`${process.argv[2].split(/[\\/]/).pop()}: tier ${R.meta.tier}, ${R.meta.mountain}; the run's first frame is #${first}; click at page ${R.marks.clickAt} ms`);
const calls = L.calls || [];
for (let i = Math.max(0, first - 2); i < Math.min(L.dts.length, first + 10); i++) {
  const lg = L.long.find((x) => x.i === i);
  const acc = lg ? Object.entries(lg.acc).map(([k, [ms, n]]) => `${k} ${ms}/${n}`).join(' ') : '';
  const here = calls.filter((c) => c.i === i);
  const by = new Map();
  for (const c of here) by.set(c.f, (by.get(c.f) || 0) + c.ms);
  const parts = [...by].sort((a, b) => b[1] - a[1]).map(([f, ms]) => `${f} ${ms.toFixed(1)}`).join(', ');
  const t1 = L.ft ? L.ft[i] : null;
  const lf = t1 ? L.loaf.filter((x) => x.t + x.dur >= t1 - L.dts[i] && x.t <= t1) : [];
  const lfs = lf.map((x) => `LoAF ${x.dur} (style ${x.style}): ` + x.scripts.sort((a, b) => b.dur - a.dur).slice(0, 4).map((y) => `${y.inv} ${y.dur}`).join('; ')).join(' | ');
  console.log(`#${i} ${['other', 'run', 'title', 'results', 'end', 'reel', 'photo', 'garage'][L.ph[i]]} dt ${L.dts[i]} gpu ${L.gpu[i] ?? '-'} cb ${L.cpu[i] ?? '-'} ${acc ? '[' + acc + ']' : ''}\n     ${parts}${lfs ? '\n     ' + lfs : ''}`);
}
