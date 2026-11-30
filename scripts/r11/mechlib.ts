// Round 11, the lab's harness for the lamplit line and the ghosts' gift (src/sim/mech.ts, behind SimConfig.mech: the
// record's bits 28 and 29). Built by the mech0 lane for three candidates; the mech1 lane keeps the two chosen. Node only,
// nothing in the game imports it. It rides the lab's own pilots (scripts/playtest/labpilots.ts, untouched: the five's
// fingerprint rides them) with a pair of hands of its own that go for a lamplit line (and hold the lantern on it), and
// the bot (src/bot/bot.ts, untouched) with the same hands over its steer; and it races both against a field of real
// records (the bundled pools, replayed as recorded, or a Daily's field of bot runs), with the live game's rules for the
// field: the slipstream bit, showdowns, and the steal or, with the new rules, the gift in its place (rivals.ts).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ChaosEvent, type ChaosRoll, Mood } from '../../src/sim/chaos';
import { DRAFT_BIT, packInput } from '../../src/sim/input';
import type { LampLine, MechConfig, MechTune } from '../../src/sim/mech';
import { gateX, machineZ, pathX } from '../../src/sim/moments';
import { replayRecord, recordFromString } from '../../src/sim/replay';
import { RivalWatch, draftsOn, riderPoint } from '../../src/sim/rivals';
import { Sim, TRACK_BANK, TRACK_DAMP, wallYaw } from '../../src/sim/sim';
import { Bot } from '../../src/bot/bot';
import { riderByName } from '../../src/bot/roster';
import { type Kit, type Pilot, classic, clumsy, mulberry, spenderFor, trickster } from '../playtest/labpilots';
import { RIDGE, driftsOf } from '../../src/sim/gablefall';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const ROOT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r11-mech1';
export const OUT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/mech1';
const KIT: Kit = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };
/** As the course lab rides: plain chaos with the ride's own roll seed, every charm in the pool. */
export const rollOf = (seed: number): ChaosRoll => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + seed * 2654435761) >>> 0 });
export const POOL = (1 << 24) - 1;
export const seedOf = (i: number): number => 1234 + i * 37;

/** The rules as the lab names them: the run's config (or none), the lab's numbers, and the field's rule for a pass. */
export interface Variant {
  name: string;
  mech?: MechConfig;
  tune?: Partial<MechTune>;
  /** 'steal' round 10's rule; 'gift' round 11's (rivals.ts, with the new rules on). */
  pass: 'steal' | 'gift';
}

export const VARIANTS: Record<string, Variant> = {
  // Round 10's rules: every round 10 record, and every pool.
  off: { name: 'off', pass: 'steal' },
  // Runs 1 to 5: the gift in the steal's place, no lines.
  gifts: { name: 'gifts', mech: { lines: false }, pass: 'gift' },
  // Run 6 on: the gift and the lamplit lines.
  final: { name: 'final', mech: { lines: true }, pass: 'gift' },
  // The noise floor: the new rules on with a gift that lights one unit and pays one point, no lines. Nothing a rider would
  // feel; what it moves is how much any change at all moves a time or a place.
  placebo: { name: 'placebo', mech: { lines: false }, tune: { giftUnits: 1, giftPoints: 1 }, pass: 'gift' },
};

/** A variant with the lab's numbers turned (`final+lineUnits=80+brush=6`). */
export function variantOf(key: string): Variant {
  const [base, ...mods] = key.split('+');
  const v = VARIANTS[base];
  if (!v) throw new Error(`no variant ${key}`);
  if (!mods.length) return v;
  const tune: Partial<MechTune> = { ...v.tune };
  for (const mod of mods) {
    const [k, val] = mod.split('=');
    (tune as Any)[k] = +val;
  }
  return { ...v, name: key, tune };
}

// ---------------------------------------------------------------- the field

/** A recorded run as the field's rules see it, tick by tick (bot.ts Track, with its name and finish). */
export interface GTrack {
  name: string;
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** 1 riding, 2 clean, 4 over the line. */
  flags: Uint8Array;
  finishTick: number;
  distance: number;
  duel: boolean;
}

