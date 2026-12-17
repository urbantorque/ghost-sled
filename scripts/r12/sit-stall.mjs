// Round 12, the sitting (notes/r12-sit.md): is a probe's try stalled? DECISIONS 487 found every timed take on this
// laptop stalled from about 20:36 on 17 December (a control on the old build too). The main lane's rule for the sitting:
// a frame gap over 1 s, or a probe whose own clock runs more than 5% over what it should, marks the try stalled. Read
// here as:
//   - a gap: a frame interval over 1,000 ms in the probe's measured frames (the run's frames for a ride; the session
//     from the first title on; the kept window for a cruise page; after Ride is in the page for a load round). A gap
//     whose frame the ledger shows spent mostly in WebGL's program waits (compile, link, the status queries) is the
//     game's own (DECISIONS 447: a first visit's 1.1 to 1.5 s wait on one program), and is named, not counted;
//   - the clock: the page's time against the sim's. The app feeds the sim at most 100 ms a frame (app.ts frame), so the
//     frames' time past that clamp is time the page took and the sim did not: over 5% of the frames' time, stalled.
//     (A cruise page keeps only a summary of its frames, so its clamp is bounded from above by over50 x (max - 100).)
// Prints "ok | ..." or "stalled | <why> | ...", the probe's own figure after it.
//   node scripts/r12/sit-stall.mjs <probe.json>
import { readFileSync } from 'node:fs';

const f = process.argv[2];
let R;
try {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  R = q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
} catch (e) {
  console.log(`unreadable | ${String(e).slice(0, 100)}`);
  process.exit(0);
}
if (R.error) {
  console.log(`unreadable | ${R.error}`);
  process.exit(0);
}
const why = [];
let fig = '';
const med = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : null;
};
const q95 = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(0.95 * s.length))] : null;
};
/** The frames i in idx: the gaps over 1 s (bar the game's own program waits) and the clamp's share. */
const check = (L, idx) => {
  const d = idx.map((i) => L.dts[i]);
  if (!d.length) {
    why.push('no frames');
    return;
  }
  const sum = d.reduce((a, b) => a + b, 0);
  const clamped = d.reduce((a, b) => a + Math.max(0, b - 100), 0);
  const gl = new Map((L.long || []).map((x) => [x.i, x]));
  const own = [];
  for (const i of idx) {
    if (L.dts[i] <= 1000) continue;
    const e = gl.get(i);
    const acc = e && e.acc ? e.acc : {};
    const waits = ['compile', 'link', 'query'].reduce((a, k) => a + (acc[k] ? acc[k][0] : 0), 0);
    if (waits > 0.5 * L.dts[i]) own.push(Math.round(L.dts[i]));
    else why.push(`gap ${Math.round(L.dts[i])} ms`);
  }
  if (own.length) fig += ` | the game's own program wait ${own.join(', ')} ms`;
  if (clamped > 0.05 * sum) why.push(`clock ${((100 * clamped) / sum).toFixed(1)}% past the clamp`);
  fig += ` | frames ${d.length}, past the clamp ${((100 * clamped) / sum).toFixed(2)}%, max ${Math.round(Math.max(...d))}`;
};

