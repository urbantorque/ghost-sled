// Every five-second lapse of the free test, one line each: npx tsx scripts/tracks/lapse.ts <id> [skill]
import { MOUNTAINS } from '../../src/sim/mountains';
import { runBot } from '../../src/bot/bot';
import { packInput, decodeLog } from '../../src/sim/input';
import { applyLogEvent, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';
const m = MOUNTAINS.find((q) => q.id === process.argv[2])!;
const { record } = runBot(m.seed, { mood: 0, event: 0, seed: 7 }, { name: 'Lab', seed: 4242, skill: Number(process.argv[3] ?? 0.75), sled: 0 }, 24000, undefined, { window: true, core: 3 });
const log = decodeLog(record.inputs);
const play = (from: number, to: number) => {
  const sim = new Sim(simConfigOf(record));
  const z: number[] = [], v: number[] = [], tr: number[] = [], air: number[] = [];
  let hits = 0;
  for (let t = 0; t < Math.min(log.inputs.length, to); t++) {
    if (t < from) for (const e of log.events.get(t) ?? []) applyLogEvent(sim, e);
    sim.step(t < from ? log.inputs[t] : packInput(4, false, false));
    z.push(sim.s.z); v.push(sim.s.speed); tr.push(sim.s.grounded ? sim.onTrack : 0); air.push(sim.s.grounded ? 0 : 1);
    if (t >= from) for (const e of sim.events as any[]) if (e.type === 'bump' || e.type === 'ward' || (e.type === 'tumble' && e.phase === 'start')) hits++;
  }
  return { sim, z, v, tr, air, hits };
};
const b = play(1e9, 1e9);
const share = (a: number[], t0: number, f: (v: number) => boolean) => ((100 * a.slice(t0, t0 + 300).filter(f).length) / 300).toFixed(0).padStart(3);
const last = b.z.findIndex((z) => z >= b.sim.lineZ);
for (let t0 = 300; t0 + 300 < last; t0 += 300) {
  const w = play(t0, t0 + 300);
  const at = w.z[w.z.length - 1];
  let t = b.z.findIndex((z) => z >= at);
  if (t < 0) t = t0 + 300;
  const cost = (t0 + 299 - t) / 60;
  const kinds = [...new Set(b.sim.tracks!.spans.filter((s) => s.z1 > b.z[t0] && s.z0 < b.z[t0 + 299]).map((s) => s.kind))].join('/');
  console.log(`z${b.z[t0].toFixed(0).padStart(4)}-${b.z[t0 + 299].toFixed(0)} ${kinds.padEnd(12)} cost ${cost.toFixed(2).padStart(5)} hits ${w.hits} | speed ${b.v[t0].toFixed(0)}: kept to ${b.v[t0 + 299].toFixed(0)}, let go ${w.v[w.v.length - 1].toFixed(0)} | air ${share(b.air, t0, (v) => v > 0)}% / ${share(w.air, t0, (v) => v > 0)}% | wide ${share(b.tr, t0, (v) => v === 1)}% narrow ${share(b.tr, t0, (v) => v === 2)}% / ${share(w.tr, t0, (v) => v === 1)}% ${share(w.tr, t0, (v) => v === 2)}% ${cost < 0.25 && !w.hits ? 'FREE' : ''}`);
}
