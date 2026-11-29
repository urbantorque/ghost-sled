// Round 10, the smooth lane: ANGLE's translated pixel shader (WEBGL_debug_shaders, lab-extract.js) made whole, so the D3D
// compiler can be timed on it outside the browser (fxc.ps1). ANGLE fills three placeholders at link time; this fills
// them the same way in kind: the output struct and generateOutput(), the varyings as main's inputs (each its own
// TEXCOORD) and a prologue that copies them into the statics the body reads, and gl_FragCoord from SV_Position.
//   node scripts/playtest/smooth/hlsl-assemble.mjs plain.fs.hlsl plain.ps.hlsl
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
let s = fs.readFileSync(inp, 'utf8');
const vary = [];
const at = s.indexOf('// Varyings');
const block = s.slice(at, s.indexOf('static float4 out_pc_fragColor', at));
for (const m of block.matchAll(/static\s+(float\d?|int\d?)\s+(\w+)(\[(\d+)\])?\s*=/g)) vary.push({ type: m[1], name: m[2], n: m[4] ? Number(m[4]) : 0 });
let reg = 0;
const params = ['in float4 _dx_Position : SV_Position'];
// (Only a shader that reads gl_FragCoord declares it.)
const pro = /static float4 gl_FragCoord\b/.test(s) ? ['gl_FragCoord = _dx_Position;'] : [];
for (const v of vary) {
  if (v.n) {
    for (let i = 0; i < v.n; i++) {
      params.push(`in ${v.type} _in_${v.name}_${i} : TEXCOORD${reg++}`);
      pro.push(`${v.name}[${i}] = _in_${v.name}_${i};`);
    }
  } else {
    params.push(`in ${v.type} _in_${v.name} : TEXCOORD${reg++}`);
    pro.push(`${v.name} = _in_${v.name};`);
  }
}
s = s.replace('@@ PIXEL OUTPUT @@', 'struct PS_OUTPUT { float4 gl_Color0 : SV_TARGET0; };\nPS_OUTPUT generateOutput() { PS_OUTPUT o; o.gl_Color0 = out_pc_fragColor; return o; }');
s = s.replace('@@ PIXEL MAIN PARAMETERS @@', params.join(', '));
s = s.replace('@@ MAIN PROLOGUE @@', pro.join('\n'));
if (s.includes('@@')) throw new Error('a placeholder is left: ' + s.slice(s.indexOf('@@'), s.indexOf('@@') + 60));
fs.writeFileSync(out, s);
console.log(`${vary.length} varyings, ${reg} registers, ${s.length} bytes`);
