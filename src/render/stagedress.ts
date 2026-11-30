import { type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Mesh, Object3D } from 'three';
import type { Course, Stage } from '../sim/course';
import type { BiomeId } from '../sim/mountains';
import { merge, part, shade } from './flora';
import { box, seg } from './landmarkKit';
import { makeToonMaterial } from './materials';
import { placePost } from './speedposts';

// Round 11 (the course1 lane, notes/r11-course1.md; DECISIONS 435, C1 and C2): each stage dressed as its own place. A
// blind sort of the stages' frames found a stage's last frame and the next one's first a few hundred metres apart and
// always one place, "the places change in the middle of a stage, not at the gate". So each stage carries a dressing of
// its own down both banks from its line to its end, from the mountain's own things (a trail marker, a regatta mast, a
// town's banner; an ice cairn, a survey pole, a dawn banner; a mine lamp, a basalt cairn, a forge banner; a stone
// lantern, a nobori, a streamer), each stage of a mountain a different form and colour, so the line is where the place
// changes, and the stage's opening is marked by a pair of its tallest at the threshold, in sight from the gate.
//
// Never the locked roles' colours (ART.md 1): no vermillion, marigold, mint, rose or gold-white. Nothing on the snow a
// sled rides: each stands where a speed post may (speedposts.ts placePost: short of anything solid at the edge, never
// where the ground falls away), further out. One merged mesh a stage, drawn only while the rider is in reach of it: one
// draw, two at a line. Built once a course, at setCourse (pure geometry: a few hundred boxes a stage).

/** A stage's dressing: the form its posts take, the pole's colour and the two of its cloth or stone. */
interface Dress {
  kind: 'banner' | 'pennant' | 'lamp' | 'cairn' | 'streamer';
  pole: string;
  a: string;
  b: string;
}

/** Each mountain's three stages, in order. The three new mountains keep their own worlds' dressing (null here). */
const DRESS: Partial<Record<BiomeId, readonly [Dress, Dress, Dress]>> = {
  // Pinecrest: the glades' trail markers, the lake's regatta masts, the old town's banners.
  alpine: [
    { kind: 'pennant', pole: '#A89078', a: '#3D6FB8', b: '#F2EADB' },
    { kind: 'banner', pole: '#DDE6F0', a: '#6FA4D2', b: '#F4F6FA' },
    { kind: 'banner', pole: '#A89880', a: '#2E5A4A', b: '#EEE4D0' },
  ],
  // Frostfang: the gate's ice cairns, the station's survey poles, the Fang's dawn banners.
  glacier: [
    { kind: 'cairn', pole: '#BFD9F5', a: '#DCEBFA', b: '#9CC8FF' },
    { kind: 'pennant', pole: '#E8ECF2', a: '#9A3E34', b: '#F4F2EE' },
    { kind: 'banner', pole: '#A8A0B8', a: '#5B4A9A', b: '#E4E0F0' },
  ],
  // Ember: the mine's lamps, the caldera's basalt cairns, the forge town's banners.
  volcanic: [
    { kind: 'lamp', pole: '#A89AA2', a: '#FFA040', b: '#8A7E84' },
    { kind: 'cairn', pole: '#A89AA2', a: '#C8C0C4', b: '#FF9A40' },
    { kind: 'banner', pole: '#9E9098', a: '#4A3A48', b: '#8A3A2A' },
  ],
  // Sakura: the steps' stone lanterns, the torii's nobori, the temple town's streamers.
  blossom: [
    { kind: 'lamp', pole: '#B8B0A8', a: '#FFE6C0', b: '#8A847E' },
    { kind: 'banner', pole: '#B09098', a: '#5E2A3A', b: '#F4EEE6' },
    { kind: 'streamer', pole: '#B8A0A8', a: '#E9A6C4', b: '#F6F0F4' },
  ],
  // Lanternfall: the cloud's prayer streamers, the road's indigo banners, Firstlight's paper lamps.
  lantern: [
    { kind: 'streamer', pole: '#A49CCC', a: '#C8BCF0', b: '#F2EEFA' },
    { kind: 'banner', pole: '#9A94C0', a: '#3A3478', b: '#B8A8E8' },
    { kind: 'lamp', pole: '#A8A0C8', a: '#FFE2B0', b: '#8A84B0' },
  ],
};

