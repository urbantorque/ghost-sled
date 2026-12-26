// Ghost Tracks (24 December 2026, DECISIONS 516): the snow the ghosts have packed, ridden on a run with SimConfig.tracks,
// whose record is format 5 with its second rule bit (replay.ts). The course a record from before was ridden on never changes.
//
// The second independent review's finding: a fairly good rider let go of everything for five seconds at a time, and in 114
// windows of 182 it cost nothing. So two tracks run down every mountain. In one a sled speeds up; off them it rides exactly
// as fast as it did. About every five seconds they cross and part again: one wide and gentle, one narrow and quicker, off
// the easy side: between rocks, down a fork's ice, up a big wall, over a gully, along the roofs.
//
//   the lines   Each is an x for every z. The wide one is also the course's safe line on these rules (Course.safeX), so
//               nothing stands on it, a fallen rider is set down on it, and everything laid by the safe line keeps to it.
//               Rocks stand close beside the narrow one and never on it (course.ts clearOf, flanks).
//   the ride    sim.ts trackStep: `pack`, how settled the sled is in a track, takes the air's drag down.
//   the gold    Where your best run on this mountain rode a track, that stretch is gold for you, and a little quicker
//               again. Its choices are in the record, two bits a stretch, so a replay rides the same snow.
//
// Pure: no DOM, render or audio imports.

import { clamp, dsin, smoothstep } from './dmath';
import type { Course, Section } from './course';
import { PIPE, type Pipe } from './pipes';
import { hash32 } from './prng';

export const NONE = 0;
export const WIDE = 1;
export const NARROW = 2;
export type TrackKind = 0 | 1 | 2;

export const TRACK = {
  /** Half-widths (m): a sled within it is in the track. Up a big wall the narrow one is as wide as `wall`. */
  wide: 2.7,
  narrow: 1.5,
  wall: 2.4,
  ice: 1.25,
  /** Out of it by less than this it keeps what it has (m): the edge is not a cliff. */
  lip: 0.45,
  /** Seconds in a track to have all of it, and out of one to lose it. */
  on: 0.45,
  off: 0.75,
  /** The air's drag left in each, all of it had, and in a gold stretch as a share of that. */
  dragWide: 0.74,
  dragNarrow: 0.52,
  gold: 0.93,
  /** Steering down a track is riding: the drive it builds a second (core.ts DRIVE), and the most the wide one builds. Hands
   *  off for `hands` ticks and it builds none. */
  driveWide: 0.3,
  driveNarrow: 0.45,
  driveMost: 0.6,
  hands: 45,
  /** And the push of the packed snow itself (m/s2), all of it had; under a rider's hands only. */
  pushWide: 1.1,
  pushNarrow: 2.6,
  /** Come down into one out of the air (from `from` seconds up) and it takes the sled at once, with this much on top (m/s). */
  land: { from: 0.45, wide: 1, narrow: 3 },
  /** What the narrow track lets a sled ride over the speed cap (m/s). */
  over: 4,
  /** And holds the runners down over a bump: this many times what loose snow does. (A lip or a ramp still throws it.) */
  stick: 2.6,
  /** The packed snow holds a sled on a big wall: the share of the grip's drain left in the track. */
  grip: 0.5,
  /** A stretch's length, about (m), and the least. */
  span: 188,
  least: 96,
  /** Metres clear of the narrow track's middle to anything solid, edge to edge; and how far past that its rocks stand. */
  clear: 1.7,
  flank: 0.45,
} as const;

/** Nobody steering, and the powder at the course's edge drags a sled this much more. (The review's A2.) */
export const EDGE = { from: -2.6, drag: 1.7, idle: 60 } as const;
/** Let go and the nose comes round to straight down the hill at this rate, never to the course's own bend. */
export const LET_GO = 1.1;
/** The rider's hands (SimConfig.tracks.hands, DECISIONS 532): on the snow with nothing steered and nothing held for `after`
 *  ticks, the drive a sled was ridden up to runs out at `fade` a second (core.ts DRIVE.fade is 0.13), and with none left it drags
 *  `low` times as much; and loose snow, between
 *  the tracks, drags this much more than it did. Never in the air, never in the first `after` ticks down from it, and never
 *  for a jump: what the air holds instead is a reward, a landing steered down into a track takes `wide` or
 *  `narrow` on top (m/s; one that only fell there keeps TRACK.land's 1 and 3, so no jump pays less than it did). scripts/tracks/free.ts measures it. */
