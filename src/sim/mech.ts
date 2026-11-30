import { CHUNK_LEN, type Course } from './course';
import { hash32, hashFloat } from './prng';
import { planLegends, planMoments } from './moments';

// Round 11, milestone 0 (the mech0 lane, notes/r11-mech0.md): three candidate mechanics prototyped on the real sim for
// the headless lab, behind SimConfig.mech. Nothing in the game builds a Sim with it, and with it absent sim.ts runs the
// same statements in the same order as round 10 (tests/five.test.ts holds the five, the Dailies and every roll). Every
// placement here comes from a stream of its own (hash32 of the course's seed and a salt of this file's), so no roll the
// course, the run or the bot makes moves. Milestone 3 builds the chosen one from this and the notes.
//
//   moths      Snow moths. Two rows of three across the run a stage, on open snow. One taken (one a row) gives a short
//              power, rolled from the course's seed, the run's roll seed, the row and the lane, weighted by how the run
//              is going (a fall not yet ridden off, or the pace against the mountain's own cruise): a gust (speed, the
//              sled solid), a cloak (the next hit is a stumble and the lantern is kept) or a lure (lights come to you).
//   gifts      The ghosts' gift. Pass a ghost close and it lights your lantern, once a ghost. Decided outside the sim
//              from where both riders were, as rivals.ts decides a steal (GiftWatch below), and given by `Sim.gift`
//              as a log token would give it: it is the steal, widened and paid once a ghost, and replaces it.
//   risk       The lamplit line. Once a stage, five lamps hung through the tightest gap near the line. All five taken
//              clean light a whole lantern at once; a lamp missed, or a bump, a ward, a fall or a dash on the way, puts
//              the rest out.
//   comboPays  Not a candidate: the brief's section 8 item 5, measured beside them. A banked combo lights a share of a
//              lantern (raw units, the same for every sled): `comboPays` units for every 100 points, up to comboCap.
//
// Pure: no DOM, render or audio imports.

export type MechKind = 'moths' | 'gifts' | 'risk';

/** The numbers a lab sweep may turn (MECH_TUNE holds the prototype's). */
export interface MechTune {
  /** Moths: rows a stage, the lanes' spacing, how near counts as taken. */
  mothRows: number;
  mothLane: number;
  mothReach: number;
  /** The roll's weights (gust, cloak, lure) for a rider in front, in the middle and at the back. */
  weights: readonly (readonly [number, number, number])[];
  /** A rider is at the back with a fall in the last 15 s, or under `backPace` of the mountain's cruise since the gate
   *  (its first three seconds, the push off the gate, left out); in front at `frontPace` or over. */
  backPace: number;
  frontPace: number;
  /** Gust: how long, the speed it adds over half a second, the drag it leaves, how far over the cap it may run. */
  gustTicks: number;
  gustBoost: number;
  gustDrag: number;
  gustCap: number;
  /** Cloak: how long it waits for a hit, the speed a stumble keeps. */
  cloakTicks: number;
  cloakKeep: number;
  /** Lure: how long, and how far a light comes from. */
  lureTicks: number;
  lureReach: number;
  /** Gifts: how near a pass counts (centre to centre across the run), what it lights, its points, the most a run. */
  giftDx: number;
  giftUnits: number;
  giftPoints: number;
  giftMax: number;
  /** Risk: the lamps, their spacing, how near counts as taken, what the line lights. */
  riskLamps: number;
  riskStep: number;
  riskReach: number;
  riskUnits: number;
  riskPoints: number;
  /** Combo pays: the most a banked combo lights (units). */
  comboCap: number;
}

export const MECH_TUNE: MechTune = {
  mothRows: 2,
  mothLane: 3.6,
  mothReach: 1.6,
  weights: [
    [0.2, 0.3, 0.5],
    [0.35, 0.35, 0.3],
    [0.5, 0.35, 0.15],
  ],
  backPace: 0.9,
  frontPace: 1.25,
  gustTicks: 150,
  gustBoost: 5,
  gustDrag: 0.6,
  gustCap: 3,
  cloakTicks: 600,
  cloakKeep: 0.9,
  lureTicks: 360,
  lureReach: 6,
  giftDx: 1.5,
  giftUnits: 15,
  giftPoints: 150,
  giftMax: 8,
  riskLamps: 5,
  riskStep: 8,
  riskReach: 1.4,
  riskUnits: 100,
  riskPoints: 600,
  comboCap: 50,
};

export interface MechConfig {
  /** Which candidate stands. Absent: none (only comboPays, if set). */
  kind?: MechKind;
  /** Lantern units a banked combo lights for every 100 points (section 8 item 5). Absent or 0: none. */
  comboPays?: number;
  tune?: Partial<MechTune>;
}

