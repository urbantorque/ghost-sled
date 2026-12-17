// Round 12, the m2b lane: a session folder's B - A for one part, by block and by ABBA pair, from each page's pooled raw
// frames (g6.js keeps r.parts[part].raw). Each page gives its median; a block's B - A is its B pages' mean less its A
// pages'; a pair is a block's first two pages (1a, 2b) or its last two (3b, 4a). The interval is Student's t at 95%
// across blocks (as g6-digest.mjs gives it) and across pairs (twice the count, for a round too short for blocks alone).
//   node scripts/r12/m2b-blocks.cjs <session-dir> [part] [gpu|script] [--level ms]
// part: ride, finish, results, line (afterLine), start; default results, gpu. With --level (the GPU's two levels on this
// machine, notes/r12-m2b.md): each page's share of frames under `ms` (the fast level) and the median of the frames at
// `ms` and over (the slow level alone) are read the same way, with the page's draws and sends (g6.js `draws`, `sends`:
// the medians of its runs' per-frame calls, triangles, bufferSubData calls and bytes) when it kept them.
const fs = require('fs');
const args = process.argv.slice(2);
const li = args.indexOf('--level');
const level = li >= 0 ? +args.splice(li, 2)[1] : null;
const [dir, part = 'results', key = 'gpu'] = args;
const med = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const T = [NaN, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131];
const ci = (d) => {
  const n = d.length, mu = mean(d);
  if (n < 2) return { n, mu, half: NaN };
  const sd = Math.sqrt(d.reduce((s, x) => s + (x - mu) ** 2, 0) / (n - 1));
  return { n, mu, half: T[n - 1] * sd / Math.sqrt(n) };
};
const sg = (x, d = 3) => (x >= 0 ? '+' : '') + x.toFixed(d);
const blocks = {};
for (const f of fs.readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x))) {
  // (A page not yet through m2b-clean.cjs can start with playwright-cli's update box: read from the first JSON line.)
  const lines = fs.readFileSync(dir + '/' + f, 'utf8').split(/\r?\n/), j = lines.findIndex((l) => /^\s*["{]/.test(l));
  let r;
  try {
    r = JSON.parse(lines.slice(Math.max(j, 0)).join('\n'));
    if (typeof r === 'string') r = JSON.parse(r.slice(Math.max(0, r.search(/^\s*\{/m))));
  } catch {
    console.error(`${f}: no result yet (a page under way, or one that failed)`);
    continue;
  }
  const [, m, rd, pos, side] = f.match(/^m(\d+)-r(\d+)-(\d)([ab])/);
  const pool = r.parts && r.parts[part] && r.parts[part].raw ? r.parts[part].raw[key] || [] : [];
  if (!pool.length) continue;
  const pg = { side, n: pool.length, v: { median: med(pool) } };
  if (level !== null) {
    const slow = pool.filter((x) => x >= level);
    pg.v.fast = (100 * (pool.length - slow.length)) / pool.length;
    pg.v.slow = slow.length ? med(slow) : NaN;
    const runs = (r.runs || []).filter((x) => x.timed && x[part]);
    const of = (k, j) => runs.map((x) => x[part][k] && x[part][k][j] ? x[part][k][j].p50 : NaN).filter((x) => !Number.isNaN(x));
    for (const [k, j, name] of [['draws', 'calls', 'calls'], ['draws', 'tris', 'tris'], ['sends', 'calls', 'sendCalls'], ['sends', 'bytes', 'sendBytes']]) {
      const v = of(k, j);
      if (v.length) pg.v[name] = mean(v);
    }
  }
  (blocks[`m${m}-r${rd}`] = blocks[`m${m}-r${rd}`] || {})[pos] = pg;
}
const measures = level === null ? ['median'] : ['median', 'fast', 'slow', 'calls', 'tris', 'sendCalls', 'sendBytes'];
const byBlock = {}, byPair = {};
for (const [k, b] of Object.entries(blocks).sort()) {
  const pages = Object.entries(b).sort();
  console.log(`${k}: ` + pages.map(([p, x]) => `${p}${x.side} (${x.n}) ` + measures.filter((q) => q in x.v).map((q) => `${q} ${x.v[q].toFixed(q === 'tris' || q === 'sendBytes' ? 0 : 2)}`).join(' ')).join(' | '));
  for (const q of measures) {
    const A = Object.values(b).filter((p) => p.side === 'a' && q in p.v && !Number.isNaN(p.v[q])).map((p) => p.v[q]);
    const B = Object.values(b).filter((p) => p.side === 'b' && q in p.v && !Number.isNaN(p.v[q])).map((p) => p.v[q]);
    if (!A.length || !B.length) continue;
    (byBlock[q] = byBlock[q] || []).push(mean(B) - mean(A));
    const pairs = [['1', '2'], ['4', '3']].filter(([x, y]) => b[x] && b[y] && q in b[x].v && q in b[y].v).map(([x, y]) => b[y].v[q] - b[x].v[q]);
    (byPair[q] = byPair[q] || []).push(...pairs.filter((x) => !Number.isNaN(x)));
  }
}
const f = ({ n, mu, half }, d) => `${sg(mu, d)} ± ${Number.isNaN(half) ? '?' : half.toFixed(d)} (n ${n})`;
for (const q of measures) {
  if (!byBlock[q]) continue;
  const d = q === 'tris' || q === 'sendBytes' ? 0 : 3;
  console.log(`${part} ${key} ${q === 'median' ? '' : q + ' '}B - A: by block ${f(ci(byBlock[q]), d)}; by pair ${f(ci(byPair[q]), d)}`);
}
