// Round 12, the m1 lane (S4): round 11's looks plan (shots/r11/looks/sp-plan.json, r11-looks-plan.mjs's rules) set
// against the merged tree's own ticks (m1-s4-pool.ts's output), and the plan made again from those ticks for the same
// riders and set pieces: s1 the card (enter), s2 to s7 a quarter second apart to the peak (15 ticks, the last the peak),
// s8 0.67 s past the tick it was won or lost (40 ticks). Prints each set piece's old and new ticks.
//   node scripts/r12/m1-s4-plan.mjs <round 11 sp-plan.json> <pool.json> <out plan.json>
import { readFileSync, writeFileSync } from 'node:fs';

const [oldPath, poolPath, out] = process.argv.slice(2);
const old = JSON.parse(readFileSync(oldPath, 'utf8'));
const pool = JSON.parse(readFileSync(poolPath, 'utf8'));
let same = 0;
let moved = 0;
const rows = [];
for (const r of old) {
  const keys = [...new Set(r.shots.map((s) => s.name.replace(/^sp-/, '').replace(/-s\d$/, '')))];
  const row = { ...r, shots: [] };
  for (const key of keys) {
    const piece = (pool[r.id] || []).find((p) => p.key === key);
    const mt = piece && piece.meets.find((x) => x.demo === r.demo);
    const was = r.shots.filter((s) => s.name.startsWith(`sp-${key}-s`)).map((s) => s.tick);
    if (!mt || mt.start < 0 || mt.decide < 0) {
      console.log(`${r.id} ${key} demo ${r.demo}: NOT MET on the merged tree (was ${was.join(' ')}); kept as was`);
      for (const s of r.shots.filter((s) => s.name.startsWith(`sp-${key}-s`))) row.shots.push(s);
      moved++;
      continue;
    }
    const ticks = [mt.enter];
    for (let k = 5; k >= 0; k--) ticks.push(mt.peak - k * 15);
    ticks.push(mt.decide + 40);
    const eq = ticks.every((t, i) => t === was[i]);
    if (eq) same++;
    else moved++;
    console.log(`${r.id.padEnd(12)} ${key.padEnd(12)} demo ${String(r.demo).padStart(2)} ${mt.outcome.padEnd(4)} ${eq ? 'same' : `MOVED was ${was.join(' ')} now`} ${ticks.join(' ')}`);
    ticks.forEach((tick, i) => row.shots.push({ name: `sp-${key}-s${i + 1}`, tick }));
  }
  row.shots.sort((a, b) => a.tick - b.tick);
  rows.push(row);
}
writeFileSync(out, JSON.stringify(rows, null, 1));
console.log(`${same} set pieces at the same ticks, ${moved} moved or not met`);
