// Round 12, f3, the follow-up (the critics' recheck2 d1): how high over the course's base a rider stands on Gablefall's
// street and on its roofs, grounded, from 1,400 to 1,720 m (the street line 1,590 to 1,642 m, the roof line from
// 1,706 m), for bots of four skills inside the window. The card's ground rule reads the same height the bot's lampAim
// does (2 m); this says whether it needs a band. Light: a few seconds of sim.
//   npx tsx scripts/r12/f3-ground-lab.ts
import { Bot } from '../../src/bot/bot';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const g = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const bins = new Map<string, number>();
const bin = (h: number): string => (h < -0.5 ? '<-0.5' : h < 0.5 ? '-0.5..0.5' : h < 1 ? '0.5..1' : h < 1.5 ? '1..1.5' : h < 2 ? '1.5..2' : h < 2.5 ? '2..2.5' : h < 3 ? '2.5..3' : h < 4 ? '3..4' : h < 6 ? '4..6' : '>=6');
let flips = 0;
for (const [k, skill] of [[1, 0.45], [2, 0.6], [3, 0.8], [5, 0.9], [7, 0.7], [8, 0.55], [9, 0.85], [11, 0.65]] as const) {
  const sim = new Sim({ seed: g.seed, chaos: roll(k), sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any) as Any;
  const bot = new Bot(sim, { skill, seed: (g.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
  const trace: string[] = [];
  let was = '';
  while (sim.s.z < 1720 && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    if (s.z < 1400 || !s.grounded) continue;
    const h = s.y - sim.course.baseY(s.z);
    bins.set(bin(h), (bins.get(bin(h)) ?? 0) + 1);
    const on = h >= 2 ? 'roof' : 'street';
    if (on !== was) {
      if (was) flips++;
      trace.push(`${on}@${s.z.toFixed(0)}(h ${h.toFixed(1)}, x ${(s.x - sim.course.centerX(s.z)).toFixed(1)})`);
      was = on;
    }
  }
  console.log(`ride ${k} skill ${skill}: ${trace.join(' ')}`);
}
console.log('grounded ticks by height over the base (m):', JSON.stringify(Object.fromEntries([...bins].sort())));
console.log('ground changes past the first:', flips);
