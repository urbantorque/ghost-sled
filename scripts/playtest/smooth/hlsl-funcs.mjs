// Round 10, the smooth2 lane: a translated HLSL shader's functions by size and by how often they are called, so the
// parts the D3D compiler inlines many times over stand out (each call is a copy of the body once inlined).
//   node scripts/playtest/smooth/hlsl-funcs.mjs street.ps.hlsl [top]
import fs from 'node:fs';
const [file, top = '40'] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
const re = /^(?:float[234]?(?:x[234])?|void|bool[234]?|int[234]?|uint|PS_OUTPUT)\s+(\w+)\(([^)]*)\)\s*\{/gm;
const all = [];
for (const m of s.matchAll(re)) all.push({ name: m[1], at: m.index });
for (let i = 0; i < all.length; i++) all[i].len = (all[i + 1] ? all[i + 1].at : s.length) - all[i].at;
// (Overloads share a name, ANGLE's constructors above all: one entry each, its bodies together, its size the largest.)
const merged = new Map();
for (const d of all) {
  const m = merged.get(d.name);
  if (m) {
    m.text += s.slice(d.at, d.at + d.len);
    m.len = Math.max(m.len, d.len);
  } else merged.set(d.name, { name: d.name, at: d.at, len: d.len, text: s.slice(d.at, d.at + d.len) });
}
const defs = [...merged.values()];
const esc = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const body = (d) => d.text;
// (Calls from anywhere, the definition's own line taken off.)
const calls = (n) => (s.match(new RegExp('\\b' + esc(n) + '\\(', 'g')) || []).length - 1;
const byName = new Map(defs.map((d) => [d.name, d]));
// (Each function's size once every call in it is inlined, its callees' inlined sizes in turn.)
const memo = new Map();
const inl = (d, depth = 0) => {
  if (memo.has(d.name)) return memo.get(d.name);
  if (depth > 40) return d.len;
  let n = d.len;
  const b = body(d);
  for (const e of defs) {
    if (e === d) continue;
    const k = (b.match(new RegExp('\\b' + esc(e.name) + '\\(', 'g')) || []).length;
    if (k) n += k * inl(e, depth + 1);
  }
  memo.set(d.name, n);
  return n;
};
const rows = defs.map((d) => ({ name: d.name, len: d.len, calls: calls(d.name), inl: inl(d) }));
const main = byName.get('gl_main') || byName.get('main');
console.log(`${file}: ${s.length} chars, ${defs.length} functions; main inlined ${main ? inl(main) : '?'} chars`);
console.log('name'.padEnd(44) + 'own'.padStart(7) + 'calls'.padStart(6) + 'inlined'.padStart(10) + 'x calls'.padStart(10));
for (const r of rows.sort((a, b) => b.inl * Math.max(1, b.calls) - a.inl * Math.max(1, a.calls)).slice(0, Number(top))) {
  console.log(r.name.padEnd(44) + String(r.len).padStart(7) + String(r.calls).padStart(6) + String(r.inl).padStart(10) + String(r.inl * Math.max(1, r.calls)).padStart(10));
}
