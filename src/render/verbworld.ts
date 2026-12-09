import { type BufferGeometry, Color, LatheGeometry, Mesh, Object3D, Quaternion, Vector2, Vector3 } from 'three';
import type { Beat } from '../game/beats';
import type { Course } from '../sim/course';
import { type MomentPlay, fallZ, gateX, machineZ } from '../sim/moments';
import { merge, part, shade } from './flora';
import { box, quad, seg } from './landmarkKit';
import { lanternGeo } from './lanterngeo';
import { pushLocalLight } from './lights';
import { cablePoint } from './marqueeworld';
import { StepClock } from './sprayclock';
import { DECAL_CHEVRON, DECAL_LINE, DECAL_POOL, DECAL_RING, DECAL_RIPPLE, GLOW_FLAME, GLOW_RING, GLOW_SOFT, GLOW_STAR, type MomentKit, type Pool, type StageCtx, spout } from './momentkit';

// Round 7 (the momentsworld lane): each verb's own world on the four older mountains. Where round 7's sim
// lane left an orb, a beam or a disc of light, this builds the thing itself, from the sim's own account
// (Sim.plays, Sim.mo, the run's variant) and nothing else:
//   gates     paper lanterns on a yoke; a gate that sits hangs from the wire, one that swings is a real
//             pendulum from a pivot over the street, where the sim's sway has it this tick
//   shatter   bronze bells on ropes over the street, as high as a sled must be; a rung bell swings, throws
//             a ring of light and sheds its chimes
//   surge     a forge gate at the lip whose flames climb with the sled's speed and roar when it leaves
//             fast enough, and a line of braziers where the flight must come down
//   collapse  lamps down the span that go out with the fall, a crack of light at the fall line, and the
//             keystone as two beacons when the span falls from its far end
//   race      the machine's own light, its station's signal (it waits, it leaves, it has gone) and the
//             far end as a lit line; a chase's cars burn until they are caught
//   rings     chevrons to the take-off and a dotted arc of light through the three rings, low or high,
//             on the side they hang
//   slide     the drift scribed in the ice behind the sled, brighter by the quarter, with ice dust
//   steps     lantern arches over the steps or the street that take light stomp by stomp, a mark where
//             each stomp lands; in a row, the arches are tied by one garland
//   flourish  paper wheels at the lip that say the trick: one that lies flat and spins is a spin, one that
//             stands and turns is a flip
// State reads in the world: the next target burns brightest and breathes, a hit is answered with light and
// debris, a miss gutters quietly. Nothing here is a collider and nothing stands on the snow a sled rides.

const LIGHT = new Color('#FFD34D');
const WHITE_GOLD = new Color('#FFF3C4');
const WHITE = new Color('#FFFFFF');
const PAPER = new Color('#FFE9B8');
const EMBER = new Color('#FF8A3A');
const HOT = new Color('#FFD9A0');
const ICE = new Color('#CFE6FF');
const ROSE = new Color('#FFB7C9');
const BRONZE = new Color('#F0B050');
const DIM = new Color('#8A5A3A');
const MUTE = new Color('#B48A5E');
/** A mark on sunlit snow: deep marigold, so it has value against white as well as hue. */
const MARK = new Color('#FF9E1A');
const INK = new Color('#2A2D48');
const PETALS: readonly Color[] = [new Color('#FFC9DA'), new Color('#FFE3EC'), new Color('#FF9DBB')];
/** Round 11: a stair's paper banner waiting (pale, never marigold). */
const BANNER = new Color('#F2E6EE');
/** A stair's tread mark (the blossom's own pink, deep enough to hold its value on the peach snow). */
const TREAD = new Color('#FF7EB2');
/** Round 11: iron, for a fire basket's bowl. */
const IRON = new Color('#3A2A26');
const SMOKE: readonly Color[] = [new Color('#5A5058'), new Color('#7A6E74'), new Color('#4A4048')];
/** Old Town's paper thrown for a win: the town's blue, cream and a rust (never vermillion, never marigold). */
const CHEER: readonly Color[] = [new Color('#2F4A6E'), new Color('#F0E6D2'), new Color('#A8553A')];

/** A set piece's world is drawn from this far up the run, and this far past it. */
const REACH = 420;
const PAST = 90;
/** A swinging gate's pivot over the snow, and its yoke at rest. */
const PIVOT_H = 11;
const YOKE_H = 5.7;
const WIRE_H = 9.1;
/** Round 11: the surge's far line stands a mast this tall each side, a column of fire on it. (The course2 lane: 15 m,
 *  from 7.5, its fire twice as large: from the flight, 60 to 150 m short of it, the columns were two sparks among the
 *  shelf's ash cairns and no sort saw a far line to reach.) */
const FAR_MAST = 15;
/** Round 11 (the course2 lane): the forge gate's masts at a surge's lip, metres over the lip's height. */
const FORGE_H = 13.5;
/** Where a far-line mast's height is measured from: the ground past the edge, or the shelf's own height where that
 *  ground falls away to the lava. */
function farFoot(c: Course, x: number, z: number): number {
  return Math.max(c.ground(x, z), c.baseY(z) - 0.5);
}
/** Round 11: the First Drop's ring poles at the lip (their rings are light). (The course2 lane: masts of 22 m, and their
 *  rings twice the size, so they stand over the run-in's brow at the card: the run-in steepens into the lip, and at
 *  8.5 m, and at 12, the rings were two dots on the brow's line from the card's moment, 117 m short of the lip.) */
const RING_POLE = 22;
/** Round 11: Mirror Lake's lamps at the ice's edge, metres tall. (The course2 lane: 8.4, from 5.2, so the card's moment
 *  sees them over the approach's banners.) */
const SLIDE_LAMP = 8.4;
/** Round 11 (the course2 lane): the lake lamps' paper, the ice's deep blue (never the ghosts' mint). */
const LAKE = new Color('#3E78D0');
/** How far apart the lantern arches of a street of hops stand. */
const ARCH_STEP = 36;

const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);
const AXIS_Z = new Vector3(0, 0, 1);
const AXIS_X = new Vector3(1, 0, 0);
const q1 = new Quaternion();
const q2 = new Quaternion();
const v1 = new Vector3();
const v2 = new Vector3();

/** A temple bell, hung from its crown at the origin: a flared bronze body, a dark lip and a clapper. */
function bellGeo(sides: number): BufferGeometry {
  const prof = [new Vector2(0.001, 0), new Vector2(0.2, -0.04), new Vector2(0.34, -0.2), new Vector2(0.4, -0.62), new Vector2(0.46, -0.98), new Vector2(0.6, -1.2), new Vector2(0.56, -1.24), new Vector2(0.001, -1.1)];
  const bell = part(new LatheGeometry(prof, sides), '#FFFFFF');
  return merge([bell, box(0.16, 0.16, 0.16, new Color('#3A2A20'), [0, 0.06, 0]), box(0.12, 0.3, 0.12, new Color('#3A2A20'), [0, -1.3, 0])]);
}

