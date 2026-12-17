// Round 12, the m2b lane: the frame's level in a trace page's long states (scripts/r12/m2b-sends.js with raw: true and a
// period of 3 s, the regime pages of scripts/r12/m2b-sets.cjs and m2b-batches.sh's cand-sends). Each state's GPU mean
// a cycle, the first `skip` frames of each state left out (the turn between levels takes up to 10 frames), the range of
// those means over the cycles, and each state against the first in the same cycle (mean ± Student's t at 95%).
//   node scripts/r12/m2b-level.cjs <page.json>... [--skip N] [--key gpu|script]
const fs = require('fs');
const args = process.argv.slice(2);
const opt = (name, d) => {
  const i = args.indexOf(name);
  if (i < 0) return d;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const skip = +opt('--skip', 30), col = { gpu: 4, script: 3 }[opt('--key', 'gpu')];
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const T = [NaN, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086];
const ci = (d) => {
  const n = d.length, mu = mean(d);
  const sd = n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - mu) ** 2, 0) / (n - 1)) : NaN;
  return `${mu >= 0 ? '+' : ''}${mu.toFixed(2)} ± ${(n > 1 ? (T[Math.min(n - 1, 20)] * sd) / Math.sqrt(n) : NaN).toFixed(2)} (${n} cycles)`;
};
for (const p of args) {
  // (A page taken before m2b-clean.cjs can start with playwright-cli's update box: read from the first JSON line.)
  const t = fs.readFileSync(p, 'utf8'), lines = t.split(/\r?\n/), j = lines.findIndex((l) => /^\s*["{]/.test(l));
  let r = JSON.parse(lines.slice(Math.max(j, 0)).join('\n'));
  if (typeof r === 'string') r = JSON.parse(r);
  const names = (r.cfg && r.cfg.states ? r.cfg.states : r.states || []).map((s) => s.name);
  for (const h of r.holds || []) {
    if (!h.raw) continue;
    const by = {}; // state -> cycle -> values
    for (const [k, s, , sc, gpu, cy] of h.raw) {
      const v = col === 4 ? gpu : sc;
      if (s < skip || v === null || v === undefined) continue;
      ((by[k] = by[k] || {})[cy] = by[k][cy] || []).push(v);
    }
    console.log(`${p.split(/[\\/]/).pop()} held at ${h.hold} m: ${h.frames} frames, draw calls ${h.before && h.before.calls}`);
    const ks = Object.keys(by).map(Number).sort((a, b) => a - b);
    for (const k of ks) {
      const cys = Object.keys(by[k]).map(Number).sort((a, b) => a - b);
      const ms = cys.map((c) => mean(by[k][c]));
      const vs = ms.map((x) => x.toFixed(2)).join(' ');
      let vs0 = '';
      if (k !== ks[0]) {
        const d = cys.filter((c) => by[ks[0]][c]).map((c) => mean(by[k][c]) - mean(by[ks[0]][c]));
        vs0 = `; against ${names[ks[0]] || ks[0]} ${ci(d)}`;
      }
      console.log(`  ${names[k] || k}: ${Math.min(...ms).toFixed(2)} to ${Math.max(...ms).toFixed(2)}, mean ${mean(ms).toFixed(2)} [${vs}]${vs0}`);
    }
  }
}
