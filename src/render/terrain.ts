import { BufferAttribute, BufferGeometry, Mesh, Object3D, ShaderMaterial } from 'three';
import { CHUNK_LEN, Course, Ramp } from '../sim/course';
import { FLOOR as TRACK_FLOOR, GLAZE, SLUSH, WALL as TRACK_WALL, trackAt } from '../sim/oldrun';
import { CLIFF_FROM, HANDOVER_FROM, HANDOVER_TO, MID_ROW, groundOf, handoverRow, ledgeAt, rampart, rockWeight, smoothK, vnoise2, wallK } from './ground';
import { addLightSource, pushLocalLight } from './lights';
import { makeSnowMaterial, shared } from './materials';
import { LIP, LIP_FROM, lipDrop, type OverlookPlan, type Overlooks } from './overlook';
import { groomedAt } from './snowsurf';
import { pavedAt, riverAt, streetShare, townColumns, townRows } from './gablefallplan';

// Terrain chunks that bend with the corridor: each row of vertices is laid out relative to the
// centreline at that z, so the playable lane gets dense vertices and the far forest floor is
// coarse. Heights come straight from the sim's ground function, so what you see is what you ride.
// Chunk builds are time-sliced across frames so streaming the course never hitches.
// On an overlook (overlook.ts) the snow past the lip rolls over and falls away; inside LIP_FROM it is
// untouched, so the corridor, its banks and the shelf the dressing stands on are still the sim's.
// Past a section's edgeLimit a wall stands up into rock (ground.ts), and round a ledge the outer columns
// ease onto the mid-ground's rows, so the terrain's edge never stands clear of it at the step.

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const sec0Kind = (c: Course, z: number): string => c.section(z).kind;

/** A composed wall's crest (compose.ts), metres over the floor: its ice ramps from its dark foot to its pale skin by
 *  it (the aurora takes only its top third). Only the wall carries it: a canyon's floor laid in the crest's shadow lost
 *  the long shadows raking down the lit run (ART.md 11), and a critic on stills chose the open run for them. */
const CANYON_CREST = 40;

export interface TerrainDetail {
  /** Lateral vertex spacing inside the corridor, metres. */
  inner: number;
  /** Row spacing, metres. */
  row: number;
  /** How far past the corridor edge the mesh extends. */
  reach: number;
}

const OUTER_STEPS = [12, 16, 22, 30, 42, 58, 80, 110];
/** Medium and High: about twice the outer columns, so the drifts past the treeline have vertices to
 *  sit on. */
const OUTER_STEPS_FINE = [11.5, 13, 14.5, 16, 18, 20, 22, 24.5, 27, 30, 34, 38, 42, 47, 52, 58, 66, 74, 80, 92, 110];

// ---------------------------------------------------------------- drifts past the treeline
//
// Visual-only snow relief, laid only where no sled can ride: from just past FOREST_LIMIT (10 m past
// the corridor edge, where the sim's forest crash begins) outward. Inside that the mesh is the sim's
// ground to the millimetre. Two layers: soft drift dunes (long swells lying across the wind, their
// crests narrow and their troughs broad) and a pillowed rim where the banks meet the trees. The lift is
// never negative, so a tree or a bank piece placed on course.ground() can sink into a drift but never
// float over a hollow.

/** Metres past the corridor edge where the drifts begin, and where they reach full height. */
export const DRIFT_FROM = 10.5;
const DRIFT_FULL = 22;

/** The drift field at sim (x, z), `edge` metres past the corridor edge (course.edgeExcess): out[0] is
 *  the lift in metres (never negative), out[1] how near a swell's crest this is (0..1), so the snow
 *  shader can catch the sun on it. Zero everywhere a sled can ride. */
export function snowDrift(x: number, z: number, edge: number, out: [number, number]): [number, number] {
  if (edge <= DRIFT_FROM) {
    out[0] = 0;
    out[1] = 0;
    return out;
  }
  const ramp = Math.min(1, (edge - DRIFT_FROM) / (DRIFT_FULL - DRIFT_FROM));
  const rk = ramp * ramp * (3 - 2 * ramp);
  // Swells lie across a wind blowing about 25 degrees off the fall line: long along the crest, short
  // across it, with a slow warp so the crests wander instead of ruling the slope.
  const u = x * 0.906 + z * 0.423;
  const v = -x * 0.423 + z * 0.906;
  const warp = vnoise2(u * 0.02, v * 0.02, 7) * 3.2;
  const swell = vnoise2(v * 0.07 + warp, u * 0.02, 3) * 0.7 + vnoise2(v * 0.15 + warp, u * 0.05, 5) * 0.3;
  // Drifts pile up: a sharpened swell, so crests are narrow and the troughs broad and soft.
  const crest = Math.max(0, swell - 0.3) / 0.7;
  const pile = crest * crest;
  // The pillowed rim where the banks meet the treeline: soft mounds a few metres across.
  const rim = Math.exp(-((edge - 13) * (edge - 13)) / 10) * vnoise2(x * 0.3, z * 0.22, 11);
  out[0] = rk * (pile * 1.7 + 0.3 * vnoise2(x * 0.06, z * 0.06, 13)) + rim * 0.45 * Math.min(1, (edge - DRIFT_FROM) * 0.6);
  out[1] = rk * crest;
  return out;
}

