// Round 10, the load lane: the shaders' trim checked without a browser. Two builds of the same source, one with
// vite.config.ts's glslTrim and one without: every template string in every chunk is read in order, comments taken out
// and every run of whitespace made one space, and the two builds' strings compared one by one. If the trim only took
// out indents and whole-line comments, every string matches and only the bytes differ.
//   node scripts/playtest/r10-load-glsl.mjs dist/r10-load-notrim dist/r10-load-final
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [a, b] = process.argv.slice(2);
const strip = (f) => f.replace(/-[\w-]{8}\.js$/, '');
const chunks = (dir) => new Map(readdirSync(join(dir, 'assets')).filter((f) => f.endsWith('.js')).map((f) => [strip(f), readFileSync(join(dir, 'assets', f), 'utf8')]));
const A = chunks(a);
const B = chunks(b);
const lits = (code) => [...code.matchAll(/`((?:[^`\\]|\\.)*)`/gs)].map((m) => m[1]);
// (A chunk's file name carries a hash of its contents, which the trim changes: names are compared without it.)
const norm = (s) => s.replace(/-[\w-]{8}\.js/g, '.js').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ').trim();
let n = 0;
let same = 0;
let saved = 0;
const bad = [];
for (const [name, code] of A) {
  const other = B.get(name);
  if (!other) continue;
  const la = lits(code);
  const lb = lits(other);
  if (la.length !== lb.length) {
    bad.push(`${name}: ${la.length} template strings against ${lb.length}`);
    continue;
  }
  for (let i = 0; i < la.length; i++) {
    n++;
    if (norm(la[i]) === norm(lb[i])) same++;
    else bad.push(`${name} #${i}: ${norm(la[i]).slice(0, 120)} | ${norm(lb[i]).slice(0, 120)}`);
    saved += la[i].length - lb[i].length;
  }
}
console.log(`${n} template strings in chunks both builds have; ${same} the same up to whitespace and comments; ${(saved / 1024).toFixed(1)} KiB fewer characters`);
for (const x of bad.slice(0, 20)) console.log('  differs:', x);
process.exit(bad.length ? 1 : 0);