function trackOf(sim: Sim, cap: number): { push: () => void; done: () => Omit<GTrack, 'name' | 'duel'> } {
  const tr = { n: 0, x: new Float32Array(cap), y: new Float32Array(cap), z: new Float32Array(cap), flags: new Uint8Array(cap), finishTick: -1, distance: 0 };
  return {
    push: () => {
      const s = sim.s;
      const k = tr.n++;
      tr.x[k] = s.x;
      tr.y[k] = s.y;
      tr.z[k] = s.z;
      tr.flags[k] = (!s.crashed && !s.finished && s.tumble === 0 ? 1 : 0) | (s.tumble === 0 && s.wobble === 0 && s.ghost === 0 ? 2 : 0) | (s.finished ? 4 : 0);
    },
    done: () => ({ ...tr, x: tr.x.slice(0, tr.n), y: tr.y.slice(0, tr.n), z: tr.z.slice(0, tr.n), flags: tr.flags.slice(0, tr.n), finishTick: sim.s.finished ? sim.s.finishTick : -1, distance: sim.distance }),
  };
}

/** Every ghost of a mountain's bundled pool, replayed as it was recorded. */
export function poolTracks(id: string): GTrack[] {
  const pool = JSON.parse(readFileSync(join(ROOT, 'src/data/ghosts', `${id}.json`), 'utf8')) as { ghosts: { name: string; record: string }[] };
  return pool.ghosts.map((g) => {
    const rec = recordFromString(g.record);
    let t: ReturnType<typeof trackOf> | null = null;
    const sim = replayRecord(rec, (s) => {
      if (!t) t = trackOf(s, rec.ticks + 600);
      t.push();
    });
    const done = t ? (t as ReturnType<typeof trackOf>).done() : { n: 0, x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0), flags: new Uint8Array(0), finishTick: -1, distance: 0 };
    return { ...done, finishTick: sim.s.finished ? sim.s.finishTick : -1, distance: sim.distance, name: g.name, duel: riderByName(g.name) !== null };
  });
}

/** Where a track's rider is at tick t (null once a run that never finished has ended). */
function pointAt(tr: GTrack, t: number): { x: number; y: number; z: number; riding: boolean; clean: boolean; finished: boolean } | null {
  const i = t < tr.n ? t : tr.n - 1;
  if (i < 0) return null;
  const f = tr.flags[i];
  if (t >= tr.n && !(f & 4)) return null;
  return { x: tr.x[i], y: tr.y[i], z: tr.z[i], riding: (f & 1) !== 0 && t < tr.n, clean: (f & 2) !== 0, finished: (f & 4) !== 0 };
}

const timeOf = (g: GTrack): number => (g.finishTick > 0 ? g.finishTick / 60 : Infinity);

/** A field of eight laid round an anchor time (seconds), as field.ts lays one across a player's runs: the nearest
 *  finisher to each target, none twice. */
export function fieldAround(tracks: readonly GTrack[], anchor: number): GTrack[] {
  const fin = tracks.filter((g) => g.finishTick > 0);
  const out: GTrack[] = [];
  for (const k of [0.86, 0.91, 0.95, 0.98, 1.02, 1.06, 1.11, 1.17]) {
    let best: GTrack | null = null;
    for (const g of fin) if (!out.includes(g) && (!best || Math.abs(timeOf(g) - anchor * k) < Math.abs(timeOf(best) - anchor * k))) best = g;
    if (best) out.push(best);
  }
  return out;
}

// ---------------------------------------------------------------- hands for the line

/** The line a lamplit line asks for at z: its lamps joined, held at the first before it and the last after. */
function lineX(line: LampLine, z: number): number {
  const ls = line.lamps;
  if (z <= ls[0].z) return ls[0].x;
  for (let k = 1; k < ls.length; k++) if (z <= ls[k].z) return ls[k - 1].x + ((ls[k].x - ls[k - 1].x) * (z - ls[k - 1].z)) / (ls[k].z - ls[k - 1].z);
  return ls[ls.length - 1].x;
}

