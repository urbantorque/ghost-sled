// Round 10, the smooth lane: a whole pixel shader (hlsl-assemble.mjs) with some of its functions' bodies replaced by a
// plain return, for fxc.ps1 to time: which functions the D3D compiler spends its time on, inlined at every call.
//   node scripts/playtest/smooth/hlsl-stub.mjs in.hlsl out.hlsl f_iceMirror=sky f_iceCracks=0.0 ...
// (`name=expr`: every function whose name starts with `name` returns `expr`; `sky` returns the function's first argument.)
import fs from 'node:fs';
const [inp, out, ...stubs] = process.argv.slice(2);
let s = fs.readFileSync(inp, 'utf8');
for (const st of stubs) {
  const [name, expr] = st.split('=');
  const re = new RegExp(`^(\\w+) (${name}\\w*)\\(([^)]*)\\)\\s*\\n\\{`, 'gm');
  let m;
  let n = 0;
  const hits = [];
  while ((m = re.exec(s))) hits.push({ at: m.index, head: m[0], args: m[3] });
  for (const h of hits.reverse()) {
    let depth = 0;
    let i = h.at + h.head.length - 1;
    for (; i < s.length; i++) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') {
        depth--;
        if (depth === 0) break;
      }
    }
    const first = (h.args.split(',')[0] || '').trim().split(/\s+/).pop();
    const ret = expr === 'sky' ? first : expr;
    s = s.slice(0, h.at) + h.head + `\nreturn ${ret};\n` + s.slice(i);
    n++;
  }
  console.log(`${name}: ${n} stubbed`);
}
fs.writeFileSync(out, s);
