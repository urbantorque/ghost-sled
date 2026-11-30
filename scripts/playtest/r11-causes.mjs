// Round 11, the perf0 lane: the matrix as one table, and the causes of its long frames ranked by time lost. Reads every
// r11-matrix.js probe in the folders given (through r11-digest.mjs --json), and prints, per scenario and window: frames,
// fps, p95, frames over 33, 50 and 100 ms, the longest and its cause, the GPU's median; then every frame over 50 ms
// grouped by cause, with the time each cause lost (ms past 16.7) and where it fell.
//   node scripts/playtest/r11-causes.mjs <folder> [folder ...] [--over=50] [--from=run]
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const args = process.argv.slice(2);
const dirs = args.filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const here = dirname(fileURLToPath(import.meta.url));
const all = [];
// (The machine's load over each probe, from loadlog.ps1's log, by wall clock.)
const LOG = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/load.log';
const loads = existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').map((l) => l.match(/^(\d\d):(\d\d):(\d\d) cpu (\d+)/)).filter(Boolean).map((m) => ({ s: +m[1] * 3600 + +m[2] * 60 + +m[3], cpu: +m[4] })) : [];
const secOf = (h) => { const [a, b, c] = h.split(':').map(Number); return a * 3600 + b * 60 + c; };
const loadOf = (clock) => { if (!clock) return ''; const a = secOf(clock[0]), b = secOf(clock[1]); const l = loads.filter((x) => x.s >= a && x.s <= b); return l.length ? Math.round(l.reduce((x, y) => x + y.cpu, 0) / l.length) + '%' : ''; };
for (const d of dirs) {
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d).filter((x) => x.endsWith('.json')).sort()) {
    try {
      const out = execFileSync('node', [join(here, 'r11-digest.mjs'), join(d, f), 'dist/r11-perf0', `--over=${opt.over || 50}`, '--json'], { encoding: 'utf8', maxBuffer: 64e6 });
      all.push(JSON.parse(out.trim().split('\n').pop()));
    } catch (e) {
      console.error('skip', f, String(e).slice(0, 120));
    }
  }
}
console.log('| scenario | window | tier | frames | fps | p95 | over 33 | over 50 | over 100 | longest | its cause | GPU p50 / p95 | machine CPU | first run frame |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const lost = new Map();
for (const r of all) {
  for (const [w, s] of Object.entries(r.clean || r.sums || {})) {
    const inW = r.rows.filter((x) => x.win === w && !String(x.cause).startsWith("the probe"));
    const worst = inW.sort((a, b) => b.dt - a.dt)[0];
    console.log(`| ${r.file.replace('.json', '')} | ${w} | ${r.meta.tier}${r.meta.dpr !== 1 ? ' @' + r.meta.dpr : ''} | ${s.frames} | ${s.fps} | ${s.p95} | ${s.over33} | ${s.over50} | ${s.over100} | ${s.max} | ${worst ? worst.cause : ''} | ${s.gpu50} / ${s.gpu95} | ${loadOf(r.clock)} | ${r.firstRun ?? ''} |`);
  }
  for (const x of r.rows) {
    if (!x.win || x.cause === "the probe's put (ground built at once)") continue;
    const k = x.cause;
    const e = lost.get(k) || { ms: 0, n: 0, where: new Map() };
    e.ms += Math.max(0, x.dt - 16.7);
    e.n++;
    const wk = `${r.file.replace('.json', '')}/${x.win}`;
    e.where.set(wk, (e.where.get(wk) || 0) + 1);
    lost.set(k, e);
  }
}
console.log('\n| cause | frames over 50 ms in the windows | time lost (s) | where (scenario/window: frames) |');
console.log('|---|---|---|---|');
for (const [k, e] of [...lost].sort((a, b) => b[1].ms - a[1].ms)) console.log(`| ${k} | ${e.n} | ${(e.ms / 1000).toFixed(2)} | ${[...e.where].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w, n]) => `${w}: ${n}`).join(', ')} |`);
