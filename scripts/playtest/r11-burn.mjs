// Round 11, the perf0 lane: an r11-matrix.js `burn` probe (a paused run, the same picture each frame, beside 0 to N
// spinning workers of the probe's own): per window, the GPU's time for the frame, the frame interval and the misses.
//   node scripts/playtest/r11-burn.mjs <probe.json> [...]
import { readFileSync } from 'node:fs';
const read = (f) => {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  return q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const pct = (a, p) => { const s = a.filter((x) => x != null && x >= 0).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
for (const f of process.argv.slice(2)) {
  const R = read(f);
  const L = R.L;
  console.log(`${f.split(/[\\/]/).pop()}: tier ${R.meta.tier}, ${R.meta.mountain}, scale ${R.meta.scale}`);
  const by = new Map();
  for (const [k, [a, b]] of Object.entries(R.windows)) {
    if (!k.startsWith('burn')) continue;
    const n = Number(k.slice(4).split('#')[0]);
    const g = L.gpu.slice(a, b);
    const d = L.dts.slice(a, b);
    const cb = L.cpu.slice(a, b);
    const tot = d.reduce((x, y) => x + y, 0);
    const row = { k, gpu50: pct(g, 0.5), gpu90: pct(g, 0.9), cb50: pct(cb, 0.5), fps: +((d.length * 1000) / tot).toFixed(1), over21: d.filter((x) => x > 21).length, n: d.length };
    console.log(`  ${k.padEnd(10)} workers ${n}: GPU p50 ${row.gpu50} p90 ${row.gpu90} ms | callback p50 ${row.cb50} | ${row.fps} fps, ${row.over21} of ${row.n} over 21 ms`);
    const e = by.get(n) || { g: [], o: 0, n: 0 };
    e.g.push(...g);
    e.o += row.over21;
    e.n += row.n;
    by.set(n, e);
  }
  for (const [n, e] of [...by].sort((a, b) => a[0] - b[0])) console.log(`  all windows with ${n} busy workers: GPU p50 ${pct(e.g, 0.5)} p90 ${pct(e.g, 0.9)} ms, ${e.o} of ${e.n} frames over 21 ms`);
}
