import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { getPalette } from '../src/render/palette';
import { SetPieces, type Site } from '../src/render/landmarks';
import { mergePiece, pieceFor, rnd, seed } from '../src/render/landmarkKit';
import { PieceMerge } from '../src/render/piecemerge';

// Round 11, the smooth3 lane: a piece needed now is made a share of it a frame (landmarks.ts makeSome), never whole in
// one: with no time to spare a frame makes its layout, then one step a frame, then its merge a slice a frame
// (piecemerge.ts); and what it makes is the piece made at once, to the bit.

type Inside = {
  makeSome(site: Site, ms: number): boolean;
  queue: Array<{ site: Site; step: number }>;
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
    // (The layout, alone.)
    expect(inside.makeSome(s, 0)).toBe(false);
    const b = inside.queue.find((q) => q.site.n === s.n);
    expect(b?.step).toBe(0);
    // (Then a step a call.)
    for (let k = 1; k <= steps; k++) {
      expect(inside.makeSome(s, 0)).toBe(false);
      expect(b?.step).toBe(k);
    }
    // (Then the merge, a slice a call, until it is made.)
    let calls = 0;
    while (!inside.makeSome(s, 0)) {
      calls++;
      expect(calls).toBeLessThan(400);
    }
    expect(calls).toBeGreaterThan(0);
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

  it("a merge a slice at a time is mergePiece's, to the bit: every kind of piece, every mountain that has them", () => {
    const same = (got: BufferGeometry, want: BufferGeometry): void => {
      // (In the same order: three's merge keeps the first part's.)
      expect(Object.keys(got.attributes)).toEqual(Object.keys(want.attributes));
      for (const k of Object.keys(want.attributes)) {
        const x = got.getAttribute(k);
        const y = want.getAttribute(k);
        expect([x.itemSize, x.normalized, x.array.constructor]).toEqual([y.itemSize, y.normalized, y.array.constructor]);
        const a = x.array as Float32Array;
        const b = y.array as Float32Array;
        expect(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength))).toBe(true);
      }
      expect(got.index).toBe(null);
      expect(got.boundingSphere?.center.toArray()).toEqual(want.boundingSphere?.center.toArray());
      expect(got.boundingSphere?.radius).toBe(want.boundingSphere?.radius);
    };
    const kinds = new Set<string>();
    for (const m of MOUNTAINS.slice(0, 5)) {
      const c = courseFor(m.seed);
      const sp = new SetPieces(c, getPalette(c.biome, Mood.None), Mood.None, m.id === 'frostfang' ? 'low' : 'high', true);
      const inside = sp as unknown as Inside;
      inside.plan.flyTo(c.finishZ + 400);
      const seen = new Set<string>();
      for (const s of inside.plan.planned) {
        if (!s.flown || seen.has(s.kind)) continue;
        seen.add(s.kind);
        kinds.add(s.kind);
        // (The same parts, copied before either merge: a piece made twice is not always the same piece, Sakura's pagoda's
        // colours.)
        const parts = pieceFor(s.kind, inside.ctxFor(s)).steps.flatMap((step) => step());
        const again = parts.map((q) => q.clone());
        const twice = parts.map((q) => q.clone());
        const want = mergePiece(parts);
        // (No time at all: a slice a call.)
        const m0 = new PieceMerge(again);
        let g: BufferGeometry | null = null;
        let calls = 0;
        while (!(g = m0.run(0))) calls++;
        same(g, want);
        expect(calls).toBeGreaterThan(3);
        // (All the time in the world: at once.)
        same(new PieceMerge(twice).run(Infinity) as BufferGeometry, want);
      }
    }
    expect(kinds.has('finish')).toBe(true);
    expect(kinds.size).toBeGreaterThan(8);
  });

  // Round 11, the smooth4 lane: a piece made twice is the same piece, whatever the shared random stream held before it
  // (a piece evicted and made again, KEEP_BUILT; a moody start's remake). Sakura's pagoda read the stream unseeded, so
  // it came back in other colours.
  it('a piece made twice is the same piece, to the bit: every kind, every mountain that has them', () => {
    const kinds = new Set<string>();
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      for (const tier of ['high', 'low'] as const) {
        const sp = new SetPieces(c, getPalette(c.biome, Mood.None), Mood.None, tier, true);
        const inside = sp as unknown as Inside;
        inside.plan.flyTo(c.finishZ + 400);
        const seen = new Set<string>();
        for (const s of inside.plan.planned) {
          if (!s.flown || seen.has(s.kind)) continue;
          seen.add(s.kind);
          kinds.add(s.kind);
          // (The stream left somewhere else before each: another mountain's piece made first.)
          seed(0x5eed + s.n);
          const a = mergePiece(pieceFor(s.kind, inside.ctxFor(s)).steps.flatMap((step) => step()));
          seed(0xbad + 7 * s.n);
          for (let i = 0; i < 13; i++) rnd();
          const b = mergePiece(pieceFor(s.kind, inside.ctxFor(s)).steps.flatMap((step) => step()));
          expect(Object.keys(a.attributes), `${m.id} ${tier} ${s.kind}`).toEqual(Object.keys(b.attributes));
          for (const k of Object.keys(a.attributes)) {
            const x = a.getAttribute(k).array as Float32Array;
            const y = b.getAttribute(k).array as Float32Array;
            expect(Buffer.from(x.buffer, x.byteOffset, x.byteLength).equals(Buffer.from(y.buffer, y.byteOffset, y.byteLength)), `${m.id} ${tier} ${s.kind} ${k}`).toBe(true);
          }
        }
      }
    }
    expect(kinds.has('pagoda')).toBe(true);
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
