import { START_GATE_Z } from './charms';
import { CHUNK_LEN, type Course, type Obstacle } from './course';
import { RIDGE, driftsOf, rowsOf } from './gablefall';
import { boldX, gulliesOf, gullySpan, rimY } from './gullhaven';
import { planMoments } from './moments';
import { turnsOf, wallX } from './oldrun';
import { hash32 } from './prng';

// Round 11 (DECISIONS 435, notes/r11-mech1.md): the lamplit line and the ghosts' gift, the two rules a run opened by its
// record's bit 28 rides with (replay.ts; sim.ts SimConfig.mech). Without that bit nothing here is laid or read, and the
// sim runs round 10's statements in round 10's order (tests/five.test.ts, and every round 10 record replays to the hash
// it always had: tests/r11open.test.ts).
//
//   the lamplit line  Once a stage, five lamps hung through the tightest gap near the line, or along the mountain's own
//                     ground where it has its own way of riding (the Old Run's glaze, a Gullhaven gully's lip, a Gablefall
//                     ridge between chimneys). Take all five, clean, and a whole lantern lights at once. Only a hard hit
//                     puts it out (a bump that is more than a brush, a scrape, a ward, a fall), or a boost on the way, or
//                     a lamp missed. A lamp alone pays nothing. From run 6 (the record's bit 29).
//   the gift          Pass a ghost close while you ride clean and it lights your lantern, once a ghost (rivals.ts decides
//                     it from where both riders were, as it decided round 8's steal, and the same log token carries it):
//                     the steal's visible replacement, from run 1.
//
// The lines are laid from the course alone, from a stream of their own, so a Daily or a Cup hangs the same lines for
// every player, and no roll the course, the run or the bot makes moves. A run drops a line its own legend rides over (the
// roll is in the record). Pure: no DOM, render or audio imports.

/** The numbers a run rides with. The lab may turn them (scripts/r11); a game Sim never does, and once a record with the
 *  bit is out these are frozen with it: a change here is a change to how those records replay. */
export interface MechTune {
  /** What a lit line gives: lantern units (raw, the same for every sled) and points. */
  lineUnits: number;
  linePoints: number;
  /** What a ghost's gift gives. */
  giftUnits: number;
  giftPoints: number;
  /** A bump whose blow square to the thing hit is under this (m/s) is a brush: the line holds. */
  brush: number;
  /** How near a lamp counts as taken, along and across the run (metres). */
  reach: number;
}

export const MECH_TUNE: MechTune = {
  lineUnits: 100,
  linePoints: 600,
  giftUnits: 15,
  giftPoints: 150,
  brush: 5,
  reach: 1.4,
};

/** The run a save's lamplit lines arrive on (DECISIONS 435: from run 6, so a new player still meets them in the first
 *  ten; the gift is from run 1). The game decides it (app.ts); the record carries what it decided. */
export const LINES_RUN = 6;

/** What a run is opened with (SimConfig.mech): the gift always, the lines from run 6. */
export interface MechConfig {
  lines: boolean;
}

/** The ground a line is laid from. */
export type LineGround = 'gap' | 'edge' | 'glaze' | 'lip' | 'roof' | 'street';

/** A lamp: its middle (sim metres, y up), and how far above or below it a sled is still close enough. */
export interface Lamp {
  x: number;
  y: number;
  z: number;
  ry: number;
}

export interface LampLine {
  /** Its order down the course, 0 first. */
  index: number;
  stage: number;
  /** The side of the safe line it hangs (+1 right). */
  side: 1 | -1;
  ground: LineGround;
  lamps: readonly Lamp[];
  /** Hard things it threads: solid obstacles whose edge passes within 2 m of its path. */
  threads: number;
}

/** Why a line went out (the event's `why`), worst first in the order a tick's knocks are weighed. */
export type LineOut = 'fall' | 'ward' | 'bump' | 'scrape' | 'boost' | 'miss';
const OUT_ORDER: readonly LineOut[] = ['miss', 'boost', 'scrape', 'bump', 'ward', 'fall'];
/** A knock's weight (OUT_ORDER's index): 0 none or a miss. */
export function outWeight(w: LineOut): number {
  return OUT_ORDER.indexOf(w);
}
export function outOf(weight: number): LineOut {
  return OUT_ORDER[weight] ?? 'miss';
}

