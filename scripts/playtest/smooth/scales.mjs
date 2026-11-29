// Round 10, the smooth2 lane: the resolution scaler's steps in r10-smooth.sh's runs (the ledger's L.scales), each with
// the frames around it (ms), how many steps each run took, and the frames over 50 and 100 ms within three frames of a
// step: does a step cost a long frame (the drawing buffer and the passes' targets made again), and does the scaler go
// up and down under load?
//   node scripts/playtest/smooth/scales.mjs <dir of r10-smooth JSON> [more dirs]
import fs from 'node:fs';
import path from 'node:path';
for (const dir of process.argv.slice(2)) {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let r;
    try {
      const raw = fs.readFileSync(path.join(dir, f), 'utf8');
      const line = raw.split(/\r?\n/).find((l) => l.startsWith('"{') || l.startsWith('{'));
      r = JSON.parse(line.startsWith('"') ? JSON.parse(line) : line);
    } catch {
      continue;
    }
    const L = r.L;
    if (!L || !L.scales) continue;
    const near = L.scales.map((s) => L.dts.slice(Math.max(0, s.i - 1), s.i + 3));
    const long = near.flat().filter((d) => d > 50).length;
    const ups = L.scales.filter((s) => s.to > s.from).length;
    console.log(`${path.basename(dir)}/${f}: ${L.scales.length} steps (${ups} up), frames over 50 ms beside a step ${long}, over 100 ${near.flat().filter((d) => d > 100).length}`);
    for (let k = 0; k < L.scales.length; k++) {
      const s = L.scales[k];
      console.log(`  ${String(s.t / 1000).padStart(7)} s ${s.ph} ${s.from} -> ${s.to}: ${near[k].map((d) => Math.round(d)).join(' ')}`);
    }
  }
}
