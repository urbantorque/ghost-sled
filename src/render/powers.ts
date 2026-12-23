import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, type Scene, ShaderMaterial, Vector3 } from 'three';
import { POWER, WAVE } from '../sim/core';
import type { Course } from '../sim/course';
import { draftsOn } from '../sim/rivals';
import type { Sim } from '../sim/sim';
import { makeToonMaterial } from './materials';
import type { Particles } from './particles';

// The core ride's power-ups as the world shows them (22 December 2026, DECISIONS 504; sim/core.ts POWER). Each is a thing
// you can see working from the chase camera: paper wings that open in the air, a snowball that grows ahead of the sled, a
// wave of snow breaking behind it, a line of light to the ghost it has hooked, and light off the runners on a wall. Built
// once, hidden until held; three draws at most, no shadow, no light. Nothing here is read by the sim.

const SNOW = new Color('#F4F8FF');
const SHADE = new Color('#B9CBEE');
const PAPER = new Color('#FFF4DC');
const RIB = new Color('#FF8A5C');
const ROPE = new Color('#4DA6FF');
const GOLD = new Color('#FFD34D');
const PUFFS = 22;

function paint(g: BufferGeometry, at: (x: number, y: number, z: number, i: number) => Color): BufferGeometry {
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) at(p.getX(i), p.getY(i), p.getZ(i), i).toArray(c, i * 3);
  g.setAttribute('color', new BufferAttribute(c, 3));
  return g;
}

/** A lump of snow: an icosphere pushed in and out, its underside in shade. */
function lump(r: number, detail: number): BufferGeometry {
  const g = new IcosahedronGeometry(r, detail);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 1 + 0.07 * Math.sin(x * 7.1 + z * 3.3) * Math.cos(y * 6.3 + x * 2.1);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return paint(g, (_x, y, z) => new Color().lerpColors(SHADE, SNOW, Math.min(1, Math.max(0, 0.55 + y / r + 0.15 * Math.sin(z * 9)))));
}

/** One folded paper wing, out to +x: four ribs and a scalloped trailing edge. */
function wing(side: 1 | -1): BufferGeometry {
  const lead: [number, number, number][] = [[0.15, 0, -0.35], [0.9, 0.24, -0.62], [1.7, 0.34, -0.42], [2.35, 0.2, 0.1]];
  const trail: [number, number, number][] = [[0.12, -0.02, 0.55], [0.85, 0.12, 0.72], [1.5, 0.2, 0.62], [2.35, 0.2, 0.1]];
  const v: number[] = [];
  const tint: Color[] = [];
  for (let i = 0; i < 3; i++) {
    const a = lead[i];
    const b = lead[i + 1];
    const c = trail[i];
    const d = trail[i + 1];
    for (const [t, col] of [[a, RIB], [b, PAPER], [c, PAPER], [b, PAPER], [d, PAPER], [c, PAPER]] as [number[], Color][]) {
      v.push(t[0] * side, t[1], t[2]);
      tint.push(col);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return paint(g, (_x, _y, _z, i) => tint[i]);
}

/** The grip a big wall has left (sim/pipes.ts): a ring round the rider that runs out, white, then the rider's own red. */
function gripRing(): Mesh<PlaneGeometry, ShaderMaterial> {
  const mat = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uGrip: { value: 1 }, uShow: { value: 0 }, uLow: { value: new Color('#FF4B2E') }, uInk: { value: new Color('#101B4D') } },
    vertexShader: `varying vec2 vP; uniform float uShow;
      void main() { vP = position.xy * 2.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * 3.3 * (0.8 + 0.2 * uShow); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vP; uniform float uGrip; uniform float uShow; uniform vec3 uLow; uniform vec3 uInk;
      void main() {
        float r = length(vP); float w = fwidth(r) * 1.2;
        float a = atan(vP.x, vP.y) / 6.2831853; a = a < 0.0 ? a + 1.0 : a;
        float track = smoothstep(0.84, 0.84 + w, r) * (1.0 - smoothstep(0.97 - w, 0.97, r));
        float fill = smoothstep(0.87, 0.87 + w, r) * (1.0 - smoothstep(0.945 - w, 0.945, r)) * step(a, uGrip);
        vec3 col = mix(uInk, mix(uLow, vec3(1.0), smoothstep(0.26, 0.34, uGrip)), fill);
        float o = max(track * 0.42, fill) * uShow;
        if (o < 0.01) discard;
        gl_FragColor = vec4(col, o);
      }`,
  });
  const m = new Mesh(new PlaneGeometry(1, 1), mat);
  m.frustumCulled = false;
  m.renderOrder = 60;
  m.visible = false;
  return m;
}

