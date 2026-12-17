// Round 12, the m2b lane: a session folder's B - A for one part, by block and by ABBA pair, from each page's pooled raw
// frames (g6.js keeps r.parts[part].raw). Each page gives its median; a block's B - A is its B pages' mean less its A
// pages'; a pair is a block's first two pages (1a, 2b) or its last two (3b, 4a). The interval is Student's t at 95%
// across blocks (as g6-digest.mjs gives it) and across pairs (twice the count, for a round too short for blocks alone).
//   node scripts/r12/m2b-blocks.cjs <session-dir> [part] [gpu|script]
// part: ride, finish, results, line (afterLine), start; default results, gpu.
const fs = require('fs');
const [dir, part = 'results', key = 'gpu'] = process.argv.slice(2);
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
const blocks = {};
for (const f of fs.readdirSync(dir).filter((x) => /^m\d+-r\d+-\d[ab]\.json$/.test(x))) {
  let r = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'));
  if (typeof r === 'string') r = JSON.parse(r);
  const [, m, rd, pos, side] = f.match(/^m(\d+)-r(\d+)-(\d)([ab])/);
  const pool = r.parts && r.parts[part] && r.parts[part].raw ? r.parts[part].raw[key] || [] : [];
  if (!pool.length) continue;
  (blocks[`m${m}-r${rd}`] = blocks[`m${m}-r${rd}`] || {})[pos] = { side, v: med(pool), n: pool.length };
}
const byBlock = [], byPair = [];
for (const [k, b] of Object.entries(blocks).sort()) {
  const pages = Object.values(b);
  const A = pages.filter((p) => p.side === 'a').map((p) => p.v), B = pages.filter((p) => p.side === 'b').map((p) => p.v);
  if (!A.length || !B.length) continue;
  const d = mean(B) - mean(A);
  byBlock.push(d);
  const pairs = [['1', '2'], ['4', '3']].filter(([x, y]) => b[x] && b[y]).map(([x, y]) => b[y].v - b[x].v);
  byPair.push(...pairs);
  const pg = Object.entries(b).sort().map(([p, x]) => `${p}${x.side} ${x.v.toFixed(3)} (${x.n})`).join(', ');
  console.log(`${k}: ${pg}; B - A ${d >= 0 ? '+' : ''}${d.toFixed(3)}; pairs ${pairs.map((x) => (x >= 0 ? '+' : '') + x.toFixed(3)).join(', ')}`);
}
const f = ({ n, mu, half }) => `${mu >= 0 ? '+' : ''}${mu.toFixed(3)} ± ${Number.isNaN(half) ? '?' : half.toFixed(3)} (n ${n})`;
console.log(`${part} ${key}: by block ${f(ci(byBlock))}; by pair ${f(ci(byPair))}`);