/** Round 8 (the snow lane): one row's groomed weight (snowsurf.ts groomedAt) written to every vertex of it,
 *  for the snow shader's surfaces (a groomed lane with corduroy, or powder). The shader keeps it to the
 *  corridor's floor; heights and the corridor's geometry are untouched. */
function groomRow(out: Float32Array, p: number, cols: number, g: number): void {
  out.fill(g, p, p + cols);
}

/** The snow's lift past the treeline on an overlook opened by `w`, from the drifts' own `lift`. */
function overLip(lift: number, e: number, w: number): number {
  return lift * (1 - w * smooth(LIP - 2, LIP + 8, e)) - w * lipDrop(e);
}

/** The same offsets for every chunk of a course, so neighbouring chunks share edge vertices
 *  exactly and no cracks open between them. */
export function lateralOffsets(course: Course, d: TerrainDetail): number[] {
  const hw = course.params.halfWidthStart + 2.6;
  const inner = hw + 10;
  // (Round 9: the Old Run's channel is a 15 m U whose walls curve over 4.9 m; at Low's 1.6 m a wall was three flat
  // facets. Its terrain is a third the width of the five's, so a metre's spacing costs Low what the five's does.)
  const n = Math.ceil((inner * 2) / (course.kit?.id === 'oldrun' ? Math.min(d.inner, 1.05) : d.inner));
  const out: number[] = [];
  // Low (reach 60) keeps the original coarse columns.
  for (const s of d.reach > 60 ? OUTER_STEPS_FINE : OUTER_STEPS) if (s > 10 && s <= d.reach) out.push(-(hw + s), hw + s);
  for (let k = 0; k <= n; k++) out.push(-inner + (k * inner * 2) / n);
  // (Round 9, Gablefall: a pair of columns either side of the house fronts, a corner drift's inner side and the rows'
  // backs, so each is drawn sheer: at Low's 1.6 m a house front was a snow ramp reaching a metre and a half into the
  // street. gablefallplan.ts townColumns.)
  if (course.kit?.id === 'gablefall') for (const a of townColumns()) out.push(-a, a);
  out.sort((a, b) => a - b);
  return out;
}

function rowPositions(course: Course, index: number, d: TerrainDetail): number[] {
  const z0 = index * CHUNK_LEN;
  const z1 = z0 + CHUNK_LEN;
  const rows = new Set<number>();
  for (let z = z0; z <= z1 + 1e-6; z += d.row) rows.add(Math.min(z, z1));
  rows.add(z1);
  // Extra rows where features have sharp edges (ramp lips, drop lips, moguls).
  for (let k = index - 2; k <= index; k++) {
    if (k < 0) continue;
    const zn = course.zones(k);
    // (Kickers run on past the lip: their takeoff wall and the contact shadow at its foot.)
    for (const r of zn.ramps) for (let z = r.z - 0.5; z <= r.z + r.len + 2.9; z += 0.45) if (z > z0 && z < z1) rows.add(z);
    for (const dr of zn.drops) for (let z = dr.z - 1; z <= dr.z + dr.len + 2; z += 0.6) if (z > z0 && z < z1) rows.add(z);
    for (const m of zn.moguls) for (let z = m.z0; z <= m.z1; z += 0.8) if (z > z0 && z < z1) rows.add(z);
  }
  // (Round 9, Gablefall: a pair of rows at each end of a roof's step, so it is drawn sheer. gablefallplan.ts townRows.)
  townRows(course, z0, z1, rows);
  return [...rows].sort((a, b) => a - b);
}

/** Incremental chunk geometry builder. */
class ChunkJob {
  readonly zRows: number[];
  readonly offs: number[];
  readonly pos: Float32Array;
  readonly nrm: Float32Array;
  readonly edge: Float32Array;
  readonly ice: Float32Array;
  /** Per vertex, for a built kicker (snow shader): how fully it lies across the ramp (1 on it, falling
   *  to 0 off its flanks), how far up the face (0 at its foot, 1 at the lip), metres across from the
   *  ramp's middle and metres past the lip. (0, -1, 0, -10) away from any kicker. */
  readonly kick: Float32Array;
  /** Per vertex: metres across from the corridor's centreline (the packed sled lane down its middle)
   *  and how near a drift's crest it lies (0..1; snow shader). */
  readonly snow: Float32Array;
  /** Per vertex: how bare the ground is (0 snow, 1 rock), its height over the floor and metres along the
   *  face (what the snow shader lays its strata on), and the crest of the wall standing here, metres
   *  over the floor (0 for none), whose shadow crosses the floor. */
  readonly rock: Float32Array;
  /** Per vertex: the lake (1 on the sheet), the fork's strip, a leap's groomed landing and a tree run's
   *  canopy, each 0..1. */
  readonly paint: Float32Array;
  /** Per vertex (round 8, the snow lane): how groomed the corridor's lane is at this row (snowsurf.ts). */
  readonly groom: Float32Array;
  /** Per vertex, the Old Run's track only (round 9; null elsewhere): the share up the wall square to the channel (0 at
   *  the floor's edge, 1 at the lip, under 0 on the floor), whether this side's wall carries the glaze here, whether
   *  the floor here is slush, and metres across square to the channel (signed by side). The snow shader's TRACK
   *  branch draws the ice, the glaze's band and the slush from them exactly where the sim lays its surfaces. */
  readonly track: Float32Array | null;
  /** The course's drawn ground (ground.ts groundOf): the sim's, but past the Old Run's lip its crest of snow. */
  private readonly gnd: (x: number, z: number) => number;
  /** Round 9, Gullhaven: its seaward side past the fence is the sea cliff (ground.ts cliffGround), bare rock where it
   *  falls, with no drifts on it. */
  private readonly cliff: boolean;
  /** Round 9, Gablefall: its ground past the edges is its town's (lanes, paving, the hillside under the church), no drifts
   *  heaped on it and no rock: its houses' walls are its world's (gablefallworld.ts), the snow on its roofs this terrain. */
  private readonly town: boolean;
  private ramps: Ramp[] = [];
  private drift: [number, number] = [0, 0];
  row = 0;