export class Powers {
  private readonly ring = gripRing();
  private ringK = 0;
  private readonly root = new Group();
  private readonly wings = new Group();
  private readonly left: Mesh;
  private readonly right: Mesh;
  private readonly ball: Mesh;
  private readonly wave: InstancedMesh;
  private open = 0;
  private size = 0;
  private roll = 0;
  private swell = 0;
  private t = 0;
  private puffT = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly car = new Vector3();
  private readonly axis = new Vector3(1, 0, 0);

  constructor(scene: Scene, private course: Course, private readonly particles: Particles) {
    const snow = makeToonMaterial({ coolShade: 0.5, rim: 0.5, nearFade: [0.3, 0.8] });
    const paper = makeToonMaterial({ coolShade: 0.25, rim: 0.6, doubleSided: true, emissive: new Color('#FFD9A0'), emissiveStrength: 0.18, nearFade: [0.3, 0.8] });
    this.left = new Mesh(wing(-1), paper);
    this.right = new Mesh(wing(1), paper);
    this.wings.add(this.left, this.right);
    this.ball = new Mesh(lump(1, 3), snow);
    this.wave = new InstancedMesh(lump(1, 1), snow, PUFFS);
    this.wave.frustumCulled = false;
    this.root.add(this.wings, this.ball, this.wave, this.ring);
    this.wings.visible = this.ball.visible = this.wave.visible = false;
    scene.add(this.root);
  }

  setCourse(c: Course): void {
    this.course = c;
  }