export const LAMPS = 5;
/** A gap line's (and a roof line's) lamps, metres apart: about a third of a second at speed, so each lamp's bell is a
 *  beat of its own and the line takes a second and a half. (8 m in the first build: "all five pass in about 1.5 s", "five
 *  lamps in about 0.6 s can't be counted at a glance", two of the three blind critics.) */
export const LINE_STEP = 13;
/** A lamp hangs this high over the ground it marks, and a sled there takes it from this far above or below. */
export const LAMP_HOVER = 1;
export const LAMP_RY = 1.2;

const SALT = 0x6d0c_b11e;
const SLED_R = 0.55;

// ---------------------------------------------------------------- where no line hangs

interface Band {
  z0: number;
  z1: number;
}

/** Stretches no line is hung in: the start, the square, every set piece, a leap's run to the lip, flight and landing,
 *  a kicker's flight, a charm gate's approach and a stage line's. (A legend is not here: it plays one run in ten, and a
 *  run whose legend rides over a line drops that line, MechState.) */
function busyOf(course: Course, gate0: number): Band[] {
  const out: Band[] = [{ z0: -1e9, z1: 300 }, { z0: course.finishZ - 160, z1: 1e9 }];
  for (const p of planMoments(course)) out.push({ z0: p.z0 - 30, z1: p.z1 + 10 });
  for (const l of course.leaps) out.push({ z0: l.z - 40, z1: l.land1 + 20 });
  // (Round 12, the window: the first gate where this run has it, from run 2 further down: sim.ts gate0.)
  for (const [i, z0] of course.charmGateZs.entries()) {
    const z = i === 0 ? gate0 : z0;
    out.push({ z0: z - 45, z1: z + 10 });
  }
  for (const s of course.stages) out.push({ z0: s.z1 - 20, z1: s.z1 + 10 });
  for (let k = 0; k * CHUNK_LEN < course.finishZ; k++) {
    // (A kicker off the line too: a rider who takes it is in the air over whatever stands past it.)
    for (const r of course.zones(k).ramps) out.push(r.online ? { z0: r.z - 15, z1: r.z + r.len + 50 } : { z0: r.z - 10, z1: r.z + r.len + 40 });
  }
  return out;
}

const busyAt = (busy: readonly Band[], z0: number, z1: number): boolean => busy.some((b) => b.z0 < z1 && b.z1 > z0);

/** Ground a sled stays on: along the path no crest sharp enough to throw a sled at 35 m/s into the air (the sim's launch
 *  is the ground falling away faster than 1.5 g; at 35 m/s that is a second difference under -0.048 over 2 m steps). */
function smooth(course: Course, xAt: (z: number) => number, z0: number, z1: number): boolean {
  for (let z = z0; z <= z1; z += 2) {
    const d2 = course.ground(xAt(z - 2), z - 2) - 2 * course.ground(xAt(z), z) + course.ground(xAt(z + 2), z + 2);
    if (d2 < -0.04) return false;
  }
  return true;
}

/** The solid things standing from z0 to z1, nearest end first (the soft ones a sled rides through are left out). */
function solidsOf(course: Course, z0: number, z1: number): Obstacle[] {
  const out: Obstacle[] = [];
  for (let k = Math.max(0, Math.floor(z0 / CHUNK_LEN) - 1); k * CHUNK_LEN <= z1 + CHUNK_LEN; k++) for (const o of course.chunk(k).obstacles) if (!o.soft) out.push(o);
  out.sort((a, b) => Math.min(a.z, a.z2) - Math.min(b.z, b.z2));
  return out;
}

/** The edge gap from a sled at (x, z) to obstacle o (a log as its segment). (sqrt, never hypot: the sim keeps to what
 *  every engine computes to the bit, tests/purity.test.ts.) */