/** Metres between posts down a bank (the other bank staggered half of it), and how far past the edge they stand. */
const STEP = 46;
const OUT = 4.2;
/** A stage's dressing is drawn from this far before its line to this far past its end. */
const REACH = 320;
const PAST = 60;

/** Whether a mountain has stage dressing here (the five; the three new mountains' stages are their worlds'). */
export function stageDress(biome: BiomeId): readonly [Dress, Dress, Dress] | null {
  return DRESS[biome] ?? null;
}

/** One post of a dressing at (x, y, z) in sim metres on `side`: its parts, facing up the run. */
function post(d: Dress, x: number, y: number, z: number, side: number, tall: number): BufferGeometry[] {
  const pole = new Color(d.pole);
  const a = new Color(d.a);
  const b = new Color(d.b);
  const out: BufferGeometry[] = [];
  const Z = -z;
  const top = y + tall;
  switch (d.kind) {
    case 'banner': {
      // A mast and an arm over the run's side, a long banner hung from it facing up the run, banded at its head.
      out.push(seg([x, y - 0.4, Z], [x, top + 0.4, Z], 0.09, pole, 5), seg([x, top, Z], [x - side * 1.5, top, Z], 0.05, pole, 4));
      const bx = x - side * 0.8;
      out.push(box(1.25, tall * 0.48, 0.06, a, [bx, top - 0.2 - tall * 0.24, Z]), box(1.27, tall * 0.07, 0.08, b, [bx, top - 0.35 - tall * 0.06, Z]));
      out.push(box(1.27, tall * 0.04, 0.08, b, [bx, top - 0.3 - tall * 0.44, Z]));
      break;
    }
    case 'pennant': {
      // A banded marker pole with a long swallow of cloth from its head, streaming toward the run.
      out.push(seg([x, y - 0.4, Z], [x, top, Z], 0.07, pole, 5));
      for (let k = 0; k < 3; k++) out.push(part(new CylinderGeometry(0.085, 0.085, tall * 0.08, 6, 1), k % 2 ? b : a, { pos: [x, y + tall * (0.35 + 0.16 * k), Z] }));
      out.push(part(new ConeGeometry(0.62, 2.6, 3, 1), a, { pos: [x - side * 1.2, top - 0.5, Z], rot: [0, 0, side * (Math.PI / 2)], scale: [1, 1, 0.12] }));
      out.push(part(new ConeGeometry(0.36, 1.6, 3, 1), b, { pos: [x - side * 0.9, top - 1.15, Z], rot: [0, 0, side * (Math.PI / 2)], scale: [1, 1, 0.12] }));
      break;
    }
    case 'lamp': {
      // A lamp on its post: a stone or iron foot, a lit head (its glass a step over 1, so it reads lit by day), a cap.
      const lit = a.clone().multiplyScalar(1.5);
      out.push(box(0.7, 0.5, 0.7, b, [x, y + 0.15, Z]), seg([x, y, Z], [x, top - 1.1, Z], 0.12, pole, 6));
      out.push(box(0.9, 0.16, 0.9, pole, [x, top - 1.05, Z]), box(0.66, 0.9, 0.66, lit, [x, top - 0.5, Z]), part(new ConeGeometry(0.72, 0.6, 4, 1), pole, { pos: [x, top + 0.25, Z], rot: [0, Math.PI / 4, 0] }));
      break;
    }
    case 'cairn': {
      // Stones stacked to a point, a beacon at the top (a lit cone of fire or of cold light).
      let yy = y - 0.2;
      for (let k = 0; k < 4; k++) {
        const w = 1.5 - k * 0.28;
        const h = 0.9 + (k % 2) * 0.2;
        out.push(box(w, h, w, k % 2 ? a : pole, [x + (k % 2 ? 0.08 : -0.06) * side, yy + h / 2, Z], [0, 0.3 * k, 0.05 * side]));
        yy += h * 0.95;
      }
      out.push(part(new ConeGeometry(0.42, 1.2, 6, 1), new Color(d.b).multiplyScalar(1.6), { pos: [x, yy + 0.6, Z] }));
      break;
    }
    case 'streamer': {
      // A tall pole hung with three long narrow streamers of paper.
      out.push(seg([x, y - 0.4, Z], [x, top + 0.3, Z], 0.06, pole, 5), seg([x, top, Z], [x - side * 1.4, top - 0.3, Z], 0.04, pole, 4));
      for (let k = 0; k < 3; k++) {
        const sx = x - side * (0.3 + 0.5 * k);
        out.push(box(0.26, tall * 0.55, 0.04, k === 1 ? b : a, [sx, top - 0.2 - tall * 0.275 - 0.12 * k, Z]));
      }
      break;
    }
  }
  return out;
}