export const POWER_NONE = 0;
export const POWER_GUST = 1;
export const POWER_CLOAK = 2;
export const POWER_LURE = 3;
export const POWER_NAMES = ['none', 'gust', 'cloak', 'lure'] as const;

/** Ids the mechanics' own lights would carry (clear of the course's, a storm's, a path's and a legend's). */
export const MOTH_ID0 = 30_000_000;
export const RISK_ID0 = 31_000_000;

export interface Moth {
  lane: -1 | 0 | 1;
  x: number;
  z: number;
  /** Over the ground at x, z. */
  hover: number;
}

export interface MothRow {
  index: number;
  stage: number;
  z: number;
  moths: Moth[];
}

export interface RiskLine {
  index: number;
  stage: number;
  /** The side of the safe line it hangs (+1 right). */
  side: 1 | -1;
  lamps: { x: number; z: number; hover: number }[];
  /** Hazards it threads: solid obstacles whose edge passes within 2 m of its path. */
  threads: number;
  /** Hung along the bank's edge (no gap to thread in its stage). */
  edge: boolean;
}

const SALT = 0x6d0c_b11e;
const SLED_R = 0.55;

/** Edge gap from (x, z) to the nearest solid obstacle within reach (Infinity for none), logs as segments. */
export function hazardGap(course: Course, x: number, z: number): number {
  let best = Infinity;
  const ci = Math.floor(z / CHUNK_LEN);
  for (let k = ci - 1; k <= ci + 1; k++) {
    if (k < 0) continue;
    for (const o of course.chunk(k).obstacles) {
      if (o.soft) continue;
      let px = o.x;
      let pz = o.z;
      if (o.x2 !== o.x || o.z2 !== o.z) {
        const ex = o.x2 - o.x;
        const ez = o.z2 - o.z;
        const t = Math.max(0, Math.min(1, ((x - o.x) * ex + (z - o.z) * ez) / (ex * ex + ez * ez)));
        px = o.x + ex * t;
        pz = o.z + ez * t;
      }
      // (sqrt, never hypot: the sim keeps to what every engine computes to the bit, tests/purity.test.ts.)
      const d = Math.sqrt((x - px) * (x - px) + (z - pz) * (z - pz)) - o.r - SLED_R;
      if (d < best) best = d;
    }
  }
  return best;
}

/** Stretches no mechanic is hung in: the start, the square, set pieces and legends, a leap's run to the lip, flight
 *  and landing, an online kicker's flight, a charm gate's approach and a stage line's. */
function busyOf(course: Course): { z0: number; z1: number }[] {
  const out: { z0: number; z1: number }[] = [{ z0: -1e9, z1: 300 }, { z0: course.finishZ - 160, z1: 1e9 }];
  for (const p of planMoments(course)) out.push({ z0: p.z0 - 30, z1: p.z1 + 10 });
  for (const l of planLegends(course)) if (l) out.push({ z0: l.z0 - 20, z1: l.z1 + 10 });
  for (const l of course.leaps) out.push({ z0: l.z - 40, z1: l.land1 + 20 });
  for (const z of course.charmGateZs) out.push({ z0: z - 45, z1: z + 10 });
  for (const s of course.stages) out.push({ z0: s.z1 - 20, z1: s.z1 + 10 });
  for (let k = 0; k * CHUNK_LEN < course.finishZ; k++) {
    // (A kicker off the line too: a rider who takes it is in the air over whatever stands past it.)
    for (const r of course.zones(k).ramps) out.push(r.online ? { z0: r.z - 15, z1: r.z + r.len + 50 } : { z0: r.z - 10, z1: r.z + r.len + 40 });
  }
  return out;
}

const busyAt = (busy: readonly { z0: number; z1: number }[], z0: number, z1: number): boolean => busy.some((b) => b.z0 < z1 && b.z1 > z0);

/** Ground a sled stays on: along the path no crest sharp enough to throw a sled at 35 m/s into the air (the sim's launch
 *  is the ground falling away faster than 1.5 g; at 35 m/s that is a second difference under -0.048 over 2 m steps). A
 *  moth or a lamp over a roller, a mogul or a drop is one a rider flies past. */
function smooth(course: Course, xAt: (z: number) => number, z0: number, z1: number): boolean {
  for (let z = z0; z <= z1; z += 2) {
    const d2 = course.ground(xAt(z - 2), z - 2) - 2 * course.ground(xAt(z), z) + course.ground(xAt(z + 2), z + 2);
    if (d2 < -0.04) return false;
  }
  return true;
}

/** Open snow for a moth: inside the corridor, and no hard thing within 2 m of a sled riding to it. */
function openFor(course: Course, x: number, z: number): boolean {
  if (course.edgeExcess(x, z) > -1) return false;
  for (const dz of [-6, -3, 0, 3]) if (hazardGap(course, x, z + dz) < 2) return false;
  return true;
}