function gapTo(o: Obstacle, x: number, z: number): number {
  let px = o.x;
  let pz = o.z;
  if (o.x2 !== o.x || o.z2 !== o.z) {
    const ex = o.x2 - o.x;
    const ez = o.z2 - o.z;
    const t = Math.max(0, Math.min(1, ((x - o.x) * ex + (z - o.z) * ez) / (ex * ex + ez * ez)));
    px = o.x + ex * t;
    pz = o.z + ez * t;
  }
  return Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz)) - o.r - SLED_R;
}

const groundLamp = (course: Course, x: number, z: number): Lamp => ({ x, y: course.ground(x, z) + LAMP_HOVER, z, ry: LAMP_RY });

// ---------------------------------------------------------------- the five (and every Daily and Cup): the tightest gap

/** The offsets from the safe line a gap line may hang at, either side. */
const OFFS: readonly number[] = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5];

/** A stage's path samples, a metre apart from z0: for each column (an offset on a side, OFFS by side), whether a sled
 *  there would touch something or leave the corridor, and which hard things it would pass within 2 m of. Read once a
 *  stage, so every window of the search reads it instead of the course (round 11: from 9 to 33 ms a course to 1 or 2). */
interface Samples {
  z0: number;
  n: number;
  sx: Float64Array;
  /** Per sample and column (sample * 16 + column): 1 where the path is not open. */
  bad: Uint8Array;
  /** Per sample and column: the ids passed close, or null. */
  near: (number[] | null)[];
}

function samplesOf(course: Course, z0: number, z1: number): Samples {
  const n = Math.max(0, Math.ceil(z1 - z0) + 1);
  const cols = OFFS.length * 2;
  const sx = new Float64Array(n);
  const bad = new Uint8Array(n * cols);
  const near: (number[] | null)[] = new Array(n * cols).fill(null);
  for (let i = 0; i < n; i++) {
    const z = z0 + i;
    sx[i] = course.safeX(z);
    // (Course.edgeExcess, read once a metre: the distance past the corridor's edge, |x - centre| - half-width.)
    const cx = course.centerX(z);
    const hw = course.halfWidth(z);
    for (let c = 0; c < cols; c++) {
      const x = sx[i] + (c < OFFS.length ? -1 : 1) * OFFS[c % OFFS.length];
      if (Math.abs(x - cx) - hw > -0.8) bad[i * cols + c] = 1;
    }
  }
  // Each hard thing marks the samples it stands beside (within its reach along the run, and in reach of an offset across).
  for (const o of solidsOf(course, z0 - 4, z1 + 4)) {
    const half = Math.abs(o.z2 - o.z) / 2 + o.r + 3;
    const mid = (o.z + o.z2) / 2;
    const i0 = Math.max(0, Math.ceil(mid - half - z0));
    const i1 = Math.min(n - 1, Math.floor(mid + half - z0));
    for (let i = i0; i <= i1; i++) {
      const z = z0 + i;
      const ox = Math.min(o.x, o.x2) - o.r;
      const ox1 = Math.max(o.x, o.x2) + o.r;
      if (ox > sx[i] + OFFS[OFFS.length - 1] + 2.6 || ox1 < sx[i] - OFFS[OFFS.length - 1] - 2.6) continue;
      for (let c = 0; c < cols; c++) {
        const k = i * cols + c;
        if (bad[k]) continue;
        const g = gapTo(o, sx[i] + (c < OFFS.length ? -1 : 1) * OFFS[c % OFFS.length], z);
        if (g < 0.5) bad[k] = 1;
        else if (g < 2) (near[k] ??= []).push(o.id);
      }
    }
  }
  return { z0, n, sx, bad, near };
}

/** A stage's gap line: the window (in 10 m steps through the stage's middle) and offset whose path threads the most hard
 *  things within 0.5 to 2 m of its edge with nothing nearer, ties to the seeded draw; `need` threaded at least. */
function gapLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }, sm: Samples, need: number): LampLine | null {
  const len = st.z1 - st.z0;
  const span = (LAMPS - 1) * LINE_STEP;
  const cols = OFFS.length * 2;
  let best: LampLine | null = null;
  let bestKey = -1;
  const hit = new Set<number>();
  for (let z0 = st.z0 + len * 0.1; z0 + span < st.z1 - len * 0.05; z0 += 10) {
    // (Seventy metres clear before it: two seconds to line up, out of a set piece or off a kicker.)
    if (busyAt(busy, z0 - 70, z0 + span + 10)) continue;
    const hw = course.halfWidth(z0);
    const i0 = Math.round(z0 - 10 - sm.z0);
    for (let c = 0; c < cols; c++) {
      const side: 1 | -1 = c < OFFS.length ? -1 : 1;
      const off = OFFS[c % OFFS.length];
      if (off > hw - 1.5) continue;
      hit.clear();
      let ok = true;
      for (let i = i0; i <= i0 + span + 14 && ok; i++) {
        if (i < 0 || i >= sm.n || sm.bad[i * cols + c]) ok = false;
        else for (const id of sm.near[i * cols + c] ?? []) hit.add(id);
      }
      if (!ok || hit.size < need) continue;
      const key = hit.size * 4 + (hash32(course.seed, SALT ^ 0x515, st.index, Math.round(z0), side, Math.round(off * 2)) & 3);
      const xAt = (z: number): number => course.safeX(z) + side * off;
      if (key <= bestKey || !smooth(course, xAt, z0 - 30, z0 + span + 2)) continue;
      bestKey = key;
      const lamps: Lamp[] = [];
      for (let k = 0; k < LAMPS; k++) lamps.push(groundLamp(course, xAt(z0 + k * LINE_STEP), z0 + k * LINE_STEP));
      best = { index: 0, stage: st.index, side, ground: 'gap', lamps, threads: hit.size };
    }
  }
  return best;
}

/** With no gap to thread in its stage, a line along the bank's edge instead, where a scrape puts it out. */
function edgeLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }): LampLine | null {
  const len = st.z1 - st.z0;
  const span = (LAMPS - 1) * LINE_STEP;
  for (let z0 = st.z0 + len * 0.1; z0 + span < st.z1 - len * 0.05; z0 += 10) {
    if (busyAt(busy, z0 - 70, z0 + span + 10)) continue;
    for (const side of [-1, 1] as const) {
      const off = course.halfWidth(z0) - 1.8;
      if (off < 1.5) continue;
      const xAt = (z: number): number => course.safeX(z) + side * off;
      let ok = true;
      for (let z = z0 - 10; z <= z0 + span + 4 && ok; z += 1) if (course.edgeExcess(xAt(z), z) > -0.8 || hazardNear(course, xAt(z), z)) ok = false;
      if (!ok || !smooth(course, xAt, z0 - 30, z0 + span + 2)) continue;
      const lamps: Lamp[] = [];
      for (let k = 0; k < LAMPS; k++) lamps.push(groundLamp(course, xAt(z0 + k * LINE_STEP), z0 + k * LINE_STEP));
      return { index: 0, stage: st.index, side, ground: 'edge', lamps, threads: 0 };
    }
  }
  return null;
}

/** Something hard within half a metre of a sled at (x, z). */
function hazardNear(course: Course, x: number, z: number): boolean {
  const ci = Math.floor(z / CHUNK_LEN);
  for (let k = ci - 1; k <= ci + 1; k++) {
    if (k < 0) continue;
    for (const o of course.chunk(k).obstacles) if (!o.soft && Math.abs((o.z + o.z2) / 2 - z) <= Math.abs(o.z2 - o.z) / 2 + o.r + 3 && gapTo(o, x, z) < 0.5) return true;
  }
  return false;
}

// ---------------------------------------------------------------- the Old Run: the top of the glaze

/** Where up a bend's outside wall the lamps hang (0 the floor's edge, 1 the lip): the glaze's top, just under the lip,
 *  where only a sled carrying its speed through the bend settles, and a scrape on the lip is a hand's width away. */
export const GLAZE_LAMP_U = 0.86;

