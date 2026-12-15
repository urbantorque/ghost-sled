// Round 12, the f4 lane: f4-trace.js's pages, read (notes/r12-f4.md, "The trace"). For each page and each held metre:
// each state's GPU median (the game's frame query, or g0's spans on the dev server) and script median, and each state
// against the page's first state (hidden) by cycle: the paired difference's mean with its 95% interval, and its median.
// With `--draws`, the draws' tables by state: each label's ms a frame, hidden against shown, the largest changes first.
//   node scripts/r12/f4-digest.cjs <dir> [page ...] [--draws]
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const dir = args[0];
const drawsToo = args.includes('--draws');
const only = args.slice(1).filter((a) => !a.startsWith('--'));
const read = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  const i = t.indexOf('{"');
  const k = t.indexOf('"{');
  return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const sg = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '-' : (x >= 0 ? '+' : '') + x.toFixed(d));
const files = fs.readdirSync(dir).filter((x) => x.endsWith('.json') && (!only.length || only.includes(x.replace(/\.json$/, '')))).sort();
for (const f of files) {
  let j;
  try {
    j = read(path.join(dir, f));
  } catch (e) {
    console.log(`\n${f}: unreadable (${String(e).slice(0, 80)})`);
    continue;
  }
  const m = j.meta || {};
  console.log(`\n## ${j.name} (${f}): ${m.tier}, antialias ${m.antialias}, ${m.canvas}, throttle ${j.cfg.throttle}x, gates ${m.charmGates}, run ${m.runs}; errors ${j.errors.length}`);
  const probe = (j.holds || []).some((h) => Object.values(h.byState).some((s) => s.probe));
  const key = probe ? 'probe' : 'gpu';
  for (const h of j.holds || []) {
    const b = h.before || {};
    console.log(`\nheld at ${h.hold} m (${h.frames} frames, ${h.cycles} cycles): arches order ${b.archOrder}, ${b.archCount} drawn, cut ${b.cut}; sheet ${b.sheet ? (b.sheet.visible ? 'shown' : 'hidden') + ' at ' + b.sheet.order + ', k ' + b.sheet.k : 'none'}; lens ${b.lensOverTop} m over the top; ${b.calls} calls`);
    const names = Object.keys(h.byState);
    console.log(`| state | frames | ${key} median | ${key} mean | script median (at the throttle) |${probe ? ' pre | scene | labels |' : ''} − ${names[0]}, ${key}: mean ± 95% (median of cycles) | − ${names[0]}, script |`);
    console.log(`|---|---|---|---|---|${probe ? '---|---|---|' : ''}---|---|`);
    for (const n of names) {
      const s = h.byState[n];
      const g = s[key] || {};
      const d = h.paired[`${n} − ${names[0]}: ${key}`];
      const ds = h.paired[`${n} − ${names[0]}: script`];
      const spans = probe ? ` ${s.pre ? s.pre.p50.toFixed(2) : '-'} | ${s.scene ? s.scene.p50.toFixed(2) : '-'} | ${s.labels ? s.labels.p50.toFixed(2) : '-'} |` : '';
      console.log(`| ${n} | ${g.n ?? '-'} | ${g.p50 !== undefined ? g.p50.toFixed(2) : '-'} | ${g.mean !== undefined ? g.mean.toFixed(2) : '-'} | ${s.script ? s.script.p50.toFixed(2) : '-'} |${spans} ${d ? `${sg(d.mean)} ± ${d.ci95.toFixed(2)} (${sg(d.median)})` : ''} | ${ds ? `${sg(ds.mean)} ± ${ds.ci95.toFixed(2)}` : ''} |`);
    }
  }
  if (drawsToo && j.draws) {
    for (const dh of j.draws) {
      const st = Object.keys(dh.byState);
      const [a, b] = st;
      console.log(`\ndraws held at ${dh.hold} m: ${st.map((n) => `${n} ${dh.byState[n].frames} frames, sum ${dh.byState[n].sum} ms`).join('; ')}`);
      const ra = new Map(dh.byState[a].rows.map((r) => [r.k, r]));
      const rb = new Map(dh.byState[b].rows.map((r) => [r.k, r]));
      const keys = new Set([...ra.keys(), ...rb.keys()]);
      const rows = [...keys].map((k) => ({ k, a: ra.get(k), b: rb.get(k) })).map((r) => ({ ...r, d: (r.b ? r.b.ms : 0) - (r.a ? r.a.ms : 0) }));
      rows.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
      console.log(`| draw | ${a} ms (a frame) | ${b} ms | ${b} − ${a} |`);
      console.log('|---|---|---|---|');
      for (const r of rows.slice(0, 14)) console.log(`| ${r.k} | ${r.a ? r.a.ms.toFixed(3) + ' (' + r.a.perFrame + ')' : '-'} | ${r.b ? r.b.ms.toFixed(3) + ' (' + r.b.perFrame + ')' : '-'} | ${sg(r.d, 3)} |`);
      const top = [...dh.byState[b].rows].slice(0, 8);
      console.log(`${b}'s dearest: ${top.map((r) => `${r.k} ${r.ms}`).join('; ')}`);
    }
  }
  if (j.errors.length) console.log('errors: ' + j.errors.slice(0, 3).join(' / '));
}