/** Where these hands steer for the line now, or null. `tries` says whether a line is gone for (decided once a line).
 *  On Gablefall a rider in the street does not steer for a ridge (it would meet a house front): it goes for the line
 *  only once it is up on its row. */
export function aimOf(sim: Any, tries: (line: number) => boolean): ((z: number) => number) | null {
  const s = sim.s;
  const m = sim.mx;
  if (!m || s.tumble > 0 || s.crashed || s.grinding || sim.mo.active >= 0) return null;
  const line: LampLine | undefined = m.lines[m.lineAt];
  if (!line || m.lampAt < 0 || !tries(line.index)) return null;
  const lamp = line.lamps[m.lampAt];
  if (!s.grounded) return null;
  // (Gablefall's way up is a corner drift, as much as 250 m before the line: its own reach.)
  if (line.ground === 'roof') return roofAim(sim, line);
  if (lamp.z - s.z > Math.max(60, s.speed * 3.5)) return null;
  return (z: number) => lineX(line, z);
}

/** Gablefall: a rider up on the line's row goes along its ridge; one in the street takes the last corner drift on the
 *  line's side before the line (lineFor's way up: over the pavement to its foot, up it onto the ridge); one up on the
 *  other row lets the line go. */
function roofAim(sim: Any, line: LampLine): ((z: number) => number) | null {
  const s = sim.s;
  const c = sim.course;
  const up = s.y - c.baseY(s.z) >= 2;
  const side = line.side;
  let d: { side: number; z0: number; z1: number } | null = null;
  for (const q of driftsOf(c)) if (q.side === side && q.z0 > s.z + 5 && q.z1 < line.lamps[0].z - 10) d = q;
  if (up) {
    if ((s.x - c.centerX(s.z)) * side > 4) return (z: number) => lineX(line, z);
    // (Up on the other row: off its front eave into the street, in time for the drift on the line's side.)
    return d && d.z0 - s.z < 220 && d.z0 - s.z > 40 ? (z: number) => c.centerX(z) : null;
  }
  if (!d || d.z0 - s.z > 220) return null;
  const foot = 6.5;
  const dz = d;
  return (z: number) => {
    const cx = c.centerX(z);
    if (z < dz.z0) return cx + side * foot * Math.min(1, Math.max(0, 1 - (dz.z0 - z) / 60));
    if (z < dz.z1) return cx + side * (foot + (RIDGE - foot) * Math.min(1, (z - dz.z0) / ((dz.z1 - dz.z0) * 0.6)));
    return lineX(line, z);
  };
}

/** The steer level that takes a sled to a line, as the classic pilots steer (labpilots.ts steerTo). */
export function steerFor(sim: Any, target: (z: number) => number, gain: number): number {
  const s = sim.s;
  const look = s.z + 4 + s.speed * 0.35;
  const desired = Math.atan2(target(look) - s.x, look - s.z);
  const err = desired - s.velHeading;
  return Math.max(0, Math.min(8, Math.round(4 + err * gain)));
}

/** A pilot's hands with the line in mind: it goes for a lamplit line (the mid and expert pilots every line, the novice
 *  one in two, the clumsy pilot never: it does not aim). No crouch while lining up (a pop off a roller on the way flies
 *  the sled past a lamp), except off a Gullhaven lip, where it crouches from the shelf's last lamp and lets go at the
 *  lip to pop. `ignore`: the pilot rides as it always did. */
export function mechHands(base: Pilot, sim: Any, who: string, seed: number, ignore = false): Pilot {
  if (ignore || who === 'clumsy') return base;
  const rnd = mulberry(seed ^ 0x6d0c);
  const tried = new Map<number, boolean>();
  const tries = (line: number): boolean => {
    let t = tried.get(line);
    if (t === undefined) {
      t = who === 'novice' ? rnd() < 0.5 : true;
      tried.set(line, t);
    }
    return t;
  };
  const p: Pilot = () => {
    const o = base();
    const aim = aimOf(sim, tries);
    if (!aim) return o;
    const m = sim.mx;
    const line: LampLine = m.lines[m.lineAt];
    const wob = who === 'novice' ? 0.4 * Math.sin(sim.tick / 40) : 0;
    const lvl = steerFor(sim, (z) => aim(z) + wob, who === 'novice' ? 10 : 14);
    if (line.ground === 'lip') {
      const lip = line.lamps[2].z - 8;
      const s = sim.s;
      return { steer: lvl, action: s.grounded && s.z > line.lamps[1].z - 2 && s.z < lip - 0.5 };
    }
    return { steer: lvl, action: false };
  };
  p.after = base.after;
  return p;
}

