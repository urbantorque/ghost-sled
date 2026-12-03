// Round 11, the smooth4 lane: r11-smooth4-hudframes.js read, a line a frame from the press: the time, the phase, whether
// the start chain still owed a frame, the HUD brought up in it, the world's draw, the HUD as the page showed it (hidden,
// its entrance class, its text) and the model the frame wrote.
//   node scripts/playtest/r11-smooth4-hudread.cjs <hud.json>...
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
  console.log(`== ${path.basename(f, '.json')} errors ${JSON.stringify(R.errors || []).slice(0, 300)}`);
  for (const o of R.out || []) {
    console.log(`  ${o.what}`);
    for (const r of o.rows) {
      const m = r.model ? `model ${r.model.clock}s ${r.model.dist}m ${r.model.place ?? '-'}` : '';
      console.log(`    ${String(r.t).padStart(5)} ${String(r.phase).padEnd(7)} ${r.chain ? 'chain' : '     '} ${r.showHud !== undefined ? 'SHOW ' + r.showHud : '      '} ${r.drew !== undefined ? 'drew ' + r.drew : '       '} | ${String(r.hud).padEnd(13)} | ${(r.text || '').slice(0, 90).padEnd(90)} | ${m}`);
    }
  }
}
