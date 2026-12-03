// Round 11, the smooth4 lane: r11-matrix.js probes in one table a row each: for each run started, the click's frame,
// the chain's frames, the first picture's frame and the one after (ms); then the results' longest frame, how many
// frames there went over 34 and 50 ms (the Run Again's own click left out: it is the next run's), and the page's own
// encodes there (toBlob, its longest) against createImageBitmap's.
//   node scripts/playtest/r11-smooth4-table.cjs <probe.json>...
const path = require('path');
const read = require('./r11-smooth3-read.cjs');
const rows = [];
for (const f of process.argv.slice(2)) {
  let R;
  try {
    R = read(f);
  } catch {
    rows.push(`${path.basename(f)}: unreadable`);
    continue;
  }
  const L = R.L;
  if (!L) {
    rows.push(`${path.basename(f)}: no ledger`);
    continue;
  }
  const calls = L.calls || [];
  const starts = calls.filter((c) => c.f === 'startRun');
  const runs = starts.map((s) => {
    let pic = -1;
    for (let j = s.i + 1; j < Math.min(L.dts.length, s.i + 14); j++)
      if (L.dc[j] > 0) {
        pic = j;
        break;
      }
    const chain = [];
    for (let j = s.i + 1; j < pic; j++) chain.push(L.dts[j].toFixed(0));
    return `click ${L.dts[s.i].toFixed(1)} | chain ${chain.join(' ') || '-'} | first ${pic > 0 ? L.dts[pic].toFixed(1) : '?'} then ${pic > 0 ? L.dts[pic + 1].toFixed(1) : '?'}`;
  });
  // The results: from the first frame in the phase to the frame before Run Again's click.
  const again = calls.find((c) => c.f === 'runAgain');
  const second = starts[1];
  const resI = L.ph.indexOf(3);
  let worst = 0;
  let over34 = 0;
  let over50 = 0;
  const end = again ? again.i - 1 : second ? second.i - 1 : L.dts.length;
  for (let j = resI; j >= 0 && j < end; j++) {
    if (L.ph[j] !== 3) continue;
    worst = Math.max(worst, L.dts[j]);
    if (L.dts[j] > 34) over34++;
    if (L.dts[j] > 50.5) over50++;
  }
  const enc = calls.filter((c) => c.f.startsWith('toBlob') && L.ph[c.i] === 3);
  const cib = calls.filter((c) => c.f === 'createImageBitmap' && L.ph[c.i] === 3);
  const encMax = enc.reduce((m, c) => Math.max(m, c.ms), 0);
  const cibMax = cib.reduce((m, c) => Math.max(m, c.ms), 0);
  rows.push(
    `${path.basename(f, '.json').padEnd(18)} ${runs.map((r, k) => `run ${k + 1}: ${r}`).join(' || ')} || results: longest ${worst.toFixed(1)}, over 34: ${over34}, over 50: ${over50}; toBlob ${enc.length} (max ${encMax.toFixed(1)}), createImageBitmap ${cib.length} (max ${cibMax.toFixed(1)}) | errors ${(R.errors || []).length}`,
  );
}
console.log(rows.join('\n'));
