// Round 12, the g1 lane: G6's yardstick, step 3 of 3 (notes/r12-g1.md, "G6's yardstick"). Reads g6.sh's folder and
// pairs the two builds: on each mountain, each ABBA block's B pages against its A pages (the mean of each side's two
// pages), so a block's difference is taken in the same minutes of the machine. Prints, by mountain and over all, the
// mean B - A of a frame's script (ms at 1x: the throttled time over the throttle) and of the GPU's frame (ms), with a
// 95% interval across blocks (Student's t), and the frame rate. G6's budget: milestones 1 to 4 add at most 0.3 ms a
// frame at Low. A difference whose interval holds 0.3 cannot say the budget is kept or broken. (A session page,
// g6.js `mode: 'session'`, gives a row for each part of its timed runs: the pilot's ride, the finish, the results'
// first seconds; each part's frames pooled over the runs. Round 12, the m2 lane: and a row for each part over every
// mountain's blocks, "all, ride" and so on, and each session page's runs: the mountain, the piece the pilot won or lost,
// the Run Again button it pinned.)
//   node scripts/playtest/g6/g6-digest.mjs <out-dir> [--json]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: g6-digest.mjs <out-dir> [--json]');
  process.exit(1);
}
const T95 = [NaN, 12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131];
const pages = [];
for (const f of readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x))) {
  try {
    const j = readOut(readFileSync(join(dir, f), 'utf8'));
    const [, m, r, , side] = /^m(\d+)-r(\d+)-(\d)([ab])/.exec(f);
    if (j.mode === 'session') {
      ['ride', 'finish', 'results'].forEach((part, i) => {
        const pt = j.parts?.[part];
        if (pt) pages.push({ f, m: +m + (i + 1) / 10, r: +r, side, j: { ...pt, meta: { ...j.meta, mountain: `${j.runs?.[0]?.mountain ?? m}, ${part}` }, errors: j.errors } });
      });
    } else pages.push({ f, m: +m, r: +r, side, j });
  } catch {
    console.error('unreadable: ' + f);
  }
}
// (playwright-cli's --raw output is the JSON text, or that text as one JSON string.)
function readOut(t) {
  const i = t.indexOf('{"');
  const j = t.indexOf('"{');
  return j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(t.slice(j, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
}
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const ci = (d) => {
  if (d.length < 2) return { mean: d.length ? mean(d) : NaN, half: NaN, n: d.length };
  const m = mean(d);
  const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (d.length - 1));
  return { mean: m, half: (T95[d.length - 1] ?? 1.96) * (sd / Math.sqrt(d.length)), n: d.length };
};
const pick = (pg, k, q) => (pg.j[k] ? pg.j[k][q] : NaN);
const rows = [];
const all = { script: [], scriptP95: [], gpu: [], gpuP95: [], fps: [] };
const byPart = {};
for (const m of [...new Set(pages.map((p) => p.m))].sort((a, b) => a - b)) {
  const d = { script: [], scriptP95: [], gpu: [], gpuP95: [], fps: [] };
  const side = { a: [], b: [] };
  for (const r of [...new Set(pages.filter((p) => p.m === m).map((p) => p.r))]) {
    const blk = pages.filter((p) => p.m === m && p.r === r);
    const A = blk.filter((p) => p.side === 'a');
    const B = blk.filter((p) => p.side === 'b');
    if (!A.length || !B.length) continue;
    side.a.push(...A);
    side.b.push(...B);
    const diff = (k, q) => mean(B.map((p) => pick(p, k, q))) - mean(A.map((p) => pick(p, k, q)));
    d.script.push(diff('script1x', 'mean'));
    d.scriptP95.push(diff('script1x', 'p95'));
    d.gpu.push(diff('gpu', 'p50'));
    d.gpuP95.push(diff('gpu', 'p95'));
    d.fps.push(mean(B.map((p) => p.j.fps)) - mean(A.map((p) => p.j.fps)));
  }
  for (const k in d) all[k].push(...d[k]);
  const part = Math.round((m % 1) * 10);
  if (part) {
    const bp = (byPart[part] ??= { script: [], scriptP95: [], gpu: [], gpuP95: [], fps: [] });
    for (const k in d) bp[k].push(...d[k]);
  }
  const lvl = (S, k, q) => (S.length ? mean(S.map((p) => pick(p, k, q))) : NaN);
  rows.push({
    m,
    mountain: (side.a[0] || side.b[0])?.j.meta?.mountain,
    pages: side.a.length + side.b.length,
    a: { script: lvl(side.a, 'script1x', 'mean'), gpu: lvl(side.a, 'gpu', 'p50'), fps: side.a.length ? mean(side.a.map((p) => p.j.fps)) : NaN },
    b: { script: lvl(side.b, 'script1x', 'mean'), gpu: lvl(side.b, 'gpu', 'p50'), fps: side.b.length ? mean(side.b.map((p) => p.j.fps)) : NaN },
    diff: Object.fromEntries(Object.entries(d).map(([k, v]) => [k, ci(v)])),
  });
}
const total = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, ci(v)]));
const notes = pages.filter((p) => (p.j.errors || []).length || p.j.meta?.tier !== 'low').map((p) => `${p.f}: tier ${p.j.meta?.tier}, ${(p.j.errors || []).length} console errors or warnings`);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ rows, total, notes }, null, 1));
  process.exit(0);
}
const f = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : '-');
const pm = (c) => `${c.mean >= 0 ? '+' : ''}${f(c.mean)} ± ${f(c.half)}`;
console.log('| mountain | pages | script a / b (ms at 1x, mean) | B - A script | B - A script p95 | GPU a / b (median) | B - A GPU | B - A GPU p95 | fps a / b |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const r of rows)
  console.log(`| ${r.mountain ?? r.m} | ${r.pages} | ${f(r.a.script, 3)} / ${f(r.b.script, 3)} | ${pm(r.diff.script)} | ${pm(r.diff.scriptP95)} | ${f(r.a.gpu)} / ${f(r.b.gpu)} | ${pm(r.diff.gpu)} | ${pm(r.diff.gpuP95)} | ${f(r.a.fps, 1)} / ${f(r.b.fps, 1)} |`);
for (const [part, d] of Object.entries(byPart)) {
  const c = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, ci(v)]));
  console.log(`| all, ${['', 'ride', 'finish', 'results'][part]} | ${c.script.n} blocks | | ${pm(c.script)} | ${pm(c.scriptP95)} | | ${pm(c.gpu)} | ${pm(c.gpuP95)} | ${pm(c.fps)} fps |`);
}
console.log(`| all | ${pages.length} | | ${pm(total.script)} | ${pm(total.scriptP95)} | | ${pm(total.gpu)} | ${pm(total.gpuP95)} | ${pm(total.fps)} fps |`);
console.log('\n(± is a 95% interval across ABBA blocks. The budget is +0.3 ms a frame at Low.)');
if (notes.length) console.log('\nPages to look at:\n' + notes.join('\n'));
const stories = [];
for (const f of readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x)).sort()) {
  try {
    const j = readOut(readFileSync(join(dir, f), 'utf8'));
    if (j.mode !== 'session') continue;
    stories.push(`${f}: ` + (j.runs || []).map((r) => `run ${r.run} ${r.mountain}${r.button !== undefined && r.button !== null ? ` (button ${r.button})` : ''}${r.piece ? `, ${r.piece.key} ${r.piece.result ?? 'undecided'}${r.piece.at !== null ? ' @' + r.piece.at : ''}` : ''}, ${r.end ? (r.end.finished ? 'finished' : r.end.crashed ? 'crashed' : r.end.phase) : r.error || '?'}${r.ride && r.ride.dt ? `, ride ${(r.ride.dt.n / (r.ride.fps || 1)).toFixed(0)} s` : ''}`).join('; '));
  } catch {}
}
if (stories.length) console.log('\nSession pages, run by run:\n' + stories.join('\n'));
