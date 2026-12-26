import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { InputController } from '../src/game/input';
import { mirrorKey, mirrorSteer } from '../src/game/modes';
import { LabelBatch } from '../src/render/labels';
import { builtLetters, setLetteringMirror } from '../src/render/lettering';
import { STEER_CENTER } from '../src/sim/input';
import { Color } from 'three';

// Round 8, the modes lane: the Long Night (whole mountains back to back, what a rider holds at one line carried into
// the next, chaos rising leg by leg, a best depth) and the mirror mountains (the picture and the steering flipped, the
// sim untouched, the words that would read backwards built turned over to meet the flip).

describe('mirror mountains', () => {
  it('reads the steer the other way about the centre, and back again', () => {
    for (let s = 0; s <= 8; s++) {
      expect(mirrorSteer(mirrorSteer(s))).toBe(s);
      expect(mirrorSteer(s) - STEER_CENTER).toBe(STEER_CENTER - s);
    }
    expect(mirrorKey('sakura')).toBe('mirror:sakura');
  });

  it('the input sends the sim the mirrored steer only on a mirrored run', () => {
    const key = (type: string, code: string): Event => Object.assign(new Event(type), { code, repeat: false, preventDefault() {} });
    (globalThis as { window?: unknown }).window = Object.assign(new EventTarget(), { innerWidth: 1280, innerHeight: 720 });
    const input = new InputController(new EventTarget() as unknown as HTMLElement);
    window.dispatchEvent(key('keydown', 'ArrowRight'));
    const plain = input.sample().steer;
    expect(plain).toBeGreaterThan(STEER_CENTER);
    input.mirrored = true;
    const flipped = input.sample().steer;
    expect(flipped).toBeLessThan(STEER_CENTER);
    window.dispatchEvent(key('keyup', 'ArrowRight'));
    expect(input.sample().steer).toBe(STEER_CENTER);
    input.dispose();
  });

  it('a board built on a mirrored run is in mirror writing: its letters in the other order, each one turned over', () => {
    const ink = new Color('#121933');
    const mid = (g: { computeBoundingBox(): void; boundingBox: Box3 | null }): number => {
      g.computeBoundingBox();
      return g.boundingBox!.getCenter(new Vector3()).x;
    };
    // The F's weight is its stem, at the left of its box; turned over it is at the right.
    const lean = (g: { getAttribute(n: string): { count: number; getX(i: number): number } }, box: Box3): number => {
      const p = g.getAttribute('position');
      let s = 0;
      for (let i = 0; i < p.count; i++) s += p.getX(i);
      return s / p.count - box.getCenter(new Vector3()).x;
    };
    setLetteringMirror(false);
    const plain = builtLetters('FIN', 0, 0, 0.5, ink);
    expect(setLetteringMirror(true)).toBe(true);
    const mirror = builtLetters('FIN', 0, 0, 0.5, ink);
    expect(setLetteringMirror(true)).toBe(false);
    setLetteringMirror(false);
    expect(mirror).toHaveLength(3);
    // Turned over with the picture, each letter stands where the plain board has it: the last letter first.
    for (let i = 0; i < 3; i++) expect(-mid(mirror[i])).toBeCloseTo(mid(plain[2 - i]), 3);
    const boxOf = (g: (typeof plain)[number]): Box3 => {
      g.computeBoundingBox();
      return g.boundingBox!.clone();
    };
    // The mirrored board's first slot holds an N (its outline the plain N's turned over: N is its own mirror image
    // only when turned about both axes), its last an F with its stem on the right.
    const fPlain = lean(plain[0], boxOf(plain[0]));
    const fMirror = lean(mirror[2], boxOf(mirror[2]));
    expect(fPlain).toBeLessThan(0);
    expect(fMirror).toBeGreaterThan(0);
  });

  it('the labels are drawn turned back over a flipped canvas', () => {
    const b = new LabelBatch();
    expect(b.flipped).toBe(false);
    b.setFlip(true);
    expect(b.flipped).toBe(true);
    b.setFlip(false);
    expect(b.flipped).toBe(false);
    b.dispose();
  });
});