export const HANDS = { after: 45, fade: 1.2, low: 1.4, loose: 1.2, wide: 2.5, narrow: 6 } as const;
/** Nobody crawls (the same rule bit, DECISIONS 535). A second tree met head on in a ward's grace threw the sled back up the hill,
 *  and it rode on from a walk: 16 s lost in one place, with no fall. A glancing blow now leaves a sled going at least `down` m/s down
 *  the course, through what it hit for `ghost` ticks; and on snow under `under` m/s, past the first `from` metres, the hill pulls
 *  it on by `push` m/s² more. scripts/tracks/crawl.ts measures it. */
export const SHOVE = { down: 9, ghost: 14, under: 13, push: 7, from: 200 } as const;
/** Past this far up a big wall (m) the lip throws a sled off it, and what it keeps of its speed. */
export const LIP = { at: PIPE.top - 1.8, over: 4, keep: 0.8, up: 3.5, across: 7, wobble: 24 } as const;

/** What each sled's button does on these rules, by its id (sleds.ts; the six traits there are the older rules'). Every one
 *  rides as the Pine Flyer does otherwise. */
export const SLED = { flyer: 0, whirl: 1, lodge: 2, comet: 3, wisp: 4, tray: 5 } as const;
export const RIDES = {
  /** Pine Flyer: the crouch, the best of the six. The air's drag left in a crouch, its and any other sled's. */
  flyerTuck: 0.76,
  tuck: 0.82,
  /** Whirl Saucer: bounces off what would have floored it, this much of its speed kept, and up a little (m/s). */
  bounceKeep: 0.84,
  bounceUp: 2.6,
  /** Lodge Toboggan: nothing knocks it over. It keeps this much of its speed through a tree or a rock, and turns this wide. */
  shrugKeep: 0.62,
  lodgeTurn: 0.8,
  lodgeGrip: 0.92,
  /** Comet Bob: with the button held, through anything no wider than this (m), at this much of its speed. */
  smash: 1.35,
  smashKeep: 0.92,
  /** Wisp: through one solid thing, then this many ticks before the next. */
  slip: 540,
  /** And the speed it keeps going through. */
  slipKeep: 0.9,
} as const;

/** What a stretch's narrow way is, for whoever draws it or names it. */
export type SpanKind = 'snow' | 'fork' | 'wall' | 'air' | 'roof' | 'ice' | 'one';

/** One stretch: the tracks part at z0 and meet at z1. */
export interface Span {
  index: number;
  z0: number;
  z1: number;
  kind: SpanKind;
  /** The narrow track's side of the wide one: 1 right, -1 left. */
  side: 1 | -1;
}

/** A kit's own lines at z (kit.ts tracks), and whether the snow under each can be packed there (never over a gully). */
export interface KitTracks {
  wide: number;
  narrow: number;
  wideOn: boolean;
  narrowOn: boolean;
}

/** What a kit says of its stretches: where each begins and ends. */
export type KitSpan = Omit<Span, 'index'>;

/** A stretch of the five no track is packed on: under a flight. */
interface Gap {
  z0: number;
  z1: number;
}

const FIRST = 24;
const SOFT = 13;
/** A split's way out and way back, as shares of its length. */
const PART = 0.48;

function bump(u: number, part = PART): number {
  if (u <= 0 || u >= 1) return 0;
  return smoothstep(0, part, u) * (1 - smoothstep(1 - part, 1, u));
}

export class TrackPlan {
  readonly spans: readonly Span[];
  /** Where the tracks end: the finish line and a little past it. */
  readonly end: number;
  private readonly wx: Float64Array;
  private readonly nx: Float64Array;
  /** 1 where the wide track is packed at this metre, 2 where the narrow one is, 3 both. */
  private readonly has: Uint8Array;
  private last = 0;

  constructor(course: Course) {
    this.end = Math.ceil(course.finishZ) + 40;
    const n = this.end + 2;
    this.wx = new Float64Array(n);
    this.nx = new Float64Array(n);
    this.has = new Uint8Array(n);
    const spans: Span[] = [];
    if (course.kit) this.fromKit(course, spans);
    else this.lay(course, spans);
    this.spans = spans;
  }

  /** The wide track's x at z (its line is there under a flight too). */
  wideX(z: number): number {
    return this.at(this.wx, z);
  }

  narrowX(z: number): number {
    return this.at(this.nx, z);
  }

  private at(a: Float64Array, z: number): number {
    const t = clamp(z, 0, this.end);
    const i = Math.floor(t);
    return a[i] + (a[i + 1] - a[i]) * (t - i);
  }

  /** Whether a track of this kind is packed at z. */
  packed(kind: TrackKind, z: number): boolean {
    if (z < 0 || z >= this.end) return false;
    return (this.has[Math.floor(z)] & kind) !== 0;
  }

