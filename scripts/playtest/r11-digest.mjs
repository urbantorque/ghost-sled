// Round 11, the perf0 lane: names the cause of every frame over `over` ms in an r11-matrix.js probe, from its ledger
// (shader compile, link and the waits on them, uploads; the GPU's time for the frame; the Long Animation Frame) and, when
// the probe was traced, its devtools trace: the main thread's tasks by wall time and by thread time (a task whose wall
// time far outruns its thread time was waiting for a core, the machine's load, not the game's work), garbage
// collection, style and layout, script compile, and the CPU samples put down to source files and functions through the
// build's hidden maps. Round 10's r10-smooth-digest.mjs, extended. Also, per second of the probe, how busy each thread
// of the page's process and of the GPU process was (wall and thread time).
//   node scripts/playtest/r11-digest.mjs <probe.json> [dist/r11-perf0] [--over=50] [--md=out.md] [--secs]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';

const args = process.argv.slice(2);
const file = args[0];
const dist = args[1] && !args[1].startsWith('--') ? args[1] : 'dist/r11-perf0';
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const OVER = Number(opt.over || 50);
const read = (f) => {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const R = read(file);
const L = R.L;
const tracePath = R.cfg.out + '.trace.json';
const out = [];
const say = (s) => out.push(s);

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
  return `${src}:${o.line}${o.name ? ' ' + o.name : cf.functionName ? ' ' + cf.functionName : ''}`;
};

let T = null;
if (existsSync(tracePath)) {
  const tr = JSON.parse(readFileSync(tracePath, 'utf8'));
  const ev = tr.traceEvents || tr;
  const names = new Map();
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names.set(`${e.pid}:${e.tid}`, e.args.name);
  const pnames = new Map();
  for (const e of ev) if (e.ph === 'M' && e.name === 'process_name') pnames.set(e.pid, e.args.name);
  const count = new Map();
  for (const e of ev) if (e.name === 'FireAnimationFrame') count.set(`${e.pid}:${e.tid}`, (count.get(`${e.pid}:${e.tid}`) || 0) + 1);
  const main = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const [mpid, mtid] = main.split(':').map(Number);
  const mev = ev.filter((e) => e.pid === mpid && e.tid === mtid && e.ph === 'X' && e.dur != null).sort((a, b) => a.ts - b.ts);
  const mark = ev.find((e) => e.name === 'gs-first-frame' && e.pid === mpid);
  const ff = R.meta.ff;
  let off = mark && ff ? mark.ts - ff * 1000 : null;
  if (off == null) {
    const nav = ev.filter((e) => e.name === 'navigationStart' && e.pid === mpid).sort((a, b) => b.ts - a.ts)[0];
    off = nav ? nav.ts : 0;
  }
  const nodes = new Map();
  const samples = [];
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
  const memo = new Map();
  const leafApp = (id) => {
    if (memo.has(id)) return memo.get(id);
    let n = nodes.get(id);
    const leaf = n ? n.callFrame.functionName || n.callFrame.url || '(?)' : '(?)';
    let res = { app: null, leaf };
    while (n) {
      const cf = n.callFrame;
      if (cf.url && /assets\//.test(cf.url)) {
        res = { app: where(cf), leaf };
        break;
      }
      n = n.parent != null ? nodes.get(n.parent) : null;
    }
    memo.set(id, res);
    return res;
  };
  // Every thread's top-level tasks (wall and thread time), for the per-second table.
  const tops = new Map();
  for (const e of ev) {
    if (e.ph !== 'X' || e.dur == null || !(e.name === 'ThreadControllerImpl::RunTask' || e.name === 'RunTask' || e.name === 'ThreadPool_RunTask')) continue;
    const k = `${e.pid}:${e.tid}`;
    if (!tops.has(k)) tops.set(k, []);
    tops.get(k).push(e);
  }
  T = { ev, mev, off, samples, leafApp, main, mpid, names, pnames, tops };
}

