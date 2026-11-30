// Round 11, the perf0 lane: the matrix as one table, and the causes of its long frames ranked by time lost. Reads every
// r11-matrix.js probe in the folders given (through r11-digest.mjs --json), and prints, per scenario and window: frames,
// fps, p95, frames over 33, 50 and 100 ms, the longest and its cause, the GPU's median; then every frame over 50 ms
// grouped by cause, with the time each cause lost (ms past 16.7) and where it fell.
//   node scripts/playtest/r11-causes.mjs <folder> [folder ...] [--over=50] [--from=run]
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const args = process.argv.slice(2);
const dirs = args.filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const here = dirname(fileURLToPath(import.meta.url));
const all = [];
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
console.log('| scenario | window | tier | frames | fps | p95 | over 33 | over 50 | over 100 | longest | its cause | GPU p50 / p95 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
const lost = new Map();
for (const r of all) {
  for (const [w, s] of Object.entries(r.sums || {})) {
    const inW = r.rows.filter((x) => x.win === w);
    const worst = inW.sort((a, b) => b.dt - a.dt)[0];
    console.log(`| ${r.file.replace('.json', '')} | ${w} | ${r.meta.tier}${r.meta.dpr !== 1 ? ' @' + r.meta.dpr : ''} | ${s.frames} | ${s.fps} | ${s.p95} | ${s.over33} | ${s.over50} | ${s.over100} | ${s.max} | ${worst ? worst.cause : ''} | ${s.gpu50} / ${s.gpu95} |`);
  }
  for (const x of r.rows) {
    if (!x.win) continue;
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