const rowCache = new WeakMap<Course, MothRow[]>();

/** The moths' rows on a course: `rows` a stage, each aimed at a seeded place in its share of the stage, then put on the
 *  nearest spot of the stage (6 m steps, no draw) where the middle lane stands on open snow outside every busy stretch
 *  and 200 m or more from another row. A side lane whose snow is not open has no moth. */
export function mothRows(course: Course, rows = MECH_TUNE.mothRows, lane = MECH_TUNE.mothLane): MothRow[] {
  const hit = rowCache.get(course);
  if (hit && rows === MECH_TUNE.mothRows && lane === MECH_TUNE.mothLane) return hit;
  const busy = busyOf(course);
  const out: MothRow[] = [];
  for (const st of course.stages) {
    const len = st.z1 - st.z0;
    const free: number[] = [];
    for (let z = st.z0 + 6; z < st.z1; z += 6) if (!busyAt(busy, z - 25, z + 12) && openFor(course, course.safeX(z), z) && smooth(course, (q) => course.safeX(q), z - 30, z + 4)) free.push(z);
    for (let r = 0; r < rows; r++) {
      const target = st.z0 + len * (0.1 + (0.8 * (r + 0.2 + 0.6 * hashFloat(course.seed, SALT, st.index, r))) / rows);
      let z = NaN;
      for (const q of free) if (out.every((o) => Math.abs(o.z - q) >= 200) && (!(z === z) || Math.abs(q - target) < Math.abs(z - target))) z = q;
      if (!(z === z)) continue;
      const sx = course.safeX(z);
      const moths: Moth[] = [];
      for (const l of [-1, 0, 1] as const) {
        const x = sx + l * lane;
        if (l === 0 || openFor(course, x, z)) moths.push({ lane: l, x, z, hover: 1.1 });
      }
      out.push({ index: 0, stage: st.index, z, moths });
    }
  }
  out.sort((a, b) => a.z - b.z);
  out.forEach((r, i) => (r.index = i));
  if (rows === MECH_TUNE.mothRows && lane === MECH_TUNE.mothLane) rowCache.set(course, out);
  return out;
}

/** Which power a moth gives: from the course's seed, the run's roll seed, the row and the lane, through the weights for
 *  where the rider stands (0 in front, 1 the middle, 2 at the back). The same for every rider who takes that moth from
 *  the same place in the same run, so a Daily and a Cup give everyone the same. */
export function mothPower(seed: number, rollSeed: number, row: number, lane: number, stand: number, weights = MECH_TUNE.weights): number {
  const w = weights[stand < 0 ? 0 : stand > 2 ? 2 : stand];
  const u = hashFloat(seed, rollSeed, row, lane + 1, SALT ^ 0x77);
  const total = w[0] + w[1] + w[2];
  const r = u * total;
  return r < w[0] ? POWER_GUST : r < w[0] + w[1] ? POWER_CLOAK : POWER_LURE;
}

const lineCache = new WeakMap<Course, RiskLine[]>();

/** The lamplit lines: once a stage, the window (in 10 m steps through the stage's middle) and offset whose path threads
 *  the most hard things within 0.5 to 2 m of its edge with nothing nearer, ties to the seeded draw. A stage with no
 *  window threading two has none. Pure in the course. */
export function riskLines(course: Course, lamps = MECH_TUNE.riskLamps, step = MECH_TUNE.riskStep): RiskLine[] {
  const hit = lineCache.get(course);
  if (hit && lamps === MECH_TUNE.riskLamps && step === MECH_TUNE.riskStep) return hit;
  const busy = busyOf(course);
  const out: RiskLine[] = [];
  const span = (lamps - 1) * step;
  for (const st of course.stages) {
    const len = st.z1 - st.z0;
    let best: RiskLine | null = null;
    let bestKey = -1;
    // (A stage with no gap to thread hangs its line along the bank's edge instead, where a scrape puts it out: the three
    // newer mountains stand few hard things near their lines outside their set pieces.)
    for (const edge of [false, true]) {
    if (best) break;
    for (let z0 = st.z0 + len * 0.1; z0 + span < st.z1 - len * 0.05; z0 += 10) {
      // (Seventy metres clear before it: two seconds to line up, out of a set piece or off a kicker.)
      if (busyAt(busy, z0 - 70, z0 + span + 10)) continue;
      for (const side of [-1, 1] as const) {
        const hw = course.halfWidth(z0);
        for (const off of edge ? [hw - 1.8] : [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]) {
          if (off > hw - 1.5 || off < 1.5) continue;
          const xAt = (z: number): number => course.safeX(z) + side * off;
          let ok = true;
          const near = new Set<number>();
          for (let z = z0 - 10; z <= z0 + span + 4 && ok; z += 1) {
            const x = xAt(z);
            if (course.edgeExcess(x, z) > -0.8) ok = false;
            const ci = Math.floor(z / CHUNK_LEN);
            for (let k = ci - 1; k <= ci + 1 && ok; k++) {
              if (k < 0) continue;
              for (const o of course.chunk(k).obstacles) {
                if (o.soft || Math.abs(o.z - z) > o.r + 3) continue;
                const g = Math.sqrt((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z)) - o.r - SLED_R;
                if (g < 0.5) {
                  ok = false;
                  break;
                }
                if (g < 2) near.add(o.id);
              }
            }
          }
          if (!ok || (!edge && near.size < 2) || !smooth(course, xAt, z0 - 30, z0 + span + 2)) continue;
          const key = near.size * 4 + (hash32(course.seed, SALT ^ 0x515, st.index, Math.round(z0), side, Math.round(off * 2)) & 3);
          if (key > bestKey) {
            bestKey = key;
            const ls = [];
            for (let k = 0; k < lamps; k++) {
              const z = z0 + k * step;
              ls.push({ x: xAt(z), z, hover: 1 });
            }
            best = { index: 0, stage: st.index, side, lamps: ls, threads: near.size, edge };
          }
        }
      }
    }
    }
    if (best) {
      best.index = out.length;
      out.push(best);
    }
  }
  if (lamps === MECH_TUNE.riskLamps && step === MECH_TUNE.riskStep) lineCache.set(course, out);
  return out;
}

