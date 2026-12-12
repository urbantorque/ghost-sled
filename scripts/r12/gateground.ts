// Round 12, f2 (notes/r12-f2.md, the critics' n1 and n3, and the recheck's n1, n3, n17 and n33): the ground under a
// charm gate. A gate's three arches stand across the safe line at its z (charms.ts LANE_W, render/charmgates.ts
// ARCH_HALF); this reads what the course lays over a gate's approach within the arches' span, and how the bots ride it,
// so a gate the window moves onto ordinary course can be held to fair ground: two seconds of it above the arches, at
// the speed riders meet the place, with no throw anywhere in them.
//
//   npx tsx scripts/r12/gateground.ts            every place from 150 to 1,000 m on the six: the approach (two seconds
//                                                at the fastest ride's speed there), what stands on it, and the rides
//                                                the ground threw anywhere over it; the places that pass, marked
//   npx tsx scripts/r12/gateground.ts --at       the six's first gates from run 2 only, with what fails there
//
// The rides (gateRides): the bot at skills 0.3 to 0.8, three rolls each, under the window from run 2, on four
// conditions: plain on the Pine Flyer, Comet Night (gravity 0.62: the longest throws), the Comet Bob (the fastest sled:
// drag 0.94) and both; and as many again on other rolls with other bots, the best at 0.9. 96 rides a mountain.
// tests/r12gates.test.ts imports groundAt, gateRides, approachFor and the constants.

import { Bot } from '../../src/bot/bot';
import { Mood } from '../../src/sim/chaos';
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
/** A rider's time to choose a lane above a gate (DECISIONS 454 item 3: by time, not distance). */
export const APPROACH_S = 2;
/** The least approach read, whatever the speed: two seconds at a cruise of 30 m/s. */
export const APPROACH = 60;
/** How far past the gate line its ground is read: the arches' own depth. */
export const PAST = 15;
/** How near a set piece or a legend may come (charmgates.test.ts's rule). */
export const PIECE_GAP = 30;

/** The approach to a place riders meet at `speed` m/s at the most: two seconds of it, never under APPROACH. */
export function approachFor(speed: number): number {
  return Math.max(APPROACH, Math.ceil(APPROACH_S * speed));
}

/** What fails under a gate at gz on course c, read from `approach` metres above it: nothing, on fair ground. */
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
      // (A log is a capsule from (x, z) to (x2, z2), and either end may be the near one: its whole span is read, the
      // nearest of nine points along it. A tree or a rock has x2, z2 equal to x, z.)
      let off = Infinity;
      for (let k = 0; k <= 8; k++) {
        const x = o.x + ((o.x2 - o.x) * k) / 8;
        const z = o.z + ((o.z2 - o.z) * k) / 8;
        const d = x - c.safeX(z);
        if (Math.abs(d) < Math.abs(off)) off = d;
      }
      if (Math.abs(off) < SPAN + o.r) bad.push(`${o.kind} at ${o.z.toFixed(0)} (${off.toFixed(1)} m off the line)`);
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

/** What a check rides: a mood (0 plain) and a sled. */
export interface Ride {
  name: string;
  mood: Mood;
  sled: number;
}
/** Plain on the Pine Flyer; Comet Night, whose gravity throws longest; the Comet Bob, the fastest sled (drag 0.94);
 *  and both at once. */
export const RIDES: readonly Ride[] = [
  { name: 'plain', mood: Mood.None, sled: 0 },
  { name: 'Comet Night', mood: Mood.Comet, sled: 0 },
  { name: 'Comet Bob', mood: Mood.None, sled: 3 },
  { name: 'Comet Night on the Comet Bob', mood: Mood.Comet, sled: 3 },
];
/** The bot's skills a check rides, three rolls each. */
export const SKILLS = [0.3, 0.45, 0.6, 0.8];

/** One ride to `to`, per metre: the longest flight (ticks) that crossed it in `all`, and in `thrown` the longest the
 *  ground made (THROWN_VY); a ride that crashed out of a flight has that flight counted thrown and at least FLIGHT
 *  long, however it left the snow. `speed` is the ride's speed as it reached each metre (0 short of it). */
