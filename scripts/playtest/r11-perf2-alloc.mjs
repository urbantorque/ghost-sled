// Round 11, the perf2 lane: an r11-matrix.js `alloc` probe (kept with `allocTop` large) put down by the first caller up
// each stack that is the render's, the game's, the UI's or the sound's own (not three's, not the sim's, which the render
// calls into), so a sim function's garbage is laid at the door of what asked it. Also the first game function, and the
// owner of three's own garbage (setProgram's uploads, getProgram's re-checks) by the render function that drew.
//   node scripts/playtest/r11-perf2-alloc.mjs <probe.json> [dist/r11-perf2] [top]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';
const file = process.argv[2];
const dist = process.argv[3] || 'dist/r11-perf2';
const TOP = Number(process.argv[4] || 30);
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
const memo = new Map();
const where = (fr) => {
  const k = fr.url + ':' + fr.line + ':' + fr.col + ':' + fr.fn;
  if (memo.has(k)) return memo.get(k);
  const smc = smFor(fr.url);
  let r;
  if (!smc) r = fr.url ? `${fr.fn || '(anon)'} ${fr.url}` : fr.fn || '(native)';
  else {
    const p = smc.originalPositionFor({ line: fr.line + 1, column: Math.max(0, fr.col) });
    r = p.source ? `${p.source.replace(/^(\.\.\/)+/, '').replace(/^src-[0-9a-f]{8}\//, '').replace(/^.*node_modules\//, '')}:${p.line}${p.name ? ' ' + p.name : fr.fn ? ' ' + fr.fn : ''}` : `${fr.fn || '(anon)'} ${fr.url}`;
  }
  memo.set(k, r);
  return r;
};
const A = R.marks.alloc;
const secs = A.seconds;
const sum = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
const own = new Map();
const self = new Map();
let listed = 0;
for (const t of A.top) {
  listed += t.self;
  sum(self, where(t.stack[0]), t.self);
  const names = t.stack.map(where);
  const i = names.findIndex((n) => /^src\/(render|game|ui|audio|platform)\//.test(n));
  sum(own, i >= 0 ? names[i] : names.find((n) => /^src\//.test(n)) || names[0] || '(none)', t.self);
}
console.log(`${(A.totalBytes / secs / 1048576).toFixed(2)} MB a second over ${secs} s (${A.top.length} sites listed, ${((listed / A.totalBytes) * 100).toFixed(0)}% of the bytes)`);
console.log('\nBy the first render, game, UI or sound function up the stack (KB a second):');
for (const [k, v] of [...own].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`  ${(v / secs / 1024).toFixed(1).padStart(7)}  ${k}`);
console.log('\nBy the allocating function (KB a second):');
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, Math.min(TOP, 20))) console.log(`  ${(v / secs / 1024).toFixed(1).padStart(7)}  ${k}`);
