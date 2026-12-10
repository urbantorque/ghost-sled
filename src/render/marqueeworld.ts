import { AdditiveBlending, BufferGeometry, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three';
import type { Beat } from '../game/beats';
import type { Snap } from '../game/run';
import type { Course } from '../sim/course';
import { type MomentPlay, LEGEND_AHEAD, RIBBON_HW, fallZ, gateX, machineZ, momentPlays, pathX } from '../sim/moments';
import type { BiomeId } from '../sim/mountains';
import type { Sim } from '../sim/sim';
import { merge, part, shade } from './flora';
import type { Breaks } from './breaks';
import { ClimaxWorld } from './climaxworld';
import type { Fireworks } from './fireworks';
import { box, seg } from './landmarkKit';
import type { LegendShot, LegendWorld } from './legendworld';
import { pushLocalLight } from './lights';
import { makeToonMaterial } from './materials';
import { MomentKit, type StageCtx, type Tier } from './momentkit';
import type { Particles } from './particles';
import type { VerbWorld } from './verbworld';

// The set pieces' own world (round 6, DECISIONS 240): what each verb needs to be seen.
//  - Race: the machine on its cable along the bank, its towers where the ground is open, waiting at its
//    station until the rider arrives and then away at the sim's own schedule (moments.ts machineZ), so what
//    you see racing you is exactly what the sim races you against.
//  - Gates: pairs of lantern light, soft pillars a sled passes through (never posts), a paper lantern
//    floating over each. Threaded, a gate's lanterns rise into the sky; missed, its light gutters.
//  - Collapse: the span's cornices of snow and ice break off at the sim's fall line and drop into the gap
//    behind the rider, with powder; the deck itself holds (a ghost behind you never rides on air).
//  - Rings and steps: a burst where each is flown or stomped (the rings themselves are sky gates, drawn
//    with the stage gates in spirit.ts).
// Everything reads public sim state and the director's beats; nothing is written back.
//
// Round 7 (the moments lane). The world here is the run's own variant (Sim.plays), not the plain day's: a
// chase's cars, gates that swing, a span that falls from its far end. What the new verbs, variants and
// legends need to be seen and played is drawn by standIns() below with three small instanced meshes (orbs,
// beams, discs of light). Every one of those is a STAND-IN, marked "r7 stand-in": functional, placed and
// timed from the sim, and meant to be replaced by the world, fx and light lanes (notes/r7-moments.md says
// what each must become).

const LIGHT = new Color('#FFD34D');
const WHITE_GOLD = new Color('#FFF3C4');
const ICE = new Color('#E4F1FF');

/** How high the cable runs over the bank, in the open and inside a tube or a slot. */
const CABLE_H = 11;
const CABLE_H_IN = 7;
/** How far past the corridor's edge the cable runs (out over a wide lake, no further than CABLE_FAR from the
 *  middle, so the lens keeps it in frame). */
const CABLE_OUT = 2.6;
const CABLE_FAR = 15;
/** A gate's wire over the snow, the foot of its lantern strings, and the lanterns a string holds. */
const WIRE_H = 8.5;
const STRING_LOW = 2.8;
const PER_STRING = 3;
/** A set piece's world is drawn from this far up the run. */
const SHOW_M = 520;
const LANTERN_K = 1.7;
const GARLAND = new Color('#FFE29A').multiplyScalar(1.4);

interface Machine {
  play: MomentPlay;
  /** One cabin a car (a chase may have two on the rope). */
  cabins: Mesh[];
  /** Where each cabin stood last frame. */
  z: number[];
}

/** r7 stand-in budgets: orbs, beams and discs of light a frame may draw. */
const ORBS = 96;
const BEAMS = 48;
const DISCS = 96;
const BRONZE = new Color('#E9B45A');
const PALE = new Color('#CFE0FF');
const EMBER = new Color('#FF9A4A');
const ROSE = new Color('#FFB7C9');
/** A legend's stand-in colour, by its key. */
const LEGEND_COL: Record<string, Color> = { stag: PALE, fleet: LIGHT, aurora: new Color('#B9C8FF'), herd: PALE, eruption: EMBER, wyrm: EMBER, dragon: LIGHT, cranes: ROSE, rising: LIGHT, lamplighter: WHITE_GOLD };

interface GateLook {
  play: MomentPlay;
  /** Per gate: 0 waiting, 1 threaded (its lanterns rise), -1 missed; and when it changed. */
  state: number[];
  at: number[];
  /** Index of the first pillar and lantern instance of this play's gates. */
  base: number;
}

const tm = new Matrix4();
const tq = new Quaternion();
const tv = new Vector3();
const ts = new Vector3();
const tc = new Color();

/** A soft pillar of light: brightest in a band up its middle, gone at its foot and its head. Additive. */
function pillarMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        // (Clamped: under MSAA a varying is extrapolated past the quad's edge, and pow() of a negative is not
        // a number. That was round 7's black one-pixel dashes under the lantern gates.)
        float across = clamp(1.0 - abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
        float core = pow(across, 2.2);
        float up = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float a = core * up;
        vec3 c = mix(vCol, vec3(1.0, 0.98, 0.9) * length(vCol) * 0.62, pow(across, 6.0));
        gl_FragColor = vec4(c * a, 1.0);
      }
    `,
  });
}

/** A pool of lantern light on the snow in a gate's opening: an ellipse that fades to nothing. Additive. */
function poolMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vec2 d = (vUv - 0.5) * 2.0;
        float r = dot(d, d);
        float a = (1.0 - smoothstep(0.15, 1.0, r)) * 0.5;
        gl_FragColor = vec4(vCol * a, 1.0);
      }
    `,
  });
}

