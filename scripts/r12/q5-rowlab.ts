// Round 12, q5 (notes/r12-q5.md, items 2 and 3): the gate's row on the run's first and second gates, in the lab. Each
// mountain ridden from the start by a pattern of inputs (none, the qa session's keys, its taps, and the bot at three
// skills), the row reckoned each tick as archtags.ts reckons it (rowSpeed, the coast, rowDue, the reserve), and the
// Voice settled each tick as the game settles it. For each reckoning: the tick the row stands and the tick its gate is
// met (the row's lead), the speed and the air at its due, and, with a pill (rank 35, its 150 ms settle) asked from
// every 0.1 s of the ride to the gate, the shortest lead any pill leaves it.
//
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/q5-rowlab.ts [--gate 0|1] [--json out.json]
//        [--recks air] [--nopill] [--secs 30]
// `--recks air`: the critic's item 3 question, the flight's allowance (AIR_READY) at 4 (today), 6 and 7: each row's lead
// with no pill, the rows due in the air apart. `--nopill`: no pill asked (the leads only). `--secs`: how long a ride may
// run to its gate (the second gate needs about 60 to 100 s).
import { writeFileSync } from 'node:fs';
import { Bot } from '../../src/bot/bot';
import { RANK, rowDue, rowReserveDue, Voice, type Ask } from '../../src/game/voice';
import { AIR_READY, COAST_REACH_M, DASH_READY, ROW_EXTRA_MAX, rowSpeed } from '../../src/render/archtags';
import { MOUNTAINS } from '../../src/sim/mountains';
import { coastFrom, coastTable } from '../../src/sim/moments';
import { ACTION_BIT, packInput, SPIRIT_BIT } from '../../src/sim/input';
import { Sim, type SimConfig } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const GATE = +opt('gate', '0');
const POOL = (1 << 24) - 1;
const cfg = (seed: number): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true });

/** The qa session's keys (scripts/r12/qa-session.js ride): A or D held 380 ms, then Space held 900 ms every third
 *  step, else 300 ms of nothing. `lag` ms before the first step (the script's own start). */
function keysAt(ms: number, lag: number): number {
  let t = ms - lag;
  if (t < 0) return packInput(4, false, false);
  for (let i = 0; ; i++) {
    const steer = i % 2 ? 8 : 0;
    if (t < 380) return packInput(t < 100 ? (i % 2 ? 6 : 2) : steer, false, false);
    t -= 380;
    const hold = i % 3 === 1 ? 900 : 300;
    if (t < hold) return packInput(4, i % 3 === 1, false);
    t -= hold;
  }
}
/** Its taps: a drag left or right 480 ms, then the action held 900 ms every third step, else 300 ms. */
function tapsAt(ms: number, lag: number): number {
  let t = ms - lag;
  if (t < 0) return packInput(4, false, false);
  for (let i = 0; ; i++) {
    if (t < 480) return packInput(i % 2 ? 6 : 2, false, false);
    t -= 480;
    const hold = i % 3 === 1 ? 900 : 300;
    if (t < hold) return packInput(4, i % 3 === 1, false);
    t -= hold;
  }
}

/** A reckoning of the row: the speed it is reckoned at, and whether it is due or its reserve is. */
interface Reck {
  name: string;
  speed(sim: Any): number;
  reserveSpeed?(sim: Any): number;
  /** Once on for a gate, the reserve holds this many ticks past the last tick its reckoning asked for it (or to the due). */
  latch?: number;
}
/** The reserve's reckoning with a flight's headroom on the snow (what a take-off would add to the row's speed). */
const flightRoom = (sim: Any): number => rowSpeed(sim) + (sim.s.grounded && !(sim.s.tumble > 0) ? AIR_READY : 0);
/** The row's speed with a flight's allowance of `a` m/s for its landing (rowSpeed's, AIR_READY there): the same sum, the
 *  allowance only changed. A dash ready (8) is the larger at any allowance up to 8, and a pool and wake of 12 or more
 *  leave no room; Ember Step's cheaper dash in the air is read as on the snow (a lab's approximation). */
const airAs = (a: number) => (sim: Any): number => {
  const s = sim.s;
  if (s.grounded || s.tumble > 0) return rowSpeed(sim);
  const like = (o: Any): Any => ({ s: { ...s, grounded: true, tumble: 0, ...o }, mood: sim.mood, has: (id: number) => sim.has(id), hasPair: () => false, tick: sim.tick, perfectTick: sim.perfectTick });
  const was = rowSpeed(like({ lantern: 0 })) - s.speed;
  const withDash = rowSpeed(like({})) - s.speed;
  if (was >= ROW_EXTRA_MAX) return s.speed + was;
  return s.speed + Math.max(was, Math.min(was + (withDash > was ? Math.max(DASH_READY, a) : a), ROW_EXTRA_MAX));
};
const AIR_RECKS: Reck[] = [
  { name: 'air4', speed: airAs(AIR_READY) },
  { name: 'air6', speed: airAs(6) },
  { name: 'air7', speed: airAs(7) },
];
const RECKS: Reck[] = [
  { name: 'today', speed: (sim) => rowSpeed(sim) },
  { name: 'hold1.5', speed: (sim) => rowSpeed(sim), latch: 90 },
  { name: 'air', speed: (sim) => rowSpeed(sim), reserveSpeed: flightRoom },
  { name: 'air+hold1.5', speed: (sim) => rowSpeed(sim), reserveSpeed: flightRoom, latch: 90 },
  { name: 'air+latch', speed: (sim) => rowSpeed(sim), reserveSpeed: flightRoom, latch: 1e9 },
];

