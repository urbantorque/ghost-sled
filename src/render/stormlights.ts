import { AdditiveBlending, BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial } from 'three';
import type { Course } from '../sim/course';
import { merge, part } from './flora';
import { groundOf } from './ground';
import { shared } from './materials';
import { spotAt } from './stagedress';

// DECISIONS 525: in a blizzard the next two pairs of lamps down the course are always lit. A pair stands every STEP
// metres at the run's edges (where the stages' own dressing may stand; along a big wall's rim, a bridge's rail); as a
// rider comes on, the two pairs ahead burn through the white, and the ones after them stand dark until it is their turn,
// so the way down is always read two lights ahead. Nothing here is a collider, and nothing of it is drawn, or moves, in
// any other weather. One instanced draw (its lamps), and one of halos on Medium and up.
//
// (Pale amber, never marigold: marigold is what you take. ART.md 1.)

const STEP = 58;
const LIT = 2;
/** Pairs held in the draw: the one going by, the two lit, two dark ones after. */
const PAIRS = 5;
const POLE = 5.2;
const PAST = 6;
/** A lit head keeps this much of the frame's height (CSS px), so the second pair reads from 110 m off on a phone. */
const FLOOR_PX = 7;
const AMBER = new Color('#FFC98A');

export interface LampPair {
  z: number;
  at: { x: number; y: number }[];
}

/** Every pair a course has, top to bottom. Pure, so a test can walk it. */
export function lampPairs(c: Course): LampPair[] {
  const ground = groundOf(c);
  const out: LampPair[] = [];
  for (let z = 110; z < c.finishZ - 20; z += STEP) {
    const at: { x: number; y: number }[] = [];
    for (const side of [-1, 1] as const) {
      const p = spotAt(c, z, side, 1.6, ground);
      if (p) at.push({ x: p.x, y: p.y });
      else if (c.biome === 'gablefall') {
        // An open square, or a gap in the row: on the ground at the street's side, where it is level with the street.
        const x = c.centerX(z) + side * 5.6;
        const y = c.ground(x, z);
        if (Math.abs(y - c.ground(c.centerX(z), z)) < 1.2) at.push({ x, y });
      }
      else if (c.biome !== 'gullhaven' && c.biome !== 'oldrun') {
        // A big wall's rim, or the rail of a bridge and the foot of a ravine's wall.
        const pipe = (c.pipeK?.(z) ?? 0) > 0;
        const x = c.centerX(z) + side * (c.halfWidth(z) + (pipe ? c.edgeLimit(z) + 1.4 : 0.25));
        at.push({ x, y: pipe ? ground(x, z) : c.ground(c.centerX(z) + side * c.halfWidth(z), z) });
      }
    }
    if (at.length) out.push({ z, at });
  }
  return out;
}

function lampGeometry(): BufferGeometry {
  const pole = new Color('#5A5468');
  const cap = new Color('#3E3850');
  const glass = new Color('#FFFFFF');
  const g = merge([
    part(new CylinderGeometry(0.07, 0.1, POLE, 5), pole, { pos: [0, POLE / 2 - 0.3, 0] }),
    part(new BoxGeometry(0.62, 0.1, 0.62), cap, { pos: [0, POLE - 0.36, 0] }),
    part(new BoxGeometry(0.5, 0.72, 0.5), glass, { pos: [0, POLE, 0] }),
    part(new ConeGeometry(0.56, 0.42, 4), cap, { pos: [0, POLE + 0.56, 0], rot: [0, Math.PI / 4, 0] }),
  ]);
  return g;
}

const HEAD = /* glsl */ `
  attribute vec4 aLamp;
  uniform float uViewH;
  uniform float uPole;
  varying float vLit;
  varying float vDist;
  float grow(vec3 head) {
    vDist = length((viewMatrix * vec4(head, 1.0)).xyz);
    float px = 2.0 * vDist / (projectionMatrix[1][1] * uViewH);
    return max(1.0, ${FLOOR_PX.toFixed(1)} * px / 0.72);
  }
`;

export class StormLights {
  readonly root = new Object3D();
  private readonly lamps: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly attr: InstancedBufferAttribute;
  private pairs: LampPair[] = [];
  private readonly k = new Map<number, number>();
  private from = 0;
  private low = false;
  private course: Course | null = null;

