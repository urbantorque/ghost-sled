// Round 12, the g1 lane (G3, notes/r12-g1.md): a session probe's hitches by moment. The probe is r11-matrix.js's
// `memory` kind with `gc: false` (a session as a player sits it: the GC left to the page) from a fresh profile, five
// runs: Ride from the title, Run Again, Run Again, a switch (home, the Daily, Ride), Run Again; each run ridden
// `seconds`, carried to the line, its results held `resultsHold` ms. This reads its ledger (every frame's interval and
// phase, the long frames with what WebGL did in them, the Long Animation Frames with their scripts, the workers, the
// timed calls) and puts each frame to a moment: the load and the title, the first press, each run's start by how it
// was reached (first, again, switch), the run, its finish, the results' first half second and the rest, the title on a
// switch. For each: frames, over 33 / 50 / 100 ms, the longest, and the largest frames with their causes.
//   node scripts/playtest/g1/session-digest.mjs <probe.json> [--json] [--top N]
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const asJson = process.argv.includes('--json');
const ti = process.argv.indexOf('--top');
const TOP = ti > 0 ? Number(process.argv[ti + 1]) : 3;
const raw = readFileSync(file, 'utf8');
/** playwright-cli's raw output: the probe's JSON, or a JSON string of it. */
function readOut(s) {
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
}
const R = readOut(raw);
const L = R.L;
const n = L.dts.length;
// Phase codes (r11-matrix.js tick): 0 boot, 1 run, 2 title, 3 results, 4 crashed or finished, 5 reel, 6 photo, 7 garage.
const ph = L.ph;
const ft = L.ft;
const dts = L.dts;
const moment = new Array(n).fill('');
const titleAt = R.marks.title ?? 0;
for (let i = 0; i < n; i++) moment[i] = i < titleAt ? 'load' : ph[i] === 2 ? 'title' : '';
// Runs: each stretch of phase 1, by how it was reached (what came before it: the title, or the results).
const runs = [];
for (let i = 0; i < n; i++) {
  if (ph[i] === 1 && (i === 0 || ph[i - 1] !== 1)) {
    let j = i;
    while (j < n && ph[j] === 1) j++;
    let k = i - 1;
    while (k >= 0 && (ph[k] === 0 || ph[k] === 4)) k--;
    const from = k < 0 ? 'load' : ph[k] === 3 ? 'again' : ph[k] === 2 ? (runs.length === 0 ? 'first' : 'switch') : 'other';
    runs.push({ a: i, b: j, from });
    i = j - 1;
  }
}
const carries = Object.entries(R.marks)
  .filter(([k]) => /^carry\d+$/.test(k))
  .map(([, v]) => v)
  .sort((x, y) => x - y);
runs.forEach((r, ri) => {
  const startEnd = r.a + 1;
  let end1s = r.a;
  while (end1s < r.b && ft[end1s] - ft[r.a] < 1000) end1s++;
  const carry = carries.find((c) => c > r.a && c <= r.b) ?? r.b;
  for (let i = r.a; i < r.b; i++) moment[i] = i < end1s ? `start:${r.from}` : i < carry ? 'run' : 'carry';
  r.n = ri + 1;
  void startEnd;
});
// The finish and the results: phase 4, then phase 3's first half second and the rest.
for (let i = 0; i < n; i++) {
  if (ph[i] === 4) moment[i] = 'finish';
  if (ph[i] === 3 && (i === 0 || ph[i - 1] !== 3)) {
    let j = i;
    while (j < n && ph[j] === 3) {
      moment[j] = ft[j] - ft[i] < 500 ? 'results:0.5s' : 'results';
      j++;
    }
    i = j - 1;
  }
}
// The first press: the click to the run's first frame (the title's frames after the click).
const clickAt = R.marks.clickAt;
if (clickAt != null) for (let i = 0; i < n; i++) if (ph[i] === 2 && ft[i] >= clickAt && moment[i] === 'title') moment[i] = 'press';
for (let i = 0; i < n; i++) if (!moment[i]) moment[i] = `ph${ph[i]}`;