interface Track {
  v: Voice;
  pillFrom: number;
  standAt: number;
  dueAt: number;
  pillAt: number;
}

const ROW: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'a / b / c', hush: 'line' };
const PILL: Ask = { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: 'Ravi', settle: 150 };

interface Out {
  m: string;
  pilot: string;
  gz: number;
  gateT: number;
  recks: Record<string, { dueT: number; dueZ: number; dueV: number; dueAir: boolean; lead: number; minPill: number; minPillFrom: number; resT: number }>;
}

function ride(m: (typeof MOUNTAINS)[number], pilot: string, input: (sim: Any, ms: number) => number, bot?: (sim: Any) => Any): Out | null {
  const sim = new Sim(cfg(m.seed)) as Any;
  const g = sim.charmGates[GATE];
  // (A second gate's offers are drawn as the first is taken: its row's timing is read all the same.)
  if (!g || g.lane >= 0 || (GATE === 0 && !g.offers.some((o: number) => o >= 0))) return null;
  const b = bot ? bot(sim) : null;
  const table = coastTable(sim.course, g.z - COAST_REACH_M, g.z, true);
  const tracks: Record<string, Track[]> = {};
  const gateTicks = 60 * +opt('secs', '30');
  for (const r of RECKS) {
    tracks[r.name] = [];
    // (One Voice with no pill, then one with a pill asked from each 0.1 s.)
    for (let f = -1; f < (argv.includes('--nopill') ? 0 : gateTicks); f += f < 0 ? 1 : 6) {
      const v = new Voice();
      v.start(3);
      tracks[r.name].push({ v, pillFrom: f, standAt: -1, dueAt: -1, pillAt: -1 });
    }
  }
  const dueOf: Record<string, number> = {};
  const resOf: Record<string, number> = {};
  const resLast: Record<string, number> = {};
  const info: Record<string, { z: number; v: number; air: boolean }> = {};
  let gateT = -1;
  while (sim.tick < gateTicks && !sim.s.crashed) {
    const dz = g.z - sim.s.z;
    if (dz <= 0) {
      gateT = sim.tick;
      break;
    }
    const t = (sim.tick * 1000) / 60;
    for (const r of RECKS) {
      const sp = r.speed(sim);
      const secs = dz <= COAST_REACH_M ? coastFrom(table, sim.s.z, g.z, sp) : Infinity;
      const due = dueOf[r.name] !== undefined || rowDue(dz, sp, secs);
      if (due && dueOf[r.name] === undefined) {
        dueOf[r.name] = sim.tick;
        info[r.name] = { z: sim.s.z, v: sim.s.speed, air: !sim.s.grounded };
      }
      const rs = r.reserveSpeed ? r.reserveSpeed(sim) : sp;
      const rsecs = r.reserveSpeed ? (dz <= COAST_REACH_M ? coastFrom(table, sim.s.z, g.z, rs) : Infinity) : secs;
      const asked = rowReserveDue(dz, rs, rsecs);
      if (asked) resLast[r.name] = sim.tick;
      const reserve = !due && (asked || (r.latch !== undefined && resLast[r.name] !== undefined && sim.tick - resLast[r.name] <= r.latch));
      if (reserve && resOf[r.name] === undefined) resOf[r.name] = sim.tick;
      for (const tr of tracks[r.name]) {
        tr.v.frame(t);
        if (tr.pillFrom >= 0 && sim.tick >= tr.pillFrom && tr.v.state(PILL) && tr.pillAt < 0) tr.pillAt = sim.tick;
        if (reserve) tr.v.reserve(RANK.row);
        if (due && dz >= 3 && tr.v.state(ROW) && tr.standAt < 0) tr.standAt = sim.tick;
      }
    }
    sim.step(b ? b.input() & ~SPIRIT_BIT : input(sim, t));
    if (b) b.observe();
  }
  if (gateT < 0) return null;
  const out: Out = { m: m.id, pilot, gz: Math.round(g.z), gateT: gateT / 60, recks: {} };
  for (const r of RECKS) {
    const ts = tracks[r.name];
    const base = ts[0];
    let minPill = Infinity;
    let minPillFrom = -1;
    for (const tr of ts.slice(1)) {
      if (tr.standAt < 0) continue;
      const l = (gateT - tr.standAt) / 60;
      if (l < minPill) {
        minPill = l;
        minPillFrom = tr.pillFrom / 60;
      }
    }
    const d = info[r.name];
    out.recks[r.name] = { dueT: (dueOf[r.name] ?? -60) / 60, dueZ: d ? Math.round(d.z) : -1, dueV: d ? Math.round(d.v * 10) / 10 : -1, dueAir: d ? d.air : false, lead: base.standAt < 0 ? 0 : Math.round(((gateT - base.standAt) / 60) * 100) / 100, minPill: Math.round(minPill * 100) / 100, minPillFrom , resT: (resOf[r.name] ?? -60) / 60 };
  }
  return out;
}

