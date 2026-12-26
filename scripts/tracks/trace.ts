// One rider down one stretch: npx tsx scripts/tracks/trace.ts <id> <skill> <z0> <z1> (CH, RS: the chaos and rider seeds)
import { MOUNTAINS } from '../../src/sim/mountains';
import { Bot } from '../../src/bot/bot';
import { Sim } from '../../src/sim/sim';
const [, , id, sk, a, b] = process.argv;
const m = MOUNTAINS.find((q) => q.id === id)!;
const sim = new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: Number(process.env.CH ?? 100) }, sled: 0, mech: { lines: true }, window: true, core: true, big: true, tracks: {} });
const bot = new Bot(sim, { name: 'Lab', seed: Number(process.env.RS ?? 900), skill: Number(sk), sled: 0 } as never) as any;
let last = 0;
while (!sim.finished && !sim.s.crashed && sim.s.z < Number(b) && sim.tick < 24000) {
  const i = bot.input();
  sim.step(i);
  bot.observe();
  const s = sim.s;
  if (s.z < Number(a)) continue;
  const ev = sim.events.filter((e: any) => ['wall', 'takeoff', 'bump', 'ward', 'tumble', 'track'].includes(e.type)).map((e: any) => `${e.type}:${e.phase ?? e.kind ?? ''}`).join(',');
  if (sim.tick - last < 9 && !ev) continue;
  last = sim.tick;
  const c = sim.course, p = sim.tracks!;
  const cx = c.centerX(s.z), hw = c.halfWidth(s.z);
  console.log(`${sim.tick} z${s.z.toFixed(0)} x${(s.x - cx).toFixed(1)} hw${hw.toFixed(1)} e${(Math.abs(s.x - cx) - hw).toFixed(1)} N${(p.narrowX(s.z) - cx).toFixed(1)} W${(p.wideX(s.z) - cx).toFixed(1)} v${s.speed.toFixed(0)} in${i & 15}${i & 16 ? '+A' : ''} ${s.grounded ? 'snow' : 'AIR'} head${s.heading.toFixed(2)} grip${sim.grip.toFixed(2)} ${sim.onBig ? 'BIG' : ''} trk${sim.onTrack} ${bot.mode} ${ev}`);
}
