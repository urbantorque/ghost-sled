// Round 12, the m2 lane: Lanternfall's two new costs, read (notes/r12-m2.md, b3). After g6.sh's cruise pages with
// `hooks` (each world method's own time, a frame, at 1x) and `coastBench` (the gate row's coast read alone, at 1x): each
// page's window, each hook's time a frame, and the coast read's table build and call; then each hook's B - A by ABBA
// block with its 95% interval (Student's t), as g6-digest.mjs takes the frame's.
//   node scripts/r12/m2-hooks.cjs <out-dir>
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const read = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  const i = t.indexOf('{"');
  const k = t.indexOf('"{');
  return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const T95 = [NaN, 12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];
const pages = [];
for (const f of fs.readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x)).sort()) {
  let j;
  try {
    j = read(path.join(dir, f));
  } catch {
    console.error('unreadable: ' + f);
    continue;
  }
  const [, r, side] = /^m\d+-r(\d+)-\d([ab])/.exec(f);
  pages.push({ f, r: +r, side, j });
}
const names = [...new Set(pages.flatMap((p) => Object.keys(p.j.hooks || {})))];
console.log(`| page | metres | gates | frames | ${names.map((n) => `${n} (ms a frame, 1x)`).join(' | ')} | coast table (ms) | coastTo (µs a call) | script (1x mean) | GPU p50 |`);
console.log(`|---|---|---|---|${names.map(() => '---|').join('')}---|---|---|---|`);
for (const p of pages) {
  const h = p.j.hooks || {};
  const c = p.j.coast;
  console.log(`| ${p.f.replace('.json', '')} | ${p.j.z0} to ${p.j.z1} | ${(p.j.meta?.charmGates || []).join(', ')} | ${p.j.script1x ? p.j.script1x.n : '-'} | ${names.map((n) => (h[n] ? (h[n].perFrame1x ?? '-') + (h[n].calls !== undefined && p.j.script1x && h[n].calls !== p.j.script1x.n ? ` (${h[n].calls} calls)` : '') : h[n] === undefined ? '-' : 'none')).join(' | ')} | ${c ? c.buildMs : 'none'} | ${c ? c.perCallUs : 'none'} | ${p.j.script1x ? p.j.script1x.mean : '-'} | ${p.j.gpu ? p.j.gpu.p50 : '-'} |`);
}
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
for (const n of names) {
  const d = [];
  for (const r of [...new Set(pages.map((p) => p.r))]) {
    const A = pages.filter((p) => p.r === r && p.side === 'a').map((p) => p.j.hooks?.[n]?.perFrame1x).filter(Number.isFinite);
    const B = pages.filter((p) => p.r === r && p.side === 'b').map((p) => p.j.hooks?.[n]?.perFrame1x).filter(Number.isFinite);
    if (A.length && B.length) d.push(mean(B) - mean(A));
  }
  if (d.length < 2) {
    console.log(`\n${n}: ${d.length} block(s)`);
    continue;
  }
  const m = mean(d);
  const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (d.length - 1));
  console.log(`\n${n}: B - A ${m >= 0 ? '+' : ''}${m.toFixed(4)} ± ${((T95[d.length - 1] ?? 1.96) * sd / Math.sqrt(d.length)).toFixed(4)} ms a frame at 1x (${d.length} blocks)`);
}