const long = new Map(L.long.map((x) => [x.i, x]));
const loafAt = (i) => {
  // A Long Animation Frame ending where this frame's interval ends (the frame's work), within its span.
  const t1 = ft[i];
  const t0 = t1 - dts[i];
  return L.loaf.filter((f) => f.t + f.dur > t0 - 1 && f.t < t1 + 1);
};
const callsAt = (i) => (L.calls || []).filter((c) => c.i === i || c.i === i - 1);
const ORDER = ['load', 'title', 'press', 'start:first', 'start:again', 'start:switch', 'run', 'carry', 'finish', 'results:0.5s', 'results'];
const by = new Map();
for (let i = 1; i < n; i++) {
  const m = moment[i];
  if (!by.has(m)) by.set(m, []);
  by.get(m).push(i);
}
const out = [];
for (const m of [...ORDER, ...[...by.keys()].filter((k) => !ORDER.includes(k))]) {
  const idx = by.get(m);
  if (!idx) continue;
  const d = idx.map((i) => dts[i]).filter((x) => x < 5000);
  const s = [...d].sort((a, b) => a - b);
  const q = (p) => (s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null);
  const worst = [...idx].filter((i) => dts[i] < 5000).sort((a, b) => dts[b] - dts[a]).slice(0, TOP);
  out.push({
    moment: m,
    frames: d.length,
    p50: q(0.5),
    p95: q(0.95),
    over33: d.filter((x) => x > 33.4).length,
    over50: d.filter((x) => x > 50).length,
    over100: d.filter((x) => x > 100).length,
    longest: s[s.length - 1] ?? null,
    worst: worst.map((i) => {
      const lg = long.get(i) || {};
      const lf = loafAt(i);
      const scripts = lf
        .flatMap((f) => f.scripts || [])
        .sort((a, b) => b.dur - a.dur)
        .slice(0, 3)
        .map((x) => `${x.fn || x.inv}${x.url ? '@' + x.url : ''} ${x.dur}`);
      const style = lf.reduce((a, f) => a + (f.style || 0), 0);
      return { i, at: +(ft[i] / 1000).toFixed(2), dt: dts[i], run: (runs.find((r) => i >= r.a && i < r.b + 400) || {}).n ?? null, acc: lg.acc, programs: lg.programs, scripts, style: +style.toFixed(1), calls: callsAt(i).map((c) => `${c.f} ${c.ms}`) };
    }),
  });
}
const workers = (L.workers || []).map((w) => ({ t0: w.t0, end: w.end, url: w.url, ph: w.ph, kinds: w.kinds.slice(0, 6) }));
const res = { file, wall: R.wall, meta: R.meta, plan: R.cfg.plan, runs: runs.map((r) => ({ n: r.n, from: r.from, frames: r.b - r.a })), rows: R.marks.rows, moments: out, workers, errors: R.errors };
if (asJson) {
  console.log(JSON.stringify(res, null, 1));
} else {
  console.log(`${file}\n  tier ${R.meta.tier} at ${R.meta.size?.join('x')}, ${runs.length} runs (${runs.map((r) => r.from).join(', ')}), wall ${(R.wall / 1000).toFixed(0)} s, errors ${R.errors.length}`);
  for (const r of R.marks.rows || []) console.log(`  run ${r.run} ${r.plan} on ${r.m}: p50 ${r.p50} p95 ${r.p95} over50 ${r.over50}, heap ${r.heapMB} MB, programs ${r.programs}`);
  console.log('  moment          frames   p50    p95  >33 >50 >100 longest');
  for (const o of out) {
    console.log(`  ${o.moment.padEnd(15)} ${String(o.frames).padStart(6)} ${String(o.p50).padStart(6)} ${String(o.p95).padStart(6)} ${String(o.over33).padStart(4)} ${String(o.over50).padStart(3)} ${String(o.over100).padStart(4)} ${String(o.longest).padStart(7)}`);
    for (const w of o.worst) if (w.dt > 33.4) console.log(`      ${w.dt} ms at ${w.at} s (run ${w.run}) ${w.acc ? JSON.stringify(w.acc) : ''} ${w.scripts.join(' | ')}${w.style ? ` style ${w.style}` : ''}${w.calls.length ? ' calls ' + w.calls.join(', ') : ''}`);
  }
  console.log(`  workers: ${workers.map((w) => `${w.url}@${(w.t0 / 1000).toFixed(1)}-${w.end ? (w.end / 1000).toFixed(1) : 'on'}`).join(', ')}`);
}
