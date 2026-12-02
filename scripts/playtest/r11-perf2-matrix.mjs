// Round 11, the perf2 lane: the every-mode matrix's rows from r11-matrix.js probes (kept frames). For each probe: the
// tier and the place, the run's start (the longest of the frames from the click on Ride to the sixth frame of the
// run), then the run itself (fps, p95, frames over 33, 50 and 100 ms, the longest), the GPU's frame (p50, p95) and the
// frame callback's (p50, p95), and the longest frames of the whole probe from the title on, each with the Long
// Animation Frame's scripts that held it. Frames the probe made itself (its puts and pins, and the 1.5 s after each)
// are left out of the run's figures.
//   node scripts/playtest/r11-perf2-matrix.mjs <probe.json>... [--md]
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const read = (f) => {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const q = (arr, p) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(p * arr.length))] : null);
const rows = [];
for (const f of files) {
  let R;
  try {
    R = read(f);
  } catch (e) {
    rows.push(`| ${basename(f, '.json')} | unreadable |`);
    continue;
  }
  const L = R.L;
  if (!L || !L.dts) {
    rows.push(`| ${basename(f, '.json')} | no frames kept |`);
    continue;
  }
  const d = L.dts;
  const t0 = R.marks.title ?? 0;
  const ride = R.marks.ride ?? t0;
  const run = R.marks.run ?? ride;
  // (The probe's own moves: a put or a pin teleports the sled; their frames and 1.5 s after are not the game's.)
  const skip = new Uint8Array(d.length);
  for (const [k, v] of Object.entries(R.marks)) {
    if (!/^(sp\d|at$|carry|finish$)/.test(k) || typeof v !== 'number') continue;
    let ms = 0;
    for (let i = v; i < d.length && ms < 1500; i++) {
      skip[i] = 1;
      ms += d[i];
    }
  }
  const startEnd = Math.min(d.length, run + 6);
  let start = 0;
  for (let i = ride; i < startEnd; i++) start = Math.max(start, d[i]);
  // (The run: every frame the probe kept from the sixth of the run on, in the run phase or its finish, not skipped.)
  const runFrames = [];
  const gpu = [];
  const cpu = [];
  for (let i = startEnd; i < d.length; i++) {
    if (skip[i] || !(L.ph[i] === 1 || L.ph[i] === 4)) continue;
    runFrames.push(d[i]);
    if (L.gpu[i] != null && L.gpu[i] >= 0) gpu.push(L.gpu[i]);
    if (L.cpu[i] != null) cpu.push(L.cpu[i]);
  }
  const s = [...runFrames].sort((a, b) => a - b);
  const g = gpu.sort((a, b) => a - b);
  const c = cpu.sort((a, b) => a - b);
  const total = runFrames.reduce((a, b) => a + b, 0);
  const fps = total ? ((runFrames.length * 1000) / total).toFixed(1) : '-';
  // (The longest frames from the title on, the probe's own left out, each with what held it.)
  const worst = [];
  for (let i = t0; i < d.length; i++) if (!skip[i] && d[i] > 50) worst.push(i);
  worst.sort((a, b) => d[b] - d[a]);
  const why = (i) => {
    const t = L.ft[i];
    const lo = (L.loaf || []).filter((e) => e.t + e.dur >= t - d[i] - 2 && e.t <= t + 2).sort((a, b) => b.dur - a.dur)[0];
    const ph = ['?', 'run', 'title', 'results', 'end', 'reel', 'photo', 'garage'][L.ph[i]] ?? '?';
    const sc = lo ? lo.scripts.slice().sort((a, b) => b.dur - a.dur).slice(0, 2).map((x) => `${x.fn || x.inv}${x.dur ? ' ' + Math.round(x.dur) : ''}`).join(', ') : '';
    return `${Math.round(d[i])} (${ph}${i >= ride && i < startEnd ? ', the start' : ''}${L.gpu[i] > 30 ? ', GPU ' + Math.round(L.gpu[i]) : ''}${sc ? ': ' + sc : ''})`;
  };
  rows.push(
    `| ${basename(f, '.json')} | ${R.meta.tier} | ${R.meta.mountain ?? ''}${R.meta.mood ? ' mood ' + R.meta.mood : ''} | ${Math.round(start)} | ${fps} | ${q(s, 0.95) ?? '-'} | ${s.filter((x) => x > 33.4).length} / ${s.filter((x) => x > 50).length} / ${s.filter((x) => x > 100).length} | ${s.length ? Math.round(s[s.length - 1]) : '-'} | ${g.length ? q(g, 0.5) + ' / ' + q(g, 0.95) : '-'} | ${c.length ? q(c, 0.5) + ' / ' + q(c, 0.95) : '-'} | ${worst.slice(0, 3).map(why).join('; ')} | ${(R.errors || []).length} |`,
  );
}
console.log('| probe | tier | place | the start (ms) | fps | p95 | over 33 / 50 / 100 | longest | GPU p50 / p95 | callback p50 / p95 | longest frames from the title on | console |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(r);
