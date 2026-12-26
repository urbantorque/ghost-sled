import { type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Mesh, Object3D } from 'three';
import type { Course, Stage } from '../sim/course';
import { momentPlays } from '../sim/moments';
import { FRONT, rowAt } from '../sim/gablefall';
import type { BiomeId } from '../sim/mountains';
import { CREST_TOP, CREST_U, FLOOR, WALL, trackAt } from '../sim/oldrun';
import { chamferLevel, withChamfer } from './chamfer';
import { merge, part } from './flora';
import { groundOf } from './ground';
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
// Never the locked roles' colours (ART.md 1): no vermillion, marigold, mint, rose or gold-white; poles pale, never a
// hazard's dark silhouette. Nothing on the snow a sled rides: on the five each stands where a speed post may
// (speedposts.ts placePost: short of anything solid at the edge, never where the ground falls away); on the Old Run on
// its crests, past the lip; on Gullhaven on the moor's side (seaward is the cliff); on Gablefall a flag out from a house
// front over the street, clear of a rider's head. One merged mesh a stage, drawn only while the rider is in reach of
// it: one draw, two at a line. Built once a course, at setCourse (pure geometry: a few hundred parts a stage).
// (First built small, 4.2 m past the edge and 46 m apart: a speck at the frame's side in a 34 m corridor. Now near the
// edge, one every 12 m along the run, 11 m tall.)

/** A stage's dressing: the form its posts take, the pole's colour and the two of its cloth or stone. */
interface Dress {
  kind: 'banner' | 'pennant' | 'lamp' | 'cairn' | 'streamer' | 'wallflag';
  pole: string;
  a: string;
  b: string;
}

/** Each mountain's three stages, in order. */
const DRESS: Record<BiomeId, readonly [Dress, Dress, Dress]> = {
  // Pinecrest: the glades' trail markers, the lake's regatta masts, the old town's banners.
  alpine: [
    { kind: 'pennant', pole: '#A89078', a: '#3D6FB8', b: '#F2EADB' },
    { kind: 'banner', pole: '#DDE6F0', a: '#6FA4D2', b: '#F4F6FA' },
    { kind: 'banner', pole: '#A89880', a: '#3E7A5E', b: '#EEE4D0' },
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
    { kind: 'banner', pole: '#9E9098', a: '#6A4A68', b: '#C8B8A8' },
  ],
  // Sakura: the steps' stone lanterns, the torii's nobori, the temple town's streamers.
  blossom: [
    { kind: 'lamp', pole: '#B8B0A8', a: '#FFE6C0', b: '#8A847E' },
    { kind: 'banner', pole: '#B09098', a: '#8A3456', b: '#F4EEE6' },
    { kind: 'streamer', pole: '#B8A0A8', a: '#E9A6C4', b: '#F6F0F4' },
  ],
  // Lanternfall: the cloud's prayer streamers, the road's indigo banners, Firstlight's paper lamps.
  lantern: [
    { kind: 'streamer', pole: '#A49CCC', a: '#C8BCF0', b: '#F2EEFA' },
    { kind: 'banner', pole: '#9A94C0', a: '#5048A8', b: '#C8B8F0' },
    { kind: 'lamp', pole: '#A8A0C8', a: '#FFE2B0', b: '#8A84B0' },
  ],
  // The Old Run, on the crests: the hotel's green and cream, the Labyrinth's banded slate marker poles, the Horseshoe's
  // iron lamps for the evening.
  oldrun: [
    { kind: 'banner', pole: '#D8CCB8', a: '#E6DCC6', b: '#2F5446' },
    { kind: 'pennant', pole: '#D8CCB8', a: '#3A4A6E', b: '#EEE4D0' },
    { kind: 'lamp', pole: '#8A8494', a: '#FFE2BC', b: '#8A8494' },
  ],
  // Gullhaven, on the moor's side: the Cape's daymarks, the Geos' storm streamers standing in the wind, the harbour's
  // lamps.
  gullhaven: [
    { kind: 'pennant', pole: '#ECE6DA', a: '#ECE6DA', b: '#2E3448' },
    { kind: 'streamer', pole: '#C8C4BC', a: '#3E6CA8', b: '#ECE6DA' },
    { kind: 'lamp', pole: '#8A8494', a: '#FFE2BC', b: '#8A8494' },
  ],
  // Gablefall, flags out from the fronts over the street: the church's lilac and cream, the market's green, the river's
  // blue.
  gablefall: [
    { kind: 'wallflag', pole: '#8A8494', a: '#8E7BA8', b: '#EEE4D0' },
    { kind: 'wallflag', pole: '#8A8494', a: '#4E6E5A', b: '#EEE4D0' },
    { kind: 'wallflag', pole: '#8A8494', a: '#3E5C86', b: '#DCE6F0' },
  ],
};

