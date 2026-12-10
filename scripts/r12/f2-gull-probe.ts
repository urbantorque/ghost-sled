// Round 12, f2 (notes/r12-f2.md): how the bot rides Gullhaven's Lighthouse beam and the Sea Stacks, mark by mark: where the
// sled crossed each mark against where the mark was, and the bot's own aim then. Node only, a few rides: a light probe.
//   npx tsx scripts/r12/f2-gull-probe.ts [--seeds 4] [--skill 0.45] [--old]
import { Bot } from '../../src/bot/bot';
import { courseFor } from '../../src/sim/course';
import { gateX, rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '4');
const SKILL = +opt('skill', '0.45');
const OLD = argv.includes('--old');
const POOL = (1 << 24) - 1;
const def = MOUNTAINS.find((m) => m.id === 'gullhaven')!;
const course = courseFor(def.seed);
const tally: Record<string, { won: number; met: number; marks: number; hit: number }> = {};
for (let v = 0; v < 3; v++)
  for (let i = 0; i < SEEDS; i++) {
    const seed = 1234 + i * 37;
    const roll = rollForVariant(course, { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 } as Any, v);
    const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL, ...(OLD ? {} : { mech: { lines: true }, window: true }) }) as Any;
    const bot = new Bot(sim, { skill: SKILL, seed: (def.seed ^ Math.round(SKILL * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
    const line: string[] = [];
    while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 300) {
      const prevZ = sim.s.z;
      const prevX = sim.s.x;
      const mo = sim.mo;
      const active = mo.active;
      sim.step(bot.input());
      bot.observe();
      if (active < 0) continue;
      const p = sim.plays[active];
      if (p.verb !== 'beam' && p.verb !== 'stacks') continue;
      const s = sim.s;
      const marks = p.verb === 'beam' ? p.gates : p.targets;
      for (const g of marks) {
        if (!(g.z > prevZ && g.z <= s.z)) continue;
        const u = (g.z - prevZ) / Math.max(1e-6, s.z - prevZ);
        const x = prevX + (s.x - prevX) * u;
        const gx = p.verb === 'beam' ? gateX(g, sim.tick - mo.t0) : g.x;
        const dx = x - gx;
        const k = `${p.key}:${p.variantKey}`;
        const t = (tally[k] ??= { won: 0, met: 0, marks: 0, hit: 0 });
        t.marks++;
        if (Math.abs(dx) <= g.hw) t.hit++;
        line.push(`${p.verb === 'beam' ? 'B' : 'S'}${Math.round(g.z)} dx ${dx.toFixed(1)}/${g.hw} off ${(gx - course.safeX(g.z)).toFixed(1)} me ${(x - course.safeX(g.z)).toFixed(1)} v ${s.speed.toFixed(0)}${s.tumble ? ' T' : ''}`);
      }
      for (const e of sim.events) if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost')) {
        const k = `${p.key}:${p.variantKey}`;
        const t = (tally[k] ??= { won: 0, met: 0, marks: 0, hit: 0 });
        t.met++;
        if (e.phase === 'won') t.won++;
        line.push(`=> ${p.key} ${e.phase}`);
      }
    }
    console.log(`v${v} s${i}: ${line.join(' | ')}`);
  }
console.log(JSON.stringify(tally));
