import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type PerspectiveCamera } from 'three';
import type { Beat } from '../game/beats';
import type { Snap } from '../game/run';
import type { LampLine } from '../sim/mech';
import type { Sim } from '../sim/sim';
import { LAMP_SLATE, PAPER_DARK } from './lanternkit';
import { shared } from './materials';
import type { Particles } from './particles';

// Round 11 (the mech1 lane, DECISIONS 435): the lamplit line's lamps in the world. Five small paper lamps of the
// lantern's own kind (a ribbed drum, a slate cap and foot, a tassel), hung where the sim lays them (src/sim/mech.ts):
// through the tightest gap, up the Old Run's glaze, off a Gullhaven lip into the wind, along a Gablefall ridge. They
// float, as the spirits' lights do, so a line can hang anywhere a sled can be; their shape and their cap and foot tell
// them from a spirit light at once.
//
// What each says (ART.md 1: marigold is the lantern's and what you take; a lamp is a piece of the lantern to come):
//   dim     a lamp still to take: its paper glowing from within at half strength on its dark frame, a soft halo round it.
//   next    the next lamp breathes marigold, a little larger: where to ride.
//   lit     taken: full marigold paper with a halo.
//   out     the line went dark: the paper greys and the halo is gone; the lamps sink a hand's width.
// A lamp shrinks away as it nears the lens (inside 5 m, gone at 2), as a spirit light goes inside 6 m.
//   whole   all five taken: they flare together and their light streams to the rider (the lantern lights at once).
// A lamp keeps at least LAMP_FLOOR_PX of the frame's height however far it hangs, so a line reads as five lamps from
// about four seconds out at 35 m/s on an 800 x 450 screen.
//
// One instanced draw for the lamps on every tier, one more for their halos on Medium and up (Low draws none: the lit
// paper is its light). Nothing is drawn while no line is near. The mesh stands in the scene from the start, its count 0,
// so its program is made with the scene's (no compile mid-run). It is a look and nothing else: the sim lays the lamps,
// takes them and says what happened; nothing here reaches back.

/** A lamp's height (m), cap to foot, and the least it keeps on screen (CSS px). */
// (Round 11's first critic: "mostly heard, not seen". A lamp grew by a third, to about a metre, and holds 18 px, a
// twenty-fifth of a phone's frame, where it held 13.)
const LAMP_H = 1.02;
const LAMP_SCALE = 1.3;
/** A lamp is drawn this far over the point the sim takes it at (its middle 1 m over the snow): hung over the rider's
 *  head, so the chase lens sees the next lamps past the rider instead of behind it (both critics lost them there), and
 *  a sled passes under each as it takes it. (Its reach up and down is the sim's, from the point; this is the look.) */
const LAMP_LIFT = 0.6;
export const LAMP_FLOOR_PX = 18;
/** How far ahead of the rider a line is drawn (its first lamp), and behind (its last) while its light streams home. */
const AHEAD = 280;
const BEHIND = 40;
const STATE_DIM = 0;
const STATE_NEXT = 1;
const STATE_LIT = 2;
const STATE_OUT = 3;

const MARIGOLD = new Color('#FFD34D');

