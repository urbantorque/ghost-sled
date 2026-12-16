// Round 12, p1 (the critic's major 2, notes/r12-p1.md "The critic's read"): round 11's slow riders, as a save holds one
// as its grudge or its call, against what F3 left them: the time each beat you at, the time it rode at with no pace (its
// base's), and where the field placed it before and after slowriders.ts paceFromSaved.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-slowold.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { finishZOfKey, pickField } from '../../src/game/field';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { BOT_COAST_TICKS, paceFromSaved, paceOf, withSlowRiders } from '../../src/game/slowriders';
import { MOUNTAINS } from '../../src/sim/mountains';
import { recordFromString, recordToString } from '../../src/sim/replay';

const read = (dir: string, id: string): PoolGhostData[] => (JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts;
const med = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;
let all = 0;
for (const m of MOUNTAINS) {
  const pool = read('tests/fixtures/pools-r11', m.id);
  const now = withSlowRiders(read('src/data/ghosts', m.id), m.id, false);
  const z = finishZOfKey(m.id);
  const names = new Set(pool.map((g) => g.name));
  const gaps: number[] = [];
  const before: number[] = [];
  const after: number[] = [];
  let paced = 0;
  for (const row of withSlowRiders(pool, m.id, false)) {
    if (names.has(row.name)) continue;
    const bases = pool.filter((g) => g.score === row.score && g.distance === row.distance && g.mood === row.mood && g.event === row.event && g.sled === row.sled && (g.finishTick ?? 0) > 0);
    if (bases.length !== 1) continue;
    const record = recordToString({ ...recordFromString(bases[0].record), name: row.name });
    const saved = row.finishTick! / 60;
    const own = (recordFromString(record).ticks - BOT_COAST_TICKS) / 60;
    gaps.push(saved - own);
    const grudge = { name: row.name, score: row.score, record, distance: row.distance, time: saved };
    const field = (): number => pickField({ pool: now, finishZ: z, kind: 'pool', mood: Mood.None, event: ChaosEvent.None, count: 8, anchor: saved, seed: 7, bestScore: 0, you: null, grudge, friend: null }).find((p) => p.kind === 'grudge')?.time ?? NaN;
    before.push(field() - saved);
    paceFromSaved(record, saved);
    if (paceOf(record) !== 1) paced++;
    after.push(field() - saved);
  }
  all += gaps.length;
  console.log(`${m.id.padEnd(12)} ${String(gaps.length).padStart(3)} slow riders: beat you ${med(gaps).toFixed(1)} s slower than their base rides (most ${Math.max(...gaps).toFixed(1)}); placed ${med(before).toFixed(1)} s off that time before (most ${Math.min(...before).toFixed(1)}), ${med(after).toFixed(2)} after; ${paced} paced`);
}
console.log(`${all} in all`);
