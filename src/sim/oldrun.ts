// The Old Run (round 9, notes/r9-ground.md section 5, notes/r9-oldrun.md): an old ice track cut down a forest for the
// grand hotel at its head, ridden on its banked walls. Its descent is laid here, through course.ts's kit seam (kit.ts),
// never by the five's acts.
//
// The channel: a 5.2 m floor and curved walls to a lip 7.5 m from the middle, measured square to the channel, which
// bends left and right down a steady 0.28 (|dx/dz| at most 0.7, radius 40 m and more) from a steeper start house. Its
// bends are long and held: each turn's curvature rises, holds at the radius it was laid for, and falls. On a straight
// both walls stand 2.6 m; through a bend the outside wall rises on its own smooth profile over 70 m either side (so no
// line up a wall ever crests) to the height that puts a sled at the run's speed on the glaze: 420 / R metres, 3 to 7.5.
// A sled settles on a bend's outside wall where the bank turns it as fast as the channel turns (sim.ts wallYaw):
// tan(theta) = v^2 / (g R), so the slow rider sits low, in the floor's slush, and the fast one high, on the glaze; and
// the bank carries a sled round its bend without the runners' slip a steered turn costs (sim.ts TRACK_BANK). The
// surfaces: fast track ice on the straights and walls, the glaze, faster still, high on a bend's outside wall, slush
// in a bend's floor. Nothing stands in the track and nothing in it can floor a rider: its lip only scrapes.
//
// Pure: no DOM, render or audio imports. Values only from chaos.ts and dmath.ts; course.ts and kit.ts for types.

import { ChaosEvent } from './chaos';
import { dsin, smoothstep } from './dmath';
import type { Chunk, Course, Layout, Section, SectionKind, Surface } from './course';
import type { Kit, KitBeat, KitPlan, KitRider } from './kit';
import { type KitSpan, type KitTracks, fillSpans, partAt } from './ghosttracks';
import type { Rng } from './prng';

/** The track's grade, and the start house's above it (course.ts's GRADE reads them): the start house drops 13 m more
 *  than the track would over its 160 m, so a rider leaves it near 25 m/s instead of reaching speed half a stage on. */
export const TRACK_GRADE = 0.28;
export const HOUSE_GRADE = 0.36;
export const HOUSE_LEN = 160;

/** Its descent: three stages of 950, 1,000 and 1,050 m; no ramp, kicker or leap in its first minute; the outrun to the
 *  timing house (120 m before the line, 200 past it); thresholds on the track's straights, as wide as the channel;
 *  the light storm and the spirit train, never an avalanche (it would catch a rider in the slush) or a yeti (no room
 *  to cross a 15 m channel). */
export const OLDRUN_LAYOUT: Layout = {
  stages: [950, 1000, 1050],
  grammar: 'oldrun',
  square: 120,
  runOut: 200,
  finish: 'outrun',
  threshold: 'track',
  thresholdHW: 7.2,
  firstKick: null,
  kickFrom: 800,
  picketsFrom: 900,
  lightRun: null,
  events: (1 << ChaosEvent.GiftStorm) | (1 << ChaosEvent.GhostTrain),
};

/** The channel, square to its line: the floor's half-width, the wall's width and the lip. */
export const FLOOR = 2.6;
export const WALL = 4.9;
export const LIP = FLOOR + WALL;
/** A straight's walls; a bend's outside wall at its deepest; its least; and the height for a radius (WALL_K / R): the
 *  wall that puts a sled at about 34 m/s two thirds of the way up it, on the glaze, at the radius it turns. */
export const WALL_LOW = 2.6;
export const WALL_DEEP = 7.5;
const WALL_LEAST = 3;
const WALL_K = 420;
/** How far before and after a bend its outside wall takes to rise and fall (a smootherstep: |H''| <= 0.0069 for the
 *  whole 4.9 m, under the curvature that lifts a sled at 46 m/s anywhere up the wall). */
export const WALL_RAMP = 70;
/** The parapet past the lip as the world draws it (drawnGround): the wall's curve carried on to CREST_U of its width,
 *  then a crest of snow that rounds over in CREST_TOP metres and falls in CREST_FALL to the forest floor, CREST_OUT
 *  over the lip's height. */