/** One lamp's geometry, standing on its own origin at its middle: paper (kind 1) and frame (kind 0). */
function lampGeometry(): BufferGeometry {
  const parts: { g: BufferGeometry; kind: number }[] = [];
  const R = 0.2;
  const H = 0.46;
  const body = new CylinderGeometry(R * 0.72, R * 0.72, H, 10, 4);
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const v = pos.getY(i) / (H / 2);
    const s = 1 + 0.4 * (1 - v * v);
    pos.setX(i, pos.getX(i) * s);
    pos.setZ(i, pos.getZ(i) * s);
  }
  parts.push({ g: body, kind: 1 });
  const cap = new CylinderGeometry(R * 0.4, R * 0.78, 0.1, 8);
  cap.translate(0, H / 2 + 0.05, 0);
  parts.push({ g: cap, kind: 0 });
  const foot = new CylinderGeometry(R * 0.78, R * 0.45, 0.09, 8);
  foot.translate(0, -H / 2 - 0.045, 0);
  parts.push({ g: foot, kind: 0 });
  const loop = new CylinderGeometry(0.018, 0.018, 0.12, 4);
  loop.translate(0, H / 2 + 0.16, 0);
  parts.push({ g: loop, kind: 0 });
  const tassel = new CylinderGeometry(0.045, 0.012, 0.16, 5);
  tassel.translate(0, -H / 2 - 0.17, 0);
  parts.push({ g: tassel, kind: 0 });
  let n = 0;
  let ni = 0;
  for (const p of parts) {
    n += p.g.getAttribute('position').count;
    ni += p.g.getIndex()!.count;
  }
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const K = new Float32Array(n);
  const I = new Uint16Array(ni);
  let o = 0;
  let oi = 0;
  for (const p of parts) {
    const pp = p.g.getAttribute('position');
    const nn = p.g.getAttribute('normal');
    for (let i = 0; i < pp.count; i++) {
      P.set([pp.getX(i), pp.getY(i), pp.getZ(i)], (o + i) * 3);
      N.set([nn.getX(i), nn.getY(i), nn.getZ(i)], (o + i) * 3);
      K[o + i] = p.kind;
    }
    const idx = p.g.getIndex()!;
    for (let i = 0; i < idx.count; i++) I[oi + i] = idx.getX(i) + o;
    o += pp.count;
    oi += idx.count;
    p.g.dispose();
  }
  for (let i = 0; i < P.length; i++) P[i] *= LAMP_SCALE;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3));
  g.setAttribute('normal', new BufferAttribute(N, 3));
  g.setAttribute('aKind', new BufferAttribute(K, 1));
  g.setIndex(new BufferAttribute(I, 1));
  return g;
}

/** What every lamp shader shares: where it stands, its state, the pixel floor. */
const LAMP_VERT_HEAD = /* glsl */ `
  attribute vec4 aLamp;
  attribute vec2 aState;
  uniform float uTime;
  uniform float uViewH;
  uniform float uFloorPx;
  uniform float uCalm;
  varying float vState;
  varying float vFade;
  varying float vDist;
  varying float vSeed;
  // The lamp's scale: its own size, held at least uFloorPx tall on screen, the next one breathing larger, a lit line's
  // flare (aState.y, 0 to 1) swelling them, a dark one shrunk a little.
  float lampScale(vec3 at, float state, float flare, float seed) {
    float dist = length((viewMatrix * vec4(at, 1.0)).xyz);
    float px = 2.0 * dist / (projectionMatrix[1][1] * uViewH);
    float s = max(1.0, uFloorPx * px / ${LAMP_H.toFixed(2)});
    float next = state > 0.5 && state < 1.5 ? 1.0 : 0.0;
    s *= 1.0 + next * (0.18 + (1.0 - uCalm) * 0.08 * sin(uTime * 4.2 + seed * 6.28));
    s *= 1.0 + 0.5 * flare;
    if (state > 2.5) s *= 0.85;
    // (A lamp the rider has passed goes as it nears the lens, as a spirit light does, ART.md 13: one taken beside the
    // rider, about 6 m out, is whole; at 2 m it is gone.)
    s *= smoothstep(2.0, 5.0, dist);
    // (A lamp taken goes sooner: its flare and motes say it was taken, and hung over the rider's head, one kept whole
    // read as "a yellow lamp on the rider's head", a glitch, to the fourth critic.)
    if (state > 1.5 && state < 2.5 && flare <= 0.0) s *= smoothstep(4.0, 9.0, dist);
    vDist = dist;
    return s;
  }
`;

function lampMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uSunDir: shared.uSunDir,
      uViewH: { value: 720 },
      uFloorPx: { value: LAMP_FLOOR_PX },
      uCalm: { value: 0 },
      uPaperDim: { value: new Color(PAPER_DARK) },
      uPaperLit: { value: MARIGOLD.clone() },
      uFrame: { value: new Color(LAMP_SLATE) },
      uOut: { value: new Color('#4A4A5C') },
    },
    vertexShader: /* glsl */ `
      attribute float aKind;
      varying float vKind;
      varying vec3 vN;
      ${LAMP_VERT_HEAD}
      void main() {
        vec3 at = aLamp.xyz;
        float s = lampScale(at, aState.x, aState.y, aLamp.w);
        vState = aState.x;
        vFade = aState.y;
        vSeed = aLamp.w;
        vKind = aKind;
        vN = normal;
        // (A dark line's lamps sink a hand's width as they go.)
        vec3 p = at + position * s + vec3(0.0, ${LAMP_LIFT.toFixed(2)} + (aState.x > 2.5 ? -0.12 : 0.0), 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSunDir;
      uniform float uCalm;
      uniform vec3 uPaperDim;
      uniform vec3 uPaperLit;
      uniform vec3 uFrame;
      uniform vec3 uOut;
      varying float vKind;
      varying vec3 vN;
      varying float vState;
      varying float vFade;
      varying float vDist;
      varying float vSeed;
      void main() {
        float sun = 0.65 + 0.35 * max(0.0, dot(normalize(vN), normalize(uSunDir)));
        vec3 col;
        if (vKind < 0.5) col = uFrame * sun;
        else if (vState > 2.5) col = uOut * sun;
        else if (vState > 1.5) col = uPaperLit * (1.25 + 0.6 * vFade);
        else if (vState > 0.5) col = mix(uPaperDim, uPaperLit, 0.55 + (1.0 - uCalm) * 0.25 * sin(uTime * 4.2 + vSeed * 6.28)) * 1.1;
        // (Unlit paper keeps an ember's warmth at its waist, so a still-dark lamp reads as a lamp, not a stone.)
        // (A lamp still to take glows from within at half its strength, warm on its dark frame: unlit and dark it read as a
        // hazard's hard silhouette to the third critic, and pale and unlit as "tan posts" to the second. Taken, it burns
        // full; the frame's cap and foot and its drum's shape tell it from a spirit light's flame.)
        else col = mix(uPaperDim, uPaperLit, 0.55);
        // Lit paper stands out of the fog more than the frame does: a light is seen through weather first.
        float fogK = smoothstep(uFogNear, uFogFar, vDist) * (vKind > 0.5 && vState > 0.5 && vState < 2.5 ? 0.45 : 0.85);
        gl_FragColor = vec4(mix(col, uFog, fogK), 1.0);
      }
    `,
  });
}

function haloMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: shared.uTime,
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uViewH: { value: 720 },
      uFloorPx: { value: LAMP_FLOOR_PX },
      uCalm: { value: 0 },
      uCol: { value: MARIGOLD.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      ${LAMP_VERT_HEAD}
      void main() {
        vec3 at = aLamp.xyz;
        float s = lampScale(at, aState.x, aState.y, aLamp.w);
        vState = aState.x;
        vFade = aState.y;
        vSeed = aLamp.w;
        vUv = uv;
        // A quad facing the lens, about two lamps across; over the next lamp to take, drawn out into a soft column of light
        // four times as tall, standing on it, so where to ride shows from far off.
        vec2 q = position.xy;
        if (aState.x > 0.5 && aState.x < 1.5) q = vec2(q.x * 0.8, q.y * 4.0 + 1.5);
        vec4 v = viewMatrix * vec4(at + vec3(0.0, ${LAMP_LIFT.toFixed(2)}, 0.0), 1.0);
        v.xy += q * 1.7 * s;
        gl_Position = projectionMatrix * v;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uCalm;
      uniform vec3 uCol;
      varying vec2 vUv;
      varying float vState;
      varying float vFade;
      varying float vDist;
      varying float vSeed;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float k = vState > 2.5 ? 0.0 : vState > 1.5 ? 0.85 + 0.9 * vFade : vState > 0.5 ? 0.55 + (1.0 - uCalm) * 0.2 * sin(uTime * 4.2 + vSeed * 6.28) : 0.34;
        float a = k * pow(max(0.0, 1.0 - r), 2.2) * (1.0 - smoothstep(uFogNear, uFogFar, vDist) * 0.6);
        gl_FragColor = vec4(uCol * a, a);
      }
    `,
  });
}

/** The line the world draws now: the one ahead (its first lamp within AHEAD), or the one just ridden (its last lamp
 *  within BEHIND) while its result plays. */
function shownLine(sim: Sim, z: number): LampLine | null {
  const m = sim.mx;
  if (!m || m.lines.length === 0) return null;
  const at = m.lines[m.lineAt];
  const prev = m.lineAt > 0 ? m.lines[m.lineAt - 1] : null;
  if (prev && z < prev.lamps[prev.lamps.length - 1].z + BEHIND && (!at || at.lamps[0].z - z > AHEAD * 0.5)) return prev;
  if (at && at.lamps[0].z - z < AHEAD && z < at.lamps[at.lamps.length - 1].z + BEHIND) return at;
  return null;
}

export class LamplitLine {
  readonly root = new Object3D();
  private readonly lamps: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly lampAttr: InstancedBufferAttribute;
  private readonly stateAttr: InstancedBufferAttribute;
  private low = false;
  /** The line drawn last frame (its index, -1 none), and how its ending plays: the flare of a lit one (seconds since),
   *  the snuff of a dark one. */
  private drawn = -1;
  private litLine = -1;
  private litT = 0;
  private outLine = -1;
  /** The line drawn now (for a lamp's flare where it hangs). */
  private shown: LampLine | null = null;
  /** The line whose light has streamed to the rider (its index), so it streams once. */
  private streamed = -1;
  private readonly at = new Vector3();
  private readonly to = new Vector3();
  /** The sled's velocity (m/s), the motes' carrier, as every other caller hands it (particles.ts sparkle, line). (Round 11,
   *  DECISIONS 444: it was handed a sixtieth of it, so the line's and the gift's motes hung behind the rider: qa, section 4.) */
  private readonly car = new Vector3();
  /** Frames drawn: the first two draw nothing but stand in the scene, so their programs are made with the title's. */
  private primed = 0;

  constructor(private readonly particles: Particles | null) {
    const geo = lampGeometry();
    const n = 5;
    const lamp = new Float32Array(n * 4);
    const state = new Float32Array(n * 2);
    this.lampAttr = new InstancedBufferAttribute(lamp, 4).setUsage(DynamicDrawUsage);
    this.stateAttr = new InstancedBufferAttribute(state, 2).setUsage(DynamicDrawUsage);
    geo.setAttribute('aLamp', this.lampAttr);
    geo.setAttribute('aState', this.stateAttr);
    this.lamps = new InstancedMesh(geo, lampMaterial(), n);
    const quad = new PlaneGeometry(1, 1);
    quad.setAttribute('aLamp', this.lampAttr);
    quad.setAttribute('aState', this.stateAttr);
    this.halos = new InstancedMesh(quad, haloMaterial(), n);
    // (Placed by their attributes, not their matrices: the meshes stay at the origin and are never culled by a stale
    // bounding sphere.)
    for (const m of [this.lamps, this.halos]) {
      m.frustumCulled = false;
      m.count = 0;
    }
    this.halos.renderOrder = 8;
    this.root.add(this.lamps, this.halos);
  }

  setLow(on: boolean): void {
    this.low = on;
  }

  /** The beats of the frame: a line lit flares and streams its light to the rider; a dark one snuffs. */
  beats(list: readonly Beat[], s: Snap): void {
    for (const b of list) {
      // Round 11: a ghost's gift. Beside the world's thread of the ghost's own light (world.ts stealFx), an arc of
      // marigold from the ghost's side into the rider: the light is the lantern's once it is yours. (A fourth critic
      // missed the gift in its mint motes alone.)
      if (b.type === 'steal' && b.gift && this.particles) {
        this.car.set(s.vx, s.vy, -s.vz)
        const dx = Math.max(-3, Math.min(3, b.ghost.dx || 1.2));
        this.particles.line(this.at.set(s.x + dx, s.y + 1.4, -(s.z - 1)), this.to.set(s.x, s.y + 0.9, -s.z), MARIGOLD, this.low ? 8 : 18, this.car, 1.6);
        this.particles.sparkle(this.to, MARIGOLD, this.low ? 6 : 14, 1.8, 0.5, 0.2, this.car, 0.5);
        continue;
      }
      if (b.type !== 'lamplit') continue;
      if (b.phase === 'lit') {
        this.litLine = b.line;
        this.litT = 0;
      } else if (b.phase === 'out' && b.n > 0) this.outLine = b.line;
      else if (b.phase === 'lamp' && this.particles && this.drawn === b.line && this.shown) {
        // (A lamp taken flares where it hangs and throws a few motes of its light round the rider.)
        this.car.set(s.vx, s.vy, -s.vz)
        const lp = this.shown.lamps[Math.max(0, Math.min(this.shown.lamps.length - 1, b.n - 1))];
        this.particles.sparkle(this.at.set(lp.x, lp.y + LAMP_LIFT, -lp.z), MARIGOLD, this.low ? 8 : 18, 2.4, 0.5, 0.22, this.car, 0.5);
        this.particles.sparkle(this.to.set(s.x, s.y + 0.9, -s.z), MARIGOLD, this.low ? 4 : 9, 1.4, 0.4, 0.16, this.car, 0.4);
      }
    }
  }

  /** Each frame: the line near the rider as the sim has it. */
  update(dt: number, mode: string, s: Snap, sim: Sim | null, camera: PerspectiveCamera, viewH: number, reduced: boolean): void {
    const line = mode === 'run' && sim ? shownLine(sim, s.z) : null;
    const prime = this.primed < 2;
    this.primed++;
    // (Out of the scene's lists while no line is near: no draw, and no program set, on any tier.)
    this.root.visible = prime || line !== null;
    this.halos.visible = prime || !this.low;
    this.shown = line;
    if (!line) {
      this.lamps.count = 0;
      this.halos.count = 0;
      this.drawn = -1;
      return;
    }
    void camera;
    const m = sim!.mx!;
    if (this.drawn !== line.index) {
      this.drawn = line.index;
      if (this.litLine !== line.index) this.litT = 0;
    }
    const current = m.lines[m.lineAt] === line;
    const lit = this.litLine === line.index;
    if (lit) this.litT += dt;
    const flare = lit ? Math.max(0, 1 - this.litT / 0.9) : 0;
    // (Once lit, the lamps' light goes to the lantern: they fade out over a second and a half after the flare.)
    const gone = lit && this.litT > 1.6;
    for (const mat of [this.lamps.material as ShaderMaterial, this.halos.material as ShaderMaterial]) {
      mat.uniforms.uViewH.value = viewH;
      mat.uniforms.uCalm.value = reduced ? 1 : 0;
    }
    const L = this.lampAttr.array as Float32Array;
    const S = this.stateAttr.array as Float32Array;
    for (let k = 0; k < line.lamps.length; k++) {
      const p = line.lamps[k];
      L[k * 4] = p.x;
      L[k * 4 + 1] = p.y;
      L[k * 4 + 2] = -p.z;
      L[k * 4 + 3] = (k * 0.37 + line.index * 0.11) % 1;
      let st = STATE_DIM;
      if (lit) st = STATE_LIT;
      else if (!current || m.lampAt < 0 || this.outLine === line.index) st = m.lampAt < 0 || this.outLine === line.index ? STATE_OUT : STATE_DIM;
      else if (k < m.lampAt) st = STATE_LIT;
      else if (k === m.lampAt) st = STATE_NEXT;
      S[k * 2] = st;
      S[k * 2 + 1] = flare;
    }
    // A line lit: the light of its five streams to the rider, once, as the flare starts.
    if (lit && this.streamed !== line.index && this.particles) {
      this.streamed = line.index;
      this.car.set(s.vx, s.vy, -s.vz)
      this.to.set(s.x, s.y + 0.9, -s.z);
      for (const p of line.lamps) this.particles.line(this.at.set(p.x, p.y + LAMP_LIFT, -p.z), this.to, MARIGOLD, this.low ? 5 : 12, this.car, 1.5);
    }
    this.lampAttr.needsUpdate = true;
    this.stateAttr.needsUpdate = true;
    const n = gone ? 0 : line.lamps.length;
    this.lamps.count = n;
    this.halos.count = this.low ? 0 : n;
  }
}