/** A pilot who goes for a lamplit line keeps its lantern from 100 m before the line's first lamp to its last: a spirit
 *  lights no lamp, and a boost puts the line out. Otherwise the pilot's own spender. */
export function mechSpend(base: () => boolean, sim: Any, who: string, ignore: boolean): () => boolean {
  if (ignore || who === 'clumsy') return base;
  return () => {
    const m = sim.mx;
    const own = base();
    if (!m) return own;
    const line = m.lines[m.lineAt];
    if (!line || m.lampAt < 0) return own;
    const s = sim.s;
    if (m.lampAt > 0 || (line.lamps[0].z - s.z < 100 && line.lamps[0].z - s.z > -2)) return false;
    return own;
  };
}

// ---------------------------------------------------------------- a ride

export interface RideOut {
  pilot: string;
  id: string;
  seed: number;
  variant: string;
  finished: boolean;
  /** Ticks to the line (or to the end of the ride) / 60. */
  seconds: number;
  distance: number;
  score: number;
  style: number;
  falls: number;
  wards: number;
  dashes: number;
  lit: number;
  lanterns: number;
  lights: number;
  steals: number;
  showdowns: number;
  /** Place in the field (1 first), with the field's size; 0 with no field. */
  place: number;
  of: number;
  /** The rules' count (MechState.stats), and the lines that stood. */
  mech: Any;
  lines: number;
  /** Microseconds of sim.step a tick, this ride. */
  usTick: number;
}

/** One pilot's ride on one mountain with one variant, raced against `field` (or alone). */
export function ride(pilot: string, def: { id: string; seed: number }, seed: number, v: Variant, field: readonly GTrack[] | null, opts: { ignore?: boolean; maxSeconds?: number; roll?: ChaosRoll } = {}): RideOut {
  const cfg: Any = { seed: def.seed, chaos: opts.roll ?? rollOf(seed), sled: 0, charmPool: POOL };
  if (v.mech) cfg.mech = v.mech;
  if (v.tune) cfg.mechTune = v.tune;
  const sim = new Sim(cfg) as Any;
  const base: Pilot = pilot === 'clumsy' ? clumsy(sim, seed) : pilot === 'novice' ? classic('novice', sim, seed, KIT) : trickster(pilot as 'mid' | 'expert', sim, seed, KIT);
  const p = mechHands(base, sim, pilot, seed, opts.ignore);
  const spend = mechSpend(spenderFor(pilot, sim, seed), sim, pilot, opts.ignore === true);
  const tracks = field ?? [];
  const watch = tracks.length ? new RivalWatch(tracks.length, (i) => tracks[i].duel, () => true, sim.course.finishZ, v.pass === 'gift') : null;
  const them: Any[] = tracks.map(() => null);
  const tokens: ('show' | 'pass')[] = [];
  const max = (opts.maxSeconds ?? 900) * 60;
  let lanterns = 0;
  let steps = 0;
  let us = 0;
  while (!sim.s.crashed && !sim.finished && sim.tick < max) {
    for (const t of tokens) {
      if (t === 'show') sim.showdownWon();
      else sim.stealWisp();
    }
    tokens.length = 0;
    const o = p();
    let input = packInput(o.steer | 0, o.action, false, spend());
    if (tracks.length && sim.s.tumble === 0) {
      for (const tr of tracks) {
        const q = pointAt(tr, sim.tick - 1);
        if (q && !q.finished && draftsOn(sim.s, q)) {
          input |= DRAFT_BIT;
          break;
        }
      }
    }
    const t0 = performance.now();
    sim.step(input);
    us += performance.now() - t0;
    steps++;
    p.after?.();
    for (const e of sim.events) if (e.type === 'lantern') lanterns++;
    if (watch) {
      for (let i = 0; i < tracks.length; i++) them[i] = pointAt(tracks[i], sim.tick - 1);
      const me = riderPoint(sim);
      for (const e of watch.step(sim.tick - 1, me, them)) {
        if (e.type === 'showdown' && e.phase === 'won') tokens.push('show');
        else if (e.type === 'steal' || e.type === 'gift') tokens.push('pass');
      }
    }
  }
  const fin = !!sim.finished;
  const ticks = fin ? sim.s.finishTick : sim.tick;
  let place = 0;
  if (tracks.length) {
    place = 1;
    for (const g of tracks) {
      const ahead = g.finishTick > 0 ? !fin || g.finishTick < ticks : !fin && g.distance > sim.distance;
      if (ahead) place++;
    }
  }
  const mx = sim.mx;
  return {
    pilot,
    id: def.id,
    seed,
    variant: v.name,
    finished: fin,
    seconds: ticks / 60,
    distance: sim.distance,
    score: sim.score,
    style: sim.combo.banked,
    falls: sim.s.falls,
    wards: sim.stats.wards,
    dashes: sim.stats.dashes,
    lit: sim.stats.lit,
    lanterns,
    lights: sim.stats.lights,
    steals: sim.stats.steals,
    showdowns: sim.stats.showdowns,
    place,
    of: tracks.length + 1,
    mech: mx ? JSON.parse(JSON.stringify(mx.stats)) : null,
    lines: mx ? mx.lines.length : 0,
    usTick: (us * 1000) / Math.max(1, steps),
  };
}

