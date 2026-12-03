import { describe, expect, it } from 'vitest';
import { LandingAid } from '../src/render/landing';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import type { Snap } from '../src/game/run';

// Round 11 (the perf2 lane): the touchdown march asks the ground once a block while the sled stands well clear of it
// (landing.ts MARCH_BLOCK, MARCH_CLEAR). It must find the touchdown a tick at a time did, to the tick, over every
// mountain's real ground: kickers, ledges, the Old Run's walls, the Labyrinth and Gablefall's roofs among them.

/** Round 10's march, a tick at a time. */
function tickByTick(c: ReturnType<typeof courseFor>, s: Snap, gravity: number): number {
  let px = s.x;
  let py = s.y;
  let pz = s.z;
  let vy = s.vy;
  const step = 1 / 60;
  for (let t = 0; t < 5; t += step) {
    vy -= gravity * step;
    px += s.vx * step;
    py += vy * step;
    pz += s.vz * step;
    if (py <= c.ground(px, pz)) return t + step;
  }
  return Infinity;
}

function snapAt(x: number, y: number, z: number, vx: number, vy: number, vz: number): Snap {
  return { x, y, z, vx, vy, vz, heading: 0, airYaw: 0, airPitch: 0, lean: 0, speed: Math.hypot(vx, vz), steer: 0, carve: 0, slip: 0, boostGlow: 0, wobble: 0, flow: 0, grounded: false, drifting: false, driftDir: 0, driftTier: 0, driftCharge: 0, action: false, drafting: false, onIce: false, crashed: false, finished: false };
}

describe('the touchdown march (round 11, perf2)', () => {
  it('finds the same touchdown as a tick at a time, on every mountain', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const gravity = 22;
    let compared = 0;
    let landed = 0;
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      const aid = new LandingAid(c);
      for (let i = 0; i < 1500; i++) {
        const z = 40 + rnd() * Math.max(100, (c.finishZ ?? 4000) - 200);
        const x = c.safeX(z) + (rnd() - 0.5) * 8;
        const y = c.ground(x, z) + 0.2 + rnd() * rnd() * 14;
        const v = 18 + rnd() * 24;
        const yaw = (rnd() - 0.5) * 0.6;
        const s = snapAt(x, y, z, Math.sin(yaw) * v, -4 + rnd() * 16, Math.cos(yaw) * v);
        aid.update(s, gravity, 30, 1 / 60, false);
        const want = tickByTick(c, s, gravity);
        expect(aid.timeToLand, `${m.id} z ${z.toFixed(1)}`).toBe(want);
        compared++;
        if (want < Infinity) landed++;
      }
    }
    expect(compared).toBe(MOUNTAINS.length * 1500);
    expect(landed).toBeGreaterThan(compared * 0.9);
  });
});
