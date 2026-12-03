import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { getPalette } from '../src/render/palette';
import { SetPieces, type Site } from '../src/render/landmarks';
import { mergePiece, pieceFor } from '../src/render/landmarkKit';

// Round 11, the smooth3 lane: a piece needed now is made a share of it a frame (landmarks.ts makeSome), never whole in
// one: with no time to spare a frame makes its layout, then one step a frame, then its merge alone; and what it makes is
// the piece made at once, to the bit.

type Inside = {
  makeSome(site: Site, ms: number): boolean;
  built: Map<number, BufferGeometry>;
  plan: { planned: Site[]; flyTo(z: number): void };
  ctxFor(site: Site): Parameters<typeof pieceFor>[1];
  drawn(site: Site): boolean;
};

const make = (): { sp: SetPieces; inside: Inside } => {
  const m = MOUNTAINS[0];
  const c = courseFor(m.seed);
  const sp = new SetPieces(c, getPalette(c.biome, Mood.None), Mood.None, 'high', true);
  return { sp, inside: sp as unknown as Inside };
};

describe('a set piece made a share a frame', () => {
  it('with no time to spare: its layout, each step, then its merge, each a call of its own', () => {
    const { inside } = make();
    inside.plan.flyTo(400);
    const site = inside.plan.planned.find((s) => s.flown && inside.drawn(s));
    expect(site).toBeDefined();
    const s = site as Site;
    const steps = pieceFor(s.kind, inside.ctxFor(s)).steps.length;
    let calls = 0;
    while (!inside.makeSome(s, 0)) {
      calls++;
      expect(calls).toBeLessThan(steps + 2);
    }
    calls++;
    expect(calls).toBe(steps + 2);
    expect(inside.built.has(s.n)).toBe(true);
    // (Made again: a call once it is made does nothing.)
    expect(inside.makeSome(s, 0)).toBe(true);
  });

  it('is the piece made at once, to the bit', () => {
    const { inside } = make();
    inside.plan.flyTo(400);
    const s = inside.plan.planned.find((q) => q.flown && inside.drawn(q)) as Site;
    let calls = 0;
    while (!inside.makeSome(s, 2) && calls < 500) calls++;
    const got = inside.built.get(s.n) as BufferGeometry;
    const piece = pieceFor(s.kind, inside.ctxFor(s));
    const want = mergePiece(piece.steps.flatMap((step) => step()));
    expect(Object.keys(got.attributes).sort()).toEqual(Object.keys(want.attributes).sort());
    for (const k of Object.keys(want.attributes)) {
      const a = got.getAttribute(k).array as Float32Array;
      const b = want.getAttribute(k).array as Float32Array;
      expect(a.length).toBe(b.length);
      expect(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength))).toBe(true);
    }
  });

  it("a run's start pieces: makeStartPiece is asked again while one is due, and all are made", () => {
    const { sp } = make();
    let frames = 0;
    while (sp.makeStartPiece() && sp.startPieceDue) {
      frames++;
      expect(frames).toBeLessThan(2000);
    }
    expect(sp.startPieceDue).toBe(false);
  });
});