export interface Flown {
  all: Int16Array;
  thrown: Int16Array;
  speed: Float32Array;
  /** (Round 12, f3: the tick the ride first reached each metre, -1 short of it: a place's time from the start.) */
  tick: Int32Array;
  /** How far the ride came, and whether it crashed there. */
  reach: number;
  crashed: boolean;
}

/** The bot's rides (`skills`, three rolls each, under the window from run 2, on each of `rides`) to `to`; `salt`
 *  other than 0 rolls other rolls and other bots (tests/r12gates.test.ts rides salt 1, the scan salt 0). */
export function airOf(seed: number, to = 1100, opts: { rides?: readonly Ride[]; skills?: readonly number[]; salt?: number } = {}): Flown[] {
  const { rides = RIDES, skills = SKILLS, salt = 0 } = opts;
  const out: Flown[] = [];
  for (const r of rides)
    for (const skill of skills)
      for (let k = 0; k < 3; k++) {
        const roll = (0x1234 + k * 2654435761 + salt * 0x9e3779b9) >>> 0;
        const sim = new Sim({ seed, chaos: { mood: r.mood, event: 0, seed: roll }, sled: r.sled, charmPool: (1 << 24) - 1, mech: { lines: true }, window: true });
        const bot = new Bot(sim, { skill, seed: (seed ^ Math.round(skill * 1000) ^ (k * 7919) ^ (salt * 104729)) >>> 0, sled: r.sled, name: 'Lab', style: 'racer', charmPool: (1 << 24) - 1 });
        const f: Flown = { all: new Int16Array(to + 1), thrown: new Int16Array(to + 1), speed: new Float32Array(to + 1), tick: new Int32Array(to + 1).fill(-1), reach: 0, crashed: false };
        let from = -1;
        let t0 = 0;
        let vy0 = 0;
        let seen = -1;
        const land = (z1: number, crashed: boolean): void => {
          const t = sim.tick - t0;
          if (from >= 0)
            for (let z = Math.max(0, from); z <= Math.min(to, z1); z++) {
              f.all[z] = Math.max(f.all[z], t);
              if (crashed) f.thrown[z] = Math.max(f.thrown[z], t, FLIGHT);
              else if (vy0 < THROWN_VY) f.thrown[z] = Math.max(f.thrown[z], t);
            }
          from = -1;
        };
        while (!sim.s.crashed && !sim.finished && sim.s.z < to && sim.tick < 60 * 120) {
          sim.step(bot.input());
          bot.observe();
          const z = Math.floor(sim.s.z);
          for (let q = Math.max(0, seen + 1); q <= Math.min(to, z); q++) {
            f.speed[q] = sim.s.speed;
            f.tick[q] = sim.tick;
          }
          seen = Math.max(seen, z);
          // (A crash on landing reads grounded on its tick: the flight it ended is the crash's.)
          if (sim.s.crashed) break;
          if (!sim.s.grounded && from < 0) {
            from = z;
            t0 = sim.tick;
            vy0 = sim.s.vy;
          } else if (sim.s.grounded && from >= 0) land(z, false);
        }
        f.reach = Math.floor(sim.s.z);
        f.crashed = sim.s.crashed;
        land(Math.min(to, f.reach), sim.s.crashed);
        out.push(f);
      }
  return out;
}

/** A check's rides to `to`: SKILLS on each of RIDES, three rolls each (salt 0), and as many again on other rolls with
 *  other bots, the best at 0.9 (salt 1): 96. The scan and tests/r12gates.test.ts ride the same. */
export const GATE_SKILLS_2 = [0.3, 0.45, 0.6, 0.9];
export function gateRides(seed: number, to = 1100): Flown[] {
  return [...airOf(seed, to), ...airOf(seed, to, { salt: 1, skills: GATE_SKILLS_2 })];
}

/** The fastest any ride came to z, m/s. */
export function speedAt(rides: readonly Flown[], z: number): number {
  let v = 0;
  for (const f of rides) if (z < f.speed.length) v = Math.max(v, f.speed[z]);
  return v;
}

/** The share of the rides with a flight of `min` ticks or more (thrown ones only, by default) anywhere over z0 to z1,
 *  of those that came as far as z0 (a ride that crashed above it says nothing of the place). */
