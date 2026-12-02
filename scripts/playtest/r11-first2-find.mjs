// Round 11, first2: where in a capture (r11-first2-capture.js) a kind of moment is, for the blind pairs: every change of
// a unit on screen whose text matches, with its run, its time and the frames nearest it.
//   node scripts/playtest/r11-first2-find.mjs <capture.json> <frames dir> <unit|any> <regex>
import fs from 'node:fs';

const [, , capPath, frameDir, unit, re] = process.argv;
let cap = JSON.parse(fs.readFileSync(capPath, 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
const rows = cap.timeline || [];
{
  let idx = 0;
  for (const r of rows) {
    if (r.d && r.d.phase === 'run') idx++;
    if (idx > 0 && r.run === idx - 1) {
      r.run = idx;
      r.t = 0;
    }
  }
}
const frames = fs.readdirSync(frameDir).filter((f) => /^r\d+-\d+\.\ds/.test(f)).map((f) => {
  const m = /^r(\d+)-(\d+\.\d)s/.exec(f);
  return { f, run: +m[1], t: +m[2] };
});
const rx = new RegExp(re, 'i');
for (const r of rows) {
  const d = r.d || {};
  for (const [k, v] of Object.entries(d)) {
    if (unit !== 'any' && k !== unit) continue;
    if (typeof v !== 'string' || !rx.test(v)) continue;
    const near = frames.filter((x) => x.run === r.run && x.t >= r.t - 0.2 && x.t <= r.t + 1.6).map((x) => x.f);
    console.log(`run ${r.run} ${r.t.toFixed(1)} s ${k}: ${v}  [${near.join(', ')}]`);
  }
}
