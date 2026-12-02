// Round 11, the course1 lane: the draws each set piece's beats cost on Low, this branch against the round's base, at the
// same ticks of the same pool runs (r11-course1-low.sh). Prints, per shot, the draws before and after, the stage
// dressing's meshes drawn after (not a set piece's: it is the stage's), and the difference less the dressing.
//   node scripts/playtest/r11-course1-lowdiff.mjs <low-before dir/> <low-after dir/>
import { readdirSync, readFileSync } from 'node:fs';

const [before, after] = process.argv.slice(2);
const read = (f) => {
  let j = JSON.parse(readFileSync(f, 'utf8'));
  if (typeof j === 'string') j = JSON.parse(j);
  return j;
};
const rows = [];
for (const f of readdirSync(after).filter((n) => n.startsWith('log-'))) {
  let b;
  try {
    b = read(before + f);
  } catch {
    continue;
  }
  const a = read(after + f);
  for (const s of a.shots) {
    const o = b.shots.find((x) => x.name === s.name);
    if (!o || o.tick !== s.tick) continue;
    rows.push({ name: s.name, before: o.calls, after: s.calls, dress: s.dress ?? 0, tris: s.tris - o.tris });
  }
}
rows.sort((x, y) => x.name.localeCompare(y.name));
let worst = -99;
for (const r of rows) {
  const net = r.after - r.before - r.dress;
  worst = Math.max(worst, net);
  console.log(`${r.name.padEnd(24)} ${String(r.before).padStart(4)} -> ${String(r.after).padStart(4)}  dressing ${r.dress}  net ${net >= 0 ? '+' : ''}${net}  tris ${r.tris >= 0 ? '+' : ''}${r.tris}`);
}
console.log(`${rows.length} shots; the most a set piece's beat adds on Low, the stage dressing apart: ${worst >= 0 ? '+' : ''}${worst}`);