/** Round 12, the window (notes/r12-f3.md, "The lines and the street"): the glaze line where the glaze's riders go. At
 *  round 11's place (GLAZE_LAMP_U across the bend's middle half) no lab pilot or bot of the window took its first lamp
 *  in 48 rides: at a quarter of the way round the riders are still on the floor, and across the middle half they hold
 *  0.5 to 0.7 of the wall, not 0.86. Inside the window the five lamps stand from GLAZE_W_FROM to GLAZE_W_TO of the
 *  bend's length, each at the height of GLAZE_W_U (of the way across the wall, 0 its foot, 1 its lip): up the wall as
 *  the bend begins to hold a sled, highest just past its middle, and down again as it eases, a little over where the
 *  middle of those 48 rode (f3-lines.ts's profile). The same bend is chosen; a run without the window hangs round 11's
 *  line. (The critics' recheck: the third lamp stood at 0.7, 1.2 m along and 0.15 m across from the bend's fourth gold
 *  spark (oldrun.ts lights, at 0.67), so a paper lamp hung on a spark. At 0.8 it stands 0.6 m higher across the wall
 *  and the same 48 rides light the line as before, lamp for lamp: shots/r12/f3/glaze, batch6.log.) */
export const GLAZE_W_FROM = 0.34;
export const GLAZE_W_TO = 0.85;
export const GLAZE_W_U: readonly number[] = [0.4, 0.66, 0.8, 0.56, 0.42];

/** A stage's glaze line: through the deepest free bend whose outside wall carries the glaze, its five lamps across the
 *  bend's held middle at GLAZE_LAMP_U, ties to the seeded draw (inside the window, where its riders go: GLAZE_W_U). */
function glazeLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }, window = false): LampLine | null {
  let best: LampLine | null = null;
  let bestKey = -Infinity;
  for (const t of turnsOf(course)) {
    // (A bend of radius 140 or tighter stands a wall of 3 m or more, the glaze's; the lamps across its middle half.)
    if (t.r > 110) continue;
    // (Only across the held middle: in a bend's ease the wall carries a sled lower, and the glaze's top is out of reach,
    // as spreading them there showed. The Old Run's bend is long: they stand about 13 m apart, as a gap line's do.)
    const a = t.z0 + t.len * (window ? GLAZE_W_FROM : 0.25);
    const b = t.z0 + t.len * (window ? GLAZE_W_TO : 0.75);
    const step = (b - a) / (LAMPS - 1);
    if (step < 5 || a < st.z0 || b > st.z1 || busyAt(busy, a - 40, b + 10)) continue;
    const key = -t.r + (hash32(course.seed, SALT ^ 0x61a, st.index, Math.round(t.z0)) & 3);
    if (key <= bestKey) continue;
    bestKey = key;
    const lamps: Lamp[] = [];
    for (let k = 0; k < LAMPS; k++) {
      const z = a + k * step;
      const u = window ? GLAZE_W_U[k] : GLAZE_LAMP_U;
      const x = wallX(course, z, t.side, u);
      const y = course.ground(x, z);
      // (On a wall this steep a sled a metre lower across it is well over a metre lower: the reach up and down is the
      // wall's own rise over a metre either side, so the lamp is as near across the wall as on flat snow.)
      const up = Math.abs(course.ground(wallX(course, z, t.side, u + 0.2), z) - y);
      const dn = Math.abs(y - course.ground(wallX(course, z, t.side, u - 0.2), z));
      lamps.push({ x, y: y + LAMP_HOVER, z, ry: Math.max(LAMP_RY, 0.7 + Math.max(up, dn)) });
    }
    best = { index: 0, stage: st.index, side: t.side, ground: 'glaze', lamps, threads: 0 };
  }
  return best;
}

// ---------------------------------------------------------------- Gullhaven: off a gully's lip

/** A lip line's lamps, metres from the lip and over the ground (the shelf's) or the rim's line held on over the mouth:
 *  two on the bold line along the shelf to the lip, then three rising over the mouth along the flight of a sled that
 *  pops off the lip into the sea wind (the lab's pilots, popping at 24 to 41 m/s, pass 1.5, 3.8 and 5.7 m over the rim's
 *  line there, within 0.6 m of each other). A sled that only rolls off the lip drops under the first of them. */
export const LIP_LAMPS: readonly { dz: number; hover: number }[] = [
  { dz: -18, hover: LAMP_HOVER },
  { dz: -6, hover: LAMP_HOVER },
  { dz: 8, hover: 2.0 },
  { dz: 17, hover: 4.3 },
  { dz: 26, hover: 6.2 },
];
/** Over the mouth, a lamp's reach up and down: a flight's height wanders more than a sled's on the snow. */
export const LIP_RY = 1.6;

