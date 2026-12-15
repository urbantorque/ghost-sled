// Round 12, the qa lane (item 5, the family test): the frames a fresh critic reads, from two of qa-session.sh's
// sessions, copied in the order a player meets them and named by screen: `a` a first visit and its three runs, `b` the
// sixth run, `c` a player fifty runs in. `?fps`'s card (a tester's tool behind an address) is left out. Round 11's
// family folder was made the same way (notes/r11-qa.md, section 5).
//   node scripts/r12/qa-family.mjs <matrix root> <family dir> chrome-907:907x510-keys chrome-800:800x450-touch
import fs from 'node:fs';
import path from 'node:path';

const [root, dest, ...pairs] = process.argv.slice(2);
const PART = { first: 'a', six: 'b', mid: 'c' };
let total = 0;
for (const pair of pairs) {
  const [job, name] = pair.split(':');
  let r = JSON.parse(fs.readFileSync(path.join(root, job, `${job}.json`), 'utf8'));
  if (typeof r === 'string') r = JSON.parse(r);
  const dir = path.join(dest, 'frames', name);
  fs.mkdirSync(dir, { recursive: true });
  const n = { a: 0, b: 0, c: 0 };
  for (const [screen, s] of Object.entries(r.screens || {})) {
    const part = PART[screen.split('-')[0]];
    if (!part) continue;
    const src = path.join(root, job, s.file);
    if (!fs.existsSync(src)) continue;
    n[part]++;
    const to = `${part}${String(n[part]).padStart(2, '0')}-${screen.replace(/^(first|six|mid)-/, '')}.png`;
    fs.copyFileSync(src, path.join(dir, to));
    total++;
  }
  console.log(name, JSON.stringify(n));
}
console.log('frames', total);