/** A run's mechanic as it stands (Sim.mx): what was laid, what is held, and the count the lab reads. */
export class MechState {
  readonly kind: MechKind | null;
  readonly t: MechTune;
  readonly comboPays: number;
  readonly rows: readonly MothRow[];
  readonly lines: readonly RiskLine[];
  /** The lane taken in each row (-2 none yet). */
  readonly taken: number[];
  /** The power held (POWER_*) and the ticks left of each. */
  power = POWER_NONE;
  gust = 0;
  cloak = 0;
  lure = 0;
  /** Moths: the next row down the run. Risk: the next line, the next lamp on it (-1 out), the lines lit. */
  rowAt = 0;
  lineAt = 0;
  lampAt = 0;
  /** The falls counted when the line's first lamp was taken (a fall on the way puts it out). */
  lineFalls = 0;
  /** Where the rider stands for a roll: the falls seen, the tick of the last, the mountain's cruise, the last pace. */
  fallsSeen = 0;
  fallTick = -1;
  cruise = 0;
  lastPace = 0;
  /** The lab's count. */
  readonly stats = { moths: 0, gusts: 0, cloaks: 0, lures: 0, cloakSaves: 0, lureLights: 0, lureUnits: 0, gustTicks: 0, stands: [0, 0, 0], riskMet: 0, riskLit: 0, riskOut: 0, riskLamps: 0, gifts: 0, giftUnits: 0, combos: 0, comboUnits: 0, paces: [] as number[] };

  constructor(course: Course, cfg: MechConfig) {
    this.kind = cfg.kind ?? null;
    this.t = cfg.tune ? { ...MECH_TUNE, ...cfg.tune } : MECH_TUNE;
    this.comboPays = cfg.comboPays ?? 0;
    this.rows = this.kind === 'moths' ? mothRows(course, this.t.mothRows, this.t.mothLane) : [];
    this.lines = this.kind === 'risk' ? riskLines(course, this.t.riskLamps, this.t.riskStep) : [];
    this.taken = this.rows.map(() => -2);
  }
}

/** Gifts: the steal's watch (rivals.ts RivalWatch), widened: you pass a ghost within giftDx across the run, both riding
 *  and you clean, and it gives you a light, once a ghost and giftMax a run. Nothing here is state of a run: a watch lives
 *  beside one, as RivalWatch does, and what it decides goes to the sim as a token. */
export class GiftWatch {
  private prevDz: number[];
  private given: boolean[];
  private count = 0;

  constructor(
    readonly size: number,
    private readonly t: MechTune = MECH_TUNE,
  ) {
    this.prevDz = new Array(size).fill(NaN);
    this.given = new Array(size).fill(false);
  }

  /** The riders who give this tick (indices into `them`). */
  step(me: { x: number; z: number; riding: boolean; clean: boolean }, them: readonly ({ x: number; z: number; riding: boolean } | null)[]): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.size; i++) {
      const r = them[i];
      if (!r) {
        this.prevDz[i] = NaN;
        continue;
      }
      const dz = me.z - r.z;
      const was = this.prevDz[i];
      if (!this.given[i] && this.count < this.t.giftMax && was < 0 && dz >= 0 && Math.abs(me.x - r.x) <= this.t.giftDx && me.riding && r.riding && me.clean) {
        this.given[i] = true;
        this.count++;
        out.push(i);
      }
      this.prevDz[i] = dz;
    }
    return out;
  }
}