  /** The stretch at z, or null (under a flight, past the end). */
  spanAt(z: number): Span | null {
    const s = this.spans;
    let i = this.last;
    if (i >= s.length) i = 0;
    while (i > 0 && s[i].z0 > z) i--;
    while (i < s.length - 1 && s[i].z1 <= z) i++;
    this.last = i;
    return s.length && z >= s[i].z0 && z < s[i].z1 ? s[i] : null;
  }

  /** Each track's half-width at z. (The Old Run's channel is 15 m across, walls and all: both are slighter there.) */
  half(kind: TrackKind, z: number): number {
    const at = this.spanAt(z)?.kind;
    if (kind === NARROW) return at === 'wall' ? TRACK.wall : at === 'ice' ? TRACK.ice : TRACK.narrow;
    return at === 'ice' ? TRACK.ice : TRACK.wide;
  }

  private set(z: number, wide: number, narrow: number, has: number): void {
    this.wx[z] = wide;
    this.nx[z] = narrow;
    this.has[z] = has;
  }

  // ---------------------------------------------------------------- the five

  private lay(c: Course, out: Span[]): void {
    const gaps: Gap[] = [];
    /** Where the two tracks are one: over a kicker and under its flight, and at a lip. */
    const meets: { z0: number; z1: number }[] = [];
    for (const l of c.ledges) {
      if (l.kind === 'step') continue;
      // (A leap comes down 90 m out and more; nobody rides the snow before that.)
      const to = l.kind === 'leap' ? l.z + 104 : l.z + 40;
      gaps.push({ z0: l.z + 1, z1: to });
      meets.push({ z0: l.z - 26, z1: to + 8 });
    }
    for (const k of c.lineKicks) meets.push({ z0: k.z - 14, z1: k.z + 12 });
    const authored: { z0: number; z1: number; kind: SpanKind; pipe?: Pipe; sec?: Section }[] = [];
    for (const p of c.pipes) authored.push({ z0: p.z0, z1: p.z1, kind: 'wall', pipe: p });
    let z = 0;
    while (z < c.finishZ) {
      const sec = c.section(z);
      if (sec.kind === 'fork') {
        // From where the channels are apart to where they are one again.
        let a = Math.floor(sec.z0);
        while (a < sec.z1 && Math.abs(c.shapeAt(a).shift) < 0.4) a++;
        let b = Math.floor(sec.z1);
        while (b < sec.z1 + 120 && Math.abs(c.shapeAt(b).shift) > 0.4 && !c.pipes.some((p) => b >= p.z0 && b < p.z1)) b++;
        if (b - a > 80) authored.push({ z0: a, z1: b, kind: 'fork', sec });
      } else if (sec.kind === 'terraces') authored.push({ z0: Math.ceil(sec.z0 + sec.blend), z1: Math.floor(sec.z1), kind: 'one', sec });
      z = sec.z1 + 0.01;
    }
    authored.sort((a, b) => a.z0 - b.z0);
    // What is left between them is parted into stretches of about TRACK.span, ends on the meeting places.
    const cuts: { z0: number; z1: number }[] = [...authored.map((a) => ({ z0: a.z0, z1: a.z1 })), ...meets].sort((a, b) => a.z0 - b.z0);
    const free: { z0: number; z1: number }[] = [];
    let from = FIRST;
    for (const cut of cuts) {
      if (cut.z0 - from >= TRACK.least) free.push({ z0: from, z1: cut.z0 });
      from = Math.max(from, cut.z1);
    }
    if (c.finishZ + 6 - from >= TRACK.least) free.push({ z0: from, z1: Math.floor(c.finishZ) + 6 });
    const all: KitSpan[] = authored.map((a) => ({ z0: a.z0, z1: a.z1, kind: a.kind, side: a.pipe ? (a.pipe.swing > 0 ? 1 : -1) : a.sec!.shape.shift > 0 ? -1 : 1 }));
    for (const f of free) {
      const n = Math.max(1, Math.round((f.z1 - f.z0) / TRACK.span));
      for (let k = 0; k < n; k++) all.push({ z0: Math.round(f.z0 + ((f.z1 - f.z0) * k) / n), z1: Math.round(f.z0 + ((f.z1 - f.z0) * (k + 1)) / n), kind: 'snow', side: 1 });
    }
    all.sort((a, b) => a.z0 - b.z0);
    let side: 1 | -1 = hash32(c.seed, 0x67a1) & 1 ? 1 : -1;
    all.forEach((s, index) => {
      // (From side to side down the hill, but two times in five the same side again: a rider reads it, never counts it.)
      if (s.kind === 'snow') {
        if (hash32(c.seed, index, 0x67a2) % 5 >= 2) side = side > 0 ? -1 : 1;
        s = { ...s, side };
      }
      out.push({ ...s, index });
    });

    // The lines, a metre at a time: the plain safe line, then each stretch's own way off it.
    for (let i = 0; i < this.wx.length; i++) {
      const x = c.plainSafeX(i);
      const under = gaps.some((g) => i > g.z0 && i < g.z1);
      this.set(i, x, x, i < 6 || under ? 0 : 1);
    }
    for (const s of out) {
      if (s.kind === 'wall') this.wall(c, s, c.pipes.find((p) => p.z0 === s.z0)!);
      else if (s.kind === 'fork') this.fork(c, s);
      else if (s.kind === 'one') this.one(s);
      else this.snow(c, s);
    }
    this.ease(c);
  }

