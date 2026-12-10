// Round 12, f2 (notes/r12-f2.md, "Still kind, and room above cruise"): why the clumsy pilot's two Pinecrest rides
// (feel-lab.ts, seeds 1234 and 1456) end in a crash on the window and finish on round 11's rules. Each ride's end, its
// crash's cause, and the last events before it.
//   FEEL_WINDOW=1 npx tsx scripts/r12/f2-clumsy.ts   (the window)
//   npx tsx scripts/r12/f2-clumsy.ts                 (round 11's rules)
import { Sim } from '../../src/sim/sim';
import { MOUNTAINS } from '../../src/sim/mountains';
import { ride } from './feellib';

type Any = any;
const P = Sim.prototype as Any;
const step0 = P.step;
P.step = function (this: Any, inp: Any) {
  const r = step0.call(this, inp);
  const log: string[] = (this.__log ??= []);
  for (const e of this.events as Any[]) {
    if (e.type === 'combo' || e.type === 'score' || e.type === 'trick' || e.type === 'points') continue;
    const bits = Object.entries(e)
      .filter(([k, v]) => k !== 'type' && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'))
      .slice(0, 4)
      .map(([k, v]) => `${k}=${typeof v === 'number' ? Math.round(v * 10) / 10 : v}`)
      .join(',');
    log.push(`${(this.tick / 60).toFixed(1)}s ${Math.round(this.s.z)}m ${e.type}${bits ? '(' + bits + ')' : ''}`);
  }
  if (log.length > 40) log.splice(0, log.length - 40);
  return r;
};

const pine = MOUNTAINS.find((m) => m.id === 'pinecrest')!;
for (const seed of [1234, 1456]) {
  const out = ride('clumsy', pine, seed, {}) as Any;
  const s = out.sim.s;
  console.log(
    `seed ${seed} window ${process.env.FEEL_WINDOW === '1'}: finished ${out.finished} crashed ${s.crashed} cause ${s.crashCause} at ${(s.crashTick / 60).toFixed(1)} s, z ${Math.round(s.z)}, x ${(+s.x).toFixed(1)} (safe ${out.sim.course.safeX(s.z).toFixed(1)}), falls ${s.falls}, wards ${out.wards}, seconds ${out.seconds.toFixed(1)}`,
  );
  if (s.crashed) console.log('  ' + out.sim.__log.slice(-24).join('\n  '));
}
