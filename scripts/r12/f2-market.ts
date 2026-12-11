// Round 12, f2 (notes/r12-f2.md, "Market Day at 0 of 53"): why the window's bots lose Market Day. Two reads, both
// Gablefall's own seed, the bot on the Pine Flyer:
//   1. 36 rides each way (skills 0.3, 0.6 and 0.9, three variants, four rolls), without the window and with it: won of
//      met, and the stomps each loss reached (the piece asks three).
//   2. Six rides at 0.6 on variant 0, traced through the piece: each landing's quality, on a roof or not, and the
//      decision; then the landings tallied.
//   npx tsx scripts/r12/f2-market.ts
import { Bot } from '../../src/bot/bot';
import { courseFor } from '../../src/sim/course';
import { rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

type Any = any;
const def = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const course: Any = courseFor(def.seed);
const POOL = (1 << 24) - 1;
const rollOf = (seed: number, v: number): Any => rollForVariant(course, { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 } as Any, v);

for (const win of [false, true])
  for (const skill of [0.3, 0.6, 0.9]) {
    let met = 0;
    let won = 0;
    const best: number[] = [];
    for (let v = 0; v < 3; v++)
      for (let i = 0; i < 4; i++) {
        const seed = 4321 + i * 53;
        const sim: Any = new Sim({ seed: def.seed, chaos: rollOf(seed, v), sled: 0, charmPool: POOL, ...(win ? { mech: { lines: true }, window: true } : {}) });
        const bot: Any = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any);
        while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 200) {
          sim.step(bot.input());
          bot.observe();
          for (const e of sim.events)
            if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost')) {
              const p = sim.plays.find((q: Any) => q.index === e.index);
              if (p.key !== 'marketday') continue;
              met++;
              if (e.phase === 'won') won++;
              best.push(e.n);
            }
        }
      }
    console.log(win ? 'window' : 'today ', skill, `won ${won}/${met}`, 'n', best.join(','));
  }

const tally: Record<string, number> = {};
const add = (k: string): void => {
  tally[k] = (tally[k] ?? 0) + 1;
};
for (let i = 0; i < 6; i++) {
  const seed = 4321 + i * 53;
  const sim: Any = new Sim({ seed: def.seed, chaos: rollOf(seed, 0), sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any);
  const bot: Any = new Bot(sim, { skill: 0.6, seed: (def.seed ^ 600 ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any);
  const p = sim.plays.find((q: Any) => q.key === 'marketday');
  const line: string[] = [];
  let pops = 0;
  while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 200) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    if (s.z < p.z0 - 5 || s.z > p.z1 + 5) continue;
    for (const e of sim.events) {
      if (e.type === 'land') {
        const lvl = s.y - course.baseY(s.z);
        const k = `${e.quality}${lvl >= 1 ? '/roof' : ''}${course.streetAt(s.z) ? '' : '/nostreet'}`;
        add(k);
        line.push(`${s.z.toFixed(0)}:${k}`);
      }
      if (e.type === 'moment') line.push(`[${e.phase} n${e.n}]`);
      if (e.type === 'pop' || e.type === 'jump') pops++;
    }
  }
  console.log(`ride ${i} z ${p.z0.toFixed(0)}..${p.z1.toFixed(0)} pops ${pops}:`, line.join(' '));
}
console.log(tally);
