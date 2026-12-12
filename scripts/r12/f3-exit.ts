// Round 12, f3 (notes/r12-f3.md, "The first gate's ground"): what a moved first gate does to the riders who ride
// through it. The gate lab (gateground.ts) reads a place's ground and throws on rides made with the gate at 110 m; here
// the same 96 rides (gateRides' configs) are ridden with the gate standing at the place, each bot riding for the arch
// it wants, and beside them the same rides with the gate at 110 m, as today. For each: the arch taken, the thrown share over the
// approach (the bots now ride for an arch), and every knock (a bump, a scrape, a ward, a fall, a crash) from the
// approach's top to 120 m past the arches, by the arch taken: whether an outer arch leaves a rider on something.
//
//   npx tsx scripts/r12/f3-exit.ts sakura:455,460 lanternfall:570,575 ...
import { Bot } from '../../src/bot/bot';
import { FIRST_GATE_Z } from '../../src/sim/charms';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { FLIGHT, GATE_SKILLS_2, PAST, RIDES, SKILLS, THROWN_VY, approachFor } from './gateground';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const places = FIRST_GATE_Z as Record<string, number>;
const KNOCKS = new Set(['bump', 'scrape', 'ward', 'fall', 'crash', 'tumble']);

interface Out {
  lane: number;
  /** The night and sled (RIDES' index). */
  ride: number;
  thrown: boolean;
  /** Where the throw left the snow and came down (or crashed). */
  throw: string;
  knocks: string[];
  speed: number;
}

function rideAll(seed: number, z: number, approach: number): Out[] {
  const out: Out[] = [];
  for (const salt of [0, 1])
    for (const [ri, r] of RIDES.entries())
      for (const skill of salt ? GATE_SKILLS_2 : SKILLS)
        for (let k = 0; k < 3; k++) {
          const roll = (0x1234 + k * 2654435761 + salt * 0x9e3779b9) >>> 0;
          const sim = new Sim({ seed, chaos: { mood: r.mood, event: 0, seed: roll }, sled: r.sled, charmPool: (1 << 24) - 1, mech: { lines: true }, window: true }) as Any;
          const bot = new Bot(sim, { skill, seed: (seed ^ Math.round(skill * 1000) ^ (k * 7919) ^ (salt * 104729)) >>> 0, sled: r.sled, name: 'Lab', style: 'racer', charmPool: (1 << 24) - 1 } as Any) as Any;
          const o: Out = { lane: -1, ride: ri, thrown: false, throw: '', knocks: [], speed: 0 };
          let from = -1;
          let t0 = 0;
          let vy0 = 0;
          const z0 = z - approach;
          const z1 = z + 120;
          while (!sim.s.crashed && !sim.finished && sim.s.z < z1 && sim.tick < 60 * 120) {
            sim.step(bot.input());
            bot.observe();
            const s = sim.s;
            if (s.z >= z0)
              for (const e of sim.events as Any[])
                if (KNOCKS.has(e.type) && (e.type !== 'tumble' || e.phase === 'start')) o.knocks.push(`${e.type}@${Math.round(s.z)}`);
            if (sim.s.crashed) {
              if (from >= 0 && s.z >= z0 && from <= z + PAST && !o.thrown) {
                o.thrown = true;
                o.throw = `${Math.round(from)}-crash@${Math.round(s.z)}`;
              }
              break;
            }
            if (!s.grounded && from < 0) {
              from = s.z;
              t0 = sim.tick;
              vy0 = s.vy;
            } else if (s.grounded && from >= 0) {
              if (sim.tick - t0 >= FLIGHT && vy0 < THROWN_VY && s.z >= z0 && from <= z + PAST && !o.thrown) {
                o.thrown = true;
                o.throw = `${Math.round(from)}-${Math.round(s.z)}`;
              }
              from = -1;
            }
            if (o.speed === 0 && s.z >= z) o.speed = s.speed;
          }
          o.lane = sim.charmGates[0].z === z ? sim.charmGates[0].lane : -1;
          out.push(o);
        }
  return out;
}

const args = process.argv.slice(2);
for (const a of args) {
  const [id, zs] = a.split(':');
  const m = MOUNTAINS.find((q) => q.id === id)!;
  for (const z of zs.split(',').map(Number)) {
    delete places[id];
    const none = rideAll(m.seed, z, 0);
    if (z === 110) {
      const approach = approachFor(Math.max(...none.map((o) => o.speed)));
      const today = rideAll(m.seed, z, approach);
      const t = today.filter((o) => o.thrown);
      console.log(`${id} today's 110 m (approach ${approach} m): thrown ${t.length}/96 (by night and sled ${RIDES.map((_, ri) => t.filter((o) => o.ride === ri).length).join('/')} of 24): ${t.map((o) => `${['L', 'M', 'R'][o.lane] ?? '?'}:${o.throw}`).join(' ')}`);
      continue;
    }
    const approach = approachFor(Math.max(...none.map((o) => o.speed)));
    const without = rideAll(m.seed, z, approach);
    places[id] = z;
    const withGate = rideAll(m.seed, z, approach);
    delete places[id];
    const sum = (rs: Out[]): string => {
      const byLane = [0, 1, 2].map((l) => rs.filter((o) => o.lane === l));
      const kn = (q: Out[]): number => q.filter((o) => o.knocks.length).length;
      const kinds: Record<string, number> = {};
      for (const o of rs) for (const k of o.knocks) kinds[k.split('@')[0]] = (kinds[k.split('@')[0]] ?? 0) + 1;
      const byRide = RIDES.map((_, ri) => rs.filter((o) => o.ride === ri && o.thrown).length).join('/');
      return `thrown ${rs.filter((o) => o.thrown).length}/${rs.length} (by night and sled ${byRide} of 24), knocked ${kn(rs)}/${rs.length} ${JSON.stringify(kinds)}${byLane.some((q) => q.length) ? `; by arch L/M/R: ${byLane.map((q) => `${kn(q)}/${q.length}`).join(' ')}` : ''}`;
    };
    console.log(`${id} ${z} m (approach ${approach} m, ${z - approach} to ${z + 120} m): the gate at 110 m: ${sum(without)} | the gate there: ${sum(withGate)}`);
    const where = withGate.flatMap((o) => o.knocks.map((k) => `${['L', 'M', 'R'][o.lane] ?? '?'}:${k}`));
    console.log(`   knocks with the gate: ${where.join(' ') || 'none'}`);
    console.log(`   throws with the gate: ${withGate.filter((o) => o.thrown).map((o) => `${['L', 'M', 'R'][o.lane] ?? '?'}:${o.throw}`).join(' ') || 'none'}`);
    console.log(`   throws with the gate at 110 m: ${without.filter((o) => o.thrown).map((o) => o.throw).join(' ') || 'none'}`);
    console.log(`   knocks with the gate at 110 m: ${without.flatMap((o) => o.knocks).join(' ') || 'none'}`);
  }
}
