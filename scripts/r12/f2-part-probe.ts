// Round 12, f2 (notes/r12-f2.md, the brief's item 5): what part credit lights in a ride, on average. The game's bot rides
// each mountain inside the window (bit 30, round 11's rules and lines), every variant, and each set piece's decision is
// read off its moment event: what a loss paid (`paid`, after the sled's gain and the flow, and nothing into a full
// lantern), what it was due (`due`, a share of a lantern), and whether it lit a cell. In lanterns a ride.
//   npx tsx scripts/r12/f2-part-probe.ts [--seeds 4] [--skills 0.15,0.45,0.8] [--mountains ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { Bot } from '../../src/bot/bot';
import { courseFor } from '../../src/sim/course';
import { rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { LANTERN, Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '4');
const SKILLS = opt('skills', '0.15,0.45,0.8').split(',').map(Number);
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const POOL = (1 << 24) - 1;
const OUT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/f2';
mkdirSync(OUT, { recursive: true });

type Row = { rides: number; lost: number; partDue: number; partPaid: number; partLit: number; wonPaid: number; dueFull: number };
const rows: Record<string, Row> = {};
for (const skill of SKILLS)
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id)!;
    const course = courseFor(def.seed);
    const r: Row = (rows[`${skill}/${id}`] = { rides: 0, lost: 0, partDue: 0, partPaid: 0, partLit: 0, wonPaid: 0, dueFull: 0 });
    for (let v = 0; v < 3; v++)
      for (let i = 0; i < SEEDS; i++) {
        const seed = 1234 + i * 37;
        const roll = rollForVariant(course, { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 } as Any, v);
        const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL, mech: { lines: true }, window: true }) as Any;
        const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
        r.rides++;
        while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 300) {
          sim.step(bot.input());
          bot.observe();
          for (const e of sim.events) {
            if (e.type !== 'moment' || (e.phase !== 'won' && e.phase !== 'lost')) continue;
            if (e.phase === 'won') {
              r.wonPaid += e.paid / LANTERN;
              continue;
            }
            r.lost++;
            r.partDue += e.due;
            r.partPaid += e.paid / LANTERN;
            if (e.lit) r.partLit++;
            // (Due and nothing paid: the lantern was full, or the gain and the flow took it.)
            if (e.due > 0 && e.paid <= 1e-9) r.dueFull++;
          }
        }
      }
    const per = (x: number): string => (x / r.rides).toFixed(3);
    console.log(`bot ${skill} ${id.padEnd(12)} rides ${r.rides} losses ${per(r.lost)} a ride; part credit due ${per(r.partDue)}, paid ${per(r.partPaid)} lanterns a ride, lit ${per(r.partLit)} cells; paid nothing though due ${r.dueFull}; wins paid ${per(r.wonPaid)}`);
  }
const sum = (sk: number, k: keyof Row): number => Object.entries(rows).filter(([n]) => n.startsWith(`${sk}/`)).reduce((a, [, r]) => a + r[k], 0);
for (const sk of SKILLS) {
  const rides = sum(sk, 'rides');
  console.log(`bot ${sk}, all: due ${(sum(sk, 'partDue') / rides).toFixed(3)}, paid ${(sum(sk, 'partPaid') / rides).toFixed(3)} lanterns a ride, ${(sum(sk, 'partLit') / rides).toFixed(3)} cells lit by a loss; wins ${(sum(sk, 'wonPaid') / rides).toFixed(3)}`);
}
writeFileSync(`${OUT}/part-probe.json`, JSON.stringify({ seeds: SEEDS, skills: SKILLS, rows }, null, 1));
