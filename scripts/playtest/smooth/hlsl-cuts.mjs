// Round 10, the smooth lane: a whole pixel shader (hlsl-assemble.mjs) cut short at top-level statements of its main, so
// fxc.ps1 can time each prefix: where in the shader the D3D compiler's time goes. Writes <out>/cut-<line>.hlsl for
// `n` cuts spread over main (or the lines given), each returning the colour (or the normal, before the colour exists)
// at that point; the D3D compiler drops everything after the return.
//   node scripts/playtest/smooth/hlsl-cuts.mjs plain.ps.hlsl <out dir> [n | line,line,...] [from-line] [to-line]
import fs from 'node:fs';
const [inp, out, spec = '10', fromArg, toArg] = process.argv.slice(2);
const lines = fs.readFileSync(inp, 'utf8').split('\n');
const start = lines.findIndex((l) => l.startsWith('PS_OUTPUT main('));
let depth = 0;
const tops = [];
let colVar = null;
let nVar = null;
const colAt = [];
for (let i = start; i < lines.length; i++) {
  const l = lines[i];
  if (depth === 1) {
    const mc = l.match(/^float3 (_tcol_\d+) =/);
    if (mc) colVar = mc[1];
    const mn = l.match(/^float3 (_tn_\d+) =/);
    if (mn) nVar = mn[1];
    if (l.trim() && !l.startsWith('{') && !l.startsWith('}') && !l.startsWith('@@')) tops.push(i);
    colAt[i] = colVar ?? nVar;
  }
  for (const ch of l) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
  }
  if (depth === 0 && i > start + 1) break;
}
const from = fromArg ? Number(fromArg) : 0;
const to = toArg ? Number(toArg) : Infinity;
const pool = tops.filter((i) => i + 1 >= from && i + 1 <= to && colAt[i]);
let picks;
if (spec.includes(',')) picks = spec.split(',').map((x) => Number(x) - 1).filter((i) => tops.includes(i));
else {
  const n = Number(spec);
  picks = Array.from({ length: n }, (_, k) => pool[Math.floor(((k + 1) * pool.length) / (n + 1))]);
}
fs.mkdirSync(out, { recursive: true });
for (const i of picks) {
  const v = colAt[i];
  const cut = [...lines.slice(0, i), `{ out_pc_fragColor = float4(${v}, 1.0); return generateOutput(); }`, ...lines.slice(i)];
  fs.writeFileSync(`${out}/cut-${i + 1}.hlsl`, cut.join('\n'));
}
console.log(picks.map((i) => i + 1).join(' '));