export function flightShare(rides: readonly Flown[], z0: number, z1: number, min: number, thrown = true): number {
  let n = 0;
  let of = 0;
  for (const f of rides) {
    if (f.reach < z0) continue;
    of++;
    const a = thrown ? f.thrown : f.all;
    let worst = 0;
    for (let q = Math.max(0, z0); q <= Math.min(a.length - 1, z1); q++) worst = Math.max(worst, a[q]);
    if (worst >= min) n++;
  }
  return of ? n / of : 0;
}

/** A place read for a gate: its approach, what stands there, and the share of rides thrown over that ground. */
export interface Place {
  z: number;
  speed: number;
  approach: number;
  ground: string[];
  thrown: number;
  leap: number;
  /** Rides that never came to its approach (they crashed above it). */
  short: number;
}

export function placeAt(c: Course, rides: readonly Flown[], z: number): Place {
  const speed = speedAt(rides, z);
  const approach = approachFor(speed);
  return {
    z,
    speed,
    approach,
    ground: groundAt(c, z, approach),
    thrown: flightShare(rides, z - approach, z + PAST, FLIGHT),
    leap: flightShare(rides, z - approach, z + PAST, LEAP, false),
    short: rides.filter((f) => f.reach < z - approach).length,
  };
}

const main = (): void => {
  const at = process.argv.includes('--at');
  for (const id of SIX) {
    const gz = FIRST_GATE_Z[id] ?? START_GATE_Z;
    const m = MOUNTAINS.find((q) => q.id === id)!;
    const c = courseFor(m.seed);
    const rides = gateRides(m.seed);
    const first = Math.min(...momentPlays(c).map((p) => p.z0));
    const pc = (x: number): string => (x * 100).toFixed(0);
    // (The thrown share on each of RIDES alone: each salt's rides are laid out ride by ride, the skills by three rolls.)
    const half = rides.length / 2;
    const per = half / RIDES.length;
    const each = (z: number): string =>
      RIDES.map((r, i) => {
        const sub = [...rides.slice(i * per, (i + 1) * per), ...rides.slice(half + i * per, half + (i + 1) * per)];
        const q = placeAt(c, sub, z);
        return `${r.name} ${pc(q.thrown)}`;
      }).join(', ');
    const say = (p: Place): string =>
      `${p.z} m: ${p.speed.toFixed(0)} m/s, approach ${p.approach} m; ${p.ground.join('; ') || 'clear'}; thrown ${pc(p.thrown)}% (${each(p.z)}), in any leap ${pc(p.leap)}%${p.short ? `, ${p.short} short of it` : ''}`;
    console.log(`${id}: the first set piece at ${first.toFixed(0)} m; ${rides.filter((f) => f.crashed).length} of ${rides.length} rides crashed by 1,100 m`);
    console.log(`   at ${say(placeAt(c, rides, gz))}`);
    if (gz !== START_GATE_Z) console.log(`   and at ${say(placeAt(c, rides, START_GATE_Z))}`);
    if (at) continue;
    const pass: number[] = [];
    const nearly: string[] = [];
    for (let z = 150; z <= 1000; z += 5) {
      const p = placeAt(c, rides, z);
      if (p.ground.length === 0 && p.thrown === 0 && p.short * 4 <= rides.length) pass.push(z);
      else if (p.ground.length === 0) nearly.push(`${z} ${pc(p.thrown)}%${p.short ? ` (${p.short} short)` : ''}`);
    }
    const runs: string[] = [];
    for (let i = 0; i < pass.length; i++) {
      let j = i;
      while (j + 1 < pass.length && pass[j + 1] === pass[j] + 5) j++;
      runs.push(i === j ? `${pass[i]}` : `${pass[i]}-${pass[j]}`);
      i = j;
    }
    console.log(`   passes at ${runs.join(', ') || 'nowhere'}`);
    console.log(`   clear ground but thrown: ${nearly.join(', ') || 'none'}`);
    for (const z of pass) console.log(`   ${say(placeAt(c, rides, z))}`);
    for (const z of [150, 450, 455, 460]) if (!pass.includes(z) && groundAt(c, z, placeAt(c, rides, z).approach).length === 0) console.log(`   ${say(placeAt(c, rides, z))}`);
  }
};

if (process.argv[1] && /gateground\.ts$/.test(process.argv[1].replace(/\\/g, '/'))) main();