  /** Rounds what the stretches' joins left sharp: each line off the course's middle, its mean over SOFT m either side, three times. */
  private ease(c: Course): void {
    const n = this.wx.length;
    const mid = new Float64Array(n);
    for (let i = 0; i < n; i++) mid[i] = c.centerX(i);
    for (const line of [this.wx, this.nx]) {
      let from = line.map((x, i) => x - mid[i]);
      for (let pass = 0; pass < 3; pass++) {
        const to = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          let sum = 0;
          let k = 0;
          for (let j = Math.max(0, i - SOFT); j <= Math.min(n - 1, i + SOFT); j++, k++) sum += from[j];
          to[i] = sum / k;
        }
        from = to;
      }
      for (let i = 0; i < n; i++) line[i] = mid[i] + from[i];
    }
  }

  /** Open ground, a street, a bridge or a tunnel: the wide one a little to one side, the narrow one well to the other. */
  private snow(c: Course, s: Span): void {
    const len = s.z1 - s.z0;
    // (The turns the tracks ask for grow with the mountain: at the top a beginner can hold the wide one.)
    const diff = c.difficulty(s.z0);
    const waveN = 92 - 8 * diff;
    const phase = (hash32(c.seed, s.index, 0x67a3) & 255) / 255;
    for (let i = s.z0; i <= s.z1 && i < this.wx.length; i++) {
      const u = (i - s.z0) / len;
      const b = bump(u);
      const base = this.wx[i];
      const cx = c.centerX(i);
      const hw = c.halfWidth(i);
      const solid = c.edgeLimit(i) < 1.5 ? 1.5 : 2.1;
      const most = Math.max(0, hw - solid);
      const w = -s.side * Math.min(4.5, Math.max(0, hw - 3.4)) + (1 + 0.8 * diff) * dsin(6.283185307179586 * (i / 128 + phase));
      const n = s.side * Math.min(most, 6.6) + (0.9 + 0.7 * diff) * dsin((6.283185307179586 * (i - s.z0)) / waveN);
      // (Its place is off the corridor's middle; it leaves the safe line and comes back to it by the bump.)
      this.wx[i] = base + (cx + w - base) * b;
      this.nx[i] = base + (cx + clamp(n, -most, most) - base) * b;
      if (b > 0.02) this.has[i] |= NARROW;
    }
  }

  /** A fork: the easy channel, and the ice in the other. */
  private fork(c: Course, s: Span): void {
    for (let i = s.z0; i <= s.z1 && i < this.wx.length; i++) {
      const shift = c.shapeAt(i).shift;
      const base = this.wx[i];
      const u = (i - s.z0) / (s.z1 - s.z0);
      const calm = bump(u, 0.2);
      this.nx[i] = base - 2 * shift + 0.5 * calm * dsin((6.283185307179586 * (i - s.z0)) / 70);
      this.wx[i] = base + 0.9 * calm * dsin((6.283185307179586 * (i - s.z0)) / 112);
      this.has[i] |= NARROW;
    }
  }

  /** A big wall: the wide one down the floor of the bend, the narrow one up the wall outside it. */
  private wall(c: Course, s: Span, p: Pipe): void {
    const len = p.z1 - p.z0;
    const top = clamp(len * 0.036, 5.5, 10);
    const side = p.swing > 0 ? 1 : -1;
    for (let i = s.z0; i <= s.z1 && i < this.wx.length; i++) {
      const u = (i - p.z0) / len;
      const cx = c.centerX(i);
      const k = c.pipeK(i);
      const b = smoothstep(0.04, 0.5, u) * (1 - smoothstep(0.66, 0.99, u));
      const floor = this.wx[i] + (cx - this.wx[i]) * k + 1.2 * k * dsin((6.283185307179586 * (i - p.z0)) / 104);
      this.wx[i] = floor;
      this.nx[i] = floor + (cx + side * (c.halfWidth(i) + top) - floor) * b;
      if (b > 0.02) this.has[i] |= NARROW;
    }
  }

  /** Terraces: one track down the steps, swinging, so each landing is aimed. */
  private one(s: Span): void {
    for (let i = s.z0; i <= s.z1 && i < this.wx.length; i++) {
      this.wx[i] += 1.5 * bump((i - s.z0) / (s.z1 - s.z0), 0.15) * dsin((6.283185307179586 * (i - s.z0)) / 122);
      this.nx[i] = this.wx[i];
    }
  }

  // ---------------------------------------------------------------- a new mountain's

  private fromKit(c: Course, out: Span[]): void {
    const kit = c.kit!;
    kit.trackSpans!(c).forEach((s, index) => out.push({ ...s, index }));
    for (let i = 0; i < this.wx.length; i++) {
      const x = c.plainSafeX(i);
      this.set(i, x, x, i < 6 ? 0 : WIDE);
    }
    for (const s of out) {
      if (s.kind === 'snow') this.snow(c, s);
      else
        for (let i = s.z0; i <= s.z1 && i < this.wx.length; i++) {
          const k = kit.tracks!(c, i, s);
          this.set(i, k.wide, k.narrow, (k.wideOn ? WIDE : 0) | (k.narrowOn ? NARROW : 0));
        }
    }
    this.ease(c);
  }
}

