import { type BufferGeometry, Color, CylinderGeometry } from 'three';
import { merge, part } from './flora';
import { box } from './landmarkKit';

// Round 10, the load lane: the paper lantern the set pieces' verbs and the climax both hang, apart from verbworld.ts so the
// climax (in the first script) keeps it while the verbs' world is a chunk of its own, loaded before a run.

/** A paper lantern: a bulged drum, pale so the instance's colour is its light, with a dark cap, foot and tassel. */
export function lanternGeo(sides: number): BufferGeometry {
  // (Four bands of paper between hoops: each band its own value, palest at the waist, so the drum has
  // ribs and a glowing belly.)
  const bands: BufferGeometry[] = [];
  const ys = [-0.33, -0.17, 0, 0.17, 0.33];
  const rad = (y: number): number => 0.34 * (1 + 0.36 * (1 - Math.min(1, Math.abs(y) / 0.33) ** 2));
  const tones = ['#D9A070', '#FFFFFF', '#FFF2DC', '#E2AC7C'];
  for (let b = 0; b < 4; b++) {
    const g = new CylinderGeometry(rad(ys[b + 1]), rad(ys[b]), ys[b + 1] - ys[b], sides, 1, true);
    g.translate(0, (ys[b] + ys[b + 1]) / 2, 0);
    bands.push(part(g, tones[b]));
  }
  const dark = new Color('#241C2A');
  return merge([...bands, box(0.4, 0.09, 0.4, dark, [0, 0.37, 0]), box(0.32, 0.07, 0.32, dark, [0, -0.36, 0]), box(0.06, 0.34, 0.06, new Color('#7A2A20'), [0, -0.56, 0])]);
}
