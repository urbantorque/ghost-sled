import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Mesh, NormalBlending, ShaderMaterial, Vector4 } from 'three';
import type { Course } from '../sim/course';
import { NARROW, NONE, type TrackKind, WIDE } from '../sim/ghosttracks';
import { shared } from './materials';

// The Ghost Tracks on the snow (DECISIONS 516; sim/ghosttracks.ts lays them, nothing here reaches back). Two packed lines
// run down the mountain where the ghosts have ridden: runner ruts pressed close side by side, a low lit lip along each
// edge, and the ghosts' own light lying in them.
//
//   wide      a broad, quiet band: the ruts, and a little mint in them.
//   narrow    half as broad and brighter, with short dashes of light running down it the way it will take you.
//   gold      the stretches your best run rode, in your best run's own gold-white (ART.md 1), never the gifts' marigold.
//   under you the track the sled is in lights from the runners forward, so being in one is seen without looking for it.
//
// One mesh of rows across the hill, laid as the rider comes down to them and used again behind: one draw on every tier.

const STEP = 2;
const BEHIND = 24;
const AHEAD = 330;
const ROWS = Math.ceil((BEHIND + AHEAD) / STEP);
/** Vertices across each track: enough for the wide one to lie on a bank. */
const WIDE_N = 7;
const NARROW_N = 5;
const COLS = WIDE_N + NARROW_N;
/** How far past its edge a track's lip and its last light reach (m). */
const PAST = 0.45;

const MINT = new Color('#8FF3E4');
const GOLD = new Color('#FFE3A1');

export class TrackSnow {
  readonly mesh: Mesh;
  private readonly pos: BufferAttribute;
  /** Metres off the track's middle, its half-width, how packed it is, and whether it is gold. */
  private readonly a: BufferAttribute;
  /** Metres down the hill, and which track (0 wide, 1 narrow). */
  private readonly b: BufferAttribute;
  private readonly mat: ShaderMaterial;
  /** The next metre row to lay, and the first still kept. */
  private next = NaN;
  private course: Course | null = null;
  private gold: readonly number[] = [];
  private glow = 0;
  private hold: TrackKind = NONE;

