// Round 12, f3, the follow-up (the critics' recheck2 d1, e6): bot rides down Gablefall inside the window (f3-cardlab.ts's
// rides 1, 3, 8, 9 and 7), their x every 2 m from the start to 1,730 m and where they are first up on the roofs, for the
// sitting's key pilot (f3-sightcam.sh g-roof6 rides ride 1's from 1,000 m). Light: a few seconds of sim.
//   npx tsx scripts/r12/f3-gablepaths.ts shots/r12/f3/order/gable-paths.json
import { Bot } from '../../src/bot/bot';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { writeFileSync } from 'node:fs';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const g = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const res: Record<string, Any> = {};
for (const [k, skill] of [[1, 0.45], [3, 0.8], [8, 0.55], [9, 0.85], [7, 0.7]] as const) {
  const sim = new Sim({ seed: g.seed, chaos: roll(k), sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any) as Any;
  const bot = new Bot(sim, { skill, seed: (g.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
  const xs: number[] = [];
  const ev: string[] = [];
  let up = -1;
  let next = 0;
  while (sim.s.z < 1730 && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    while (s.z >= next) { xs.push(+s.x.toFixed(2)); next += 2; }
    if (up < 0 && s.grounded && s.y - sim.course.baseY(s.z) >= 2 && s.z > 600) up = Math.round(s.z);
    for (const e of sim.events) if (e.type === 'mech' && e.what !== 'gift') ev.push(`${e.what}#${e.line} n${e.n}@${Math.round(s.z)}`);
  }
  const lines = sim.mx.lines.map((l: Any) => `${l.ground}/${l.side} ${Math.round(l.lamps[0].z)} x ${l.lamps[0].x.toFixed(1)}`);
  res[`r${k}`] = { skill, firstUp: up, xs };
  console.log(`ride ${k}: first on roofs past 600 m at ${up}; crashed ${sim.s.crashed}; z ${Math.round(sim.s.z)}; lines ${lines.join(', ')}; ${ev.filter((e) => /#(4|5|6|7|3)/.test(e)).slice(0, 14).join(' ')}`);
  console.log('   x at 1000..1700 every 100 m:', [1000, 1100, 1200, 1300, 1400, 1450, 1500, 1550, 1600, 1650, 1700].map((z) => xs[z / 2]).join(' '), ' centre:', [1000, 1400, 1600, 1700].map((z) => sim.course.centerX(z).toFixed(1)).join(' '));
}
writeFileSync(process.argv[2] ?? 'shots/r12/f3/order/gable-paths.json', JSON.stringify(res));
