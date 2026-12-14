// Round 12, the m2 lane: the sharp bar, read (notes/r12-m2.md, "The sharp bar, as the brief writes it"). After
// scripts/playtest/g6/g6.sh's cruise pages at 1920x1080 on Medium, whole runs (g6.js `toFinish`), the scaler pinned at
// 0.85 (`scaleIdx: 1`) or free (`scaler: 'free'`). The bar (the brief's section 2): the picked tier holds 60 fps, a p95
// of 17.5 ms or less, at 0.85 of full size or more, on Pinecrest, Frostfang and the Old Run. For each page and each
// mountain's side (the mean of its pages): the frame interval's median and p95 (the bar as written), the GPU's median
// and p95 by the game's own query (what the scaler reads), the share of frames over 17.5 ms both ways, frames over
// 50 ms, the frame rate, and with the scaler free the share of frames at each size and the GPU's p95 at each.
//   node scripts/r12/m2-sharp.mjs <out-dir> [--json]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: m2-sharp.mjs <out-dir> [--json]');
  process.exit(1);
}
const readOut = (t) => {
  const i = t.indexOf('{"');
  const j = t.indexOf('"{');
  return j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(t.slice(j, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const NAMES = ['Pinecrest', 'Frostfang', 'Ember Ridge', 'Sakura', 'Lanternfall', 'the Old Run', 'Gullhaven', 'Gablefall'];
const pages = [];
for (const f of readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x)).sort()) {
  try {
    const j = readOut(readFileSync(join(dir, f), 'utf8'));
    const [, m, r, , side] = /^m(\d+)-r(\d+)-(\d)([ab])/.exec(f);
    pages.push({ f, m: +m, r: +r, side, j });
  } catch (e) {
    console.error('unreadable: ' + f + ' ' + String(e).slice(0, 80));
  }
}
const fx = (x, n = 1) => (Number.isFinite(x) ? x.toFixed(n) : '-');
const pct = (a, b) => (b ? (100 * a) / b : NaN);
const row = (p) => {
  const j = p.j;
  const n = j.dt ? j.dt.n : 0;
  const scales = j.scales || {};
  const tot = Object.values(scales).reduce((a, b) => a + b, 0);
  const share = Object.fromEntries(Object.entries(scales).map(([k, v]) => [k, pct(v, tot)]));
  const at = (k) => j.byScale && j.byScale[k] && j.byScale[k].gpu ? j.byScale[k].gpu.p95 : NaN;
  return {
    f: p.f,
    m: p.m,
    side: p.side,
    span: `${j.z0} to ${j.z1} of ${j.finishZ}`,
    n,
    fps: j.fps,
    dt50: j.dt ? j.dt.p50 : NaN,
    dt95: j.dt ? j.dt.p95 : NaN,
    over17: pct(j.over17, n),
    over50: j.over50,
    g50: j.gpu ? j.gpu.p50 : NaN,
    g95: j.gpu ? j.gpu.p95 : NaN,
    gOver17: pct(j.gpuOver17, j.gpu ? j.gpu.n : 0),
    at1: share['1'] ?? 0,
    at85: share['0.85'] ?? 0,
    g95at1: at('1'),
    g95at85: at('0.85'),
    tier: j.meta && j.meta.tier,
    canvas: j.meta && j.meta.canvas ? j.meta.canvas.join('x') : '',
    errors: (j.errors || []).length,
  };
};
const rows = pages.map(row);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 1));
  process.exit(0);
}
console.log('| page | metres | frames | fps | frame p50 / p95 | frames over 17.5 | over 50 | GPU p50 / p95 | GPU over 17.5 | at 1 / 0.85 | GPU p95 at 1 / 0.85 | tier, canvas |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows)
  console.log(`| ${r.f.replace('.json', '')} | ${r.span} | ${r.n} | ${fx(r.fps)} | ${fx(r.dt50)} / ${fx(r.dt95)} | ${fx(r.over17)}% | ${r.over50} | ${fx(r.g50, 2)} / ${fx(r.g95, 2)} | ${fx(r.gOver17)}% | ${fx(r.at1, 0)}% / ${fx(r.at85, 0)}% | ${fx(r.g95at1, 2)} / ${fx(r.g95at85, 2)} | ${r.tier}, ${r.canvas}${r.errors ? `, ${r.errors} console` : ''} |`);
console.log('\nEach mountain and side, the mean of its pages:\n');
console.log('| mountain | side | pages | fps | frame p95 | frames over 17.5 | over 50 | GPU p50 / p95 | GPU over 17.5 | at 1 | the bar (frame p95 17.5 or less) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
for (const m of [...new Set(rows.map((r) => r.m))].sort((a, b) => a - b))
  for (const side of ['a', 'b']) {
    const s = rows.filter((r) => r.m === m && r.side === side);
    if (!s.length) continue;
    const k = (key) => mean(s.map((r) => r[key]));
    const met = s.every((r) => r.dt95 <= 17.5);
    const none = s.every((r) => r.dt95 > 17.5);
    console.log(`| ${NAMES[m]} | ${side === 'a' ? 'base' : 'head'} | ${s.length} | ${fx(k('fps'))} | ${s.map((r) => fx(r.dt95)).join(', ')} | ${fx(k('over17'))}% | ${s.map((r) => r.over50).join(', ')} | ${fx(k('g50'), 2)} / ${fx(k('g95'), 2)} | ${fx(k('gOver17'))}% | ${fx(k('at1'), 0)}% | ${met ? 'met on every page' : none ? 'short on every page' : 'met on some pages'} |`);
  }
