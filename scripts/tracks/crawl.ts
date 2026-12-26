// How long riders crawl (DECISIONS 535): seconds a race under 8 m/s on the way down, lying falls left out, and the longest spell,
// by skill, before and after the shove (sim/ghosttracks.ts SHOVE).
//   npx tsx scripts/tracks/crawl.ts [ids|all] [old|new|both]
import { runBot } from '../../src/bot/bot';
import { decodeLog } from '../../src/sim/input';
import { MOUNTAINS } from '../../src/sim/mountains';
import { applyLogEvent, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';

const ids = (process.argv[2] ?? 'all') === 'all' ? MOUNTAINS.map((m) => m.id) : process.argv[2].split(',');
const which = process.argv[3] ?? 'both';
const SEEDS = (process.env.SEEDS ?? '4242,77,1901').split(',').map(Number);
const SKILLS = [0.05, 0.15, 0.3, 0.45, 0.75];
const SLOW = 8;

for (const hands of which === 'both' ? [false, true] : [which === 'new']) {
  for (const skill of SKILLS) {
    let slow = 0;
    let races = 0;
    let hit = 0;
    let worst = 0;
    let time = 0;
    const at: Record<string, number> = {};
    for (const id of ids) for (const seed of SEEDS) {
      const m = MOUNTAINS.find((q) => q.id === id)!;
      const r = runBot(m.seed, { mood: 0, event: 0, seed: 7 }, { name: 'Lab', seed, skill, sled: 0 }, 24000, undefined, { window: true, core: 3, hands });
      const log = decodeLog(r.record.inputs);
      const sim = new Sim(simConfigOf(r.record));
      let spell = 0;
      let mine = 0;
      let long = 0;
      for (let t = 0; t < log.inputs.length; t++) {
        for (const e of log.events.get(t) ?? []) applyLogEvent(sim, e);
        sim.step(log.inputs[t]);
        const s = sim.s;
        if (s.finished || s.z < 200 || s.tumble > 0 || s.speed >= SLOW) {
          spell = 0;
          continue;
        }
        spell++;
        mine++;
        long = Math.max(long, spell);
        const k = `${id} ${Math.floor(s.z / 100) * 100}`;
        at[k] = (at[k] ?? 0) + 1 / 60;
      }
      races++;
      slow += mine / 60;
      if (long > 120) hit++;
      worst = Math.max(worst, long / 60);
      time += sim.s.finished ? sim.s.finishTick / 60 : 300;
    }
    const top = Object.entries(at).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(0)}s`).join(', ');
    console.log(`${hands ? 'new' : 'old'} skill ${skill}: ${(slow / races).toFixed(1)} s a race under ${SLOW} m/s, ${hit} of ${races} races with a spell over 2 s, worst ${worst.toFixed(1)} s, mean time ${(time / races).toFixed(0)} | ${top}`);
  }
}
