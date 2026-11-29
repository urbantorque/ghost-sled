// Round 10, the smooth lane: lab-programs.js's JSON written out as one whole pixel shader per program (hlsl-assemble's
// way) and an index (index.json: each program's name, defines, users and sizes), for fxc.ps1 to time one by one.
//   node scripts/playtest/smooth/lab-programs-split.mjs programs.json <out dir>
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [file, out] = process.argv.slice(2);
const raw = fs.readFileSync(file, 'utf8');
const line = raw.split(/\r?\n/).find((l) => l.startsWith('"['));
const progs = JSON.parse(JSON.parse(line));
fs.mkdirSync(out, { recursive: true });
const here = path.dirname(fileURLToPath(import.meta.url));
const index = [];
for (const p of progs) {
  const base = `${out}/p${String(p.i).padStart(3, '0')}`;
  const e = { i: p.i, name: p.name, defines: p.defines, users: p.users, fsGlsl: p.fsGlsl, vsGlsl: p.vsGlsl, fsHlsl: (p.fs || '').length };
  if (p.fs) {
    fs.writeFileSync(`${base}.fs.hlsl`, p.fs);
    try {
      execFileSync(process.execPath, [path.join(here, 'hlsl-assemble.mjs'), `${base}.fs.hlsl`, `${base}.ps.hlsl`], { stdio: 'pipe' });
      e.ps = `${base}.ps.hlsl`;
    } catch (err) {
      e.err = String(err.stderr || err).slice(0, 200);
    }
  }
  index.push(e);
}
fs.writeFileSync(`${out}/index.json`, JSON.stringify(index, null, 1));
console.log(`${index.length} programs, ${index.filter((e) => e.ps).length} pixel shaders made whole`);
