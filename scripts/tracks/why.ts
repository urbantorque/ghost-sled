// Why a rider is off the track it chose: npx tsx scripts/tracks/why.ts <id> <skill>
import { MOUNTAINS } from '../../src/sim/mountains';
import { Bot } from '../../src/bot/bot';
import { Sim } from '../../src/sim/sim';
const m = MOUNTAINS.find((q) => q.id === process.argv[2])!;
const skill = Number(process.argv[3] ?? 0.92);
const tally: Record<string, number[]> = {};
let total = 0;
for (let k = 0; k < 4; k++) {
  const sim = new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: 100 + k }, sled: 0, mech: { lines: true }, window: true, core: true, big: true, tracks: {} });
  const bot = new Bot(sim, { name: 'Lab', seed: 900 + k * 17, skill, sled: 0 } as never) as any;
  while (!sim.finished && !sim.s.crashed && sim.tick < 24000) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    const plan = sim.tracks!;
    const span = plan.spanAt(s.z);
    const pick = span ? bot.pick(span) : 1;
    const want = pick === 2 ? plan.narrowX(s.z) : plan.wideX(s.z);
    const on = sim.onTrack === pick || (sim.onTrack === 2 && pick === 1);
    const why = s.tumble > 0 ? 'fallen' : !s.grounded ? 'air' : bot.mode !== 'ride' ? 'mode:' + bot.mode : bot.slalom ? 'slalom' : bot.wake ? 'wake' : bot.lamp ? 'lamp' : bot.momentLine ? 'moment' : bot.goal ? 'goal:' + (bot.goal.kind ?? '') : 'ride';
    const key = `${pick === 2 ? 'N' : 'W'}:${span?.kind ?? 'gap'} ${why}`;
    const t = (tally[key] ??= [0, 0, 0]);
    t[0]++;
    if (on) t[1]++;
    t[2] += Math.abs(s.x - want);
    total++;
  }
}
for (const [k, t] of Object.entries(tally).sort((a, b) => b[1][0] - a[1][0]).slice(0, 26)) console.log(`${k.padEnd(26)} ${((100 * t[0]) / total).toFixed(1).padStart(5)}% of the ride, on it ${((100 * t[1]) / t[0]).toFixed(0).padStart(3)}%, mean off ${(t[2] / t[0]).toFixed(2)} m`);