  constructor(
    readonly course: Course,
    readonly index: number,
    d: TerrainDetail,
    /** The overlooks' plan (null: none), read once per row. */
    readonly ov: OverlookPlan | null = null,
  ) {
    this.zRows = rowPositions(course, index, d);
    this.offs = lateralOffsets(course, d);
    const n = this.zRows.length * this.offs.length;
    this.pos = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    this.edge = new Float32Array(n);
    this.ice = new Float32Array(n);
    this.kick = new Float32Array(n * 4);
    this.snow = new Float32Array(n * 2);
    this.rock = new Float32Array(n * 4);
    this.paint = new Float32Array(n * 4);
    this.groom = new Float32Array(n);
    this.track = course.kit?.id === 'oldrun' ? new Float32Array(n * 4) : null;
    this.gnd = groundOf(course);
    this.cliff = course.kit?.id === 'gullhaven';
    this.town = course.kit?.id === 'gablefall';
  }

  get done(): boolean {
    return this.row >= this.zRows.length;
  }

  /** Build rows until `deadline` (performance.now() ms) or completion. */
  step(deadline: number): void {
    const c = this.course;
    const cols = this.offs.length;
    const e = 0.25;
    while (this.row < this.zRows.length) {
      const z = this.zRows[this.row];
      const cx = c.centerX(z);
      const hw = c.halfWidth(z);
      // What shapes this row (read now: the shape is a reused object).
      const sh = c.shapeAt(z);
      const wall = sh.wall;
      const ridge = sh.ridge;
      const fall = sh.fall;
      const limit = sh.limit;
      const wk = wallK(wall);
      // (A big wall, sim/pipes.ts: its face is bare of drifts and rock, and casts nothing on its own floor.)
      const pk = c.pipeK(z);
      const crestH = wk > 0 ? wk * (wall + 16) * (1 - pk) : 0;
      // (Round 9, Gablefall: its river's ice at the quay is drawn as a frozen lake is. gablefallplan.ts riverAt.)
      const lakeK = this.town ? riverAt(c, z) : smoothK(0.3, 0.7, sh.ice);
      // Sakura's terraces hold still water in their flats (ART.md 15): on the banks beside the run, never
      // on the line, so nothing a sled rides looks like ice that is not there.
      const pondRow = c.biome === 'blossom' && sec0Kind(c, z) === 'terraces';
      const by = c.baseY(z);
      const sec = c.section(z);
      const body = sec.z0 + sec.blend;
      const canopy = sec.kind === 'treerun' ? smoothK(sec.z0 + sec.blend * 0.3, body, z) * (1 - smoothK(sec.z1 - 24, sec.z1, z)) : 0;
      // A ledge's face has its strata laid across the run.
      const led = ledgeAt(c, z, 1);
      const lipY = led ? c.baseY(led.z) : 0;
      let groom = 0;
      for (const l of sec.ledges) {
        if (l.kind === 'leap' && z > l.foot) groom = smoothK(l.foot, l.land0, z) * (1 - smoothK(l.land1 - 24, l.land1, z));
      }
      const alt = ridge >= 1.6 ? c.altX(z) : null;
      const stripK = alt === null ? 0 : smoothK(1.6, 2.4, ridge);
      // Between two mid-ground rows a ledge steps in, the outer columns take the rows' straight line.
      const hand = handoverRow(c, z);
      const za = Math.floor(z / MID_ROW) * MID_ROW;
      const zb = za + MID_ROW;
      const cxA = hand ? c.centerX(za) : 0;
      const cxB = hand ? c.centerX(zb) : 0;
      // Only rows near an ice patch need the per-vertex surface test.
      let iceRow = false;
      const ci = Math.floor(z / CHUNK_LEN);
      for (let k = ci - 1; k <= ci && !iceRow; k++) {
        if (k < 0) continue;
        for (const p of c.zones(k).ice) if (Math.abs(z - p.z) < p.rz) iceRow = true;
      }
      // The kickers whose footprint this row crosses.
      const ramps = this.ramps;
      ramps.length = 0;
      for (let k = ci - 2; k <= ci; k++) {
        if (k < 0) continue;
        for (const r of c.zones(k).ramps) if (z > r.z - 0.6 && z < r.z + r.len + 3) ramps.push(r);
      }
      // How fully the land past the lip falls away on each side of this row (an overlook).
      const wl = this.ov ? this.ov.fall(z, -1) : 0;
      const wr = this.ov ? this.ov.fall(z, 1) : 0;
      // A composed place's banks past the limit (compose.ts): how fully each side is shaped, and on a canyon the
      // walls' height, which the snow shader ramps the ice by and casts across the floor.
      const cp = this.ov ? this.ov.compose : null;
      const cl = cp ? cp.shaped(z, -1) : 0;
      const cr = cp ? cp.shaped(z, 1) : 0;
      const wallL = cp && cl > 0 && cp.kindAt(z, -1) === 'wall' ? cl : 0;
      const wallR = cp && cr > 0 && cp.kindAt(z, 1) === 'wall' ? cr : 0;
      let p = this.row * cols;
      groomRow(this.groom, p, cols, groomedAt(c, z));
      // (The Old Run's track: the channel square to its line, which side carries the glaze here and whether the floor
      // is slush, asked of the sim's own surfaces at the glaze's middle and the floor's.)
      const tr = this.track;
      let tq = 1;
      let glazeL = 0;
      let glazeR = 0;
      let slush = 0;
      if (tr) {
        const ta = trackAt(c, z);
        tq = Math.sqrt(1 + ta.p * ta.p);
        const mid = (TRACK_FLOOR + 0.65 * TRACK_WALL) * tq;
        glazeL = c.surface(cx - mid, z) === GLAZE ? 1 : 0;
        glazeR = c.surface(cx + mid, z) === GLAZE ? 1 : 0;
        slush = c.surface(cx, z) === SLUSH ? 1 : 0;
      }
      const gnd = this.gnd;
      // (Round 9, Gablefall: how much of its street's cobbles show on this row, the materials' STREET.)
      const paved = this.town ? pavedAt(c, z) : 0;
      for (let col = 0; col < cols; col++) {
        const x = cx + this.offs[col];
        const ed = Math.abs(this.offs[col]) - hw;
        const off = this.offs[col];
        const side = off < 0 ? -1 : 1;
        const y0 = gnd(x, z);
        let y = y0;
        const yx = gnd(x + e, z);
        const yz = gnd(x, z + e);
        if (tr) {
          const d = Math.abs(off) / tq;
          tr[p * 4] = (d - TRACK_FLOOR) / TRACK_WALL;
          tr[p * 4 + 1] = side < 0 ? glazeL : glazeR;
          tr[p * 4 + 2] = slush;
          tr[p * 4 + 3] = side * d;
        }
        const sx = (yx - y0) / e;
        const sz = (yz - y0) / e;
        let gx = sx;
        let gz = sz;
        this.snow[p * 2] = off;
        const sea = this.cliff && side > 0 && ed > CLIFF_FROM;
        if (ed > DRIFT_FROM && !sea && !this.town) {
          // Past the treeline: the drifts lift the snow, and their slope bends the normal too.
          let lift = snowDrift(x, z, ed, this.drift)[0];
          this.snow[p * 2 + 1] = this.drift[1];
          let lx = snowDrift(x + e, z, c.edgeExcess(x + e, z), this.drift)[0];
          let lz = snowDrift(x, z + e, c.edgeExcess(x, z + e), this.drift)[0];
          const w = this.offs[col] < 0 ? wl : wr;
          // (On a composed bank the drifts lie only on what is left of the plain one.)
          const cw = (1 - (this.offs[col] < 0 ? cl : cr)) * (pk > 0 ? 1 - pk * (1 - smoothK(limit, limit + 4, ed)) : 1);
          if (cw < 1) {
            lift *= cw;
            lx *= cw;
            lz *= cw;
          }
          if (w > 0 && ed > LIP_FROM - 1) {
            // An overlook: the cornice's crest, then the lip rolls over, and the drifts thin out down
            // its face (so the edge meets the mid-ground's fall cleanly).
            lift = overLip(lift, ed, w);
            lx = overLip(lx, c.edgeExcess(x + e, z), w);
            lz = overLip(lz, c.edgeExcess(x, z + e), w);
          }
          gx = (yx + lx - y - lift) / e;
          gz = (yz + lz - y - lift) / e;
          y += lift;
        } else {
          this.snow[p * 2 + 1] = 0;
        }
        if (hand && ed > HANDOVER_FROM) {
          const ya = c.ground(cxA + off, za);
          const yb = c.ground(cxB + off, zb);
          const w = smoothK(HANDOVER_FROM, HANDOVER_TO, ed);
          y += (ya + ((yb - ya) * (z - za)) / MID_ROW - y0) * w;
          gz += ((yb - ya) / MID_ROW - gz) * w;
        }
        if (wk > 0 && ed > limit) {
          // Past the limit a wall stands up into rock, its planes and crest the sim never rides.
          const r = rampart(z, ed, side, wk, limit);
          gx += (rampart(z, c.edgeExcess(x + e, z), side, wk, limit) - r) / e;
          gz += (rampart(z + e, c.edgeExcess(x, z + e), side, wk, limit) - r) / e;
          y += r;
        }
        let cRock = 0;
        if (cp && (side < 0 ? cl : cr) > 0 && ed > limit) {
          // A composed bank: a wall, a fall or a flight of terraces past the limit, and its face bare where steep.
          const d = cp.delta(x, z, y0);
          gx += (cp.delta(x + e, z, yx) - d) / e;
          gz += (cp.delta(x, z + e, yz) - d) / e;
          y += d;
          cRock = cp.rock(x, z);
        }
        this.pos[p * 3] = x;
        this.pos[p * 3 + 1] = y;
        this.pos[p * 3 + 2] = -z;
        const inv = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
        this.nrm[p * 3] = -gx * inv;
        this.nrm[p * 3 + 1] = inv;
        this.nrm[p * 3 + 2] = gz * inv;
        this.edge[p] = ed;
        // (The lake is painted from its own weight, its shoreline softened in the shader.)
        this.ice[p] = iceRow && lakeK === 0 && c.surface(x, z).ice ? 1 : 0;
        // (A big wall in the glacier is polished ice, from its foot to its top.)
        const face = pk > 0 && ed > 0 ? pk * smoothK(0.4, 5, ed) * (1 - smoothK(limit, limit + 1.5, ed)) : 0;
        if (face > 0) this.ice[p] = c.biome === 'glacier' ? 2 * face : -face;
        const kq = p * 4;
        this.kick[kq] = 0;
        this.kick[kq + 1] = -1;
        this.kick[kq + 2] = 0;
        this.kick[kq + 3] = -10;
        for (const r of ramps) {
          const dx = Math.abs(x - r.x);
          if (dx > r.w * 0.5 + 1.6) continue;
          const t = Math.max(0, Math.min(1, (dx - r.w * 0.5) / 1.4));
          this.kick[kq] = 1 - t * t * (3 - 2 * t);
          this.kick[kq + 1] = (z - r.z) / r.len;
          this.kick[kq + 2] = x - r.x;
          this.kick[kq + 3] = z - r.z - r.len;
          break;
        }
        const rq = p * 4;
        // (Round 9: the Old Run's crest is snow all along. Where a bend sweeps it across a row, its face falls steeply
        // down the run, and the ledge-face test painted it as Pinecrest's strata: a blind critic read a dark slab of
        // rock on the bank.)
        this.rock[rq] = tr || this.town ? 0 : Math.max(rockWeight(ridge, wall, fall, limit, ed, off, sx, sz, z, this.kick[kq] > 0), cRock, sea ? smoothK(0.7, 1.5, Math.sqrt(gx * gx + gz * gz)) : 0) * (pk > 0 ? 1 - pk * (1 - smoothK(limit - 0.6, limit + 1.4, ed)) : 1);
        this.rock[rq + 1] = led ? y - lipY : y - by;
        this.rock[rq + 2] = led ? x : z;
        // (A wall on one bank only ramps its own ice by its height: its crest casts on the floor only in a canyon.)
        this.rock[rq + 3] = Math.max(crestH, ed > 0 ? (side < 0 ? wallL : wallR) * CANYON_CREST : 0);
        // (A pond is carried as a negative lake: the two never meet on one vertex.)
        this.paint[rq] = pondRow && lakeK === 0 ? -smoothK(0.4, 1.6, ed) * (1 - smoothK(8.5, 11, ed)) * (1 - smoothK(0.05, 0.16, Math.abs(sz))) * (1 - smoothK(0.06, 0.2, Math.abs(sx))) : lakeK;
        this.paint[rq + 1] = alt === null ? 0 : stripK * (1 - smoothK(2.3, 3.1, Math.abs(x - alt)));
        this.paint[rq + 2] = groom;
        // (Gablefall has no tree run: its channel carries the street's cobbles at the street's level, never on a roof or a
        // drift.)
        this.paint[rq + 3] = this.town ? (paved > 0 && y0 - by < 0.25 ? paved * streetShare(Math.abs(off)) : 0) : canopy;
        // (And its street is a made place, trodden and swept, where its roofs are powder: groomed by the vertex, not the
        // row. The wind's relief heaped on the street read to the fourth critic as hummocks on a lane; groomed by the row,
        // the roofs lost the forms the fifth critic read them by.)
        if (this.town) this.groom[p] = Math.max(this.paint[rq + 3], this.groom[p]);
        p++;
      }
      this.row++;
      if (performance.now() > deadline) return;
    }
  }

