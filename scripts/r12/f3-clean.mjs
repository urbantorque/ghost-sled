// Round 12, f3: a run-code result as JSON alone. playwright-cli --raw prints the script's returned string and, after it,
// its own update banner; this keeps the first JSON string's value, parsed, and writes it back over the file.
//   node scripts/r12/f3-clean.mjs <result.json> [...]
import { readFileSync, writeFileSync } from 'node:fs';

for (const p of process.argv.slice(2)) {
  const t = readFileSync(p, 'utf8');
  const i = t.indexOf('"{');
  if (i < 0) { console.log(p, 'no result string (already clean, or none)'); continue; }
  let j = i + 1, esc = false;
  for (; j < t.length; j++) { const ch = t[j]; if (esc) { esc = false; continue; } if (ch === '\\') esc = true; else if (ch === '"') break; }
  const obj = JSON.parse(JSON.parse(t.slice(i, j + 1)));
  writeFileSync(p, JSON.stringify(obj, null, 1) + '\n');
  console.log(p, 'clean', Object.keys(obj).join(','));
}
