// Round 12, f2 (notes/r12-f2.md, the critics' n1 and n3): the ground under a charm gate. A gate's three arches stand
// across the safe line at its z (charms.ts LANE_W, render/charmgates.ts ARCH_HALF); this reads what the course lays
// over a gate's approach within the arches' span, so a gate the window moves onto ordinary course can be held to the
// ground the course's own gates get (tests/charmgates.test.ts, courseparts.ts's thresholds).
//
//   npx tsx scripts/r12/gateground.ts            every place from 150 to 1,000 m on the six, the clear ones marked
//   npx tsx scripts/r12/gateground.ts --at       the six's first gates from run 2 only, with what fails there
//   npx tsx scripts/r12/gateground.ts --air      and, at each clear place, the share of the bot's rides (skills 0.3 to
//                                                0.8, under the window from run 2) the ground threw into a flight of
//                                                0.75 s or more (a lip, a crest, a slope falling away: no pop), and in
//                                                any leap of 1.5 s (a pop's too), within 10 m above it and 5 m past it:
//                                                a gate crossed in a throw is no choice
//
// tests/r12gates.test.ts imports groundAt.

import { Bot } from '../../src/bot/bot';
import { FIRST_GATE_Z, LANE_W, START_GATE_Z } from '../../src/sim/charms';
import { CHUNK_LEN, type Course, courseFor } from '../../src/sim/course';
import { gulliesOf, gullySpan } from '../../src/sim/gullhaven';
import { MOUNTAINS } from '../../src/sim/mountains';
import { momentPlays, planLegends } from '../../src/sim/moments';
import { Sim } from '../../src/sim/sim';

/** The six named mountains the window could move a first gate on (Gablefall and the Old Run open on a set piece). */
export const SIX = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'gullhaven'];
/** An arch's half-width (render/charmgates.ts ARCH_HALF, copied: the sim does not import the render). */
export const ARCH_HALF = 1.75;
/** The arches' span either side of the safe line: the outer arches' far posts. */
export const SPAN = LANE_W + ARCH_HALF;
/** How far above a gate its ground is read, and how far past: two seconds at a cruise of 30 m/s to choose a lane, and
 *  the arches' own depth past the line. */
export const APPROACH = 60;
export const PAST = 15;
/** How near a set piece or a legend may come (charmgates.test.ts's rule). */
export const PIECE_GAP = 30;

/** What fails under a gate at gz on course c: nothing, on fair ground. */
export function groundAt(c: Course, gz: number, approach = APPROACH, past = PAST): string[] {
  const bad: string[] = [];
  const z0 = gz - approach;
  const z1 = gz + past;
  // Wide enough for three arches as a threshold is (courseparts.ts), every arch inside the corridor with a metre to
  // spare, and the arches' lanes on the ground: no ice.
  for (let z = Math.max(2, z0); z <= z1; z += 2) {
    const hw = c.halfWidth(z);
    const sx = c.safeX(z);
    const cx = c.centerX(z);
    if (hw < c.layout.thresholdHW - 0.5) {
      bad.push(`narrow ${hw.toFixed(1)} at ${z}`);
      break;
    }
    if (Math.abs(sx - LANE_W - cx) > hw - 1 || Math.abs(sx + LANE_W - cx) > hw - 1) {
      bad.push(`arch outside at ${z}`);
      break;
    }
  }
  for (let z = Math.max(2, z0); z <= z1; z += 2) {
    const sx = c.safeX(z);
    if ([-LANE_W, 0, LANE_W].some((dx) => c.surface(sx + dx, z).ice)) {
      bad.push(`ice at ${z}`);
      break;
    }
  }
  for (let i = Math.floor(Math.max(0, z0) / CHUNK_LEN); i <= Math.floor(z1 / CHUNK_LEN); i++) {
    const ch = c.chunk(i);
    for (const o of ch.obstacles) {
      if (Math.max(o.z, o.z2) + o.r < z0 || Math.min(o.z, o.z2) - o.r > z1) continue;
      if (Math.abs(o.x - c.safeX(o.z)) < SPAN + o.r) bad.push(`${o.kind} at ${o.z.toFixed(0)} (${(o.x - c.safeX(o.z)).toFixed(1)} m off the line)`);
    }
    const zn = ch.zones;
    for (const r of zn.ramps) if (r.z + r.len >= z0 && r.z <= z1) bad.push(`kicker at ${r.z.toFixed(0)}`);
    for (const m of zn.moguls) if (m.z1 >= z0 && m.z0 <= z1) bad.push(`moguls ${m.z0.toFixed(0)} to ${m.z1.toFixed(0)}`);
    for (const v of zn.vents) if (v.z >= z0 && v.z <= z1) bad.push(`vent at ${v.z.toFixed(0)}`);
    for (const r of zn.rails) if (r.z1 >= z0 && r.z0 <= z1) bad.push(`rail ${r.z0.toFixed(0)} to ${r.z1.toFixed(0)}`);
    // (A ledge, a cliff's lip, a leap's drop: its fall and the landing below it, as far again as its run-out.)
    for (const d of zn.drops) if (d.z + d.len + d.rec >= z0 && d.z <= z1) bad.push(`drop at ${d.z.toFixed(0)} (${d.depth.toFixed(0)} m)`);
  }
  for (const g of c.kit?.id === 'gullhaven' ? gulliesOf(c) : []) {
    const sp = gullySpan(g);
    if (sp.z1 >= z0 && sp.z0 <= z1) bad.push(`gully ${sp.z0.toFixed(0)} to ${sp.z1.toFixed(0)}`);
  }
  for (const p of momentPlays(c)) if (p.z1 + PIECE_GAP > z0 && p.z0 - PIECE_GAP < z1) bad.push(`set piece ${p.key} ${p.z0.toFixed(0)}`);
  for (const l of planLegends(c)) if (l && l.z1 + PIECE_GAP > z0 && l.z0 - PIECE_GAP < z1) bad.push(`legend ${l.key}`);
  return bad;
}

