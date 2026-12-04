// Round 11, the looks lane (notes/r11-looks.md): course2's verb sort (r11-course2-sort.mjs) with each set piece as a
// motion strip in place of its 3x2 stills. The frames r11-looks-plan.mjs planned (sp-<key>-s1 ... s8: the card's
// moment, six frames a quarter of a second apart up to the peak, the moment just after it was won or lost) as one sheet
// of nine tiles, three by three at 640 x 360, read left to right and top to bottom, the ninth dark (course2's sheet had
// a dark tile too). The sheets are shuffled by course2's own stream, so the Y names are course0's, course1's and course2's.
//   node scripts/playtest/r11-looks-sort.mjs <raw dir/> <out dir/>
// Writes <out>sort/verbs3/Y01.png ..., <out>keys/verbs3.json (outside sort/, never opened by a critic) and, for my own
// look, <out>sheets/verb-<verb>.png (labelled, never shown to a critic).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [raw, out] = process.argv.slice(2);
const SHEET = fileURLToPath(new URL('./r11-course0-sheet.mjs', import.meta.url));
const sheet = (file, cols, w, h, items) => execFileSync('node', [SHEET, file, String(cols), String(w), String(h), ...items], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const d of ['sheets', 'sort/verbs3', 'keys']) mkdirSync(out + d, { recursive: true });
const stream = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

// (r11-course2-sort.mjs's list, in its order: the shuffle below depends on it.)
const PIECES = [
  ['pinecrest', 'firstdrop', 'The First Drop', 'rings'],
  ['pinecrest', 'mirror', 'Mirror Lake', 'slide'],
  ['pinecrest', 'oldtown', 'Old Town', 'steps'],
  ['frostfang', 'seracgate', 'Serac Gate', 'collapse'],
  ['frostfang', 'crevasse', 'The Crevasse Fields', 'race'],
  ['frostfang', 'cavern', 'The Ice Cavern', 'gates'],
  ['ember', 'cindergate', 'Cinder Gate', 'race'],
  ['ember', 'caldera', 'The Caldera Leap', 'surge'],
  ['ember', 'emberstreet', 'Ash Market', 'gates'],
  ['sakura', 'petals', 'Petal Steps', 'steps'],
  ['sakura', 'blossomleap', 'The Blossom Leap', 'flourish'],
  ['sakura', 'temple', 'Temple Town', 'shatter'],
  ['lanternfall', 'cloudsea', 'The Cloud Sea', 'follow'],
  ['lanternfall', 'lamproad', 'The Lamp Road', 'kindle'],
  ['lanternfall', 'firstflame', 'The First Flame', 'carry'],
  ['oldrun', 'bendbells', 'The Bend Bells', 'peal'],
  ['oldrun', 'labyrinth', 'The Labyrinth', 'split'],
  ['oldrun', 'horseshoe', 'The Horseshoe', 'glaze'],
  ['gullhaven', 'lighthouse', 'The Lighthouse', 'beam'],
  ['gullhaven', 'greatgeo', 'The Great Geo', 'soar'],
  ['gullhaven', 'seastacks', 'The Sea Stacks', 'stacks'],
  ['gablefall', 'roofrun', 'The Roof Run', 'chain'],
  ['gablefall', 'marketday', 'Market Day', 'awnings'],
  ['gablefall', 'washing', 'The Washing Lines', 'washing'],
];
const F = (n) => `${raw}${n}.png`;
const BEATS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'none'];

for (const v of [...new Set(PIECES.map((p) => p[3]))]) {
  const items = [];
  for (const [, key, name] of PIECES.filter((p) => p[3] === v)) for (const b of BEATS.slice(0, 8)) items.push(`${F(`sp-${key}-${b}`)}=${name} ${b}`);
  sheet(`${out}sheets/verb-${v}.png`, 8, 320, 180, items);
}

// (course0's second set's stream, as r11-course2-sort.mjs shuffles it: the same Y name for the same set piece.)
const r2 = stream(0x2f11);
const order = [...PIECES];
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(r2() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const vk = {};
order.forEach((p, i) => {
  const name = `Y${String(i + 1).padStart(2, '0')}`;
  vk[name] = { mountain: p[0], key: p[1], name: p[2], verb: p[3] };
  sheet(`${out}sort/verbs3/${name}.png`, 3, 640, 360, BEATS.map((s) => F(`sp-${p[1]}-${s}`)));
});
writeFileSync(`${out}keys/verbs3.json`, JSON.stringify(vk, null, 1));
const missing = PIECES.flatMap((p) => BEATS.slice(0, 8).map((s) => `sp-${p[1]}-${s}`)).filter((n) => !existsSync(F(n)));
console.log(`blind sheets written; frames missing: ${missing.length ? missing.join(' ') : 'none'}`);
