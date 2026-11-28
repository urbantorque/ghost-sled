// Round 10, the perf lane: which of the first script the title runs, and which a first ride runs, by source module.
// Reads r10-smooth.js's coverage mode (V8 precise coverage, function by function, at the title and after `seconds` of
// a first ride) and the build's hidden source maps. A function never called is code that need not be there yet; a
// module whose functions were never called at the title (only its top level ran: its constants, its classes made)
// is a candidate for an import() behind the title.
//   node scripts/playtest/r10-coverage.mjs <coverage.json> [dist/r10-perf-map]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';

const file = process.argv[2];
const dist = process.argv[3] || 'dist/r10-perf-map';
const raw = readFileSync(file, 'utf8');
const at = raw.search(/^["{]/m);
let C = JSON.parse(raw.slice(at < 0 ? 0 : at).trim());
if (typeof C === 'string') C = JSON.parse(C);
const norm = (s) => (s || '(unmapped)').replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, 'node_modules/');
const kb = (n) => +(n / 1024).toFixed(1);

// Each character of a chunk, put down to a source module (the same rule as r10-bundle.mjs).
const owners = new Map();
const ownerOf = (url) => {
  if (owners.has(url)) return owners.get(url);
  const js = join(dist, 'assets', url);
  if (!existsSync(js + '.map')) return null;
  const code = readFileSync(js, 'utf8');
  const smc = new SourceMapConsumer(JSON.parse(readFileSync(js + '.map', 'utf8')));
  const lineStart = [0];
  for (let i = 0; i < code.length; i++) if (code.charCodeAt(i) === 10) lineStart.push(i + 1);
  const srcs = [];
  const id = new Map();
  const own = new Int16Array(code.length).fill(-1);
  const segs = [];
  smc.eachMapping((m) => segs.push([lineStart[m.generatedLine - 1] + m.generatedColumn, m.source ? norm(m.source) : null]));
  segs.sort((a, b) => a[0] - b[0]);
  let cur = -1;
  let k = 0;
  for (let i = 0; i < code.length; i++) {
    while (k < segs.length && segs[k][0] <= i) {
      const s = segs[k][1];
      if (s === null) cur = -1;
      else {
        if (!id.has(s)) {
          id.set(s, srcs.length);
          srcs.push(s);
        }
        cur = id.get(s);
      }
      k++;
    }
    own[i] = cur;
  }
  const o = { own, srcs, len: code.length };
  owners.set(url, o);
  return o;
};

// (Each takePreciseCoverage resets V8's counts, so the ride's take holds only what ran after the title: "by the end of
// the ride" is the union of the two.)
const masks = new Map();
const tally = (cov, union) => {
  const mods = new Map();
  for (const s of cov) {
    const o = ownerOf(s.url);
    if (!o) continue;
    // Ran: 1 where code ran or is top level; a function with count 0 (and everything in it) did not. The title's take
    // lists every function; a later take lists only those that ran since (and their inner functions), so it is laid
    // over the title's: a function that ran sets its bytes, an inner one listed with count 0 clears its own.
    const prior = union ? masks.get(s.url) : null;
    const ran = prior ? Uint8Array.from(prior.ran) : new Uint8Array(o.len).fill(1);
    const fnBytes = prior ? prior.fnBytes : new Uint8Array(o.len);
    for (const f of s.functions) {
      const [a, b, n] = f.r[0];
      if (!f.n && a === 0) continue;
      if (!prior) for (let i = a; i < Math.min(b, o.len); i++) fnBytes[i] = 1;
      if (n === 0 && !prior) for (let i = a; i < Math.min(b, o.len); i++) ran[i] = 0;
      if (n > 0 && prior) for (let i = a; i < Math.min(b, o.len); i++) ran[i] = 1;
    }
    if (prior) for (const f of s.functions) {
      const [a, b, n] = f.r[0];
      if (n === 0 && (f.n || a !== 0)) for (let i = a; i < Math.min(b, o.len); i++) ran[i] = prior.ran[i];
    }
    if (!union) masks.set(s.url, { ran, fnBytes });
    for (let i = 0; i < o.len; i++) {
      const m = o.own[i] < 0 ? '(unmapped: pools, imports)' : o.srcs[o.own[i]];
      let e = mods.get(m);
      if (!e) mods.set(m, (e = { total: 0, ran: 0, fnRan: 0, fn: 0, chunk: s.url }));
      e.total++;
      if (ran[i]) e.ran++;
      if (fnBytes[i]) {
        e.fn++;
        if (ran[i]) e.fnRan++;
      }
    }
  }
  return mods;
};

const title = tally(C.title, false);
const ride = tally(C.ride, true);
const rows = [...title].map(([m, t]) => ({ m, total: t.total, chunk: t.chunk.replace(/-[\w-]{8}\.js$/, ''), titleFn: t.fnRan, fn: t.fn, rideFn: ride.has(m) ? ride.get(m).fnRan : t.fnRan }));
rows.sort((a, b) => b.total - a.total);
const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
console.log(`Coverage (${file}). KiB of characters; "functions" are bytes inside functions, top-level code excluded.`);
console.log(`All scripts loaded by the title: ${kb(sum('total'))} KiB; inside functions ${kb(sum('fn'))}; of that called by the title ${kb(sum('titleFn'))}, by the end of the ride ${kb(sum('rideFn'))}.`);
const never = rows.filter((r) => r.rideFn === 0 && r.fn > 0);
console.log(`Modules none of whose functions ran by the end of the ride: ${never.length}, ${kb(never.reduce((a, r) => a + r.total, 0))} KiB.`);
console.log(`\nModules whose functions the title never called (only their top level ran), largest first (KiB total, KiB in functions, KiB called in the ride):`);
for (const r of rows.filter((r) => r.titleFn === 0 && r.fn > 0).slice(0, 60)) console.log(`${String(kb(r.total)).padStart(8)} ${String(kb(r.fn)).padStart(7)} ${String(kb(r.rideFn)).padStart(7)}  ${r.m}  [${r.chunk}]`);
console.log(`\nEvery module (KiB total, in functions, called at the title, called by the end of the ride; % of its functions' bytes the title called):`);
for (const r of rows) console.log(`${String(kb(r.total)).padStart(8)} ${String(kb(r.fn)).padStart(7)} ${String(kb(r.titleFn)).padStart(7)} ${String(kb(r.rideFn)).padStart(7)} ${String(r.fn ? Math.round((100 * r.titleFn) / r.fn) : 0).padStart(4)}%  ${r.m}  [${r.chunk}]`);
