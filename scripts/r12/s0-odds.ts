// Round 12, milestone 0, the s0 lane (notes/r12-s0.md): every set piece's odds, by pilot and variant, on the real sim
// with no browser. Each mountain is ridden once a variant (moments.ts rollForVariant: every piece on that variant, modulo
// its own count), by the lab's pilots and the game's bot, the same seeds for each, and each ride is watched (s0-lib.ts)
// for every set piece met: won or lost, and how close. Node only; nothing in the game imports it.
// A lab sweep: run it in the heavy slot, one process.
//   npx tsx scripts/r12/s0-odds.ts [--seeds 30] [--pilots novice,mid,expert,first,bot15,bot45,bot80]
//        [--mountains pinecrest,ember] [--tune <name>[,<name>]] [--out <file.json>] [--window [--lines off]]
//        [--gate <mountain>:<z>[,...]] [--lane 0|1|2]
// (Round 12, f2: --window rides round 12's window, the record's bit 30 with round 11's rules (bit 28) and the lamplit
// lines (bit 29) on every ride: S1's odds, the window's bot and every other change inside it, and the first gate where
// charms.ts FIRST_GATE_Z puts it from run 2. Without it, round 10's rules: no mech at all. In this lab that rides as
// round 11's game rides runs 2 to 5 without the window (no lines; the ghosts' gift needs a token, and the lab passes
// none), not as the shipped game's run 6 on, which has the lines. --lines off rides the window without the lines.
// --gate moves a mountain's first gate for the lab alone, by writing over FIRST_GATE_Z before the first ride, so the
// gate's part in a piece's odds can be told from the window's other changes; 110 is where run 1 and old rules have it.
// --lane sends the lab pilots (first, mid, expert) through every charm gate's one arch, 1 the middle on the line, in
// place of their own choice: whether a gate costs a piece by the arch it sends a rider through.)
//
// The pilots (scripts/playtest/labpilots.ts, src/bot/bot.ts):
//   novice   the classic novice: tries what a careful beginner can (gates, rings, the guide light, the lamps), spends
//            a lantern once two are lit
//   mid      the trickster mid pilot, lab.ts's mid: plays every set piece as a person who has ridden it plays it, and
//            keeps a lantern for a race, a surge or the carry from 450 m out
//   expert   the trickster expert, the same knowledge with surer hands
//   first    the mid pilot on a first try: the same hands and the same play inside a set piece, but it knows of a set
//            piece only from its card. Until the card comes up (director.ts marqueeStep: z0 less 2.2 s of speed, at
//            least 20 m) the next set piece is hidden from it, so it lines nothing up for it, spins over its doorstep as
//            anywhere, keeps no lantern back for it and dashes into a surge only once the card is up. What it cannot
//            stand for: a person's first try also lacks the timing and the line a knowing rider has inside the piece
//            (when to spring for a bell, where a slide starts, that a sprint is won by a dash); this pilot has them. It
//            is the upper bound of a mid rider's first try; the bot at 0.45 is the other side of it.
//   bot15, bot45, bot80   the game's bot at skill 0.15, 0.45 and 0.8, the 'racer' style r12-timeline.ts rode (it tries
//            every set piece, as a person who tries it does: bot.ts momentOff and momentRide)
// Seeds: lab.ts's (1234 + 37 i, the roll's seed from it, a plain day), each roll moved to the variant by rollForVariant;
// the bot's own seed as r12-timeline.ts makes it (the mountain's seed, the skill and the ride).
//
// --tune applies a lab-only change to the run's set pieces (TUNES below): the sim's plays are replaced, before the first
// step, by copies with the numbers changed (and the ring line's sky gates with them). Nothing in src changes; a record is
// never made; no Sim the game makes is touched.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Bot } from '../../src/bot/bot';
import { FIRST_GATE_Z } from '../../src/sim/charms';
import { courseFor } from '../../src/sim/course';
import { gateX, machineZ, pathX, planMoments, rollForVariant } from '../../src/sim/moments';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim, TRACK_BANK, TRACK_DAMP, wallYaw } from '../../src/sim/sim';
import { classic, spenderFor, trickster } from '../playtest/labpilots';
import { type PieceRec, type QuietRec, type StreetRec, Watcher } from './s0-lib';
import { TUNES, applyTune } from './s0-tunes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '30');
const PILOTS = opt('pilots', 'novice,mid,expert,first,bot15,bot45,bot80').split(',');
const ONLY = opt('mountains', '');
const TUNE = opt('tune', '');
const WINDOW = argv.includes('--window');
const LINES = opt('lines', 'on') !== 'off';
const LANE = opt('lane', '') === '' ? undefined : +opt('lane', '');
for (const kv of opt('gate', '') ? opt('gate', '').split(',') : []) {
  const [k, z] = kv.split(':');
  if (!MOUNTAINS.some((m) => m.id === k) || !(+z > 0)) throw new Error(`--gate wants <mountain>:<z>, one of ${MOUNTAINS.map((m) => m.id).join(', ')}`);
  (FIRST_GATE_Z as Record<string, number>)[k] = +z;
}
const OUT = opt('out', `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/${WINDOW ? 'f2' : 's0'}/odds${TUNE ? `-${TUNE.replace(/,/g, '+')}` : ''}${WINDOW ? '-window' : ''}.json`);
const MAX = 900 * 60;
const POOL = (1 << 24) - 1;
const KIT = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };

