// Round 11, the main lane after the quiet sitting (DECISIONS 446): r11-main-trace.js's profiles read against the
// builds' source maps. For each probe: where the CPU went (idle, the program, GC, and self and total time by source file
// and by function), and for a ride the app's state each frame from the click to the run, for a Low probe its frames.
//   node scripts/playtest/r11-main-trace.mjs <out-dir> [probe names...]   (default: every *.json in <out-dir>)
// <out-dir>/dist-r10 and dist-r11 hold the builds with their maps; a probe named *-r10* reads r10's, else r11's.
import fs from 'node:fs';
import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';

const dir = process.argv[2];
const names = process.argv.slice(3).length ? process.argv.slice(3) : fs.readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5));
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
const ms = (x) => +(x / 1000).toFixed(1);

function digest(profile, dist) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const k of n.children || []) parent.set(k, n.id);
  const self = new Map();
  const { samples, timeDeltas } = profile;
  for (let i = 0; i < samples.length; i++) {
    const dt = i + 1 < timeDeltas.length ? timeDeltas[i + 1] : 0;
    self.set(samples[i], (self.get(samples[i]) || 0) + Math.max(0, dt));
  }
  const where = (n) => {
    const cf = n.callFrame;
    if (!cf.url) return { file: cf.functionName || '(native)', fn: cf.functionName || '(anon)' };
    const m = /\/assets\//.test(cf.url) ? mapFor(dist, cf.url) : null;
    if (!m || cf.lineNumber < 0) return { file: cf.url.split('/').pop(), fn: cf.functionName || '(anon)' };
    const o = originalPositionFor(m, { line: cf.lineNumber + 1, column: cf.columnNumber });
    const src = (o.source || '?').replace(/^.*?(src\/|node_modules\/)/, '$1');
    return { file: src, fn: `${o.name || cf.functionName || '(anon)'}:${o.line ?? '?'}` };
  };
  const at = new Map();
  for (const n of profile.nodes) at.set(n.id, where(n));
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  const cat = { idle: 0, program: 0, gc: 0, js: 0 };
  const files = new Map();
  const fns = new Map();
  const incl = new Map();
  for (const [id, t] of self) {
    const n = byId.get(id);
    const name = n.callFrame.functionName;
    if (name === '(idle)') cat.idle += t;
    else if (name === '(program)') cat.program += t;
    else if (name === '(garbage collector)') cat.gc += t;
    else cat.js += t;
    const w = at.get(id);
    files.set(w.file, (files.get(w.file) || 0) + t);
    const k = `${w.file} ${w.fn}`;
    fns.set(k, (fns.get(k) || 0) + t);
    // Total time: each source function on the sample's stack once.
    const seen = new Set();
    for (let p = id; p != null; p = parent.get(p)) {
      const q = at.get(p);
      const kk = `${q.file} ${q.fn}`;
      if (seen.has(kk)) continue;
      seen.add(kk);
      incl.set(kk, (incl.get(kk) || 0) + t);
    }
  }
  const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
  const K = +(process.env.TOP || 1);
  return { total, cat, files: top(files, 18 * K), fns: top(fns, 22 * K), incl: top(incl, 30 * K) };
}

for (const name of names) {
  const o = read(name);
  const dist = /r10/.test(name) ? 'dist-r10' : 'dist-r11';
  console.log(`\n# ${name} (${o.cfg.mode}, ${o.cfg.throttle}x${o.cfg.mode === 'low' ? `, m=${o.cfg.m}` : ''})`);
  o.rounds.forEach((r, i) => {
    // (DECISIONS 447: a timeline round, the main thread's events by name, self time.)
    if (r.timeline) {
      const s = [...r.dts].sort((a, b) => a - b);
      const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
      console.log(`
## ${r.meta.mountain} at ${r.meta.z} m, ${r.meta.tier}: ${r.dts.length} frames, p50 ${q(0.5)}, p95 ${q(0.95)}; ${r.timeline.events} events`);
      console.log('self: ' + Object.entries(r.timeline.self).map(([k, v]) => `${k} ${v}`).join('; '));
      return;
    }
    const d = digest(r.profile, dist);
    if (o.cfg.mode === 'ride') {
      console.log(`\n## round ${i + 1}: Ride in the page ${r.rideIn} ms, click to run ${r.clickToRun} ms`);
      const F = r.frames || [];
      const marks = [];
      let prev = null;
      for (const f of F) {
        const s = `${f.ph}${f.warming ? ' warming' : ''}${f.sn ? ' startNext' : ''}${f.ctx ? ` audio:${f.ctx}` : ''}${f.core ? ' core' : ''}`;
        if (s !== prev) marks.push(`${f.t - r.clickAt} ${s}`);
        prev = s;
      }
      const gaps = [];
      for (let k = 1; k < F.length; k++) if (F[k].t - F[k - 1].t > 100) gaps.push(`${F[k - 1].t - r.clickAt}+${F[k].t - F[k - 1].t}`);
      console.log(`frames ${F.length}; state changes (ms after the click): ${marks.join(' | ')}`);
      console.log(`frames over 100 ms (start+length, after the click): ${gaps.join(', ') || 'none'}`);
      console.log(`console: ${(r.logs || []).join(' | ') || 'none'}`);
      console.log(`js after the click: ${(r.js || []).filter((j) => j.t >= r.clickAt).map((j) => `${j.f} @${j.t - r.clickAt}-${j.end - r.clickAt}`).join('; ')}`);
    } else {
      const s = [...r.dts].sort((a, b) => a - b);
      const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
      console.log(`\n## ${r.meta.mountain} at ${r.meta.z} m, ${r.meta.tier}: ${r.dts.length} frames, p50 ${q(0.5)}, p95 ${q(0.95)}, over 33.4 ${r.dts.filter((x) => x > 33.4).length}, over 50 ${r.dts.filter((x) => x > 50).length}`);
    }
    console.log(`profiled ${ms(d.total)} ms: idle ${ms(d.cat.idle)}, program ${ms(d.cat.program)}, GC ${ms(d.cat.gc)}, script ${ms(d.cat.js)}`);
    console.log('self by file: ' + d.files.map(([k, v]) => `${k} ${ms(v)}`).join('; '));
    console.log('self by function:');
    for (const [k, v] of d.fns) console.log(`  ${ms(v)} ${k}`);
    console.log('total by function:');
    for (const [k, v] of d.incl) console.log(`  ${ms(v)} ${k}`);
  });
}