/** A stage's lip line: off the lip of a free gully (not the Great Geo, the set piece's), the gully whose cliff is tallest,
 *  ties to the seeded draw. */
function lipLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }): LampLine | null {
  let best: LampLine | null = null;
  let bestKey = -Infinity;
  for (const g of gulliesOf(course)) {
    const sp = gullySpan(g);
    if (g.great || g.zL < st.z0 || g.zL > st.z1 || busyAt(busy, sp.z0, g.zL + g.column)) continue;
    const key = g.cliff * 4 + (hash32(course.seed, SALT ^ 0x119, st.index, Math.round(g.zL)) & 3);
    if (key <= bestKey) continue;
    bestKey = key;
    const lamps: Lamp[] = LIP_LAMPS.map(({ dz, hover }) => {
      const z = g.zL + dz;
      const x = boldX(course, g, z);
      return dz <= 0 ? groundLamp(course, x, z) : { x, y: rimY(course, g, z) + hover, z, ry: LIP_RY };
    });
    best = { index: 0, stage: st.index, side: 1, ground: 'lip', lamps, threads: 0 };
  }
  return best;
}

// ---------------------------------------------------------------- Gablefall: a ridge between chimneys

/** A stage's roof line: five lamps along a row's ridge, each on a house's roof (clear of its ends, so never over an
 *  alley or a step), on the row the last corner drift before it climbs to (a rider who comes up from the street there
 *  is on the line's row), through the window threading the most chimneys, ties to the seeded draw. Each row's ridge is
 *  read once, a metre apart, as the gap lines' paths are. */
function roofLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }): LampLine | null {
  const span = (LAMPS - 1) * LINE_STEP;
  let best: LampLine | null = null;
  let bestKey = -1;
  for (const row of rowsOf(course)) {
    const z0r = Math.ceil(Math.max(row.z0, st.z0));
    const z1r = Math.floor(Math.min(row.z1, st.z1));
    const n = z1r - z0r + 1;
    if (n < span + 4) continue;
    const xAt = (z: number): number => course.centerX(z) + row.side * RIDGE;
    // Per metre: on a house's roof clear of its ends, a chimney too near, and the chimneys passed close.
    const roof = new Uint8Array(n);
    const bad = new Uint8Array(n);
    const near: (number[] | null)[] = new Array(n).fill(null);
    for (const p of row.pieces) {
      if (p.kind !== 'house') continue;
      for (let i = Math.max(0, Math.ceil(p.z0 + 1.5 - z0r)); i < n && z0r + i <= p.z1 - 1.5; i++) roof[i] = 1;
    }
    for (const o of solidsOf(course, z0r, z1r)) {
      const i0 = Math.max(0, Math.ceil(Math.min(o.z, o.z2) - o.r - 3 - z0r));
      const i1 = Math.min(n - 1, Math.floor(Math.max(o.z, o.z2) + o.r + 3 - z0r));
      for (let i = i0; i <= i1; i++) {
        const g = gapTo(o, xAt(z0r + i), z0r + i);
        if (g < 0.4) bad[i] = 1;
        else if (g < 2.5) (near[i] ??= []).push(o.id);
      }
    }
    const hit = new Set<number>();
    for (let i = 2; i + span < n - 2; i += 2) {
      const z0 = z0r + i;
      // (Forty metres clear before it: a rider is on the roofs by then, or not.)
      if (busyAt(busy, z0 - 40, z0 + span + 10)) continue;
      let ok = true;
      for (let k = 0; k < LAMPS && ok; k++) ok = roof[i + k * LINE_STEP] === 1;
      hit.clear();
      for (let j = i; j <= i + span && ok; j++) {
        if (bad[j]) ok = false;
        else for (const id of near[j] ?? []) hit.add(id);
      }
      if (!ok) continue;
      let up = 0;
      for (const d of driftsOf(course)) if (d.z1 <= z0 - 10) up = d.side;
      const key = (up === row.side ? 1000 : 0) + hit.size * 4 + (hash32(course.seed, SALT ^ 0x2f0, st.index, z0, row.side) & 3);
      if (key <= bestKey) continue;
      bestKey = key;
      const lamps: Lamp[] = [];
      for (let k = 0; k < LAMPS; k++) lamps.push(groundLamp(course, xAt(z0 + k * LINE_STEP), z0 + k * LINE_STEP));
      best = { index: 0, stage: st.index, side: row.side, ground: 'roof', lamps, threads: hit.size };
    }
  }
  return best;
}

