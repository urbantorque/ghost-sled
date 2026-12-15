// Round 12, the m2 lane: Lanternfall's arches shown and hidden in turn, read (notes/r12-m2.md, b3c). After g6.js pages
// with `turns` (each turn kept as "<state>@<z at its end>:<the GPU's median over it>"): each turn's GPU median by its
// distance to the gate it nears, "on" (the arches shown, as the game draws them) against the "off" turn nearest it in
// metres, by distance band. A turn whose GPU median is under 0.5 ms drew nothing (the place still warming) and is left
// out, and so is each page's first turn that draws (the place's first draw after its warm, 11 to 15 ms in b3c).
//   node scripts/r12/m2-turns.cjs <dir> <prefix> <gate z> [<prefix> <gate z> ...]
const fs = require('fs');
const path = require('path');
const [dir, ...rest] = process.argv.slice(2);
const read = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  const i = t.indexOf('{"');
  const k = t.indexOf('"{');
  return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const BANDS = [[-Infinity, -150, 'over 150 m before'], [-150, -75, '150 to 75 m before'], [-75, 0, 'the last 75 m'], [0, Infinity, 'past the gate']];
for (let a = 0; a < rest.length; a += 2) {
  const prefix = rest[a];
  const gate = +rest[a + 1];
  const bands = BANDS.map(() => []);
  let left = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith(prefix + '-') && x.endsWith('.json')).sort()) {
    let j;
    try {
      j = read(path.join(dir, f));
    } catch {
      console.error('unreadable: ' + f);
      continue;
    }
    // (A turn's z is at its end; its middle is half a turn back, about 13 m at 0.6 s.)
    const turns = (j.beside?.turns || []).map((s) => {
      const m = /^(on|off)@(-?\d+):([\d.]+|-)$/.exec(s);
      return m ? { st: m[1], z: +m[2] - 13, g: m[3] === '-' ? NaN : +m[3] } : null;
    }).filter(Boolean);
    const ok = turns.filter((t) => t.g >= 0.5).slice(1);
    left += turns.length - ok.length;
    for (const on of ok.filter((t) => t.st === 'on')) {
      const offs = ok.filter((t) => t.st === 'off');
      if (!offs.length) continue;
      const near = offs.reduce((b, t) => (Math.abs(t.z - on.z) < Math.abs(b.z - on.z) ? t : b));
      if (Math.abs(near.z - on.z) > 60) continue;
      const d = on.z - gate;
      const i = BANDS.findIndex(([lo, hi]) => d >= lo && d < hi);
      bands[i].push(on.g - near.g);
    }
  }
  console.log(`\n${prefix} (the gate at ${gate} m; ${left} turns left out: those drawing nothing, and each page's first that draws):`);
  console.log('| where | pairs | shown − hidden, GPU median (ms): mean | median | each |');
  console.log('|---|---|---|---|---|');
  BANDS.forEach(([, , name], i) => {
    const v = bands[i];
    const m = v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN;
    const s = [...v].sort((x, y) => x - y);
    const md = s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN;
    const sg = (x) => (Number.isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(2) : '-');
    console.log(`| ${name} | ${v.length} | ${sg(m)} | ${sg(md)} | ${v.map((x) => x.toFixed(1)).join(', ')} |`);
  });
}
