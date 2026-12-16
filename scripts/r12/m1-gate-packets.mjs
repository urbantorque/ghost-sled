// Round 12, m1 (Q6a, the charm gate readers): ten packets of one gate's approach each, three frames at about three, two
// and one second before the sled reaches the gate, copied under neutral names into a folder whose path names nothing.
// Eight from the count on the merged build (runs 2 and 3, keys at 907x510 and touch at 800x450, four of each, every
// approach once before any twice, the forms alternated, q0-readers.mjs's approaches()), and Lanternfall's first gate at
// 575 m from run 2 twice, by keys (1280x720) and by touch (390x844), from the gates sitting (m1-gates.js, its 3 s, 2 s
// and 1 s stills). The readers' order is shuffled by seed; the key (source, run, gate, arches left to right, frames)
// is written beside the readers' folder, never in it.
//   node scripts/r12/m1-gate-packets.mjs <count dir> <gates dir> <neutral dir> <key.json> [--seed 12] [--part count|lf]
//   --part count: the count's eight only, reader-01 to reader-08 (the gates sitting not yet sat); --part lf: Lanternfall's
//   two only, reader-09 and reader-10, into the same neutral folder (nothing removed), their key in <key.json>.
//   (m1b: LF_KEYS and LF_TOUCH name the gates jobs Lanternfall is read from; keys and touch390 by default.)
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readReport } from './q0-count-digest.mjs';
import { approaches, charmTable } from './q0-readers.mjs';

const args = process.argv.slice(2);
const si = args.indexOf('--seed');
const seed = si >= 0 ? Number(args.splice(si, 2)[1]) : 12;
const pi = args.indexOf('--part');
const part = pi >= 0 ? args.splice(pi, 2)[1] : 'all';
const [countDir, gatesDir, neutral, keyFile] = args;
const C = charmTable();

const pick = [];
for (const form of part === 'lf' ? [] : ['keys', 'touch']) {
  const R = readReport(join(countDir, `${form}.json`));
  const got = approaches(R, form).filter((g) => g.run === 2 || g.run === 3);
  for (const g of got) for (const k of [3, 2, 1]) g.ks[k] = join(countDir, form, g.ks[k].split(/[\\/]/).pop());
  got.sort((a, b) => a.run - b.run || a.gate - b.gate);
  const four = [];
  for (let i = 0; four.length < 4 && got.length; i++) four.push({ ...got[i % got.length], src: `count ${form}` });
  pick.push(four);
}
const count8 = [];
if (part !== 'lf') for (let i = 0; i < 4; i++) count8.push(pick[0][i], pick[1][i]);

const lf = [];
for (const [job, form] of part === 'count' ? [] : [[process.env.LF_KEYS || 'keys', 'keys 1280x720'], [process.env.LF_TOUCH || 'touch390', 'touch 390x844']]) {
  const R = readReport(join(gatesDir, job, 'result.json'));
  const L = (R.loads || []).find((l) => l.m === 4);
  if (!L) { console.error(`no Lanternfall load in ${job}`); continue; }
  const ks = {};
  for (const [k, name] of [[3, '3s'], [2, '2s'], [1, '1s']]) {
    const st = L.stills.find((s) => (s.keep || '').split(',').includes(name));
    if (st) ks[k] = join(gatesDir, job, st.file);
  }
  if (!ks[3] || !ks[2] || !ks[1]) { console.error(`Lanternfall ${job}: no whole approach`, Object.keys(ks)); continue; }
  const g0 = (L.gates || [])[0] || {};
  lf.push({ form, run: 2, gate: 0, z: g0.z, offers: g0.offers || [], ks, src: `gates ${job}`, rowLeadS: L.rowLeadS });
}

const all = [...count8, ...lf];
let s = seed >>> 0;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const order = all.map((g, i) => ({ g, r: rnd(), i })).sort((a, b) => a.r - b.r).map((x) => x.g);
if (part !== 'lf' && existsSync(neutral)) rmSync(neutral, { recursive: true });
mkdirSync(neutral, { recursive: true });
const first = part === 'lf' ? 9 : 1;
const key = [];
order.forEach((g, i) => {
  const code = `reader-${String(i + first).padStart(2, '0')}`;
  mkdirSync(join(neutral, code));
  [3, 2, 1].forEach((k, j) => copyFileSync(g.ks[k], join(neutral, code, `${j + 1}.jpg`)));
  const arches = g.offers.filter((o) => o >= 0).map((o) => ({ id: o, ...C[o] }));
  key.push({ reader: code, src: g.src, form: g.form, run: g.run, gate: g.gate, z: g.z, speed: g.v, frames: [3, 2, 1].map((k) => g.ks[k]), arches });
});
writeFileSync(keyFile, JSON.stringify({ seed, key }, null, 1));
for (const k of key) console.log(`${k.reader}: ${k.src} run ${k.run} gate ${k.gate}${k.z ? ` at ${k.z} m` : ''}: ${k.arches.map((a) => a.name).join(' | ')}`);