/** Round 12, the window (DECISIONS 454, notes/r12-f2.md decision 10, notes/r12-f3.md "The lines and the street"):
 *  Gablefall's street between Market Day and the Washing Lines pays a rider who dropped to it nothing for seconds at a
 *  time. Inside the window one line more hangs there, down the cobbles: five lamps STREET_OFF m off the street's middle
 *  on the side of the next corner drift up to the roofs, the last STREET_LEAD m short of the drift's foot, so a rider
 *  who lights it is lined up for the way back up. (A line leaning out from the middle toward the drift, 0.9 m a lamp,
 *  was lit by 2 of 48 rides that met it: the bots' steering lags a lean by about a metre. At a steady 1.5 m, the
 *  smallest of a gap line's offsets, a bot that goes for it lights it, and a rider who keeps the middle takes none.)
 *  The line stands in the first place past Market Day with seventy metres clear before it, as a gap line's, clear of
 *  the stage's roof line by forty metres, on street the whole way and clear of everything standing there. */
export const STREET_LEAD = 12;
export const STREET_OFF = 1.5;

/** A stage's street line (Gablefall, inside the window), or null where the stage holds no street between Market Day and
 *  the Washing Lines, or no drift to lead to. `taken` the lines already laid in the stage. */
function streetLine(course: Course, busy: readonly Band[], st: { index: number; z0: number; z1: number }, taken: readonly LampLine[]): LampLine | null {
  const plays = planMoments(course);
  const market = plays.find((p) => p.verb === 'awnings');
  const washing = plays.find((p) => p.verb === 'washing');
  if (!market || !washing) return null;
  const span = (LAMPS - 1) * LINE_STEP;
  const clearOf = (z0: number, z1: number): boolean => taken.every((l) => l.lamps[LAMPS - 1].z + 10 < z0 - 40 || l.lamps[0].z - 40 > z1 + 10);
  for (const d of driftsOf(course)) {
    const last = d.z0 - STREET_LEAD;
    const z0 = last - span;
    if (z0 < market.z1 || last > washing.z0 || z0 < st.z0 || last > st.z1) continue;
    if (busyAt(busy, z0 - 70, last + 10) || !clearOf(z0, last)) continue;
    const xAt = (z: number): number => course.centerX(z) + d.side * STREET_OFF;
    let ok = true;
    for (let z = z0 - 10; z <= last + 4 && ok; z += 1) if (course.streetAt(z) === null) ok = false;
    if (!ok || !smooth(course, xAt, z0 - 30, last + 2)) continue;
    for (const o of solidsOf(course, z0 - 10, last + 4)) for (let z = z0 - 10; z <= last + 4 && ok; z += 1) if (gapTo(o, xAt(z), z) < 0.4) ok = false;
    if (!ok) continue;
    const lamps: Lamp[] = [];
    for (let k = 0; k < LAMPS; k++) lamps.push(groundLamp(course, xAt(z0 + k * LINE_STEP), z0 + k * LINE_STEP));
    return { index: 0, stage: st.index, side: d.side, ground: 'street', lamps, threads: 0 };
  }
  return null;
}

// ---------------------------------------------------------------- every mountain

const lineCache = new WeakMap<Course, LampLine[]>();
/** Round 12, the window: the lines of a window run (and of one whose first gate stands elsewhere), by the first gate's
 *  z and the window. */
const windowCache = new WeakMap<Course, Map<string, LampLine[]>>();

