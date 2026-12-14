// Round 12, the m1 lane (the wave B addendum, sim only): why the game's bot at 0.45 wins Lanternfall's Lamp Road 23% of
// the time with the first gate at 110 m and 13% with it at 575 m (f3's odds-final.json against odds-lab-lf.json). The
// rides are s0-odds.ts's for the bot (the same seeds, rolls, variants, window and lines; --window), watched more
// closely: where the first gate was taken and what it gave, what the rider holds and how fast it goes when the Lamp
// Road's card comes up and when the piece starts, and for each dark lamp whether it was lit, passed out of reach (and
// by how far), or passed while cold (a bump, a ward, a scrape or a fall in the half second before). Changes nothing in
// src: the gate's place is written over FIRST_GATE_Z for the lab alone, as s0-odds.ts --gate does.
//   npx tsx scripts/r12/m1-lamproad.ts [--gates 110,575] [--seeds 40] [--nocharm] [--out <file.json>]
// --nocharm offers nothing at the first gate (its offers set to none before the first step), so a rider passes it with
// no charm: whether the gate's charm, or only its place, moves the Lamp Road.
import { writeFileSync } from 'node:fs';
import { Bot } from '../../src/bot/bot';
import { CHARMS, FIRST_GATE_Z } from '../../src/sim/charms';
import { courseFor } from '../../src/sim/course';
import { KINDLE_REACH, rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const GATES = opt('gates', '110,575').split(',').map(Number);
const SEEDS = +opt('seeds', '40');
const NOCHARM = argv.includes('--nocharm');
const OUT = opt('out', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m1/lamproad/trace.json');
const POOL = (1 << 24) - 1;
const MAX = 900 * 60;
const def = MOUNTAINS.find((m) => m.id === 'lanternfall')!;
const course = courseFor(def.seed);
const seedOf = (i: number): number => 1234 + i * 37;
const rollOf = (seed: number): Any => ({ mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 });
const key = (id: number): string => (id >= 0 ? (CHARMS[id]?.key ?? String(id)) : '-');

interface LampRec { i: number; side: number; z: number; lit: boolean; dx: number | null; cold: boolean; tumble: boolean; v: number }
function ride(gate: number, i: number, v: number): Any {
  (FIRST_GATE_Z as Record<string, number>).lanternfall = gate;
  const seed = seedOf(i);
  const roll = rollForVariant(course, rollOf(seed), v);
  const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL, mech: { lines: true }, window: true }) as Any;
  if (NOCHARM && sim.charmGates.length) sim.charmGates[0].offers = [-1, -1, -1];
  const skill = 0.45;
  const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
  const pi = sim.plays.findIndex((p: Any) => p.key === 'lamproad');
  const p = sim.plays[pi];
  const out: Any = { gate, i, seed, v, variant: p ? p.variantKey : null, gate1: null, card: null, start: null, lamps: [] as LampRec[], end: null };
  if (!p) return out;
  const dark = p.lamps.map((l: Any, k: number) => ({ k, l })).filter((o: Any) => o.l.dark);
  let prevZ = sim.s.z;
  let coldUntil = -1;
  let cardSeen = false;
  let seen = 0;
  let mask = 0;
  let aux = 0;
  while (!sim.s.crashed && !sim.finished && sim.tick < MAX) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    const g0 = sim.charmGates[0];
    if (!out.gate1 && g0 && g0.lane >= 0) out.gate1 = { lane: g0.lane, pick: key(g0.pick), offers: g0.offers.map(key), tick: sim.tick, z: Math.round(g0.z), v: Math.round(s.speed * 10) / 10 };
    // (The card: the marquee's rule, z0 less 2.2 s of speed, at least 20 m.)
    if (!cardSeen && s.z >= p.z0 - Math.max(20, s.speed * 2.2)) {
      cardSeen = true;
      out.card = { tick: sim.tick, z: Math.round(s.z), v: Math.round(s.speed * 10) / 10, lantern: Math.round(s.lantern), charms: sim.charms.map(key), x: Math.round((s.x - course.safeX(s.z)) * 10) / 10 };
    }
    for (const e of sim.events) {
      if (e.type === 'moment' && e.index === pi && e.phase === 'start') out.start = { tick: sim.tick, z: Math.round(s.z), v: Math.round(s.speed * 10) / 10, lantern: Math.round(s.lantern) };
      if (e.type === 'moment' && e.index === pi && (e.phase === 'won' || e.phase === 'lost')) out.end = { outcome: e.phase, n: e.n, of: e.of, need: p.need, each: p.each, tick: sim.tick, z: Math.round(s.z) };
      if (sim.mo.active === pi && (e.type === 'bump' || e.type === 'ward' || e.type === 'scrape' || (e.type === 'tumble' && e.phase === 'start'))) coldUntil = sim.tick + 30;
    }
    // Each dark lamp as the sled passes its z: lit or not, how far across.
    while (seen < dark.length && dark[seen].l.z <= s.z) {
      const { k, l } = dark[seen];
      out.lamps.push({ i: k, side: l.side, z: Math.round(l.z), lit: false, dx: l.z > prevZ - 5 ? Math.round((l.x - s.x) * 100) / 100 : null, cold: sim.tick <= coldUntil, tumble: s.tumble > 0, v: Math.round(s.speed * 10) / 10 });
      seen++;
    }
    if (sim.mo.active === pi) {
      mask = sim.mo.mask;
      aux = sim.mo.aux;
    }
    prevZ = s.z;
    if (out.end && seen >= dark.length) break;
  }
  // (Lit, from the piece's own mask as it last stood while running; the lamp that decided a win is lit on its last
  // tick and is counted from the event's n when the mask is one short.)
  for (const r of out.lamps) r.lit = !!(mask & (1 << r.i));
  out.mask = mask;
  out.aux = aux;
  out.reach = KINDLE_REACH;
  return out;
}

const t0 = performance.now();
const rides: Any[] = [];
for (const gate of GATES) {
  const tg = performance.now();
  for (let v = 0; v < 3; v++) for (let i = 0; i < SEEDS; i++) rides.push(ride(gate, i, v));
  const mine = rides.filter((r) => r.gate === gate);
  const won = mine.filter((r) => r.end && r.end.outcome === 'won').length;
  console.log(`gate ${gate}${NOCHARM ? ' (no charm at the first gate)' : ''}: the Lamp Road won ${won} of ${mine.length} (${Math.round((100 * won) / mine.length)}%) in ${((performance.now() - tg) / 1000).toFixed(1)} s`);
}
writeFileSync(OUT, JSON.stringify({ gates: GATES, seeds: SEEDS, nocharm: NOCHARM, rides }));
console.log(`wrote ${OUT} (${rides.length} rides, ${((performance.now() - t0) / 1000).toFixed(1)} s)`);
