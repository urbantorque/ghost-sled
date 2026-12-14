// Round 12, the m1 lane (S4): course0's pool probe (scripts/playtest/r11-course0-pool.ts, below), cut to the riders
// round 11's looks plan rode (shots/r11/looks/sp-plan.json), so the merged tree's own ticks for each set piece's card,
// peak and decision can be set against the plan's: if a record replays as it did, the plan stands; if not, the plan is
// made again from these ticks by the same rules (m1-s4-plan.mjs). Node only, the sim alone.
//   npx tsx scripts/r12/m1-s4-pool.ts --json <out.json> --plan <round 11's sp-plan.json>
//
// Round 11, milestone 0, the course0 lane (notes/r11-course0.md): which bundled pool riders win and which lose each set
// piece, and the ticks to shoot them at. Replays every pool record headless (as pool-moments.ts does) and, for each set
// piece a rider meets, notes its variant, the tick its card comes up (the marquee's enter: z0 less 2.2 s of speed, at
// least 20 m), its start, its steps, its peak (the middle of its longest flight inside it for an air verb, else its middle
// step, else half way to the decision), and the tick and place it is won or lost. The capture (r11-course0-sp.js) rides
// the same rider as the player (?demo=N, N counted from the pool's strongest, as app.ts picks it) and shoots those ticks.
// Node only; nothing in the game imports it. A long probe: the heavy slot.
//   npx tsx scripts/playtest/r11-course0-pool.ts [--json <file>] [--mountains pinecrest,ember]
import { readFileSync, writeFileSync } from 'node:fs';
import { withSlowRiders } from '../../src/game/slowriders';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { MOUNTAINS } from '../../src/sim/mountains';
import { recordFromString, replayRecord } from '../../src/sim/replay';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const OUT = opt('json', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/pool.json');
const ONLY = opt('mountains', '');
const PLAN = opt('plan', '');
const WANT: Record<string, number[]> = {};
if (PLAN) for (const r of JSON.parse(readFileSync(PLAN, 'utf8')) as { id: string; demo: number }[]) (WANT[r.id] ??= []).push(r.demo);
const AIR = new Set(['rings', 'surge', 'flourish', 'soar']);

interface Meet {
  demo: number;
  name: string;
  variant: string;
  enter: number;
  start: number;
  steps: number[];
  peak: number;
  outcome: 'won' | 'lost' | null;
  decide: number;
  decideZ: number;
  n: number;
  of: number;
}

const out: Record<string, { key: string; verb: string; z0: number; z1: number; meets: Meet[] }[]> = {};
for (const m of MOUNTAINS) {
  if (ONLY && !ONLY.split(',').includes(m.id)) continue;
  if (PLAN && !WANT[m.id]) continue;
  const base = JSON.parse(readFileSync(`src/data/ghosts/${m.id}.json`, 'utf8')).ghosts as PoolGhostData[];
  const pool = withSlowRiders(base, m.id);
  const pieces: { key: string; verb: string; z0: number; z1: number; meets: Meet[] }[] = [];
  const t0 = Date.now();
  for (const g of base) {
    const at = pool.findIndex((p) => p.name === g.name);
    if (at < 0) continue;
    const demo = pool.length - 1 - at;
    if (PLAN && !(WANT[m.id] ?? []).includes(demo)) continue;
    const rec = recordFromString(g.record);
    const live: Map<number, Meet & { flights: { a: number; b: number }[]; air: number }> = new Map();
    let plays: { key: string; verb: string; style: string; z0: number; z1: number; variantKey: string }[] = [];
    let entered = new Set<number>();
    const sim = replayRecord(rec, (s) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sm = s as any;
      if (!plays.length) plays = sm.plays;
      const z = sm.s.z;
      const v = Math.max(1, sm.s.speed);
      plays.forEach((p, i) => {
        if (!entered.has(i) && z >= p.z0 - Math.max(20, v * 2.2)) {
          entered.add(i);
          live.set(i, { demo, name: g.name, variant: p.variantKey, enter: sm.tick, start: -1, steps: [], peak: -1, outcome: null, decide: -1, decideZ: -1, n: 0, of: 0, flights: [], air: -1 });
        }
      });
      for (const e of sm.events) {
        if (e.type !== 'moment') continue;
        const mt = live.get(e.index);
        if (!mt) continue;
        if (e.phase === 'start') mt.start = sm.tick;
        else if (e.phase === 'step' || e.phase === 'lead' || e.phase === 'close') mt.steps.push(sm.tick);
        else if (e.phase === 'won' || e.phase === 'lost') {
          mt.outcome = e.phase;
          mt.decide = sm.tick;
          mt.decideZ = Math.round(z);
          mt.n = e.n;
          mt.of = e.of;
        }
      }
      // Flights from a set piece's start to its end (for the air verbs' peak; a ring line is won in the air, so a
      // flight goes on past the decision).
      for (const [i, mt] of live) {
        if (mt.start < 0 || z > plays[i].z1 + 30) continue;
        const air = !sm.s.grounded && !sm.s.grinding;
        if (air && mt.air < 0) mt.air = sm.tick;
        else if (!air && mt.air >= 0) {
          mt.flights.push({ a: mt.air, b: sm.tick });
          mt.air = -1;
        }
      }
    });
    void sim;
    plays.forEach((p, i) => {
      if (!pieces[i]) pieces[i] = { key: p.key, verb: p.style ? `${p.verb}:${p.style}` : p.verb, z0: Math.round(p.z0), z1: Math.round(p.z1), meets: [] };
      const mt = live.get(i);
      if (!mt || mt.start < 0) return;
      const longest = mt.flights.sort((x, y) => y.b - y.a - (x.b - x.a))[0];
      if (AIR.has(p.verb) && longest) mt.peak = Math.round((longest.a + longest.b) / 2);
      else if (mt.steps.length) mt.peak = mt.steps[Math.floor((mt.steps.length - 1) / 2)];
      else mt.peak = Math.round((mt.start + (mt.decide >= 0 ? mt.decide : mt.start + 240)) / 2);
      const { flights, air, ...keep } = mt;
      void flights;
      void air;
      pieces[i].meets.push(keep);
    });
    entered = new Set();
  }
  out[m.id] = pieces;
  const line = pieces.map((p) => `${p.key} ${p.meets.filter((x) => x.outcome === 'won').length}w/${p.meets.filter((x) => x.outcome === 'lost').length}l/${p.meets.length}`).join(' | ');
  console.log(`${m.id.padEnd(12)} ${pool.length} in the pool, ${base.length} replayed in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${line}`);
}
writeFileSync(OUT, JSON.stringify(out));
