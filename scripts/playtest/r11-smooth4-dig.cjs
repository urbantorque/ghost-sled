// Round 11, the smooth4 lane: r11-matrix.js probes read for this lane's frames. For each run started (a startRun call):
// the click's frame and every frame after it to the run's first picture and two past it (each frame's interval, its
// draws, the timed calls in it), the first picture's frame named. Then the results: every frame over `min` ms there,
// every idle callback over 8 ms and every toBlob, with the long animation frame that held each.
//   node scripts/playtest/r11-smooth4-dig.cjs <probe.json>... [--min=34] [--calls=1]
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => Number((args.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1]);
const MIN = opt('min', 34);
const CALLS = opt('calls', 1);
const read = (f) => {
  const s = fs.readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const out = [];
for (const f of args.filter((a) => !a.startsWith('--'))) {
  let R;
  try {
    R = read(f);
  } catch (e) {
    out.push(`${path.basename(f)}: unreadable`);
    continue;
  }
  const L = R.L;
  if (!L) {
    out.push(`${path.basename(f)}: no ledger ${JSON.stringify(R.errors || R).slice(0, 300)}`);
    continue;
  }
  const calls = new Map();
  for (const c of L.calls || []) {
    if (!calls.has(c.i)) calls.set(c.i, []);
    calls.get(c.i).push(c);
  }
  const loafAt = (j) => {
    // (The long animation frame that ended as frame j began: by its end, within the frame's interval.)
    const t = L.ft[j];
    const lo = L.loaf.find((x) => Math.abs(x.t + x.dur - t) < 20);
    return lo ? ` | loaf ${lo.dur} (${lo.scripts.map((s) => `${s.inv.replace(/^.*?\./, '')} ${Math.round(s.dur)}`).join('; ')})` : '';
  };
  const callStr = (j) =>
    (calls.get(j) || [])
      .filter((c) => c.ms >= CALLS)
      .map((c) => `${c.f} ${c.ms.toFixed(1)}`)
      .join(', ');
  out.push(`== ${path.basename(f, '.json')} (${R.meta && R.meta.tier}, ${R.meta && R.meta.mountain}, mood ${R.meta && R.meta.mood}) errors ${JSON.stringify(R.errors || []).slice(0, 300)}`);
  const starts = (L.calls || []).filter((c) => c.f === 'startRun');
  for (const s of starts) {
    const rows = [];
    let pic = -1;
    for (let j = s.i; j < Math.min(L.dts.length, s.i + 14); j++) {
      const first = pic < 0 && L.dc[j] > 0 && j > s.i;
      if (first) pic = j;
      rows.push(`    #${j}${j === s.i ? ' click' : first ? ' FIRST PICTURE' : ''} ${L.dts[j].toFixed(1)} ms draws ${L.dc[j]} | ${callStr(j)}${L.dts[j] > MIN ? loafAt(j) : ''}`);
      if (pic >= 0 && j >= pic + 2) break;
    }
    out.push(`  run start at #${s.i} (startRun ${s.ms.toFixed(1)} ms); first picture ${pic - s.i} frames after the click`);
    out.push(...rows);
  }
  // The results: frames over MIN, the idle callbacks and toBlob calls.
  const resI = L.ph.indexOf(3);
  if (resI >= 0) {
    let n = 0;
    let worst = 0;
    for (let j = resI; j < L.dts.length; j++) {
      if (L.ph[j] !== 3) continue;
      n++;
      worst = Math.max(worst, L.dts[j]);
      if (L.dts[j] > MIN) out.push(`  results #${j} ${L.dts[j].toFixed(1)} ms | ${callStr(j)}${loafAt(j)}`);
    }
    const idle = (L.calls || []).filter((c) => (c.f === 'idle' || c.f.startsWith('toBlob') || c.f === 'createImageBitmap') && L.ph[c.i] === 3);
    out.push(`  results: ${n} frames, the longest ${worst.toFixed(1)} ms; idle callbacks over 8 ms and encodes: ${idle.map((c) => `#${c.i} ${c.f} ${c.ms.toFixed(1)}`).join(', ') || 'none'}`);
    const loafs = L.loaf.filter((x) => x.ph === 'results');
    out.push(`  results' long animation frames: ${loafs.map((x) => `${x.dur} (${x.scripts.map((s) => `${s.inv.replace(/^.*?\./, '')} ${Math.round(s.dur)}`).join('; ')})`).join(' | ') || 'none'}`);
  }
}
console.log(out.join('\n'));
