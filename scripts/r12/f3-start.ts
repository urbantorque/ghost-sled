// Round 12, f3 (notes/r12-f3.md, "The start with a moved gate"): run 2's first half-minute on a mountain, in the lab.
// For each lab pilot and bot on run 2 (the gate where FIRST_GATE_Z has it): whether the start holds (voice.ts
// holdGateZ), when the race card may come (RACE_FROM_S), when the first gate's row stands whole (rowFrom: three seconds
// out at the sled's speed), when the sled is through the arches and which it took, and when the next set piece's card
// comes up (moments: about 2.2 s out). Medians over the seeds, seconds from the start.
//
//   FEEL_WINDOW=1 npx tsx scripts/r12/f3-start.ts --gate lanternfall:575 --mountains lanternfall,pinecrest --seeds 8
import { FIRST_GATE_Z } from '../../src/sim/charms';
import { MOUNTAINS } from '../../src/sim/mountains';
import { type PilotName, ride, seedOf } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
// (voice.ts reads import.meta.env as it loads, so it will not load under tsx: its three numbers and holdGateZ, as
// they stand there.)
const HOLD_GATE_M = 200;
const RACE_FROM_S: Record<number, number> = { 1: 20, 2: 6 };
const rowFrom = (speed: number): number => Math.max(36, speed * 3);
const holdGateZ = (sim: Any): number => {
  const g = sim.charmGates?.[0];
  return g && g.z < HOLD_GATE_M && g.offers.some((o: number) => o >= 0) ? g.z : -1;
};
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
for (const kv of opt('gate', '') ? opt('gate', '').split(',') : []) {
  const [k, z] = kv.split(':');
  (FIRST_GATE_Z as Record<string, number>)[k] = +z;
}
const SEEDS = +opt('seeds', '8');
const ONLY = opt('mountains', 'lanternfall').split(',');
const PILOTS = opt('pilots', 'clumsy,novice,mid,expert,bot15,bot45,bot80').split(',') as PilotName[];
if (process.env.FEEL_WINDOW !== '1') throw new Error('ride with FEEL_WINDOW=1: the moved gate is the window\'s');

const med = (a: number[]): number => {
  const b = a.filter((x) => x >= 0).sort((x, y) => x - y);
  return b.length ? b[Math.floor(b.length / 2)] : NaN;
};
const s1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-');

for (const id of ONLY) {
  const m = MOUNTAINS.find((q) => q.id === id)!;
  console.log(`${id}: run 2, the first gate at ${(FIRST_GATE_Z as Record<string, number>)[id] ?? 110} m; the race card from ${RACE_FROM_S[2]} s; a gate under ${HOLD_GATE_M} m holds the start`);
  for (const pilot of PILOTS) {
    const rows: { hold: number; row: number; gate: number; lane: number; card: number; z: number }[] = [];
    for (let i = 0; i < SEEDS; i++) {
      const o = { hold: -1, row: -1, gate: -1, lane: -1, card: -1, z: 0 };
      let first = true;
      ride(pilot, m, seedOf(i), {
        maxSeconds: 90,
        after: (sim: Any) => {
          const g = sim.charmGates[0];
          if (first) {
            o.hold = holdGateZ(sim);
            o.z = g.z;
            first = false;
          }
          const t = sim.tick / 60;
          if (o.row < 0 && g.z - sim.s.z <= rowFrom(sim.s.speed)) o.row = t;
          if (o.gate < 0 && sim.s.z >= g.z) {
            o.gate = t;
            o.lane = g.lane;
          }
          const p = sim.plays[0];
          if (o.card < 0 && p && sim.s.z >= p.z0 - Math.max(20, sim.s.speed * 2.2)) o.card = t;
        },
      });
      rows.push(o);
    }
    const lanes = [0, 1, 2].map((l) => rows.filter((r) => r.lane === l).length).join('/');
    console.log(
      `  ${pilot.padEnd(7)} hold ${rows.filter((r) => r.hold >= 0).length}/${SEEDS}; row stands ${s1(med(rows.map((r) => r.row)))} s, through the arches ${s1(med(rows.map((r) => r.gate)))} s (arches L/M/R ${lanes}, none ${rows.filter((r) => r.lane < 0).length}); first piece's card ${s1(med(rows.map((r) => r.card)))} s`,
    );
  }
}
