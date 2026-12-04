// Round 11, the looks lane (notes/r11-looks.md): the set pieces as motion strips, from course2's plan (the same pool
// riders, the same ticks). Each set piece is shot on the ride its card, peak and win were shot on in course2: its card's
// moment, six frames a quarter of a second apart up to its peak (15 ticks apart, the last at the peak itself), and the
// moment just after it was won (or lost, where that ride lost it: the Lighthouse's). Eight frames a strip.
//   node scripts/playtest/r11-looks-plan.mjs <course2 plan-all.json> <out plan.json>
// Frames are named sp-<key>-s1 ... sp-<key>-s8; the stages' shots are left out (this lane sorts the verbs only).
import { readFileSync, writeFileSync } from 'node:fs';

const [src, out] = process.argv.slice(2);
const plan = JSON.parse(readFileSync(src, 'utf8'));
const STEP = 15;
const BEFORE = 5;
const rows = new Map();
const keys = new Set();
for (const r of plan) for (const s of r.shots) if (/^sp-.*-1tell$/.test(s.name)) keys.add(s.name.slice(3, -6));
const lines = [];
for (const key of keys) {
  const row = plan.find((r) => r.shots.some((s) => s.name === `sp-${key}-1tell`));
  const at = (beat) => row.shots.find((s) => s.name === `sp-${key}-${beat}`);
  const tell = at('1tell').tick;
  const peak = at('2peak').tick;
  const end = at('3won') ?? at('4lost');
  if (!end) throw new Error(`no won or lost frame on ${key}'s ride`);
  const ticks = [tell];
  for (let k = BEFORE; k >= 0; k--) ticks.push(peak - k * STEP);
  ticks.push(end.tick);
  const id = `${row.id}|${row.demo}`;
  if (!rows.has(id)) rows.set(id, { id: row.id, m: row.m, demo: row.demo, name: row.name, shots: [] });
  ticks.forEach((tick, i) => rows.get(id).shots.push({ name: `sp-${key}-s${i + 1}`, tick }));
  lines.push(`${key.padEnd(12)} demo ${String(row.demo).padStart(2)}  ${ticks.join(' ')}  (ends ${end.name.endsWith('won') ? 'won' : 'lost'})`);
}
const outPlan = [...rows.values()].map((r) => ({ ...r, shots: r.shots.sort((a, b) => a.tick - b.tick) }));
writeFileSync(out, JSON.stringify(outPlan, null, 1));
console.log(lines.join('\n'));
console.log(`${keys.size} set pieces on ${outPlan.length} rides`);