  constructor() {
    const verts = ROWS * COLS;
    this.pos = new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(DynamicDrawUsage);
    this.a = new BufferAttribute(new Float32Array(verts * 4), 4).setUsage(DynamicDrawUsage);
    this.b = new BufferAttribute(new Float32Array(verts * 2), 2).setUsage(DynamicDrawUsage);
    const geo = new BufferGeometry();
    geo.setAttribute('position', this.pos);
    geo.setAttribute('aTrack', this.a);
    geo.setAttribute('aAlong', this.b);
    // (Every row to the one after it, round the ring and round again: a draw range picks the rows laid, in order.)
    const idx = new Uint16Array(ROWS * 2 * (COLS - 2) * 6);
    let k = 0;
    for (let turn = 0; turn < 2; turn++)
      for (let r = 0; r < ROWS; r++)
        for (let q = 0; q < COLS - 1; q++) {
          if (q === WIDE_N - 1) continue;
          const v = r * COLS + q;
          const w = ((r + 1) % ROWS) * COLS + q;
          idx.set([v, v + 1, w, w, v + 1, w + 1], k);
          k += 6;
        }
    geo.setIndex(new BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    this.mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      blending: NormalBlending,
      side: 2,
      uniforms: {
        uTime: shared.uTime,
        uLit: shared.uSnowLit,
        uShade: shared.uSnowShade,
        uDeep: shared.uSnowDeep,
        uFog: shared.uFog,
        uFogNear: shared.uFogNear,
        uFogFar: shared.uFogFar,
        uMint: { value: MINT },
        uGold: { value: GOLD },
        /** The rider: metres down the hill, which track it is in (0 wide, 1 narrow, -1 none), how lit, and how much moves. */
        uRider: { value: new Vector4(0, -1, 0, 1) },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aTrack;
        attribute vec2 aAlong;
        varying vec4 vTrack;
        varying vec2 vAlong;
        varying vec3 vWorldPos;
        void main() {
          vTrack = aTrack;
          vAlong = aAlong;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uLit;
        uniform vec3 uShade;
        uniform vec3 uDeep;
        uniform vec3 uFog;
        uniform float uFogNear;
        uniform float uFogFar;
        uniform vec3 uMint;
        uniform vec3 uGold;
        uniform vec4 uRider;
        varying vec4 vTrack;
        varying vec2 vAlong;
        varying vec3 vWorldPos;
        void main() {
          float x = vTrack.x;
          float hw = vTrack.y;
          float packed = clamp(vTrack.z, 0.0, 1.0);
          float gold = clamp(vTrack.w, 0.0, 1.0);
          float narrow = vAlong.y;
          if (packed < 0.01) discard;
          float d = length(cameraPosition - vWorldPos);
          float fogF = smoothstep(uFogNear, uFogFar, d);
          float px = max(fwidth(x), 0.0005);
          float ax = abs(x);
          float inside = smoothstep(hw + px, hw - 0.28 - px, ax);
          // The ruts, a runner's width apart, gone to their mean once a pixel spans one.
          float rutK = 1.0 - smoothstep(0.06, 0.2, px);
          float rut = mix(0.5, smoothstep(0.35, 0.75, 0.5 + 0.5 * cos(x * 6.2832 / 0.42)), rutK);
          // The lip of pressed snow along each edge.
          float lip = smoothstep(0.24 + px, 0.0, abs(ax - hw + 0.04));
          float day = smoothstep(0.25, 0.65, dot(uLit, vec3(0.2126, 0.7152, 0.0722)));
          vec3 hue = mix(uMint, uGold, gold);
          vec3 light = mix(hue * 1.45, pow(hue, vec3(mix(2.1, 1.6, gold))) * 0.92, day * 0.75);
          // Down the narrow one run short dashes of light, pointed the way it goes.
          float run = fract((vAlong.x - uTime * 16.0 * uRider.w + ax * 1.5) / 15.0);
          float dash = smoothstep(0.0, 0.05, run) * smoothstep(0.36, 0.12, run) * narrow;
          float here = abs(uRider.y - narrow) < 0.5 ? uRider.z : 0.0;
          float fore = vAlong.x - uRider.x;
          here *= smoothstep(-6.0, 1.0, fore) * (1.0 - smoothstep(14.0, 70.0, fore));
          float near = smoothstep(3.0, 9.0, d);
          float far = 1.0 - smoothstep(210.0, 320.0, d);
          float glow = inside * (mix(0.2, 0.36, narrow) + 0.1 * gold + dash * 0.3 + here * 0.22) + lip * mix(0.3, 0.55, narrow);
          float press = inside * rut * mix(0.2, 0.28, day);
          vec3 snow = mix(uShade, uDeep, 0.3);
          float alpha = clamp(glow + press * (1.0 - glow), 0.0, 0.92);
          vec3 col = mix(snow, light, clamp(glow / max(alpha, 0.001), 0.0, 1.0));
          col = mix(col, uFog, fogF * 0.6);
          gl_FragColor = vec4(col, alpha * packed * near * far * (1.0 - fogF * 0.85));
          #include <colorspace_fragment>
        }
      `,
    });
    this.mesh = new Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.name = 'tracksnow';
  }

  setCourse(c: Course): void {
    this.course = c;
    this.next = NaN;
    this.mesh.visible = c.tracks !== null;
  }

  /** The stretches this run's rider has gold on (SimConfig.tracks.gold): the rows laid are laid again. */
  setGold(gold: readonly number[]): void {
    this.gold = gold;
    this.next = NaN;
  }

  /** `kind` is the track the sled is in (NONE in the air and off them). */
  update(z: number, kind: TrackKind, dt: number, reduced: boolean): void {
    const c = this.course;
    const t = c?.tracks;
    if (!c || !t) return;
    const from = Math.floor((z - BEHIND) / STEP);
    // (A jump up or down the hill, a new run or a cut, lays them all; a ride lays the next.)
    if (!(this.next > from) || this.next > from + ROWS + 8) this.next = from;
    // (At most a third of them in a frame but the first: the far end of a cut fills in over three.)
    const until = Math.min(from + ROWS, this.next === from ? from + ROWS : this.next + 60);
    for (let row = this.next; row < until; row++) this.row(c, row);
    this.next = Math.max(this.next, until);
    const first = ((from % ROWS) + ROWS) % ROWS;
    const quads = (COLS - 2) * 6;
    this.mesh.geometry.setDrawRange(first * quads, Math.max(0, Math.min(ROWS, this.next - from) - 1) * quads);
    if (kind !== NONE) this.hold = kind;
    this.glow += ((kind === NONE ? 0 : 1) - this.glow) * Math.min(1, dt * (kind === NONE ? 5 : 10));
    (this.mat.uniforms.uRider.value as Vector4).set(z, this.hold === NONE ? -1 : this.hold === NARROW ? 1 : 0, this.glow, reduced ? 0 : 1);
  }

  /** One row across the hill, both tracks. */
  private row(c: Course, row: number): void {
    const t = c.tracks!;
    const z = row * STEP;
    const at = ((row % ROWS) + ROWS) % ROWS;
    const wx = t.wideX(z);
    const nx = t.narrowX(z);
    // (Where the two lie together they are one track: the narrow one comes up out of the wide as they part.)
    const parted = Math.max(0, Math.min(1, (Math.abs(nx - wx) - 1.4) / 2.2));
    const span = t.spanAt(z);
    const pick = span ? (this.gold[span.index] ?? NONE) : NONE;
    // (A stretch's gold comes and goes with it, over its first and last metres.)
    const gold = span && pick !== NONE ? Math.max(0, Math.min(1, Math.min(z - span.z0, span.z1 - z) / 14)) : 0;
    const p = this.pos.array as Float32Array;
    const a = this.a.array as Float32Array;
    const b = this.b.array as Float32Array;
    for (let q = 0; q < COLS; q++) {
      const narrow = q >= WIDE_N;
      const kind = narrow ? NARROW : WIDE;
      const n = narrow ? NARROW_N : WIDE_N;
      const hw = t.half(kind, z);
      const u = (((narrow ? q - WIDE_N : q) / (n - 1)) * 2 - 1) * (hw + PAST);
      const x = (narrow ? nx : wx) + u;
      const v = at * COLS + q;
      p[v * 3] = x;
      p[v * 3 + 1] = c.ground(x, z) + 0.05;
      p[v * 3 + 2] = -z;
      a[v * 4] = u;
      a[v * 4 + 1] = hw;
      a[v * 4 + 2] = this.settled(t, kind, z) * (narrow ? parted : 1);
      a[v * 4 + 3] = pick === kind || (pick === NARROW && !narrow && parted < 1) ? gold * (pick === kind ? 1 : 1 - parted) : 0;
      b[v * 2] = z;
      b[v * 2 + 1] = narrow ? 1 : 0;
    }
    for (const [attr, size] of [[this.pos, 3], [this.a, 4], [this.b, 2]] as const) {
      attr.addUpdateRange(at * COLS * size, COLS * size);
      attr.needsUpdate = true;
    }
  }

  /** How packed a track is at z, eased over the metres where it begins and ends (under a flight, at a gully). */
  private settled(t: NonNullable<Course['tracks']>, kind: TrackKind, z: number): number {
    let k = 0;
    for (let i = -2; i <= 2; i++) if (t.packed(kind, z + i * 3)) k++;
    return k / 5;
  }
}