  constructor() {
    this.root.name = 'storm-lights';
    const n = PAIRS * 2;
    this.attr = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.attr.setUsage(DynamicDrawUsage);
    const view = { uViewH: { value: 720 }, uPole: { value: POLE } };
    const g = lampGeometry();
    g.setAttribute('aLamp', this.attr);
    this.lamps = new InstancedMesh(
      g,
      new ShaderMaterial({
        uniforms: { ...view, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uAmber: { value: AMBER } },
        vertexShader: /* glsl */ `
          attribute vec3 color;
          varying vec3 vCol;
          varying float vGlass;
          ${HEAD}
          void main() {
            vec3 head = aLamp.xyz + vec3(0.0, uPole, 0.0);
            float s = grow(head);
            vLit = aLamp.w;
            vCol = color;
            vGlass = step(0.98, min(color.r, min(color.g, color.b)));
            // (The head keeps its size on screen; the pole keeps its own.)
            vec3 p = position;
            if (p.y > uPole - 0.45) p = vec3(p.x * s, uPole + (p.y - uPole) * s, p.z * s);
            gl_Position = projectionMatrix * viewMatrix * vec4(aLamp.xyz + p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uFog;
          uniform float uFogNear;
          uniform float uFogFar;
          uniform vec3 uAmber;
          varying vec3 vCol;
          varying float vGlass;
          varying float vLit;
          varying float vDist;
          void main() {
            float f = smoothstep(uFogNear, uFogFar, vDist) * 0.8;
            vec3 dark = mix(vCol * mix(1.0, 0.32, vGlass), uFog, f);
            vec3 col = mix(dark, mix(uAmber * 1.7, uFog, f * 0.12), vGlass * vLit);
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
      n,
    );
    const q = new PlaneGeometry(1, 1);
    q.setAttribute('aLamp', this.attr);
    this.halos = new InstancedMesh(
      q,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...view, uAmber: { value: AMBER } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          ${HEAD}
          void main() {
            vec3 head = aLamp.xyz + vec3(0.0, uPole, 0.0);
            float s = grow(head);
            vLit = aLamp.w;
            vUv = uv;
            vec4 v = viewMatrix * vec4(head, 1.0);
            // (Toward the lens by its own half depth, or the lamp's own glass cuts the halo.)
            v.z += 0.5 * s;
            v.xy += position.xy * (5.4 * s);
            gl_Position = projectionMatrix * v;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uAmber;
          varying vec2 vUv;
          varying float vLit;
          varying float vDist;
          void main() {
            float r = length(vUv - 0.5) * 2.0;
            float a = vLit * pow(max(0.0, 1.0 - r), 2.6) * 0.6 * smoothstep(2.0, 9.0, vDist);
            gl_FragColor = vec4(uAmber * a, a);
          }
        `,
      }),
      n,
    );
    for (const m of [this.lamps, this.halos]) {
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = false;
      this.root.add(m);
    }
  }

  setCourse(c: Course): void {
    this.course = c;
    this.pairs = [];
    this.from = 0;
    this.k.clear();
  }

  setDetail(tier: string): void {
    this.low = tier === 'low';
  }

  /** `on`: a blizzard, on a run. `viewH` the picture's height (CSS px). */
  update(dt: number, z: number, on: boolean, viewH: number): void {
    if (!on || !this.course) {
      this.lamps.count = this.halos.count = 0;
      return;
    }
    // (Laid on the first frame of the first storm: under a millisecond, and never in clear weather.)
    if (!this.pairs.length) this.pairs = lampPairs(this.course);
    const p = this.pairs;
    if (this.from > 0 && p[Math.min(this.from, p.length) - 1].z - PAST > z) this.from = 0;
    while (this.from < p.length && p[this.from].z < z - PAST) this.k.delete(this.from++);
    let n = 0;
    let ahead = 0;
    for (let i = this.from; i < Math.min(p.length, this.from + PAIRS); i++) {
      const lit = p[i].z > z - PAST && ahead < LIT;
      if (p[i].z > z) ahead++;
      const was = this.k.get(i) ?? (lit ? 1 : 0);
      const k = was + ((lit ? 1 : 0) - was) * Math.min(1, dt * 7);
      this.k.set(i, k);
      for (const a of p[i].at) this.attr.setXYZW(n++, a.x, a.y, -p[i].z, k);
    }
    this.attr.needsUpdate = true;
    this.lamps.count = n;
    this.halos.count = this.low ? 0 : n;
    (this.lamps.material as ShaderMaterial).uniforms.uViewH.value = viewH;
    (this.halos.material as ShaderMaterial).uniforms.uViewH.value = viewH;
  }

  dispose(): void {
    for (const m of [this.lamps, this.halos]) {
      m.geometry.dispose();
      (m.material as ShaderMaterial).dispose();
      m.dispose();
    }
  }
}