  geometry(): BufferGeometry {
    const rows = this.zRows.length;
    const cols = this.offs.length;
    const idx = new Uint32Array((rows - 1) * (cols - 1) * 6);
    let q = 0;
    for (let r = 0; r < rows - 1; r++) {
      for (let col = 0; col < cols - 1; col++) {
        const a = r * cols + col;
        const b = a + 1;
        const e = a + cols;
        const f = e + 1;
        // Winding chosen so faces point up in three.js space (z is flipped).
        idx[q++] = a;
        idx[q++] = b;
        idx[q++] = e;
        idx[q++] = b;
        idx[q++] = f;
        idx[q++] = e;
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new BufferAttribute(this.nrm, 3));
    geo.setAttribute('aEdge', new BufferAttribute(this.edge, 1));
    geo.setAttribute('aIce', new BufferAttribute(this.ice, 1));
    geo.setAttribute('aKick', new BufferAttribute(this.kick, 4));
    geo.setAttribute('aSnow', new BufferAttribute(this.snow, 2));
    geo.setAttribute('aRock', new BufferAttribute(this.rock, 4));
    geo.setAttribute('aPaint', new BufferAttribute(this.paint, 4));
    geo.setAttribute('aGroom', new BufferAttribute(this.groom, 1));
    if (this.track) geo.setAttribute('aTrack', new BufferAttribute(this.track, 4));
    // (Gablefall's chunks are drawn by the snow under STREET, its cobbles: Terrain.add.)
    if (this.town) geo.userData.street = true;
    geo.setIndex(new BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    return geo;
  }
}

/** Round 11 (the smooth1 lane): the chunks a run's start primes (world.ts updateChunks: two behind the line, four on). */
const START_FROM = -2;
const START_TO = 4;

export function buildTerrainGeometry(course: Course, index: number, d: TerrainDetail, ov: OverlookPlan | null = null): BufferGeometry {
  const job = new ChunkJob(course, index, d, ov);
  job.step(Infinity);
  return job.geometry();
}

export class Terrain {
  readonly root = new Object3D();
  readonly material: ShaderMaterial;
  /** The Old Run's track (round 9): the same snow under its TRACK branch (ice, the glaze, the slush), made the first
   *  time its course is drawn. The five never compile it. */
  private trackMat: ShaderMaterial | null = null;
  /** Gablefall's street (round 9): the same snow under its STREET branch (trodden snow over cobbles), made the first
   *  time its course is drawn. */
  private streetMat: ShaderMaterial | null = null;
  private meshes = new Map<number, Mesh>();
  private job: ChunkJob | null = null;
  private fogCourse: Course | null = null;
  /** Main-thread milliseconds per frame allowed for streaming terrain. */
  budgetMs = 2.5;
  /** The course's overlooks (null: none). Chunks built for another plan are rebuilt. */
  overlooks: Overlooks | null = null;
  private plan: OverlookPlan | null = null;
  /** Round 10 (the smooth lane): a mesh that is never drawn, holding the snow material this course's chunks will draw
   *  with (prepare()), so the world's warm() compiles that program before the first chunk needs it. */
  private standIn: Mesh | null = null;
  /** Round 11 (the smooth1 lane): the run's start (chunks START_FROM to START_TO), built ahead on the title and the results
   *  (prepareStart) or kept as the title's view left them, out of the scene, for prime() to take at a run's start
   *  instead of building them in the click's frame: 31 to 47 ms of it (notes/r11-perf.md 4b). Cleared with the chunks. */
  private readonly startKept = new Map<number, BufferGeometry>();
  private startJob: ChunkJob | null = null;

  constructor(
    private course: Course,
    private detail: TerrainDetail,
    private shadows: boolean,
  ) {
    this.material = makeSnowMaterial();
    this.root.name = 'terrain';
    addLightSource(this.groundLights);
  }

  /** What the ground itself holds that gives light (round 7, lights.ts): lava in Ember's joints along the
   *  feet of its walls and under its roofs, and the lake of it under the Caldera Leap; the cyan heart of
   *  Frostfang's crevasse walls and the crystals at the foot of its cavern; the stone lanterns between
   *  Sakura's torii. One light every couple of dozen metres on alternate sides, from a little behind the
   *  rider to 80 m ahead: a dozen offers a frame at most, and the nearest eight are kept. */
  private groundLights = (_fx: number, _fy: number, fz: number): void => {
    const c = this.course;
    const biome = c.biome;
    if (biome === 'alpine') return;
    const z = -fz;
    const t = shared.uTime.value;
    for (let pass = 0; pass < 2; pass++) {
      const sec = c.section(pass === 0 ? z : z + 80);
      if (pass === 1 && sec === c.section(z)) break;
      const walled = sec.kind === 'ravine' || sec.kind === 'tunnel';
      if (walled) {
        const step = biome === 'volcanic' ? 24 : biome === 'glacier' ? 28 : 21;
        if (biome === 'blossom' && sec.kind !== 'tunnel') continue;
        const from = Math.max(sec.z0 + sec.blend * 0.6, z - 30);
        const to = Math.min(sec.z1 - 6, z + 84);
        for (let k = Math.ceil(from / step); k * step <= to; k++) {
          const lz = k * step;
          const side = k % 2 === 0 ? -1 : 1;
          const x = c.centerX(lz) + side * (c.halfWidth(lz) + (biome === 'blossom' ? 1.6 : 2.6));
          const y = c.ground(x, lz);
          if (biome === 'volcanic') {
            // Lava in the joints: it breathes, each run of it on its own phase.
            const br = 0.8 + 0.2 * Math.sin(t * 1.1 + k * 2.3);
            // (Low paints it as a pool: a deeper red and nearer the wall, or its two flat values clipped to
            // mustard across the whole floor.)
            const low = this.detail.reach <= 60;
            pushLocalLight(x, y + 1.3, -lz, 1, low ? 0.2 : 0.3, low ? 0.04 : 0.07, low ? 10 : 15, (low ? 0.85 : 1.35) * br);
          } else if (biome === 'glacier') {
            // The ice glows from inside: a cyan heart low in the wall (brighter under the cavern's roof).
            pushLocalLight(x, y + 1.6, -lz, 0.16, 0.7, 1, 11, sec.kind === 'tunnel' ? 0.7 : 0.5);
          } else {
            pushLocalLight(x, y + 1.5, -lz, 1, 0.62, 0.3, 11, 0.9);
          }
        }
      }
      if (biome === 'volcanic' && sec.kind === 'leap') {
        // The caldera under the leap: one great light from the gap, on the far face, the lip and whoever flies it.
        for (const l of sec.ledges) {
          if (l.kind !== 'leap') continue;
          const lz = (l.z + l.land0) / 2;
          if (Math.abs(lz - z) > 190) continue;
          const x = c.centerX(lz);
          pushLocalLight(x, c.ground(x, lz) + 3, -lz, 1, 0.34, 0.08, 85, 0.8 + 0.1 * Math.sin(t * 0.9));
        }
      }
    }
  };

  setCourse(course: Course): void {
    if (course === this.course) return;
    this.course = course;
    this.clear();
  }

  /** Round 10: the snow material this course's chunks draw with (plain, the Old Run's TRACK or Gablefall's STREET), made
   *  now and held by the stand-in, so a warm compiles it before a chunk of it is built. */
  prepare(): void {
    const id = this.course.kit?.id;
    const mat = id === 'oldrun' ? (this.trackMat ??= makeSnowMaterial(true, false, this.low, this.lite)) : id === 'gablefall' ? (this.streetMat ??= makeSnowMaterial(false, true, this.low, this.lite)) : this.material;
    if (!this.standIn) {
      // (Round 10, the smooth2 lane: with a normal, as a chunk has, so the program it makes is the chunks' own. Without
      // one three left out HAS_NORMAL, and the snow, the longest compile of all, was compiled twice on a cold load:
      // once for this stand-in, which never draws, and again for the first chunk.)
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
      geo.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0]), 3));
      this.standIn = new Mesh(geo, mat);
      this.standIn.name = 'terrain stand-in';
      this.standIn.visible = false;
      this.standIn.frustumCulled = false;
      this.standIn.matrixAutoUpdate = false;
      this.root.add(this.standIn);
    }
    this.standIn.material = mat;
    this.standIn.receiveShadow = this.shadows;
  }

  /** Round 10 (the smooth2 lane): the stand-in, for the world's warm to ask for its program before any other. */
  get standInMesh(): Mesh | null {
    return this.standIn;
  }

  /** Round 10 (the smooth2 lane): a never-drawn mesh with the snow material a mountain with its own (the Old Run's
   *  TRACK, Gablefall's STREET) will draw with, made now and kept, for the world to compile on the title (preheat);
   *  null for a mountain on the plain snow or the course drawn now. Not in the scene. */
  kitStandIn(id: string): Mesh | null {
    if (id === this.course.kit?.id) return null;
    const mat = id === 'oldrun' ? (this.trackMat ??= makeSnowMaterial(true, false, this.low, this.lite)) : id === 'gablefall' ? (this.streetMat ??= makeSnowMaterial(false, true, this.low, this.lite)) : null;
    if (!mat) return null;
    let m = this.kitStandIns.get(id);
    if (!m) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
      geo.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0]), 3));
      m = new Mesh(geo, mat);
      m.frustumCulled = false;
      this.kitStandIns.set(id, m);
    }
    m.material = mat;
    m.receiveShadow = this.shadows;
    return m;
  }
  private readonly kitStandIns = new Map<string, Mesh>();

  /** Round 10 (the smooth lane): Low's own snow program (materials.ts SNOW_LOW), set with the tier. */
  private low = false;
  /** Round 11 (the smooth1 lane): a first visit's snow (materials.ts SNOW_LITE) until the full one has compiled behind
   *  the picture (world.ts liteSnow). Low's own wins over it. */
  private lite = false;

  setSnowLow(low: boolean): void {
    if (low === this.low) return;
    this.low = low;
    this.snowDefines();
  }

  /** Round 11 (the smooth1 lane): the snow drawn without its finer work, or with it again. */
  setSnowLite(lite: boolean): void {
    if (lite === this.lite) return;
    this.lite = lite;
    this.snowDefines();
  }

  /** The snow materials' tier defines, as `low` and `lite` say (each one changed is compiled again). */
  private snowDefines(): void {
    for (const m of [this.material, this.trackMat, this.streetMat]) {
      if (!m) continue;
      const low = this.low ? 1 : 0;
      const lite = !this.low && this.lite ? 1 : 0;
      if ((m.defines.SNOW_LOW ?? 0) === low && (m.defines.SNOW_LITE ?? 0) === lite) continue;
      if (low) m.defines.SNOW_LOW = 1;
      else delete m.defines.SNOW_LOW;
      if (lite) m.defines.SNOW_LITE = 1;
      else delete m.defines.SNOW_LITE;
      m.userData.compileCost = low || lite ? 3 : 7;
      m.needsUpdate = true;
    }
  }

  /**
   * Round 11 (the smooth1 lane): a never-drawn mesh holding a material of its own with the full snow the course draws with
   * (the plain snow, the Old Run's TRACK or Gablefall's STREET, at this tier's shadows), for the world to compile behind
   * the picture while the lite snow draws. Its program is the one the course's snow asks for once lite is off: three
   * keeps one program for both. Not in the scene.
   */
  fullStandIn(): Mesh {
    const id = this.course.kit?.id;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
    geo.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0]), 3));
    const m = new Mesh(geo, makeSnowMaterial(id === 'oldrun', id === 'gablefall', false, false));
    m.frustumCulled = false;
    m.receiveShadow = this.shadows;
    return m;
  }

  /** Round 10: chunks in range are still to be built (a warm waits for them). */
  get building(): boolean {
    return this.unbuilt;
  }

  private unbuilt = true;

  setDetail(detail: TerrainDetail, shadows: boolean): void {
    this.detail = detail;
    this.shadows = shadows;
    this.clear();
  }

  clear(): void {
    for (const m of this.meshes.values()) {
      m.geometry.dispose();
      this.root.remove(m);
    }
    this.meshes.clear();
    this.job = null;
    this.unbuilt = true;
    for (const g of this.startKept.values()) g.dispose();
    this.startKept.clear();
    this.startJob = null;
  }

  /** Fits the floor the low mist settles on (shared.uFogFloor) to the course's base height over the
   *  stretch ahead of chunk `from`, easing toward it as the window moves (a jump snaps). */
  private fitFogFloor(from: number): void {
    const z0 = Math.max(0, from + 1) * CHUNK_LEN;
    const z1 = z0 + 4 * CHUNK_LEN;
    const y0 = this.course.baseY(z0);
    const k = (this.course.baseY(z1) - y0) / (z1 - z0);
    // Three.js z is the sim's z negated: y = y0 + k * (simZ - z0) = (y0 - k * z0) - k * z.
    const a = y0 - k * z0;
    const f = shared.uFogFloor.value;
    if (Math.abs(f.x - a) > 25 || this.fogCourse !== this.course) f.set(a, -k);
    else f.set(f.x + (a - f.x) * 0.04, f.y + (-k - f.y) * 0.04);
    this.fogCourse = this.course;
  }

  /** Keep chunks [from, to] built, streaming at most budgetMs of work per call. */
  update(from: number, to: number): void {
    this.syncPlan();
    this.fitFogFloor(from);
    for (const [i, m] of this.meshes) {
      if (i < from - 1 || i > to + 1) {
        // (Round 11: the start's are kept for the next run, prepareStart.)
        if (i >= START_FROM && i <= START_TO && !this.startKept.has(i)) this.startKept.set(i, m.geometry);
        else m.geometry.dispose();
        this.root.remove(m);
        this.meshes.delete(i);
      }
    }
    if (this.job && (this.job.index < from - 1 || this.job.index > to + 1 || this.job.course !== this.course)) this.job = null;
    const deadline = performance.now() + this.budgetMs;
    while (performance.now() < deadline) {
      if (!this.job) {
        let next = -1;
        // Nearest missing chunk first, so the one you are about to ride is always ready.
        for (let i = Math.max(-2, from); i <= to; i++) {
          if (!this.meshes.has(i)) {
            next = i;
            break;
          }
        }
        if (next < 0) {
          this.unbuilt = false;
          return;
        }
        if (this.takeStart(next)) continue;
        this.job = new ChunkJob(this.course, next, this.detail, this.plan);
      }
      this.job.step(deadline);
      if (this.job.done) {
        this.add(this.job.index, this.job.geometry());
        this.job = null;
      }
    }
    this.unbuilt = true;
  }

  /** Build everything in range immediately (run start). */
  prime(from: number, to: number): void {
    this.syncPlan();
    for (let i = Math.max(-2, from); i <= to; i++) {
      if (this.meshes.has(i)) continue;
      if (this.job?.index === i) this.job = null;
      // (Round 11: the run's start, built ahead, prepareStart.)
      if (this.takeStart(i)) continue;
      this.add(i, buildTerrainGeometry(this.course, i, this.detail, this.plan));
    }
  }

  /** Round 11 (the smooth1 lane): puts a kept start chunk back in the scene; false when none is kept for `i`. */
  private takeStart(i: number): boolean {
    const g = this.startKept.get(i);
    if (!g) return false;
    this.startKept.delete(i);
    if (this.startJob?.index === i) this.startJob = null;
    this.add(i, g);
    return true;
  }

  /**
   * Round 11 (the smooth1 lane): builds the run's start ahead, until `deadline` (performance.now() ms), a row at a time:
   * the chunks a run's first frame primes (START_FROM to START_TO), kept out of the scene until prime() takes them. The
   * title stands far down the course and the results at the finish, so neither draws them; a run's first frame built
   * all seven at once. True once every one is built (in the scene or kept).
   */
  prepareStart(deadline: number): boolean {
    this.syncPlan();
    for (let i = START_FROM; i <= START_TO; i++) {
      if (this.meshes.has(i) || this.startKept.has(i)) continue;
      if (performance.now() >= deadline) return false;
      const job = this.startJob?.index === i && this.startJob.course === this.course ? this.startJob : (this.startJob = new ChunkJob(this.course, i, this.detail, this.plan));
      job.step(deadline);
      if (!job.done) return false;
      this.startKept.set(i, job.geometry());
      this.startJob = null;
    }
    return true;
  }

  /** The overlooks' plan in force (none on a tier without them); a new one rebuilds every chunk. */
  private syncPlan(): void {
    const ov = this.overlooks;
    const plan = ov && ov.open && ov.plan.course === this.course ? ov.plan : null;
    if (plan === this.plan) return;
    this.plan = plan;
    this.clear();
  }

  private add(i: number, geo: BufferGeometry): void {
    const track = geo.getAttribute('aTrack') !== undefined;
    if (track && !this.trackMat) this.trackMat = makeSnowMaterial(true, false, this.low, this.lite);
    const street = geo.userData.street === true;
    if (street && !this.streetMat) this.streetMat = makeSnowMaterial(false, true, this.low, this.lite);
    const mesh = new Mesh(geo, track ? this.trackMat! : street ? this.streetMat! : this.material);
    mesh.receiveShadow = this.shadows;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    this.root.add(mesh);
    this.meshes.set(i, mesh);
  }
}
