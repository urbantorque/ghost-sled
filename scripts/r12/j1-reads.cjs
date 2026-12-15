// Round 12, the j1 lane: how a bot job's share of its time reads against its true share, for each whole ask (posted and
// answered) on the after pages of jobsready.js (scripts/r12/j1-batches.sh). At 40, 50 and 60% of its true time, as read
// (A) at the rate since its first word (3a0b6c63), (B) at the rate over the later half of its steps told (ghosts.ts
// jobShare since), (C) as A with a replay weighed 0.8 of a ride step. notes/r12-j1.md, How a job's half is known.
//   node scripts/r12/j1-reads.cjs <folder>...
const fs = require('fs');
const path = require('path');
const out = [];
for (const dir of process.argv.slice(2)) for (const f of fs.readdirSync(dir).filter((x) => /^b-.*\.json$/.test(x))) {
  let t = fs.readFileSync(path.join(dir, f), 'utf8'); t = t.slice(t.indexOf('"{')); t = t.slice(0, t.lastIndexOf('"') + 1);
  let j; try { j = JSON.parse(JSON.parse(t)); } catch { continue; }
  for (const w of j.workers) {
    for (const p of (w.req || []).filter((r) => r[0] === '>')) {
      const ans = w.req.find((r) => r[0] === '<' && r[2] === p[2]);
      if (!ans) continue;
      const pr = (w.prog || []).filter((x) => x[0] === p[2]).map((x) => ({ d: x[1], n: x[2], t: x[3], a: x[4] ?? x[3] }));
      if (pr.length < 3) continue;
      const post = p[3], end = ans[3], T = end - post;
      const rides = p[1] === 'trial' ? 25 : 25; const rideSteps = rides * 2;
      const w8 = (d) => (d <= rideSteps ? d : rideSteps + 0.8 * (d - rideSteps));
      const read = (frac, how) => {
        const now = post + frac * T;
        const h = pr.filter((x) => x.t <= now);
        if (h.length < 2) return 0;
        const f0 = h[0], l = h[h.length - 1];
        if (l.d >= l.n) return 1;
        let rate, left;
        if (how === 'B') { const mid = h.find((x) => x.d >= l.d / 2) || f0; if (l.d <= mid.d) return 0; rate = (l.a - mid.a) / (l.d - mid.d); left = (l.n - l.d) * rate; }
        else if (how === 'C') { rate = (l.a - f0.a) / (w8(l.d) - w8(f0.d)); left = (w8(l.n) - w8(l.d)) * rate; }
        else { rate = (l.a - f0.a) / (l.d - f0.d); left = (l.n - l.d) * rate; }
        const ran = now - post;
        return ran / (ran + left);
      };
      out.push({ f: f.replace('.json', ''), type: p[1], T: (T / 1000).toFixed(2), A: [0.4, 0.5, 0.6].map((x) => Math.round(100 * read(x, 'A'))), B: [0.4, 0.5, 0.6].map((x) => Math.round(100 * read(x, 'B'))), C: [0.4, 0.5, 0.6].map((x) => Math.round(100 * read(x, 'C'))) });
    }
  }
}
for (const o of out) console.log(`${o.f.padEnd(10)} ${o.type.padEnd(5)} ${o.T.padStart(6)} s  A ${o.A.join('/')}  B ${o.B.join('/')}  C ${o.C.join('/')}`);
const m = (k, i) => { const v = out.map((o) => o[k][i]).sort((a, b) => a - b); return `${v[0]}..${v[v.length - 1]} med ${v[Math.floor(v.length / 2)]}`; };
for (const k of ['A', 'B', 'C']) console.log(k, 'at 40%:', m(k, 0), '| at 50%:', m(k, 1), '| at 60%:', m(k, 2));