const pilots: Array<[string, (sim: Any, ms: number) => number, ((sim: Any) => Any)?]> = [['none', () => packInput(4, false, false)]];
for (const lag of [0, 300, 600, 900]) pilots.push([`keys+${lag}`, (_s, ms) => keysAt(ms, lag)]);
for (const lag of [0, 400]) pilots.push([`taps+${lag}`, (_s, ms) => tapsAt(ms, lag)]);
pilots.push(['crouch', () => packInput(4, true, false)]);
for (const skill of [0.3, 0.6, 0.9]) pilots.push([`bot${skill}`, () => 0, (sim) => new Bot(sim, { skill, seed: 77, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any)]);

export function main(recks: Reck[] = RECKS): Out[] {
  if (recks !== RECKS) {
    RECKS.length = 0;
    RECKS.push(...recks);
  }
  const all: Out[] = [];
  for (const m of MOUNTAINS) {
    for (const [name, inp, bot] of pilots) {
      const o = ride(m, name, inp, bot);
      if (o) all.push(o);
    }
  }
  return all;
}

if (process.argv[1] && process.argv[1].endsWith('q5-rowlab.ts')) {
  const all = main(opt('recks', '') === 'air' ? AIR_RECKS : RECKS);
  for (const o of all) {
    const cells = Object.entries(o.recks).map(([k, r]) => `${k}: due ${r.dueT.toFixed(2)} s z ${r.dueZ} v ${r.dueV}${r.dueAir ? ' air' : ''} lead ${r.lead} pill-min ${r.minPill} (from ${r.minPillFrom.toFixed(1)}) res ${r.resT.toFixed(2)}`);
    console.log(`${o.m.padEnd(10)} ${o.pilot.padEnd(9)} gate ${o.gz} at ${o.gateT.toFixed(2)} s | ${cells.join(' | ')}`);
  }
  // (Each reckoning over every ride: the rows a pill can leave under 3 s, the shortest, the leads with no pill, and how
  // long the reserve holds before the row is due.)
  for (const name of Object.keys(all[0]?.recks ?? {})) {
    const rs = all.map((o) => o.recks[name]);
    const short = rs.filter((r) => r.minPill < 3).length;
    const hold = rs.filter((r) => r.resT >= 0 && r.dueT >= 0).map((r) => r.dueT - r.resT);
    const leads = rs.map((r) => r.lead).filter((l) => l > 0);
    const mean = (xs: number[]): number => (xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : NaN);
    console.log(`${name.padEnd(10)} rides ${rs.length}: a pill leaves under 3 s on ${short}, shortest ${Math.min(...rs.map((r) => r.minPill)).toFixed(2)} s; lead with no pill ${Math.min(...leads).toFixed(2)} to ${Math.max(...leads).toFixed(2)} s; the reserve holds ${Math.min(...hold).toFixed(2)} to ${Math.max(...hold).toFixed(2)} s, mean ${mean(hold).toFixed(2)} s`);
  }
  // (The critic's item 3: each allowance's leads, the rows due in the air apart from those on the snow.)
  if (opt('recks', '') === 'air') {
    for (const name of Object.keys(all[0]?.recks ?? {})) {
      const rs = all.map((o) => ({ o, r: o.recks[name] })).filter((x) => x.r.lead > 0);
      const air = rs.filter((x) => x.r.dueAir).map((x) => x.r.lead).sort((p, q) => p - q);
      const gnd = rs.filter((x) => !x.r.dueAir).map((x) => x.r.lead).sort((p, q) => p - q);
      const fmt = (xs: number[]): string => (xs.length ? `${xs.length} rows, ${xs[0].toFixed(2)} to ${xs[xs.length - 1].toFixed(2)} s, under 3 s ${xs.filter((l) => l < 3).length}, over 5 s ${xs.filter((l) => l > 5).length}` : 'none');
      console.log(`${name}: in the air ${fmt(air)} [${air.map((l) => l.toFixed(2)).join(' ')}]; on the snow ${fmt(gnd)}`);
    }
  }
  const j = opt('json', '');
  if (j) writeFileSync(j, JSON.stringify(all, null, 1));
}
void ACTION_BIT;
