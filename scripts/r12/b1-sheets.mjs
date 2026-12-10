// Round 12, the b1 lane (notes/r12-b1.md): sheets for the critics, from b1-shots.sh's frames (r11-course0-sheet.mjs,
// ffmpeg, no browser), each named by a letter in a seeded shuffle and holding no words; the key goes beside the sheets'
// folder, never into it.
//   node scripts/r12/b1-sheets.mjs weight <frames dir/> <out dir/> [seed]   (wins and perfect landings, five frames each)
//   node scripts/r12/b1-sheets.mjs finish <frames dir/> <out dir/> [seed]   (ten finishes, six frames each)
// (A weight moment whose five frames are not all in <frames dir/> is left out and named: today's side has no em42-land.)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [mode, dir, out, seedS] = process.argv.slice(2);
let a = (Number(seedS) || 1212) >>> 0;
const rnd = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffle = (xs) => {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
};
const strips = [];
if (mode === 'weight') {
  const WINS = ['ff48-won-held', 'ff48-won-race', 'ff48-won-counted', 'em41-won-counted', 'em39-won-air', 'pc46-won-air'];
  const LANDS = ['ff48-land', 'pc46-land', 'sk48-land', 'em42-land'];
  for (const w of WINS) strips.push({ kind: 'won', what: w, frames: [1, 2, 3, 4, 5].map((k) => `${dir}${w}-${k}.png`) });
  for (const l of LANDS) strips.push({ kind: 'land', what: l, frames: [1, 2, 3, 4, 5].map((k) => `${dir}${l}-${k}.png`) });
  for (let i = strips.length - 1; i >= 0; i--) {
    if (strips[i].frames.every((f) => existsSync(f))) continue;
    console.log(`left out: ${strips[i].what} (frames missing)`);
    strips.splice(i, 1);
  }
} else if (mode === 'finish') {
  // (Close or not as the game decided it, from the probe's own account: close.json beside the frames.)
  let log = JSON.parse(readFileSync(`${dir}close.json`, 'utf8'));
  if (typeof log === 'string') log = JSON.parse(log);
  for (const r of log.runs) strips.push({ kind: r.close ? 'close' : 'not', what: `${r.name} (asked ${r.gap}, the game's gap ${r.close ? r.close.gap.toFixed(2) : 'none'})`, frames: [1, 2, 3, 4, 5, 6].map((k) => `${dir}fin-${r.name}-${k}.png`) });
}
shuffle(strips);
const blind = `${out}blind/`;
mkdirSync(blind, { recursive: true });
const key = {};
strips.forEach((s, i) => {
  const letter = String.fromCharCode(65 + i);
  execFileSync('node', ['scripts/playtest/r11-course0-sheet.mjs', `${blind}strip-${letter}.png`, mode === 'finish' ? '3' : '5', '512', '288', ...s.frames], { stdio: 'inherit' });
  key[letter] = { kind: s.kind, what: s.what };
});
writeFileSync(`${out}key.json`, JSON.stringify(key, null, 1));
console.log(Object.entries(key).map(([k, v]) => `${k} ${v.kind} ${v.what}`).join('\n'));
