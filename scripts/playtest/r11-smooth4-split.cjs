// Round 11, the smooth4 lane: r11-smooth4-clickprof.js's answer split into one file a profile (<probe>-<what>.json), each
// in the shape r11-smooth3-prof.cjs reads.
//   node scripts/playtest/r11-smooth4-split.cjs <probe.json>
const fs = require('fs');
const read = require('./r11-smooth3-read.cjs');
for (const f of process.argv.slice(2)) {
  const R = read(f);
  for (const r of R.runs || []) {
    const to = f.replace(/\.json$/, `-${r.what}.json`);
    fs.writeFileSync(to, JSON.stringify({ cfg: R.cfg, page: { phase: r.phase, mood: r.mood, mountain: r.mountain }, errors: R.errors, profile: r.profile }));
    console.log(to);
  }
}
