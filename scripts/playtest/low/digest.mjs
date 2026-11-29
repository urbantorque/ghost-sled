// Round 10, the low lane: tables from a sitting's raw JSON (run.sh's output folder).
//   node scripts/playtest/low/digest.mjs <dir> [--draws=20]
// bar-<tag>-m<N>.json  r10-smooth.js low6x rides: the median and p95 of the run's frames after its first 5 s;
// lp-<tag>-m<N>.json   lowprof.js: ms a frame by system, the draws by thing drawn, the callbacks outside the frame;
// ft-<tag>-m<N>.json   frametrace.js: the page's lifecycle, ms a second.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';

const dir = process.argv[2];
const opt = Object.fromEntries(process.argv.slice(3).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const NDRAWS = Number(opt.draws || 20);
// A stack line's chunk positions read back to source files through the build's hidden maps (--dist, the base's by
// default: two builds of one tree differ only where the code does).
const DIST = opt.dist || 'dist/r10-low-base';
const maps = new Map();
const smFor = (f) => {
  if (maps.has(f)) return maps.get(f);
  const p = join(DIST, 'assets', f + '.map');
  const smc = existsSync(p) ? new SourceMapConsumer(JSON.parse(readFileSync(p, 'utf8'))) : null;
  maps.set(f, smc);
  return smc;
};
const resolve = (s) =>
  String(s).replace(/\(?https?:\/\/[^\s)]*\/assets\/([^/:\s)]+\.js):(\d+):(\d+)\)?/g, (all, f, l, c) => {
    const smc = smFor(f);
    if (!smc) return all;
    const o = smc.originalPositionFor({ line: Number(l), column: Number(c) - 1 });
    if (!o.source) return all;
    return `${o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '')}:${o.line}${o.name ? ' ' + o.name : ''}`;
  });
