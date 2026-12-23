import { CanvasTexture, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, type Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { CATCH, CAUGHT, POWER } from '../sim/core';
import type { GhostPose } from '../game/ghosts';

// The power-ups the ghosts carry (22 December 2026, sim/core.ts CAUGHT): a lantern-gold medal over each carrier with its
// power's sign on it, a ring that fills while you ride in its trail, and the medal's flight to your lantern when you have
// it. One draw for all of them; it is never smaller than FLOOR_PX, so who has what reads from a long way back.

const SLOTS = 12;
const CELL = 128;
/** Half its height (m) and the least it is on screen (px, half); how far off it shows (m), and over the ghost's head (m). */
const HALF = 0.62;
const FLOOR_PX = 15;
/** The most it is (half, of the frame's height): right behind its carrier it covered a third of the road ahead. */
const MOST = 0.058;
/** They come up over these metres before the first can be caught (core.ts CATCH.from): none hangs over the start. */
const RISE_M = 50;
const FAR = 230;
const UP = 2.95;
const FLY_S = 0.42;

/** The three signs, bold enough for a medal 30 px across, white on clear in a 64 square: a breaking wave of snow, a pair
 *  of spread wings, and an arrow running up a wall. */
export function drawSign(g: CanvasRenderingContext2D, id: number, size: number): void {
  g.save();
  g.scale(size / 64, size / 64);
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  if (id === POWER.wave) {
    g.beginPath();
    g.moveTo(4, 53);
    g.bezierCurveTo(8, 26, 24, 9, 44, 11);
    g.bezierCurveTo(56, 12, 62, 22, 59, 32);
    g.bezierCurveTo(54, 24, 45, 23, 41, 30);
    g.bezierCurveTo(37, 39, 46, 48, 60, 53);
    g.closePath();
    g.fill();
  } else if (id === POWER.wings) {
    for (const side of [-1, 1]) {
      g.save();
      g.translate(32, 0);
      g.scale(side, 1);
      g.beginPath();
      // (Spread level, with three feathers: drooping from the middle, the pair read as two eyes.)
      g.moveTo(0, 25);
      g.bezierCurveTo(6, 17, 18, 13, 32, 15);
      g.bezierCurveTo(32, 21, 30, 25, 26, 27);
      g.bezierCurveTo(27, 31, 24, 35, 19, 36);
      g.bezierCurveTo(19, 41, 14, 44, 9, 43);
      g.bezierCurveTo(7, 47, 4, 50, 0, 51);
      g.closePath();
      g.fill();
      g.restore();
    }
  } else {
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(7, 53);
    g.lineTo(24, 53);
    g.bezierCurveTo(42, 53, 48, 42, 48, 26);
    g.stroke();
    g.beginPath();
    g.moveTo(48, 5);
    g.lineTo(62, 28);
    g.lineTo(34, 28);
    g.closePath();
    g.fill();
  }
  g.restore();
}

function atlas(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = CELL * CAUGHT.length;
  cv.height = CELL;
  const g = cv.getContext('2d');
  if (!g) return null;
  CAUGHT.forEach((id, i) => {
    g.save();
    g.translate(i * CELL, 0);
    drawSign(g, id, CELL);
    g.restore();
  });
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class CarriedMedals {
  private readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly at = new InstancedBufferAttribute(new Float32Array(SLOTS * 3), 3);
  /** The sign (0 to 2), the ring's fill, how much of it shows, its size. */
  private readonly how = new InstancedBufferAttribute(new Float32Array(SLOTS * 4), 4);
  private readonly shown = new Map<number, { power: number; k: number; x: number; y: number; z: number }>();
  private readonly flights: { sign: number; t: number; x: number; y: number; z: number }[] = [];
  private t = 0;
  private readonly v = new Vector3();

  constructor(scene: Scene) {
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(2, 2);
    g.index = quad.index;
    g.setAttribute('position', quad.getAttribute('position'));
    this.at.setUsage(DynamicDrawUsage);
    this.how.setUsage(DynamicDrawUsage);
    g.setAttribute('aAt', this.at);
    g.setAttribute('aHow', this.how);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { uMap: { value: atlas() }, uView: { value: new Vector2(1, 1) }, uGold: { value: new Color('#FFC53D') }, uHot: { value: new Color('#FFF3C4') }, uInk: { value: new Color('#101B4D') } },
      vertexShader: `attribute vec3 aAt; attribute vec4 aHow; varying vec2 vP; varying vec4 vHow; uniform vec2 uView;
        void main() {
          vP = position.xy * 1.35; vHow = aHow;
          vec4 c = modelViewMatrix * vec4(aAt, 1.0);
          float half1 = ${HALF.toFixed(2)} * aHow.w;
          float least = ${FLOOR_PX.toFixed(1)} * aHow.w * -c.z * 2.0 / (uView.x * projectionMatrix[1][1]);
          float most = ${MOST.toFixed(3)} * aHow.w * -c.z * 2.0 / projectionMatrix[1][1];
          c.xy += position.xy * 1.35 * min(max(half1, least), most);
          gl_Position = projectionMatrix * c;
        }`,
      fragmentShader: `varying vec2 vP; varying vec4 vHow; uniform sampler2D uMap; uniform vec3 uGold; uniform vec3 uHot; uniform vec3 uInk;
        void main() {
          float r = length(vP); float w = fwidth(r) * 1.1;
          float disc = 1.0 - smoothstep(0.92 - w, 0.92, r);
          float rim = 1.0 - smoothstep(1.02 - w, 1.02, r);
          vec3 col = mix(uInk, mix(uGold, uHot, smoothstep(0.75, -0.65, vP.y - vP.x * 0.35) * 0.55), disc);
          vec2 uv = vP / 0.78 * 0.5 + 0.5;
          float ink = 0.0;
          if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ink = texture2D(uMap, vec2((uv.x + floor(vHow.x + 0.5)) / ${CAUGHT.length.toFixed(1)}, uv.y)).a;
          col = mix(col, uInk, ink * disc);
          float a = atan(vP.x, vP.y) / 6.2831853; a = a < 0.0 ? a + 1.0 : a;
          float band = smoothstep(1.08, 1.08 + w, r) * (1.0 - smoothstep(1.3 - w, 1.3, r)) * step(0.004, vHow.y);
          float fill = band * step(a, vHow.y);
          vec3 c2 = mix(col, mix(uInk, vec3(1.0), fill), step(1.05, r));
          float o = max(rim, band * mix(0.4, 1.0, fill)) * vHow.z;
          if (o < 0.01) discard;
          gl_FragColor = vec4(c2, o);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 56;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /** Once a frame. `who`: each rider's power (core.ts POWER, -1 nothing) by its entry id, or null outside a run; `tuck`: whose
   *  trail you are in and how far along the catch is. `me` in sim metres. */
  update(dt: number, who: ReadonlyMap<number, number> | null, tuck: { id: number; k: number } | null, poses: ReadonlyMap<number, GhostPose | null>, me: { x: number; y: number; z: number }, w: number, h: number, calm: boolean): void {
    this.t += dt;
    let n = 0;
    const put = (x: number, y: number, z: number, sign: number, ring: number, a: number, size: number): void => {
      if (n >= SLOTS || a < 0.01) return;
      this.at.setXYZ(n, x, y, -z);
      this.how.setXYZW(n, sign, ring, a, size);
      n++;
    };
    if (!who) {
      this.shown.clear();
      this.flights.length = 0;
    } else {
      for (const [id, power] of who) {
        const p = poses.get(id);
        const was = this.shown.get(id);
        if (power < 0) {
          // (Just taken: it flies to the rider's lantern.)
          if (was) {
            this.flights.push({ sign: CAUGHT.indexOf(was.power), t: 0, x: was.x, y: was.y, z: was.z });
            this.shown.delete(id);
          }
          continue;
        }
        if (!p || p.done || p.finished) {
          this.shown.delete(id);
          continue;
        }
        const ahead = p.z - me.z;
        const d = Math.abs(ahead);
        const s = was ?? { power, k: 0, x: 0, y: 0, z: 0 };
        const mine = tuck && tuck.id === id ? tuck.k : 0;
        s.power = power;
        s.k = mine > s.k ? mine : Math.max(mine, s.k - dt * 1.5);
        s.x = p.x;
        s.y = p.y + UP + (calm ? 0 : 0.07 * Math.sin(this.t * 3 + id));
        s.z = p.z;
        this.shown.set(id, s);
        // (One behind you is nobody to chase: it goes as you pass, unless it is the one being caught.)
        const open = Math.min(1, Math.max(0, (me.z - CATCH.from) / RISE_M + 1));
        const a = Math.min(1, (FAR - d) / 40) * Math.min(1, Math.max(0, (ahead + 5) / 4)) * open;
        put(s.x, s.y, s.z, CAUGHT.indexOf(power), s.k, a, 1 + 0.22 * s.k);
      }
      for (const id of this.shown.keys()) if (!who.has(id)) this.shown.delete(id);
      for (let i = this.flights.length - 1; i >= 0; i--) {
        const f = this.flights[i];
        f.t += dt / FLY_S;
        if (f.t >= 1) {
          this.flights.splice(i, 1);
          continue;
        }
        const e = f.t * f.t * (3 - 2 * f.t);
        this.v.set(f.x + (me.x - f.x) * e, f.y + (me.y + 0.9 - f.y) * e + (calm ? 0 : 1.6 * Math.sin(Math.PI * f.t)), f.z + (me.z - f.z) * e);
        put(this.v.x, this.v.y, this.v.z, f.sign, 1, 1 - Math.max(0, (f.t - 0.75) / 0.25), 1.22 - 0.6 * e);
      }
    }
    this.mesh.visible = n > 0;
    if (n === 0) return;
    this.mesh.geometry.instanceCount = n;
    this.at.needsUpdate = true;
    this.how.needsUpdate = true;
    this.mesh.material.uniforms.uView.value.set(h, w);
  }
}
