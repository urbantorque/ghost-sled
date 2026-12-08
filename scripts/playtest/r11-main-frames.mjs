// Round 11, the main lane after the sitting (DECISIONS 447): r11-main-trace.js's Low profiles read a frame at a time.
// Each run of samples under the app's own frame (app.ts frame, the requestAnimationFrame callback) is one frame's
// script; the rest between them is the browser's (style, layout, paint, the GPU's commands: "(program)") and timers.
// For each probe: the frames' script times (median, p90, p95, the longest), what the time between them holds, and
// for the frames over a threshold, where their script went (self time by source file, against the median frame's).
//   node scripts/playtest/r11-main-frames.mjs <out-dir> <probe> [<probe>...]   (LONG=ms, the threshold; default 22;
//   BY=caller: by the nearest function of the game's own instead of by file; TOP=n rows)
import fs from 'node:fs';
import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';

const dir = process.argv[2];
const names = process.argv.slice(3);
const LONG = +(process.env.LONG || 22);
const maps = new Map();
const mapFor = (dist, url) => {
  const f = url.split('/').pop().split('?')[0];
  const key = `${dist}/${f}`;
  if (!maps.has(key)) {
    const p = path.join(dir, dist, 'assets', `${f}.map`);
    maps.set(key, fs.existsSync(p) ? new TraceMap(fs.readFileSync(p, 'utf8')) : null);
  }
  return maps.get(key);
};
const read = (name) => {
  const t = fs.readFileSync(path.join(dir, `${name}.json`), 'utf8');
  const line = t.split('\n').find((x) => x.startsWith('"{') || x.startsWith('{'));
  const v = JSON.parse(line);
  return typeof v === 'string' ? JSON.parse(v) : v;
};
const q = (s, p) => (s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN);
const r1 = (x) => +x.toFixed(1);

for (const name of names) {
  const o = read(name);
  const dist = /r10/.test(name) ? 'dist-r10' : 'dist-r11';
  for (const [ri, r] of o.rounds.entries()) {
    const prof = r.profile;
    const byId = new Map(prof.nodes.map((n) => [n.id, n]));
    const parent = new Map();
    for (const n of prof.nodes) for (const k of n.children || []) parent.set(k, n.id);
    const at = new Map();
    for (const n of prof.nodes) {
      const cf = n.callFrame;
      let file = cf.url ? cf.url.split('/').pop() : cf.functionName || '(native)';
      let fn = cf.functionName || '(anon)';
      if (cf.url && /\/assets\//.test(cf.url) && cf.lineNumber >= 0) {
        const m = mapFor(dist, cf.url);
        if (m) {
          const p = originalPositionFor(m, { line: cf.lineNumber + 1, column: cf.columnNumber });
          file = (p.source || '?').replace(/^.*?(src\/|node_modules\/)/, '$1');
          fn = `${p.name || cf.functionName || '(anon)'}:${p.line ?? '?'}`;
        }
      }
      at.set(n.id, { file, fn });
    }
    // Is a node under the app's frame (its requestAnimationFrame callback)?
    const under = new Map();
    const isFrame = (id) => {
      if (under.has(id)) return under.get(id);
      const w = at.get(id);
      let v = w.file === 'src/game/app.ts' && /^frame:/.test(w.fn);
      if (!v) {
        const p = parent.get(id);
        v = p != null ? isFrame(p) : false;
      }
      under.set(id, v);
      return v;
    };
    // (BY=caller: each sample to the nearest function of the game's own on its stack, file and function.)
    const key = (id) => {
      if (process.env.BY !== 'caller') return at.get(id).file;
      for (let p = id; p != null; p = parent.get(p)) {
        const w = at.get(p);
        if (w.file.startsWith('src/')) return `${w.file} ${w.fn}`;
      }
      return at.get(id).file;
    };
    const { samples, timeDeltas } = prof;
    const frames = [];
    let cur = null;
    const between = new Map();
    let betweenTotal = 0;
    for (let i = 0; i < samples.length; i++) {
      const dt = Math.max(0, i + 1 < timeDeltas.length ? timeDeltas[i + 1] : 0) / 1000;
      const id = samples[i];
      if (isFrame(id)) {
        if (!cur) frames.push((cur = { ms: 0, files: new Map() }));
        cur.ms += dt;
        const f = key(id);
        cur.files.set(f, (cur.files.get(f) || 0) + dt);
      } else {
        // (A sample outside: the frame's script is over, unless it is a lone sample's gap.)
        const n = byId.get(id).callFrame.functionName;
        if (n !== '(idle)') {
          const f = n === '(program)' || n === '(garbage collector)' ? n : at.get(id).file;
          between.set(f, (between.get(f) || 0) + dt);
          betweenTotal += dt;
        }
        cur = null;
      }
    }
    const ms = frames.map((f) => f.ms).sort((a, b) => a - b);
    const total = ms.reduce((a, b) => a + b, 0);
    const head = o.cfg.mode === 'low' ? `${r.meta.mountain} ${r.meta.tier}, ${r.dts.length} intervals, p50 ${q([...r.dts].sort((a, b) => a - b), 0.5)}` : `ride round ${ri + 1}`;
    console.log(`\n# ${name}: ${head}`);
    console.log(`frames' script: ${frames.length} runs, ${r1(total)} ms; median ${r1(q(ms, 0.5))}, p90 ${r1(q(ms, 0.9))}, p95 ${r1(q(ms, 0.95))}, longest ${ms.slice(-5).map(r1).join(' ')}`);
    console.log(`between frames: ${r1(betweenTotal)} ms: ${[...between.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${r1(v)}`).join('; ')}`);
    // Where the long frames' script went, against an ordinary frame's (the mean over frames at or under the median).
    const med = q(ms, 0.5);
    const ord = new Map();
    const ordF = frames.filter((f) => f.ms <= med);
    for (const f of ordF) for (const [k, v] of f.files) ord.set(k, (ord.get(k) || 0) + v / ordF.length);
    const long = frames.filter((f) => f.ms > LONG);
    const lg = new Map();
    for (const f of long) for (const [k, v] of f.files) lg.set(k, (lg.get(k) || 0) + v / Math.max(1, long.length));
    console.log(`frames over ${LONG} ms: ${long.length}; their script by file, a frame (ordinary frame's after the slash):`);
    const keys = [...new Set([...lg.keys(), ...ord.keys()])].sort((a, b) => (lg.get(b) || 0) - (ord.get(b) || 0) - ((lg.get(a) || 0) - (ord.get(a) || 0)));
    for (const k of keys.slice(0, +(process.env.TOP || 16))) console.log(`  ${r1(lg.get(k) || 0)} / ${r1(ord.get(k) || 0)}  ${k}`);
  }
}