export const CREST_U = 1.25;
export const CREST_TOP = 1.2;
export const CREST_FALL = 5;
export const CREST_OUT = 0.4;
/** The glaze: the band of a bend's outside wall it lies on (shares of the wall's width up), on a wall this high. */
export const GLAZE_LO = 0.4;
export const GLAZE_HI = 0.9;
const GLAZE_WALL = 3;
/** A bend whose curvature is this share of the deepest's (1/60) or more has slush in its floor (radius 180 or less). */
const SLUSH_BEND = 1 / 3;
const DEEP = 1 / 60;
/** The steepest the line runs off the fall line (the five's own: 35 degrees). */
export const MAX_SLOPE = 0.7;

/** The track's surfaces (round 9). Only the glaze is ice, so the ice charms bite only on the line that earns them. The
 *  slush's drag is what makes the floor the slower line: at 1.3 the mid pilot's glaze line beats its own floor line by
 *  about 16% of the bends' time (notes/r9-oldrun.md section 1). */
export const TRACK_ICE: Surface = { grip: 0.8, drag: 0.45, ice: false };
export const GLAZE: Surface = { grip: 0.85, drag: 0.25, ice: true };
export const SLUSH: Surface = { grip: 1, drag: 1.3, ice: false };

/** One turn of the line: its slope dx/dz changes by `dp` over `len` metres from z0, its curvature rising over the
 *  turn's first quarter, held at 1 / R (the radius it was laid for) through its middle half, and falling over its last
 *  quarter. Its outside wall is `side` (the side the channel turns away from) and rises to `h`. */
export interface Turn {
  z0: number;
  len: number;
  dp: number;
  r: number;
  side: 1 | -1;
  h: number;
}

/** What the kit laid on a course: its turns, in order. */
interface Laid {
  turns: Turn[];
  /** The acts' turns: the Hotel Straights', the Labyrinth's, the Horseshoe's lead and its hook. */
  hotel: Turn[];
  labyrinth: Turn[];
  lead: Turn[];
  hook: Turn[];
}

const LAID = new WeakMap<Course, Laid>();

function laid(c: Course): Laid {
  let d = LAID.get(c);
  if (!d) {
    c.section(0);
    d = LAID.get(c);
    if (!d) throw new Error('the Old Run was not laid');
  }
  return d;
}

/** A turn's wall height for its radius (WALL_K / R, WALL_LEAST to WALL_DEEP). */
function wallFor(r: number): number {
  const h = WALL_K / r;
  return h < WALL_LEAST ? WALL_LEAST : h > WALL_DEEP ? WALL_DEEP : h;
}

/** The share of a turn's length its curvature takes to rise to the turn's radius, and again to fall from it. */
const RAMP = 0.25;
const RA = 1 - RAMP;
/** A turn's slope (its share of dp) at u through it: the curvature rises linearly, holds, and falls. */
function easeP(u: number): number {
  if (u <= RAMP) return (u * u) / (2 * RAMP) / RA;
  if (u <= 1 - RAMP) return (RAMP / 2 + (u - RAMP)) / RA;
  const w = u - (1 - RAMP);
  return (RAMP / 2 + (1 - 2 * RAMP) + w - (w * w) / (2 * RAMP)) / RA;
}
/** Its integral (the line's x, in dp * len), and its derivative (the curvature, in dp / len). */
function easeX(u: number): number {
  const f1 = (RAMP * RAMP) / 6;
  if (u <= RAMP) return (u * u * u) / (6 * RAMP) / RA;
  const m = 1 - 2 * RAMP;
  if (u <= 1 - RAMP) {
    const v = u - RAMP;
    return (f1 + (RAMP / 2) * v + (v * v) / 2) / RA;
  }
  const f2 = f1 + (RAMP / 2) * m + (m * m) / 2;
  const w = u - (1 - RAMP);
  return (f2 + (RAMP / 2 + m) * w + (w * w) / 2 - (w * w * w) / (6 * RAMP)) / RA;
}
function easeK(u: number): number {
  if (u <= RAMP) return u / RAMP / RA;
  if (u <= 1 - RAMP) return 1 / RA;
  return (1 - u) / RAMP / RA;
}

/** A turn of `dp` laid for radius `r` from z0. */
function turn(z0: number, dp: number, r: number): Turn {
  return { z0, len: (Math.abs(dp) * r) / RA, dp, r, side: dp > 0 ? -1 : 1, h: wallFor(r) };
}

/** An S-bend from z0: a, then -2a, then a again (back to the slope it started on), each turn laid for radius r, with
 *  `hold` metres between them. */
