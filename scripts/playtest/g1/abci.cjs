// Round 12, the g1 lane: an in-page A/B's difference with its 95% interval, from g0probe.js's frames (G0's A/B flips
// sides every `period` frames; the first `skip` after a flip are left out). Each B block is set against the mean of the
// A blocks either side of it, so a slow drift through the page cancels; the interval is a t-interval over those
// differences. Columns: the GPU's frame total, and the scene pass's.
//   node scripts/playtest/g1/abci.cjs <job.json|dir> [...] [--col total|scene|...]
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const ci = args.indexOf('--col');
const COLS = ci >= 0 ? args[ci + 1].split(',') : ['total', 'scene'];
const files = args
  .filter((a, i) => !a.startsWith('--') && (ci < 0 || i !== ci + 1))
  .flatMap((a) => (fs.statSync(a).isDirectory() ? fs.readdirSync(a).filter((f) => f.endsWith('.json')).map((f) => path.join(a, f)) : [a]));
function readOut(s) {
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
}
const T95 = (df) => (df >= 30 ? 2.04 : [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05][df] || 2.04);
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
for (const f of files) {
  let R;
  try {
    R = readOut(fs.readFileSync(f, 'utf8'));
  } catch {
    continue;
  }
  if (!R.rows || !R.cols) continue;
  const ix = (c) => R.cols.indexOf(c);
  const si = ix('side');
  const skip = R.cfg && R.cfg.skip != null ? R.cfg.skip : 4;
  const out = [];
  for (const col of COLS) {
    const k = ix(col);
    if (k < 0) continue;
    // Blocks: runs of one side, the first `skip` frames of each left out.
    const blocks = [];
    let cur = null;
    for (const r of R.rows) {
      const side = r[si];
      if (!cur || cur.side !== side) {
        cur = { side, v: [], seen: 0 };
        blocks.push(cur);
      }
      cur.seen++;
      if (cur.seen > skip && r[k] != null) cur.v.push(r[k]);
    }
    const bm = blocks.filter((b) => b.v.length).map((b) => ({ side: b.side, m: mean(b.v) }));
    const d = [];
    for (let i = 1; i < bm.length - 1; i++) if (bm[i].side === 'b' && bm[i - 1].side === 'a' && bm[i + 1].side === 'a') d.push(bm[i].m - (bm[i - 1].m + bm[i + 1].m) / 2);
    const am = mean(bm.filter((b) => b.side === 'a').map((b) => b.m));
    const bmn = mean(bm.filter((b) => b.side === 'b').map((b) => b.m));
    const md = mean(d);
    const sd = Math.sqrt(d.reduce((s, x) => s + (x - md) ** 2, 0) / Math.max(1, d.length - 1));
    const half = (T95(d.length - 1) * sd) / Math.sqrt(Math.max(1, d.length));
    out.push(`${col} A ${am.toFixed(2)} B ${bmn.toFixed(2)} B-A ${md >= 0 ? '+' : ''}${md.toFixed(2)} ±${half.toFixed(2)} (${d.length})`);
  }
  console.log(`${path.basename(f, '.json').padEnd(22)} ${(R.meta && R.meta.tier) || ''} ${R.meta && R.meta.canvas ? R.meta.canvas.join('x') : ''} ${out.join(' | ')}${R.post && R.post.length ? ' risks ' + JSON.stringify(R.post).slice(0, 200) : ''}`);
}
