// Round 10, the perf lane: what is in the release's JavaScript, by module and by directory, minified and gzipped.
// Reads a build made with hidden source maps (the JS is byte for byte the release's; only .map files are added):
//   npx vite build --outDir dist/r10-perf-map --emptyOutDir --sourcemap hidden
//   node scripts/playtest/r10-bundle.mjs dist/r10-perf-map [out.json]
// Every byte of a chunk is put down to the source its mapping segment names (a segment runs to the next one); bytes
// with no mapping are "(glue)". A module's gzip is its own text gzipped alone, an upper bound (a chunk compresses
// better than its parts); the chunk's real gzip is given beside it. What loads before the title is read from
// index.html (the entry and its modulepreloads); the worker is listed apart.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { gzipSync } from 'node:zlib';
import { SourceMapConsumer } from 'source-map-js';

const dir = process.argv[2] || 'dist/r10-perf-map';
const outFile = process.argv[3];
const assets = join(dir, 'assets');
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const entry = [...html.matchAll(/<script[^>]+src="\.\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
const preload = [...html.matchAll(/rel="modulepreload"[^>]+href="\.\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
const first = new Set([...entry, ...preload]);
const norm = (s) => s.replace(/^(\.\.\/)+/, '').replace(/\\/g, '/').replace(/^.*node_modules\//, 'node_modules/');
const dirOf = (s) => {
  if (s.startsWith('node_modules/three/')) return 'three';
  if (s.startsWith('node_modules/')) return s.split('/').slice(0, 2).join('/');
  const p = s.split('/');
  return p.length > 2 ? p.slice(0, 2).join('/') : p[0];
};
const kb = (n) => +(n / 1024).toFixed(1);

const chunks = [];
for (const f of readdirSync(assets).filter((x) => x.endsWith('.js'))) {
  const code = readFileSync(join(assets, f), 'utf8');
  const bytes = Buffer.byteLength(code);
  const gz = gzipSync(code, { level: 9 }).length;
  let mods = new Map();
  try {
    const map = JSON.parse(readFileSync(join(assets, f + '.map'), 'utf8'));
    const smc = new SourceMapConsumer(map);
    const lines = code.split('\n');
    // Byte offset of each line start (UTF-8), so a column (UTF-16 units) maps to bytes per line slice.
    const segs = [];
    smc.eachMapping((m) => segs.push({ line: m.generatedLine, col: m.generatedColumn, src: m.source ? norm(m.source) : null }));
    segs.sort((a, b) => a.line - b.line || a.col - b.col);
    const text = new Map();
    const add = (src, s) => {
      const k = src ?? '(glue)';
      const t = text.get(k);
      if (t) t.push(s);
      else text.set(k, [s]);
    };
    // A segment runs on to the next one, across line ends: a shader or a worklet's source in a template literal
    // spans many generated lines with one segment at its start. Text before a line's first segment that follows
    // a line ending in unmapped text is unmapped too: JSON modules (the ghost pools) are emitted with no mapping.
    let si = 0;
    let cur = null;
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const ls = [];
      while (si < segs.length && segs[si].line === li + 1) ls.push(segs[si++]);
      if (!ls.length) {
        add(cur, line + '\n');
        continue;
      }
      if (ls[0].col > 0) add(cur, line.slice(0, ls[0].col));
      for (let k = 0; k < ls.length; k++) add(ls[k].src, line.slice(ls[k].col, k + 1 < ls.length ? ls[k + 1].col : line.length));
      cur = ls[ls.length - 1].src;
      add(cur, '\n');
    }
    for (const [k, parts] of text) {
      const t = parts.join('');
      mods.set(k, { bytes: Buffer.byteLength(t), text: t });
    }
  } catch (e) {
    mods = new Map([['(no map)', { bytes, text: code }]]);
  }
  const list = [...mods].map(([src, m]) => ({ src, bytes: m.bytes, gz: gzipSync(m.text, { level: 9 }).length })).sort((a, b) => b.bytes - a.bytes);
  chunks.push({ file: f, name: f.replace(/-[\w-]{8}\.js$/, ''), first: first.has(f), worker: /worker/.test(f), bytes, gz, mods: list });
}
chunks.sort((a, b) => b.bytes - a.bytes);

const firstChunks = chunks.filter((c) => c.first);
const firstBytes = firstChunks.reduce((s, c) => s + c.bytes, 0);
const firstGz = firstChunks.reduce((s, c) => s + c.gz, 0);
const byDir = (cs) => {
  const m = new Map();
  for (const c of cs) for (const x of c.mods) {
    const d = dirOf(x.src);
    const e = m.get(d) || { bytes: 0, gz: 0, n: 0 };
    e.bytes += x.bytes;
    e.gz += x.gz;
    e.n++;
    m.set(d, e);
  }
  return [...m].sort((a, b) => b[1].bytes - a[1].bytes);
};
const lines = [];
lines.push(`build ${dir}; entry ${entry.join(', ')}; modulepreload ${preload.length}`);
lines.push(`\nChunks (KiB minified / gzip, * = fetched before the title):`);
for (const c of chunks) lines.push(`${c.first ? '*' : ' '} ${String(kb(c.bytes)).padStart(8)} ${String(kb(c.gz)).padStart(7)}  ${c.name}${c.worker ? ' (worker)' : ''}`);
lines.push(`  before the title: ${kb(firstBytes)} KiB (${(firstBytes / 1e6).toFixed(2)} MB), gzip ${kb(firstGz)} KiB`);
lines.push(`\nBefore the title, by directory (KiB minified, KiB gzip alone, modules):`);
for (const [d, e] of byDir(firstChunks)) lines.push(`${String(kb(e.bytes)).padStart(8)} ${String(kb(e.gz)).padStart(7)} ${String(e.n).padStart(4)}  ${d}`);
lines.push(`\nBefore the title, the 80 largest modules (KiB minified, gzip alone, chunk):`);
const allFirst = firstChunks.flatMap((c) => c.mods.map((m) => ({ ...m, chunk: c.name }))).sort((a, b) => b.bytes - a.bytes);
for (const m of allFirst.slice(0, 80)) lines.push(`${String(kb(m.bytes)).padStart(8)} ${String(kb(m.gz)).padStart(7)}  ${m.src}  [${m.chunk}]`);
const w = chunks.find((c) => c.worker);
if (w) {
  lines.push(`\nThe ghost worker (${kb(w.bytes)} KiB), by directory:`);
  for (const [d, e] of byDir([w])) lines.push(`${String(kb(e.bytes)).padStart(8)} ${String(kb(e.gz)).padStart(7)} ${String(e.n).padStart(4)}  ${d}`);
}
console.log(lines.join('\n'));
if (outFile) writeFileSync(outFile, JSON.stringify({ dir, entry, preload, firstBytes, firstGz, chunks: chunks.map((c) => ({ ...c, mods: c.mods })) }, null, 1));

// The seams: with the module graph (r10-bundle.config.mjs), each module's minified bytes (the source map's share, or
// for a module with no mapping, a JSON one, its rendered length) and the dominator tree of the static imports from
// src/main.ts. A module's subtree is what leaves the first script if every static import of that module became an
// import(): the module and everything only it brings in.
const graphFile = process.argv[4];
if (graphFile) {
  const g = JSON.parse(readFileSync(graphFile, 'utf8'));
  // (Round 10, the load lane: any worktree's or the main checkout's absolute ids, not only r10-perf's.)
  const rel = (id) => norm(id.replace(/\\/g, '/').replace(/^.*?\/Ghost Sled\/(?:\.claude\/worktrees\/[^/]+\/)?/, '').replace(/^.*?[\/]r10-perf[\/]/, '').replace(/^\0/, ''));
  const minBy = new Map();
  for (const c of chunks) for (const m of c.mods) minBy.set(m.src, (minBy.get(m.src) || 0) + m.bytes);
  const size = (id) => {
    const r = rel(id);
    if (minBy.has(r)) return minBy.get(r);
    return g.mods[id]?.rendered || 0;
  };
  const ids = Object.keys(g.mods);
  const root = ids.find((i) => /src[\/]main\.ts$/.test(i));
  // Static reachability and a reverse post-order.
  const order = [];
  const seen = new Set();
  const visit = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const t of g.mods[id]?.imports || []) if (g.mods[t]) visit(t);
    order.push(id);
  };
  visit(root);
  order.reverse();
  const idx = new Map(order.map((id, i) => [id, i]));
  const preds = new Map(order.map((id) => [id, []]));
  for (const id of order) for (const t of g.mods[id]?.imports || []) if (idx.has(t)) preds.get(t).push(id);
  const idom = new Map([[root, root]]);
  const inter = (a, b) => {
    while (a !== b) {
      while (idx.get(a) > idx.get(b)) a = idom.get(a);
      while (idx.get(b) > idx.get(a)) b = idom.get(b);
    }
    return a;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const id of order) {
      if (id === root) continue;
      let nd = null;
      for (const p of preds.get(id)) if (idom.has(p)) nd = nd === null ? p : inter(p, nd);
      if (nd !== null && idom.get(id) !== nd) {
        idom.set(id, nd);
        changed = true;
      }
    }
  }
  const kids = new Map(order.map((id) => [id, []]));
  for (const id of order) if (id !== root) kids.get(idom.get(id)).push(id);
  const sub = new Map();
  const subOf = (id) => {
    if (sub.has(id)) return sub.get(id);
    let s = size(id);
    for (const k of kids.get(id)) s += subOf(k);
    sub.set(id, s);
    return s;
  };
  const staticBytes = subOf(root);
  const lazy = ids.filter((i) => !seen.has(i)).reduce((s, i) => s + size(i), 0);
  const L = [];
  L.push(`\nThe static closure of src/main.ts: ${order.length} modules, ${kb(staticBytes)} KiB minified (the rest, ${kb(lazy)} KiB, is already behind import()).`);
  L.push(`Seams: the largest dominator subtrees (KiB that would leave the first script; own KiB; importers):`);
  const rows = order.filter((i) => i !== root).map((i) => ({ id: rel(i), sub: sub.get(i), own: size(i), by: preds.get(i).length })).sort((a, b) => b.sub - a.sub);
  for (const r of rows.slice(0, 70)) L.push(`${String(kb(r.sub)).padStart(8)} ${String(kb(r.own)).padStart(7)} ${String(r.by).padStart(3)}  ${r.id}`);
  const want = process.env.SEAMS ? process.env.SEAMS.split(',') : [];
  if (want.length) {
    L.push(`\nNamed seams:`);
    for (const w of want) {
      const hits = rows.filter((r) => r.id.includes(w));
      for (const r of hits) L.push(`${String(kb(r.sub)).padStart(8)} ${String(kb(r.own)).padStart(7)} ${String(r.by).padStart(3)}  ${r.id}  (imported by ${preds.get(order.find((i) => rel(i) === r.id)).map(rel).join(', ').slice(0, 300)})`);
    }
  }
  console.log(L.join('\n'));
  if (outFile) writeFileSync(outFile.replace(/\.json$/, '-seams.json'), JSON.stringify({ staticBytes, lazy, rows, idom: Object.fromEntries([...idom].map(([a, b]) => [rel(a), rel(b)])) }, null, 1));
}
