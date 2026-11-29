import type { Course } from '../sim/course';
import type { Clearing } from './dressing';
import type { Detail } from './postfx/tiers';
import { ledgeAt, standable, visualGround } from './ground';

// Round 10, the load lane: where Lanternfall's canal lies, known before its world has loaded. Lanternfall's world
// (lanternworld.ts) is a chunk of its own now, fetched the first time its course is drawn, as round 9's new mountains'
// are, but the forest keeps the canal's ground clear from the first chunk it builds (props.ts asks through world.ts), so
// the reaches are laid here, from the course alone, as oldrunplan.ts lays the Old Run's clearings. The world lays the
// same reaches from here and builds the canal on them.

/** The canal's reaches lie this far past the edge, and are this wide (m). */
export const CANAL_E = 13;
export const CANAL_W = 6.5;

export interface Reach {
  /** Samples down the reach: sim x, world y of the water, sim z. */
  pts: Array<[number, number, number]>;
  side: number;
  z0: number;
  z1: number;
}

/** The canal down the open stretches of the Lamp Road, on the bank past the shoulder a sled may ride, wherever a set
 *  piece does not keep the ground (`kept`). None off Lanternfall, and none on Low (it has no canal). */
export function canalReaches(c: Course, detail: Detail, kept: (x: number, z: number) => boolean): Reach[] {
  if (c.biome !== 'lantern' || !c.cloud || detail === 'low') return [];
  const reaches: Reach[] = [];
  let cur: Reach | null = null;
  const cl = c.cloud;
  for (let z = cl.z1 + 200; z < c.finishZ - 620; z += 6) {
    const sec = c.section(z);
    const ok = (sec.kind === 'fork' || sec.kind === 'bowl' || sec.kind === 'benches' || sec.kind === 'cruise' || sec.kind === 'treerun') && z > sec.z0 + 14 && z < sec.z1 - 14 && !ledgeAt(c, z, 30);
    const side = sec.side;
    const x = c.centerX(z) + side * (c.halfWidth(z) + CANAL_E);
    // (An open bank, not a walled one: the shoulder a sled may ride is at most ten metres, and the canal lies
    // past it. The first cut asked for a shoulder wider than the canal's far kerb, which no metre of the
    // course has, so the river of lights was never built.)
    if (ok && standable(c, z, CANAL_E) && !kept(x, z) && c.edgeLimit(z) >= 7) {
      if (!cur || cur.side !== side) {
        cur = { pts: [], side, z0: z, z1: z };
        reaches.push(cur);
      }
      // Level water: the lowest of the ground across the channel, so its uphill kerb is a step.
      let y = Infinity;
      for (const u of [-0.5, 0, 0.5]) y = Math.min(y, visualGround(c, x + u * CANAL_W, z));
      cur.pts.push([x, y - 0.25, z]);
      cur.z1 = z;
    } else cur = null;
  }
  return reaches.filter((r) => r.pts.length > 8);
}

/** Ground the canal keeps clear of the forest between z0 and z1. */
export function canalClearings(reaches: readonly Reach[], z0: number, z1: number, out: Clearing[]): void {
  for (const r of reaches) if (r.z1 >= z0 - 10 && r.z0 <= z1 + 10) out.push({ side: r.side, e: CANAL_E, z0: r.z0 - 4, z1: r.z1 + 4, w: CANAL_W / 2 + 4 });
}
