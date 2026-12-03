// Round 11, the smooth4 lane: r11-smooth4-boot.js probes in one table, a row a load: when the AudioContext was made and
// how long its making took, against the veil's going (negative: under the veil); the veil's time from the first frame
// to hidden; and the frames of 50 ms or more once the veil began to go (the title in sight), within 3 s of it.
//   node scripts/playtest/r11-smooth4-boottable.cjs <probe.json>...
const path = require('path');
const read = require('./r11-smooth3-read.cjs');
const rows = [];
for (const f of process.argv.slice(2)) {
  let j;
  try {
    j = read(f);
  } catch {
    rows.push(`${path.basename(f)}: unreadable`);
    continue;
  }
  for (const L of j.loads || []) {
    const mark = (k) => (L.marks || []).find((m) => m[0].includes(k))?.[1];
    const out = mark('is-out');
    const hid = mark('hidden');
    const ac = (L.ac || [])[0];
    const seen = (L.frames || []).filter((fr) => out !== undefined && fr[0] + fr[1] > out && fr[0] < out + 3000 && fr[1] >= 50);
    rows.push(
      [
        path.basename(f, '.json').padEnd(15),
        L.n === 0 ? 'first ' : 'return',
        `ff ${String(L.ff).padStart(5)}`,
        `veil out ${String(out).padStart(5)} hidden ${String(hid).padStart(5)} (from ff ${hid !== undefined && L.ff ? String(hid - L.ff).padStart(5) : '    ?'})`,
        ac ? `ctx at ${String(ac.t - out).padStart(6)} from out, ${String(ac.ms).padStart(6)} ms` : 'no ctx',
        `press ${L.press === null ? '-' : L.press - out}`,
        `title frames >=50: ${seen.map((fr) => `${fr[0] - out}+${fr[1]}`).join(' ') || '-'}`,
        `end ${L.phase} ${L.ctx} core ${L.core}`,
      ].join(' | '),
    );
  }
  if ((j.errors || []).length) rows.push('   console: ' + j.errors.join(' / '));
}
console.log(rows.join('\n'));
