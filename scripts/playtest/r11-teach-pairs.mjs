// Round 11, teach0: the blind pairs' two sides from the prototype shots (r11-teach-protoshots.sh of the lists
// prototypes/r11/lists/<form>-map.json and <form>-today.json): one moment of each kind the map changes, today's
// drawing in before/<form>/ and the map's in after/<form>/, same name, for scripts/playtest/blind-pairs.mjs.
//   node scripts/playtest/r11-teach-pairs.mjs <protoshots dir> <out dir> keys touch
// The moments: the lantern filling on run 1, the first lit cell, the boost tip, a boost, the first ward, a combo
// running, the first combo paid, run 2's first charm gate.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , shotDir, outDir, ...forms] = process.argv;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const picks = [
  ['fill', (m) => m.run === 1 && m.kind === 'quiet' && /lan=fill/.test(m.q)],
  ['lit', (m) => /card=lit/.test(m.q)],
  ['tip', (m) => /tip=boost/.test(m.q)],
  ['boost', (m) => m.kind === 'boost'],
  ['ward', (m) => /card=ward/.test(m.q)],
  ['combo', (m) => /combo=charge/.test(m.q)],
  ['paid', (m) => /card=combo/.test(m.q)],
  ['gate', (m) => /tip=gate/.test(m.q)],
];
for (const form of forms) {
  const list = JSON.parse(fs.readFileSync(path.join(root, `prototypes/r11/lists/${form}-map.json`), 'utf8'));
  for (const side of ['before', 'after']) fs.mkdirSync(path.join(outDir, side, form), { recursive: true });
  for (const [label, test] of picks) {
    const m = list.find(test);
    if (!m) {
      console.log(`${form}: no ${label} moment`);
      continue;
    }
    const base = m.name.replace(/^map-/, '');
    const a = path.join(shotDir, form, `map-${base}.jpg`);
    const b = path.join(shotDir, form, `today-${base}.jpg`);
    if (!fs.existsSync(a) || !fs.existsSync(b)) {
      console.log(`${form}: ${label} not shot (${base})`);
      continue;
    }
    fs.copyFileSync(a, path.join(outDir, 'after', form, `${label}.jpg`));
    fs.copyFileSync(b, path.join(outDir, 'before', form, `${label}.jpg`));
    console.log(`${form}: ${label} = ${base}`);
  }
}
