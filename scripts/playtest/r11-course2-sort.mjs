// Round 11, wave B, the course2 lane (notes/r11-course2.md): the re-sort's blind sets, by DECISIONS 436's measure, from
// the stills r11-course0-sp.sh shot from r11-course2-plan.mjs's plan.
//   node scripts/playtest/r11-course2-sort.mjs <raw dir/> <out dir/>
// Writes, under <out>:
//   sort/verbs2/Y01.png ...   each set piece as course0's 3x2 (tell, 0.67 s before the peak, the peak / won, lost, a
//                             dark tile), shuffled as course0 and course1 shuffled them (the same Y names)
//   sort/stages/S01.png ...   each stage as a strip (its start, middle and end), shuffled
//   sort/same2/M1.png ...     a mountain's six frames drawn from its stages' whole lengths (two a stage, the plan's p and
//                             q), lettered A to F and shuffled: which are the same stage
//   sheets/verb-<verb>.png    labelled contact sheets for my own look (never shown to a critic)
//   keys/*.json               which is which (outside sort/, never opened by a critic)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [raw, out] = process.argv.slice(2);
const SHEET = fileURLToPath(new URL('./r11-course0-sheet.mjs', import.meta.url));
const sheet = (file, cols, w, h, items) => execFileSync('node', [SHEET, file, String(cols), String(w), String(h), ...items], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const d of ['sheets', 'sort/verbs2', 'sort/stages', 'sort/same2', 'keys']) mkdirSync(out + d, { recursive: true });
const stream = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const shuffle = (a, r) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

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
const STAGES = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall'];
const F = (n) => `${raw}${n}.png`;
const BEATS = ['1tell', '2pre', '2peak', '3won', '4lost', 'none'];

// The labelled sheets, for my own look.
for (const v of [...new Set(PIECES.map((p) => p[3]))]) {
  const items = [];
  for (const [, key, name] of PIECES.filter((p) => p[3] === v)) for (const b of BEATS.slice(0, 5)) items.push(`${F(`sp-${key}-${b}`)}=${name} ${b}`);
  sheet(`${out}sheets/verb-${v}.png`, 5, 384, 216, items);
}

// The verbs (course0's second set: its own stream, so the Y names are course0's and course1's).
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
  sheet(`${out}sort/verbs2/${name}.png`, 3, 640, 360, BEATS.map((s) => F(`sp-${p[1]}-${s}`)));
});
writeFileSync(`${out}keys/verbs2.json`, JSON.stringify(vk, null, 1));

// The stages' strips.
const rs = stream(0x5a11);
const sk = {};
shuffle(
  STAGES.flatMap((id) => [1, 2, 3].map((st) => ({ id, stage: st }))),
  rs,
).forEach((s, i) => {
  const name = `S${String(i + 1).padStart(2, '0')}`;
  sk[name] = s;
  sheet(`${out}sort/stages/${name}.png`, 3, 640, 360, ['a', 'b', 'c'].map((k) => F(`st-${s.id}-${s.stage}-${k}`)));
});
writeFileSync(`${out}keys/stages.json`, JSON.stringify(sk, null, 1));

// Same stage or not, from each stage's whole length (DECISIONS 436).
const rm = stream(0x436);
const mk = {};
shuffle(STAGES, rm).forEach((id, i) => {
  const name = `M${i + 1}`;
  const frames = shuffle(
    [1, 2, 3].flatMap((st) => ['p', 'q'].map((k) => ({ st, k }))),
    rm,
  );
  mk[name] = { id, letters: Object.fromEntries(frames.map((f, j) => ['ABCDEF'[j], f.st])) };
  sheet(`${out}sort/same2/${name}.png`, 3, 640, 360, frames.map((f, j) => `${F(`st2-${id}-${f.st}-${f.k}`)}=${'ABCDEF'[j]}`));
});
writeFileSync(`${out}keys/same.json`, JSON.stringify(mk, null, 1));

const missing = [
  ...PIECES.flatMap((p) => BEATS.slice(0, 5).map((s) => `sp-${p[1]}-${s}`)),
  ...STAGES.flatMap((id) => [1, 2, 3].flatMap((st) => ['a', 'b', 'c'].map((k) => `st-${id}-${st}-${k}`))),
  ...STAGES.flatMap((id) => [1, 2, 3].flatMap((st) => ['p', 'q'].map((k) => `st2-${id}-${st}-${k}`))),
].filter((n) => !existsSync(F(n)));
console.log(`blind sets written; frames missing: ${missing.length ? missing.join(' ') : 'none'}`);
