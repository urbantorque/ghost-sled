// Round 12, the g1 lane: node scripts/r12/g1-jobsum.cjs <out>/jobs, after scripts/r12/g1-jobs.sh (notes/r12-g1.md, "G3: the
// bots' fields after short stays"): each jobsready.js page: when the Daily's, the Cup's and the Trial's riders came (ms from the
// first results' first frame, and where the player was), the workers made and ended, and the kept worker's heap.
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const read = (f) => { const t = fs.readFileSync(f, 'utf8'); const i = t.indexOf('{"'); const k = t.indexOf('"{'); return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); };
const rows = {};
for (const f of fs.readdirSync(dir).filter((x) => /^jobs-.*\.json$/.test(x)).sort()) {
  let j; try { j = read(path.join(dir, f)); } catch (e) { console.log(f, 'unreadable', String(e).slice(0, 80)); continue; }
  const r1 = j.results[0]?.resultsAt;
  const where = (t) => {
    let ph = null, mt = null;
    for (const [p, at, m] of j.ph) { if (at <= t) { ph = p; mt = m; } }
    const n = j.results.filter((r) => r.resultsAt <= t).length;
    return `${ph}${mt ? ' ' + mt : ''}, after ${n} results`;
  };
  const ready = {};
  for (const k of ['dailyReady', 'cupReady', 'trialReady']) ready[k] = j.ready[k] === undefined ? null : j.ready[k] - r1;
  const workers = j.workers.map((w) => `${w.url}@${w.made}${w.ended ? '-' + w.ended : '+'} ${[...new Set(w.kinds)].join('/')}`);
  const alive = j.workers.filter((w) => !w.ended).length;
  const heaps = (j.heaps || []).map((h) => `${h.type}:${h.url || '-'} ${h.usedMB ?? h.raw ?? '?'}MB`).join(', ');
  const key = `d${j.cfg.dwell} ${j.cfg.side}`;
  (rows[key] ??= []).push({ ...ready, alive, made: j.workers.length });
  console.log(f.padEnd(16), key, '| runs', j.results.map((r) => r.resultsAt).join(','), '| mountains', [...new Set(j.ph.filter((p) => p[0] === 'run').map((p) => p[2]))].join(','));
  for (const k of Object.keys(ready)) console.log('   ', k.padEnd(11), ready[k] === null ? 'never' : `${(ready[k] / 1000).toFixed(2)} s after the first results (${where(j.ready[k])})`);
  console.log('    workers made', j.workers.length, 'alive at the end', alive, '|', workers.join(' ; '));
  console.log('    heaps', heaps || 'none', '| page heap', j.heapMB, 'MB | errors', j.errors.length, j.errors.slice(0, 2).join(' | '));
}
console.log('\neach side and dwell, the mean of its pages (s after the first results; never counted apart):');
for (const [k, a] of Object.entries(rows)) {
  const m = (key) => { const v = a.map((r) => r[key]).filter((x) => x !== null); return v.length ? (v.reduce((x, y) => x + y, 0) / v.length / 1000).toFixed(2) + (v.length < a.length ? ` (never on ${a.length - v.length})` : '') : 'never'; };
  console.log(k.padEnd(6), 'pages', a.length, '| Daily', m('dailyReady'), '| Cup', m('cupReady'), '| Trial', m('trialReady'), '| workers made', a.map((r) => r.made).join('+'), 'alive', a.map((r) => r.alive).join('+'));
}
