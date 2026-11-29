// Round 10, the smooth2 lane: which of a title's programs differ only by a few lines (lab-programs.js's JSON with the
// GLSL, progs.sh), and by which: two programs whose sources differ in a define or two are two compiles of the same
// shader, and one of them may be a compile nothing draws with.
//   node scripts/playtest/smooth/progs-dupes.mjs <name.programs.json> [min fs length]
import fs from 'node:fs';
const [file, min = '4000'] = process.argv.slice(2);
const raw = fs.readFileSync(file, 'utf8');
const line = raw.split(/\r?\n/).find((l) => l.startsWith('"['));
const progs = JSON.parse(JSON.parse(line)).filter((p) => (p.fsSrc || '').length >= Number(min));
// (A program's text with its defines' lines taken out: the shader it is, whatever three asked of it.)
const body = (s) => s.split('\n').filter((l) => !/^#define /.test(l)).join('\n');
const defs = (s) => new Set(s.split('\n').filter((l) => /^#define /.test(l)));
const groups = new Map();
for (const p of progs) {
  const k = body(p.fsSrc) + '\u0000' + body(p.vsSrc || '');
  const g = groups.get(k) || [];
  g.push(p);
  groups.set(k, g);
}
for (const g of [...groups.values()].filter((g) => g.length > 1).sort((a, b) => b[0].fsSrc.length - a[0].fsSrc.length)) {
  console.log(`\n${g.length} programs, fs ${g[0].fsSrc.length} chars, ${g[0].defines}`);
  const all = g.map((p) => new Set([...defs(p.fsSrc), ...[...defs(p.vsSrc || '')].map((d) => 'vs ' + d)]));
  const common = [...all[0]].filter((d) => all.every((s) => s.has(d)));
  for (let i = 0; i < g.length; i++) {
    const own = [...all[i]].filter((d) => !common.includes(d));
    console.log(`  #${g[i].i} id ${g[i].id} users ${JSON.stringify((g[i].users || []).slice(0, 2))}: ${own.join(', ') || '(only the common defines)'}`);
  }
}
