// Round 12, p1 (F3, notes/r12-p1.md "Lanternfall's ghosts and the 575 m arches"): where Lanternfall's pool riders ride
// at its first gate, from a replay of every record in a folder of pool files, before and after F3 makes the pools on the
// window. A window run from a save's run 2 draws the first gate's arches at 575 m (charms.ts FIRST_GATE_Z); a record
// without bit 30 replays with its first gate at 110 m (START_GATE_Z), and its bot steered for those arches.
//   npx tsx scripts/r12/p1-lanternfall.ts --pools <dir> [--label before] [--out <file.json>]
// For each record: where its own run put the first gate (sim.charmGates[0].z), the lane it took there, and at 110 m
// and at 575 m how far it crossed from the nearest arch's centre (charms.ts laneX, LANE_W 4.6 apart; an arch's posts
// stand 1.75 m either side, render/charmgates.ts ARCH_HALF). Then the trace: from 25 m to 650 m, every 25 m, how far
// the riders ride off the safe line (the middle arch's line), the median over the pool and over the riders who took an
// outer arch (lane 0 or 2) at their own first gate. A rider steering for an outer arch swings about 4.6 m off the line
// as it nears it and comes back after; where its gate is not, it rides the line. About 50 replays, 4 s: run it in the
// heavy slot all the same, beside the other lab runs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LANE_W, START_GATE_Z, firstGateZ, laneX } from '../../src/sim/charms';
import { courseFor } from '../../src/sim/course';
import { MOUNTAINS } from '../../src/sim/mountains';
import { isWindowRecord, recordFromString, replayRecord } from '../../src/sim/replay';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const DIR = opt('pools', 'src/data/ghosts');
const LABEL = opt('label', DIR);
const OUT = opt('out', '');
const ARCH_HALF = 1.75;

const def = MOUNTAINS.find((m) => m.id === 'lanternfall')!;
const course = courseFor(def.seed);
const FAR = firstGateZ('lanternfall', false);
const NEAR = START_GATE_Z;
const cx = (z: number): number => course.safeX(z);
/** Distance from x to the nearest arch centre of the gate at z, and the lane that is. */
const nearest = (z: number, x: number): { d: number; lane: number } => {
  let best = { d: Infinity, lane: -1 };
  for (let lane = 0; lane < 3; lane++) {
    const d = Math.abs(x - laneX(cx(z), lane));
    if (d < best.d) best = { d, lane };
  }
  return best;
};
const TRACE = Array.from({ length: 26 }, (_, k) => 25 + 25 * k);
const q = (a: readonly number[], p: number): number => {
  const s = [...a].sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};

const t0 = performance.now();
const ghosts = (JSON.parse(readFileSync(join(DIR, 'lanternfall.json'), 'utf8')) as { ghosts: { name: string; record: string }[] }).ghosts;
const rows: Any[] = [];
for (const g of ghosts) {
  const rec = recordFromString(g.record);
  // The x where the sled crossed each z of interest (the tick's travel interpolated, as crossGates reads a lane).
  const want = [...new Set([NEAR, FAR, ...TRACE])].sort((a, b) => a - b);
  const at = new Map<number, number>();
  let px = 0;
  let pz = 0;
  let gate0 = -1;
  let lane0 = -1;
  const sim = replayRecord(rec, (s: Any) => {
    const z = s.s.z;
    const x = s.s.x;
    for (const w of want) if (!at.has(w) && pz < w && z >= w) at.set(w, px + (x - px) * (z > pz ? (w - pz) / (z - pz) : 1));
    for (const e of s.events as Any[]) if (e.type === 'charm' && e.gate === 0) lane0 = e.lane;
    px = x;
    pz = z;
  }) as Any;
  gate0 = sim.charmGates[0]?.z ?? -1;
  const n = at.has(NEAR) ? nearest(NEAR, at.get(NEAR)!) : null;
  const f = at.has(FAR) ? nearest(FAR, at.get(FAR)!) : null;
  rows.push({
    name: g.name,
    window: isWindowRecord(g.record),
    gate0,
    lane0,
    near: n && { d: +n.d.toFixed(2), lane: n.lane, through: n.d <= ARCH_HALF },
    far: f && { d: +f.d.toFixed(2), lane: f.lane, through: f.d <= ARCH_HALF, off: +(at.get(FAR)! - cx(FAR)).toFixed(2) },
    // (Off the safe line at each z, metres, signed: toward +x is the right arch's side.)
    trace: TRACE.map((z) => (at.has(z) ? +(at.get(z)! - cx(z)).toFixed(2) : null)),
  });
}
const secs = (performance.now() - t0) / 1000;
const pct = (a: number, b: number): string => `${a} of ${b} (${Math.round((100 * a) / Math.max(1, b))}%)`;
const nearT = rows.filter((r) => r.near?.through).length;
const farT = rows.filter((r) => r.far?.through).length;
console.log(`${LABEL}: ${rows.length} Lanternfall records (${rows.filter((r) => r.window).length} with bit 30) replayed in ${secs.toFixed(1)} s`);
console.log(`  the record's own first gate: ${[...new Set(rows.map((r) => r.gate0))].map((z) => `${z} m x${rows.filter((r) => r.gate0 === z).length}`).join(', ')}`);
console.log(`  through an arch's posts at ${NEAR} m: ${pct(nearT, rows.length)}; median ${q(rows.map((r) => r.near?.d ?? NaN).filter(Number.isFinite), 0.5).toFixed(2)} m from the nearest arch's centre`);
console.log(`  through an arch's posts at ${FAR} m: ${pct(farT, rows.length)}; median ${q(rows.map((r) => r.far?.d ?? NaN).filter(Number.isFinite), 0.5).toFixed(2)} m from the nearest arch's centre; within the gate's span (${(LANE_W + ARCH_HALF).toFixed(2)} m of its middle) ${pct(rows.filter((r) => r.far && Math.abs(r.far.off) <= LANE_W + ARCH_HALF).length, rows.length)}`);
console.log(`  the lane each crossed in (left / middle / right): at ${NEAR} m ${[0, 1, 2].map((l) => rows.filter((r) => r.near?.lane === l).length).join(' / ')}; at ${FAR} m ${[0, 1, 2].map((l) => rows.filter((r) => r.far?.lane === l).length).join(' / ')}`);
const outer = rows.filter((r) => r.lane0 === 0 || r.lane0 === 2);
console.log(`  the lane taken at the record's own first gate (left / middle / right): ${[0, 1, 2].map((l) => rows.filter((r) => r.lane0 === l).length).join(' / ')}`);
const col = (k: number, set: Any[]): string => q(set.map((r) => r.trace[k]).filter((v: Any) => v !== null).map(Math.abs), 0.5).toFixed(1).padStart(6);
console.log(`  the trace, metres off the safe line by z (median of |x - line|):`);
console.log(`    z          ${TRACE.map((z) => `${z}`.padStart(6)).join('')}`);
console.log(`    all ${String(rows.length).padStart(2)}     ${TRACE.map((_, k) => col(k, rows)).join('')}`);
console.log(`    outer ${String(outer.length).padStart(2)}   ${TRACE.map((_, k) => col(k, outer)).join('')}   (took an outer arch at their own gate)`);
if (OUT) {
  writeFileSync(OUT, JSON.stringify({ label: LABEL, dir: DIR, near: NEAR, far: FAR, trace: TRACE, rows }, null, 1));
  console.log(`wrote ${OUT}`);
}
