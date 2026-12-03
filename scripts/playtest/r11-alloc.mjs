// Round 11, the perf0 lane: an r11-matrix.js `alloc` probe's sampling heap profile (garbage included) put down to
// source files and functions through the build's hidden maps: bytes a second by allocating function, and by the first
// game function up the stack. And a `memory` probe's rows as a table.
//   node scripts/playtest/r11-alloc.mjs <probe.json> [dist/r11-perf0]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';
const file = process.argv[2];
const dist = process.argv[3] || 'dist/r11-perf0';
const s = readFileSync(file, 'utf8');
const q = s.indexOf('"{');
const o = s.indexOf('{"');
const R = q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
const maps = new Map();
const smFor = (f) => {
  if (!f || !f.endsWith('.js')) return null;
  if (maps.has(f)) return maps.get(f);
  const p = join(dist, 'assets', f + '.map');
  const smc = existsSync(p) ? new SourceMapConsumer(JSON.parse(readFileSync(p, 'utf8'))) : null;
  maps.set(f, smc);
  return smc;
};
const where = (fr) => {
  const smc = smFor(fr.url);
  if (!smc) return fr.url ? `${fr.fn || '(anon)'} ${fr.url}` : fr.fn || '(native)';
  const p = smc.originalPositionFor({ line: fr.line + 1, column: Math.max(0, fr.col) });
  if (!p.source) return `${fr.fn || '(anon)'} ${fr.url}`;
  return `${p.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '')}:${p.line}${p.name ? ' ' + p.name : fr.fn ? ' ' + fr.fn : ''}`;
};
if (R.marks.alloc) {
  const A = R.marks.alloc;
  const secs = A.seconds;
  console.log(`Sampled allocations over ${secs} s of a run (interval ${A.sampling} B): ${(A.totalBytes / 1048576).toFixed(2)} MB, ${((A.totalBytes / secs) / 1024).toFixed(0)} KB a second (top 60 sites only: ${A.top.length})`);
  const by = new Map();
  const byGame = new Map();
  for (const t of A.top) {
    const k = where(t.stack[0]);
    by.set(k, (by.get(k) || 0) + t.self);
    const g = t.stack.find((f) => f.url && /\.js$/.test(f.url) && !/three/.test(f.url));
    const gk = g ? where(g) : '(no game frame)';
    byGame.set(gk, (byGame.get(gk) || 0) + t.self);
  }
  console.log('\nBy the allocating function (KB a second):');
  for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${(v / secs / 1024).toFixed(1).padStart(7)}  ${k}`);
  console.log('\nBy the first game function up the stack (KB a second):');
  for (const [k, v] of [...byGame].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${(v / secs / 1024).toFixed(1).padStart(7)}  ${k}`);
  console.log('\nThe top 15 stacks:');
  for (const t of A.top.slice(0, 15)) console.log(`  ${(t.self / secs / 1024).toFixed(1).padStart(7)}  ${t.stack.slice(0, 4).map(where).join(' < ')}`);
}
if (R.marks.rows) {
  console.log('| run | plan | mountain | leg | heap MB | DOM nodes | listeners | programs | geometries | textures | scene objects | p50 | p95 | over 50 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of R.marks.rows) console.log(`| ${r.run} | ${r.plan} | ${r.m} | ${r.night ?? ''} | ${r.heapMB} | ${r.domNodes} | ${r.listeners} | ${r.programs} | ${r.geo} | ${r.tex} | ${r.sceneObjects} | ${r.p50} | ${r.p95} | ${r.over50} |`);
}
if (R.marks.heapdiff) {
  // (Round 11, the perf2 lane: a heapdiff probe: what the runs between two snapshots left behind.)
  for (const h of R.marks.heapdiff) {
    if (!h.top && !h.net) { console.log(`run ${h.run}: ${h.nodes} nodes`); continue; }
    if (h.net) {
      console.log(`run ${h.run}: ${h.nodes} nodes; new and kept since: ${(h.newBytes / 1048576).toFixed(2)} MB`);
      console.log('\nThe net change by kind and name (count, KB):');
      for (const [k, [n, b]] of h.net.slice(0, 40)) console.log(`  ${String(n).padStart(7)} ${(b / 1024).toFixed(1).padStart(9)}  ${k}`);
      console.log('\nThe new and kept, by their holders (count, KB):');
      for (const [k, [n, b]] of h.holders.slice(0, 50)) console.log(`  ${String(n).padStart(7)} ${(b / 1024).toFixed(1).padStart(9)}  ${k}`);
      console.log('\nSome new strings:', JSON.stringify(h.samples));
      continue;
    }
    console.log(`run ${h.run}: ${h.nodes} nodes; new and kept since: ${(h.newBytes / 1048576).toFixed(2)} MB`);
    console.log('\nBy kind and name (count, KB):');
    for (const [k, [n, b]] of h.top.slice(0, 40)) console.log(`  ${String(n).padStart(7)} ${(b / 1024).toFixed(1).padStart(9)}  ${k}`);
    console.log('\nBy what holds them (count, KB):');
    for (const [k, [n, b]] of h.holders.slice(0, 40)) console.log(`  ${String(n).padStart(7)} ${(b / 1024).toFixed(1).padStart(9)}  ${k}`);
  }
}
