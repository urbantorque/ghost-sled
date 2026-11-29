// Round 10, the perf lane: reads what r10-smooth.js's ride mode wrote (its JSON and the devtools trace beside it) and
// names the cause of every long frame. The trace gives the main thread's work in each frame (garbage collection, style
// and layout, script compile and evaluation, the tasks' total) and its CPU samples (put down to source modules through
// the build's hidden source maps); the page's own ledger gives what WebGL and audio took inside the script (shader
// compile, link and the sync queries after them, texture and buffer uploads, decodes).
//   node scripts/playtest/r10-smooth-digest.mjs <ride.json> [dist/r10-perf-map] [--over=50] [--md=out.md]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';

const args = process.argv.slice(2);
const file = args[0];
const dist = args[1] && !args[1].startsWith('--') ? args[1] : 'dist/r10-perf-map';
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const OVER = Number(opt.over || 50);
const raw = readFileSync(file, 'utf8');
const parseOut = (raw) => {
  // (playwright-cli may print an update banner first; run-code prints the return value as JSON, a string of JSON.)
  const at = raw.search(/^["{]/m);
  let v = JSON.parse(raw.slice(at < 0 ? 0 : at).trim());
  if (typeof v === 'string') v = JSON.parse(v);
  return v;
};
const R = parseOut(raw);
const L = R.L;
const tracePath = R.cfg.out + '.trace.json';
const out = [];
const say = (s) => out.push(s);

// Source maps, loaded on demand per chunk.
const maps = new Map();
const smFor = (url) => {
  const f = (url || '').split('/').pop().split('?')[0];
  if (!f.endsWith('.js')) return null;
  if (maps.has(f)) return maps.get(f);
  const p = join(dist, 'assets', f + '.map');
  const smc = existsSync(p) ? new SourceMapConsumer(JSON.parse(readFileSync(p, 'utf8'))) : null;
  maps.set(f, smc);
  return smc;
};
const where = (cf) => {
  const smc = smFor(cf.url);
  if (!smc) return cf.url ? `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}` : cf.functionName || '(native)';
  const o = smc.originalPositionFor({ line: cf.lineNumber + 1, column: Math.max(0, cf.columnNumber) });
  if (!o.source) return `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}`;
  const src = o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '');
  return `${src}:${o.line}${o.name ? ' ' + o.name : ''}`;
};
const modOf = (w) => w.split(':')[0];

let T = null;
if (existsSync(tracePath)) {
  const tr = JSON.parse(readFileSync(tracePath, 'utf8'));
  const ev = tr.traceEvents || tr;
  const count = new Map();
  for (const e of ev) if (e.name === 'FireAnimationFrame') count.set(`${e.pid}:${e.tid}`, (count.get(`${e.pid}:${e.tid}`) || 0) + 1);
  const main = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const [mpid, mtid] = main.split(':').map(Number);
  const mev = ev.filter((e) => e.pid === mpid && e.tid === mtid && e.ph === 'X' && e.dur != null).sort((a, b) => a.ts - b.ts);
  // Align performance.now() to the trace's clock by the first-frame mark.
  const mark = ev.find((e) => e.name === 'gs-first-frame' && e.pid === mpid);
  const ff = R.meta.ff;
  let off = mark && ff ? mark.ts - ff * 1000 : null;
  if (off == null) {
    const nav = ev.filter((e) => e.name === 'navigationStart' && e.pid === mpid).sort((a, b) => b.ts - a.ts)[0];
    off = nav ? nav.ts : 0;
  }
  // CPU samples (ProfileChunk), with their nodes.
  const nodes = new Map();
  const samples = [];
  // (Only the main thread's profile: its Profile event is on the main thread, and its chunks carry the same id from
  // the sampler's thread. The ghost worker profiles in the same process.)
  const profIds = new Set(ev.filter((e) => e.name === 'Profile' && e.pid === mpid && e.tid === mtid).map((e) => e.id));
  const prof = ev.filter((e) => e.pid === mpid && (e.name === 'Profile' || e.name === 'ProfileChunk') && profIds.has(e.id)).sort((a, b) => a.ts - b.ts);
  let st = null;
  for (const e of prof) {
    const d = e.args && e.args.data;
    if (!d) continue;
    if (e.name === 'Profile') {
      st = d.startTime;
      continue;
    }
    const cp = d.cpuProfile || {};
    for (const n of cp.nodes || []) nodes.set(n.id, n);
    const td = d.timeDeltas || [];
    const ss = cp.samples || [];
    for (let i = 0; i < ss.length; i++) {
      st += td[i] || 0;
      samples.push([st, ss[i]]);
    }
  }
  const leafApp = (id) => {
    // The first frame from the leaf up that is the game's script (a URL), else the leaf's own name.
    let n = nodes.get(id);
    const leaf = n ? n.callFrame.functionName || n.callFrame.url || '(?)' : '(?)';
    while (n) {
      const cf = n.callFrame;
      if (cf.url && /assets\//.test(cf.url)) return { app: where(cf), leaf };
      n = n.parent != null ? nodes.get(n.parent) : null;
    }
    return { app: null, leaf };
  };
  T = { mev, off, samples, leafApp, main, n: ev.length };
}

const GC = new Set(['MinorGC', 'MajorGC']);
const LIFE = new Set(['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'UpdateLayer', 'RecalculateStyles', 'ScheduleStyleRecalculation', 'HitTest', 'IntersectionObserverController::computeIntersections']);
const COMPILE = /^(v8\.compile|v8\.compileModule|V8\.CompileCode|EvaluateScript|v8\.evaluateModule|v8\.produceModuleCache|v8\.produceCache|CompileScript|ParseHTML|v8\.parseOnBackground)$/;
const TASK = new Set(['ThreadControllerImpl::RunTask', 'RunTask']);
const ov = (e, a, b) => Math.max(0, Math.min(e.ts + e.dur, b) - Math.max(e.ts, a));

const rows = [];
const phaseName = (p) => p;
for (const f of L.long) {
  if (f.dt <= OVER) continue;
  const r = { ...f };
  const acc = (k) => (f.acc[k] ? f.acc[k][0] : 0);
  r.shader = +(acc('compile') + acc('link') + acc('query')).toFixed(1);
  r.upload = +(acc('upload') + acc('mip')).toFixed(1);
  r.buffer = +acc('buffer').toFixed(1);
  r.audio = +(acc('audio') + acc('worklet')).toFixed(1);
  r.sync = +acc('sync').toFixed(1);
  r.links = f.acc.link ? f.acc.link[1] : 0;
  r.uploads = f.acc.upload ? f.acc.upload[1] : 0;
  if (T) {
    const b = T.off + f.t * 1000;
    const a = b - f.dt * 1000;
    let busy = 0, gc = 0, life = 0, comp = 0, gcMax = 0;
    const tasks = [];
    let i = 0;
    let lo = 0, hi = T.mev.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (T.mev[mid].ts + 2e6 < a) lo = mid + 1; else hi = mid; }
    for (i = lo; i < T.mev.length && T.mev[i].ts < b; i++) {
      const e = T.mev[i];
      const o = ov(e, a, b);
      if (!o) continue;
      if (TASK.has(e.name)) {
        const last = tasks[tasks.length - 1];
        if (!last || e.ts >= last.ts + last.dur) { tasks.push(e); busy += o; }
      } else if (GC.has(e.name)) { gc += o; gcMax = Math.max(gcMax, e.dur); }
      else if (LIFE.has(e.name)) life += o;
      else if (COMPILE.test(e.name)) comp += o;
    }
    r.busy = +(busy / 1000).toFixed(1);
    r.gc = +(gc / 1000).toFixed(1);
    r.life = +(life / 1000).toFixed(1);
    r.compileJs = +(comp / 1000).toFixed(1);
    r.idle = +Math.max(0, f.dt - busy / 1000).toFixed(1);
    // Samples in the window: by the game's module and function, and the leaf (native work such as GL calls or GC).
    const by = new Map(), leaf = new Map();
    let ns = 0;
    for (const [ts, id] of T.samples) {
      if (ts < a || ts > b) continue;
      ns++;
      const { app, leaf: lf } = T.leafApp(id);
      const k = app || '(no game frame)';
      by.set(k, (by.get(k) || 0) + 1);
      leaf.set(lf, (leaf.get(lf) || 0) + 1);
    }
    const top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round((100 * v) / Math.max(1, ns))}%`);
    r.samples = ns;
    r.top = top(by);
    r.leaves = top(leaf);
    const mods = new Map();
    for (const [k, v] of by) mods.set(modOf(k), (mods.get(modOf(k)) || 0) + v);
    r.topMods = top(mods);
  }
  // The cause: the biggest named share of the frame.
  const parts = {
    'shader compile': r.shader,
    'texture upload': r.upload,
    'buffer upload': r.buffer,
    'audio set-up': r.audio,
    'gpu readback': r.sync,
    'garbage collection': r.gc ?? 0,
    'style and layout': r.life ?? 0,
    'script compile and evaluation': r.compileJs ?? 0,
  };
  const named = Object.values(parts).reduce((s, v) => s + v, 0);
  parts.script = Math.max(0, (r.busy ?? f.dt) - named);
  parts['main thread idle (gpu or vsync)'] = r.idle ?? 0;
  const ranked = Object.entries(parts).sort((x, y) => y[1] - x[1]);
  r.cause = ranked[0][0];
  r.parts = ranked.filter(([, v]) => v >= 3).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
  rows.push(r);
}

const runRows = rows.filter((r) => r.ph === 'run');
const other = rows.filter((r) => r.ph !== 'run');
say(`# ${basename(file)}: ${R.meta.mountain}, tier ${R.meta.tier}, dpr ${R.meta.dpr}, ${R.meta.size.join('x')}, ${R.meta.gpu}`);
say(`Run frames ${R.sum.frames}: p50 ${R.sum.p50}, p95 ${R.sum.p95}, p99 ${R.sum.p99}, max ${R.sum.max}; over 33 ms ${R.sum.over33}, over 50 ${R.sum.over50}, over 100 ${R.sum.over100}. First frame ${Math.round(R.meta.ff)} ms; title at ${Math.round(R.marks.titleAt)}; run at ${Math.round(R.marks.runAt)}; trace ${T ? 'yes' : 'no'}.`);
say(`Programs at the end ${R.meta.programs}, textures ${R.meta.tex}, geometries ${R.meta.geo}. Errors: ${R.errors.length ? R.errors.join(' | ') : 'none'}`);
const table = (list, title) => {
  say(`\n## ${title} (${list.length})\n`);
  say(`| # | ms | phase | m | run s | cause | parts (ms) | busy | links | uploads | where the script was |`);
  say(`|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const r of list) say(`| ${r.i} | ${Math.round(r.dt)} | ${r.ph} | ${r.z} | ${r.rt} | ${r.cause} | ${r.parts} | ${r.busy ?? ''} | ${r.links} | ${r.uploads} | ${(r.top || []).slice(0, 3).join('; ')} |`);
};
table(runRows, `Frames over ${OVER} ms in the run`);
table(other, `Frames over ${OVER} ms outside the run (load, title, switch, results)`);
// Causes ranked by time lost (a frame's time beyond one 60 Hz frame), by primary cause and by every share.
const lost = (list) => {
  const prim = new Map();
  for (const r of list) prim.set(r.cause, (prim.get(r.cause) || 0) + (r.dt - 16.7));
  return [...prim].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${Math.round(v)} ms over ${list.filter((r) => r.cause === k).length} frames`);
};
say(`\n## Causes ranked by time lost to frames over ${OVER} ms (beyond 16.7 ms each)\n`);
say(`In the run: ${lost(runRows).join('; ') || 'none'}`);
say(`Outside it: ${lost(other).join('; ') || 'none'}`);
// Shader programs by when they linked.
const st = R.meta.stages || [];
const bucket = (p) => {
  if (p.ph !== 'run' && p.ph !== 'crashed' && p.ph !== 'finished') return p.ph === 'title' || p.ph === 'boot' ? (p.t < (R.marks.switchAt?.at ?? Infinity) ? 'load and title' : 'title after the switch') : p.ph;
  if (p.rt < 5) return 'run, first 5 s';
  const s = st.findIndex(([, z0, z1]) => p.z >= z0 && p.z < z1);
  return `run, stage ${s + 1}`;
};
const pb = new Map();
for (const p of L.programs) pb.set(bucket(p), (pb.get(bucket(p)) || 0) + 1);
say(`\n## Shader programs linked (${L.programs.length}), by when\n`);
say([...pb].map(([k, v]) => `${k}: ${v}`).join('; '));
const runP = L.programs.filter((p) => p.ph === 'run');
if (runP.length) say(`In the run, at: ${runP.map((p) => `${p.rt}s/${p.z}m`).join(', ')}`);
const upRun = L.uploads.filter((u) => u.ph === 'run');
say(`\n## Texture uploads after the run starts: ${upRun.length} calls, ${Math.round(upRun.reduce((s, u) => s + u.ms, 0))} ms`);
const ub = new Map();
for (const u of upRun) {
  const k = `${u.fn} ${u.w}x${u.h}`;
  const e = ub.get(k) || { n: 0, ms: 0, first: u.rt };
  e.n++;
  e.ms += u.ms;
  ub.set(k, e);
}
say([...ub].sort((a, b) => b[1].ms - a[1].ms).slice(0, 20).map(([k, e]) => `${k}: ${e.n} (${e.ms.toFixed(1)} ms, first at ${e.first}s)`).join('; '));
say(`\n## Audio\n`);
say(L.audio.map((a) => `${a.kind} @${Math.round(a.t)} (${a.ph} ${a.rt}s) sync ${a.sync} ms${a.bytes ? ', ' + Math.round(a.bytes / 1024) + ' KiB' : ''}${a.done ? ', done @' + Math.round(a.done) : ''}`).join('\n'));
say(`\n## Fetches during the run\n`);
say(L.res.filter((x) => x.ph === 'run').map((x) => `${x.name} ${x.kind} @${Math.round(x.t)}-${Math.round(x.end)} ${Math.round((x.body || 0) / 1024)} KiB (${x.rt}s, ${x.z} m)`).join('\n') || 'none');
say(`\n## Long animation frames over 100 ms (the browser's own attribution)\n`);
for (const f of L.loaf.filter((x) => x.dur > 100)) say(`@${Math.round(f.t)} ${f.ph} ${f.z}m ${f.dur} ms (block ${f.block}, style ${f.style}): ${f.scripts.map((s) => `${s.type} ${s.inv} ${s.url}:${s.pos} ${s.dur} ms${s.forced ? ' forced ' + s.forced : ''}`).join('; ')}`);
const text = out.join('\n');
console.log(text);
if (opt.md) writeFileSync(opt.md, text);
if (opt.json) writeFileSync(opt.json, JSON.stringify(rows, null, 1));
