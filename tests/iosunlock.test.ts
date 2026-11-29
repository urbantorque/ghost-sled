import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../src/audio/engine';

// Round 10 (the cg lane): iOS brings a stopped audio context back only inside a gesture it counts as activation, a
// touch's touchend or pointerup (https://docs.crazygames.com/requirements/technical/). From the first unlock on, the
// engine listens for both and resumes a context that is not running; a running one is left alone. Only a real iPhone
// shows the interruption itself (a call, the app switcher): this holds the wiring.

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
  cancelAndHoldAtTime(): this {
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
  offset = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  type = '';
  buffer: unknown = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  onended: unknown = null;
  connect<T>(d: T): T {
    return d;
  }
  disconnect(): void {}
  start(): void {}
  stop(): void {}
  setPeriodicWave(): void {}
}

(globalThis as unknown as { AudioNode: unknown }).AudioNode ??= Node;

class StubBuffer {
  readonly numberOfChannels: number;
  readonly duration: number;
  private readonly data: Float32Array[];
  constructor(ch: number, readonly length: number, readonly sampleRate: number) {
    this.numberOfChannels = ch;
    this.duration = length / sampleRate;
    this.data = Array.from({ length: ch }, () => new Float32Array(length));
  }
  getChannelData(i: number): Float32Array {
    return this.data[i];
  }
}

class StubCtx {
  static last: StubCtx | null = null;
  state: 'running' | 'suspended' | 'interrupted' | 'closed' = 'running';
  currentTime = 0;
  readonly sampleRate = 48000;
  readonly destination = new Node();
  resumes = 0;
  constructor() {
    StubCtx.last = this;
  }
  addEventListener(): void {}
  createGain = (): Node => new Node();
  createBiquadFilter = (): Node => new Node();
  createBufferSource = (): Node => new Node();
  createConvolver = (): Node => new Node();
  createDynamicsCompressor = (): Node => new Node();
  createOscillator = (): Node => new Node();
  createStereoPanner = (): Node => new Node();
  createPeriodicWave = (): object => ({});
  createBuffer = (ch: number, len: number, sr: number): StubBuffer => new StubBuffer(ch, len, sr);
  resume(): Promise<void> {
    this.resumes++;
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

const heard = new Map<string, Array<() => void>>();
let engine: AudioEngine | null = null;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  heard.clear();
  (globalThis as unknown as { AudioContext: unknown }).AudioContext = StubCtx;
  vi.stubGlobal('addEventListener', (type: string, fn: () => void) => {
    const list = heard.get(type) ?? [];
    list.push(fn);
    heard.set(type, list);
  });
});

afterEach(() => {
  engine?.dispose();
  engine = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (globalThis as unknown as { AudioContext?: unknown }).AudioContext;
});

const fire = (type: string): void => {
  for (const fn of heard.get(type) ?? []) fn();
};

describe('the iOS unlock', () => {
  it('listens for touchend and pointerup from the first unlock, once', () => {
    engine = new AudioEngine();
    expect(heard.size).toBe(0);
    engine.unlock();
    engine.unlock();
    expect(heard.get('touchend')).toHaveLength(1);
    expect(heard.get('pointerup')).toHaveLength(1);
  });

  it('resumes an interrupted or suspended context on a touch release, and leaves a running one alone', () => {
    engine = new AudioEngine();
    engine.unlock();
    const ctx = StubCtx.last!;
    const before = ctx.resumes;
    fire('touchend');
    fire('pointerup');
    expect(ctx.resumes).toBe(before);
    ctx.state = 'interrupted';
    fire('touchend');
    expect(ctx.resumes).toBe(before + 1);
    ctx.state = 'suspended';
    fire('pointerup');
    expect(ctx.resumes).toBe(before + 2);
  });

  it('keeps a muted context parked (the SDK or an ad muted it) and does nothing once disposed', () => {
    engine = new AudioEngine();
    engine.unlock();
    const ctx = StubCtx.last!;
    engine.setMuted('sdk', true);
    vi.advanceTimersByTime(5000);
    ctx.state = 'suspended';
    const before = ctx.resumes;
    fire('touchend');
    expect(ctx.resumes).toBe(before);
    engine.setMuted('sdk', false);
    const lifted = ctx.resumes;
    engine.dispose();
    ctx.state = 'suspended';
    fire('touchend');
    expect(ctx.resumes).toBe(lifted);
  });
});
