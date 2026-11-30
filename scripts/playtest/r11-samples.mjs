// Round 11, the perf0 lane: the CPU samples of a stretch of frames in an r11-matrix.js probe's trace, put down to source
// files and functions through the build's hidden maps: self time by function and by file, and inclusive time by the
// game's own functions on the stack (each counted once a sample). For the run's first frame (frames from the click to
// three after it) and any other stretch.
//   node scripts/playtest/r11-samples.mjs <probe.json> <from-frame> <to-frame> [dist/r11-perf0]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';
const [file, fromS, toS, distArg] = process.argv.slice(2);
const dist = distArg || 'dist/r11-perf0';
const s = readFileSync(file, 'utf8');
const q = s.indexOf('"{');
const o = s.indexOf('{"');
const R = q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
const L = R.L;
const tr = JSON.parse(readFileSync(R.cfg.out + '.trace.json', 'utf8'));
const ev = tr.traceEvents || tr;
const count = new Map();
for (const e of ev) if (e.name === 'FireAnimationFrame') count.set(`${e.pid}:${e.tid}`, (count.get(`${e.pid}:${e.tid}`) || 0) + 1);
const [mpid, mtid] = [...count].sort((a, b) => b[1] - a[1])[0][0].split(':').map(Number);
const mark = ev.find((e) => e.name === 'gs-first-frame' && e.pid === mpid);
const off = mark.ts - R.meta.ff * 1000;
const from = Number(fromS);
const to = Number(toS);
const a = off + (L.ft[from] - L.dts[from]) * 1000;
const b = off + L.ft[to] * 1000;
const maps = new Map();
const smFor = (url) => {
  const f = (url || '').split('/').pop().split('?')[0];
  if (!f.endsWith('.js')) return null;
  if (!maps.has(f)) { const p = join(dist, 'assets', f + '.map'); maps.set(f, existsSync(p) ? new SourceMapConsumer(JSON.parse(readFileSync(p, 'utf8'))) : null); }
  return maps.get(f);
};
const memo = new Map();
const where = (cf) => {
  const k = `${cf.url}:${cf.lineNumber}:${cf.columnNumber}:${cf.functionName}`;
  if (memo.has(k)) return memo.get(k);
  let r;
  const smc = smFor(cf.url);
  if (!smc) r = cf.url ? `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}` : `(${cf.functionName || 'native'})`;
  else {
    const p = smc.originalPositionFor({ line: cf.lineNumber + 1, column: Math.max(0, cf.columnNumber) });
    r = p.source ? `${p.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '')}:${p.line} ${p.name || cf.functionName || ''}` : `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}`;
  }
  memo.set(k, r);
  return r;
};
const nodes = new Map();
const samples = [];
const profIds = new Set(ev.filter((e) => e.name === 'Profile' && e.pid === mpid && e.tid === mtid).map((e) => e.id));
let st = null;
for (const e of ev.filter((e) => e.pid === mpid && (e.name === 'Profile' || e.name === 'ProfileChunk') && profIds.has(e.id)).sort((x, y) => x.ts - y.ts)) {
  const d = e.args && e.args.data;
  if (!d) continue;
  if (e.name === 'Profile') { st = d.startTime; continue; }
  const cp = d.cpuProfile || {};
  for (const n of cp.nodes || []) nodes.set(n.id, n);
  const td = d.timeDeltas || [];
  const ss = cp.samples || [];
  for (let i = 0; i < ss.length; i++) { st += td[i] || 0; samples.push([st, ss[i]]); }
}
const self = new Map();
const files = new Map();
const incl = new Map();
let n = 0;
let prev = null;
for (const [ts, id] of samples) {
  if (ts < a || ts > b) { prev = ts; continue; }
  const dt = prev != null ? Math.min(2000, ts - prev) / 1000 : 0.1;
  prev = ts;
  n += dt;
  let node = nodes.get(id);
  const leaf = node ? where(node.callFrame) : '?';
  self.set(leaf, (self.get(leaf) || 0) + dt);
  const fileK = leaf.split(':')[0];
  files.set(fileK, (files.get(fileK) || 0) + dt);
  const seen = new Set();
  while (node) {
    const cf = node.callFrame;
    if (cf.url && /assets\//.test(cf.url)) {
      const w = where(cf);
      if (/^src\//.test(w) && !seen.has(w)) { seen.add(w); incl.set(w, (incl.get(w) || 0) + dt); }
    }
    node = node.parent != null ? nodes.get(node.parent) : null;
  }
}
const top = (m, k) => [...m].sort((x, y) => y[1] - x[1]).slice(0, k).map(([w, v]) => `  ${v.toFixed(1).padStart(6)} ms  ${w}`).join('\n');
console.log(`Frames ${from} to ${to} (${((b - a) / 1000).toFixed(0)} ms of wall time), ${n.toFixed(0)} ms sampled on the main thread`);
console.log('Self time by function:\n' + top(self, 18));
console.log('Self time by file:\n' + top(files, 12));
console.log("Inclusive time by the game's own functions:\n" + top(incl, 30));