const GC = new Set(['MinorGC', 'MajorGC', 'V8.GC_SCAVENGER', 'V8.GC_MARK_COMPACTOR', 'BlinkGC.AtomicPhase']);
const LIFE = new Set(['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'UpdateLayer', 'RecalculateStyles', 'HitTest', 'IntersectionObserverController::computeIntersections']);
const COMPILE = /^(v8\.compile|v8\.compileModule|V8\.CompileCode|EvaluateScript|v8\.evaluateModule|v8\.produceModuleCache|v8\.produceCache|CompileScript|ParseHTML|v8\.parseOnBackground)$/;
const TASK = new Set(['ThreadControllerImpl::RunTask', 'RunTask']);
const ov = (e, a, b) => Math.max(0, Math.min(e.ts + e.dur, b) - Math.max(e.ts, a));
// (The frame's start, in page ms: the rAF time of the frame before it, when the ledger kept it; else its end less dt.)
const phName = { 0: 'other', 1: 'run', 2: 'title', 3: 'results', 4: 'end', 5: 'reel', 6: 'photo', 7: 'garage' };
const inWin = (i) => {
  for (const [k, [a, b]] of Object.entries(R.windows || {})) if (i >= a && i < b) return k;
  return null;
};
const rows = [];
// (The probe's own puts: a sled moved forward more than 60 m in a frame (a set piece's lead-in, the carry to the line)
// builds the ground there at once. Those frames and the 1.5 s after are the probe's, not the game's: named apart, and
// left out of each window's figures in `clean`.)
const tele = new Set();
for (let i = 1; i < (L.z || []).length; i++) if (L.z[i] - L.z[i - 1] > 60 && L.z[i - 1] >= 0) for (let k = i; k < i + 90; k++) tele.add(k);
const clean = {};
for (const [k, [a, b]] of Object.entries(R.windows || {})) {
  const d = [];
  const g = [];
  for (let i = a; i < b; i++) if (!tele.has(i)) { d.push(L.dts[i]); if (L.gpu && L.gpu[i] >= 0) g.push(L.gpu[i]); }
  const sd = [...d].sort((x, y) => x - y);
  const sg = [...g].sort((x, y) => x - y);
  const q = (arr, p) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(p * arr.length))] : null);
  const tot = d.reduce((x, y) => x + y, 0);
  clean[k] = { frames: d.length, secs: +(tot / 1000).toFixed(1), fps: tot ? +((d.length * 1000) / tot).toFixed(1) : null, p50: q(sd, 0.5), p95: q(sd, 0.95), max: sd[sd.length - 1] ?? null, over21: d.filter((x) => x > 21).length, over33: d.filter((x) => x > 33.4).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, gpu50: q(sg, 0.5), gpu95: q(sg, 0.95), teleFrames: b - a - d.length };
}
for (const f of L.long) {
  if (f.dt <= OVER) continue;
  const r = { ...f, win: inWin(f.i), gpu: L.gpu ? L.gpu[f.i] : null, gpuPrev: L.gpu ? L.gpu[f.i - 1] : null, cpuCb: L.cpu ? L.cpu[f.i] : null };
  const acc = (k) => (f.acc[k] ? f.acc[k][0] : 0);
  r.shader = +(acc('compile') + acc('link') + acc('query')).toFixed(1);
  r.upload = +(acc('upload') + acc('mip')).toFixed(1);
  r.buffer = +acc('buffer').toFixed(1);
  r.sync = +acc('sync').toFixed(1);
  r.links = f.acc.link ? f.acc.link[1] : 0;
  const lf = L.loaf.find((x) => x.t <= f.t && x.t + x.dur >= f.t - f.dt + 5);
  r.loaf = lf ? lf.scripts.sort((x, y) => y.dur - x.dur).slice(0, 3).map((s) => `${s.inv || s.fn} ${s.dur}`).join('; ') : '';
  if (T) {
    const b = T.off + f.t * 1000;
    const a = b - f.dt * 1000;
    let busy = 0, tbusy = 0, gc = 0, life = 0, comp = 0;
    const tasks = [];
    let lo = 0, hi = T.mev.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (T.mev[mid].ts + 2e6 < a) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < T.mev.length && T.mev[i].ts < b; i++) {
      const e = T.mev[i];
      const o = ov(e, a, b);
      if (!o) continue;
      if (TASK.has(e.name)) {
        const last = tasks[tasks.length - 1];
        if (!last || e.ts >= last.ts + last.dur) {
          tasks.push(e);
          busy += o;
          if (e.tdur != null) tbusy += (o / e.dur) * e.tdur;
        }
      } else if (GC.has(e.name)) gc += o;
      else if (LIFE.has(e.name)) life += o;
      else if (COMPILE.test(e.name)) comp += o;
    }
    r.busy = +(busy / 1000).toFixed(1);
    r.thread = +(tbusy / 1000).toFixed(1);
    r.gc = +(gc / 1000).toFixed(1);
    r.life = +(life / 1000).toFixed(1);
    r.compileJs = +(comp / 1000).toFixed(1);
    r.idle = +Math.max(0, f.dt - busy / 1000).toFixed(1);
    const by = new Map();
    let ns = 0;
    for (const [ts, id] of T.samples) {
      if (ts < a || ts > b) continue;
      ns++;
      const { app, leaf } = T.leafApp(id);
      const k = app ? app : '(native) ' + leaf;
      by.set(k, (by.get(k) || 0) + 1);
    }
    r.samples = ns;
    r.top = [...by].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round((100 * v) / Math.max(1, ns))}%`);
  }
  const parts = {
    'shader compile': r.shader,
    'texture upload': r.upload,
    'buffer upload': r.buffer,
    'gpu readback': r.sync,
    'garbage collection': r.gc ?? 0,
    'style and layout': r.life ?? 0,
    'script compile and evaluation': r.compileJs ?? 0,
  };
  const named = Object.values(parts).reduce((s, v) => s + v, 0);
  // (Wall time on the main thread that was not thread time: the thread was ready but had no core.)
  const waited = r.thread != null ? Math.max(0, r.busy - r.thread) : 0;
  parts['waiting for a core (the machine)'] = waited;
  parts.script = Math.max(0, (r.busy ?? r.cpuCb ?? f.dt) - named - waited);
  // (A frame whose main thread had time to spare: the GPU, when its own time ran past a vsync, or the compositor.)
  const gpuLong = Math.max(r.gpu ?? 0, r.gpuPrev ?? 0);
  parts[gpuLong > Math.max(16.7, 0.5 * f.dt) ? 'the GPU' : 'main thread idle (GPU process, compositor or the machine)'] = r.idle ?? (r.cpuCb != null ? Math.max(0, f.dt - r.cpuCb) : 0);
  const ranked = Object.entries(parts).sort((x, y) => y[1] - x[1]);
  r.cause = tele.has(f.i) ? "the probe's put (ground built at once)" : ranked[0][0];
  r.parts = ranked.filter(([, v]) => v >= 3).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
  rows.push(r);
}
say(`# ${basename(file)}: ${R.meta.mountain}, tier ${R.meta.tier}, dpr ${R.meta.dpr}, ${R.meta.size ? R.meta.size.join('x') : ''}; trace ${T ? 'yes' : 'no'}`);
for (const [k, s] of Object.entries(R.sums || {})) say(`- ${k}: ${s.frames} frames, ${s.fps} fps, p50 ${s.p50}, p95 ${s.p95}, max ${s.max}; over 33 ${s.over33}, over 50 ${s.over50}, over 100 ${s.over100}; GPU p50 ${s.gpu50} p95 ${s.gpu95}; callback p50 ${s.cpu50} p95 ${s.cpu95}`);
say(`- errors: ${R.errors.length ? R.errors.join(' | ') : 'none'}`);
say(`\n| frame | ms | window | phase | m | cause | parts (ms) | busy / thread | gpu | links | LoAF scripts | samples |`);
say(`|---|---|---|---|---|---|---|---|---|---|---|---|`);
for (const r of rows) say(`| ${r.i} | ${Math.round(r.dt)} | ${r.win ?? ''} | ${r.ph} | ${r.z} | ${r.cause} | ${r.parts} | ${r.busy ?? ''} / ${r.thread ?? ''} | ${r.gpu ?? ''} | ${r.links} | ${r.loaf} | ${(r.top || []).slice(0, 3).join('; ')} |`);
// Causes by time lost (each frame's time past 16.7 ms), by window.
const lost = new Map();
for (const r of rows) {
  const k = `${r.win ?? r.ph}: ${r.cause}`;
  lost.set(k, (lost.get(k) || 0) + Math.max(0, r.dt - 16.7));
}
say(`\nTime lost by window and cause (ms past 16.7): ${[...lost].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join('; ')}`);
// Per second: each thread's wall and thread time (ms a second), the page's process and the GPU process.
if (T && opt.secs) {
  const t0 = T.off;
  const busyBy = new Map();
  for (const [k, list] of T.tops) {
    const [pid] = k.split(':').map(Number);
    const pn = T.pnames.get(pid) || '';
    if (pid !== T.mpid && !/gpu/i.test(pn)) continue;
    const nm = `${/gpu/i.test(pn) ? 'gpu' : 'page'}:${T.names.get(k) || k}`;
    for (const e of list) {
      const s = Math.floor((e.ts - t0) / 1e6);
      const m = busyBy.get(nm) || new Map();
      const cur = m.get(s) || [0, 0];
      cur[0] += e.dur / 1000;
      cur[1] += (e.tdur ?? 0) / 1000;
      m.set(s, cur);
      busyBy.set(nm, m);
    }
  }
  say(`\nPer second (page s), wall/thread ms of each thread's top-level tasks:`);
  const keys = [...busyBy.keys()].sort();
  const secs = new Set();
  for (const m of busyBy.values()) for (const s of m.keys()) secs.add(s);
  for (const s of [...secs].sort((a, b) => a - b)) say(`${s}s ` + keys.map((k) => { const v = busyBy.get(k).get(s); return v && v[0] > 20 ? `${k} ${Math.round(v[0])}/${Math.round(v[1])}` : ''; }).filter(Boolean).join(' | '));
}
const text = out.join('\n');
if (opt.md) writeFileSync(opt.md, text);
if (opt.json) console.log(JSON.stringify({ file: basename(file), clock: R.marks.clock, meta: R.meta, sums: R.sums, clean, firstRun: (() => { const k = (L.ph || []).indexOf(1); return k < 0 ? null : Math.max(...L.dts.slice(k, k + 4)); })(), rows: rows.map((r) => ({ i: r.i, dt: r.dt, win: r.win, ph: r.ph, z: r.z, cause: r.cause, parts: r.parts, gpu: r.gpu, loaf: r.loaf, top: r.top })) }));
else console.log(text);