/** A paper lantern: a rounded drum with a dark cap and foot. */
function lanternGeometry(): BufferGeometry {
  const body = new CylinderGeometry(0.34, 0.34, 0.62, 10);
  const pos = body.getAttribute('position');
  // Bulge the drum (a paper lantern is fuller at its waist).
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 1 + 0.32 * (1 - Math.min(1, Math.abs(y) / 0.31) ** 2);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  return merge([part(body, '#FFC46A'), box(0.36, 0.08, 0.36, new Color('#3A2A30'), [0, 0.35, 0]), box(0.3, 0.06, 0.3, new Color('#3A2A30'), [0, -0.34, 0])]);
}

/** The cabin each mountain races you with: a cable car, a research-station gondola, an ore skip, a lacquered
 *  car. Built in its own frame (facing +z, hanger at the origin), its windows lit so it reads against snow. */
function cabinGeometry(key: string, biome: BiomeId): BufferGeometry {
  const lit = new Color('#FFD08A').multiplyScalar(1.7);
  const dark = new Color('#2A2D48');
  const parts: BufferGeometry[] = [seg([0, 0, 0], [0, -1.15, 0], 0.07, dark), box(0.5, 0.18, 1.2, dark, [0, 0.05, 0])];
  const kind = key === 'cindergate' ? 'skip' : key === 'crevasse' ? 'gondola' : biome === 'volcanic' ? 'skip' : biome === 'glacier' ? 'gondola' : biome === 'blossom' ? 'lacquer' : 'car';
  if (kind === 'skip') {
    // An iron bucket of ore, glowing from inside, with a lamp on its lip.
    const iron = new Color('#3B3036');
    parts.push(box(2.2, 1.3, 2.6, iron, [0, -1.9, 0]), box(2.4, 0.16, 2.8, shade(iron, 1.3), [0, -1.24, 0]));
    parts.push(box(1.9, 0.3, 2.3, new Color('#FF8A3A').multiplyScalar(1.6), [0, -1.22, 0]));
    parts.push(box(0.26, 0.26, 0.26, lit, [0.95, -1.05, 1.2]));
  } else {
    const body = kind === 'gondola' ? new Color('#B5523E') : kind === 'lacquer' ? new Color('#5E2A3A') : new Color('#2F4A6E');
    const band = kind === 'lacquer' ? new Color('#EDE4D8') : new Color('#F0E6D2');
    const w = kind === 'gondola' ? 2.4 : 2.6;
    parts.push(box(w, 2.1, 3.2, body, [0, -2.35, 0]));
    parts.push(box(w + 0.12, 0.34, 3.32, band, [0, -1.95, 0]));
    // Windows all round, lit warm.
    parts.push(box(w + 0.04, 0.72, 2.6, lit, [0, -2.25, 0]));
    parts.push(box(w - 0.5, 0.72, 3.24, lit, [0, -2.25, 0]));
    parts.push(box(w + 0.2, 0.22, 3.4, shade(body, 0.62), [0, -1.24, 0]));
    parts.push(box(w * 0.92, 0.16, 3.0, shade(body, 0.7), [0, -3.42, 0]));
  }
  return merge(parts);
}

/** Where a race's cable runs at z metres down the course, in three.js space (verbworld.ts lights the machine
 *  and its stations from it). */
export function cablePoint(c: Course, side: number, z: number, out: Vector3): Vector3 {
  const k = c.section(z).kind;
  const inside = k === 'tunnel' || k === 'ravine' || k === 'street';
  // In a tube the wall stands 3 m past the edge: the cable runs just over the edge, clear of it.
  const off = k === 'tunnel' ? 0.8 : CABLE_OUT;
  const x = c.centerX(z) + side * Math.min(CABLE_FAR, c.halfWidth(z) + off);
  // Over the bank's own ground where it rises, never into it.
  const y = Math.max(c.baseY(z) + (inside ? CABLE_H_IN : CABLE_H), c.ground(x, z) + 6.5);
  return out.set(x, y, -z);
}

