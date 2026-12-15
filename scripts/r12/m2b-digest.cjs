// Round 12, the m2b lane: reads scripts/r12/m2b-sends.js's pages in a folder (notes/r12-m2b.md, "The buffers sent each
// frame"). A census page: each buffer the frames sent it (of the frames kept), its bytes a frame, and the WebGL calls
// that send, a frame. A trace page: by hold, each state's GPU and script against the first state's in the same cycle
// (the mean of the cycles' differences ± its 95% interval, and their median), the buffers held, and the frames.
//   node scripts/r12/m2b-digest.cjs <dir> [page-name-filter] [--top N] [--all]
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) {
  console.error('usage: m2b-digest.cjs <dir> [filter] [--top N] [--all]');
  process.exit(1);
}
const args = process.argv.slice(3);
const topAt = args.indexOf('--top');
const TOP = topAt >= 0 ? +args[topAt + 1] : 40;
const filt = args.find((a, i) => !a.startsWith('--') && (topAt < 0 || i !== topAt + 1)) || '';
const readOut = (t) => {
  const i = t.indexOf('{"');
  const j = t.indexOf('"{');
  return j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(t.slice(j, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const f2 = (x, n = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '-' : (x >= 0 ? '+' : '') + x.toFixed(n));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json') && x.includes(filt)).sort()) {
  let j;
  try {
    j = readOut(fs.readFileSync(path.join(dir, f), 'utf8'));
  } catch {
    console.log(`\n## ${f}: unreadable`);
    continue;
  }
  if (!j.meta) {
    console.log(`\n## ${f}: no meta (${(j.errors || []).slice(0, 2).join('; ')})`);
    continue;
  }
  console.log(`\n## ${f}: ${j.meta.mountain}, ${j.meta.tier}, ${j.meta.canvas.join('x')}, run ${j.meta.runs + 1}, throttle ${j.cfg.throttle}, load ${(j.loadMs / 1000).toFixed(1)} s, ${j.errors.length} console errors or warnings`);
  for (const c of j.censuses || []) {
    console.log(`\n${c.label}: ${c.frames} frames, z ${c.before.z} to ${c.after.z}, draw calls ${c.before.calls} / ${c.after.calls}`);
    const g = c.glPerFrame || {};
    console.log(`WebGL a frame: bufferSubData ${g.bsd} (${Math.round(g.bsdB || 0)} B), bufferData ${g.bd} (${Math.round(g.bdB || 0)} B), texSubImage2D ${g.tsi} (${Math.round(g.tsiB || 0)} B), texImage2D ${g.ti} (${Math.round(g.tiB || 0)} B)`);
    console.log('| buffer | kind | frames sent | share | bytes a frame |');
    console.log('|---|---|---|---|---|');
    for (const r of c.rows.slice(0, TOP)) console.log(`| ${r.key} | ${r.kind === 't' ? 'texture' : 'buffer'} | ${r.frames} | ${(r.share * 100).toFixed(0)}% | ${r.bytesPerFrame} |`);
    if (c.rows.length > TOP || c.more) console.log(`(${c.rows.length - Math.min(TOP, c.rows.length) + (c.more || 0)} more)`);
  }
  for (const h of j.holds || []) {
    console.log(`\nheld at ${h.hold} m (z ${h.before.z} to ${h.after.z}): ${h.frames} frames, ${h.cycles} cycles, ${h.heldPuts} versions put back; draw calls ${h.before.calls}`);
    const names = Object.keys(h.byState);
    console.log('| state | GPU median | GPU mean | script mean (1x) | − ' + names[0] + ': GPU mean ± 95% (median) | script mean ± 95% |');
    console.log('|---|---|---|---|---|---|');
    for (const n of names) {
      const s = h.byState[n];
      const pg = h.paired[`${n} − ${names[0]}: gpu`];
      const ps = h.paired[`${n} − ${names[0]}: script`];
      const sc = s.script ? s.script.mean / (j.cfg.throttle || 1) : null;
      console.log(`| ${n} | ${s.gpu ? s.gpu.p50.toFixed(2) : '-'} | ${s.gpu ? s.gpu.mean.toFixed(2) : '-'} | ${sc === null ? '-' : sc.toFixed(2)} | ${pg ? `${f2(pg.mean)} ± ${pg.ci95.toFixed(2)} (${f2(pg.median)}), ${pg.cycles} cycles` : ''} | ${ps ? `${f2(ps.mean / (j.cfg.throttle || 1))} ± ${(ps.ci95 / (j.cfg.throttle || 1)).toFixed(2)}` : ''} |`);
    }
    if (h.matched && h.matched.length) console.log('held: ' + h.matched.slice(0, 40).join(', ') + (h.matched.length > 40 ? ` (+${h.matched.length - 40})` : ''));
    if (args.includes('--all') && h.census) {
      console.log('sent in the hold\'s sent frames:');
      for (const r of h.census.rows.slice(0, TOP)) console.log(`  ${r.key} ${(r.share * 100).toFixed(0)}% ${r.bytesPerFrame} B`);
    }
  }
  if (j.errors.length) console.log('errors: ' + j.errors.slice(0, 4).join(' | '));
}
