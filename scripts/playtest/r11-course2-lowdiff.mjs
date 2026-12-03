// Round 11, wave B, the course2 lane: the Low counts, the base against this lane's build at the same ticks of the same pool
// riders (r11-course2-batch.sh, C0_TIER low; r11-course0-sp.js logs renderer.info over the last frame's passes and the
// scene's visible draw objects by root). Prints, per shot, the draws and triangles each side, the set pieces' kit's draws
// (MomentKit.cost) each side, and the roots whose visible draw objects differ.
//   node scripts/playtest/r11-course2-lowdiff.mjs <base dir/> <new dir/>
import { readFileSync, readdirSync } from 'node:fs';

const [a, b] = process.argv.slice(2);
const read = (dir) => {
  const out = {};
  for (const f of readdirSync(dir).filter((n) => n.startsWith('log-'))) {
    const raw = readFileSync(dir + f, 'utf8');
    let j;
    try {
      j = JSON.parse(JSON.parse(raw));
    } catch {
      continue;
    }
    for (const s of j.shots) out[s.name] = s;
  }
  return out;
};
const A = read(a);
const B = read(b);
let n = 0;
let kitSame = 0;
const callDiff = [];
for (const name of Object.keys(B).sort()) {
  const x = A[name];
  const y = B[name];
  if (!x) continue;
  n++;
  if (x.kit === y.kit) kitSame++;
  const roots = new Set([...Object.keys(x.roots ?? {}), ...Object.keys(y.roots ?? {})]);
  const diffs = [...roots].filter((r) => (x.roots?.[r] ?? 0) !== (y.roots?.[r] ?? 0)).map((r) => `${r} ${x.roots?.[r] ?? 0}->${y.roots?.[r] ?? 0}`);
  callDiff.push(y.calls - x.calls);
  console.log(`${name.padEnd(26)} calls ${String(x.calls).padStart(4)} -> ${String(y.calls).padStart(4)}  tris ${String(x.tris).padStart(7)} -> ${String(y.tris).padStart(7)}  kit ${x.kit}->${y.kit}  dress ${x.dress}->${y.dress}  ${diffs.join(', ')}`);
}
callDiff.sort((p, q) => p - q);
console.log(`${n} shots; the set pieces' kit drew the same at ${kitSame} of ${n}; whole-frame draws differ by ${callDiff[0]} to ${callDiff[callDiff.length - 1]}`);
