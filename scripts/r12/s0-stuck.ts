// Round 12, milestone 0, the s0 lane (notes/r12-s0.md, Gablefall's street): how often the game's bot (src/bot/bot.ts)
// is left in its air mode on the ground. The bot leaves 'air' only on a landing event; a tumble begun in the air ends
// with a get-up and no landing, and the bot then sends a centred steer and no action until the line (the review's
// Gablefall ride at 0.45, k = 1: 80 s from 1,105 m). Rides the bot as s0-odds.ts does (the same seeds and rolls) and
// counts, for each ride, the seconds on the ground in 'air' mode before the line. Node only; about a minute.
//   npx tsx scripts/r12/s0-stuck.ts [--seeds 10] [--skills 0.15,0.45,0.8]
import { Bot } from '../../src/bot/bot';
import { courseFor } from '../../src/sim/course';
import { rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '10');
const SKILLS = opt('skills', '0.15,0.45,0.8').split(',').map(Number);
const seedOf = (i: number): number => 1234 + 37 * i;
const rollOf = (seed: number): Any => ({ mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 });

console.log('mountain     skill  rides  stuck (rides with 3 s or more on the ground in air mode)  seconds stuck (median of those)  where (m)');
for (const def of MOUNTAINS) {
  const course = courseFor(def.seed);
  for (const skill of SKILLS) {
    const stuck: { s: number; z: number }[] = [];
    for (let i = 0; i < SEEDS; i++) {
      const roll = rollForVariant(course, rollOf(seedOf(i)), i % 3);
      const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL } as Any) as Any;
      const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
      let n = 0;
      let z = -1;
      while (!sim.s.crashed && !sim.finished && sim.tick < 900 * 60) {
        sim.step(bot.input());
        bot.observe();
        if (bot.mode === 'air' && sim.s.grounded && sim.s.tumble === 0) {
          if (z < 0 && n === 0) z = sim.s.z;
          n++;
        } else if (n < 180) {
          n = 0;
          z = -1;
        }
      }
      if (n >= 180) stuck.push({ s: n / 60, z: Math.round(z) });
    }
    const ss = stuck.map((x) => x.s).sort((a, b) => a - b);
    console.log(`${def.id.padEnd(12)} ${skill.toFixed(2)}  ${String(SEEDS).padStart(5)}  ${String(stuck.length).padStart(5)}  ${ss.length ? ss[ss.length >> 1].toFixed(0).padStart(5) : '    -'}  ${stuck.map((x) => x.z).join(', ')}`);
  }
}
