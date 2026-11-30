// Round 11, teach0: the teaching map's storyboard as a critic reads it, from the map's prototype frames (shot by
// r11-teach-protoshots.sh from prototypes/r11/lists/<form>-map.json) and the stills capture's results screens.
//   node scripts/playtest/r11-teach-story.mjs <protoshots dir> <stills capture dir> <form> <out dir> [runs=3] [map|today]
// Out: frames numbered in order (run, seconds) and words.md, the words on screen in each frame. Nothing else: no notes,
// no names of what changed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , shotDir, capDir, form, outDir, runsArg, whichArg] = process.argv;
// (`today`: the same moments as the game drew them, the control for the storyboard's own form.)
const which = whichArg === 'today' ? 'today' : 'map';
const maxRuns = Number(runsArg ?? 3);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const list = JSON.parse(fs.readFileSync(path.join(root, `prototypes/r11/lists/${form}-${which}.json`), 'utf8'));
let shots = JSON.parse(fs.readFileSync(path.join(shotDir, `${form}.json`), 'utf8').trim());
if (typeof shots === 'string') shots = JSON.parse(shots);
const wordsOf = new Map(shots.shots.map((s) => [s.name, s.words]));
let cap = JSON.parse(fs.readFileSync(path.join(capDir, `${form}.json`), 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.jpg')) fs.unlinkSync(path.join(outDir, f));

const out = [];
out.push(`# What was on screen, runs 1 to ${maxRuns} (${form === 'touch' ? 'a touch screen, 800 x 450' : 'keys, 907 x 510'})`);
out.push('');
out.push('One line a screenshot, in order: the run, the seconds into it, and every piece of text on the screen in that frame.');
out.push('');
out.push(`## The title screen\n\n${cap.title}\n`);
let k = 0;
for (let run = 1; run <= maxRuns; run++) {
  out.push(`## Run ${run}`, '');
  for (const m of list.filter((x) => x.run === run)) {
    const src = path.join(shotDir, form, `${m.name}.jpg`);
    if (!fs.existsSync(src)) continue;
    k++;
    const name = `${String(k).padStart(3, '0')}-run${run}-${m.t.toFixed(1).padStart(5, '0')}s.jpg`;
    fs.copyFileSync(src, path.join(outDir, name));
    out.push(`- ${name}: ${wordsOf.get(m.name) || '(no text)'}`);
  }
  const R = cap.runs.find((r) => r.n === run);
  if (R) {
    for (const f of (R.frames || []).filter((x) => /results-4\.5s|details/.test(x))) {
      k++;
      const name = `${String(k).padStart(3, '0')}-run${run}-${f.replace(/^r\d+-/, '').replace(/\.jpg$/, '')}.jpg`;
      fs.copyFileSync(path.join(capDir, form, f), path.join(outDir, name));
      out.push(`- ${name}: ${/details/.test(f) ? R.detailsWords || '' : R.resultsWords || ''}`);
    }
  }
  out.push('');
}
fs.writeFileSync(path.join(outDir, 'words.md'), out.join('\n'));
console.log(`${k} frames -> ${outDir}`);
