// Round 11, milestone 0, the course0 lane: the contact sheets and the critics' blind sets, from the stills in <raw>.
//   node scripts/playtest/r11-course0-sort.mjs <raw dir/> <out dir/> [--seed 11]
// Writes, under <out>:
//   sheets/verb-<verb>.png        each set piece of the verb as a row: tell, peak, won, lost (labelled)
//   sheets/stages-<mountain>.png  its three stages as rows: start, middle, end (labelled)
//   sort/verbs/X01.png ...        each set piece as a 2x2 (tell, peak / won, lost), no words, shuffled names
//   sort/stages/S01.png ...       each stage as a strip (start, middle, end), no words, shuffled names
//   sort/same/M1.png ...          a mountain's start and end of each stage, six frames lettered A to F, shuffled
//   keys/*.json                   which is which (never shown to a critic: outside sort/)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [raw, out] = process.argv.slice(2);
const seedAt = process.argv.indexOf('--seed');
let seed = seedAt > 0 ? +process.argv[seedAt + 1] : 11;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const SHEET = fileURLToPath(new URL('./r11-course0-sheet.mjs', import.meta.url));
const sheet = (file, cols, w, h, items) => execFileSync('node', [SHEET, file, String(cols), String(w), String(h), ...items], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const d of ['sheets', 'sort/verbs', 'sort/stages', 'sort/same', 'keys']) mkdirSync(out + d, { recursive: true });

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
const STAGES = {
  pinecrest: ['Timberline Glades', 'Mirror Lake', 'Old Town Run'],
  frostfang: ['Serac Gate', 'The Crevasse Fields', 'The Fang'],
  ember: ['Cinder Gate', 'Ash Caldera', 'Basalt Halls'],
  sakura: ['Petal Steps', 'The Thousand Torii', 'Temple Town'],
  lanternfall: ['The Cloud Sea', 'The Lamp Road', 'Firstlight'],
  oldrun: ['The Hotel Straights', 'The Labyrinth', 'The Horseshoe'],
  gullhaven: ['The Cape', 'The Geos', 'The Harbour Road'],
  gablefall: ['Church Hill', 'The Market', 'The Water Stairs'],
};
const F = (n) => `${raw}${n}.png`;
const SHOTS = [['1tell', 'tell'], ['2peak', 'peak'], ['3won', 'won'], ['4lost', 'lost']];

// The contact sheets, labelled.
const verbs = [...new Set(PIECES.map((p) => p[3]))];
for (const v of verbs) {
  const items = [];
  for (const [id, key, name] of PIECES.filter((p) => p[3] === v)) for (const [s, w] of SHOTS) items.push(`${F(`sp-${key}-${s}`)}=${name} ${w}`);
  sheet(`${out}sheets/verb-${v}.png`, 4, 480, 270, items);
}
for (const [id, names] of Object.entries(STAGES)) {
  const items = [];
  names.forEach((nm, i) => {
    for (const [k, w] of [['a', 'start'], ['b', 'middle'], ['c', 'end']]) items.push(`${F(`st-${id}-${i + 1}-${k}`)}=${i + 1} ${nm} ${w}`);
  });
  sheet(`${out}sheets/stages-${id}.png`, 3, 480, 270, items);
}

// The verbs' blind set.
const vk = {};
shuffle(PIECES).forEach((p, i) => {
  const name = `X${String(i + 1).padStart(2, '0')}`;
  vk[name] = { mountain: p[0], key: p[1], name: p[2], verb: p[3] };
  sheet(`${out}sort/verbs/${name}.png`, 2, 640, 360, SHOTS.map(([s]) => F(`sp-${p[1]}-${s}`)));
});
writeFileSync(`${out}keys/verbs.json`, JSON.stringify(vk, null, 1));

// (The second verbs set, once the pre-peak frames are in: each set piece as a 3x2, tell, 0.67 s before the peak, the
// peak / won, lost and a dark tile, shuffled under names of their own, Y01 to Y24, for a second fresh critic.)
if (PIECES.every((p) => existsSync(F(`sp-${p[1]}-2pre`)))) {
  mkdirSync(out + 'sort/verbs2', { recursive: true });
  const vk2 = {};
  // (Its own stream, so the sets after it shuffle exactly as they did before it was added.)
  let s2 = 0x2f11;
  const r2 = () => ((s2 = (s2 * 1664525 + 1013904223) >>> 0) / 4294967296);
  const order = [...PIECES];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r2() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((p, i) => {
    const name = `Y${String(i + 1).padStart(2, '0')}`;
    vk2[name] = { mountain: p[0], key: p[1], name: p[2], verb: p[3] };
    sheet(`${out}sort/verbs2/${name}.png`, 3, 640, 360, ['1tell', '2pre', '2peak', '3won', '4lost', 'none'].map((s) => F(`sp-${p[1]}-${s}`)));
  });
  writeFileSync(`${out}keys/verbs2.json`, JSON.stringify(vk2, null, 1));
}

// The stages' blind set.
const sk = {};
const all = Object.entries(STAGES).flatMap(([id, names]) => names.map((nm, i) => ({ id, stage: i + 1, name: nm })));
shuffle(all).forEach((s, i) => {
  const name = `S${String(i + 1).padStart(2, '0')}`;
  sk[name] = s;
  sheet(`${out}sort/stages/${name}.png`, 3, 640, 360, ['a', 'b', 'c'].map((k) => F(`st-${s.id}-${s.stage}-${k}`)));
});
writeFileSync(`${out}keys/stages.json`, JSON.stringify(sk, null, 1));

// Same stage or not: each mountain's start and end of each stage, lettered.
const mk = {};
shuffle(Object.keys(STAGES)).forEach((id, i) => {
  const name = `M${i + 1}`;
  const frames = shuffle([1, 2, 3].flatMap((st) => ['a', 'c'].map((k) => ({ st, k }))));
  mk[name] = { id, letters: Object.fromEntries(frames.map((f, j) => ['ABCDEF'[j], f.st])) };
  sheet(`${out}sort/same/${name}.png`, 3, 640, 360, frames.map((f, j) => `${F(`st-${id}-${f.st}-${f.k}`)}=${'ABCDEF'[j]}`));
});
writeFileSync(`${out}keys/same.json`, JSON.stringify(mk, null, 1));
const missing = [...PIECES.flatMap((p) => SHOTS.map(([s]) => `sp-${p[1]}-${s}`)), ...all.flatMap((s) => ['a', 'b', 'c'].map((k) => `st-${s.id}-${s.stage}-${k}`))].filter((n) => !existsSync(F(n)));
console.log(`sheets and blind sets written; frames missing: ${missing.length ? missing.join(' ') : 'none'}`);
