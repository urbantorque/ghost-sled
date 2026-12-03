// Round 11, the smooth3 lane: r11-matrix.js probes read for the frames this lane is after. For each probe: its runs
// (the mountain, the mood), and every frame over `min` ms from the click on Ride on (the probe's own puts and pins and
// the 1.5 s after each left out unless --all), each with its phase, the sled's metre, what WebGL took in it, the timed
// calls that ran in it (over the probe's timerMin) and the long animation frame that held it.
//   node scripts/playtest/r11-smooth3-dig.cjs <probe.json>... [--min=50] [--all]
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const MIN = Number((args.find((a) => a.startsWith('--min=')) || '--min=50').split('=')[1]);
const ALL = args.includes('--all');
const read = (f) => {
  const s = fs.readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
for (const f of args.filter((a) => !a.startsWith('--'))) {
  let R;
  try {
    R = read(f);
  } catch (e) {
    console.log(`${path.basename(f)}: unreadable`);
    continue;
  }
  const L = R.L;
  if (!L) {
    console.log(`${path.basename(f)}: no ledger ${JSON.stringify(R.errors || R).slice(0, 300)}`);
    continue;
  }
  const ride = R.marks.ride ?? 0;
  const skip = new Set();
  if (!ALL)
    for (const [k, v] of Object.entries(R.marks)) {
      if (!/^(put|pin|carry)/.test(k) || typeof v !== 'number' || v < 0) continue;
      const t0 = L.dts.slice(0, v).reduce((a, b) => a + b, 0);
      let t = t0;
      for (let i = v; i < L.dts.length && t - t0 < 1500; i++) {
        skip.add(i);
        t += L.dts[i];
      }
    }
  const calls = new Map();
  for (const c of L.calls || []) {
    if (!calls.has(c.i)) calls.set(c.i, []);
    calls.get(c.i).push(`${c.f} ${Math.round(c.ms)}`);
  }
  const rows = (R.marks.rows || []).map((r) => `${r.run}:${r.m}${r.night ? '/n' + r.night : ''} over50 ${r.over50}`).join(', ');
  console.log(`== ${path.basename(f, '.json')} (${R.cfg.tier}) ${rows} errors ${JSON.stringify(R.errors || []).slice(0, 300)}`);
  for (const fr of L.long) {
    if (fr.i < ride - 1 || fr.dt <= MIN || skip.has(fr.i)) continue;
    const acc = Object.entries(fr.acc || {}).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' ');
    // (The long animation frame that ended in this one: by its start, within the frame's interval.)
    const lo = L.loaf.find((x) => Math.abs(x.t + x.dur - fr.t) < 25);
    const sc = lo ? lo.scripts.map((s) => `${s.inv} ${Math.round(s.dur)}`).join('; ') : '';
    console.log(`  #${fr.i} ${fr.ph} z ${fr.z} ${fr.dt.toFixed(0)} ms draws ${fr.draws} progs ${fr.programs} | ${(calls.get(fr.i) || []).join(', ')} | ${acc}${lo ? ` | loaf ${lo.dur} block ${lo.block} render ${lo.render} style ${lo.style} (${sc})` : ''}`);
  }
}