  /** Once a frame. `sim` null: no run, everything away. */
  update(dt: number, sim: Sim | null, s: { x: number; y: number; z: number; vx: number; vz: number; heading: number; speed: number; grounded: boolean }, ghosts: ReadonlyMap<number, { x: number; y: number; z: number; done?: boolean; finished?: boolean } | null>, calm: boolean, low: boolean): void {
    this.t += dt;
    const ease = (k: number): number => 1 - Math.exp(-dt * k);
    const up = sim !== null && sim.c && sim.s.tumble === 0;
    this.car.set(s.vx, 0, -s.vz);

    // The grip ring: there while a wall is ridden, and for a moment after it is all gone.
    const wall = up && sim!.onBig;
    this.ringK += ((wall ? 1 : 0) - this.ringK) * ease(wall ? 14 : 9);
    this.ring.visible = this.ringK > 0.02;
    if (this.ring.visible) {
      const low = wall && sim!.grip < 0.3 && !calm ? 0.08 : 0;
      this.ring.position.set(s.x + Math.sin(this.t * 61) * low, s.y + 0.85 + Math.sin(this.t * 47) * low, -s.z);
      this.ring.material.uniforms.uShow.value = this.ringK;
      if (wall) this.ring.material.uniforms.uGrip.value = sim!.grip;
    }

    // The wings: folded away on the snow, open in the air, a slow beat while they carry.
    const fly = up && sim!.power(POWER.wings) && !s.grounded;
    this.open += ((fly ? 1 : 0) - this.open) * ease(fly ? 9 : 14);
    this.wings.visible = this.open > 0.03;
    if (this.wings.visible) {
      const beat = calm ? 0 : Math.sin(this.t * 5) * 0.08;
      this.wings.position.set(s.x, s.y + 0.95, -s.z);
      this.wings.rotation.set(0, -s.heading, 0);
      this.wings.scale.setScalar(0.35 + 0.75 * this.open);
      this.right.rotation.z = (1 - this.open) * 1.3 + beat;
      this.left.rotation.z = -this.right.rotation.z;
    }

    // The snowball: ahead of the sled, as big as it has grown, rolling at the sled's speed.
    const ball = up && sim!.power(POWER.ball) ? 0.22 + 0.72 * sim!.ball : 0;
    this.size += (ball - this.size) * ease(ball > this.size ? 6 : 20);
    this.ball.visible = this.size > 0.05;
    if (this.ball.visible) {
      const ahead = 1.35 + this.size;
      const x = s.x + Math.sin(s.heading) * ahead;
      const z = s.z + Math.cos(s.heading) * ahead;
      const gy = s.grounded ? this.course.ground(x, z) : s.y;
      this.roll -= (s.speed * dt) / Math.max(0.25, this.size);
      this.ball.position.set(x, gy + this.size * 0.86, -z);
      this.ball.quaternion.setFromAxisAngle(this.axis, this.roll);
      this.ball.scale.setScalar(this.size);
    }

    // The avalanche: lumps of snow tumbling over one another behind and beside the sled, never between it and the lens.
    const wave = up ? Math.min(1, sim!.wave / 45) * Math.min(1, (WAVE.ticks - sim!.wave) / 20 + 0.2) : 0;
    this.swell += (wave - this.swell) * ease(5);
    this.wave.visible = this.swell > 0.03;
    if (this.wave.visible) {
      const n = low ? Math.floor(PUFFS * 0.6) : PUFFS;
      this.wave.count = n;
      for (let i = 0; i < n; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const k = Math.floor(i / 2) / (n / 2);
        const ph = calm ? i : this.t * (4 + (i % 5)) + i * 1.7;
        const off = side * (2.1 + 5.2 * k + 0.35 * Math.sin(ph));
        const back = 0.6 - 4.2 * (1 - k) * 0.5 - 1.2 * Math.cos(ph * 0.7);
        const x = s.x + off * Math.cos(s.heading) + back * Math.sin(s.heading);
        const z = s.z - off * Math.sin(s.heading) + back * Math.cos(s.heading);
        const r = (0.55 + 0.6 * k + 0.22 * Math.sin(ph * 1.3)) * this.swell;
        this.v.set(x, this.course.ground(x, z) + r * 0.45 + Math.max(0, Math.sin(ph)) * 0.35, -z);
        this.q.setFromAxisAngle(this.axis, -ph);
        this.wave.setMatrixAt(i, this.m.compose(this.v, this.q, this.s.setScalar(r)));
      }
      this.wave.instanceMatrix.needsUpdate = true;
    }

    // Motes, on a slower clock: the grapple's line, and the light a wall stores coming off the runners.
    this.puffT += dt;
    if (!up || this.puffT < (low ? 0.1 : 0.05)) return;
    this.puffT = 0;
    if (sim!.power(POWER.hook) && sim!.s.drafting) {
      let best: { x: number; y: number; z: number } | null = null;
      for (const p of ghosts.values()) {
        if (!p || p.done || p.finished) continue;
        if (draftsOn(s, p, true) && (!best || p.z < best.z)) best = p;
      }
      if (best) this.particles.line(this.a.set(s.x, s.y + 0.8, -s.z), this.b.set(best.x, best.y + 0.8, -best.z), ROPE, low ? 8 : 18, this.car, 1.7);
    }
    if (sim!.wallSide !== 0) this.particles.sparkle(this.a.set(s.x, s.y + 0.1, -s.z), GOLD, Math.round((low ? 2 : 4) * (0.5 + 2 * sim!.wallStore)), 1.6 + 2 * sim!.wallStore, 0.45, 0.2, this.car, 0.5);
  }

  /** A wall left with its speed: a ring of its light, wide for a launch. */
  paid(x: number, y: number, z: number, store: number, launch: boolean, low: boolean): void {
    this.particles.ring(this.a.set(x, y + 0.3, -z), GOLD, (low ? 14 : 30) * (launch ? 1.5 : 1), (launch ? 5 : 3.2) + 2 * store, this.car, 3, 1.6, 0.6, 0.24);
    if (launch) this.particles.burst(this.b.set(x, y + 0.2, -z), 1.2 + store, low ? 14 : 34, this.car);
  }
}