export class StageDress {
  readonly root = new Object3D();
  private readonly mat = makeToonMaterial({ coolShade: 0.25, rim: 0.3 });
  private meshes: Array<{ mesh: Mesh; z0: number; z1: number }> = [];

  constructor() {
    this.root.name = 'stage-dress';
  }

  setCourse(c: Course): void {
    for (const m of this.meshes) {
      this.root.remove(m.mesh);
      m.mesh.geometry.dispose();
    }
    this.meshes = [];
    const dress = stageDress(c.biome);
    if (!dress) return;
    c.stages.forEach((st: Stage, i: number) => {
      const d = dress[Math.min(2, i)];
      const parts: BufferGeometry[] = [];
      // (The run's last stretch into the line is the finish town's: the dressing stops short of it.)
      const end = i === c.stages.length - 1 ? Math.min(st.z1, c.finishZ - 260) : st.z1 - 10;
      let k = 0;
      for (let z = st.z0 + 12; z < end; z += STEP / 2, k++) {
        const side: -1 | 1 = k % 2 === 0 ? -1 : 1;
        // The threshold: a pair, taller, facing each other across the line's first metres.
        const opening = z < st.z0 + 13;
        for (const sd of opening ? ([-1, 1] as const) : [side]) {
          const at = placePost(c, z, sd, opening ? OUT + 1.5 : OUT);
          if (!at) continue;
          parts.push(...post(d, at.x, at.y, z, sd, opening ? 9.5 : 6.6));
        }
      }
      if (!parts.length) return;
      const mesh = new Mesh(merge(parts), this.mat);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.root.add(mesh);
      this.meshes.push({ mesh, z0: st.z0, z1: st.z1 });
    });
  }

  /** Each stage's dressing is drawn while the rider is in reach of it. */
  update(z: number): void {
    for (const m of this.meshes) m.mesh.visible = z > m.z0 - REACH && z < m.z1 + PAST;
  }

  dispose(): void {
    for (const m of this.meshes) m.mesh.geometry.dispose();
    this.meshes = [];
    this.mat.dispose();
  }
}

/** Every colour the stages' dressing wears but its lights (a lamp's glass, a cairn's beacon): poles first, then cloth
 *  and stone. A test holds them clear of the locked roles, and the poles pale (never a dark hazard's silhouette). */
export function dressColours(): { poles: string[]; cloth: string[] } {
  const poles: string[] = [];
  const cloth: string[] = [];
  for (const list of Object.values(DRESS))
    for (const d of list ?? []) {
      poles.push(d.pole);
      if (d.kind === 'lamp') cloth.push(d.b);
      else if (d.kind === 'cairn') cloth.push(d.a);
      else cloth.push(d.a, d.b);
    }
  return { poles, cloth };
}

void shade;