/** A paper wheel in the xy plane, a metre in radius: eight vanes, two papers, both faces. */
function wheelGeo(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const rose = new Color('#FF9DBB');
  const white = new Color('#FFF4F0');
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = a0 + 0.62;
    const col = i % 2 ? rose : white;
    // (A vane is a quad with a short outer edge; one a face, so it is seen from both sides.)
    const a: [number, number, number] = [Math.cos(a0) * 0.12, Math.sin(a0) * 0.12, 0];
    const b: [number, number, number] = [Math.cos(a0), Math.sin(a0), 0];
    const d: [number, number, number] = [Math.cos(a1) * 0.9, Math.sin(a1) * 0.9, 0];
    const e: [number, number, number] = [Math.cos(a1) * 0.12, Math.sin(a1) * 0.12, 0];
    parts.push(quad(a, b, d, e, col), quad(e, d, b, a, col));
  }
  parts.push(box(0.26, 0.26, 0.1, new Color('#FFD34D'), [0, 0, 0]));
  return merge(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

interface Stamp {
  x: number;
  z: number;
  t: number;
}

interface Look {
  p: MomentPlay;
  /** What stands for this set piece (wires, pylons, posts), or null. */
  mesh: Mesh | null;
  /** Per item (a gate, a bell, an arch): 0 waiting, 1 taken, -1 missed; when it changed; a gate's last place. */
  st: Float32Array;
  at: Float32Array;
  gx: Float32Array;
  seen: number;
  mask: number;
  /** The leap's lip (rings, flourish), the arches of a street or a stair, and the side its rings hang. */
  lip: number;
  arches: number[];
  /** When it was won or lost (the world's clock), 0 before. */
  doneAt: number;
  won: boolean;
  /** Surge: when the sled left the lip and whether it left fast enough. */
  offAt: number;
  roar: boolean;
  wave: number;
  /** Round 11: where the rider was when it was won or lost (sim x, y, z), for what flies off from there. */
  ox: number;
  oy: number;
  oz: number;
  /** Round 12 (b1): the Caldera Leap's pace line, its head's lead on the rider (m; NaN before it runs). */
  pace: number;
}

export class VerbWorld {
  readonly root = new Object3D();
  private looks: Look[] = [];
  private readonly lanterns: Pool;
  private readonly bells: Pool;
  private readonly ropes: Pool;
  private readonly wheels: Pool;
  /** Marks where stomps landed, and the slide's scribe: rings of the last few. */
  private readonly stamps: Stamp[] = [];
  private readonly scribe: { x: number; z: number; yaw: number; dir: number }[] = [];
  private scribeLive = false;
  private scribeBroke = 0;
  private dust = 0;
  /** Round 11 (DECISIONS 444): The Span's plume on a 60 Hz clock (sprayclock.ts StepClock), not a throw a frame. */
  private readonly plume = new StepClock();
  /** Round 11 (the course2 lane, S10): the object the lens draws toward this frame (three.js space) and how much, 0 to 1
   *  (camera.ts stepPiece, through MarqueeWorld.pieceShot). Only where a set piece's beats otherwise show the sled's air
   *  or a plain street (a blind sort, notes/r11-course1.md section 4): a swinging gate's baskets, a stair's next landing,
   *  a surge's forge gate and then its far line. */
  readonly focus = { x: 0, y: 0, z: 0, w: 0 };
  /** Round 11 (the course2 lane): a swinging gates set piece is open (its card to its decision). A perfect landing there
   *  presses no crater and throws no ring of powder (world.ts asks through MarqueeWorld.quietLanding): round the sled it
   *  lay as a stomp's ripple, and a blind sort read Ash Market as steps. */
  quiet = false;

  constructor(private readonly kit: MomentKit) {
    this.lanterns = kit.pool(lanternGeo(8), 150, kit.lit);
    this.bells = kit.pool(bellGeo(10), 40, kit.lit);
    this.ropes = kit.pool(box(0.07, 1, 0.07, INK, [0, -0.5, 0]), 120);
    this.wheels = kit.pool(wheelGeo(), 6, kit.lit);
  }

  /** Whether this file draws this set piece's verb (the fifth mountain's are the lanternworld lane's; round 9, the
   *  Old Run's three are its own world's, oldrunworld.ts, Gullhaven's three its own, gullhavenpieces.ts, and Gablefall's
   *  three its own, gablefallpieces.ts). */
  owns(p: MomentPlay): boolean {
    return p.verb !== 'follow' && p.verb !== 'kindle' && p.verb !== 'carry' && p.verb !== 'peal' && p.verb !== 'split' && p.verb !== 'glaze' && p.verb !== 'beam' && p.verb !== 'soar' && p.verb !== 'stacks' && p.verb !== 'chain' && p.verb !== 'awnings' && p.verb !== 'washing';
  }

  build(c: Course, plays: readonly MomentPlay[]): void {
    for (const l of this.looks) {
      if (!l.mesh) continue;
      this.root.remove(l.mesh);
      l.mesh.geometry.dispose();
    }
    this.looks = [];
    for (const p of plays) {
      if (!this.owns(p)) continue;
      const lip = c.leaps.find((q) => q.z >= p.z0 && q.z < p.z1)?.z ?? p.lip;
      const arches: number[] = [];
      if (p.verb === 'steps') {
        if (p.steps.length) arches.push(...p.steps);
        else for (let z = p.z0 + 24; z < p.z1 - 10; z += ARCH_STEP) arches.push(z);
      }
      const n = Math.max(1, p.gates.length, p.targets.length, arches.length, 8);
      const parts = this.statics(c, p, lip, arches);
      const mesh = parts.length ? new Mesh(merge(parts), this.kit.toon) : null;
      if (mesh) {
        mesh.visible = false;
        this.root.add(mesh);
      }
      this.looks.push({ p, mesh, st: new Float32Array(n), at: new Float32Array(n), gx: new Float32Array(n), seen: 0, mask: 0, lip, arches, doneAt: 0, won: false, offAt: 0, roar: false, wave: -1, ox: 0, oy: 0, oz: 0, pace: NaN });
    }
    this.reset();
  }

  reset(): void {
    this.stamps.length = 0;
    this.scribe.length = 0;
    this.scribeLive = false;
    this.scribeBroke = 0;
    for (const l of this.looks) {
      l.st.fill(0);
      l.at.fill(0);
      l.p.gates.forEach((g, i) => (l.gx[i] = gateX(g, 0)));
      l.seen = 0;
      l.mask = 0;
      l.doneAt = 0;
      l.won = false;
      l.offAt = 0;
      l.roar = false;
      l.wave = -1;
      l.pace = NaN;
    }
  }

  /** What stands for a set piece: wires over a street, a forge gate's pylons, an arch's posts. Always outside
   *  the corridor or over it, never on the snow a sled rides. */
  private statics(c: Course, p: MomentPlay, lip: number, arches: number[]): BufferGeometry[] {
    const out: BufferGeometry[] = [];
    const edge = (z: number, side: number, pad: number): number => c.centerX(z) + side * (c.halfWidth(z) + pad);
    if (p.verb === 'gates') {
      for (const g of p.gates) {
        const y = c.ground(g.x, g.z) + (g.amp > 0 ? PIVOT_H : WIRE_H);
        out.push(seg([edge(g.z, -1, 1.4), y, -g.z], [edge(g.z, 1, 1.4), y, -g.z], 0.05, INK, 3));
        if (g.amp > 0) out.push(box(0.5, 0.36, 0.5, shade(INK, 1.5), [g.x, y, -g.z]));
      }
    } else if (p.verb === 'shatter') {
      for (const t of p.targets) {
        const y = c.ground(t.x, t.z) + PIVOT_H;
        out.push(seg([edge(t.z, -1, 1.4), y, -t.z], [edge(t.z, 1, 1.4), y, -t.z], 0.05, INK, 3));
      }
    } else if (p.verb === 'surge' && p.far > 0) {
      // The forge gate: two pylons of stacked basalt outside the lip (two pairs for the far shelf), a brazier
      // shelf for each flame; and low braziers either side of the far line.
      const rock = new Color('#1E1A22');
      const iron = new Color('#3B3036');
      const pairs = p.speed >= 46 ? [lip - 3, lip - 19] : [lip - 3];
      for (const z of pairs) {
        for (const side of [-1, 1]) {
          // (A slim iron mast with a bowl a flame: a torch stand, never a wall beside the run.)
          const x = edge(z, side, 2.6);
          // (Round 11: measured from the lip's own height where the ground beside it falls to the lava.)
          const y = farFoot(c, x, z) - 0.6;
          // (Round 11, the course2 lane: 13.5 m, from 9.2, its bowls 2.2 m apart, so from the card's moment, 130 m up the
          // run-in, the gate and its climbing flames stand over the lip; at 9.2 m nothing of it showed there.)
          out.push(seg([x, Math.min(y, c.ground(x, z) - 0.6), -z], [x, y + FORGE_H, -z], 0.16, iron, 5));
          for (let k = 0; k < 5; k++) out.push(box(1, 0.16, 1, shade(iron, 1.3), [x, y + 1.8 + k * 2.2, -z], [0, 0.6, 0]));
        }
      }
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const z = p.far + (k - 1) * 5;
          const x = edge(z, side, 1.4);
          // (Round 11, the course1 lane: the middle one a tall mast, a column of fire to come down past, seen from the
          // lip and from the air; a blind sort never saw the low braziers at the far line.)
          const h = k === 1 ? FAR_MAST : 1.1;
          // (Where the shelf's edge drops to the lava, the mast rises out of it: its head stands over the shelf's own
          // height, never down in the lake where the frames could not see it.)
          const g = c.ground(x, z);
          const top = farFoot(c, x, z) + h;
          out.push(seg([x, Math.min(g, top - h) - 0.4, -z], [x, top, -z], k === 1 ? 0.16 : 0.1, iron, 5), box(k === 1 ? 1.3 : 0.9, 0.18, k === 1 ? 1.3 : 0.9, shade(rock, 1.6), [x, top, -z], [0, 0.6, 0]));
        }
      }
    } else if (p.verb === 'collapse') {
      // Lamp posts down the span's edges; from the far end, the keystone's two pylons of ice.
      const post = new Color('#56607E');
      for (let z = p.z0 + 6; z < p.z1; z += 12) {
        for (const side of [-1, 1]) {
          const x = edge(z, side, 0.7);
          const y = c.ground(x, z);
          out.push(seg([x, y - 0.3, -z], [x, y + 2.3, -z], 0.07, post, 4), box(0.3, 0.08, 0.3, post, [x, y + 2.3, -z]));
        }
      }
      if (p.from === 1) {
        const ice = new Color('#BFD9F5');
        for (const side of [-1, 1]) {
          const x = edge(p.keystone, side, 1.5);
          const y = c.ground(x, p.keystone);
          out.push(box(1.3, 4.4, 1.3, ice, [x, y + 1.9, -p.keystone], [0, 0.6, side * 0.08]), box(0.8, 2.4, 0.8, shade(ice, 1.15), [x + side * 0.2, y + 5, -p.keystone], [0, 0.2, side * 0.14]));
        }
      }
    } else if (p.verb === 'steps') {
      // (Round 11, the course1 lane: round 7 hung a string of lanterns across the run at each step, the same prop as a
      // lantern gate's and a bell's wire, and a blind sort read the steps as gates. A step hangs nothing over the run
      // now: what says "stomp here" is the mark on the landing, and its light stands at the sides.)
      // A stair: a lacquer post each side of every step's lip, an arm at its head that a paper banner hangs from (the
      // banner is lit paper, drawn each frame with the lanterns). A street of hops: a flag pole each side at every
      // landing, its banner in the town's blue and cream facing up the street.
      const wood = new Color('#5E2A3A');
      const blue = new Color('#2F4A6E');
      const cream = new Color('#F0E6D2');
      // (Round 12, b1, S3: a stair's banners hang down its risers' faces, steps(), and its posts at the sides are gone.)
      for (const z of p.steps.length ? [] : arches) {
        for (const side of [-1, 1]) {
          const x = edge(z, side, p.steps.length ? 1.5 : 0.8);
          const g = c.ground(x, z);
          const y = Math.max(g, c.baseY(z)) + 6.4;
          if (p.steps.length) {
            out.push(seg([x, g - 0.4, -z], [x, y, -z], 0.09, wood, 4), seg([x, y, -z], [x - side * 1.3, y, -z], 0.06, wood, 4));
          } else {
            out.push(seg([x, g - 0.4, -z], [x, y + 0.6, -z], 0.07, INK, 4), seg([x, y, -z], [x - side * 1.5, y, -z], 0.04, INK, 3));
            out.push(box(1.3, 2.6, 0.06, blue, [x - side * 0.8, y - 1.35, -z]), box(1.32, 0.42, 0.08, cream, [x - side * 0.8, y - 1.1, -z]));
          }
        }
      }
    } else if (p.verb === 'rings') {
      // (Round 11, the course1 lane: the tell. A blind sort found the rings past the brow at the card's moment, so the lip
      // stands two tall poles, a ring of light on each (rings() lights them), seen from the run-in.)
      for (const side of [-1, 1]) {
        const x = edge(lip - 3, side, 2.2);
        const y = c.ground(x, lip - 3);
        out.push(seg([x, y - 0.5, -(lip - 3)], [x, y + RING_POLE, -(lip - 3)], 0.16, INK, 5));
      }
    } else if (p.verb === 'slide') {
      // (Round 11: the tell. Standing lamps at the ice's edge where the lake opens, the scribe's ice blue, either bank.)
      for (let k = 0; k < 3; k++) {
        const z = p.z0 + 6 + k * 16;
        for (const side of [-1, 1]) {
          const x = edge(z, side, 1.6);
          const y = c.ground(x, z);
          out.push(seg([x, y - 0.4, -z], [x, y + SLIDE_LAMP, -z], 0.12, new Color('#56607E'), 5));
        }
      }
    } else if (p.verb === 'flourish') {
      const wood = new Color('#5E2A3A');
      for (const side of [-1, 1]) {
        const x = edge(lip - 4, side, 2.4);
        const y = c.ground(x, lip - 4);
        out.push(seg([x, y - 0.5, -(lip - 4)], [x, y + 6.2, -(lip - 4)], 0.11, wood, 5));
      }
    } else if (p.verb === 'race' && p.style === 'sprint') {
      // The station's signal mast (three lamps the frame lights) and two brackets at the far end.
      const iron = new Color('#3B3036');
      const zs = p.z0 + Math.max(0, p.lead) - 6;
      cablePoint(c, p.side, zs, v1);
      out.push(seg([v1.x - p.side * 1.2, v1.y - 5.5, v1.z], [v1.x - p.side * 1.2, v1.y - 0.4, v1.z], 0.09, iron, 4), box(0.5, 2.2, 0.3, iron, [v1.x - p.side * 1.2, v1.y - 1.6, v1.z]));
    }
    return out;
  }

  /** The director's beats: which set piece is on, and each gate threaded or missed as the sim decides it. */
  beats(list: readonly Beat[], ctx: StageCtx): void {
    const s = ctx.s;
    for (const b of list) {
      if (b.type !== 'moment') continue;
      const l = this.looks.find((q) => q.p.key === b.key);
      if (!l) continue;
      const carrier = v2.set(s.vx, 0, -s.vz);
      const here = v1.set(s.x, s.y + 0.8, -s.z);
      if (b.verb === 'gates' && (b.phase === 'step' || b.phase === 'miss')) {
        const i = l.seen++;
        if (i < l.p.gates.length) {
          l.st[i] = b.phase === 'step' ? 1 : -1;
          l.at[i] = ctx.time;
          if (b.phase === 'step') ctx.particles.sparkle(v1.set(l.gx[i], s.y + 1.4, -l.p.gates[i].z), WHITE_GOLD, ctx.low ? 12 : 26, 3.6, 0.6, 0.24, carrier, 0.5);
          // (Round 12, b1: a missed fire gate's curtain drops to embers on the snow, curtain() above.)
          else if (ctx.course.biome === 'volcanic' && !ctx.reduced) {
            const g = l.p.gates[i];
            ctx.particles.sparkle(v1.set(l.gx[i], ctx.course.ground(g.x, g.z) + YOKE_H - 1.6, -g.z), EMBER, ctx.low ? 8 : 20, 1.6, 0.9, 0.24, null, -1.6);
          }
        }
      } else if (b.verb === 'steps' && b.phase === 'step') {
        this.stamp(s.x, s.z, ctx.time);
        ctx.particles.flakes(s.x, s.y + 0.4, -s.z, l.p.steps.length ? PETALS : [WHITE_GOLD, PAPER], ctx.low ? 14 : 34, 2.6, 2.2, 0.16);
        ctx.particles.sparkle(here, l.p.steps.length ? ROSE : WHITE_GOLD, ctx.low ? 10 : 24, 3.6, 0.8, 0.24, carrier, 0.6);
        // (Round 11: down a street the stomp shakes the snow off the eaves either side.)
        if (!l.p.steps.length) {
          const c = ctx.course;
          for (const side of [-1, 1]) ctx.particles.flakes(c.centerX(s.z) + side * (c.halfWidth(s.z) + 1.5), s.y + 6, -s.z - 8, [WHITE, WHITE, ICE], ctx.low ? 12 : 30, 1.6, 2.8, 0.2);
        }
        // The arch nearest behind the stomp takes it; down a street, a wave of light runs on ahead.
        let k = -1;
        for (let i = 0; i < l.arches.length; i++) if (l.arches[i] <= s.z + 6) k = i;
        if (l.p.steps.length && k >= 0) {
          l.st[k] = 1;
          l.at[k] = ctx.time;
        }
        l.seen = b.n;
        l.wave = ctx.time;
      } else if (b.verb === 'steps' && b.phase === 'miss') {
        // A row broken: what was lit gutters, and the count starts again.
        if (l.p.row) {
          l.st.fill(0);
          l.seen = 0;
        }
        l.wave = -1;
      } else if (b.verb === 'rings' && b.phase === 'step') {
        ctx.particles.sparkle(here, WHITE_GOLD, ctx.low ? 14 : 30, 4, 0.7, 0.26, carrier, 0.3);
      } else if (b.verb === 'slide' && b.phase === 'step') {
        this.stamp(s.x, s.z, ctx.time);
        ctx.particles.sparkle(here, ICE, ctx.low ? 10 : 22, 3.2, 0.6, 0.22, carrier, 0.4);
      } else if (b.verb === 'slide' && b.phase === 'miss') {
        this.scribeBroke = ctx.time;
      }
      if (b.phase === 'won' || b.phase === 'lost') {
        l.doneAt = ctx.time;
        l.won = b.phase === 'won';
        l.ox = s.x;
        l.oy = s.y;
        l.oz = s.z;
        if (l.won) {
          ctx.particles.sparkle(here, LIGHT, ctx.low ? 18 : 44, 4.6, 0.8, 0.28, carrier, 0.5);
          if (b.verb === 'flourish') for (const side of [-1, 1]) ctx.particles.flakes(s.x + side * 4, s.y + 0.6, -s.z - 6, PETALS, ctx.low ? 24 : 70, 4.5, 3.4, 0.17);
        }
        this.outcome(ctx, l, b.verb);
      }
    }
  }

  /**
   * Round 11 (the course1 lane): a set piece won or lost in its own objects, not only the rider's sparkle. Particles
   * only (no draw of their own); what lasts (a flight of lanterns, braziers roaring, bells swinging, lamps blazing) is
   * drawn by each verb's own update from `doneAt` and `won`.
   */
  private outcome(ctx: StageCtx, l: Look, verb: string): void {
    const { s, particles } = ctx;
    const c = ctx.course;
    const p = l.p;
    const n = (lo: number, hi: number): number => (ctx.low ? lo : hi);
    const up = v2.set(0, 0, 0);
    if (verb === 'steps') {
      if (l.won && p.steps.length) {
        // A gust of petals runs up the steps past the rider.
        for (let k = 0; k < 4; k++) spout(particles, s.x + (k % 2 ? 3 : -3), s.y + 0.4, s.z + 10 + k * 9, PETALS, 34, 6.5, 2.6, 2.6, 0.24, ctx.low, 0, 2.4);
      } else if (l.won) {
        // Old Town's street cheers: paper in the town's colours thrown up from both sides.
        for (const side of [-1, 1]) for (let k = 0; k < 2; k++) spout(particles, c.centerX(s.z + 16 + k * 12) + side * (c.halfWidth(s.z + 16) + 0.5), s.y + 2.5, s.z + 16 + k * 12, CHEER, 30, 7, 1.4, 2.6, 0.26, ctx.low, -side * 2.4, 3);
      } else for (const side of [-1, 1]) particles.flakes(c.centerX(s.z) + side * (c.halfWidth(s.z) + 1.5), s.y + 5.5, -(s.z + 6), [WHITE, ICE], n(8, 22), 1.2, 1.6, 0.22);
    } else if (verb === 'gates') {
      const fire = c.biome === 'volcanic';
      for (let i = 0; i < p.gates.length; i++) {
        const g = p.gates[i];
        if (g.z < s.z - 30 || g.z > s.z + 160) continue;
        const y = c.ground(l.gx[i], g.z) + YOKE_H;
        for (const side of [-1, 1]) {
          const x = l.gx[i] + side * (g.hw + 0.2);
          if (fire && l.won) particles.sparkle(v1.set(x, y, -g.z), EMBER, n(10, 26), 5.2, 1.1, 0.3, up, 1.4);
          else if (fire) particles.flakes(x, y + 0.6, -g.z, SMOKE, n(6, 16), 1.2, 2.2, 0.26);
          else if (!l.won) particles.sparkle(v1.set(x, y - 1.5, -g.z), DIM, n(4, 10), 1.6, 0.5, 0.2, up, 0.2);
        }
      }
    } else if (verb === 'shatter' && l.won) {
      for (const t of p.targets) {
        if (t.z < s.z - 20 || t.z > s.z + 200) continue;
        particles.sparkle(v1.set(t.x, c.ground(t.x, t.z) + t.h + 2.2, -t.z), HOT, n(8, 20), 3.6, 0.8, 0.26, up, 0.4);
      }
    } else if (verb === 'rings') {
      if (!l.won) particles.sparkle(v1.set(s.x, s.y + 3, -(s.z + 8)), DIM, n(8, 18), 2.4, 0.5, 0.22, up, 0.2);
    } else if (verb === 'collapse') {
      // Lost: the snow gives under the sled, a burst of powder and ice off the span's edge.
      if (!l.won) {
        particles.flakes(s.x, s.y + 0.3, -s.z, [WHITE, ICE, ICE], n(20, 60), 3.4, 2.6, 0.2);
        ctx.breaks?.shatter('ice', s.x, s.y, -s.z, v2.set(s.vx * 0.3, 0, -s.vz * 0.3), 1, 0);
      }
    } else if (verb === 'surge' && !l.won && p.far > 0) {
      for (const side of [-1, 1]) {
        const x = c.centerX(p.far) + side * (c.halfWidth(p.far) + 1.4);
        particles.flakes(x, c.ground(x, p.far) + 2.6, -p.far, SMOKE, n(8, 20), 1.4, 2.4, 0.3);
      }
    } else if (verb === 'slide' && !l.won) {
      particles.sparkle(v1.set(s.x, s.y + 0.2, -s.z), ICE, n(10, 26), 2.8, 0.4, 0.2, up, 0.3);
    }
  }

  /** A paper lantern: half as large again as its form and bright enough to be the light in a day frame. */
  private lan(x: number, y: number, z: number, q: Quaternion | null, sx: number, sy: number, sz: number, col: Color, lum: number): void {
    this.lanterns.put(x, y, z, q, sx * 1.45, sy * 1.45, sz * 1.45, col, lum * 1.8);
  }

  private stamp(x: number, z: number, t: number): void {
    if (this.stamps.length >= 8) this.stamps.shift();
    this.stamps.push({ x, z, t });
  }

  update(ctx: StageCtx): void {
    const sim = ctx.sim;
    if (!sim || ctx.mode === 'title') {
      for (const l of this.looks) if (l.mesh) l.mesh.visible = false;
      this.focus.w = 0;
      this.quiet = false;
      return;
    }
    const s = ctx.s;
    const c = ctx.course;
    const mo = sim.mo;
    const breathe = ctx.reduced ? 1.4 : 1.3 + 0.4 * Math.sin(ctx.time * 6.2);
    this.focus.w = 0;
    this.quiet = false;
    for (const l of this.looks) {
      const p = l.p;
      const on = s.z > p.z0 - REACH && s.z < p.z1 + PAST;
      if (l.mesh && l.mesh.visible !== on) l.mesh.visible = on;
      if (!on) continue;
      const active = mo.active === p.index;
      const over = !active && mo.next > p.index;
      if (active) l.mask = mo.mask;
      if (!over && ctx.mode === 'run') this.aim(ctx, l, active);
      switch (p.verb) {
        case 'gates':
          this.gates(ctx, l, active, over, breathe);
          break;
        case 'shatter':
          this.shatter(ctx, l, active, over, breathe);
          break;
        case 'surge':
          this.surge(ctx, l, active, over, breathe);
          break;
        case 'collapse':
          this.collapse(ctx, l, active, over, breathe);
          break;
        case 'race':
          this.race(ctx, l, active, over, breathe);
          break;
        case 'rings':
          this.rings(ctx, l, active, over, breathe);
          break;
        case 'slide':
          this.slide(ctx, l, active, over);
          break;
        case 'steps':
          this.steps(ctx, l, active, over, breathe);
          break;
        case 'flourish':
          this.flourish(ctx, l, active, over);
          break;
        default:
          break;
      }
    }
    // Where stomps landed and a slide's quarters fell: ripples that fade in three seconds.
    for (const m of this.stamps) {
      const age = ctx.time - m.t;
      if (age > 3 || age < 0) continue;
      const k = 1 - age / 3;
      this.kit.decal(c, m.x, m.z, 3 + age * 4, 3 + age * 4, WHITE_GOLD, 1.6 * k * k, DECAL_RIPPLE);
      if (age < 0.5) pushLocalLight(m.x, c.ground(m.x, m.z) + 1, -m.z, 1, 0.85, 0.55, 12, 1.4 * (1 - age * 2));
    }
  }

  /**
   * Round 11 (the course2 lane, S10): the object a set piece's lens holds, where its beats showed the sled's air or a
   * plain street. Always the next thing the player steers for, so the look leads the steering:
   *  - a swinging gate (Ash Market): the next gate more than 12 m ahead, at its baskets' height, where the sway has it;
   *  - a stair (Petal Steps): the next landing more than 8 m ahead, on the snow under its step's lip;
   *  - a surge (the Caldera Leap): the forge gate at the lip until the last 30 m to it, then the far line to come down
   *    past, through the flight.
   */
  private aim(ctx: StageCtx, l: Look, active: boolean): void {
    const p = l.p;
    const s = ctx.s;
    const c = ctx.course;
    // (Comes in from `far` metres off to whole at `near`.)
    const near = (d: number, far: number, nearM: number): number => {
      const k = Math.max(0, Math.min(1, (far - d) / (far - nearM)));
      return k * k * (3 - 2 * k);
    };
    let x = 0;
    let y = 0;
    let z = 0;
    let w = 0;
    if (p.verb === 'gates' && p.style === 'swing') {
      if (s.z > p.z0 - 90 && s.z < p.z1) this.quiet = true;
      for (let i = active ? l.seen : 0; i < p.gates.length; i++) {
        const g = p.gates[i];
        const d = g.z - s.z;
        if (d <= 12) continue;
        x = l.gx[i];
        z = g.z;
        y = c.ground(g.x, g.z) + YOKE_H - 2.2;
        w = near(d, 85, 60);
        break;
      }
    } else if (p.verb === 'steps' && p.style === 'stair') {
      for (const a of l.arches) {
        const tz = a + 11;
        const d = tz - s.z;
        // (Round 12, b1, S3: held through the flight over its lip, so the look tips down to the tread below as the sled
        // goes over; it was let go 3 m past the lip and the look rose to the next landing, 60 m on.)
        if (d <= (s.grounded ? 8 : -2)) continue;
        x = c.safeX(tz);
        z = tz;
        y = c.ground(x, tz) - 1;
        w = near(d, 90, 65);
        break;
      }
    } else if (p.verb === 'surge' && p.far > 0) {
      const gz = l.lip - 3;
      if (gz - s.z > 30) {
        x = c.centerX(gz);
        z = gz;
        y = farFoot(c, x, gz) + 6;
        w = near(gz - s.z, 170, 130);
      } else if (p.far - s.z > 20) {
        x = c.centerX(p.far);
        z = p.far;
        y = farFoot(c, x, p.far) + 3;
        w = 1;
      }
    }
    if (w > this.focus.w) {
      this.focus.x = x;
      this.focus.y = y;
      this.focus.z = -z;
      this.focus.w = w;
    }
  }

  // ---------------------------------------------------------------- gates

  private gates(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    const per = ctx.low ? 2 : 3;
    const ticks = sim && active ? sim.tick - sim.mo.t0 : 0;
    const nextI = active ? l.seen : over ? -1 : 0;
    // (Round 11: a forge town's gates are baskets of fire; the rest keep their paper lanterns.)
    const fire = c.biome === 'volcanic';
    const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
    let linked = 0;
    if (over && l.won && done >= 0 && done < 7) {
      if (fire) {
        // Won in the forge town: the street's braziers roar in turn down to the square, a pair every 14 m.
        for (let k = 0; k < (ctx.low ? 8 : 14); k++) {
          const z = s.z + 10 + k * 14;
          const u = done * 70 - k * 14;
          if (u < 0) continue;
          const roar = Math.max(0, 1 - u / 120);
          for (const side of [-1, 1]) {
            const x = c.centerX(z) + side * (c.halfWidth(z) + 0.6);
            const y = c.ground(x, z);
            kit.glow(x, y + 1.6 + 1.4 * roar, z, 2.4 + 3.4 * roar, roar > 0.5 ? HOT : EMBER, 1.4 + 1.2 * roar, GLOW_FLAME, 0.7);
          }
        }
      } else {
        // Won in the cavern: a flight of its lanterns lets go ahead of the rider and rises into the dawn.
        for (let k = 0; k < (ctx.low ? 6 : 12); k++) {
          const t = done - k * 0.08;
          if (t <= 0) continue;
          // (Near enough to be the frame's: a flight 10 to 40 m ahead of the sled 0.7 s on, climbing past the lens's line.)
          // (Spread wide and long, so the flight reads as lanterns letting go, never one clump.)
          const z = l.oz + 30 + ((k * 17) % 60);
          const x = c.centerX(z) + (((k * 37) % 17) / 16 - 0.5) * 1.9 * c.halfWidth(z);
          const y = c.ground(x, z) + 3 + t * (3.6 + 0.4 * (k % 3)) + 0.6 * t * t;
          this.lan(x + Math.sin(t + k) * 1.2, y, z, null, 1.9, 1.9, 1.9, WHITE_GOLD, 1.5);
        }
      }
    }
    for (let i = 0; i < p.gates.length; i++) {
      const g = p.gates[i];
      if (g.z < s.z - 40 || g.z > s.z + 300) continue;
      const st = l.st[i];
      const age = ctx.time - l.at[i];
      // A gate that swings is where the sim's sway has it: at rest until the rider arrives, held where it
      // was once it is decided.
      if (g.amp > 0 && active && st === 0) l.gx[i] = gateX(g, ticks);
      const gx = l.gx[i];
      const y0 = c.ground(gx, g.z);
      const next = i === nextI;
      let lum = next ? breathe : 0.75;
      let col = LIGHT;
      if (st === 1) {
        lum = age < 0.25 ? 1.5 : Math.max(0, 1.3 * (1 - (age - 0.25) / 0.9));
        col = WHITE_GOLD;
      } else if (st === -1) {
        lum = 0.2;
        col = DIM;
      } else if (fire) col = EMBER;
      // The yoke: hung from the wire where a gate sits; on a pendulum's two ropes where it swings.
      const swing = g.amp > 0;
      const py = c.ground(g.x, g.z) + PIVOT_H;
      const len = PIVOT_H - YOKE_H;
      const a = swing ? Math.asin(Math.max(-0.95, Math.min(0.95, (gx - g.x) / len))) : 0;
      const yy = swing ? py - len * Math.cos(a) : y0 + YOKE_H;
      const half = g.hw + 0.2;
      q1.setFromAxisAngle(AXIS_Z, a);
      const flown = st === 1 && age > 0.1 && !fire;
      if (!flown || age < 1.2) {
        // (The yoke is a rope drawn level: the rope's form lies along -y, so it is turned a quarter.)
        q2.setFromAxisAngle(AXIS_Z, a + Math.PI / 2);
        this.ropes.put(gx - half * Math.cos(a), yy - half * Math.sin(a), g.z, q2, 1.6, 2 * half, 1.6, null);
      }
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? -1 : 1;
        const ex = gx + side * half * Math.cos(a);
        const ey = yy + side * half * Math.sin(a);
        if (swing) {
          v1.set(ex - g.x, ey - py, 0);
          const rl = v1.length();
          q2.setFromUnitVectors(DOWN, v1.multiplyScalar(1 / rl));
          this.ropes.put(g.x, py, g.z, q2, 1, rl, 1, null);
        } else {
          this.ropes.put(ex, y0 + WIRE_H, g.z, null, 1, y0 + WIRE_H - ey, 1, null);
        }
        if (fire) {
          // (Round 11, the course1 lane: Ash Market's gates are the forge town's own light, a basket of fire swung on
          // its chains at each end of the yoke, not paper lanterns: a blind sort read the two gates pieces as one.)
          // Waiting it burns; the next one burns tallest and breathes; threaded it flares white-hot and spits; missed,
          // it drops to a smoulder; the set piece lost, every basket goes out in smoke.
          // (Round 11: hung where a string's lowest lantern hangs, on a chain from the yoke's end, so the two fires
          // frame the gap at the rider's height instead of passing over the lens.)
          const by = ey - 2.4;
          this.ropes.put(ex, ey, g.z, null, 0.7, ey - by - 0.4, 0.7, null);
          const dead = st === -1 || (over && !l.won);
          // (Over the lens the fire is held small: at full size a basket overhead washed the frame's top half orange.)
          const nearK = Math.max(0.3, Math.min(1, (g.z - s.z + 2) / 18));
          const blaze = (st === 1 ? 1.6 + 1.6 * Math.exp(-1.6 * age) : over && l.won ? 1.5 + 0.8 * Math.max(0, 1 - done / 3) : next ? 0.9 + 0.35 * breathe : 0.8) * nearK;
          // (A basket as wide as the lanterns' string is tall, and a fire as tall again: at 40 m the first ones read as
          // two candles.)
          this.lanterns.put(ex, by, g.z, null, 3.2, 1.1, 3.2, IRON, 1);
          if (!dead) {
            const fl = ctx.reduced ? 1 : 0.9 + 0.2 * Math.sin(ctx.time * 11 + i * 2 + side);
            kit.glow(ex, by + 2.2 * blaze, g.z, 6.4 * blaze, st === 1 && age < 0.6 ? WHITE_GOLD : EMBER, 2.4 * fl, GLOW_FLAME, 0.7);
            kit.glow(ex, by + 1.3 * blaze, g.z, 3.4 * blaze, HOT, 2.6 * fl, GLOW_FLAME, 0.7);
            kit.glow(ex, by + 1.4, g.z, 13 * blaze, EMBER, 0.34 * blaze, GLOW_SOFT, 0.7);
          } else kit.glow(ex, by + 0.6, g.z, 2, DIM, 1.2, GLOW_FLAME, 0.7);
          continue;
        }
        // Three lanterns down each string, the largest lowest. Threaded, they slip the string and rise; missed, they
        // gutter and slide down their string (round 11); the set piece won, the last of them let go and rise too.
        const free = over && l.won && st !== -1 ? Math.max(0, done - 0.2) : 0;
        for (let j = 0; j < per; j++) {
          const t = st === 1 ? Math.max(0, age - j * 0.12) : free > 0 ? Math.max(0, free - j * 0.15) : 0;
          if (t > 7.5) continue;
          const lx = ex + side * t * (0.3 + 0.15 * j) - a * 0.25 * (j + 1);
          const drop = st === -1 ? Math.min(1.6, age * 2.4) * (1 + 0.3 * j) : 0;
          const ly = ey - 0.62 - j * 1.0 + t * (2 + t * 0.55) - drop;
          const k2 = (1.7 - j * 0.16) * (per === 2 ? 1.25 : 1);
          this.lan(lx, ly, g.z, null, k2, k2, k2, col, st === 1 || free > 0 ? Math.max(0.9, lum) : lum);
        }
        if (lum > 0.3) kit.glow(ex, ey - 1.6, g.z, 4.2, col, 0.22 * lum, GLOW_SOFT, 0.6);
      }
      if (fire) this.curtain(ctx, l, i, gx, yy, a, half, next, over && !l.won, breathe);
      // Its light on the snow in the opening; the next gate is called with a chevron.
      // (Round 11: under a fire basket the opening keeps a low ember glow when threaded; the white-gold flare of a lantern
      // gate's pool, seen from behind the sled at the threading, lay round it as a ring a blind sort read as a stomp's.)
      kit.decal(c, gx, g.z, 2 * g.hw + 2, 6, fire ? EMBER : col, fire ? (st === -1 ? 0.15 : 0.55) : Math.min(1.5, lum));
      if (next && g.z > s.z + 6) kit.decal(c, gx, g.z - 8, 4.4, 6, MARK, breathe, DECAL_CHEVRON);
      // (Round 11: not for a fire basket: seen from behind the sled the ring lay round it like a stomp's ripple, and a
      // blind sort read Ash Market as steps. A basket answers with its own flare and embers.)
      if (st === 1 && age < 0.7 && g.z > s.z + 4 && !fire) kit.glow(gx, y0 + 2.6, g.z, 4 + age * 8, WHITE_GOLD, 0.6 * (1 - age / 0.7), GLOW_RING);
      if (swing && st === 0 && !ctx.low) kit.decal(c, g.x, g.z, 1, 2 * g.amp + 2 * g.hw, LIGHT, 0.55, DECAL_LINE, Math.PI / 2);
      // Gates that sit: a faint line on the snow from one opening to the next, so the pattern reads (turn
      // about, or two and two).
      if (!swing && st === 0 && i + 1 < p.gates.length && g.z > s.z - 4 && linked < (ctx.low ? 2 : 4)) {
        const h = p.gates[i + 1];
        const dx = h.x - g.x;
        const dz = h.z - g.z;
        kit.decal(c, g.x + dx / 2, g.z + dz / 2, 1.3, Math.hypot(dx, dz) - 4, LIGHT, linked === 0 ? 1 : 0.6, DECAL_LINE, Math.atan2(dx, dz));
        linked++;
      }
      if (lum > 0.05 && Math.abs(g.z - s.z) < 95) pushLocalLight(gx, y0 + 3.6, -g.z, col.r, col.g * 0.8, col.b * 0.5, 9 + g.hw * 1.6, Math.min(1.6, lum * 0.75));
    }
  }

  /**
   * Round 12 (b1, S3; notes/r12-s0.md section 7): Ash Market was read as kindle, as a basket flaring as it is passed is a
   * kindled lamp, and a gate's two baskets stand far apart and each reads alone. The gate is the gap: a curtain of fire
   * hangs along the yoke between the baskets, a low fringe of flame over the opening that swings with it. Threaded, it
   * parts, its two halves drawn back to the baskets and burning out there as they flare; missed, it drops to embers on the
   * snow. Glows only (the kit's one draw); under reduced motion it goes out where it hangs, without parting or falling.
   */
  private curtain(ctx: StageCtx, l: Look, i: number, gx: number, yy: number, a: number, half: number, next: boolean, dead: boolean, breathe: number): void {
    const { kit, s } = ctx;
    const c = ctx.course;
    const z = l.p.gates[i].z;
    if (z < s.z - 10 || z > s.z + 170) return;
    const st = l.st[i];
    const age = ctx.time - l.at[i];
    let part = 0;
    let fall = 0;
    let cool = 0;
    let fade = 1;
    if (st === 1) {
      const k = Math.min(1, age / 0.3);
      part = ctx.reduced ? 1 : k * (2 - k);
      fade = ctx.reduced ? Math.max(0, 1 - age / 0.5) : Math.max(0, 1 - Math.max(0, age - 0.3) / 0.5);
    } else if (st === -1) {
      cool = Math.min(1, age / 0.5);
      fall = ctx.reduced ? 0 : Math.min(1, age / 0.55);
      fade = Math.max(0, 1 - Math.max(0, age - 0.6) / 1.6);
    } else if (dead) return;
    if (fade <= 0) return;
    const n = ctx.low ? 4 : 8;
    // (Held small over the lens, as the baskets are.)
    const nearK = Math.max(0.3, Math.min(1, (z - s.z + 2) / 18));
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let j = 0; j < n; j++) {
      const u0 = (((j + 0.5) / n) * 2 - 1) * 0.8;
      const end = u0 < 0 ? -1 : 1;
      const u = u0 + (end * 0.92 - u0) * part;
      const bx = gx + u * half * ca;
      const hang = yy + u * half * sa - 1.5;
      const ground = c.ground(bx, z) + 0.35;
      const y = hang + (ground - hang) * fall * fall;
      const fl = ctx.reduced ? 1 : 0.85 + 0.3 * Math.sin(ctx.time * 13 + j * 1.7 + i * 2.3);
      const size = 2.5 * nearK * (1 + 0.35 * part) * (1 - 0.6 * cool);
      const col = st === -1 ? (cool > 0.6 ? DIM : EMBER) : st === 1 && part > 0.5 ? WHITE_GOLD : EMBER;
      const lum = (st === 0 && next ? 1.15 * breathe : 1.7) * fl * fade * (st === -1 ? 1 - 0.55 * cool : 1);
      kit.glow(bx, y + size * 0.3, z, size, col, lum, GLOW_FLAME, 0.7);
      if (!ctx.low && st !== -1) kit.glow(bx, y, z, size * 0.5, HOT, lum * 1.2, GLOW_FLAME, 0.7);
    }
  }

  // ---------------------------------------------------------------- shatter

  private shatter(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    const at = sim && active ? sim.mo.at : over ? p.targets.length : 0;
    for (let i = 0; i < p.targets.length; i++) {
      const t = p.targets[i];
      if (t.z < s.z - 60 || t.z > s.z + 320) continue;
      const rung = ((l.mask >> i) & 1) === 1;
      if (rung && l.st[i] !== 1) {
        // Rung this frame: a ring of light, bronze sparks, and the chimes under it shatter.
        l.st[i] = 1;
        l.at[i] = ctx.time;
        ctx.particles.sparkle(v1.set(s.x, s.y + 1.6, -t.z), HOT, ctx.low ? 14 : 34, 4.2, 0.7, 0.24, v2.set(s.vx, 0, -s.vz), 0.5);
        ctx.breaks?.shatter('ice', s.x, s.y + 1.2, -t.z, v2.set(s.vx * 0.5, 0, -s.vz * 0.5), 0.8, 0);
      }
      const missed = !rung && i < at;
      const next = !rung && i === at && !over;
      const age = ctx.time - l.at[i];
      const y0 = c.ground(t.x, t.z);
      const wy = y0 + PIVOT_H;
      // The bell's mouth hangs where a sled's rider must reach: its height is the bell's own.
      const by = y0 + t.h + 2.5;
      const wide = Math.min(t.hw, 5.2);
      // (Round 11, the course1 lane: the set piece won, every bell in the street swings at once.)
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      const peal = over && l.won && done >= 0 && !ctx.reduced ? 0.6 * Math.exp(-0.6 * done) * Math.sin(6.2 * done + i) : 0;
      const swingA = rung && !ctx.reduced ? 0.95 * Math.exp(-1.1 * age) * Math.sin(7.5 * age) + peal : peal;
      q1.setFromAxisAngle(AXIS_X, swingA);
      // (Round 11: a bell is bronze, its body dark metal and only its mouth's rim lit, so it never reads as a paper lantern
      // on a wire; it stands alone on its rope, larger, the small bells either side gone.)
      const col = rung ? WHITE_GOLD : missed ? MUTE : BRONZE;
      const lum = rung ? 0.9 + 0.9 * Math.exp(-2 * age) : missed ? 0.35 : next ? 0.85 : 0.6;
      this.ropes.put(t.x, wy, t.z, null, 1.4, wy - by - 0.6, 1.4, null);
      this.bells.put(t.x, by + 2.6, t.z, q1, 4.2, 4.2, 4.2, col, lum);
      if (!missed) kit.glow(t.x, by - 0.4, t.z, rung ? 5.4 : 4.4, rung ? WHITE_GOLD : BRONZE, (rung ? 1.6 : next ? 0.9 * breathe : 0.55) * (over && !l.won ? 0.3 : 1), GLOW_RING, 0.45);
      void wide;
      if (next) {
        kit.glow(t.x, by - 0.9, t.z, 4.6, HOT, 0.5 * breathe, GLOW_SOFT);
        kit.decal(c, t.x, t.z, Math.min(2 * wide, 6), 6, HOT, 1.1 * breathe, DECAL_RING);
        // How high: a thread of light from the snow to the bell's mouth.
        kit.glow(t.x, y0 + (t.h + 1.2) / 2, t.z, t.h + 1.2, HOT, 0.5, GLOW_SOFT, 0.08);
      } else if (!rung && !missed) kit.decal(c, t.x, t.z, Math.min(2 * wide, 6), 4, BRONZE, 0.35);
      if (rung && age < 1.4) {
        kit.glow(t.x, by - 0.8, t.z, 4 + age * 14, WHITE_GOLD, 0.8 * (1 - age / 1.4), GLOW_RING);
        kit.glow(t.x, by - 0.8, t.z, 6, WHITE_GOLD, 0.8 * (1 - age / 1.4), GLOW_STAR);
      }
      if (Math.abs(t.z - s.z) < 110 && !missed) pushLocalLight(t.x, by - 1, -t.z, 1, 0.82, 0.5, rung ? 22 : 11, rung ? 0.5 + 2 * Math.exp(-2.5 * age) : next ? 0.9 : 0.4);
    }
  }

  // ---------------------------------------------------------------- surge

  private surge(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    if (!(p.far > 0) || !sim) return;
    const lip = l.lip;
    const off = active && sim.mo.aux === 1;
    if (off && l.offAt === 0) {
      // Off the lip: fast enough, the gate roars; too slow, it gutters.
      l.offAt = ctx.time;
      l.roar = sim.mo.pace >= p.speed;
      if (l.roar) {
        for (const side of [-1, 1]) ctx.particles.sparkle(v1.set(c.centerX(lip) + side * (c.halfWidth(lip) + 1.2), s.y + 3, -lip), EMBER, ctx.low ? 20 : 60, 7, 1.1, 0.3, null, 1.6);
      }
    }
    if (!active && !over) {
      l.offAt = 0;
      l.roar = false;
    }
    const age = l.offAt > 0 ? ctx.time - l.offAt : -1;
    // The flames climb the pylons with the sled's speed: the top one lights at the speed asked.
    const k = l.offAt > 0 ? (l.roar ? 1 : 0.12) : Math.max(0, Math.min(1, (s.speed - (p.speed - 14)) / 14));
    const hot = k >= 0.999;
    const pairs = p.speed >= 46 ? [lip - 3, lip - 19] : [lip - 3];
    const jets = ctx.low ? 3 : 5;
    if (s.z < lip + 160) {
      for (const z of pairs) {
        for (const side of [-1, 1]) {
          const x = c.centerX(z) + side * (c.halfWidth(z) + 2.6);
          const y = farFoot(c, x, z) + 0.9;
          for (let j = 0; j < jets; j++) {
            const lit = k * jets > j + 0.02;
            const top = j === jets - 1;
            const jy = y + j * ((FORGE_H - 1.7) / jets);
            const boost = l.roar && age >= 0 && age < 1.6 ? 1 + 2.2 * (1 - age / 1.6) : 1;
            // (A flame a bowl and a bowl's height or more: at a third smaller the gate read as a row of
            // candles beside the run. Cold, each bowl still smoulders.)
            if (lit) kit.glow(x, jy + 1.9 * boost, z, (top && hot ? 9.6 : 7.2) * boost, top && hot ? WHITE_GOLD : EMBER, (top && hot ? 2.4 : 1.7) * (ctx.reduced ? 1 : 0.9 + 0.2 * Math.sin(ctx.time * 9 + j * 2 + side)), GLOW_FLAME, 0.7);
            else kit.glow(x, jy + 1.1, z, 4.2, EMBER, 1.35, GLOW_FLAME, 0.7);
          }
          kit.glow(x, y + 6, z, 22, hot ? HOT : EMBER, 0.3 + 0.4 * k, GLOW_SOFT, 0.5);
        }
        if (Math.abs(z - s.z) < 120) pushLocalLight(c.centerX(z), c.baseY(z) + 4, -z, 1, 0.55, 0.22, 26, (0.5 + 1.3 * k) * (l.roar && age < 1.2 ? 2 : 1));
      }
      // The run to the lip: chevrons that take the gate's heat.
      if (s.z < lip && !over) {
        for (let j = 0; j < 3; j++) {
          const z = lip - 9 - j * 9;
          if (z > s.z + 3) kit.decal(c, c.safeX(z), z, 5.5, 7, WHITE_GOLD, (0.7 + 0.8 * k) * (j === 0 ? breathe * 0.8 : 0.8), DECAL_CHEVRON);
        }
      }
      if (l.roar && age >= 0 && age < 1.2) kit.glow(c.centerX(lip), c.baseY(lip) + 4, lip, 10 + age * 30, HOT, 0.8 * (1 - age / 1.2), GLOW_RING, 1.6);
      if (active && !off && s.z < lip) this.paceLine(ctx, l);
      else l.pace = NaN;
    }
    // The far line: braziers either side and a line of fire across the shelf. Won, it flares.
    if (s.z > p.far - 260) {
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      const lum = over ? (l.won ? 1.2 + 1.6 * Math.max(0, 1 - done / 1.5) : 0.25) : off ? breathe : 0.8;
      const col = over && l.won ? WHITE_GOLD : EMBER;
      const hw = c.halfWidth(p.far);
      // (Round 11, the course2 lane: a band of fire 4 m deep, from 2.2: from the flight it was a hairline.)
      kit.decal(c, c.centerX(p.far), p.far, 4, 2 * hw, col, lum * 1.3, DECAL_LINE, Math.PI / 2);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const z = p.far + (j - 1) * 5;
          const x = c.centerX(z) + side * (hw + 1.4);
          kit.glow(x, farFoot(c, x, z) + 2.4, z, j === 1 ? 3.6 : 2.6, col, lum * 1.3, GLOW_FLAME, 0.7);
          if (j === 1) {
            // The column of fire on its mast: tall while the far line waits, roaring white-hot for the win.
            const fy = farFoot(c, x, z) + FAR_MAST;
            // (Round 12, b1: in the flight of a sled fast enough, the columns lean in toward it.)
            const lean = off && l.roar && !ctx.reduced ? side * 0.32 : 0;
            kit.glow(x - lean * 4, fy + 4.6, z, 12.5 * Math.min(1.6, 0.7 + 0.5 * lum), col, 2.3, GLOW_FLAME, 0.6, lean);
            kit.glow(x, fy + 2.2, z, 6, HOT, 2.3, GLOW_FLAME, 0.6);
            kit.glow(x, fy + 3.2, z, 26, EMBER, 0.4 * lum, GLOW_SOFT);
          }
        }
      }
      if (Math.abs(p.far - s.z) < 120) pushLocalLight(c.centerX(p.far), c.baseY(p.far) + 2, -p.far, 1, 0.6, 0.3, 20, Math.min(2, lum));
    }
  }

  /**
   * Round 12 (b1, S3; notes/r12-s0.md section 7): the Caldera Leap was read as collapse. Its run-up was one still picture,
   * and what moved were the caldera's embers, streaking past in depth like a falling span's debris. The speed asked is
   * now a thing that moves: a line of fire runs along each bank of the causeway, its head ahead of the rider by what the
   * sled lacks of the forge gate's speed, so it races away from a slow sled and rides at the side of one fast enough.
   * Ground-fixed flames light as the head passes them and burn down behind it, so the fire is seen to run along the bank.
   * Glows only (the kit's one draw). Under reduced motion it keeps its place without flicker.
   */
  private paceLine(ctx: StageCtx, l: Look): void {
    const { kit, s } = ctx;
    const c = ctx.course;
    const p = l.p;
    // (Never behind the sled: a rider fast enough rides with the fire's head at its side, a few metres on, where the chase
    // lens sees it; the first cut put it 4 m behind at the speed asked, out of the frame on every winning ride.)
    const want = Math.max(5, Math.min(30, (p.speed - s.speed) * 1.7 + 7));
    if (Number.isNaN(l.pace)) l.pace = want;
    else l.pace += (want - l.pace) * (1 - Math.exp(-Math.max(0, ctx.dt) * 2.4));
    const head = Math.min(l.lip - 1, s.z + l.pace);
    const step = ctx.low ? 7 : 3.5;
    const tail = 30;
    const fl = ctx.reduced ? 1 : 0.88 + 0.24 * Math.sin(ctx.time * 15);
    for (const side of [-1, 1]) {
      // (Round 12, b1's third cut: twice the size and higher, so the caldera's wide frame sees it.)
      const hx = c.centerX(head) + side * (c.halfWidth(head) + 0.5);
      const hy = farFoot(c, hx, head);
      kit.glow(hx, hy + 3.4, head, 9, WHITE_GOLD, 2.8 * fl, GLOW_FLAME, 0.7);
      for (let z = Math.floor(head / step) * step; z > head - tail && z > p.z0 - 20; z -= step) {
        const u = (head - z) / tail;
        const x = c.centerX(z) + side * (c.halfWidth(z) + 0.5);
        kit.glow(x, farFoot(c, x, z) + 2.2, z, 5.4 * (1 - 0.45 * u), u < 0.2 ? HOT : EMBER, 2.2 * (1 - u) ** 1.5 * fl, GLOW_FLAME, 0.7);
      }
    }
    if (Math.abs(head - s.z) < 90) pushLocalLight(c.centerX(head), c.baseY(head) + 2, -head, 1, 0.6, 0.25, 16, 1.3);
  }

  // ---------------------------------------------------------------- collapse

  private collapse(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    const ticks = sim && active ? sim.tick - sim.mo.t0 : 0;
    // Where the fall stands: not begun, at the sim's own line, or (once decided) where it stopped.
    let fz = p.from === 1 ? p.z1 + 4 : p.z0 - p.lead - 4;
    if (sim && active) {
      fz = fallZ(p, ticks, sim.mo.pace);
      l.gx[0] = fz;
    } else if (over) fz = p.from === 1 ? Math.max(l.gx[0] || p.keystone, p.keystone) : p.z1 + 4;
    const gone = (z: number): boolean => (p.from === 1 ? z > fz : z < fz);
    // Lamps down both edges, lit while their part of the span stands. In surges they pulse with the fall.
    const surge = p.surge > 0 && active && !ctx.reduced ? 0.5 + 0.5 * Math.sin((Math.PI * 2 * ticks) / 240) : 0;
    for (let z = p.z0 + 6; z < p.z1; z += 12) {
      if (z < s.z - 30 || z > s.z + 240 || gone(z)) continue;
      const near = Math.abs(z - fz) < 26;
      const lum = (near && active ? 1.7 : 0.9) + surge * 1.1;
      for (const side of [-1, 1]) {
        const x = c.centerX(z) + side * (c.halfWidth(z) + 0.7);
        const y = c.ground(x, z) + 2.75;
        this.lan(x, y, z, null, 1.1, 1.1, 1.1, near && active ? WHITE_GOLD : ICE, lum);
        if (!ctx.low) kit.glow(x, y, z, 2.6, ICE, 0.25 * lum, GLOW_SOFT);
      }
    }
    if (active) {
      // The fall line: a crack of light across the deck and the powder that stands over it.
      const hw = c.halfWidth(fz);
      const y = c.baseY(fz);
      kit.decalAt(c.centerX(fz), y + 0.12, fz, 1.6, 2 * hw + 2, ICE, 2.2, DECAL_LINE, Math.PI / 2);
      for (let k = 0; k < (ctx.low ? 3 : 6); k++) {
        const u = (k + 0.5) / (ctx.low ? 3 : 6);
        const off = p.from === 1 ? 3 + k * 2.5 : -3 - k * 2.5;
        kit.glow(c.centerX(fz) + (u * 2 - 1) * hw, y + 1.5 + ((k * 5) % 3), fz + off, 6 + k, ICE, 0.32 - k * 0.03, GLOW_SOFT);
      }
      if (Math.abs(fz - s.z) < 110) pushLocalLight(c.centerX(fz), y + 1.5, -fz, 0.6, 0.85, 1, 22, 1.4 + surge);
      // (Round 11, the course1 lane: the fall seen from the saddle, where the lens looks. As it closes in, the crack runs
      // on up the deck under the sled and past it, the span's lamps ahead shudder, and the arch overhead sheds its ice
      // onto the deck in front; from far off, a plume of powder stands over the fall line behind.)
      const gap = p.from === 1 ? fz - s.z : s.z - fz;
      const close = Math.max(0, Math.min(1, 1 - gap / 70));
      if (close > 0) {
        const segs = ctx.low ? 5 : 9;
        // (From behind, the crack runs on past the sled; from the far end, back toward it from the fall line ahead.)
        const to = p.from === 1 ? Math.max(s.z + 6, fz - 30 - 40 * close) : s.z + 10 + 18 * close;
        let px = c.centerX(fz);
        for (let k = 0; k < segs; k++) {
          const za = fz + ((to - fz) * k) / segs;
          const zb = fz + ((to - fz) * (k + 1)) / segs;
          const nx = c.centerX(zb) + Math.sin(zb * 0.9 + k * 2.1) * c.halfWidth(zb) * 0.35;
          kit.decalAt((px + nx) / 2, c.baseY((za + zb) / 2) + 0.13, (za + zb) / 2, 0.55, Math.hypot(nx - px, zb - za) + 0.4, ICE, 1.2 + 1.2 * close, DECAL_LINE, Math.atan2(nx - px, zb - za));
          px = nx;
        }
        this.dust += ctx.dt;
        if (this.dust > (ctx.low ? 0.16 : 0.08)) {
          this.dust = 0;
          const fzz = p.from === 1 ? fz - Math.random() * 14 : s.z + 12 + Math.random() * 26;
          const fx = c.centerX(fzz) + (Math.random() * 2 - 1) * c.halfWidth(fzz);
          spout(ctx.particles, fx, c.baseY(fzz) + 9, fzz, [ICE, WHITE, ICE], 6, -2, 1.2, 1.4, 0.3, ctx.low, 0, 9);
        }
      }
      // The plume over the fall line: behind the sled from far off, or ahead of it where the far end is going. (Sixty
      // throws a second at any screen rate: DECISIONS 444.)
      if (!ctx.low) for (let k = this.plume.steps(ctx.dt); k > 0; k--) spout(ctx.particles, c.centerX(fz), y + 1, fz, [WHITE, ICE], p.from === 1 ? 4 : 2, 7, c.halfWidth(fz), 1.6, 0.9, false, 0, 1.5);
    }
    if (p.from !== 1 && s.z > p.z0 - 300) {
      // (Round 11, the course1 lane: where the run outruns the fall, the span's far end burns two ice beacons, seen from
      // its card; reached first, they blaze; caught, they go out.)
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      const lum = over ? (l.won ? 1.2 + 2.2 * Math.max(0, 1 - done / 2) : Math.max(0, 0.6 - done)) : active ? breathe : 0.9;
      const ez = p.z1;
      for (const side of [-1, 1]) {
        const x = c.centerX(ez) + side * (c.halfWidth(ez) + 1.2);
        const y = c.ground(x, ez) + 4.2;
        if (lum > 0.02) {
          kit.glow(x, y, ez, 3.2, over && l.won ? WHITE_GOLD : ICE, lum * 1.3, GLOW_STAR);
          kit.glow(x, y - 1.5, ez, 8, ICE, 0.25 * lum, GLOW_SOFT, 0.4);
        }
      }
      if (lum > 0.3 && Math.abs(ez - s.z) < 120) pushLocalLight(c.centerX(ez), c.baseY(ez) + 3, -ez, 0.75, 0.9, 1, 18, Math.min(2, lum));
    }
    if (p.from === 1) {
      // The keystone: two beacons on pylons of ice and a ring on the deck. Reached, they flare.
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      const lum = over ? (l.won ? 1 + 2 * Math.max(0, 1 - done / 1.5) : 0.3) : breathe;
      const kz = p.keystone;
      for (const side of [-1, 1]) {
        const x = c.centerX(kz) + side * (c.halfWidth(kz) + 1.5);
        const y = c.ground(x, kz) + 6.6;
        kit.glow(x, y, kz, 3.4, WHITE_GOLD, lum * 1.3, GLOW_STAR);
        kit.glow(x, y - 2.5, kz, 9, ICE, 0.3 * lum, GLOW_SOFT, 0.4);
      }
      if (!over) kit.decalAt(c.centerX(kz), c.baseY(kz) + 0.12, kz, 2 * c.halfWidth(kz), 5, WHITE_GOLD, 0.7 * lum, DECAL_RING);
      if (Math.abs(kz - s.z) < 130) pushLocalLight(c.centerX(kz), c.baseY(kz) + 4, -kz, 0.8, 0.9, 1, 20, Math.min(2, lum));
    }
  }

  // ---------------------------------------------------------------- race

  private race(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    if (!sim) return;
    const ticks = active ? sim.tick - sim.mo.t0 : 0;
    const chase = p.style === 'chase';
    const cars = Math.max(1, p.cars.length);
    const warm = c.biome === 'volcanic' ? EMBER : HOT;
    for (let k = 0; k < cars; k++) {
      const z0 = p.z0 + (p.cars[k]?.lead ?? p.lead);
      const z = active ? machineZ(p, ticks, k) : over ? p.z1 : z0;
      if (over && l.doneAt > 0 && ctx.time - l.doneAt > 4) continue;
      cablePoint(c, p.side, z, v1);
      const caught = chase && ((l.mask >> k) & 1) === 1;
      if (caught && l.st[k] !== 1) {
        l.st[k] = 1;
        l.at[k] = ctx.time;
        ctx.particles.sparkle(v2.set(v1.x, v1.y - 2, v1.z), WHITE_GOLD, ctx.low ? 14 : 36, 4.4, 0.8, 0.26, null, 0.4);
      }
      const age = ctx.time - l.at[k];
      const lead = !chase && active && sim.mo.ahead;
      // The machine's own light: seen far down the bank, hot while it leads, pale once it is behind or caught.
      const col = caught ? WHITE_GOLD : k === 1 ? ROSE : warm;
      const lum = caught ? 0.5 + 2 * Math.max(0, 1 - age) : lead ? 0.6 : active ? breathe : 1;
      // (Round 11, the course2 lane: a machine still waiting for its card is its own beacon down the bank, so a ropeway or
      // a skip is seen before the card, through falling snow too; first2's run 2 readings never saw the ropeway in a
      // blizzard. It settles to its own light as the rider comes within 40 m.)
      const wait = !active && !over ? Math.max(0, Math.min(1, (z - s.z - 40) / 60)) : 0;
      kit.glow(v1.x, v1.y - 2.4, z, 10 + 12 * wait, col, 0.5 * lum + 0.3 * wait, GLOW_SOFT);
      kit.glow(v1.x, v1.y - 0.9, z, 2.6 + 2.4 * wait, WHITE_GOLD, 1.1 * lum, GLOW_STAR);
      if (caught && age < 1) kit.glow(v1.x, v1.y - 2.4, z, 5 + age * 18, WHITE_GOLD, 1.4 * (1 - age), GLOW_RING);
    }
    // The far end: a line of light across the run and a beacon at the station, the deadline.
    if (s.z > p.z1 - 300 && !(over && l.doneAt > 0 && ctx.time - l.doneAt > 3)) {
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      const lum = over ? (l.won ? 1 + 1.8 * Math.max(0, 1 - done / 1.2) : 0.25) : !chase && active && sim.mo.ahead ? breathe : 0.75;
      const col = over && l.won ? WHITE_GOLD : LIGHT;
      kit.decal(c, c.centerX(p.z1), p.z1, 1.8, 2 * c.halfWidth(p.z1), col, lum, DECAL_LINE, Math.PI / 2);
      cablePoint(c, p.side, p.z1 + 6, v1);
      kit.glow(v1.x, v1.y + 1.2, p.z1 + 6, 4, col, 1.2 * lum, GLOW_STAR, 1, ctx.reduced ? 0 : ctx.time * 0.8);
      kit.glow(v1.x, v1.y + 1.2, p.z1 + 6, 12, col, 0.2 * lum, GLOW_SOFT);
    }
    if (chase) return;
    // A sprint's station signal: three lamps. It leaves as you arrive (they go out as you come), it left
    // early (all dark, the machine away down the cable), it leaves late (all lit, and it waits).
    const zs = p.z0 + Math.max(0, p.lead) - 6;
    if (s.z > zs + 60) return;
    cablePoint(c, p.side, zs, v1);
    const gap = p.z0 - s.z;
    for (let j = 0; j < 3; j++) {
      const lit = p.lead > 30 ? false : p.lead < 0 ? !active || ticks < 20 : gap > 30 * (2 - j);
      const y = v1.y - 0.9 - j * 0.7;
      kit.glow(v1.x - p.side * 1.2, y, zs - 0.3, lit ? 2.6 : 1, lit ? (p.lead < 0 ? WHITE_GOLD : LIGHT) : DIM, lit ? 1.8 : 0.5, lit ? GLOW_STAR : GLOW_SOFT);
    }
  }

  // ---------------------------------------------------------------- rings

  private rings(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    if (p.rings.length < 3 || !sim) return;
    const lip = l.lip;
    const r0 = p.rings[0];
    const r1 = p.rings[1];
    // The slot on the lip the line is flown from (the first ring's own side), and where the flight begins.
    const x0 = r0.x - ((r1.x - r0.x) / (r1.z - r0.z)) * (r0.z - lip);
    const y0 = c.ground(x0, lip - 0.1) + 0.6;
    const high = p.variantKey === 'high';
    if (s.z < lip && !over) {
      const n = ctx.low ? 3 : 4;
      for (let j = 0; j < n; j++) {
        const z = lip - 7 - j * 10;
        if (z < s.z + 3) continue;
        const u = Math.min(1, (j * 10 + 7) / 44);
        const x = x0 + (c.safeX(z) - x0) * u * u;
        kit.decal(c, x, z, 5.5, 7, MARK, j === 0 ? breathe : 1, DECAL_CHEVRON);
      }
      // The high line is flown off a pop: the lip is marked where to spring.
      if (high) {
        kit.decal(c, x0, lip - 2.5, 4.4, 4.4, WHITE_GOLD, breathe, DECAL_RING);
        kit.glow(x0, y0 + 1.6, lip - 1, 3.2, WHITE_GOLD, 0.9 * breathe, GLOW_STAR);
      }
    }
    // (Round 11: the lip's two poles carry a light each, breathing until the leap is flown. Round 12, b1: a beacon's star,
    // no longer a ring: the readers looked at the masts' two rings, the highest in the frame, for the rings to fly through,
    // notes/r11-clear5.md item 4.)
    if (s.z < lip + 30) {
      for (const side of [-1, 1]) {
        const x = c.centerX(lip - 3) + side * (c.halfWidth(lip - 3) + 2.2);
        const y = c.ground(x, lip - 3) + RING_POLE + 1.2;
        const lum = over ? (l.won ? 1.6 : 0.3) : 1.2 * breathe;
        kit.glow(x, y, lip - 3, 7, over && !l.won ? DIM : MARK, lum, GLOW_STAR);
        kit.glow(x, y, lip - 3, 20, LIGHT, 0.3 * lum, GLOW_SOFT);
      }
    }
    // A dotted arc of light from the lip through the three rings: taken, a span turns white gold; missed,
    // it gutters.
    const at = active ? sim.mo.at : over ? 3 : 0;
    const per = ctx.low ? 4 : 7;
    let ax = x0;
    let ay = y0;
    let az = lip;
    for (let i = 0; i < 3; i++) {
      const r = p.rings[i];
      const flown = i < at;
      const took = sim.mo.ok || over ? l.won || sim.mo.ok : false;
      const next = i === at && !over;
      for (let j = 1; j <= per; j++) {
        const u = j / (per + 1);
        const z = az + (r.z - az) * u;
        if (z < s.z - 10) continue;
        // (A little lift mid-span, so three straight spans read as one arc.)
        const y = ay + (r.y - ay) * u + (high ? 1.1 : 0.7) * Math.sin(Math.PI * u);
        kit.glow(ax + (r.x - ax) * u, y, z, flown ? 0.9 : next ? 1.6 : 1.2, flown && took ? WHITE_GOLD : LIGHT, flown ? 0.6 : next ? 1.3 * breathe : 1, GLOW_SOFT);
      }
      ax = r.x;
      ay = r.y;
      az = r.z;
    }
    // (Round 11, the course1 lane: won, the three rings close into one that flies off down the valley ahead.)
    const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
    if (over && l.won && done >= 0 && done < 2.6) {
      // (From where the rider took the last ring: ahead of the sled and over it, climbing as it goes.)
      const k = done / 2.6;
      // (Over the ground ahead, not the flight's height: from the landing the lens looks down the slope.)
      const z = l.oz + 30 + done * 30;
      const y = c.ground(l.ox, z) + 5 + done * 3;
      kit.glow(l.ox, y, z, 13 + done * 4, WHITE_GOLD, 1.8 * (1 - k), GLOW_RING);
      kit.glow(l.ox, y, z, 5, WHITE_GOLD, 1.6 * (1 - k), GLOW_STAR);
    }
  }

  // ---------------------------------------------------------------- slide

  private slide(ctx: StageCtx, l: Look, active: boolean, over: boolean): void {
    const { kit, s, sim } = ctx;
    const c = ctx.course;
    const p = l.p;
    if (!sim) return;
    // (Round 11: the lamps at the ice's edge, a cold light until the drift is won, then white-gold.)
    if (s.z < p.z0 + 120) {
      const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
      for (let k = 0; k < 3; k++) {
        const z = p.z0 + 6 + k * 16;
        for (const side of [-1, 1]) {
          const x = c.centerX(z) + side * (c.halfWidth(z) + 1.6);
          const y = c.ground(x, z) + SLIDE_LAMP + 0.4;
          const won = over && l.won && done >= 0;
          // (The course2 lane: a lantern of the ice's own deep blue under its star. By day an ice-white light on sunlit snow
          // was nothing at the card's moment; a lit form in a value of its own reads against the snow and the sky.)
          // (Medium and up: on Low the lantern pool is a draw Mirror Lake did not have; Low keeps the star.)
          if (!ctx.low) this.lan(x, y - 1.4, z, null, 2, 2.8, 2, won ? WHITE_GOLD : LAKE, won ? 1.6 : 1.1);
          kit.glow(x, y, z, 3.8, won ? WHITE_GOLD : ICE, won ? 2 : 1.6, GLOW_STAR);
          kit.glow(x, y, z, 9, ICE, 0.38, GLOW_SOFT);
        }
      }
    }
    // The sign on the ice as the lake opens: one long crescent, or two that face each other.
    if (!over && s.z < p.z0 + 70) {
      const n = ctx.low ? 5 : 8;
      const arcs = p.both ? 2 : 1;
      for (let a = 0; a < arcs; a++) {
        const dir = a === 0 ? 1 : -1;
        const zc = p.z0 + (p.both ? 22 + a * 30 : 34);
        const len = p.both ? 26 : 54;
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5) / n;
          const z = zc - len / 2 + u * len;
          const x = c.safeX(z) + dir * 5.5 * Math.sin(Math.PI * u);
          const yaw = Math.atan2((dir * 5.5 * Math.PI * Math.cos(Math.PI * u)) / len, 1);
          kit.decalAt(x, c.ground(x, z) + 0.07, z, 1.6, len / n + 0.6, WHITE_GOLD, 0.8 + 0.3 * Math.sin(Math.PI * u), DECAL_LINE, yaw);
        }
      }
    }
    // The drift itself, scribed in the ice behind the sled.
    const drifting = active && s.grounded && s.drifting && s.onIce && sim.mo.n > 0;
    if (drifting) {
      const last = this.scribe[this.scribe.length - 1];
      if (!this.scribeLive) {
        // A new drift: the last one's line is let go unless it stands for a way already won.
        if (!(p.both && l.mask !== 0)) this.scribe.length = 0;
        this.scribeBroke = 0;
      }
      if (!last || !this.scribeLive || Math.hypot(s.x - last.x, s.z - last.z) > 1.5) {
        if (this.scribe.length >= (ctx.low ? 48 : 110)) this.scribe.shift();
        this.scribe.push({ x: s.x, z: s.z, yaw: Math.atan2(s.vx, s.vz), dir: s.driftDir });
      }
      this.dust += ctx.dt;
      if (this.dust > (ctx.low ? 0.12 : 0.05)) {
        this.dust = 0;
        ctx.particles.sparkle(v1.set(s.x, s.y + 0.25, -s.z), ICE, ctx.low ? 2 : 5, 2.4, 0.5, 0.16, v2.set(s.vx * 0.6, 0, -s.vz * 0.6), 0.5);
      }
      pushLocalLight(s.x, s.y + 0.6, -s.z, 0.7, 0.9, 1, 9, 0.8 + 0.25 * sim.mo.at);
    }
    this.scribeLive = drifting;
    if (this.scribe.length === 0) return;
    const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
    const broke = this.scribeBroke > 0 && !drifting ? Math.min(1, (ctx.time - this.scribeBroke) / 0.8) : 0;
    const q = active ? sim.mo.at : 0;
    let lum = (0.9 + 0.45 * q) * (1 - 0.8 * broke);
    let col = ICE;
    if (over && l.won) {
      lum = 1.2 + 2.2 * Math.max(0, 1 - done / 1.6);
      col = WHITE_GOLD;
      if (done > 9) this.scribe.length = 0;
    } else if (over) lum = Math.max(0, 0.3 - done * 0.05);
    for (let i = 0; i < this.scribe.length; i++) {
      const m = this.scribe[i];
      if (m.z < s.z - 150) continue;
      const head = i > this.scribe.length - 6 && drifting;
      kit.decalAt(m.x, c.ground(m.x, m.z) + 0.07, m.z, 1.4, 2.3, col, head ? lum * 1.5 : lum, DECAL_LINE, m.yaw);
      if (head && !ctx.low) kit.glow(m.x, c.ground(m.x, m.z) + 0.3, m.z, 0.9, WHITE_GOLD, 0.9, GLOW_STAR);
    }
  }

  // ---------------------------------------------------------------- steps

  private steps(ctx: StageCtx, l: Look, active: boolean, over: boolean, breathe: number): void {
    const { kit, s } = ctx;
    const c = ctx.course;
    const p = l.p;
    const stair = p.steps.length > 0;
    const per = ctx.low ? 3 : stair ? 7 : 5;
    const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
    const share = p.need > 0 ? Math.min(1, l.seen / p.need) : 0;
    let nextArch = -1;
    for (let i = 0; i < l.arches.length; i++) if (nextArch < 0 && l.arches[i] > s.z + 4) nextArch = i;
    for (let i = 0; i < l.arches.length; i++) {
      const z = l.arches[i];
      if (z < s.z - 30 || z > s.z + 280) continue;
      const xa = c.centerX(z) - c.halfWidth(z) - 1.5;
      const xb = c.centerX(z) + c.halfWidth(z) + 1.5;
      const y = Math.max(c.ground(xa, z), c.ground(xb, z), c.baseY(z)) + 6.4;
      // An arch's light: on the stair, its own stomp; down a street, the count so far, arriving as a wave
      // that runs on ahead of the sled.
      let lum = stair ? 0.75 : 0.5;
      // (Round 8's review: a stair's waiting lanterns were the blossom's pink, which under the peach morning read as
      // crimson paper beside the rider's vermillion. A lantern is marigold, the lantern's own colour, ART.md 14.)
      let col = LIGHT;
      const front = l.wave >= 0 ? (ctx.reduced ? 1e9 : s.z - 20 + (ctx.time - l.wave) * 150) : -1e9;
      const lit = z < front ? share : Math.max(0, share - 1 / Math.max(1, p.need));
      if (stair) {
        // (Round 11: a stair's banners are the blossom's own paper, pale and unlit while they wait, so a pair of
        // marigold lights never stands at a step; a stomp lights its banner white-gold.)
        col = BANNER;
        lum = 0.62;
        if (l.st[i] === 1) {
          const age = ctx.time - l.at[i];
          lum = 1.3 + 1.5 * Math.exp(-2.2 * age);
          col = WHITE_GOLD;
        } else if (i === nextArch && !over) lum = 0.6 + 0.2 * breathe;
      } else {
        // (The review loop: at 0.45 a street's lanterns hung as dark drums until the first stomp, at dusk,
        // over snow they did not light. They burn low from the start, enough to pool on the snow under
        // them, and a stomp still doubles them.)
        lum = 0.85 + 1.1 * lit + (z < front && z > front - 40 ? 0.9 : 0);
        if (lit > 0.6) col = WHITE_GOLD;
      }
      if (over) {
        lum = l.won ? 1.3 + 1.2 * Math.max(0, 1 - done / 2) : 0.3;
        col = l.won ? WHITE_GOLD : DIM;
      }
      // (Round 11, the course1 lane: nothing hangs across the run. The light stands at the sides: a stair's paper banners
      // hang from their posts' arms, lit by the stomps; a street's landings light the lamps at their flag poles.)
      void per;
      if (stair) this.risers(ctx, z, col, lum);
      else {
        for (const side of [-1, 1]) {
          const x = (side < 0 ? xa : xb) - side * 0.9;
          const by = y - 3.9;
          this.lan(x, by + 2.3, z, null, 0.75, 0.75, 0.75, col, lum);
          if (lum > 0.8 && !ctx.low) kit.glow(x, by, z, 4.5, col, 0.14 * lum, GLOW_SOFT, 0.5);
        }
      }
      // (Round 11, the course2 lane: a stair's step is a 3 m drop under its lip, and from the chase lens the treads ran on
      // as one slope: a blind sort never saw a stair. Each lip is now its rim, a line across the run in the treads' pink,
      // the next one breathing, so the stair reads as a ladder of rims going down with a mark on every landing.)
      if (stair && z > s.z - 4 && (!over || done < 2.5)) {
        const hw = c.halfWidth(z);
        const rimCol = over ? (l.won ? WHITE_GOLD : DIM) : l.st[i] === 1 ? WHITE_GOLD : TREAD;
        // (Round 12, b1, S3: dimmer while it waits, so the landing's mark below is the brightest thing in the piece, ART.md 14.)
        const rimLum = over ? (l.won ? 1.2 * Math.max(0, 1 - done / 2.5) : 0.3) : (i === nextArch ? 0.6 + 0.35 * breathe : 0.75) * 0.55;
        kit.decal(c, c.centerX(z - 1.6), z - 1.6, 2.6, 2 * hw + 1, rimCol, rimLum, DECAL_LINE, Math.PI / 2);
        // (And lit along its edge, a row of small lights on the lip like a stair's footlights: from the chase lens a flat
        // line 30 m on is a few pixels tall, and the landing under the lip is never in sight until the sled is over it.
        // The next three lips only.)
        // (Medium and up: on Low a stair draws no glows, and the lights were a draw of their own; Low keeps the rims.)
        if (!over && i <= nextArch + 2 && !ctx.low) {
          const n = 9;
          for (let j = 0; j < n; j++) {
            const x = c.centerX(z - 0.6) + (j / (n - 1) - 0.5) * 2 * (hw - 0.6);
            kit.glow(x, c.ground(x, z - 0.6) + 0.5, z - 0.6, 3, l.st[i] === 1 ? WHITE_GOLD : ROSE, i === nextArch ? 0.45 * breathe : 0.5, GLOW_STAR);
          }
        }
      }
      // Where a stomp lands: a mark on the landing, a ring round a pool, the next one breathing and sending a ripple
      // out like a drum's skin; a stomped one burns white-gold; won, every mark flares; lost, they go out.
      const tz = stair ? z + 11 : z;
      if (tz > s.z - 6 && (!over || done < 2.5)) {
        const tx = c.safeX(tz);
        const hit = l.st[i] === 1 || (!stair && this.stamps.some((m) => Math.abs(m.z - tz) < 18));
        const isNext = !over && !hit && (stair ? i === nextArch : z > s.z + 4 && (i === 0 || l.arches[i - 1] <= s.z + 4));
        const mcol = over ? (l.won ? WHITE_GOLD : DIM) : hit ? WHITE_GOLD : stair ? TREAD : MARK;
        // (Round 12, b1, S3: on a stair the next landing waits lit on the tread below, the brightest thing in the piece.)
        const mlum = over ? (l.won ? 1.4 * Math.max(0, 1 - done / 2.5) : 0.4 * Math.max(0, 1 - done)) : hit ? 1.1 : isNext ? (stair ? 1.6 * breathe : breathe) : 0.75;
        // (Round 11, the course2 lane: on a stair a waiting ring fades as the sled comes onto it: round the sled, seen from
        // behind, its two sides lay as a pink V and blind sorts read a wake or a curve. Its pool stays, and the stomp's own
        // ripple answers.)
        const onIt = stair && !hit && !over ? Math.max(0, Math.min(1, (tz - s.z - 4) / 8)) : 1;
        kit.decal(c, tx, tz, 8.5, 8.5, mcol, mlum * onIt, DECAL_RING);
        kit.decal(c, tx, tz, 3.4, 3.4, stair && isNext ? WHITE_GOLD : mcol, mlum * 0.9, DECAL_POOL);
        if (stair && isNext) {
          const ty = c.ground(tx, tz);
          if (!ctx.low) kit.glow(tx, ty + 1.2, tz, 8, TREAD, 0.5 * onIt * breathe, GLOW_SOFT);
          if (Math.abs(tz - s.z) < 90) pushLocalLight(tx, ty + 2.5, -tz, 1, 0.75, 0.85, 12, 1.5 * onIt);
        }
        // (Round 11, the course2 lane: down a street, a waiting landing is a pad of light seen from the approach, before
        // the card: a mark flat on the snow is a hairline from 90 m. It fades as the rider comes, so a stomp's frame is
        // the mark's own.)
        // (Medium and up: on Low the kit draws no glows for a street of hops, and the pads were a draw of their own.)
        if (!stair && !over && !hit && !ctx.low) {
          const far = Math.max(0, Math.min(1, (tz - s.z - 25) / 30));
          if (far > 0) kit.glow(tx, c.ground(tx, tz) + 1.4, tz, 7.5, MARK, 0.6 * far * (isNext ? breathe : 1), GLOW_SOFT);
        }
        if (isNext && !ctx.reduced) {
          const ph = (ctx.time * 0.85) % 1;
          kit.decal(c, tx, tz, 5 + 9 * ph, 5 + 9 * ph, mcol, 1.2 * (1 - ph), DECAL_RIPPLE);
        }
      }
      if (Math.abs(z - s.z) < 90 && lum > 0.6) pushLocalLight((xa + xb) / 2, y - 2, -z, 1, 0.8, stair ? 0.7 : 0.5, 13, Math.min(1.6, lum * 0.6));
    }
    void active;
  }

  /**
   * Round 12 (b1, S3; notes/r12-s0.md section 7): Petal Steps was read as surge and carry, as no strip ever showed a step's
   * drop. Its paper banners hang down each riser's face from the lip and run on a little over the tread below, so the drop
   * is drawn by them (from the chase lens only their feet show past the lip until the sled is over it; the card's wide
   * shot and the look down at each lip see the faces). Lit paper in the lanterns' own draw; a waiting riser also throws a
   * soft light up over its lip (Medium and up; on Low a stair draws no glows).
   */
  private risers(ctx: StageCtx, z: number, col: Color, lum: number): void {
    const { kit, s } = ctx;
    const c = ctx.course;
    if (z < s.z - 20 || z > s.z + 240) return;
    const hw = c.halfWidth(z);
    const n = ctx.low ? 3 : 5;
    for (let j = 0; j < n; j++) {
      const x = c.centerX(z) + ((j + 0.5) / n - 0.5) * 2 * (hw - 1);
      const top = c.ground(x, z - 0.2);
      const foot = c.ground(x, z + 4);
      const dy = top - foot;
      const len = Math.hypot(dy, 4.2);
      // (Lying on the face, a hand off it: its long axis from the foot up to the lip, three.js space.)
      v1.set(0, dy / len, 4.2 / len);
      q1.setFromUnitVectors(UP, v1);
      const ny = 4.2 / len;
      const nz = dy / len;
      this.lanterns.put(x, (top + foot) / 2 + ny * 0.3, z + 1.9 + nz * 0.3, q1, 1.45, len / 0.8, 0.2, col, lum * 1.5);
    }
    if (!ctx.low && z > s.z + 4) kit.glow(c.centerX(z), c.ground(c.centerX(z), z - 0.2) - 0.6, z + 1, 5.5, col, 0.35 * lum, GLOW_SOFT, 2.6);
  }

  // ---------------------------------------------------------------- flourish

  private flourish(ctx: StageCtx, l: Look, active: boolean, over: boolean): void {
    const { kit, s } = ctx;
    const c = ctx.course;
    const p = l.p;
    const z = l.lip - 4;
    if (s.z > z + 200) return;
    // Which wheel stands on which pole: a spin lies flat and spins, a flip stands and turns.
    const spins = Math.floor(p.half / 2);
    const kinds = spins > 0 && p.flips > 0 ? [0, 1] : spins > 0 ? [0, 0] : [1, 1];
    const done = l.doneAt > 0 ? ctx.time - l.doneAt : -1;
    const near = Math.max(0, Math.min(1, 1 - (z - s.z) / 260));
    const rate = ctx.reduced ? 0 : over ? (l.won ? 9 : 0.3) : 1.5 + 4 * near;
    const lum = over ? (l.won ? 1.3 + 1.5 * Math.max(0, 1 - done / 1.5) : 0.5) : 1.05 + 0.25 * near;
    const col = over && l.won ? WHITE_GOLD : PAPER;
    [-1, 1].forEach((side, k) => {
      const x = c.centerX(z) + side * (c.halfWidth(z) + 2.4);
      const y = c.ground(x, z) + 6.6;
      const turn = ctx.time * rate + k * 1.3;
      if (kinds[k] === 0) {
        // Flat, tipped a little toward the rider so its face is seen from the run.
        q1.setFromAxisAngle(AXIS_X, -Math.PI / 2 + 0.5);
        q2.setFromAxisAngle(AXIS_Z, turn);
        q1.multiply(q2);
      } else q1.setFromAxisAngle(AXIS_Z, -turn);
      this.wheels.put(x, y, z, q1, 3.6, 3.6, 3.6, col, lum * 1.3);
      kit.glow(x, y, z, 7, kinds[k] === 0 ? ROSE : WHITE_GOLD, 0.22 * lum, GLOW_SOFT);
      if (over && l.won && done < 1.2) kit.glow(x, y, z, 5 + done * 14, WHITE_GOLD, 1.3 * (1 - done / 1.2), GLOW_RING);
      if (Math.abs(z - s.z) < 90) pushLocalLight(x, y - 1, -z, 1, 0.8, 0.78, 14, 0.6 * lum);
    });
    void active;
    void UP;
    void DECAL_POOL;
  }
}