/** A flight this long (ticks) or longer is more than a hop over a bump: 0.75 s. */
export const FLIGHT = 45;
/** A flight this long (ticks) or longer is a leap: 1.5 s. */
export const LEAP = 90;
/** A flight that left the snow rising slower than this (m/s up) was not popped: the ground threw the sled (a lip, a crest,
 *  a slope falling away faster than the sled). A pop leaves at 3 to 5.6. */
export const THROWN_VY = 2;
/** The bot's rides (skills 0.3 to 0.8, three rolls each, under the window from run 2) to `to`: for each ride and each
 *  metre, the longest flight (ticks) that crossed it, 0 on the ground; in `all` every flight, in `thrown` only those the
 *  ground made (THROWN_VY). A rider chooses a pop over a gate; a throw is no choice. */
export function airOf(seed: number, to = 1100): { all: Int16Array[]; thrown: Int16Array[] } {
  const all: Int16Array[] = [];
  const thrown: Int16Array[] = [];
  for (const skill of [0.3, 0.45, 0.6, 0.8])
    for (let k = 0; k < 3; k++) {
      const sim = new Sim({ seed, chaos: { mood: 0, event: 0, seed: (0x1234 + k * 2654435761) >>> 0 }, sled: 0, charmPool: (1 << 24) - 1, mech: { lines: true }, window: true });
      const bot = new Bot(sim, { skill, seed: (seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: (1 << 24) - 1 });
      const flown = new Int16Array(to + 1);
      const threw = new Int16Array(to + 1);
      let from = -1;
      let t0 = 0;
      let vy0 = 0;
      const land = (z1: number): void => {
        const t = sim.tick - t0;
        if (from >= 0)
          for (let z = Math.max(0, from); z <= Math.min(to, z1); z++) {
            flown[z] = Math.max(flown[z], t);
            if (vy0 < THROWN_VY) threw[z] = Math.max(threw[z], t);
          }
        from = -1;
      };
      while (!sim.s.crashed && !sim.finished && sim.s.z < to && sim.tick < 60 * 120) {
        sim.step(bot.input());
        bot.observe();
        const z = Math.floor(sim.s.z);
        if (!sim.s.grounded && from < 0) {
          from = z;
          t0 = sim.tick;
          vy0 = sim.s.vy;
        } else if (sim.s.grounded && from >= 0) land(z);
      }
      land(Math.floor(sim.s.z));
      all.push(flown);
      thrown.push(threw);
    }
  return { all, thrown };
}

/** The share of the rides whose longest flight within 10 m above z and 5 m past it was `min` ticks or more. */
export function flightShare(rides: Int16Array[], z: number, min: number): number {
  let n = 0;
  for (const f of rides) {
    let worst = 0;
    for (let q = Math.max(0, z - 10); q <= Math.min(f.length - 1, z + 5); q++) worst = Math.max(worst, f[q]);
    if (worst >= min) n++;
  }
  return n / rides.length;
}

const main = (): void => {
  const at = process.argv.includes('--at');
  const withAir = process.argv.includes('--air');
  for (const id of SIX) {
    const gz = FIRST_GATE_Z[id] ?? START_GATE_Z;
    const m = MOUNTAINS.find((q) => q.id === id)!;
    const c = courseFor(m.seed);
    if (at) {
      console.log(`${id} ${gz} m: ${groundAt(c, gz).join('; ') || 'clear'}`);
      continue;
    }
    const clear: number[] = [];
    for (let z = 150; z <= 1000; z += 5) if (groundAt(c, z).length === 0) clear.push(z);
    if (withAir) {
      const { all, thrown } = airOf(m.seed);
      const pc = (r: Int16Array[], z: number, min: number): string => (flightShare(r, z, min) * 100).toFixed(0);
      console.log(`${id} clear places, the share of rides the ground threw 0.75 s or more / in any leap of 1.5 s near each: ${clear.map((z) => `${z} ${pc(thrown, z, FLIGHT)}/${pc(all, z, LEAP)}%`).join(', ')}`);
      console.log(`   at ${gz}: ${pc(thrown, gz, FLIGHT)}% thrown, ${pc(all, gz, LEAP)}% in any leap`);
    }
    // Runs of clear places, as from-to.
    const runs: string[] = [];
    for (let i = 0; i < clear.length; i++) {
      let j = i;
      while (j + 1 < clear.length && clear[j + 1] === clear[j] + 5) j++;
      runs.push(i === j ? `${clear[i]}` : `${clear[i]}-${clear[j]}`);
      i = j;
    }
    console.log(`${id} (now ${gz} m): clear at ${runs.join(', ') || 'nowhere'}`);
    console.log(`   at ${gz}: ${groundAt(c, gz).join('; ') || 'clear'}`);
  }
};

if (process.argv[1] && /gateground\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) main();