export class MarqueeWorld {
  readonly root = new Object3D();
  private plays: readonly MomentPlay[] = [];
  private course: Course | null = null;
  private biome: BiomeId = 'alpine';
  // r7 stand-ins: what the new verbs, variants and legends are drawn with until their own world is built.
  private readonly orbs: InstancedMesh;
  private readonly beams: InstancedMesh;
  private readonly discs: InstancedMesh;
  private nOrb = 0;
  private nBeam = 0;
  private nDisc = 0;
  /** What a set piece held when it was decided (its mask), so its lamps and bells stay as the rider left them. */
  private readonly kept = new Map<number, number>();
  private readonly statics: Mesh[] = [];
  /** Each set piece's meshes and the stretch of course they belong to: drawn only within SHOW_M of the rider,
   *  so a run pays for the one ahead and nothing else. */
  private readonly shown: { objs: Object3D[]; z0: number; z1: number }[] = [];
  private machines: Machine[] = [];
  private gates: GateLook[] = [];
  private pillars: InstancedMesh | null = null;
  private pools: InstancedMesh | null = null;
  private lanterns: InstancedMesh | null = null;
  private readonly chunks: InstancedMesh;
  private readonly chunkState: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; spin: number; life: number }[] = [];
  private chunkNext = 0;
  private fallAcc = 0;
  private lastFall = -1e9;
  private readonly toon = makeToonMaterial({ coolShade: 0.1, rim: 0.4 });
  private readonly lanternMat = makeToonMaterial({ coolShade: 0.05, emissive: new Color('#FFC46A'), emissiveStrength: 0.9, rim: 0.3 });
  private readonly pillarMat = pillarMaterial();
  private readonly poolMat = poolMaterial();
  /** The set piece the director is playing (from its beats), so steps and misses land on the right gate. */
  private active: { key: string; seen: number } | null = null;
  // Round 7 (the momentsworld lane): the verbs', the legends' and the climax's own worlds, drawn with one kit.
  readonly kit = new MomentKit();
  // (Round 10, the load lane: the verbs' and the legends' worlds are a chunk each, made once the title is up, loadWorlds.
  // Neither draws on the title, verbworld.ts and legendworld.ts update, and a run waits for them, so nothing is seen
  // to arrive. Until then a set piece reads as theirs, so no stand-in is drawn in their place.)
  private verbs: VerbWorld | null = null;
  private legends: LegendWorld | null = null;
  private coneAz: number | null = null;
  private worldsAsk: Promise<boolean> | null = null;
  private readonly climax = new ClimaxWorld(this.kit);
  private tier: Tier = 2;
  private reducedMotion = false;
  private fireworks: Fireworks | null = null;
  private breaks: Breaks | null = null;
  private ctx: StageCtx | null = null;

  constructor(private readonly particles: Particles) {
    const chunk = new IcosahedronGeometry(1, 0);
    this.chunks = new InstancedMesh(part(chunk, ICE, { jitter: 0.25 }), makeToonMaterial({ coolShade: 0.25, ice: true }), 36);
    this.chunks.count = 0;
    this.chunks.frustumCulled = false;
    this.chunks.visible = false;
    this.root.add(this.chunks);
    for (let i = 0; i < 36; i++) this.chunkState.push({ x: 0, y: -1e4, z: 0, vx: 0, vy: 0, vz: 0, r: 0.5, spin: 0, life: 0 });
    // r7 stand-ins.
    this.orbs = new InstancedMesh(lanternGeometry(), makeToonMaterial({ coolShade: 0.05, emissive: new Color('#FFE8C0'), emissiveStrength: 0.22, rim: 0.3 }), ORBS);
    const plane = new PlaneGeometry(1.1, 4.2);
    plane.translate(0, 2.1, 0);
    this.beams = new InstancedMesh(merge([plane, plane.clone().rotateY(Math.PI / 2)].map((q) => q.toNonIndexed())), this.pillarMat, BEAMS);
    this.beams.renderOrder = 6;
    this.discs = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.poolMat, DISCS);
    this.discs.renderOrder = 5;
    for (const m of [this.orbs, this.beams, this.discs]) {
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false;
      m.setColorAt(0, LIGHT);
      this.root.add(m);
    }
    this.root.add(this.kit.root, this.climax.root);
  }

  /** Round 10, the load lane: fetches the verbs' and the legends' worlds, once, and builds them on the course as it
   *  stands; resolves true once both are in. */
  loadWorlds(): Promise<boolean> {
    return (this.worldsAsk ??= Promise.all([import('./verbworld'), import('./legendworld')]).then(
      ([v, l]) => {
        if (this.verbs) return true;
        this.verbs = new v.VerbWorld(this.kit);
        this.legends = new l.LegendWorld(this.kit);
        this.root.add(this.verbs.root, this.legends.root);
        if (this.coneAz !== null) this.legends.setConeBearing(this.coneAz);
        if (this.course) {
          this.legends.setCourse(this.course);
          this.verbs.build(this.course, this.plays);
        }
        return true;
      },
      () => {
        this.worldsAsk = null;
        return false;
      },
    ));
  }

  /** The frame's tier (0 Low to 3 Ultra), reduced motion, and the effects a stage may call. */
  stage(tier: Tier, reduced: boolean, fireworks: Fireworks | null, breaks: Breaks | null): void {
    this.tier = tier;
    this.reducedMotion = reduced;
    this.fireworks = fireworks;
    this.breaks = breaks;
    this.kit.setTier(tier);
  }

  /** The rider leads the field this frame (world.ts sets it from the app's standings): what the climax's
   *  last volley is sized by. */
  leading = true;

  /** The legend on screen this frame (for the reel's legend beat, the camera and the HUD), or null. */
  legendShot(): LegendShot | null {
    return this.legends?.shot() ?? null;
  }

  /** Round 11 (the course2 lane, S10): the set piece's object the lens draws toward this frame (VerbWorld.focus), or
   *  null. */
  pieceShot(): { x: number; y: number; z: number; w: number } | null {
    const f = this.verbs?.focus;
    return f && f.w > 0 ? f : null;
  }

  /** Round 11 (the course2 lane): a perfect landing here presses no crater and throws no ring (VerbWorld.quiet). */
  quietLanding(): boolean {
    return this.verbs?.quiet ?? false;
  }

  /** Round 12 (b1, the critics' recheck): a won piece whose snow stays a clean landing's (VerbWorld.quietWin), asked by the
   *  win's beat (rewards.ts): on the frame the piece is decided, quietLanding() has already let go. */
  quietWin(key: string): boolean {
    return this.verbs?.quietWin(key) ?? false;
  }

  /** Where the hero cone stands (the palette's massif.heroAz, degrees): the eruption rises from it. */
  setConeBearing(deg: number): void {
    this.coneAz = deg;
    this.legends?.setConeBearing(deg);
  }

  setCourse(c: Course): void {
    this.course = c;
    this.legends?.setCourse(c);
    this.climax.setCourse(c);
    this.build(c, momentPlays(c));
  }

  /** The set pieces' world for a course and the variants a run rides (a plain day's until a run begins). */
  private build(c: Course, plays: readonly MomentPlay[]): void {
    for (const m of this.statics) {
      this.root.remove(m);
      m.geometry.dispose();
    }
    this.statics.length = 0;
    this.shown.length = 0;
    for (const m of this.machines) {
      for (const cabin of m.cabins) {
        this.root.remove(cabin);
        cabin.geometry.dispose();
      }
    }
    if (this.pillars) this.root.remove(this.pillars);
    if (this.lanterns) this.root.remove(this.lanterns);
    if (this.pools) this.root.remove(this.pools);
    this.pools = null;
    this.pillars = null;
    this.lanterns = null;
    this.machines = [];
    this.gates = [];
    this.biome = c.biome;
    this.plays = plays;
    for (const p of this.plays) {
      if (p.verb === 'race') this.buildMachine(c, p);
      // (Round 7: the gates are verbworld.ts's now, hung lanterns on a yoke; round 6's strings are not built.)
    }
    this.buildGates(c);
    this.verbs?.build(c, plays);
    this.reset();
  }

  /** A new run on the same course: every machine back at its station, every gate lit again. */
  reset(): void {
    this.active = null;
    this.kept.clear();
    this.verbs?.reset();
    this.legends?.reset();
    this.climax.reset();
    for (const m of this.machines) m.z = m.cabins.map((_, k) => m.play.z0 + (m.play.cars[k]?.lead ?? m.play.lead));
    for (const g of this.gates) {
      g.state.fill(0);
      g.at.fill(0);
    }
    for (const s of this.chunkState) s.life = 0;
    this.chunks.count = 0;
    this.lastFall = -1e9;
  }

  private cableAt(c: Course, side: number, z: number, out: Vector3): Vector3 {
    return cablePoint(c, side, z, out);
  }

  private buildMachine(c: Course, p: MomentPlay): void {
    const dark = new Color('#2A2D48');
    const parts: BufferGeometry[] = [];
    const a = new Vector3();
    const b = new Vector3();
    const from = p.z0 - 20;
    const to = p.z1 + 24;
    // The cable, in short straight runs that follow the bank.
    for (let z = from; z < to; z += 6) {
      this.cableAt(c, p.side, z, a);
      this.cableAt(c, p.side, Math.min(to, z + 6), b);
      parts.push(seg([a.x, a.y, a.z], [b.x, b.y, b.z], 0.06, dark, 3));
    }
    // Towers where the ground is open; in a tube or a slot the cable rides brackets on the wall.
    const wood = this.biome === 'volcanic' ? new Color('#3B3036') : this.biome === 'blossom' ? new Color('#5E2A3A') : this.biome === 'glacier' ? new Color('#6A7088') : new Color('#4E3428');
    for (let z = from + 4; z < to; z += 54) {
      const k = c.section(z).kind;
      this.cableAt(c, p.side, z, a);
      if (k === 'tunnel' || k === 'ravine' || k === 'street' || k === 'bridge') {
        parts.push(box(1.4, 0.3, 0.3, dark, [a.x - p.side * 0.5, a.y + 0.1, a.z]));
        continue;
      }
      const g = c.ground(a.x, z);
      parts.push(seg([a.x - 0.9, g - 0.4, a.z], [a.x - 0.15, a.y + 0.8, a.z], 0.16, wood), seg([a.x + 0.9, g - 0.4, a.z], [a.x + 0.15, a.y + 0.8, a.z], 0.16, wood));
      parts.push(box(2.6, 0.26, 0.5, shade(wood, 0.8), [a.x, a.y + 0.75, a.z]), box(0.5, 0.5, 0.5, dark, [a.x, a.y + 0.35, a.z]));
    }
    // The stations at each end: a roofed house on the bank the cable runs into.
    for (const z of [p.z0 + p.lead, p.z1 + 6]) {
      this.cableAt(c, p.side, z, a);
      const k = c.section(z).kind;
      if (k === 'tunnel' || k === 'ravine') continue;
      const g = c.ground(a.x + p.side * 2, z);
      const house = this.biome === 'glacier' ? new Color('#B5523E') : this.biome === 'volcanic' ? new Color('#4A3A40') : this.biome === 'blossom' ? new Color('#EDE4D8') : new Color('#ECE4D6');
      const roof = this.biome === 'blossom' ? new Color('#3E3A50') : new Color('#3A3448');
      const h = a.y - g + 1.4;
      parts.push(box(4.2, h, 5, house, [a.x + p.side * 2.2, g + h / 2 - 0.4, a.z]), box(5.2, 0.5, 6, roof, [a.x + p.side * 2.2, g + h, a.z]));
      parts.push(box(1.6, 1.6, 0.2, new Color('#FFD08A').multiplyScalar(1.5), [a.x + p.side * 2.2, a.y - 1.6, a.z + 2.55]));
    }
    const mesh = new Mesh(merge(parts), this.toon);
    this.statics.push(mesh);
    this.root.add(mesh);
    // A chase has a cabin a car (two on the rope in one variant); a sprint has its one.
    const cabins: Mesh[] = [];
    for (let k = 0; k < Math.max(1, p.cars.length); k++) {
      const cabin = new Mesh(cabinGeometry(p.key, this.biome).scale(1.35, 1.35, 1.35), this.toon);
      this.root.add(cabin);
      cabins.push(cabin);
    }
    this.shown.push({ objs: [mesh, ...cabins], z0: from, z1: to });
    this.machines.push({ play: p, cabins, z: cabins.map((_, k) => p.z0 + (p.cars[k]?.lead ?? p.lead)) });
  }

  private buildGates(c: Course): void {
    let n = 0;
    for (const g of this.gates) {
      g.base = n;
      n += g.play.gates.length;
    }
    if (n === 0) return;
    // A gate is two strings of paper lanterns hung from a wire across the run, the opening between them:
    // solid marigold that reads on bright snow, and nothing standing on the snow, so a sled that misses a gate
    // brushes through a string of paper, never a post. Under each string a soft pillar of light, which is
    // what carries the gate at dusk, at night and in the cavern.
    const plane = new PlaneGeometry(1.1, 4.2);
    plane.translate(0, 2.1, 0);
    const cross = plane.clone().rotateY(Math.PI / 2);
    const pillars = new InstancedMesh(merge([plane, cross].map((q) => q.toNonIndexed())), this.pillarMat, n * 2);
    pillars.renderOrder = 6;
    const lanterns = new InstancedMesh(lanternGeometry().scale(LANTERN_K, LANTERN_K, LANTERN_K), this.lanternMat, n * 2 * PER_STRING);
    const disc = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const pools = new InstancedMesh(disc, this.poolMat, n);
    pools.renderOrder = 5;
    const cord = new Color('#2A2D48');
    const wires: BufferGeometry[] = [];
    const garland: BufferGeometry[] = [];
    for (const g of this.gates) {
      g.play.gates.forEach((q, i) => {
        const y0 = c.ground(q.x, q.z);
        const wy = y0 + WIRE_H;
        const half = c.halfWidth(q.z) + 1.2;
        const cx = c.centerX(q.z);
        wires.push(seg([cx - half, wy + 0.6, -q.z], [cx + half, wy + 0.6, -q.z], 0.045, cord, 3));
        tm.compose(tv.set(q.x, y0 + 0.08, -q.z), tq.identity(), ts.set(2 * q.hw + 1.4, 1, 4.2));
        pools.setMatrixAt(g.base + i, tm);
        pools.setColorAt(g.base + i, LIGHT);
        // A garland of small lights sags between the two strings' heads: the gate's lintel. (r7 stand-in: a
        // gate that swings has no lintel yet, only its strings, its pillars and its pool, which swing.)
        const xa = q.x - q.hw - 0.15;
        const xb = q.x + q.hw + 0.15;
        for (let j = 0; j <= 6 && q.amp === 0; j++) {
          const u = j / 6;
          const x = xa + (xb - xa) * u;
          const y = y0 + STRING_LOW + PER_STRING * 0.95 + 0.5 - 0.7 * Math.sin(Math.PI * u);
          garland.push(box(0.26, 0.26, 0.26, GARLAND, [x, y, -q.z]));
          if (j < 6) wires.push(seg([x, y, -q.z], [xa + (xb - xa) * ((j + 1) / 6), y0 + STRING_LOW + PER_STRING * 0.95 + 0.5 - 0.7 * Math.sin(Math.PI * ((j + 1) / 6)), -q.z], 0.02, cord, 3));
        }
        for (let s = 0; s < 2; s++) {
          const x = q.x + (s === 0 ? -1 : 1) * (q.hw + 0.15);
          const k = (g.base + i) * 2 + s;
          if (q.amp === 0) wires.push(seg([x, wy + 0.6, -q.z], [x, y0 + STRING_LOW, -q.z], 0.03, cord, 3));
          tm.compose(tv.set(x, c.ground(x, q.z), -q.z), tq.identity(), ts.set(1, 1, 1));
          pillars.setMatrixAt(k, tm);
          pillars.setColorAt(k, LIGHT);
          for (let j = 0; j < PER_STRING; j++) {
            tm.compose(tv.set(x, y0 + STRING_LOW + 0.3 + j * 0.95, -q.z), tq.identity(), ts.setScalar(1 - j * 0.12));
            lanterns.setMatrixAt(k * PER_STRING + j, tm);
          }
        }
      });
    }
    const wireMesh = new Mesh(merge(wires), this.toon);
    this.statics.push(wireMesh);
    // (A course whose gates all swing has no garland at all: nothing to merge, nothing to draw.)
    const garMesh = garland.length > 0 ? new Mesh(merge(garland), this.lanternMat) : null;
    if (garMesh) {
      this.statics.push(garMesh);
      this.root.add(garMesh);
    }
    // Instanced: their bounds are their instances' (a threaded gate's lanterns rise out of them, and the
    // frame they rise in is the one the rider is in, so a stale bound never hides one in view).
    pillars.computeBoundingSphere();
    pools.computeBoundingSphere();
    this.pools = pools;
    this.root.add(pools);
    lanterns.computeBoundingSphere();
    lanterns.frustumCulled = false;
    const z0 = Math.min(...this.gates.map((g) => g.play.z0)) - 40;
    const z1 = Math.max(...this.gates.map((g) => g.play.z1)) + 40;
    this.shown.push({ objs: garMesh ? [pillars, lanterns, wireMesh, garMesh, pools] : [pillars, lanterns, wireMesh, pools], z0, z1 });
    this.pillars = pillars;
    this.lanterns = lanterns;
    this.root.add(pillars, lanterns, wireMesh);
  }

  /** The director's beats: which set piece is on, and each gate threaded or missed as the sim decides it. */
  beats(list: readonly Beat[], s: Snap): void {
    if (this.ctx) this.verbs?.beats(list, this.ctx);
    for (const b of list) {
      if (b.type === 'marquee' && b.phase === 'enter') this.active = { key: b.key, seen: 0 };
      if (b.type !== 'moment') continue;
      // (Round 7: every verb but the fifth mountain's three is answered in verbworld.ts.)
      if (b.verb !== 'follow' && b.verb !== 'kindle' && b.verb !== 'carry') continue;
      const carrier = tv.set(s.vx, 0, -s.vz);
      if (b.phase === 'step') {
        // r7 stand-in: a lamp lit, the wake's eighth.
        this.particles.sparkle(ts.set(s.x, s.y + 0.8, -s.z), WHITE_GOLD, 20, 3.2, 0.6, 0.22, carrier, 0.4);
      } else if (b.phase === 'won') {
        this.particles.sparkle(ts.set(s.x, s.y + 1.2, -s.z), LIGHT, 40, 4.5, 0.8, 0.28, carrier, 0.5);
      }
    }
  }

  /** Per frame: the machines where the sim's schedule puts them, the gates' light, the span's fall. */
  update(dt: number, time: number, mode: 'run' | 'title' | 'results', s: Snap, sim: Sim | null, low: boolean): void {
    const now = performance.now() / 1000;
    // The run's own variants (a plain day's on the title and until a run begins).
    if (sim && this.course && sim.course === this.course && sim.plays !== this.plays && sim.plays.length === this.plays.length) {
      this.build(this.course, sim.plays);
    }
    for (const g of this.shown) {
      const on = s.z > g.z0 - SHOW_M && s.z < g.z1 + 30;
      if (g.objs[0].visible !== on) for (const o of g.objs) o.visible = on;
    }
    const c = sim?.course;
    for (const m of this.machines) {
      const p = m.play;
      m.cabins.forEach((cabin, k) => {
        const z0 = p.z0 + (p.cars[k]?.lead ?? p.lead);
        let z = z0;
        if (sim && mode !== 'title') {
          const mo = sim.mo;
          if (mo.active === p.index) z = machineZ(p, sim.tick - mo.t0, k);
          else if (mo.next > p.index) z = Math.min(p.z1, m.z[k] + 34 * dt);
        }
        m.z[k] = z;
        if (!c) return;
        this.cableAt(c, p.side, z, tv);
        // It swings a little on its hanger as it goes, more as it leaves and arrives.
        const sway = 0.06 * Math.sin(time * 1.7 + p.index + k) + (z > z0 + 1 && z < p.z1 - 1 ? 0.03 : 0);
        cabin.position.copy(tv);
        // Round 7 (the light lane): the machine is lit from inside, and its light falls on the bank it passes.
        if (Math.abs(z - s.z) < 110) pushLocalLight(tv.x, tv.y - 1, tv.z, 1, 0.5, 0.18, 15, 0.9);
        const ahead = this.cableAt(c, p.side, z + 4, ts);
        cabin.rotation.set(0, Math.atan2(ahead.x - tv.x, ahead.z - tv.z), sway);
        // (Round 8's review, Frostfang: a cabin the rider has passed is beside the chase lens, and in a slot it crossed
        // the top of the frame as a smeared red block. Like a tree behind the rider (ART.md 12) it goes whole while it
        // is there; level with the rider or ahead, where it is the race, it stays.)
        const near = mode === 'run' && z < s.z - 1 && z > s.z - 14;
        if (near && cabin.visible) {
          cabin.visible = false;
          cabin.userData.nearHid = true;
        } else if (!near && cabin.userData.nearHid) {
          cabin.userData.nearHid = false;
          cabin.visible = this.shown.find((g) => g.objs.includes(cabin))?.objs[0].visible ?? true;
        }
      });
    }
    if (this.pillars && this.lanterns && c && this.pillars.visible) {
      let dirty = false;
      for (const g of this.gates) {
        // A gate that swings is where the sim's sway has it (moments.ts gateX): at rest until the rider
        // arrives, held where it was once the set piece is over.
        const gp = g.play;
        const swingT = sim && gp.style === 'swing' ? (sim.mo.active === gp.index ? sim.tick - sim.mo.t0 : sim.mo.next > gp.index ? -1 : 0) : -1;
        g.play.gates.forEach((q, i) => {
          const st = g.state[i];
          const age = now - g.at[i];
          if (q.amp > 0 && swingT >= 0 && st !== 1) {
            const gx = gateX(q, swingT);
            const y0 = c.ground(gx, q.z);
            tm.compose(tv.set(gx, y0 + 0.08, -q.z), tq.identity(), ts.set(2 * q.hw + 1.4, 1, 4.2));
            this.pools?.setMatrixAt(g.base + i, tm);
            for (let k = 0; k < 2; k++) {
              const x = gx + (k === 0 ? -1 : 1) * (q.hw + 0.15);
              const idx = (g.base + i) * 2 + k;
              tm.compose(tv.set(x, c.ground(x, q.z), -q.z), tq.identity(), ts.set(1, 1, 1));
              this.pillars!.setMatrixAt(idx, tm);
              for (let j = 0; j < PER_STRING; j++) {
                tm.compose(tv.set(x, y0 + STRING_LOW + 0.3 + j * 0.95, -q.z), tq.identity(), ts.setScalar(1 - j * 0.12));
                this.lanterns!.setMatrixAt(idx * PER_STRING + j, tm);
              }
            }
            dirty = true;
            this.pillars!.instanceMatrix.needsUpdate = true;
            if (this.pools) this.pools.instanceMatrix.needsUpdate = true;
          }
          for (let k = 0; k < 2; k++) {
            const idx = (g.base + i) * 2 + k;
            // The next gate burns brightest and breathes, so the eye goes to it through a festival street;
            // later ones wait dimmer. Threaded: a white-gold flare, then gone. Missed: an ember glow.
            const next = this.active?.key === g.play.key ? i === this.active.seen : i === 0;
            let lum = next ? 1.55 + 0.45 * Math.sin(time * 6.2) : 0.55 + 0.15 * Math.sin(time * 2.4 + i * 1.3 + k);
            let col = LIGHT;
            if (st === 1) {
              lum = age < 0.25 ? 2.2 : Math.max(0, 1.6 * (1 - (age - 0.25) / 0.9));
              col = WHITE_GOLD;
            } else if (st === -1) lum = 0.22;
            this.pillars!.setColorAt(idx, tc.copy(col).multiplyScalar(lum * (low ? 1.25 : 1)));
            if (k === 0 && this.pools) this.pools.setColorAt(g.base + i, tc.copy(col).multiplyScalar(lum * (low ? 1.2 : 1)));
            // Round 7 (the light lane): a gate's lanterns light the snow under them and whoever threads it.
            if (k === 0 && lum > 0.05 && Math.abs(q.z - s.z) < 95) pushLocalLight(q.x, c.ground(q.x, q.z) + STRING_LOW + 1, -q.z, col.r, col.g * 0.8, col.b * 0.5, 9 + q.hw * 1.6, Math.min(1.6, lum * 0.75));
            if (st === 1 && age < 8) {
              // Threaded: its lanterns slip their string and rise into the sky, drifting apart.
              for (let j = 0; j < PER_STRING; j++) {
                const t = Math.max(0, age - j * 0.12);
                const x = q.x + (k === 0 ? -1 : 1) * (q.hw + 0.15 + t * (0.3 + 0.15 * j));
                const y = c.ground(q.x, q.z) + STRING_LOW + 0.3 + j * 0.95 + t * (2 + t * 0.55);
                tm.compose(tv.set(x, y, -q.z), tq.identity(), ts.setScalar(age > 7.5 ? 0.001 : 1 - j * 0.12));
                this.lanterns!.setMatrixAt(idx * PER_STRING + j, tm);
              }
              dirty = true;
            }
          }
        });
      }
      if (this.pillars.instanceColor) this.pillars.instanceColor.needsUpdate = true;
      if (this.pools?.instanceColor) this.pools.instanceColor.needsUpdate = true;
      if (dirty) this.lanterns.instanceMatrix.needsUpdate = true;
    }
    this.collapse(dt, s, sim, low);
    this.standIns(time, mode, s, sim, low);
    // Round 7: the stages. One context a frame; the kit hides whatever nothing was put into.
    this.kit.begin();
    const course = sim?.course ?? this.course;
    if (course) {
      const ctx = (this.ctx ??= { dt, time, mode, s, sim, course, tier: this.tier, low, reduced: this.reducedMotion, kit: this.kit, particles: this.particles, fireworks: this.fireworks, breaks: this.breaks });
      ctx.dt = dt;
      ctx.time = time;
      ctx.mode = mode;
      ctx.s = s;
      ctx.sim = sim;
      ctx.course = course;
      ctx.tier = low ? 0 : this.tier;
      ctx.low = low;
      ctx.reduced = this.reducedMotion;
      ctx.fireworks = this.fireworks;
      ctx.breaks = this.breaks;
      this.verbs?.update(ctx);
      this.legends?.update(ctx);
      this.climax.leading = this.leading;
      this.climax.update(ctx);
    }
    this.kit.end();
  }

  // ---------------------------------------------------------------- r7 stand-ins

  private orb(x: number, y: number, z: number, k: number, col: Color, lum = 1): void {
    if (this.nOrb >= ORBS) return;
    tm.compose(tv.set(x, y, -z), tq.identity(), ts.setScalar(k));
    this.orbs.setMatrixAt(this.nOrb, tm);
    this.orbs.setColorAt(this.nOrb++, tc.copy(col).multiplyScalar(lum));
  }

  private beam(c: Course, x: number, z: number, k: number, col: Color, lum = 1): void {
    if (this.nBeam >= BEAMS) return;
    tm.compose(tv.set(x, c.ground(x, z), -z), tq.identity(), ts.set(k, k, k));
    this.beams.setMatrixAt(this.nBeam, tm);
    this.beams.setColorAt(this.nBeam++, tc.copy(col).multiplyScalar(lum));
  }

  private disc(c: Course, x: number, z: number, w: number, len: number, col: Color, lum = 1): void {
    if (this.nDisc >= DISCS) return;
    tm.compose(tv.set(x, c.ground(x, z) + 0.1, -z), tq.identity(), ts.set(w, 1, len));
    this.discs.setMatrixAt(this.nDisc, tm);
    this.discs.setColorAt(this.nDisc++, tc.copy(col).multiplyScalar(lum));
  }

  /** r7 stand-in: everything round 7's new verbs, variants and legends need to be seen and played, as orbs,
   *  beams and discs of light placed and timed from the sim. Functional, not final: notes/r7-moments.md lists
   *  what the world, fx, light and camera lanes build in place of each. */
  private standIns(time: number, mode: 'run' | 'title' | 'results', s: Snap, sim: Sim | null, low: boolean): void {
    this.nOrb = this.nBeam = this.nDisc = 0;
    const c = sim?.course;
    if (sim && c && mode !== 'title') {
      const mo = sim.mo;
      const breathe = 1.3 + 0.35 * Math.sin(time * 6.2);
      for (const p of this.plays) {
        if (s.z < p.z0 - SHOW_M || s.z > p.z1 + 80 || (this.verbs?.owns(p) ?? true)) continue;
        const active = mo.active === p.index;
        const over = !active && mo.next > p.index;
        if (active) this.kept.set(p.index, mo.mask);
        const mask = this.kept.get(p.index) ?? 0;
        // (Lanternfall's three are drawn by its own world, lanternworld.ts: the lanternworld lane; round 9, the Old Run's
        // by its own, oldrunworld.ts, Gullhaven's by its own, gullhavenpieces.ts, and Gablefall's by its own, gablefallpieces.ts.)
        if (p.verb === 'follow' || p.verb === 'kindle' || p.verb === 'carry' || p.verb === 'peal' || p.verb === 'split' || p.verb === 'glaze' || p.verb === 'beam' || p.verb === 'soar' || p.verb === 'stacks' || p.verb === 'chain' || p.verb === 'awnings' || p.verb === 'washing') continue;
        switch (p.verb) {
          case 'shatter':
            // r7 stand-in: a bell is a bronze orb hung where the sled must be, over a pool on the snow.
            p.targets.forEach((t, i) => {
              if ((mask >> i) & 1) return;
              const gone = over || (active && i < mo.at);
              const next = active ? i === mo.at : i === 0;
              const y = c.ground(t.x, t.z);
              this.orb(t.x, y + t.h + 1.3, t.z, gone ? 1.1 : 2, BRONZE, gone ? 0.35 : next ? breathe : 0.9);
              if (!gone) this.disc(c, t.x, t.z, Math.min(2 * t.hw, 9), 3, BRONZE, next ? 0.9 : 0.4);
            });
            break;
          case 'surge':
            // r7 stand-in: the far line is a row of beams across the landing; the lip, a pool.
            if (p.far > 0) {
              const hw = Math.min(10, c.halfWidth(p.far) - 1);
              for (let k = -2; k <= 2; k++) this.beam(c, c.centerX(p.far) + (k * hw) / 2, p.far, 1.4, LIGHT, over ? 0.3 : 1.2);
              this.disc(c, c.safeX(p.lip - 3), p.lip - 3, 8, 5, LIGHT, active ? breathe * 0.6 : 0.4);
            }
            break;
          case 'collapse':
            // r7 stand-in: the keystone of a span that falls from its far end, two beams and a pool.
            if (p.from === 1) {
              for (const side of [-1, 1]) this.beam(c, c.centerX(p.keystone) + side * (c.halfWidth(p.keystone) - 0.6), p.keystone, 1.3, ICE, over ? 0.3 : breathe);
              this.disc(c, c.centerX(p.keystone), p.keystone, 2 * c.halfWidth(p.keystone), 3, ICE, 0.6);
            }
            break;
          default:
            break;
        }
      }
      // Legends (r7 stand-ins): a runner is a short train of orbs keeping ahead on its line (its lights are
      // the storm's kind, drawn with them); a ribbon is a lane of pools; a sky legend is lanterns rising
      // either side of the place.
      const lg = sim.legend;
      // (Round 9's feel pass: Gullhaven's two legends are its world's, gullhavenlegends.ts.)
      const ownWorld = c.kit?.id === 'gullhaven' && (lg?.key === 'keeper' || lg?.key === 'fleet');
      if (lg && lg.key !== 'rising' && lg.key !== 'lamplighter' && !(this.legends?.owns(lg.key) ?? true) && !ownWorld && s.z > lg.z0 - SHOW_M && s.z < lg.z1 + 120) {
        const col = LEGEND_COL[lg.key] ?? LIGHT;
        if (lg.kind === 'runner' && lg.path && sim.lg.phase < 3) {
          const head = sim.lg.phase === 2 ? sim.lg.head : lg.z0 + LEGEND_AHEAD;
          for (let k = 0; k < 6; k++) {
            const z = Math.max(lg.path.z0, Math.min(lg.path.z1, head - k * 2.6));
            const x = pathX(c, lg.path, z);
            this.orb(x, c.ground(x, z) + 1.6 + 0.5 * Math.sin(time * 5 - k * 0.9), z, k === 0 ? 2.2 : 1.6 - k * 0.15, col, 1.5 - k * 0.12);
          }
        } else if (lg.kind === 'ribbon' && lg.path) {
          const from = Math.max(lg.path.z0, s.z - 15);
          for (let z = from - (from % 6), n = 0; z < lg.path.z1 && n < (low ? 14 : 24); z += 6, n++) {
            if (z < lg.path.z0) continue;
            this.disc(c, pathX(c, lg.path, z), z, 2 * RIBBON_HW, 7, col, 0.6 + 0.2 * Math.sin(time * 2 + z * 0.2));
            if (n % 4 === 0) this.beam(c, pathX(c, lg.path, z), z, 1.5, col, 0.5);
          }
        } else if (lg.kind === 'sky') {
          const n = low ? 14 : 30;
          for (let k = 0; k < n; k++) {
            const u = (k * 0.618034) % 1;
            const z = lg.z0 + u * (lg.z1 - lg.z0);
            const side = k % 2 === 0 ? 1 : -1;
            const x = c.centerX(z) + side * (c.halfWidth(z) + 6 + ((k * 7) % 23));
            const rise = (time * (2.2 + (k % 5) * 0.4) + k * 9) % 46;
            this.orb(x, c.ground(x, z) + 2 + rise, z, 1.3 + (k % 3) * 0.4, col, sim.lg.phase >= 2 ? 1.4 : 0.6);
          }
        }
      }
    }
    for (const [m, n] of [[this.orbs, this.nOrb], [this.beams, this.nBeam], [this.discs, this.nDisc]] as const) {
      m.count = n;
      m.visible = n > 0;
      if (n > 0) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
  }

  /** While a collapse plays, the span's cornices break off at the sim's fall line and drop away. */
  private collapse(dt: number, s: Snap, sim: Sim | null, low: boolean): void {
    let live = 0;
    if (sim && sim.mo.active >= 0) {
      const p = this.plays[sim.mo.active];
      if (p && p.verb === 'collapse') {
        const c = sim.course;
        const fz = fallZ(p, sim.tick - sim.mo.t0, sim.mo.pace);
        this.fallAcc += dt;
        const step = low ? 0.11 : 0.055;
        if (fz > p.z0 - 2 && fz < p.z1 && this.fallAcc > step) {
          this.fallAcc = 0;
          for (const side of [-1, 1]) {
            const st = this.chunkState[this.chunkNext];
            this.chunkNext = (this.chunkNext + 1) % this.chunkState.length;
            const x = c.centerX(fz) + side * (c.halfWidth(fz) + 0.4 + Math.random() * 0.8);
            st.x = x;
            st.z = fz + (Math.random() - 0.5) * 2;
            st.y = c.ground(x, st.z) + 0.2;
            st.vx = side * (0.8 + Math.random() * 1.6);
            st.vy = 0.5 + Math.random();
            st.vz = (Math.random() - 0.5) * 0.8;
            st.r = 0.35 + Math.random() * 0.75;
            st.spin = (Math.random() - 0.5) * 6;
            st.life = 3.2;
          }
          if (fz - this.lastFall > 3) {
            this.lastFall = fz;
            for (const side of [-1, 1]) this.particles.burst(tv.set(c.centerX(fz) + side * c.halfWidth(fz), c.baseY(fz) + 0.3, -fz), 0.8, low ? 6 : 12, undefined, ICE);
          }
        }
      }
    }
    for (const st of this.chunkState) {
      if (st.life <= 0) continue;
      st.life -= dt;
      st.vy -= 9.81 * dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.z += st.vz * dt;
      const t = 3.2 - st.life;
      tq.setFromAxisAngle(tv.set(0.6, 0.3, 0.74).normalize(), st.spin * t);
      tm.compose(tv.set(st.x, st.y, -st.z), tq, ts.setScalar(st.r));
      this.chunks.setMatrixAt(live++, tm);
    }
    this.chunks.count = live;
    this.chunks.visible = live > 0;
    if (live > 0) this.chunks.instanceMatrix.needsUpdate = true;
    void s;
  }
}
