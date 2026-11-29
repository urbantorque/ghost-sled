import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ChaseCamera } from '../src/render/camera';
import { underShoulder } from '../src/render/trailforms';

// Round 10 (the hud lane): the view ahead. Through a hard carve and a wall ride the chase lens holds the distance and
// the height it keeps on a straight, so the rider stays its size in the frame and the course shows over the hat
// (notes/r10-sketch.md 3: the lens stepped in on carves and the rider and a trail hid the road ahead).

/** Rides the lens down a straight, then round a hard carve; returns the lens's horizontal distance and height over the
 *  rider on the straight and their extremes through the carve. */
function carve(o: { wall?: number; aspect?: number; rate?: number } = {}) {
  const cam = new ChaseCamera();
  cam.setAspect(o.aspect ?? 16 / 9);
  cam.ground = () => 0;
  cam.mode = 'chase';
  const pos = new Vector3(0, 0, -100);
  const dir = new Vector3(0, 0, -1);
  const v = 26;
  const dt = 1 / 60;
  const at = () => ({ d: Math.hypot(cam.camera.position.x - pos.x, cam.camera.position.z - pos.z), y: cam.camera.position.y - pos.y });
  for (let i = 0; i < 180; i++) {
    pos.addScaledVector(dir, v * dt);
    cam.update({ pos, dir, speed: v, steer: 0, airborne: false, boost: 0 }, dt);
  }
  const straight = at();
  let minD = Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const rate = o.rate ?? 1.3;
  for (let i = 0; i < 90; i++) {
    const a = Math.atan2(dir.x, -dir.z) + rate * dt;
    dir.set(Math.sin(a), 0, -Math.cos(a));
    pos.addScaledVector(dir, v * dt);
    cam.update({ pos, dir, speed: v, steer: 1, airborne: false, boost: 0, wall: o.wall ?? 0 }, dt);
    const n = at();
    minD = Math.min(minD, n.d);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  return { straight, minD, minY, maxY };
}

describe('the view ahead', () => {
  it('holds the straight-line distance through a hard carve (it stepped in by over a metre)', () => {
    const r = carve();
    expect(r.minD).toBeGreaterThanOrEqual(r.straight.d * 0.97);
  });

  it('holds its height through a hard carve, never dropping toward the snow', () => {
    const r = carve();
    expect(r.minY).toBeGreaterThanOrEqual(r.straight.y - 0.02);
  });

  it('holds its distance on a wall ride too, the horizon still leaning with the bank', () => {
    const r = carve({ wall: 1 });
    expect(r.minD).toBeGreaterThanOrEqual(r.straight.d * 0.97);
  });

  it('holds it on a phone held upright', () => {
    const r = carve({ aspect: 390 / 844 });
    expect(r.minD).toBeGreaterThanOrEqual(r.straight.d * 0.97);
  });

  it('draws a trail under the rider’s shoulder line in a soft ceiling, and leaves anything under it be', () => {
    // The sled at 10 m: the line is 1.05 m over it.
    expect(underShoulder(10.5, 10)).toBe(10.5);
    expect(underShoulder(11.05, 10)).toBeCloseTo(11.05, 6);
    // A flake thrown to 2 m over the sled is drawn 1.29 m over it.
    expect(underShoulder(12, 10)).toBeCloseTo(11.2875, 6);
  });
});
