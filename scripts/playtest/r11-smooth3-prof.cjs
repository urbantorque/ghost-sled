// Round 11, the smooth3 lane: a CPU profile from r11-smooth3-press.js, read. The profile's samples are cut into busy
// stretches (no idle sample for more than `gap` ms); for each stretch over `min` ms: when it started after the profile
// did, how long it ran, and the functions that held it, by their own time and by the time under them (each named back to
// its source through the build's hidden source map, dist/<build>/assets/*.map).
//   node scripts/playtest/r11-smooth3-prof.cjs <probe.json> <dist dir> [--min=20] [--gap=4] [--top=14]
const fs = require('fs');
const path = require('path');
const { SourceMapConsumer } = require('source-map-js');

const args = process.argv.slice(2);
const opt = (k, d) => {
  const a = args.find((x) => x.startsWith(`--${k}=`));
  return a ? Number(a.split('=')[1]) : d;
};
const [file, dist] = args.filter((a) => !a.startsWith('--'));
const MIN = opt('min', 20);
const GAP = opt('gap', 4);
const TOP = opt('top', 14);
const read = (f) => {
  const s = fs.readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const R = read(file);
const P = R.profile;
const maps = new Map();
const mapFor = (url) => {
  const base = url.split('/').pop().split('?')[0];
  if (maps.has(base)) return maps.get(base);
  let m = null;
  const f = dist && path.join(dist, 'assets', base + '.map');
  if (f && fs.existsSync(f)) m = new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8')));
  maps.set(base, m);
  return m;
};
const nodes = new Map();
for (const n of P.nodes) nodes.set(n.id, n);
const parent = new Map();
for (const n of P.nodes) for (const ch of n.children || []) parent.set(ch, n.id);
const names = new Map();
const nameOf = (id) => {
  if (names.has(id)) return names.get(id);
  const cf = nodes.get(id).callFrame;
  let s = cf.functionName || '(anon)';
  if (cf.url) {
    const m = mapFor(cf.url);
    if (m) {
      const o = m.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber });
      if (o && o.source) s = `${o.name || cf.functionName || '(anon)'} ${o.source.replace(/^.*?src\//, 'src/').replace(/^.*node_modules\//, '')}:${o.line}`;
      else s += ' ' + cf.url.split('/').pop() + ':' + (cf.lineNumber + 1) + ':' + cf.columnNumber;
    } else s += ' ' + cf.url.split('/').pop() + ':' + (cf.lineNumber + 1);
  }
  names.set(id, s);
  return s;
};
// Sample times (ms from the profile's start).
const ts = [];
let t = 0;
for (let i = 0; i < P.samples.length; i++) {
  t += P.timeDeltas[i] / 1000;
  ts.push(t);
}
const idle = (id) => {
  return nodes.get(id).callFrame.functionName === '(idle)';
};
const out = [];
let s0 = -1;
let lastBusy = -1;
const segs = [];
for (let i = 0; i < P.samples.length; i++) {
  const busy = !idle(P.samples[i]);
  if (busy) {
    if (s0 < 0) s0 = i;
    lastBusy = i;
  } else if (s0 >= 0 && ts[i] - ts[lastBusy] > GAP) {
    segs.push([s0, lastBusy]);
    s0 = -1;
  }
}
if (s0 >= 0) segs.push([s0, lastBusy]);
for (const [a, b] of segs) {
  const dur = ts[b] - ts[a];
  if (dur < MIN) continue;
  const self = new Map();
  const incl = new Map();
  for (let i = a; i <= b; i++) {
    const dt = i + 1 < ts.length ? ts[i + 1] - ts[i] : 0;
    const id = P.samples[i];
    const k = nameOf(id);
    self.set(k, (self.get(k) || 0) + dt);
    const seen = new Set();
    for (let x = id; x !== undefined; x = parent.get(x)) {
      const kk = nameOf(x);
      if (seen.has(kk)) continue;
      seen.add(kk);
      incl.set(kk, (incl.get(kk) || 0) + dt);
    }
  }
  const top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, TOP).map(([k, v]) => `${v.toFixed(1).padStart(7)}  ${k}`);
  out.push(`== busy ${ts[a].toFixed(1)} ms after the profile's start, ${dur.toFixed(1)} ms`);
  out.push('-- by own time');
  out.push(...top(self));
  out.push('-- by time under');
  out.push(...top(incl).filter((l) => !/\(root\)|\(program\)/.test(l)));
}
console.log(`${path.basename(file)}: ${P.samples.length} samples over ${(ts[ts.length - 1] || 0).toFixed(0)} ms; page ${JSON.stringify(R.page && { press: R.page.press, phase: R.page.phase, ready: R.page.ready, ctx: R.page.ctx, core: R.page.core })}; errors ${JSON.stringify(R.errors)}`);
console.log(out.join('\n'));