/** The lamplit lines on a course, once a stage where it has room: from the mountain's own ground (the Old Run's glaze,
 *  Gullhaven's gully lips, Gablefall's ridges), or on the five, a Daily and a Cup through the tightest gap (threading
 *  two hard things, else one, else along the bank's edge). Pure in the course, laid once and kept. Round 12, the
 *  window (`window`, the record's bit 30): the lines stand clear of the first gate where the run has it (`gate0`), the
 *  Old Run's glaze line hangs where its riders go (GLAZE_W_U), and Gablefall's street holds one line more (streetLine).
 *  Without the window, round 11's lines, every lamp where it was. */
export function lampLines(course: Course, gate0 = START_GATE_Z, window = false): readonly LampLine[] {
  const own = window || gate0 !== START_GATE_Z;
  const key = `${gate0}${window ? 'w' : ''}`;
  let byKey = own ? windowCache.get(course) : undefined;
  if (own && !byKey) windowCache.set(course, (byKey = new Map()));
  const hit = own ? byKey!.get(key) : lineCache.get(course);
  if (hit) return hit;
  const busy = busyOf(course, gate0);
  const kit = course.kit?.id ?? null;
  const out: LampLine[] = [];
  for (const st of course.stages) {
    let line: LampLine | null;
    if (kit === 'oldrun') line = glazeLine(course, busy, st, window);
    else if (kit === 'gullhaven') line = lipLine(course, busy, st);
    else if (kit === 'gablefall') line = roofLine(course, busy, st);
    else {
      const len = st.z1 - st.z0;
      const sm = samplesOf(course, Math.floor(st.z0 + len * 0.1) - 10, Math.ceil(st.z1 - len * 0.05) + 4);
      line = gapLine(course, busy, st, sm, 2) ?? gapLine(course, busy, st, sm, 1) ?? edgeLine(course, busy, st);
    }
    // (Round 12, the window: Gablefall's street line, laid after the stage's roof line so that stays where it was, and
    // the stage's lines in order down the run.)
    const street = window && kit === 'gablefall' ? streetLine(course, busy, st, line ? [line] : []) : null;
    for (const l of [line, street].filter((q): q is LampLine => q !== null).sort((p, q) => p.lamps[0].z - q.lamps[0].z)) {
      l.index = out.length;
      out.push(l);
    }
  }
  if (own) byKey!.set(key, out);
  else lineCache.set(course, out);
  return out;
}

/** A run's rules as they stand (Sim.mx): the lines standing this run, where the rider is on them, and the gifts given. */
export class MechState {
  readonly t: MechTune;
  /** The lines this run: none before run 6 (the record's bit 29 unset), and none where this run's legend rides (a
   *  runner or a ribbon on the run; a legend in the sky leaves the snow to the line). */
  readonly lines: readonly LampLine[];
  /** The next line down the run, and the next lamp on it (-1: out, until the rider is past its last lamp). */
  lineAt = 0;
  lampAt = 0;
  /** The hardest blow of a bump this tick (sim.ts collide), read and cleared by the line's step; the last tick's, kept
   *  for the lab (scripts/r11/mech-knocks.ts; never hashed). */
  vn = 0;
  lastVn = 0;
  /** Gifts given this run. */
  gifts = 0;
  /** The lab's count (scripts/r11): lines met (a first lamp taken), lit, out (by why), lamps taken, units lit. */
  readonly stats = { met: 0, lit: 0, out: 0, lamps: 0, lineUnits: 0, gifts: 0, giftUnits: 0, outs: { fall: 0, ward: 0, bump: 0, scrape: 0, boost: 0, miss: 0 } as Record<LineOut, number> };

  constructor(course: Course, cfg: MechConfig, legend: { z0: number; z1: number; kind: string } | null, tune?: Partial<MechTune>, gate0 = START_GATE_Z, window = false) {
    this.t = tune ? { ...MECH_TUNE, ...tune } : MECH_TUNE;
    // (Round 12, the window: the lines stand clear of the first gate where this run has it, and the window's own lines on
    // Gablefall and the Old Run.)
    const all = cfg.lines ? lampLines(course, gate0, window) : [];
    this.lines = legend && legend.kind !== 'sky' ? all.filter((l) => l.lamps[LAMPS - 1].z + 10 < legend.z0 || l.lamps[0].z - 70 > legend.z1) : all;
  }
}