const parse = (raw) => {
  const at = raw.search(/^["{]/m);
  if (at < 0) return null;
  try {
    let v = JSON.parse(raw.slice(at).trim());
    if (typeof v === 'string') v = JSON.parse(v);
    return v;
  } catch {
    return null;
  }
};
const NAMES = ['Pinecrest', 'Frostfang', 'Ember', 'Sakura', 'Lanternfall', 'Old Run', 'Gullhaven', 'Gablefall'];
const files = readdirSync(dir).filter((f) => f.endsWith('.json') && /^(bar|lp|ft)-/.test(f));
const got = {};
for (const f of files) {
  const m = f.match(/^(bar|lp|ft)-(.+)-m(\d)(?:-p(\d+))?\.json$/);
  if (!m) continue;
  const v = parse(readFileSync(join(dir, f), 'utf8'));
  const [, kind, tag, mi, pass] = m;
  (got[kind] ??= {});
  (got[kind][tag] ??= {});
  (got[kind][tag][mi] ??= []).push({ pass: Number(pass || 1), v, f });
}
const say = (s) => console.log(s);
const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN;
};
// (r10-smooth-bars.mjs's rule: each stretch of the run's phase, its first `skip` seconds left out.)
const runFrames = (R, skip) => {
  const L = R.L;
  const out = [];
  let t = 0;
  let inRun = false;
  for (let i = 0; i < L.dts.length; i++) {
    if (L.ph[i] !== 1) {
      inRun = false;
      continue;
    }
    if (!inRun) {
      inRun = true;
      t = 0;
    }
    t += L.dts[i];
    if (t / 1000 >= skip) out.push(L.dts[i]);
  }
  return out;
};
const tags = new Set([...Object.keys(got.bar || {}), ...Object.keys(got.lp || {}), ...Object.keys(got.ft || {})]);

if (got.bar) {
  say('## The bar: Low at 6x, a 30 fps median and a p95 of 50 ms or less (45 the stretch)\n');
  say(`| mountain | ${[...Object.keys(got.bar)].map((t) => `${t} median ms (fps) / p95 / p99`).join(' | ')} |`);
  say(`|---|${Object.keys(got.bar).map(() => '---').join('|')}|`);
  for (let i = 0; i < 8; i++) {
    const cells = Object.keys(got.bar).map((t) => {
      const list = (got.bar[t][i] || []).filter((x) => x.v && x.v.L);
      if (!list.length) return '';
      return list
        .sort((a, b) => a.pass - b.pass)
        .map(({ v }) => {
          const f = runFrames(v, 5);
          const m = q(f, 0.5);
          return `${m.toFixed(1)} (${(1000 / m).toFixed(1)}) / ${q(f, 0.95).toFixed(1)} / ${q(f, 0.99).toFixed(0)}${v.meta && v.meta.tier !== 'low' ? ' ' + v.meta.tier : ''}`;
        })
        .join('; ');
    });
    say(`| ${NAMES[i]} | ${cells.join(' | ')} |`);
  }
  say('');
}

if (got.lp) {
  for (const t of Object.keys(got.lp)) {
    say(`## lowprof, ${t}: ms a frame at 6x by system\n`);
    const per = {};
    const keys = new Set();
    for (let i = 0; i < 8; i++) {
      const r = (got.lp[t][i] || [])[0];
      if (!r || !r.v) continue;
      per[i] = Object.fromEntries(r.v.rows);
      for (const [k] of r.v.rows) keys.add(k);
    }
    const order = [...keys].sort((a, b) => Object.values(per).reduce((s, p) => s + (p[b] || 0), 0) - Object.values(per).reduce((s, p) => s + (p[a] || 0), 0));
    say(`| system | ${NAMES.join(' | ')} |`);
    say(`|---|${NAMES.map(() => '---').join('|')}|`);
    const head = (k, f) => say(`| ${k} | ${NAMES.map((_, i) => (per[i] ? f(i) : '')).join(' | ')} |`);
    head('fps (rAF)', (i) => got.lp[t][i][0].v.fps);
    head('p50 / p95 interval', (i) => `${got.lp[t][i][0].v.p50} / ${got.lp[t][i][0].v.p95}`);
    head('frames by vsyncs 1/2/3/4/5/6+', (i) => got.lp[t][i][0].v.hist.join('/'));
    head('draws a frame', (i) => got.lp[t][i][0].v.drawsPerFrame);
    for (const k of order) head(k, (i) => (per[i][k] != null ? per[i][k].toFixed(2) : ''));
    head('outside: timers ms/s', (i) => {
      const o = got.lp[t][i][0].v.outside;
      return Object.entries(o).map(([k, v]) => `${k} ${v.msPerS}`).join(', ');
    });
    say('');
    for (let i = 0; i < 8; i++) {
      const r = (got.lp[t][i] || [])[0];
      if (!r || !r.v || (!r.v.draws.length && !r.v.cpu && !r.v.ab)) continue;
      if (r.v.ab) say(`\n${t}, ${NAMES[i]}: A/B, the trial \`${r.v.abTrial}\` switched every 30 frames: scene draw GPU ${r.v.ab.a.gpu} ms as it is, ${r.v.ab.b.gpu} ms with the trial; CPU ${r.v.ab.a.cpu} and ${r.v.ab.b.cpu} ms (${r.v.ab.a.frames} and ${r.v.ab.b.frames} frames, ${r.v.ab.lost} lost)`);
      say(`### ${t}, ${NAMES[i]}: the draws (a frame: count, ms, triangles a draw), the ${NDRAWS} costliest of ${r.v.drawsPerFrame} a frame\n`);
      say('| drawn | n | ms | tris |');
      say('|---|---|---|---|');
      for (const [k, n, ms, tr] of r.v.draws.slice(0, NDRAWS)) say(`| ${k} | ${n} | ${ms} | ${tr} |`);
      const tot = r.v.draws.reduce((s, d) => s + d[2], 0);
      say(`| (all ${r.v.draws.length} kinds listed) | ${r.v.draws.reduce((s, d) => s + d[1], 0).toFixed(1)} | ${tot.toFixed(2)} | |`);
      if (r.v.gpu) {
        say(`\n${t}, ${NAMES[i]}: GPU time a frame (timer queries round each draw; ${r.v.gpu.frames} frames, ${r.v.gpu.lost} lost to disjoint, ${r.v.gpu.pending} unread): **${r.v.gpu.msPerFrame} ms**`);
        say('\n| drawn | n | GPU ms |');
        say('|---|---|---|');
        for (const [k, n, ms] of r.v.gpu.draws.slice(0, NDRAWS)) say(`| ${k} | ${n} | ${ms} |`);
      }
      if (r.v.glPerFrame) say(`\nWebGL's slow calls a frame (ms): ${JSON.stringify(r.v.glPerFrame)}`);
      if (r.v.census) say(`\nThe scene graph: ${r.v.census.all} objects, ${r.v.census.visible} visible, ${r.v.census.drawable} drawable visible, ${r.v.census.matrixAuto} with matrixAutoUpdate; drawable by system ${JSON.stringify(r.v.census.bySys)}`);
      if (r.v.scaleSteps && r.v.scaleSteps.length) say(`\nScaler steps: ${r.v.scaleSteps.map((x) => `${x.k} at ${x.z} m (${x.ms} ms; frames ${x.around.join(' ')})`).join('; ')}`);
      if (r.v.longs.length) say(`\nLong callbacks (${r.v.nLong} over 40 ms): ${r.v.longs.slice(0, 8).map((l) => `${l.ms} ms at ${l.z} m [${l.parts.map((p) => p.join(' ')).join(', ')}]${l.gl && Object.keys(l.gl).length ? ' gl ' + JSON.stringify(l.gl) : ''}${l.rasters ? ` ${l.rasters} words rasterised` : ''}${l.bodies ? ` ${l.bodies} ghost bodies made` : ''}`).join('; ')}`);
      if (r.v.outsideByLabel && r.v.outsideByLabel.length) say(`\nOutside the frame by where it was asked for (ms a second, calls, longest): ${r.v.outsideByLabel.map(([k, ms, n, max]) => `${resolve(k).slice(0, 80)} ${ms} (${n}, ${max})`).join('; ')}`);
      if (r.v.outsideTop.length) say(`\nLongest callbacks outside: ${r.v.outsideTop.slice(0, 8).map((x) => `${x.kind} ${x.ms} ms ${resolve(x.label).slice(0, 160)}`).join('; ')}`);
      if (r.v.cpu) {
        // Self time by function and by source file, ms a frame (the profile's own clock).
        const fr = r.v.frames || 1;
        const byFn = new Map();
        const byFile = new Map();
        for (const [k, ms] of r.v.cpu.top) {
          const [fn, file, line, col] = k.split('|');
          let where = file ? `${fn} ${file}` : fn;
          const smc = file && file.endsWith('.js') ? smFor(file) : null;
          let src = file || fn;
          if (smc) {
            const o = smc.originalPositionFor({ line: Number(line) + 1, column: Math.max(0, Number(col)) });
            if (o.source) {
              src = o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '');
              where = `${src}:${o.line}${o.name ? ' ' + o.name : ''}`;
            }
          }
          byFn.set(where, (byFn.get(where) || 0) + ms);
          byFile.set(src, (byFile.get(src) || 0) + ms);
        }
        const fmt = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => `${(ms / fr).toFixed(2)} ${k}`).join('; ');
        say(`\nCPU self time, ms a frame (of ${(r.v.cpu.totalMs / fr).toFixed(1)} sampled): by file ${fmt(byFile, 24)}`);
        say(`\nby function: ${fmt(byFn, 40)}`);
      }
      if (r.v.errors.length) say(`\nConsole: ${r.v.errors.slice(0, 3).join(' / ')}`);
      say('');
    }
  }
}

if (got.ft) {
  say('## frametrace: ms a second at 6x\n');
  for (const t of Object.keys(got.ft)) {
    for (let i = 0; i < 8; i++) {
      for (const r of got.ft[t][i] || []) {
        if (!r.v) continue;
        const v = r.v;
        say(`- ${t} ${NAMES[i]} pass ${r.pass}: ${JSON.stringify(v).slice(0, 600)}`);
      }
    }
  }
}
