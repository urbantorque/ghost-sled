// The free test, before and after the rider's hands (DECISIONS 532): a fairly good rider lets go of everything for five
// seconds at a time, on every mountain, over three rides each. A lapse is free when it hits nothing and leaves the sled
// under a quarter of a second behind the ride it would have had. Then what each rule does to whole rides, by skill.
//   npx tsx scripts/tracks/free.ts [ids|all] [old|new|both]
import { runBot } from '../../src/bot/bot';
import { decodeLog, packInput } from '../../src/sim/input';
import { MOUNTAINS } from '../../src/sim/mountains';
import { applyLogEvent, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';

const ids = (process.argv[2] ?? 'all') === 'all' ? MOUNTAINS.map((m) => m.id) : process.argv[2].split(',');
const which = process.argv[3] ?? 'both';
const SEEDS = (process.env.SEEDS ?? "4242,77,1901").split(",").map(Number);
const SKILLS = [0.15, 0.45, 0.75, 0.92];
const mid = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1];

for (const hands of which === 'both' ? [false, true] : [which === 'new']) {
  let free = 0;
  let air = 0;
  const costs: number[] = [];
  const times: Record<number, number[]> = {};
  for (const id of ids) for (const seed of SEEDS) for (const skill of SKILLS) {
    const m = MOUNTAINS.find((q) => q.id === id)!;
    const r = runBot(m.seed, { mood: 0, event: 0, seed: 7 }, { name: 'Lab', seed, skill, sled: 0 }, 24000, undefined, { window: true, core: 3, hands });
    (times[skill] ??= []).push(r.sim.s.finished ? r.sim.s.finishTick / 60 : 999);
    if (skill !== 0.75) continue;
    const log = decodeLog(r.record.inputs);
    const play = (from: number, to: number): { sim: Sim; z: number[]; up: number; hits: number } => {
      const sim = new Sim(simConfigOf(r.record));
      const z: number[] = [];
      let hits = 0;
      let up = 0;
      for (let t = 0; t < Math.min(log.inputs.length, to); t++) {
        const off = t >= from;
        if (!off) for (const e of log.events.get(t) ?? []) applyLogEvent(sim, e);
        sim.step(off ? packInput(4, false, false) : log.inputs[t]);
        z.push(sim.s.z);
        if (!off) continue;
        if (!sim.s.grounded) up++;
        for (const e of sim.events) if (e.type === 'bump' || e.type === 'ward' || (e.type === 'tumble' && e.phase === 'start')) hits++;
      }
      return { sim, z, up, hits };
    };
    const base = play(1e9, 1e9);
    const last = base.z.findIndex((z) => z >= base.sim.lineZ);
    for (let t0 = 300; t0 + 300 < last; t0 += 300) {
      const w = play(t0, t0 + 300);
      const at = w.z[w.z.length - 1];
      const t = base.z.findIndex((z) => z >= at);
      const cost = t < 0 ? 0 : (t0 + 299 - t) / 60;
      costs.push(cost);
      if (cost < 0.25 && w.hits === 0) {
        free++;
        if (w.up > 150) air++;
      }
    }
  }
  console.log(`${hands ? 'hands' : 'before'}  free ${free} of ${costs.length} (${Math.round((100 * free) / costs.length)}%), ${air} of them mostly in the air; a lapse costs ${mid(costs).toFixed(2)} s; the mountain in ${SKILLS.map((k) => `${mid(times[k]).toFixed(0)} s at ${k}`).join(', ')}`);
}
