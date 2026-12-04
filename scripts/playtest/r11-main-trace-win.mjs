// Round 11, the main lane (DECISIONS 446): one r11-main-trace.js profile in 100 ms windows from its start (for a ride,
// the click), each window's three biggest: the task's entry > the first game frame under it, in ms of CPU.
//   node scripts/playtest/r11-main-trace-win.mjs <out-dir> <probe> [round index]
import fs from 'node:fs';
import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
const [dir, name, round] = process.argv.slice(2);
const dist = /r10/.test(name) ? 'dist-r10' : 'dist-r11';
const t = fs.readFileSync(path.join(dir, name + '.json'), 'utf8');
let v = JSON.parse(t.split('\n').find((x) => x.startsWith('"{') || x.startsWith('{'))); if (typeof v === 'string') v = JSON.parse(v);
const r = v.rounds[+round || 0]; const p = r.profile;
const maps = new Map();
const where = (cf) => {
  if (!cf.url || cf.lineNumber < 0) return cf.functionName || '(native)';
  const f = cf.url.split('/').pop();
  if (!maps.has(f)) { const mp = path.join(dir, dist, 'assets', f + '.map'); maps.set(f, fs.existsSync(mp) ? new TraceMap(fs.readFileSync(mp, 'utf8')) : null); }
  const m = maps.get(f); if (!m) return f + ' ' + cf.functionName;
  const o = originalPositionFor(m, { line: cf.lineNumber + 1, column: cf.columnNumber });
  return (o.source || '?').replace(/^.*?src\//, '').replace(/^.*node_modules\//, 'nm/') + ' ' + (o.name || cf.functionName) + ':' + o.line;
};
const byId = new Map(p.nodes.map((n) => [n.id, n])); const parent = new Map();
for (const n of p.nodes) for (const k of n.children || []) parent.set(k, n.id);
const stack = (id) => { const s = []; for (let q = id; q != null; q = parent.get(q)) s.push(byId.get(q).callFrame); return s.reverse(); };
let at = 0; const W = new Map();
for (let i = 0; i < p.samples.length; i++) {
  at += p.timeDeltas[i]; const dt = p.timeDeltas[i + 1] || 0; const w = Math.floor(at / 1000 / 100) * 100;
  const st = stack(p.samples[i]); const top = st[1] ? where(st[1]) : '?';
  // the first app-level frame under the entry
  const app = st.map(where).find((x) => /^(game|render|audio|ui|sim)\//.test(x)) || top;
  const k = `${top} > ${app}`; if (!W.has(w)) W.set(w, new Map()); W.get(w).set(k, (W.get(w).get(k) || 0) + dt);
}
for (const [w, m] of [...W.entries()].sort((a, b) => a[0] - b[0])) console.log(w, [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${(x / 1000).toFixed(0)} ${k}`).join(' | '));
