// Round 11, the smooth4 lane: r11-smooth4-boot.js read. For each load (0, the first visit; 1, the return): the first
// frame, the boot screen's going, the veil's turns, the AudioContext made (when, and its making's own time), the press,
// every frame over 33 ms and every long animation frame (its scripts), all in ms from the load's start.
//   node scripts/playtest/r11-smooth4-bootdig.cjs <boot.json>...
const path = require('path');
const read = require('./r11-smooth3-read.cjs');
for (const f of process.argv.slice(2)) {
  let R;
  try {
    R = read(f);
  } catch {
    console.log(`${path.basename(f)}: unreadable`);
    continue;
  }
  console.log(`== ${path.basename(f, '.json')} errors ${JSON.stringify(R.errors).slice(0, 400)}`);
  for (const l of R.loads || []) {
    if (l.err) {
      console.log(`  load ${l.n}: ${l.err}`);
      continue;
    }
    const marks = (l.marks || []).map(([k, t]) => `${k.replace('gs-t-veil ', '').replace(/v-\w+ /, '')} ${t}`).join(', ');
    const ac = (l.ac || []).map((a) => `made at ${a.t} in ${a.ms} ms (${a.state})`).join('; ') || 'none';
    console.log(`  load ${l.n}: first frame ${l.ff}; ${marks}; press ${l.press}; context ${ac}; at the end ${l.phase}, ctx ${l.ctx}, core ${l.core}`);
    console.log(`    frames over 33 ms: ${(l.frames || []).map(([t, d]) => `${t}+${d}`).join(' ') || 'none'}`);
    for (const lo of l.loaf || []) console.log(`    loaf at ${lo.t}, ${lo.dur} ms (block ${lo.block}): ${lo.scripts.map((s) => `${s[0]} ${s[1] || ''} ${s[2]} ms @${s[3]} ${s[4]}:${s[5]}`).join(' | ')}`);
  }
}