function sBend(z0: number, a: number, r: number, hold: number): Turn[] {
  const t1 = turn(z0, a, r);
  const t2 = turn(t1.z0 + t1.len + hold, -2 * a, r);
  const t3 = turn(t2.z0 + t2.len + hold, a, r);
  return [t1, t2, t3];
}

/** The Horseshoe's radius. */
const HOOK_R = 70;

const endOf = (ts: readonly Turn[]): number => ts[ts.length - 1].z0 + ts[ts.length - 1].len;

/** S-bends drawn for one act and spread from z0 to z1 with even straights between (and before and after): when the
 *  draw is too long for the room, its holds and radii shrink together, never under radius 40. */
function act(z0: number, z1: number, n: number, rng: Rng, a: readonly [number, number], r: readonly [number, number], hold: readonly [number, number]): Turn[] {
  const specs = Array.from({ length: n }, () => ({ a: rng.range(a[0], a[1]) * (rng.chance(0.5) ? 1 : -1), r: rng.range(r[0], r[1]), hold: rng.range(hold[0], hold[1]) }));
  const length = (k: number): number => specs.reduce((s, q) => s + (4 * Math.abs(q.a) * Math.max(40, q.r * k)) / RA + 2 * q.hold * k, 0);
  let k = 1;
  const room = z1 - z0 - 30 * (n + 1);
  while (length(k) > room && k > 0.3) k -= 0.02;
  const gap = (z1 - z0 - length(k)) / (n + 1);
  const out: Turn[] = [];
  let z = z0 + gap;
  for (const q of specs) {
    const s = sBend(z, q.a, Math.max(40, q.r * k), q.hold * k);
    out.push(...s);
    z = endOf(s) + gap;
  }
  return out;
}

/** The smootherstep a turn's wall rises and falls on. */
function smoother(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return u * u * u * (u * (u * 6 - 15) + 10);
}

/** The line and the walls at one z. */
interface At {
  z: number;
  /** The centre line, its slope dx/dz and its curvature d2x/dz2. */
  cx: number;
  p: number;
  pp: number;
  /** The walls' heights, left (-x) and right (+x). */
  hl: number;
  hr: number;
}

/** The last two z each course was asked for (the ground is asked a row of x at one z at a time). */
const MEMO = new WeakMap<Course, [At, At]>();
let memoFlip = 0;

function at(c: Course, z: number): At {
  let m = MEMO.get(c);
  if (!m) {
    m = [
      { z: NaN, cx: 0, p: 0, pp: 0, hl: 0, hr: 0 },
      { z: NaN, cx: 0, p: 0, pp: 0, hl: 0, hr: 0 },
    ];
    MEMO.set(c, m);
  }
  if (m[0].z === z) return m[0];
  if (m[1].z === z) return m[1];
  const o = m[memoFlip];
  memoFlip ^= 1;
  let cx = 0;
  let p = 0;
  let pp = 0;
  let hl = 0;
  let hr = 0;
  for (const t of laid(c).turns) {
    const u = (z - t.z0) / t.len;
    if (u > 0) {
      if (u < 1) {
        // The turn's ease: its integral for x, itself for the slope, its derivative for the curvature.
        cx += t.dp * t.len * easeX(u);
        p += t.dp * easeP(u);
        pp += (t.dp * easeK(u)) / t.len;
      } else {
        cx += t.dp * t.len * (u - 0.5);
        p += t.dp;
      }
    }
    // Its outside wall: up over WALL_RAMP before it, held through it, down over WALL_RAMP after.
    const end = t.z0 + t.len;
    const k = z < t.z0 ? smoother((z - (t.z0 - WALL_RAMP)) / WALL_RAMP) : z <= end ? 1 : 1 - smoother((z - end) / WALL_RAMP);
    if (k > 0) {
      const lift = (t.h - WALL_LOW) * k;
      if (t.side < 0) hl = lift > hl ? lift : hl;
      else hr = lift > hr ? lift : hr;
    }
  }
  o.z = z;
  o.cx = cx;
  o.p = p;
  o.pp = pp;
  o.hl = WALL_LOW + hl;
  o.hr = WALL_LOW + hr;
  return o;
}

/** The ground as the world draws it (read only; the sim never calls it): the kit's own inside CREST_U of the wall's
 *  width (past anything a sled reaches: the lip turns it back 0.5 m out, its gradient is read 0.2 m round it), and
 *  past it the parapet's snow, rounding over in CREST_TOP metres and falling in CREST_FALL to the forest floor outside,
 *  CREST_OUT over the lip's height: a crest of snow, not the cliff the sim's rising curve would draw. */
