import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Round 12 (q2, the critics' second recheck k3): the mood's reveal holds the top until its last line lands, and the 1.5 s
// runs from there (the critics' recheck v4). Its lines' clock starts on the first animation frame after the card goes
// in, not at the append (reveal.ts: a run's first frame is often a long one), so the tail is counted from that frame.
// A real Reveal card in a real Notices, with reduced motion on and off: the media query is the page's own, stubbed
// before motion.ts reads it.
const mq = vi.hoisted(() => {
  const fns: Array<(e: { matches: boolean }) => void> = [];
  const q = {
    matches: false,
    addEventListener: (_type: string, f: (e: { matches: boolean }) => void): void => {
      fns.push(f);
    },
    set(on: boolean): void {
      q.matches = on;
      for (const f of fns) f({ matches: on });
    },
  };
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = globalThis;
  g.matchMedia = () => q;
  return q;
});

import { voice } from '../src/game/voice';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import type { RevealModel } from '../src/ui/contract';
import type { Hud } from '../src/ui/hud';
import { reduced } from '../src/ui/motion';
import { Notices } from '../src/ui/notices';
import { Reveal } from '../src/ui/reveal';
import { REVEAL_TIMING } from '../src/ui/timing';

/** Just enough DOM for a reveal card in the notice band: no layout and no element.animate. */
class FakeEl {
  className = '';
  textContent = '';
  innerHTML = '';
  parent: FakeEl | null = null;
  readonly children: FakeEl[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, unknown> = { setProperty: (): void => undefined };
  readonly classList = {
    add: (...cs: string[]): void => {
      for (const c of cs) if (!this.className.split(/\s+/).includes(c)) this.className = `${this.className} ${c}`.trim();
    },
    remove: (...cs: string[]): void => {
      this.className = this.className
        .split(/\s+/)
        .filter((c) => c !== '' && !cs.includes(c))
        .join(' ');
    },
    toggle: (c: string, on?: boolean): boolean => {
      const want = on ?? !this.className.split(/\s+/).includes(c);
      if (want) this.classList.add(c);
      else this.classList.remove(c);
      return want;
    },
    contains: (c: string): boolean => this.className.split(/\s+/).includes(c),
  };
  constructor(readonly tagName: string) {}
  get childElementCount(): number {
    return this.children.length;
  }
  get firstElementChild(): FakeEl | null {
    return this.children[0] ?? null;
  }
  setAttribute(): void {}
  append(...kids: Array<FakeEl | string>): void {
    for (const k of kids) {
      if (typeof k === 'string') {
        this.textContent += k;
        continue;
      }
      k.remove();
      k.parent = this;
      this.children.push(k);
    }
  }
  replaceChildren(): void {
    for (const c of this.children) c.parent = null;
    this.children.length = 0;
  }
  remove(): void {
    const p = this.parent;
    if (!p) return;
    p.children.splice(p.children.indexOf(this), 1);
    this.parent = null;
  }
  querySelector(): null {
    return null;
  }
}

describe("the reveal's tail, from its timeline's start", () => {
  const observers: Array<() => void> = [];
  const frames: Array<() => void> = [];
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(cb: () => void) {
          observers.push(cb);
        }
        observe(): void {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
  });
  afterEach(() => {
    observers.length = 0;
    frames.length = 0;
    voice.stop();
    mq.set(false);
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const mood = { id: Mood.Lantern, name: 'Lantern Night', rule: 'Lanterns' };
  const cases: Array<{ what: string; m: RevealModel; tail: number }> = [
    { what: 'a mood alone', m: { mood, event: null, reel: ['Clear Skies', 'Lantern Night'] }, tail: REVEAL_TIMING.T_RULE },
    { what: 'an event', m: { mood, event: { id: ChaosEvent.Yeti, name: 'Yeti' }, reel: ['Clear Skies', 'Lantern Night'] }, tail: REVEAL_TIMING.T_EVENT },
    { what: 'an event and its goal', m: { mood, event: { id: ChaosEvent.Avalanche, name: 'Avalanche', goal: 'Outrun it: +2,000 style' }, reel: ['Clear Skies', 'Lantern Night'] }, tail: REVEAL_TIMING.T_GOAL },
  ];

  for (const rm of [false, true])
    for (const c of cases)
      it(`${c.what}, reduced motion ${rm ? 'on' : 'off'}: the 1.5 s runs from the card's first frame and its last line`, () => {
        mq.set(rm);
        expect(reduced()).toBe(rm);
        voice.start(3);
        voice.frame(10_000);
        const n = new Notices(new FakeEl('div') as unknown as HTMLElement);
        const r = new Reveal(n, { say: (): void => undefined } as unknown as Hud);
        void r.run(c.m);
        // (The append: the band's observer holds the top for it, its tail counted from now as a floor.)
        for (const cb of observers) cb();
        expect(voice.stands('reveal')).toBe(true);
        const tail = rm ? 300 : c.tail;
        expect(voice.lastNew).toBe(10_000 + tail);
        // (A long first frame, 420 ms; the card's timeline starts on the frame after it.)
        voice.frame(10_420);
        expect(frames.length).toBe(1);
        frames.shift()?.();
        expect(voice.lastNew).toBe(10_420 + tail);
        r.finish();
      });

  it('a card ended before its first frame tells nothing', () => {
    voice.start(3);
    voice.frame(10_000);
    const n = new Notices(new FakeEl('div') as unknown as HTMLElement);
    const r = new Reveal(n, { say: (): void => undefined } as unknown as Hud);
    void r.run(cases[0].m);
    for (const cb of observers) cb();
    r.finish();
    for (const cb of observers) cb();
    voice.frame(10_420);
    const at = voice.lastNew;
    for (const f of frames.splice(0)) f();
    expect(voice.lastNew).toBe(at);
  });
});
