// What sends a rider into the air on the tracks, and for how long. npx tsx scripts/tracks/air.ts <id> <skill>
import { MOUNTAINS } from '../../src/sim/mountains';
import { Bot } from '../../src/bot/bot';
import { Sim } from '../../src/sim/sim';
const m = MOUNTAINS.find((q) => q.id === process.argv[2])!;
const skill = Number(process.argv[3] ?? 0.92);
const by: Record<string, number[]> = {};
for (let k = 0; k < 4; k++) {
  const sim = new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: 100 + k }, sled: 0, mech: { lines: true }, window: true, core: true, big: true, tracks: {} });
  const bot = new Bot(sim, { name: 'Lab', seed: 900 + k * 17, skill, sled: 0 } as never) as any;
  let key = '', from = 0, x0 = 0;
  while (!sim.finished && !sim.s.crashed && sim.tick < 24000) {
    const g = sim.s.grounded;
    sim.step(bot.input());
    if (g && !sim.s.grounded) {
      const e = sim.events.find((q: any) => q.type === 'takeoff' || q.type === 'launch') as any;
      key = `${sim.tracks!.spanAt(sim.s.z)?.kind ?? 'gap'} ${e ? e.kind ?? e.why ?? e.from ?? '?' : 'none'} ${bot.purpose}/${bot.mode}`;
      from = sim.tick;
      x0 = sim.s.x;
    } else if (!g && sim.s.grounded && key) {
      const t = (by[key] ??= [0, 0, 0]);
      t[0]++;
      t[1] += (sim.tick - from) / 60;
      t[2] += Math.abs(sim.s.x - x0);
      key = '';
    }
    bot.observe();
  }
}
for (const [k, t] of Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 22)) console.log(`${k.padEnd(34)} ${(t[0] / 4).toFixed(1).padStart(5)} a ride, ${(t[1] / 4).toFixed(1).padStart(5)} s in all, ${(t[1] / t[0]).toFixed(2)} s each, ${(t[2] / t[0]).toFixed(1)} m sideways`);
