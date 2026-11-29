// Round 10, the smooth lane: lab-extract.js's JSON written out as one file per variant and stage, GLSL and HLSL, with a
// summary of each program's compile and link times.
//   node scripts/playtest/smooth/lab-split.mjs extract.json <out dir>
import fs from 'node:fs';
const [file, out] = process.argv.slice(2);
const raw = fs.readFileSync(file, 'utf8');
// (run-code --raw prints the returned string as a JSON literal, maybe after the CLI's update notice.)
const line = raw.split(/\r?\n/).find((l) => l.startsWith('"{'));
const res = JSON.parse(JSON.parse(line));
fs.mkdirSync(out, { recursive: true });
const summary = {};
for (const [name, v] of Object.entries(res)) {
  for (const s of v.src) {
    fs.writeFileSync(`${out}/${name}.${s.type}.glsl`, s.glsl);
    if (s.hlsl) fs.writeFileSync(`${out}/${name}.${s.type}.hlsl`, s.hlsl);
  }
  summary[name] = { fresh: v.fresh, issueMs: Math.round(v.issue), linkMs: Math.round(v.link), ok: v.ok, glsl: v.src.map((s) => s.glsl.length), hlsl: v.src.map((s) => s.hlsl.length) };
}
console.log(JSON.stringify(summary, null, 1));
