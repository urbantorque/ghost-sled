// Round 12, the g0 lane: one line from a g0probe.js result (frames, total GPU p50/p95, the heaviest spans; A/B sides).
const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
const i = s.indexOf('{"');
const j = s.indexOf('"{');
let r;
try {
  r = j >= 0 && (i < 0 || j < i) ? JSON.parse(JSON.parse(s.slice(j, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(i, s.lastIndexOf('}') + 1));
} catch (e) {
  console.log('unreadable: ' + s.slice(0, 200).replace(/\s+/g, ' '));
  process.exit(0);
}
const f = (st) => (st && st.total ? `${st.total.p50.toFixed(2)}/${st.total.p95.toFixed(2)} [${Object.entries(st).filter(([k]) => k !== 'total' && k !== 'cpu').sort((a, b) => b[1].p50 - a[1].p50).slice(0, 4).map(([k, v]) => k + ' ' + v.p50.toFixed(2)).join(', ')}]` : '-');
const ph = (r.phases || []).map((x) => ` | ${x.label} ${f(x.all)} scales ${JSON.stringify(x.scales)}`).join("");
const ab = r.a ? ` A ${f(r.a)} B ${f(r.b)}` : '';
console.log(`${r.meta && r.meta.tier} ${r.meta && r.meta.canvas && r.meta.canvas.join('x')} n ${r.frames} lost ${r.lost} z ${r.z0}-${r.z1} all ${f(r.all)}${ab} scales ${JSON.stringify(r.scales)} errors ${(r.errors || []).length}${ph}`);
