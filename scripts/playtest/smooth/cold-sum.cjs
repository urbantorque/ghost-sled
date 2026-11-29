// Round 10, the smooth2 lane: one line from a cold-probe.js run's output (cold.sh prints it after each visit).
//   node scripts/playtest/smooth/cold-sum.cjs <run json>
const fs = require('fs');
try {
  const t = fs.readFileSync(process.argv[2], 'utf8');
  const r = JSON.parse(JSON.parse(t.slice(t.indexOf('"{'))));
  console.log(JSON.stringify({ m: r.marks, v: r.veils && r.veils.map((v) => v.to + ' ' + v.veil), o: r.over100ToRun10, e: r.errors.length }));
} catch {
  console.log('unread');
}