// ---------------------------------------------------------------- the bot

/** A bot's run (runBot's loop, alone, without a field) with the same hands over its steer when the line stands, and
 *  its track for a Daily's field. The bot's own draws are where they always are: the hands change only the byte sent.
 *  (The game's bot never rides the new rules: its pools and a Daily's field stay round 10's, 435.) */
export function botRide(def: { id: string; seed: number }, skill: number, style: 'racer' | 'stunt', k: number, v: Variant, maxSeconds = 600): { finished: boolean; seconds: number; falls: number; mech: Any; track: GTrack } {
  const cfg: Any = { seed: def.seed, chaos: rollOf(9000 + k), sled: 0, charmPool: POOL };
  if (v.mech) cfg.mech = v.mech;
  if (v.tune) cfg.mechTune = v.tune;
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style, charmPool: POOL });
  const tr = trackOf(sim, maxSeconds * 60 + 600);
  const who = skill < 0.35 ? 'novice' : 'mid';
  const rnd = mulberry(k * 131 + 7);
  const tried = new Map<number, boolean>();
  const tries = (line: number): boolean => {
    let t = tried.get(line);
    if (t === undefined) {
      t = rnd() < Math.min(1, skill + 0.2);
      tried.set(line, t);
    }
    return t;
  };
  while (sim.tick < maxSeconds * 60 && !sim.s.crashed && !(sim.finished && sim.tick >= sim.s.finishTick + 30)) {
    let input = bot.input();
    const aim = v.mech?.lines ? aimOf(sim, tries) : null;
    if (aim) input = (input & ~15) | steerFor(sim, aim, who === 'novice' ? 10 : 14);
    sim.step(input);
    bot.observe();
    tr.push();
  }
  const done = tr.done();
  return { finished: !!sim.finished, seconds: (sim.finished ? sim.s.finishTick : sim.tick) / 60, falls: sim.s.falls, mech: sim.mx ? JSON.parse(JSON.stringify(sim.mx.stats)) : null, track: { ...done, name: `bot${k}`, duel: false } };
}

// ---------------------------------------------------------------- figures

export const med = (a: readonly number[]): number => {
  const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!s.length) return NaN;
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
export const mean = (a: readonly number[]): number => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
export const pct = (a: readonly number[], p: number): number => {
  const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
export const f = (v: number, d = 1, w = 7): string => (Number.isFinite(v) ? v.toFixed(d) : '-').padStart(w);