export function drawnGround(c: Course, x: number, z: number): number {
  const { d, h } = across(c, x, z);
  const u = (d - FLOOR) / WALL;
  if (u <= CREST_U) return c.ground(x, z);
  const base = c.baseY(z);
  const t = d - FLOOR - CREST_U * WALL;
  const y1 = h * CREST_U * CREST_U;
  const s1 = (2 * h * CREST_U) / WALL;
  if (t <= CREST_TOP) return base + y1 + s1 * t - (s1 * t * t) / (2 * CREST_TOP);
  const top = y1 + (s1 * CREST_TOP) / 2;
  return base + top - (top - (h + CREST_OUT)) * smoothstep(0, CREST_FALL, t - CREST_TOP);
}

/** The track at z as the world draws it (read only): the line, its slope dx/dz, its curvature d2x/dz2, and the walls'
 *  heights left (-x) and right (+x). */
export function trackAt(c: Course, z: number): { cx: number; p: number; pp: number; hl: number; hr: number } {
  const a = at(c, z);
  return { cx: a.cx, p: a.p, pp: a.pp, hl: a.hl, hr: a.hr };
}

/** The turns the kit laid on a course, in order (read only: the world hangs things on them). */
export function turnsOf(c: Course): readonly Readonly<Turn>[] {
  return laid(c).turns;
}

/** The Old Run's places (moments.ts lays its set pieces and legends on them): each act's turns, first metre to last. */
export type OldRunPlace = 'hotel' | 'labyrinth' | 'lead' | 'hook';
export function placeOf(c: Course, place: OldRunPlace): { z0: number; z1: number; turns: readonly Readonly<Turn>[] } {
  const ts = laid(c)[place];
  return { z0: ts[0].z0, z1: endOf(ts), turns: ts };
}

/** The x of a point u of the way up the wall on `side` at z (u 0 the floor's edge, 1 the lip). */
export function wallX(c: Course, z: number, side: 1 | -1, u: number): number {
  const a = at(c, z);
  return a.cx + side * (FLOOR + u * WALL) * Math.sqrt(1 + a.p * a.p);
}

/** Where a sled is up the wall it is on: 0 on the floor, 1 at the lip, and the side (+1 right). */
export function wallU(c: Course, x: number, z: number): { u: number; side: 1 | -1 } {
  const { d, side } = across(c, x, z);
  return { u: d <= FLOOR ? 0 : (d - FLOOR) / WALL, side };
}

/** Where (x, z) is across the channel: the distance square to it from the middle, the side, that side's wall. */
function across(c: Course, x: number, z: number): { d: number; side: 1 | -1; h: number; a: At; q: number } {
  const a = at(c, z);
  const q = Math.sqrt(1 + a.p * a.p);
  const dx = x - a.cx;
  const side: 1 | -1 = dx >= 0 ? 1 : -1;
  return { d: (dx >= 0 ? dx : -dx) / q, side, h: side > 0 ? a.hr : a.hl, a, q };
}

/** The outside of the bend at z (the side the channel turns away from), and how deep the bend is (1 at radius 60). */
function bendAt(a: At): { side: 1 | -1; deep: number } {
  return { side: a.pp > 0 ? -1 : 1, deep: (a.pp >= 0 ? a.pp : -a.pp) / DEEP };
}

const G = 9.81;

/** The share up the outside wall a sled at v settles at in the bend at z (0 on a straight). */
function settles(c: Course, z: number, v: number): { u: number; side: 1 | -1; a: At } {
  const a = at(c, z);
  const q = Math.sqrt(1 + a.p * a.p);
  const k = (a.pp >= 0 ? a.pp : -a.pp) / (q * q * q);
  const { side } = bendAt(a);
  if (k < 1e-4) return { u: 0, side, a };
  const h = side > 0 ? a.hr : a.hl;
  const tan = (v * v * k) / G;
  const u = (tan * WALL) / (2 * h);
  return { u: u > GLAZE_HI ? GLAZE_HI : u, side, a };
}

/** A share up the wall as metres across the channel from the middle (the floor's edge comes in gently, so the line
 *  leaves the middle smoothly). */
function across0(u: number): number {
  return FLOOR * smoothstep(0, 0.15, u) + u * WALL;
}

