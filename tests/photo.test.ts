import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PHOTO_REACH, PhotoRig } from '../src/render/camera';
import { cine } from '../src/render/cine';
import { cropAround } from '../src/game/photoshoot';
import { photoName } from '../src/ui/photo';

// Round 8, the photo lane. Photo mode's lens turns round the rider, never stands in the snow, a rock or a tree, and
// opens on the frame the run was held on; the album keeps a frame of each sticker from the run it happened in, taken
// as the moment happens and matched to what the run earned once it is settled.

/** A slope falling toward -z (three.js), a rock wall at x > 8 and a tree at (-4, -10). */
const ground = (_x: number, z: number) => z * 0.3;
const world = {
  ground,
  surface: (x: number, z: number) => (x > 8 ? ground(x, z) + 6 : ground(x, z)),
  blocked: (x: number, z: number, r: number) => Math.hypot(x + 4, z + 10) < r,
};

function rigAt(cam: Vector3, feet = new Vector3(0, ground(0, 0), 0)): { rig: PhotoRig; camera: PerspectiveCamera; feet: Vector3 } {
  const rig = new PhotoRig(world);
  const camera = new PerspectiveCamera(60, 16 / 9, 0.3, 5000);
  camera.position.copy(cam);
  camera.lookAt(feet.x, feet.y + 0.9, feet.z);
  rig.begin(camera, feet);
  rig.reduced = true;
  return { rig, camera, feet };
}

describe('photo mode: the lens', () => {
  it('opens on the frame the run was held on', () => {
    const start = new Vector3(0.5, 2.6, 6);
    const { rig, camera, feet } = rigAt(start);
    rig.frame(camera, feet);
    expect(camera.position.distanceTo(start)).toBeLessThan(1e-6);
    expect(camera.fov).toBeCloseTo(60, 6);
  });

  it('turns round the rider at the distance set, and back to the first frame on reset', () => {
    const start = new Vector3(0, 2.6, 6);
    const { rig, camera, feet } = rigAt(start);
    rig.orbit(Math.PI / 2, 0);
    rig.frame(camera, feet);
    const pivot = feet.clone().add(new Vector3(0, 0.9, 0));
    expect(camera.position.distanceTo(pivot)).toBeCloseTo(start.distanceTo(pivot), 4);
    expect(camera.position.x).toBeGreaterThan(5);
    rig.reset();
    rig.frame(camera, feet);
    expect(camera.position.distanceTo(start)).toBeLessThan(1e-4);
  });

  it('keeps its reach: near and far, the pivot within its leash, the lens within its width and tilt', () => {
    const { rig, camera, feet } = rigAt(new Vector3(0, 2, 6));
    rig.dolly(100);
    expect(rig.dist).toBe(PHOTO_REACH.far);
    rig.dolly(0.0001);
    expect(rig.dist).toBe(PHOTO_REACH.near);
    for (let i = 0; i < 50; i++) rig.move(1, 0);
    expect(rig.pan.length()).toBeLessThanOrEqual(PHOTO_REACH.pan + 1e-6);
    rig.setFov(5);
    expect(rig.fov).toBe(PHOTO_REACH.fovLo);
    rig.setRoll(2);
    expect(rig.roll).toBe(PHOTO_REACH.roll);
    rig.orbit(0, 10);
    expect(rig.pitch).toBe(PHOTO_REACH.pitchHi);
    rig.orbit(Number.NaN, 1);
    rig.dolly(Number.NaN);
    rig.frame(camera, feet);
    expect(Number.isFinite(camera.position.x + camera.position.y + camera.position.z)).toBe(true);
  });

  it('never stands in the snow: looking up from under the rider, the lens rides over the slope', () => {
    const { rig, camera, feet } = rigAt(new Vector3(0, 2, 6));
    rig.orbit(0, -10);
    rig.dolly(100);
    for (let a = 0; a < 16; a++) {
      rig.orbit((Math.PI * 2) / 16, 0);
      rig.frame(camera, feet);
      expect(camera.position.y).toBeGreaterThanOrEqual(ground(camera.position.x, camera.position.z) + 0.44);
    }
  });

  it('stops short of rock and of a tree, never through either', () => {
    // Toward the wall (+x): the arm ends before x = 8.
    const { rig, camera, feet } = rigAt(new Vector3(6, 1.2, 0));
    rig.dolly(100);
    rig.frame(camera, feet);
    expect(camera.position.x).toBeLessThan(8);
    expect(rig.arm).toBeLessThan(PHOTO_REACH.far);
    // Toward the tree at (-4, -10): the lens stops on the near side of the trunk.
    const t = rigAt(new Vector3(-2, 1.4, -5));
    t.rig.dolly(100);
    t.rig.frame(t.camera, t.feet);
    expect(Math.hypot(t.camera.position.x + 4, t.camera.position.z + 10)).toBeGreaterThan(0.6);
    expect(t.camera.position.distanceTo(t.feet)).toBeLessThan(Math.hypot(4, 10));
  });

  it('a pivot carried into rock does not go', () => {
    const { rig } = rigAt(new Vector3(0, 2, 6));
    for (let i = 0; i < 40; i++) rig.move(0.2, 0);
    // The pan's x keeps the pivot short of the wall at x = 8.
    expect(rig.pan.x).toBeLessThan(8);
  });

  it('draws a still camera: no letterbox, no motion blur, depth of field only when asked', () => {
    const { rig, camera, feet } = rigAt(new Vector3(0, 2, 6));
    cine.letterbox = 1;
    cine.motionBlur = 0.5;
    rig.frame(camera, feet);
    expect(cine.letterbox).toBe(0);
    expect(cine.motionBlur).toBe(0);
    expect(cine.dof).toBe(0);
    rig.focus = true;
    rig.frame(camera, feet);
    expect(cine.dof).toBeGreaterThan(0);
    expect(cine.focus).toBeCloseTo(camera.position.distanceTo(feet.clone().setY(feet.y + 0.9)), 4);
  });
});

describe('photo mode: the file', () => {
  it("names a photo for the game, the mountain and the moment, so a folder sorts by when", () => {
    const at = new Date(2026, 10, 22, 9, 5, 7);
    expect(photoName('Pinecrest', at)).toBe('ghost-sled-pinecrest-20261122-090507.png');
    expect(photoName("Ember Peak's Daily", at, true)).toBe('ghost-sled-ember-peak-s-daily-20261122-090507-card.png');
  });

  it("crops a picture round the rider, at the shape asked for, inside the picture", () => {
    const a = cropAround(1280, 720, 640, 500);
    expect(a.w / a.h).toBeCloseTo(1.6, 6);
    expect(a.y + a.h).toBeLessThanOrEqual(720);
    const tall = cropAround(780, 1688, 390, 1100);
    expect(tall.w).toBe(780);
    expect(tall.y).toBeGreaterThan(0);
    expect(tall.y + tall.h).toBeGreaterThanOrEqual(1100);
    const edge = cropAround(1280, 720, 1270, 10);
    expect(edge.x + edge.w).toBeLessThanOrEqual(1280 + 1e-9);
    expect(edge.x).toBeGreaterThanOrEqual(0);
    // Closer on the rider, and never into a letterbox's bars (12% of the height each).
    const bars = 720 * 0.12;
    const lb = cropAround(1280, 720, 640, 700, 1.6, 0.62, bars, 720 - bars);
    expect(lb.y).toBeGreaterThanOrEqual(bars);
    expect(lb.y + lb.h).toBeLessThanOrEqual(720 - bars + 1e-9);
    expect(lb.h).toBeCloseTo((720 - 2 * bars) * 0.62, 6);
  });
});