/** Fills what is left between a kit's own stretches with open ones of about TRACK.span, to `end`. */
export function fillSpans(seed: number, made: KitSpan[], end: number, kind: SpanKind = 'snow'): KitSpan[] {
  const out: KitSpan[] = [];
  let from = FIRST;
  let side: 1 | -1 = hash32(seed, 0x67a1) & 1 ? 1 : -1;
  let n = 0;
  const fill = (to: number): void => {
    if (to - from < TRACK.least) return;
    const parts = Math.max(1, Math.round((to - from) / TRACK.span));
    for (let k = 0; k < parts; k++) {
      if (hash32(seed, n++, 0x67a2) % 5 >= 2) side = side > 0 ? -1 : 1;
      out.push({ z0: Math.round(from + ((to - from) * k) / parts), z1: Math.round(from + ((to - from) * (k + 1)) / parts), kind, side });
    }
  };
  for (const s of [...made].sort((a, b) => a.z0 - b.z0)) {
    if (s.z0 < from) continue;
    fill(s.z0);
    out.push(s);
    from = s.z1;
  }
  fill(Math.round(end) + 6);
  return out;
}

/** A stretch's way out and back for a kit's own lines (kit.ts tracks). */
export { bump as partAt };

/** Whose track a sled at (x, z) is in: the narrow one first where they lie together at a meeting, or NONE. `held` is the one
 *  it is in now, which it keeps a little past its edge. */
export function trackUnder(plan: TrackPlan, x: number, z: number, held: TrackKind): TrackKind {
  const dn = plan.packed(NARROW, z) ? Math.abs(x - plan.narrowX(z)) : Infinity;
  const dw = plan.packed(WIDE, z) ? Math.abs(x - plan.wideX(z)) : Infinity;
  const half = plan.half(NARROW, z);
  const apart = Math.abs(plan.narrowX(z) - plan.wideX(z));
  // (Until they are a sled's width apart the pair is one wide track: nobody has chosen yet.)
  if (dn < half + (held === NARROW ? TRACK.lip : 0) && apart > 1.6) return NARROW;
  if (dw < plan.half(WIDE, z) + (held === WIDE ? TRACK.lip : 0)) return WIDE;
  if (dn < half) return NARROW;
  return NONE;
}

/** The gold a run rides on: what its rider's best rode on each stretch, as the record keeps it, two bits a stretch. */
export function packGold(picks: readonly number[]): Uint8Array {
  const out = new Uint8Array(Math.ceil(picks.length / 4));
  picks.forEach((p, i) => {
    out[i >> 2] |= (p & 3) << ((i & 3) * 2);
  });
  return out;
}

export function unpackGold(bytes: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < bytes.length * 4; i++) out.push((bytes[i >> 2] >> ((i & 3) * 2)) & 3);
  while (out.length && out[out.length - 1] === 0) out.pop();
  return out;
}

/** The most stretches a record's gold may name (bytes: a quarter of it). */
export const GOLD_MOST = 96;
