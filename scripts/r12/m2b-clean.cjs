// Round 12, the m2b lane: a page's output with playwright-cli's own lines before it made readable. From 17 December
// playwright-cli prints an "Update available" box ahead of a run-code script's result, so a page's .json no longer
// parses; this drops every line before the first that starts the result (a JSON string or object) and leaves the rest
// as it was. Each file it changes is named. Files that already parse are left alone.
//   node scripts/r12/m2b-clean.cjs <file.json> [...]
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  let t;
  try {
    t = fs.readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  try {
    JSON.parse(t);
    continue;
  } catch {}
  const lines = t.split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith('"') || l.startsWith('{') || l.startsWith('['));
  if (at <= 0) continue;
  const rest = lines.slice(at).join('\n');
  try {
    JSON.parse(rest);
  } catch {
    console.log(`${f}: still not JSON after dropping ${at} lines; left as it was`);
    continue;
  }
  fs.writeFileSync(f, rest);
  console.log(`${f}: ${at} lines dropped`);
}
