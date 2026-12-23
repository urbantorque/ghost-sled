// The big walls (22 December 2026, DECISIONS 507): stretches where the course bends hard and both its banks stand up into
// walls a sled rides, the ice canyon of Frostfang the first of them. Ridden only on a run with SimConfig.big, whose record
// is format 5 (replay.ts): the course a record from before it was ridden on never changes.
//
// The independent review's finding: the five mountains wandered 7 to 13 m sideways in 4,500 m, so nothing ever threw a sled
// at a wall, and a wall was a detour under 5 m up. Here the bend throws you on, height is speed while your grip lasts, and
// letting the button go up there throws you across to the wall opposite.
//
//   the shape   The floor narrows to PIPE.floor either side of the line; past it the bank is an arc of PIPE.radius, up to
//               PIPE.top metres out (about 13 m up, 57 degrees). The line itself swings out and back (`swing`), so the wall
//               outside each part of the bend comes to meet the rider: near side, far side, near side.
//   the ride    sim.ts pipeRide: grip, the push of height, the slide once the grip is gone, and the launch across.
//
// Pure: no DOM, render or audio imports.

import { dsin } from './dmath';
import type { CourseBiome } from './mountains';

export const PIPE = {
  /** The floor's half-width (m). */
  floor: 7.5,
  /** The wall's arc (m), and how far past the floor's edge it can be ridden. */
  radius: 25,
  top: 21,
  /** Where something solid stands past the floor's edge (course.edgeLimit). */
  limit: 21.6,
  /** Metres over which the shape comes in and goes out. */
  ease: 46,
  /** The swing's sharpness: the line's sideways acceleration per metre of run at its tightest (1/m). */
  bend: 0.0047,
  /** And a metre of narrowing takes this many of run. */
  narrow: 5,
  /** A stretch shorter than this is not one. */
  least: 130,
} as const;

export const RIDE = {
  /** Past the floor's edge by this much the sled is on the wall (m), and back under `off` it has dropped in. */
  on: 1.2,
  off: 0.4,
  /** Grip: seconds of it at the top and at the foot, and seconds on the floor to have it all back. */
  gripTop: 1.7,
  gripFoot: 4,
  back: 0.7,
  /** The wall's pull back down while the grip lasts, and once it is gone. */
  hold: 0.42,
  slide: 1.9,
  /** What height pays (m/s2, at the top), over what speed it stops paying (m/s). */
  push: 7.5,
  fast: 45,
  /** Under this speed (m/s) a wall does not hold a sled. */
  slow: 14,
  /** The drag of a wall slid off with no grip left. */
  drag: 1.5,
  /** The launch: least height past the edge (m), up and across (m/s) from there to the top, and the speed it pays. */
  least: 3.5,
  up: 3.2,
  upMore: 3.4,
  across: 7.5,
  acrossMore: 8.5,
  pay: 2.5,
  payMore: 6.5,
  /** About how long a launch flies (s), and how much of the ease back to the line is left on this stretch: a sled let go
   *  runs wide in the bend, up the wall outside it. */
  flight: 1.9,
  ease: 0.3,
  /** Dropped back in with grip left: the speed it pays (m/s). */
  drop: 5,
} as const;

/** One big wall: the stretch, and how far its line swings (m, signed: + right first). */
export interface Pipe {
  z0: number;
  z1: number;
  swing: number;
  /** Metres its shape takes to come in: longer off a wide place, whose riders its walls would else catch side on. */
  into: number;
}

/** A wall to ride inside a pipe: the bank outside a part of its bend. */
export interface PipeWall {
  z0: number;
  z1: number;
  side: 1 | -1;
}

/** Where each mountain has them: the act and the kind of section. (Each is bare ground no set piece is played on.) */
export const PIPE_SITES: Partial<Record<CourseBiome, readonly (readonly [act: number, kind: string])[]>> = {
  alpine: [[1, 'chute'], [1, 'bowl']],
  glacier: [[0, 'ravine'], [2, 'chute']],
  volcanic: [[0, 'ravine'], [1, 'chute'], [1, 'ravine']],
  blossom: [[1, 'chute']],
  lantern: [[2, 'benches']],
};

/** The bank `e` metres past the floor's edge. */
export function pipeRise(e: number): number {
  if (e <= 0) return 0;
  const r = PIPE.radius;
  if (e <= PIPE.top) return r - Math.sqrt(r * r - e * e);
  // (Past the top it stands on at the slope it had: nothing rides there.)
  const root = Math.sqrt(r * r - PIPE.top * PIPE.top);
  const over = e - PIPE.top;
  return r - root + (PIPE.top / root) * (over < 5 ? over - (over * over) / 10 : 2.5);
}

/** How far a stretch this long swings (m). */
export function swingFor(len: number): number {
  return (PIPE.bend * len * len) / (2 * Math.PI * Math.PI);
}

/** The line's swing at z. */
export function swingAt(p: Pipe, z: number): number {
  if (z <= p.z0 || z >= p.z1) return 0;
  const s = dsin((Math.PI * (z - p.z0)) / (p.z1 - p.z0));
  return p.swing * s * s;
}

/** The walls outside its bend, in order down it. */
export function pipeWalls(p: Pipe): PipeWall[] {
  const len = p.z1 - p.z0;
  const far: 1 | -1 = p.swing > 0 ? 1 : -1;
  const near: 1 | -1 = far > 0 ? -1 : 1;
  // (A short stretch's first and last parts are over before a rider is up them: it has the one wall.)
  if (len < 220) return [{ z0: p.z0 + len * 0.2, z1: p.z0 + len * 0.84, side: far }];
  const all: PipeWall[] = [
    { z0: p.z0 + len * 0.1, z1: p.z0 + len * 0.27, side: near },
    { z0: p.z0 + len * 0.3, z1: p.z0 + len * 0.7, side: far },
    { z0: p.z0 + len * 0.73, z1: p.z0 + len * 0.92, side: near },
  ];
  return all.filter((w) => w.z1 > p.z0 + p.into + 12);
}
