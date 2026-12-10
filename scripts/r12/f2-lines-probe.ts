// Round 12, f2 (notes/r12-f2.md): the window's bots on round 11's lamplit lines: lines met, lit and put out (and why),
// per mountain and skill, with the finish rate and time beside, so a line ridden is not a run lost. --off rides the
// window's bot with the line-riding taken out (its lampAim made to give none), for the before.
//   npx tsx scripts/r12/f2-lines-probe.ts [--seeds 8] [--off] [--mountains pinecrest,oldrun]
import { Bot } from '../../src/bot/bot';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '8');
const ONLY = opt('mountains', '');
if (argv.includes('--off')) (Bot.prototype as Any).lampAim = () => null;
const POOL = (1 << 24) - 1;
const SKILLS = [0.15, 0.45, 0.8];
const all = { met: 0, lit: 0, out: 0, lamps: 0, lines: 0, rides: 0 };
const outsAll: Record<string, number> = {};
for (const def of MOUNTAINS.filter((m) => !ONLY || ONLY.split(',').includes(m.id))) {
  const row: string[] = [];
  for (const skill of SKILLS) {
    const st = { met: 0, lit: 0, out: 0, lamps: 0, lines: 0, fin: 0, secs: 0 };
    const outs: Record<string, number> = {};
    for (let i = 0; i < SEEDS; i++) {
      const seed = 1234 + i * 37;
      const sim = new Sim({ seed: def.seed, chaos: { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true }) as Any;
      const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
      while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 600) {
        sim.step(bot.input());
        bot.observe();
      }
      const m = sim.mx.stats;
      st.met += m.met;
      st.lit += m.lit;
      st.out += m.out;
      st.lamps += m.lamps;
      st.lines += sim.mx.lines.length;
      for (const [k, v] of Object.entries(m.outs as Record<string, number>)) {
        outs[k] = (outs[k] ?? 0) + v;
        outsAll[k] = (outsAll[k] ?? 0) + v;
      }
      if (sim.finished) {
        st.fin++;
        st.secs += sim.s.finishTick / 60;
      }
    }
    all.met += st.met;
    all.lit += st.lit;
    all.out += st.out;
    all.lamps += st.lamps;
    all.lines += st.lines;
    all.rides += SEEDS;
    const why = Object.entries(outs).filter(([, v]) => v > 0).map(([k, v]) => `${k}${v}`).join(' ');
    row.push(`${skill}: lit ${st.lit}/${st.lines} met ${st.met} out ${st.out} [${why}] fin ${st.fin}/${SEEDS} ${(st.secs / Math.max(1, st.fin)).toFixed(1)}s`);
  }
  console.log(`${def.id.padEnd(11)} ${row.join(' | ')}`);
}
console.log(`all: lines lit ${all.lit} of ${all.lines} standing (${((100 * all.lit) / Math.max(1, all.lines)).toFixed(0)}%), met ${all.met}, out ${all.out} ${JSON.stringify(outsAll)}; ${((all.lit / all.rides)).toFixed(2)} lit a ride`);
