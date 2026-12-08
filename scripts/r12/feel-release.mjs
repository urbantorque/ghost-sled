// Round 12, milestone 0, the F0 lane: a release built from r12-f0 against one built from the round's base
// (notes/r12-lanes.md: "a release built from your branch is the round's base byte for byte, apart from what you can name
// and justify"). Both are `vite build` outputs; file names carry a content hash, so each is compared by its name with
// the hash taken out: the same bytes, or not, and for a script that differs, which of the feel build's marks it holds.
//   node scripts/r12/feel-release.mjs <base dist> <branch dist>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const [baseDir, mineDir] = process.argv.slice(2);
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const key = (p) => p.replace(/\\/g, '/').replace(/-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)$/, '$1');
const list = (d) => {
  const m = new Map();
  for (const f of walk(d)) {
    const r = relative(d, f);
    const b = readFileSync(f);
    m.set(key(r), { name: r.replace(/\\/g, '/'), size: b.length, sha: createHash('sha256').update(b).digest('hex').slice(0, 16), b });
  }
  return m;
};
const A = list(baseDir);
const B = list(mineDir);
// (A script whose only change is the hashed names of the chunks it imports, the same once those hashes are taken out.)
const unhashed = (b) => b.toString('latin1').replace(/-[A-Za-z0-9_-]{8}\.(js|css)/g, '-HASH.$1');
const marks = ['feel: ', 'not kept', '[feel]', 'quickKeys', 'feelStorage', 'airBoost', 'flatDrift', 'softCap', 'quickUp', 'jumpBuffer', 'quietTuck', 'lowDrift', 'softEase', 'driftLetGo'];
let same = 0;
let namesOnly = 0;
let sizeA = 0;
let sizeB = 0;
const diff = [];
for (const [k, a] of A) {
  sizeA += a.size;
  const b = B.get(k);
  if (!b) diff.push(`only in the base: ${a.name} (${a.size} B)`);
  else if (a.sha === b.sha) same++;
  else if (unhashed(a.b) === unhashed(b.b)) namesOnly++;
  else {
    const hasA = marks.filter((m) => a.b.includes(m));
    const hasB = marks.filter((m) => b.b.includes(m));
    diff.push(`differs: ${a.name} ${a.size} B -> ${b.name} ${b.size} B (${b.size - a.size >= 0 ? '+' : ''}${b.size - a.size}); marks in the base [${hasA.join(', ')}], in r12-f0 [${hasB.join(', ')}]`);
  }
}
for (const [k, b] of B) {
  sizeB += b.size;
  if (!A.has(k)) diff.push(`only in r12-f0: ${b.name} (${b.size} B)`);
}
console.log(`base ${A.size} files ${sizeA} B; r12-f0 ${B.size} files ${sizeB} B; ${same} the same bytes; ${namesOnly} differ only in the hashed names of the chunks they import`);
for (const d of diff) console.log(`  ${d}`);