const seedOf = (i: number): number => 1234 + i * 37;
const rollOf = (seed: number): Any => ({ mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 });

/** The sim as a first-timer sees it: the next set piece hidden until its card is up. */
function firstView(sim: Any): Any {
  const hidden = (): boolean => {
    const mo = sim.mo;
    if (mo.active >= 0) return false;
    const p = sim.plays[mo.next];
    return !!p && sim.distance < p.z0 - Math.max(20, sim.s.speed * 2.2);
  };
  const mo = new Proxy(sim.mo, { get: (t, k) => (k === 'next' && hidden() ? sim.plays.length : t[k]) });
  return new Proxy(sim, {
    get: (t, k) => {
      if (k === 'mo') return mo;
      const v = Reflect.get(t, k, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}

export interface Ride {
  id: string;
  pilot: string;
  seed: number;
  v: number;
  finished: boolean;
  secs: number;
  pieces: PieceRec[];
  street: StreetRec | null;
  quiet: QuietRec;
}

function ride(id: string, pilot: string, i: number, v: number): Ride {
  const def = MOUNTAINS.find((m) => m.id === id)!;
  const course = courseFor(def.seed);
  const seed = seedOf(i);
  const roll = rollForVariant(course, rollOf(seed), v);
  const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL, ...(WINDOW ? { mech: { lines: LINES }, window: true } : {}) }) as Any;
  if (TUNE) applyTune(sim, TUNE.split(',').map((t) => TUNES[t]));
  let next: () => number;
  let after: (() => void) | undefined;
  if (pilot.startsWith('bot')) {
    const skill = +pilot.slice(3) / 100;
    const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
    next = () => bot.input();
    after = () => bot.observe();
  } else {
    const view = pilot === 'first' ? firstView(sim) : sim;
    const hands = pilot === 'first' ? 'mid' : pilot;
    const p = hands === 'novice' ? classic('novice', view, seed, KIT) : trickster(hands as 'mid' | 'expert', view, seed, LANE === undefined ? KIT : { ...KIT, lane: LANE });
    const spend = spenderFor(hands, view, seed);
    next = () => {
      const o = p();
      return (o.steer | 0) | (o.action ? 16 : 0) | (spend() ? 64 : 0);
    };
    after = p.after;
  }
  const w = new Watcher(sim, id === 'gablefall');
  while (!sim.s.crashed && !sim.finished && sim.tick < MAX) {
    sim.step(next());
    after?.();
    w.after();
  }
  // (A sprint lost at the machine's arrival is settled at the rider's: ride on to the line if it has not come.)
  w.finish();
  w.closeStreet();
  return { id, pilot, seed, v, finished: sim.finished, secs: (sim.finished ? sim.s.finishTick : sim.tick) / 60, pieces: w.pieces, street: w.street, quiet: w.quiet };
}

const t0 = performance.now();
const rides: Ride[] = [];
const list = MOUNTAINS.filter((m) => !ONLY || ONLY.split(',').includes(m.id));
for (const m of list) {
  const specs = planMoments(courseFor(m.seed));
  const variants = Math.max(...specs.map((s) => s.variants));
  const tm = performance.now();
  for (let v = 0; v < variants; v++) for (const pilot of PILOTS) for (let i = 0; i < SEEDS; i++) rides.push(ride(m.id, pilot, i, v));
  console.log(`${m.id.padEnd(12)} ${variants} variants x ${PILOTS.length} pilots x ${SEEDS} seeds in ${((performance.now() - tm) / 1000).toFixed(1)} s`);
}

// The table: won of met, per piece, variant and pilot.
const keyOf = (r: PieceRec): string => `${r.key}:${r.variant}`;
const cells = new Map<string, Map<string, { won: number; met: number; lost: number; none: number; close: number[] }>>();
for (const rd of rides)
  for (const r of rd.pieces) {
    if (!r.met) continue;
    const k = `${rd.id}/${keyOf(r)}`;
    let row = cells.get(k);
    if (!row) cells.set(k, (row = new Map()));
    let c = row.get(rd.pilot);
    if (!c) row.set(rd.pilot, (c = { won: 0, met: 0, lost: 0, none: 0, close: [] }));
    c.met++;
    if (r.outcome === 'won') c.won++;
    else if (r.outcome === 'lost') {
      c.lost++;
      c.close.push(r.close);
    } else c.none++;
  }
console.log(`\nwon of met, by piece and variant${TUNE ? ` (tune ${TUNE})` : ''}`);
console.log('piece:variant'.padEnd(34) + PILOTS.map((p) => p.padStart(9)).join(''));
for (const [k, row] of cells) {
  console.log(k.padEnd(34) + PILOTS.map((p) => {
    const c = row.get(p);
    return (c ? `${c.won}/${c.met}` : '-').padStart(9);
  }).join(''));
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ seeds: SEEDS, pilots: PILOTS, tune: TUNE, window: WINDOW, rides }));
console.log(`\nwrote ${OUT} (${rides.length} rides, ${((performance.now() - t0) / 1000).toFixed(1)} s)`);