export const OLDRUN_KIT: Kit = {
  id: 'oldrun',
  layout: OLDRUN_LAYOUT,

  // (The Ghost Tracks: each bend, the wide one low on its outside wall, out of the slush, and the narrow one along the
  // glaze. The straights between have the one.)
  trackSpans(c: Course): KitSpan[] {
    // (Bends that follow close on each other are one stretch, wall to wall; what is left is straights.)
    const own: KitSpan[] = [];
    for (const t of laid(c).turns) {
      const z0 = Math.round(t.z0);
      const z1 = Math.round(t.z0 + t.len);
      const last = own[own.length - 1];
      if (last && z0 - last.z1 < 44 && z1 - last.z0 < 250) last.z1 = z1;
      else own.push({ z0, z1, kind: 'ice', side: t.side });
    }
    return fillSpans(c.seed, own, c.finishZ - 60, 'ice');
  },

  tracks(c: Course, z: number, s: KitSpan): KitTracks {
    const a = at(c, z);
    const q = Math.sqrt(1 + a.p * a.p);
    // On a bend's wall, coming in and going out with the bend itself; on a straight it swings from wall to wall.
    for (const t of laid(c).turns) {
      if (z < t.z0 - 22 || z > t.z0 + t.len + 22) continue;
      const b = partAt((z - t.z0 + 22) / (t.len + 44), 0.36);
      return { wide: a.cx + t.side * across0(0.14 * b) * q, narrow: a.cx + t.side * across0(0.66 * b) * q, wideOn: true, narrowOn: b > 0.05 };
    }
    const len = s.z1 - s.z0;
    const b = partAt((z - s.z0) / len, 0.2);
    return { wide: a.cx, narrow: a.cx + s.side * 3.5 * b * q * dsin((6.283185307179586 * (z - s.z0)) / (len / Math.max(1, Math.round(len / 105)))), wideOn: true, narrowOn: b > 0.05 };
  },

  compose(c: Course, rng: Rng, blendOf: (k: SectionKind, prev: SectionKind | null) => number): KitBeat[] {
    // Stage lines at 950 and 1,950; each one's threshold a straight from 40 m above it to 160 m below; the finish
    // line at 3,000 inside the outrun's 120 m.
    const s0 = OLDRUN_LAYOUT.stages[0];
    const s1 = s0 + OLDRUN_LAYOUT.stages[1];
    const fin = s1 + OLDRUN_LAYOUT.stages[2];
    const gate = (line: number): [number, number] => [line - 40, line + 160];
    const [g0a, g0b] = gate(s0);
    const [g1a, g1b] = gate(s1);
    const out0 = fin - OLDRUN_LAYOUT.square;
    // The Hotel Straights: the start house's 160 m straight, then two long sweeping S-bends (radius 100 to 135).
    const hotel = act(HOUSE_LEN + 10, g0a - 20, 2, rng, [0.45, 0.6], [100, 135], [10, 30]);
    // The Labyrinth: three tight S-bends close together (radius 45 to 60, the deepest walls).
    const labyrinth = act(g0b + 20, g1a - 20, 3, rng, [0.55, 0.7], [45, 60], [0, 12]);
    // The Horseshoe: a lead S-bend, then the hook: out to 35 degrees off the fall line, round through 70 degrees at
    // radius 70 on the deepest bank (the Horseshoe itself, about 130 m held), and back, into the outrun.
    const lead = act(g1b + 20, g1b + 330, 1, rng, [0.4, 0.5], [80, 100], [10, 25]);
    const hookSide = rng.chance(0.5) ? 1 : -1;
    const hook = sBend(out0 - 30 - (4 * MAX_SLOPE * HOOK_R) / RA, hookSide * MAX_SLOPE, HOOK_R, 0);
    LAID.set(c, { turns: [...hotel, ...labyrinth, ...lead, ...hook], hotel, labyrinth, lead, hook });
    const beats: KitBeat[] = [];
    let prev: SectionKind | null = null;
    const push = (kind: SectionKind, len: number, gateOn = false): void => {
      beats.push({ kind, len, blend: blendOf(kind, prev), ...(gateOn ? { gate: true as const } : {}) });
      prev = kind;
    };
    push('house', HOUSE_LEN);
    push('track', g0a - HOUSE_LEN);
    push('track', g0b - g0a, true);
    push('labyrinth', g1a - g0b);
    push('track', g1b - g1a, true);
    push('track', out0 - g1b);
    push('outrun', OLDRUN_LAYOUT.square + OLDRUN_LAYOUT.runOut);
    return beats;
  },

  lay(c: Course, sec: Section, rng: Rng, plan: KitPlan): void {
    void c;
    void rng;
    // Nothing launches in the track; the thresholds and the outrun are clear across (as layBands does for the five's
    // 'cruise' gate and 'finish').
    if (sec.gate || sec.kind === 'outrun') plan.clear.push({ z0: sec.z0, z1: sec.kind === 'outrun' ? 1e9 : sec.z1 });
    plan.busy.push({ z0: sec.z0, z1: sec.kind === 'outrun' ? 1e9 : sec.z1 });
  },

  centre(c: Course, z: number): number {
    return at(c, z).cx;
  },

  slope(c: Course, z: number): number {
    return at(c, z).p;
  },

  halfWidth(c: Course, z: number): number {
    const p = at(c, z).p;
    return LIP * Math.sqrt(1 + p * p);
  },

  ground(c: Course, x: number, z: number, base: number): number {
    const { d, h } = across(c, x, z);
    if (d <= FLOOR) return base;
    // The wall, and past the lip the parapet: the wall's own curve carried on up, so the lip is never a crest and the
    // ground stays smooth enough there for the sim's gradient (a steeper parapet, curving six times as hard, read as
    // the ground falling away under a sled that reached it). (The world draws a crest of snow out past CREST_U, where
    // no sled ever is: drawnGround below. The sim keeps the curve rising, since its landing's prediction looks past
    // the lip and a crest there changed where flights were set to land.)
    const u = (d - FLOOR) / WALL;
    return base + h * u * u;
  },

  surface(c: Course, x: number, z: number): Surface | null {
    const { d, side, h, a } = across(c, x, z);
    const bend = bendAt(a);
    if (d <= FLOOR) return bend.deep >= SLUSH_BEND ? SLUSH : TRACK_ICE;
    if (d <= LIP && side === bend.side && h >= GLAZE_WALL) {
      const u = (d - FLOOR) / WALL;
      if (u >= GLAZE_LO && u <= GLAZE_HI) return GLAZE;
    }
    return TRACK_ICE;
  },

  raceX(c: Course, z: number, v: number): number {
    const { u, side, a } = settles(c, z, v);
    return a.cx + side * across0(u) * Math.sqrt(1 + a.p * a.p);
  },

  lineFor(c: Course, z: number, r: KitRider): number {
    // A careful or new rider lets the walls turn it (its own settling height). Where its speed settles a rider on the
    // glaze it rides there (the bank carries it, nothing is spent); below the glaze a skilled rider climbs onto it (a
    // little slip for the glaze's speed), and above it keeps under the lip. The climb comes in as the bend deepens.
    // A new rider (skill under 0.3) does not trust the walls yet: it steers down off them toward the floor's middle, so
    // it rides low and in the slush, the safe slow line (at skill 0 a fifth of the way up to where the wall would carry
    // it). The bot's weakest ride so, and the pool's slow end with them.
    const reach = r.skill <= 0.3 ? 0 : r.skill >= 0.8 ? 1 : (r.skill - 0.3) / 0.5;
    const trust = r.skill >= 0.3 ? 1 : 0.2 + (0.8 * (r.skill > 0 ? r.skill : 0)) / 0.3;
    const st = settles(c, z, r.v);
    const { side, a } = st;
    const u = st.u * trust;
    const lo = GLAZE_LO + 0.15;
    const hi = GLAZE_HI - 0.05;
    const want = u <= 0.02 ? 0 : u >= lo ? (u < hi ? u : hi) : u + reach * (lo - u) * smoothstep(0, 0.15, u);
    return a.cx + side * across0(want > GLAZE_HI ? GLAZE_HI : want) * Math.sqrt(1 + a.p * a.p);
  },

  lights(c: Course, chunk: Chunk, rng: Rng, diff: number, push: (x: number, z: number, hover: number, value: number) => void): void {
    void rng;
    void diff;
    // Up the glaze through every bend of radius 100 or tighter: six sparks along its middle, the middle one great. What
    // a rider takes there it takes by riding the line the bend pays for.
    for (const t of laid(c).turns) {
      if (t.r > 100) continue;
      for (let k = 0; k < 6; k++) {
        const z = t.z0 + (t.len * (k + 0.5)) / 6;
        if (z < chunk.z0 || z >= chunk.z1) continue;
        const a = at(c, z);
        push(a.cx + t.side * across0(0.67) * Math.sqrt(1 + a.p * a.p), z, 0.8, k === 2 ? 3 : 1);
      }
    }
  },
};