/** Metres between posts down a bank (the other bank staggered half of it), and how far past the edge they stand. */
const STEP = 24;
const OUT = 1.4;
/** A stage's dressing is drawn from this far before its line to this far past its end. */
const REACH = 320;
const PAST = 60;
/** DECISIONS 447: a stretch of a stage dressed on idle time is made for as long as the idle period lasts, or this long
 *  (ms) where none came in time; and once one is begun, the next stretch waits at most GO_ON_MS for an idle moment. */
const SLICE_MS = 6;
const GO_ON_MS = 250;

/** A mountain's three stages' dressing, in order. */
export function stageDress(biome: BiomeId): readonly [Dress, Dress, Dress] {
  return DRESS[biome];
}

/**
 * Where a dressing post stands at sim z on `side`, `out` metres past the edge if it can, or null. The five: where a
 * speed post may (placePost). The Old Run: on the crest past the lip, a little down its back. Gullhaven: on the moor's
 * side only (seaward is the cliff). Gablefall: on a house front over the street, where a house stands (at its eave,
 * so its flag hangs clear of a rider's head in the street).
 */
export function spotAt(c: Course, z: number, side: -1 | 1, out: number, ground: (x: number, z: number) => number): { x: number; y: number } | null {
  switch (c.biome) {
    case 'oldrun': {
      const t = trackAt(c, z);
      const x = t.cx + side * (FLOOR + CREST_U * WALL + CREST_TOP + 0.6 + out * 0.25) * Math.sqrt(1 + t.p * t.p);
      return { x, y: ground(x, z) };
    }
    case 'gullhaven': {
      if (side > 0) return null;
      const x = c.centerX(z) - (c.halfWidth(z) + c.edgeLimit(z) + out * 0.5);
      return { x, y: ground(x, z) };
    }
    case 'gablefall': {
      const row = rowAt(c, side, z);
      const q = row?.pieces.find((r) => r.kind === 'house' && r.z0 <= z - 1.5 && r.z1 >= z + 1.5);
      if (!q) return null;
      const x = c.centerX(z) + side * (FRONT - 0.05);
      return { x, y: c.ground(c.centerX(z) + side * (FRONT + 0.05), z) - 1.7 };
    }
    default: {
      const at = placePost(c, z, side, out);
      return at ? { x: at.x, y: at.y } : null;
    }
  }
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
      out.push(seg([x, y - 0.4, Z], [x, top + 0.4, Z], 0.12, pole, 5), seg([x, top, Z], [x - side * 3.0, top, Z], 0.08, pole, 4));
      const bx = x - side * 1.6;
      out.push(box(2.8, tall * 0.5, 0.08, a, [bx, top - 0.2 - tall * 0.25, Z]), box(2.82, tall * 0.07, 0.1, b, [bx, top - 0.35 - tall * 0.06, Z]));
      out.push(box(2.82, tall * 0.05, 0.1, b, [bx, top - 0.3 - tall * 0.46, Z]));
      break;
    }
    case 'pennant': {
      // A banded marker pole with a long swallow of cloth from its head, streaming toward the run.
      out.push(seg([x, y - 0.4, Z], [x, top, Z], 0.1, pole, 5));
      for (let k = 0; k < 3; k++) out.push(part(new CylinderGeometry(0.12, 0.12, tall * 0.08, 6, 1), k % 2 ? b : a, { pos: [x, y + tall * (0.35 + 0.16 * k), Z] }));
      out.push(part(new ConeGeometry(1.4, 5.6, 3, 1), a, { pos: [x - side * 2.7, top - 0.75, Z], rot: [0, 0, side * (Math.PI / 2)], scale: [1, 1, 0.12] }));
      out.push(part(new ConeGeometry(0.8, 3.6, 3, 1), b, { pos: [x - side * 1.9, top - 2.3, Z], rot: [0, 0, side * (Math.PI / 2)], scale: [1, 1, 0.12] }));
      break;
    }
    case 'lamp': {
      // A lamp on its post: a stone or iron foot, a lit head (its glass a step over 1, so it reads lit by day), a cap.
      const lit = a.clone().multiplyScalar(1.5);
      out.push(box(1.0, 0.7, 1.0, b, [x, y + 0.2, Z]), seg([x, y, Z], [x, top - 1.6, Z], 0.16, pole, 6));
      out.push(box(1.9, 0.24, 1.9, pole, [x, top - 2.1, Z]), box(1.5, 2.0, 1.5, lit, [x, top - 1.05, Z]), part(new ConeGeometry(1.5, 1.1, 4, 1), pole, { pos: [x, top + 0.3, Z], rot: [0, Math.PI / 4, 0] }));
      break;
    }
    case 'cairn': {
      // Stones stacked to a point, a beacon at the top (a lit cone of fire or of cold light).
      let yy = y - 0.2;
      for (let k = 0; k < 5; k++) {
        const w = 3.0 - k * 0.46;
        const h = 1.3 + (k % 2) * 0.3;
        out.push(box(w, h, w, k % 2 ? a : pole, [x + (k % 2 ? 0.08 : -0.06) * side, yy + h / 2, Z], [0, 0.3 * k, 0.05 * side]));
        yy += h * 0.95;
      }
      out.push(part(new ConeGeometry(0.6, 1.8, 6, 1), new Color(d.b).multiplyScalar(1.6), { pos: [x, yy + 0.9, Z] }));
      break;
    }
    case 'wallflag': {
      // A flag pole out from a house front over the street, tilted up, its flag hanging from its end facing up the run.
      const ex = x - side * 2.4;
      const ey = y + 1.3;
      out.push(seg([x, y, Z], [ex, ey, Z], 0.06, pole, 4));
      // (A pennant, pointed below: as a plain square it read from the roofs as a box floating by the fronts.)
      out.push(part(new ConeGeometry(0.85, 2.6, 3, 1), a, { pos: [ex + side * 0.2, ey - 1.6, Z], rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }), box(1.5, 0.32, 0.08, b, [ex + side * 0.2, ey - 0.35, Z]));
      break;
    }
    case 'streamer': {
      // A tall pole hung with three long narrow streamers of paper.
      out.push(seg([x, y - 0.4, Z], [x, top + 0.3, Z], 0.09, pole, 5), seg([x, top, Z], [x - side * 2.8, top - 0.3, Z], 0.07, pole, 4));
      for (let k = 0; k < 4; k++) {
        const sx = x - side * (0.45 + 0.7 * k);
        out.push(box(0.6, tall * 0.58, 0.05, k % 2 ? b : a, [sx, top - 0.2 - tall * 0.29 - 0.1 * k, Z]));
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
  /** Round 11 (the smooth3 lane): the course being dressed, what its stages share, and the stages not dressed yet. */
  private on: { c: Course; dress: readonly [Dress, Dress, Dress]; ground: ReturnType<typeof groundOf>; step: number; clear: number[][]; level: ReturnType<typeof chamferLevel> } | null = null;
  private todo: number[] = [];
  /** DECISIONS 447: the stage being dressed on idle time a stretch at a time: where its posts have got to (z, and k, the
   *  bank's turn), and the parts made so far. */
  private job: { i: number; z: number; k: number; parts: BufferGeometry[] } | null = null;

  constructor() {
    this.root.name = 'stage-dress';
  }

  /** (Round 11, the smooth3 lane: the start's stage is dressed here, where the title and a run's first frames stand; the
   *  others on idle time after, or on the frame one comes in reach if none has come. All three at once were 44 to 50 ms
   *  of a mountain's switch, inside the veil's frame and Run Again's click: notes/r11-smooth3.md 3.) */
  setCourse(c: Course): void {
    for (const m of this.meshes) {
      this.root.remove(m.mesh);
      m.mesh.geometry.dispose();
    }
    this.meshes = [];
    this.job = null;
    // (Gablefall's flags hang from every front, both rows, closer set: its street is a town's.)
    const step = c.biome === 'gablefall' || c.biome === 'gullhaven' ? 24 : STEP;
    // (Round 11, the course2 lane: a surge's run-in and flight keep its forge gate and its far line's columns of fire alone
    // in the frame. The caldera's cairns, each with a fire at its top, stood along its causeway as a row of small far
    // lines, and no blind sort ever found the far line to reach.)
    const clear = momentPlays(c).filter((p) => p.verb === 'surge').map((p) => [p.z0 - 20, p.z1 + 20]);
    // (Each stage built at the chamfer level standing now, as all three were here.)
    this.on = { c, dress: stageDress(c.biome), ground: groundOf(c), step, clear, level: chamferLevel() };
    this.todo = c.stages.map((_, i) => i);
    this.dressStage(0);
    this.later(c);
  }

  /** Every stage dressed now (tests, and a caller that wants them all at once). */
  dressAll(): void {
    while (this.todo.length) this.dressStage(this.todo[0]);
  }

  /** The next stage not dressed, on idle time: a stretch of it each idle period, for as long as the period lasts. */
  private later(c: Course): void {
    if (!this.todo.length) return;
    type Idle = { timeRemaining(): number; didTimeout?: boolean };
    const go = (d?: Idle): void => {
      if (this.on?.c !== c || !this.todo.length) return;
      // (DECISIONS 447: dressed whole in one idle period, a stage was 3 to 21 ms at 1x (Pinecrest's second the most), one
      // task of up to about 125 ms at 6x, on the title and in a run's first seconds where no idle time comes and the
      // callback's timeout runs it, and a Ride clicked then waited behind it. Now a stretch: the period's time, or
      // SLICE_MS on a timeout.)
      const until = performance.now() + (d && !d.didTimeout ? Math.max(1, d.timeRemaining() - 1) : SLICE_MS);
      this.dressSome(this.todo[0], until);
      this.later(c);
    };
    const w = globalThis as unknown as { requestIdleCallback?: (f: (d: Idle) => void, o?: { timeout: number }) => number };
    if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(go, { timeout: this.job ? GO_ON_MS : 2000 });
    else setTimeout(go, 50);
  }

  /** Stage i dressed now, whole (or the rest of it where idle time began it). */
  private dressStage(i: number): void {
    this.dressSome(i, Infinity);
  }

  /** Stage i's posts made until performance.now() reaches `until` (one at least), and the stage put in the scene once
   *  they are all made. A stage begun and left takes up where it stopped. */
  private dressSome(i: number, until: number): void {
    const on = this.on;
    if (!on || !this.todo.includes(i)) return;
    const { c, dress, ground, step, clear } = on;
    const st: Stage = c.stages[i];
    const d = dress[Math.min(2, i)];
    // (The run's last stretch into the line is the finish town's: the dressing stops short of it.)
    const end = i === c.stages.length - 1 ? Math.min(st.z1, c.finishZ - 260) : st.z1 - 10;
    const j = this.job?.i === i ? this.job : (this.job = { i, z: st.z0 + 12, k: 0, parts: [] });
    withChamfer(on.level, () => {
      while (j.z < end) {
        const z = j.z;
        const side: -1 | 1 = j.k % 2 === 0 ? -1 : 1;
        j.z += step / 2;
        j.k++;
        // The threshold: a pair, taller, facing each other across the line's first metres.
        const opening = z < st.z0 + 13;
        if (opening || !clear.some(([a, b]) => z > a && z < b)) {
          for (const sd of opening ? ([-1, 1] as const) : [side]) {
            const at = spotAt(c, z, sd, opening ? OUT + 1.5 : OUT, ground);
            if (!at) continue;
            j.parts.push(...post(d, at.x, at.y, z, sd, opening && d.kind !== 'wallflag' ? 15 : 11));
          }
        }
        if (performance.now() >= until) break;
      }
    });
    if (j.z < end) return;
    this.job = null;
    this.todo.splice(this.todo.indexOf(i), 1);
    if (!j.parts.length) return;
    const mesh = new Mesh(merge(j.parts), this.mat);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    this.root.add(mesh);
    this.meshes.push({ mesh, z0: st.z0, z1: st.z1 });
  }

  /** Each stage's dressing is drawn while the rider is in reach of it. */
  update(z: number): void {
    // (Round 11, the smooth3 lane: a stage in reach and not dressed yet, idle time having had no chance, is dressed now.)
    const on = this.on;
    if (on) for (let k = this.todo.length - 1; k >= 0; k--) {
      const st = on.c.stages[this.todo[k]];
      if (z > st.z0 - REACH && z < st.z1 + PAST) this.dressStage(this.todo[k]);
    }
    for (const m of this.meshes) m.mesh.visible = z > m.z0 - REACH && z < m.z1 + PAST;
  }

  dispose(): void {
    for (const m of this.meshes) m.mesh.geometry.dispose();
    this.meshes = [];
    this.on = null;
    this.todo = [];
    this.job = null;
    this.mat.dispose();
  }
}

/** Every colour the stages' dressing wears but its lights (a lamp's glass, a cairn's beacon): poles first, then cloth
 *  and stone. A test holds them clear of the locked roles, and the poles pale (never a dark hazard's silhouette). */
export function dressColours(): { poles: string[]; cloth: string[] } {
  const poles: string[] = [];
  const cloth: string[] = [];
  for (const list of Object.values(DRESS))
    for (const d of list) {
      poles.push(d.pole);
      if (d.kind === 'lamp') cloth.push(d.b);
      else if (d.kind === 'cairn') cloth.push(d.a);
      else cloth.push(d.a, d.b);
    }
  return { poles, cloth };
}

