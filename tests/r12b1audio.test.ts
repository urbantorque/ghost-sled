import { describe, expect, it } from 'vitest';
import type { Beat } from '../src/game/beats';
import { Mood } from '../src/sim/chaos';
import type { Bank } from '../src/audio/buffers';
import type { Bus } from '../src/audio/graph';
import { Sfx } from '../src/audio/sfx';
import { styleFor } from '../src/audio/theory';
import { type Voice, VoicePool } from '../src/audio/voices';

// Round 12, the b1 lane (notes/r12-b1.md), the critics' review: a close finish's sound. Its verdict says a dead heat is
// yours, as the placing does, and a new run ends its held note and its verdict still to come. On audiopool.test.ts's stub
// AudioContext, which only keeps the clock.

class Param {
  value = 0;
  automationRate = 'a-rate';
  setValueAtTime(): this {
    return this;
  }
  linearRampToValueAtTime(): this {
    return this;
  }
  exponentialRampToValueAtTime(): this {
    return this;
  }
  setTargetAtTime(): this {
    return this;
  }
  cancelScheduledValues(): this {
    return this;
  }
}

class Node {
  gain = new Param();
  pan = new Param();
  frequency = new Param();
  detune = new Param();
  Q = new Param();
  playbackRate = new Param();
  type = '';
  buffer: unknown = null;
  loop = false;
  connect(): void {}
  disconnect(): void {}
  start(): void {}
  stop(): void {}
  setPeriodicWave(): void {}
}

(globalThis as unknown as { AudioNode: unknown }).AudioNode ??= Node;

function rig(): { sfx: Sfx; ctx: { currentTime: number }; flushTo: (t: number) => void } {
  const make = () => new Node();
  const ctx = { currentTime: 0, sampleRate: 48000, createGain: make, createStereoPanner: make, createOscillator: make, createBufferSource: make, createBiquadFilter: make } as unknown as BaseAudioContext & { currentTime: number };
  const buf = { duration: 1 } as AudioBuffer;
  const bank = { white: buf, pink: buf, brown: buf, hatNoise: buf, kickNoise: buf, clickNoise: buf, grain: buf, jingle: buf, impulse: buf, warmSaw: {} } as unknown as Bank;
  const node = new Node() as unknown as AudioNode;
  const pool = new VoicePool(ctx, bank, 64);
  const bus = { dry: node, wet: node, duck() {}, duckSeq() {} } as unknown as Bus;
  const sfx = new Sfx(ctx, pool, bus, () => styleFor(Mood.None), null);
  const flushTo = (t: number): void => {
    for (let x = ctx.currentTime; x <= t; x += 0.025) {
      ctx.currentTime = x;
      sfx.flush(x);
    }
  };
  return { sfx, ctx, flushTo };
}

const finish = (gap: number): Beat => ({ type: 'finish', tick: 0, bonus: 0, seconds: 60, rank: 1, of: 4, close: { id: 2, name: 'G2', kind: 'pool', gap } }) as Beat;

describe("a close finish's sound (sfx.ts)", () => {
  it('calls a dead heat yours, as the placing does (a rider on the same tick is behind you, standing.ts)', () => {
    for (const [gap, word] of [[0, 'won'], [0.2, 'won'], [-0.2, 'lost']] as const) {
      const { sfx } = rig();
      sfx.frame();
      sfx.beat(finish(gap), 0.01);
      expect(sfx.cues[`finish.close.${word}`]).toBe(1);
    }
  });

  it('a new run ends its held note and its verdict still to come', () => {
    // The verdict's parts queued on the held note's voice, each marked as it is built.
    const queued = (sfx: Sfx, v: Voice): number[] => {
      const built: number[] = [];
      for (const j of (sfx as unknown as { jobs: Array<{ t: number; v: Voice | null; fn: (t: number) => void }> }).jobs) {
        if (j.v !== v) continue;
        const fn = j.fn;
        j.fn = (t) => {
          built.push(t);
          fn(t);
        };
      }
      return built;
    };
    const ride = (reset: boolean): { v: Voice; built: number[]; parts: number } => {
      const { sfx, ctx, flushTo } = rig();
      sfx.frame();
      sfx.beat(finish(0.2), 0.01);
      const v = (sfx as unknown as { closeVoice: Voice | null }).closeVoice!;
      expect(v).not.toBeNull();
      expect(v.dead).toBe(false);
      flushTo(0.5);
      ctx.currentTime = 0.5;
      const built = queued(sfx, v);
      const parts = (sfx as unknown as { jobs: Array<{ v: Voice | null }> }).jobs.filter((j) => j.v === v).length;
      if (reset) {
        sfx.reset();
        expect(v.dead).toBe(true);
        expect((sfx as unknown as { closeVoice: Voice | null }).closeVoice).toBeNull();
      }
      flushTo(3);
      return { v, built, parts };
    };
    // Ridden on, its verdict's two bells ring (queued 2.3 s on); a new run at 0.5 s drops both, never built.
    const on = ride(false);
    expect(on.parts).toBe(2);
    expect(on.built).toHaveLength(2);
    const reset = ride(true);
    expect(reset.parts).toBe(2);
    expect(reset.built).toHaveLength(0);
  });
});
