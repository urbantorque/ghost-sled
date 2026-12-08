// Round 12, the g0 lane: markdown tables from g0probe.js results.
//   node scripts/playtest/g0/g0table.cjs spans <json>...     medians (p95) by span, a row a job (and its phases)
//   node scripts/playtest/g0/g0table.cjs ab <json>...        A against B by span: medians, p95, the difference
//   node scripts/playtest/g0/g0table.cjs draws <json> [n]    the draws by pass, then the top n by time a frame
const fs = require('fs');
const path = require('path');
const read = (f) => {
  const s = fs.readFileSync(f, 'utf8');
  const i = s.indexOf('{"');
  const j = s.indexOf('"{');
  return j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(s.slice(j, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
};
const SP = ['pre', 'shadow', 'scene', 'ao', 'shafts', 'taa', 'after', 'lens', 'bloom', 'composite', 'inset', 'labels'];
const [mode, ...rest] = process.argv.slice(2);
const n2 = (x) => (x === undefined || x === null ? '' : x.toFixed(2));
const cell = (st, k) => (st && st[k] ? `${n2(st[k].p50)} (${n2(st[k].p95)})` : '');
const scales = (sc) =>
  Object.entries(sc || {})
    .map(([k, v]) => [Number(k), v])
    .sort((a, b) => b[0] - a[0])
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
if (mode === 'spans') {
  const rows = [];
  const used = new Set();
  const items = [];
  for (const f of rest) {
    let r;
    try {
      r = read(f);
    } catch (e) {
      rows.push(`| ${path.basename(f, '.json')} | unreadable |`);
      continue;
    }
    const add = (label, st, sc, extra) => {
      for (const k of SP) if (st && st[k]) used.add(k);
      items.push({ label, st, sc, extra });
    };
    add(r.name, r.all, r.scales, r);
    for (const ph of r.phases || []) add(`${r.name} (${ph.label})`, ph.all, ph.scales, ph);
  }
  const cols = SP.filter((k) => used.has(k));
  console.log(`| job | frames | total | ${cols.join(' | ')} | scale (frames) |`);
  console.log(`|---|---|---|${cols.map(() => '---').join('|')}|---|`);
  for (const it of items) console.log(`| ${it.label} | ${it.st && it.st.total ? it.st.total.n : 0} | **${cell(it.st, 'total')}** | ${cols.map((k) => cell(it.st, k)).join(' | ')} | ${scales(it.sc)} |`);
  for (const r of rows) console.log(r);
} else if (mode === 'ab') {
  console.log('| job | frames A / B | total A | total B | difference (median, p95) | spans that moved (median A to B) |');
  console.log('|---|---|---|---|---|---|');
  for (const f of rest) {
    const r = read(f);
    if (!r.a || !r.b || !r.a.total || !r.b.total) {
      console.log(`| ${r.name} | no A/B |`);
      continue;
    }
    const d50 = r.b.total.p50 - r.a.total.p50;
    const d95 = r.b.total.p95 - r.a.total.p95;
    const moved = SP.filter((k) => r.a[k] || r.b[k])
      .map((k) => [k, (r.a[k] ? r.a[k].p50 : 0), (r.b[k] ? r.b[k].p50 : 0)])
      .filter(([, a, b]) => Math.abs(b - a) >= 0.05)
      .map(([k, a, b]) => `${k} ${n2(a)} to ${n2(b)}`)
      .join(', ');
    console.log(`| ${r.name} | ${r.a.total.n} / ${r.b.total.n} | ${cell(r.a, 'total')} | ${cell(r.b, 'total')} | ${d50 >= 0 ? '+' : ''}${n2(d50)} (${d95 >= 0 ? '+' : ''}${n2(d95)}), ${((100 * d50) / r.a.total.p50).toFixed(1)}% | ${moved} |`);
  }
} else if (mode === 'draws') {
  const r = read(rest[0]);
  const top = Number(rest[1] || 20);
  const d = r.draws;
  if (!d) {
    console.log('no draws');
    process.exit(0);
  }
  console.log(`${r.name}: ${d.frames} frames of draws`);
  console.log('| pass | draws a frame | triangles a frame | ms a frame (summed per-draw queries) |');
  console.log('|---|---|---|---|');
  for (const p of d.passes.sort((a, b) => (b.ms ?? 0) - (a.ms ?? 0))) console.log(`| ${p.k} | ${p.perFrame} | ${p.tris} | ${p.ms ?? ''} |`);
  console.log('');
  console.log('| draw (pass, nearest named ancestor, material) | a frame | triangles | ms a frame |');
  console.log('|---|---|---|---|');
  for (const x of d.draws.slice(0, top)) console.log(`| ${x.k.replace(/\|/g, '/')} | ${x.perFrame} | ${x.tris} | ${x.ms ?? ''} |`);
}
