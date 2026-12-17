// Round 12, the m2b lane: what each side draws in each part of a session, from g6.js's `draws: true` (each frame's draw
// calls and triangles, every render call of the frame summed). For each mountain and side: each part's draw calls and
// triangles (the median of each timed run's median, and the runs' range) beside its GPU median, so a part that costs
// more on one build can be read against what it drew. Pages without draws are skipped.
//   node scripts/r12/m2b-draws.cjs <session-dir> [--runs]
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const perRun = process.argv.includes('--runs');
if (!dir) {
  console.error('usage: m2b-draws.cjs <session-dir> [--runs]');
  process.exit(1);
}
const med = (v) => {
  const s = v.filter((x) => x != null).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const PARTS = ['ride', 'line', 'results', 'start'];
const rows = {};
for (const f of fs.readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x)).sort()) {
  let r;
  try {
    r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (typeof r === 'string') r = JSON.parse(r);
  } catch {
    continue;
  }
  const side = f.match(/([ab])\.json$/)[1];
  for (const run of r.runs || []) {
    if (!run.timed) continue;
    const key = `${run.mountain}`;
    rows[key] = rows[key] || {};
    for (const part of PARTS) {
      const x = run[part];
      if (!x || !x.draws) continue;
      const k = `${part}|${side}`;
      (rows[key][k] = rows[key][k] || []).push({ f, run: run.run, calls: x.draws.calls.p50, tris: x.draws.tris.p50, callsP95: x.draws.calls.p95, gpu: x.gpu ? x.gpu.p50 : null });
    }
  }
}
for (const [m, parts] of Object.entries(rows)) {
  if (!Object.keys(parts).length) continue;
  console.log(`\n## ${m}\n`);
  console.log('| part | runs a / b | draw calls a / b (median; range) | triangles a / b (median, thousands) | GPU median a / b |');
  console.log('|---|---|---|---|---|');
  for (const part of PARTS) {
    const a = parts[`${part}|a`] || [];
    const b = parts[`${part}|b`] || [];
    if (!a.length && !b.length) continue;
    const rng = (v, k) => (v.length ? `${Math.min(...v.map((x) => x[k]))}-${Math.max(...v.map((x) => x[k]))}` : '-');
    const kt = (v) => (v == null ? '-' : (v / 1000).toFixed(1));
    console.log(`| ${part} | ${a.length} / ${b.length} | ${med(a.map((x) => x.calls))} / ${med(b.map((x) => x.calls))} (${rng(a, 'calls')}; ${rng(b, 'calls')}) | ${kt(med(a.map((x) => x.tris)))} / ${kt(med(b.map((x) => x.tris)))} | ${med(a.map((x) => x.gpu))} / ${med(b.map((x) => x.gpu))} |`);
    if (perRun) for (const x of [...a, ...b]) console.log(`|   ${x.f} run ${x.run} | | ${x.calls} (p95 ${x.callsP95}) | ${kt(x.tris)} | ${x.gpu} |`);
  }
}
