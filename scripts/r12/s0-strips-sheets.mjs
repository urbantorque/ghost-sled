// Round 12, milestone 0, the s0 lane (notes/r12-s0.md section 6): the critic's sheets. Each strip from s0-strips.sh (five
// frames, left to right) is laid out as one PNG with no words on it (r11-course0-sheet.mjs, ffmpeg, no browser), and
// named by a letter in a shuffled order, so the critic sees "strip-C.png" and never what it is. The key goes to
// key.json beside the sheets, never shown to the critic.
//   node scripts/r12/s0-strips-sheets.mjs <plan.json> <strips dir> [seed]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [planF, dir, seedS] = process.argv.slice(2);
const plan = JSON.parse(readFileSync(planF, 'utf8'));
const strips = [];
for (const p of plan) {
  strips.push({ kind: 'won', what: `${p.id} ${p.key} (${p.variant}) won`, frames: p.shots.filter((s) => s.name.startsWith('won-')).map((s) => s.name) });
  strips.push({ kind: 'land', what: `${p.id} perfect landing, ${p.air} s in the air`, frames: p.shots.filter((s) => s.name.startsWith('land-')).map((s) => s.name) });
}
// (A seeded shuffle: mulberry32.)
let a = (Number(seedS) || 1212) >>> 0;
const rnd = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
for (let i = strips.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [strips[i], strips[j]] = [strips[j], strips[i]];
}
const blind = `${dir}/blind`;
mkdirSync(blind, { recursive: true });
const key = {};
strips.forEach((s, i) => {
  const letter = String.fromCharCode(65 + i);
  const out = `${blind}/strip-${letter}.png`;
  execFileSync('node', ['scripts/playtest/r11-course0-sheet.mjs', out, '5', '512', '288', ...s.frames.map((f) => `${dir}/raw/${f}.png`)], { stdio: 'inherit' });
  key[letter] = { kind: s.kind, what: s.what, frames: s.frames };
});
writeFileSync(`${dir}/key.json`, JSON.stringify(key, null, 1));
console.log(Object.entries(key).map(([k, v]) => `${k} ${v.kind} ${v.what}`).join('\n'));
