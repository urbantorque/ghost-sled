import { type BufferGeometry, Color, CylinderGeometry, Group, Mesh, Shape, ShapeGeometry, type ShaderMaterial, SphereGeometry, type Vector3 } from 'three';
import type { Course } from '../sim/course';
import { SLEDS } from '../sim/sleds';
import { merge, softPart } from './flora';
import { makeToonMaterial } from './materials';
import { sledGeometryFor } from './meshes';

// Two things a race with a rider leaves on the snow (the second independent review; DECISIONS 518). The flag: where you
// lost the last race most, planted beside the track for the next one. And the sled a beaten rider hands over: it runs in
// from the finish line and stops at your feet. Both are pictures: the sim knows neither.

/** How far past the wide track's edge the flag stands (m). */
const FLAG_OFF = 1.1;
const FLAG_TALL = 3.3;
/** The sled runs in from this far behind you (m), after a beat, and takes this long (s). */
const RUN_IN = 19;
const WAIT_S = 0.5;
const RUN_S = 1.8;
/** Where it stops, in the results' own view: this far to your right on the screen, and this much nearer the lens (m). */
const STOP = { right: 2.05, near: 0.7 } as const;

function flagGeometry(): BufferGeometry {
  const cloth = new Shape();
  cloth.moveTo(0, 0);
  cloth.lineTo(1.7, -0.5);
  cloth.lineTo(0, -1.1);
  return merge([
    softPart(new CylinderGeometry(0.035, 0.05, FLAG_TALL, 7).toNonIndexed(), '#F5F3FF', { pos: [0, FLAG_TALL / 2, 0] }),
    softPart(new SphereGeometry(0.075, 8, 6).toNonIndexed(), '#F5F3FF', { pos: [0, FLAG_TALL, 0] }),
    softPart(new ShapeGeometry(cloth).toNonIndexed(), '#FF4D2E', { pos: [0.03, FLAG_TALL - 0.08, 0] }),
  ]);
}

export class Marks {
  readonly root = new Group();
  private readonly mat: ShaderMaterial;
  private flag: Mesh | null = null;
  private sled: Mesh | null = null;
  private sledId = -1;
  private at: number | null = null;
  private t = -1;

  constructor(private course: Course) {
    this.mat = makeToonMaterial({ coolShade: 0.4, rim: 0.5, doubleSided: true, emissive: new Color('#FFB8A8'), emissiveStrength: 0.08 });
    this.root.visible = false;
  }

  setCourse(c: Course): void {
    this.course = c;
    this.stand();
  }

  /** Where the last race was lost, metres down the course; null for nowhere. */
  plant(z: number | null): void {
    this.at = z;
    this.stand();
  }

  private stand(): void {
    if (this.at === null) {
      if (this.flag) this.flag.visible = false;
      this.show();
      return;
    }
    if (!this.flag) {
      this.flag = new Mesh(flagGeometry(), this.mat);
      this.flag.castShadow = true;
      this.root.add(this.flag);
    }
    const z = this.at;
    const plan = this.course.tracks;
    // (On the side away from the narrow track, so it never stands in it.)
    const span = plan?.spanAt(z);
    const side = span ? -span.side : 1;
    const x = (plan ? plan.wideX(z) : this.course.safeX(z)) + side * ((plan ? plan.half(1, z) : 2) + FLAG_OFF);
    this.flag.position.set(x, this.course.ground(x, z) - 0.05, -z);
    this.flag.rotation.y = side > 0 ? 0 : Math.PI;
    this.flag.visible = true;
    this.show();
  }

  /** The sled a rider hands over, by its id; null puts it away. */
  hand(id: number | null): void {
    this.t = id === null ? -1 : 0;
    if (id === null) {
      if (this.sled) this.sled.visible = false;
      this.show();
      return;
    }
    if (!this.sled || this.sledId !== id) {
      const geo = sledGeometryFor(SLEDS[id] ? id : 0);
      if (this.sled) {
        this.sled.geometry.dispose();
        this.sled.geometry = geo;
      } else {
        this.sled = new Mesh(geo, this.mat);
        this.sled.castShadow = true;
        this.sled.frustumCulled = false;
        this.root.add(this.sled);
      }
      this.sledId = id;
    }
    this.sled.visible = false;
    this.show();
  }

  private show(): void {
    this.root.visible = (this.flag?.visible ?? false) || this.t >= 0;
  }

  /** You as you stand (three's space), the way you face, and the angle the lens comes to rest at round you. */
  update(dt: number, you: Vector3, heading: number, rest: number | null, still: boolean): void {
    const sled = this.sled;
    if (this.t < 0 || !sled || rest === null) return;
    const fx = Math.sin(heading);
    const fz = -Math.cos(heading);
    this.t = still ? WAIT_S + RUN_S : Math.min(WAIT_S + RUN_S, this.t + dt);
    const u = Math.max(0, this.t - WAIT_S) / RUN_S;
    const back = RUN_IN * (1 - u) ** 3;
    const lx = Math.sin(rest);
    const lz = Math.cos(rest);
    const x = you.x + lz * STOP.right + lx * STOP.near - fx * back;
    const z = you.z - lx * STOP.right + lz * STOP.near - fz * back;
    sled.position.set(x, this.course.ground(x, -z), z);
    // (Its nose swings out as it stops, so it is seen along its side.)
    const out = lz * -fz - lx * fx >= 0 ? -1 : 1;
    sled.rotation.y = -heading + out * 0.7 * (1 - (1 - u) ** 2);
    sled.visible = u > 0;
  }
}
