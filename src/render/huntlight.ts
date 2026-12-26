import { BufferAttribute, BufferGeometry, Color, Mesh, NormalBlending, Object3D, ShaderMaterial, Sphere, Vector3 } from 'three';

// The hunter's light (DECISIONS 533). A chase camera cannot show who is behind you: they ride level with the lens or past
// it, so a leader saw another rider 2% of the time and rode the end of a race alone. (Standing the lens back was tried: the
// leader still saw them 2% of the time, and was drawn a third smaller.) So the rider on your tail throws a light. It comes
// past you over the snow from where they really are, on the side they are on, longer and stronger as they close.

/** How far behind (m) a rider's light first shows, and how near it is at its strongest. */
export const HUNT_FROM = 20;
export const HUNT_FULL = 5;
/** Rows along the light, and points across it. */
const ROWS = 14;
const COLS = 5;
/** Its near end, from the rider (m), its reach past you at its strongest, and half its width at each end. */
const NEAR = 0.8;
const PAST = 13;
const WIDE0 = 0.5;
const WIDE1 = 2.9;

/** How strong the light is, 0 to 1, for a rider `gap` metres behind (under 0: past you). */
export function huntGlow(gap: number): number {
  if (gap > HUNT_FROM || gap < -1.5) return 0;
  const k = Math.min(1, (HUNT_FROM - gap) / (HUNT_FROM - HUNT_FULL));
  const past = gap < 0 ? 1 + gap / 1.5 : 1;
  return k * k * (3 - 2 * k) * past;
}

export class HuntLight {
  readonly root = new Object3D();
  /** How strong it is drawn now (0 to 1), for the labs. */
  k = 0;
  private t = 0;
  private readonly at = new Vector3();
  private readonly pos = new Float32Array(ROWS * COLS * 3);
  private readonly geo = new BufferGeometry();
  private readonly mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    blending: NormalBlending,
    uniforms: { uColor: { value: new Color('#FF4F6D') }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 aP;
      varying vec2 vP;
      void main() { vP = aP; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 vP;
      void main() {
        // vP.x across (-1 to 1), vP.y along (0 at the rider, 1 at its far end).
        float side = 1.0 - smoothstep(0.35, 1.0, abs(vP.x));
        float core = 1.0 - smoothstep(0.0, 0.5, abs(vP.x));
        float far = 1.0 - smoothstep(0.45, 1.0, vP.y);
        vec3 col = mix(uColor, vec3(1.0, 0.86, 0.72), core * 0.35);
        gl_FragColor = vec4(col, side * far * (0.55 + 0.45 * core) * uAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
  private readonly mesh: Mesh;

  constructor(private course: { ground(x: number, z: number): number }) {
    const p = new Float32Array(ROWS * COLS * 2);
    const index: number[] = [];
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < COLS; j++) {
        const v = i * COLS + j;
        p[v * 2] = (j / (COLS - 1)) * 2 - 1;
        p[v * 2 + 1] = i / (ROWS - 1);
        if (i < ROWS - 1 && j < COLS - 1) index.push(v, v + 1, v + COLS, v + 1, v + COLS + 1, v + COLS);
      }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3));
    this.geo.setAttribute('aP', new BufferAttribute(p, 2));
    this.geo.setIndex(index);
    // (Laid in the world, and never far from the lens: it is not culled.)
    this.geo.boundingSphere = new Sphere(new Vector3(), 1e6);
    this.mat.side = 2;
    this.mesh = new Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.root.add(this.mesh);
  }

  setCourse(c: { ground(x: number, z: number): number }): void {
    this.course = c;
    this.k = 0;
    this.mesh.visible = false;
  }

  /** `by`: the rider on your tail (sim coordinates), or null; `you` likewise; `still`: reduced motion, no beat. */
  update(by: { x: number; z: number } | null, you: { x: number; z: number; vx: number; vz: number }, dt: number, still: boolean): void {
    const want = by ? huntGlow(you.z - by.z) : 0;
    this.k += (want - this.k) * (1 - Math.exp(-dt * (want > this.k ? 5 : 3)));
    if (by) this.at.set(by.x, 0, by.z);
    this.mesh.visible = this.k > 0.02;
    if (!this.mesh.visible) return;
    // It beats as they close, from once a second to nearly three times.
    this.t += dt * (1 + 1.8 * this.k);
    const beat = still ? 1 : 0.82 + 0.18 * Math.sin(this.t * Math.PI * 2);
    this.mat.uniforms.uAlpha.value = 0.78 * this.k * beat;
    // From the rider toward where you will be in a moment, so it lies on the snow you are looking at.
    const v = Math.max(1, Math.hypot(you.vx, you.vz));
    const tx = you.x + (you.vx / v) * 7 - this.at.x;
    const tz = you.z + (you.vz / v) * 7 - this.at.z;
    const l = Math.max(1, Math.hypot(tx, tz));
    const fx = tx / l;
    const fz = tz / l;
    const reach = Math.max(4, l - 7 + PAST * (0.45 + 0.55 * this.k));
    for (let i = 0; i < ROWS; i++) {
      const u = i / (ROWS - 1);
      const d = NEAR + reach * u;
      const w = WIDE0 + (WIDE1 - WIDE0) * u;
      for (let j = 0; j < COLS; j++) {
        const a = ((j / (COLS - 1)) * 2 - 1) * w;
        const x = this.at.x + fx * d - fz * a;
        const z = this.at.z + fz * d + fx * a;
        const o = (i * COLS + j) * 3;
        this.pos[o] = x;
        this.pos[o + 1] = this.course.ground(x, z) + 0.07;
        this.pos[o + 2] = -z;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
