// Round 12, the g0 lane: two g0probe.js results' draws side by side (a frame's ms by draw label, the labels matched with
// the tiers' own defines left out: COVERAGE_FADE, High's fade), the biggest differences first.
//   node scripts/playtest/g0/g0vs.cjs <a.json> <b.json> [n]
const fs = require('fs');
const read = (f) => {
  const s = fs.readFileSync(f, 'utf8');
  const i = s.indexOf('{"');
  const j = s.indexOf('"{');
  return j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(s.slice(j, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
};
const [fa, fb, nn] = process.argv.slice(2);
const A = read(fa);
const B = read(fb);
const norm = (l) => l.replace(/COVERAGE_FADE\+?/g, '').replace(/\+\]/, ']').replace(/ \[ShaderMaterial \]/, ' [ShaderMaterial]').replace(/^(after|scene) \| /, 'scene+after | ');
const by = (r) => {
  const m = new Map();
  for (const d of (r.draws && r.draws.draws) || []) {
    const k = norm(d.k);
    const o = m.get(k) || { n: 0, tris: 0, ms: 0 };
    o.n += d.perFrame;
    o.tris += d.tris || 0;
    o.ms += d.ms || 0;
    m.set(k, o);
  }
  return m;
};
const ma = by(A);
const mb = by(B);
const keys = new Set([...ma.keys(), ...mb.keys()]);
const rows = [...keys].map((k) => ({ k, a: ma.get(k), b: mb.get(k) })).map((r) => ({ ...r, d: (r.a ? r.a.ms : 0) - (r.b ? r.b.ms : 0) }));
rows.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
const f = (o) => (o ? `${o.n.toFixed(1)} / ${Math.round(o.tris / 1000)}k / ${o.ms.toFixed(3)}` : '');
console.log(`| draw | ${A.name} (draws / tris / ms) | ${B.name} | difference (ms) |\n|---|---|---|---|`);
for (const r of rows.slice(0, Number(nn) || 20)) console.log(`| ${r.k} | ${f(r.a)} | ${f(r.b)} | ${r.d >= 0 ? '+' : ''}${r.d.toFixed(3)} |`);
const sum = (m) => [...m.values()].reduce((s, o) => s + o.ms, 0);
console.log(`| all listed | ${sum(ma).toFixed(3)} | ${sum(mb).toFixed(3)} | ${(sum(ma) - sum(mb)).toFixed(3)} |`);