if (R.rounds) {
  // A load probe.
  for (const r of R.rounds) if (r.gapAfterRide > 1000) why.push(`gap ${r.gapAfterRide} ms after Ride`);
  fig = `ride works ${R.rounds.map((r) => r.runAt).join(', ')} (median ${med(R.rounds.map((r) => r.runAt))}); first frame ${med(R.rounds.map((r) => r.ff))}; longest gap after Ride ${Math.max(...R.rounds.map((r) => r.gapAfterRide ?? 0))}`;
} else if (R.rows) {
  // r10-smooth's memory: each run's ride.
  const sum = R.rows.reduce((a, r) => a + (r.sumMs || 0), 0);
  const cl = R.rows.reduce((a, r) => a + (r.clampedMs || 0), 0);
  for (const r of R.rows) if (r.max > 1000) why.push(`gap ${Math.round(r.max)} ms in run ${r.run}`);
  if (cl > 0.05 * sum) why.push(`clock ${((100 * cl) / sum).toFixed(1)}% past the clamp`);
  fig = `runs ${R.rows.length}, heap ${R.rows[0]?.heapMB} to ${R.rows[R.rows.length - 1]?.heapMB} MB, past the clamp ${sum ? ((100 * cl) / sum).toFixed(2) : '?'}%`;
} else if (R.res) {
  // hz (a virtual clock: nothing to stall) or hzreal.
  for (const [hz, x] of Object.entries(R.res)) {
    if (x.max > 1000) why.push(`gap ${Math.round(x.max)} ms at ${hz} Hz`);
    if (x.framesSumMs && x.clampedMs > 0.05 * x.framesSumMs) why.push(`clock past the clamp at ${hz} Hz`);
  }
  fig = Object.entries(R.res).map(([hz, x]) => `${hz}: ${x.fps ?? (x.rows ? x.rows.length + ' rows' : '?')}`).join(', ');
} else if (R.gpu !== undefined && R.dt !== undefined && !R.L) {
  // A g6.js cruise page.
  const d = R.dt;
  if (!d) why.push('no frames');
  else {
    if (d.max > 1000) why.push(`gap ${Math.round(d.max)} ms`);
    const bound = d.max > 100 ? R.over50 * (d.max - 100) : 0;
    if (bound > 0.05 * d.n * d.mean) why.push(`clock up to ${((100 * bound) / (d.n * d.mean)).toFixed(1)}% past the clamp`);
    fig = `tier ${R.meta?.tier}, gpu p50 ${R.gpu?.p50} p95 ${R.gpu?.p95} (${R.gpu?.n}), frames ${d.n}, max ${d.max}, fps ${R.fps}`;
  }
} else if (R.L && R.marks && R.marks.alloc !== undefined) {
  // r11-matrix.js alloc: the sampled window's frames.
  const [a, b] = R.windows && R.windows.alloc ? R.windows.alloc : [0, R.L.dts.length];
  check(R.L, Array.from({ length: b - a }, (_, k) => a + k));
  fig = `${((R.marks.alloc.totalBytes / R.marks.alloc.seconds) / 1048576).toFixed(2)} MB a second` + fig;
} else if (R.L && R.marks && R.cfg && R.cfg.kind) {
  // r11-matrix.js (a session, a mode): from the first title on.
  const t = R.marks.title ?? 0;
  check(R.L, Array.from({ length: R.L.dts.length - t }, (_, k) => t + k));
  const over50 = R.L.dts.slice(t).filter((x) => x > 50).length;
  fig = `${R.cfg.kind}, over 50 ms after the title ${over50}` + fig;
} else if (R.L) {
  // r10-smooth ride: the run's frames, each run's first 5 s left out as r10-smooth-bars.mjs leaves them out of Low and
  // the 60 fps rows (a run's start at 6x holds the game's own long tasks: 700 ms in round 11's quiet sitting).
  const idx = [];
  let t = 0;
  for (let i = 0; i < R.L.dts.length; i++) {
    if (R.L.ph[i] !== 1) {
      t = -1;
      continue;
    }
    t = t < 0 ? R.L.dts[i] : t + R.L.dts[i];
    if (t >= 5000) idx.push(i);
  }
  check(R.L, idx);
  const d = idx.map((i) => R.L.dts[i]);
  fig = `tier ${R.meta?.tier} aa ${R.meta?.antialias}, ${R.meta?.mountain}, p50 ${med(d)} p95 ${q95(d)}` + fig;
} else why.push('no frames kept');
console.log(`${why.length ? 'stalled | ' + why.join(', ') : 'ok'} | ${fig}${R.errors && R.errors.length ? ` | errors ${R.errors.length}: ${String(R.errors[0]).slice(0, 80)}` : ''}`);
