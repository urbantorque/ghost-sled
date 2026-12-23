import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FrameReport, RunWatch, frameKind } from '../src/game/framereport';
import type { ResolutionScaler, TierController } from '../src/game/quality';
import { FPS } from '../src/ui/deck/fps';
import { type Box, type CardPage, type CardRenderer, type CardRide, FpsCard, SHORT_FRAME, browserName, cardFacts, cardPlace, cardText, commandCopy, copyText, msText, shortSpot, tierLine } from '../src/ui/fpscard';

// Round 12 (the g1 lane, G5): `?fps`'s report card. A run's frames into arrays made once, its figures sorted a frame
// after the results' first, the card's words through the deck, and the readout no longer sorting every frame.
// (Round 12, wave A's critics on g1: the card's behaviour on a small stand-in for the DOM below, as tests/beatsui.test.ts
// does, vitest having none here: Copy where the clipboard is missing or refused, the canvas and the window read as the
// run began, the mountain, the card back with the results after the reel or the ride home, its keys and focus, a hidden
// tab's time away, and its place on a short frame.)

const NB = ' ';

describe('a run’s frame report', () => {
  it('gives the median, the 95th percentile and the longest of the run’s frames', () => {
    const r = new FrameReport(1000);
    for (let i = 1; i <= 100; i++) r.frame(i, 1);
    const s = r.summary();
    expect(s.frames).toBe(100);
    expect(s.p50).toBe(51);
    expect(s.p95).toBe(96);
    expect(s.longest).toBe(100);
    expect(s.seconds).toBeCloseTo(5.05, 6);
  });

  it('counts the share of frames drawn at each size, by the nearest of the scaler’s', () => {
    const r = new FrameReport(100);
    for (let i = 0; i < 6; i++) r.frame(16, 1);
    for (let i = 0; i < 3; i++) r.frame(16, 0.85);
    r.frame(16, 0.6);
    expect(r.summary().scales).toEqual([0.6, 0.3, 0, 0.1]);
  });

  it('leaves the GPU blank where nothing was timed, and sorts its own times where they were', () => {
    const r = new FrameReport(100);
    r.frame(16, 1);
    let s = r.summary();
    expect(s.gpuFrames).toBe(0);
    expect(Number.isNaN(s.gpuP50)).toBe(true);
    for (const ms of [9, 3, 7, 5, 1]) r.gpuFrame(ms);
    s = r.summary();
    expect([s.gpuP50, s.gpuP95]).toEqual([5, 9]);
  });

  it('holds its frames in place: the summary sorts a copy, and a full report counts what it drops', () => {
    const r = new FrameReport(4);
    for (const ms of [40, 10, 30, 20, 99]) r.frame(ms, 1);
    const a = r.summary();
    expect(a.frames).toBe(4);
    expect(a.dropped).toBe(1);
    expect(a.longest).toBe(40);
    // (A second summary of the same frames reads the same: the held order was not sorted away.)
    expect(r.summary()).toEqual(a);
    r.reset();
    expect(r.summary().frames).toBe(0);
  });
});

describe('which frames a run’s report holds', () => {
  it('reads a crash and a finish as the run’s, a pause as held, the title as none', () => {
    expect(frameKind('run', false)).toBe('run');
    expect(frameKind('run', true)).toBe('held');
    expect(frameKind('crashed', false)).toBe('run');
    expect(frameKind('finished', false)).toBe('run');
    expect(frameKind('results', false)).toBe('results');
    for (const p of ['title', 'home', 'reel', 'boot']) expect(frameKind(p, false)).toBe('off');
  });

  it('times each frame from its own timestamp, skips a pause’s gap, and is due on the results’ second frame', () => {
    const w = new RunWatch(100);
    expect(w.frame(0, 'off', 1)).toBe('none');
    expect(w.frame(10, 'run', 1)).toBe('began');
    expect(w.frame(26, 'run', 1)).toBe('none');
    // (A hitch longer than the game's 100 ms dt clamp reads at its own length.)
    expect(w.frame(276, 'run', 1)).toBe('none');
    w.frame(300, 'held', 1);
    w.frame(5000, 'held', 1);
    expect(w.frame(5016, 'run', 1)).toBe('none');
    expect(w.frame(5033, 'run', 0.85)).toBe('none');
    expect(w.frame(5050, 'results', 1)).toBe('none');
    expect(w.gathering).toBe(true);
    expect(w.frame(5066, 'results', 1)).toBe('due');
    expect(w.gathering).toBe(false);
    const s = w.report.summary();
    expect(s.frames).toBe(3);
    expect(s.longest).toBe(250);
    expect(s.scales[1]).toBeCloseTo(1 / 3, 6);
    // (The results go on; nothing more is due until another run.)
    expect(w.frame(5083, 'results', 1)).toBe('none');
    expect(w.frame(6000, 'run', 1)).toBe('began');
    expect(w.report.frames).toBe(0);
  });

  it('takes no interval across a hidden tab: in the finish beat the time away is no frame of the run', () => {
    const w = new RunWatch(100);
    w.frame(0, 'run', 1);
    w.frame(16, 'run', 1);
    w.frame(32, frameKind('finished', false), 1);
    // (The tab hidden, then shown a minute later: a hidden tab draws no frames, so the next one spans the minute.)
    w.gap();
    w.gap();
    w.frame(60032, 'run', 1);
    w.frame(60048, 'run', 1);
    const s = w.report.summary();
    expect(s.frames).toBe(3);
    expect(s.longest).toBe(16);
    expect(s.seconds).toBeCloseTo(0.048, 6);
  });

  it('counts the GPU’s times while the run’s own frames are drawn, not a pause’s or the results’', () => {
    const w = new RunWatch(100);
    w.gpu(9);
    w.frame(0, 'run', 1);
    w.gpu(8);
    w.frame(16, 'held', 1);
    w.gpu(30);
    w.frame(32, 'run', 1);
    w.gpu(7);
    w.frame(48, 'results', 1);
    w.gpu(40);
    expect(w.report.summary().gpuFrames).toBe(2);
  });

  it('forgets a run left for the title (quit from the pause): the next run starts its own', () => {
    const w = new RunWatch(100);
    w.frame(0, 'run', 1);
    w.frame(16, 'run', 1);
    w.frame(32, 'off', 1);
    expect(w.frame(48, 'results', 1)).toBe('none');
    expect(w.frame(64, 'results', 1)).toBe('none');
    expect(w.frame(80, 'run', 1)).toBe('began');
  });
});

describe('the report card’s words', () => {
  it('says how the tier was reached', () => {
    expect(tierLine('medium', false, null, 'medium')).toBe('Medium, guessed for this device');
    expect(tierLine('medium', false, null, 'high')).toBe('Medium, stepped from High');
    expect(tierLine('low', true, null, 'medium')).toBe('Low, picked in Settings');
    expect(tierLine('high', true, 'high', 'medium')).toBe('High, set by the link');
  });

  it('names the browser and its system, and says the deck’s words for one it cannot name', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    expect(browserName(chrome)).toEqual({ name: 'Chrome 131', os: 'Windows' });
    expect(browserName(`${chrome} Edg/131.0.2903.70`).name).toBe('Edge 131');
    expect(browserName('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:133.0) Gecko/20100101 Firefox/133.0')).toEqual({ name: 'Firefox 133', os: 'macOS' });
    expect(browserName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toEqual({ name: 'Safari 18.1', os: 'iOS' });
    expect(browserName('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36').os).toBe('Android');
    expect(browserName('a robot')).toEqual({ name: FPS['fps.browser.unknown'], os: FPS['fps.os.unknown'] });
    expect(cardFacts(run, { ...page, ua: 'a robot' }).browser).toBe('Unknown browser on an unknown system');
  });

  const run = { frames: 7512, dropped: 0, seconds: 125.2, p50: 16.66, p95: 18.21, longest: 49.3, gpuFrames: 7500, gpuP50: 9.12, gpuP95: 12.04, scales: [0.64, 0.36, 0, 0] };
  const page: CardPage = {
    tier: 'Medium, guessed for this device',
    canvas: { w: 1280, h: 720, ratio: 1 },
    view: { w: 1280, h: 720, dpr: 1.25 },
    ride: { mountain: 'Frostfang Glacier', metres: 1234, finished: false },
    graphics: 'ANGLE (Intel)',
    ua: 'Chrome/131.0 Windows',
    build: 'index-abc.js',
  };

  it('copies as plain lines, each one of the deck’s with its slots, the GPU’s said where no timer ran', () => {
    const text = cardText(cardFacts(run, page));
    expect(text.split('\n')).toEqual([
      'Frame Report',
      'Medium, guessed for this device',
      `Mountain: Frostfang Glacier, 1,234${NB}m down`,
      `7,512${NB}frames over 125${NB}s`,
      `Frame: median 16.7${NB}ms, 95% 18.2${NB}ms, longest 49.3${NB}ms`,
      `GPU: median 9.1${NB}ms, 95% 12.0${NB}ms`,
      'Frames at each size: 64% of frames at 100%, 36% of frames at 85%, 0% of frames at 72%, 0% of frames at 60%',
      'Canvas: 1280 × 720 at the start, pixel ratio 1',
      'Window: 1280 × 720, device pixel ratio 1.25',
      'Graphics: ANGLE (Intel)',
      'Browser: Chrome 131 on Windows',
      'Build: index-abc.js',
    ]);
    const none = cardFacts({ ...run, gpuFrames: 0, gpuP50: Number.NaN, gpuP95: Number.NaN }, page);
    expect(none.gpu).toEqual(['', '']);
    expect(none.noGpu).toBe(true);
    expect(cardText(none)).toContain('GPU: This browser does not time the GPU.');
    expect(msText(Number.NaN)).toBe('');
  });

  it('says a run past what is held in its own line, a finish as a finish, no mountain where the app names none, and no frames as none', () => {
    const over = cardText(cardFacts({ ...run, dropped: 3 }, { ...page, ride: { mountain: 'Pinecrest', metres: 2000, finished: true } }));
    expect(over).toContain(`7,512${NB}frames over 125${NB}s, 3${NB}more not held`);
    expect(over).toContain('Mountain: Pinecrest, to the finish');
    expect(cardText(cardFacts(run, { ...page, ride: null }))).not.toContain('Mountain');
    expect(cardText(cardFacts({ ...run, frames: 0, p50: Number.NaN, p95: Number.NaN, longest: Number.NaN }, page))).toContain('Frame: No frames were timed.');
  });

  it('words each size and its share as a sentence, for a screen reader and the copied line', () => {
    const f = cardFacts(run, page);
    expect(f.sizes.map((z) => [z.size, z.share, z.said])).toEqual([
      ['100%', '64%', '64% of frames at 100%'],
      ['85%', '36%', '36% of frames at 85%'],
      ['72%', '0%', '0% of frames at 72%'],
      ['60%', '0%', '0% of frames at 60%'],
    ]);
  });
});

describe('Copy', () => {
  const text = 'Frame Report\nMedium, guessed for this device';

  it('uses the clipboard where the page has one, and nothing else', async () => {
    const command = vi.fn((_t: string) => true);
    const done = vi.fn();
    const wrote: string[] = [];
    copyText(text, { clipboard: { writeText: async (t) => void wrote.push(t) }, command }, done);
    await vi.waitFor(() => expect(done).toHaveBeenCalledWith(true));
    expect(wrote).toEqual([text]);
    expect(command).not.toHaveBeenCalled();
  });

  it('with no clipboard (a page served over plain http), copies by the page’s command at once, inside the press', () => {
    const command = vi.fn((_t: string) => true);
    const done = vi.fn();
    copyText(text, { clipboard: undefined, command }, done);
    // (Before copyText returns: still inside the click's own handler.)
    expect(command).toHaveBeenCalledWith(text);
    expect(done).toHaveBeenCalledWith(true);
  });

  it('where the clipboard refuses (a frame without its permission), copies by the page’s command as the refusal comes', async () => {
    const command = vi.fn((_t: string) => true);
    const done = vi.fn();
    copyText(text, { clipboard: { writeText: () => Promise.reject(new Error('NotAllowedError')) }, command }, done);
    expect(command).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(done).toHaveBeenCalledWith(true));
    expect(command).toHaveBeenCalledWith(text);
  });

  it('says it could not only where both ways fail, a clipboard that throws too', async () => {
    const thrown = vi.fn();
    copyText(
      text,
      {
        clipboard: {
          writeText: () => {
            throw new Error('no');
          },
        },
        command: () => false,
      },
      thrown,
    );
    expect(thrown).toHaveBeenCalledWith(false);
    const refused = vi.fn();
    copyText(text, { clipboard: { writeText: () => Promise.reject(new Error('no')) }, command: () => false }, refused);
    await vi.waitFor(() => expect(refused).toHaveBeenCalledWith(false));
  });

  it('copies by the page’s command through a hidden read-only field, selected, taken out after, focus back where it was', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('section');
    const button = doc.createElement('button');
    host.append(button);
    doc.body.append(host);
    button.focus();
    expect(commandCopy(text, host as unknown as HTMLElement, doc as unknown as Document)).toBe(true);
    expect(doc.copied).toEqual([{ text, readOnly: true, inHost: true }]);
    expect(host.all().some((e) => e.tagName === 'textarea')).toBe(false);
    expect(doc.activeElement).toBe(button);
    doc.commandWorks = false;
    expect(commandCopy(text, host as unknown as HTMLElement, doc as unknown as Document)).toBe(false);
    expect(doc.activeElement).toBe(button);
  });
});

describe('where the card stands on a short frame', () => {
  const b = (left: number, right: number, top: number, bottom: number): Box => ({ left, right, top, bottom });

  it('keeps its corner on a frame taller than 510 px, and on one held upright', () => {
    expect(shortSpot({ w: 1280, h: 720 }, b(17, 600, 17, 200), b(820, 1263, 300, 703))).toBeNull();
    expect(shortSpot({ w: 907, h: SHORT_FRAME + 1 }, b(14, 440, 14, 170), b(480, 893, 200, 497))).toBeNull();
    expect(shortSpot({ w: 390, h: 500 }, b(12, 378, 12, 150), b(12, 378, 300, 488))).toBeNull();
  });

  it('at 800x450 and 907x510 stands under the moment, no wider than the gap to the column where Ride is', () => {
    expect(shortSpot({ w: 800, h: 450 }, b(12, 380, 12, 150), b(420, 788, 150, 438))).toEqual({ side: 'left', x: 12, top: 162, room: 396 });
    const s = shortSpot({ w: 907, h: 510 }, b(14, 440, 14, 170), b(480, 893, 200, 496));
    expect(s?.side).toBe('left');
    expect(s?.top).toBe(182);
    // (Its right edge, at its widest, keeps the gap short of the column.)
    expect((s?.x ?? 0) + Math.min(360, s?.room ?? 0) + 12).toBeLessThanOrEqual(480);
  });

  it('goes right on a mirrored run, whose column stands on the left', () => {
    expect(shortSpot({ w: 800, h: 450 }, b(420, 788, 12, 150), b(12, 380, 150, 438))).toEqual({ side: 'right', x: 12, top: 162, room: 396 });
  });

  it('stands at the top, over the moment but still clear of the column, where not even its least is left under the moment', () => {
    expect(shortSpot({ w: 740, h: 360 }, b(12, 380, 12, 240), b(400, 728, 100, 348))).toEqual({ side: 'left', x: 12, top: 12, room: 376 });
  });

  it('stands under the moment down to the least it keeps, its rows scrolled (q5: at 844x390 it stood over a verdict)', () => {
    // (844x390, a verdict's line under the time: the moment ends at 196, and 170 px are left under it. It stood over the
    // place, the time and the verdict, with less than SPOT_LEAST's 220 under them.)
    const s = shortSpot({ w: 844, h: 390 }, b(56, 372, 18, 196), b(405, 785, 28, 358));
    expect(s).toEqual({ side: 'left', x: 56, top: 208, room: 337 });
    expect(390 - (s?.top ?? 0)).toBeGreaterThanOrEqual(120);
    expect(shortSpot({ w: 740, h: 360 }, b(12, 380, 12, 200), b(400, 728, 100, 348))?.top).toBe(212);
  });
});

describe('where the card stands at any size: never over Ride (cardPlace)', () => {
  const b = (left: number, right: number, top: number, bottom: number): Box => ({ left, right, top, bottom });
  // (Boxes from batch 13's 1280x720 look: the card's corner, the moment, the column; Ride on a first finish at 575, and
  // about 52 px higher for each further row of the results' foot.)
  const corner = b(903, 1263, 17, 519);
  const mo = b(17, 600, 17, 160);

  it('keeps its corner, uncapped, where Ride is clear of its columns', () => {
    expect(cardPlace({ w: 1280, h: 720 }, corner, mo, b(820, 1263, 300, 703), b(100, 400, 575, 647))).toEqual({ kind: 'corner', spot: null, top: null, maxH: null });
  });

  it('keeps its foot a gap above Ride in the corner: a first finish, run 2’s second row, Send it back’s third', () => {
    const at = (rideTop: number) => cardPlace({ w: 1280, h: 720 }, corner, mo, b(820, 1263, rideTop - 280, 703), b(823, 1263, rideTop, rideTop + 72));
    expect(at(575)).toEqual({ kind: 'corner', spot: null, top: null, maxH: 546 });
    expect(at(523)).toEqual({ kind: 'corner', spot: null, top: null, maxH: 494 });
    expect(at(471).maxH).toBe(442);
    // (The card, at most its cap, ends a gap short of Ride.)
    for (const t of [575, 523, 471, 300]) {
      const p = at(t);
      if (p.kind === 'corner') expect(corner.top + (p.maxH ?? 0) + 12).toBeLessThanOrEqual(t);
    }
  });

  it('goes beside the column on a taller frame with too little room above Ride', () => {
    const p = cardPlace({ w: 1280, h: 720 }, corner, mo, b(820, 1263, 150, 703), b(823, 1263, 220, 292));
    expect(p.kind).toBe('beside');
    expect(p.spot?.side).toBe('left');
    expect((p.spot?.x ?? 0) + Math.min(360, p.spot?.room ?? 0) + 12).toBeLessThanOrEqual(820);
  });

  it('on a short frame held sideways stands beside the column, as before', () => {
    expect(cardPlace({ w: 800, h: 450 }, b(428, 788, 12, 440), b(12, 380, 12, 150), b(420, 788, 150, 438), b(420, 788, 300, 354))).toEqual({
      kind: 'beside',
      spot: { side: 'left', x: 12, top: 162, room: 396 },
      top: null,
      maxH: null,
    });
  });

  it('upright, stands in the band under the moment and ends a gap above Ride; from the top where not even its least fits', () => {
    // (375x667: the moment across the top, the column at the foot; Ride at 525 on a first finish, 471 from run 2.)
    const up = cardPlace({ w: 375, h: 667 }, b(12, 363, 12, 520), b(12, 363, 12, 190), b(12, 363, 330, 655), b(12, 363, 471, 543));
    expect(up).toEqual({ kind: 'band', spot: null, top: 202, maxH: 257 });
    // (360x560 behind a phone's bars: Ride at 418, the band under the moment 194 px, the card's least 120: under it, q5.
    // It stood from the top, over the place and the time.)
    const low = cardPlace({ w: 360, h: 560 }, b(12, 348, 12, 520), b(12, 348, 12, 200), b(12, 348, 260, 548), b(12, 348, 418, 490));
    expect(low).toEqual({ kind: 'band', spot: null, top: 212, maxH: 194 });
    expect((low.top ?? 0) + (low.maxH ?? 0) + 12).toBeLessThanOrEqual(418);
    // (A band under 120 px: from the top, as before.)
    const least = cardPlace({ w: 360, h: 560 }, b(12, 348, 12, 520), b(12, 348, 12, 300), b(12, 348, 260, 548), b(12, 348, 418, 490));
    expect(least).toEqual({ kind: 'band', spot: null, top: 12, maxH: 394 });
  });

  it('goes beside the column, under the moment, where a mirrored run’s moment stands in its corner (q5: 1920x1080, 1080x607)', () => {
    // (1920x1080 mirrored, qa's still: the moment top right, the column bottom left, Ride at 866. The corner card stood
    // over "First down the mountain".)
    const big = cardPlace({ w: 1920, h: 1080 }, b(1535, 1895, 27, 653), b(1250, 1895, 40, 240), b(26, 486, 666, 1054), b(26, 486, 866, 946));
    expect(big).toEqual({ kind: 'beside', spot: { side: 'right', x: 25, top: 252, room: 1397 }, top: null, maxH: null });
    // (1080x607 mirrored.)
    const mid = cardPlace({ w: 1080, h: 607 }, b(703, 1063, 17, 590), b(640, 1063, 17, 190), b(17, 437, 230, 590), b(17, 437, 420, 492));
    expect(mid.kind).toBe('beside');
    expect(mid.spot?.side).toBe('right');
    expect(mid.spot?.top).toBe(202);
    // (Its left edge, at its widest, keeps the gap short of the column.)
    expect(1080 - (mid.spot?.x ?? 0) - Math.min(360, mid.spot?.room ?? 0) - 12).toBeGreaterThanOrEqual(437);
    // (The plain run's moment stands top left, clear of the corner: the corner, as before.)
    expect(cardPlace({ w: 1920, h: 1080 }, b(1535, 1895, 27, 653), b(25, 670, 40, 240), b(1434, 1894, 666, 1054), b(1434, 1894, 866, 946)).kind).toBe('corner');
  });
});

// ---- a small stand-in for the DOM, enough for the card (vitest has none here: no jsdom in node_modules) ----

interface FakeEvent {
  type: string;
  code?: string;
  target: FakeEl;
  defaultPrevented: boolean;
  stopped: boolean;
  preventDefault(): void;
  stopPropagation(): void;
}
type Listener = (e: FakeEvent) => void;

const on = (m: Map<string, Listener[]>, t: string, f: Listener): void => void m.set(t, [...(m.get(t) ?? []), f]);
const off = (m: Map<string, Listener[]>, t: string, f: Listener): void => void m.set(t, (m.get(t) ?? []).filter((x) => x !== f));

class FakeEl {
  readonly children: FakeEl[] = [];
  parent: FakeEl | null = null;
  className = '';
  private own = '';
  readonly attrs = new Map<string, string>();
  readonly props = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  readonly listeners = new Map<string, Listener[]>();
  readonly style = { setProperty: (k: string, v: string): void => void this.props.set(k, v) };
  box = { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
  type = '';
  scope = '';
  translate = true;
  value = '';
  readOnly = false;
  tabIndex = 0;
  selected = false;
  hidden = false;

  constructor(
    readonly tagName: string,
    readonly doc: FakeDoc,
  ) {}

  get classList(): { contains(c: string): boolean; toggle(c: string, force?: boolean): boolean; remove(...cs: string[]): void } {
    const cls = (): string[] => this.className.split(' ').filter(Boolean);
    return {
      contains: (c) => cls().includes(c),
      remove: (...cs) => {
        this.className = cls().filter((x) => !cs.includes(x)).join(' ');
      },
      toggle: (c, force) => {
        const want = force ?? !cls().includes(c);
        this.className = [...cls().filter((x) => x !== c), ...(want ? [c] : [])].join(' ');
        return want;
      },
    };
  }

  get textContent(): string {
    return this.children.length ? this.children.map((c) => c.textContent).join('') : this.own;
  }

  set textContent(v: string) {
    for (const c of [...this.children]) c.remove();
    this.own = v;
  }

  append(...cs: FakeEl[]): void {
    for (const c of cs) {
      c.remove();
      c.parent = this;
      this.children.push(c);
    }
  }

  appendChild(c: FakeEl): FakeEl {
    this.append(c);
    return c;
  }

  remove(): void {
    const p = this.parent;
    if (!p) return;
    const lost = this.contains(this.doc.activeElement);
    p.children.splice(p.children.indexOf(this), 1);
    this.parent = null;
    if (lost) this.doc.activeElement = this.doc.body;
  }

  contains(x: FakeEl | null): boolean {
    for (let e = x; e; e = e.parent) if (e === this) return true;
    return false;
  }

  get isConnected(): boolean {
    return this.doc.body.contains(this);
  }

  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }

  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }

  addEventListener(t: string, f: Listener): void {
    on(this.listeners, t, f);
  }

  removeEventListener(t: string, f: Listener): void {
    off(this.listeners, t, f);
  }

  /** An event at this element, bubbling to the document unless stopped. */
  fire(type: string, init: { code?: string } = {}): FakeEvent {
    const e: FakeEvent = {
      type,
      ...init,
      target: this,
      defaultPrevented: false,
      stopped: false,
      preventDefault: () => void (e.defaultPrevented = true),
      stopPropagation: () => void (e.stopped = true),
    };
    for (let n: FakeEl | null = this; n && !e.stopped; n = n.parent) for (const f of n.listeners.get(type) ?? []) f(e);
    if (!e.stopped) this.doc.fire(type, e);
    return e;
  }

  focus(): void {
    this.doc.activeElement = this;
  }

  select(): void {
    this.selected = true;
  }

  setSelectionRange(): void {
    this.selected = true;
  }

  getBoundingClientRect(): FakeEl['box'] {
    return this.box;
  }

  /** Every element under this one, in order. */
  all(): FakeEl[] {
    return this.children.flatMap((c) => [c, ...c.all()]);
  }

  querySelector(sel: string): FakeEl | null {
    const fk = /^\[data-fk="(.+)"\]$/.exec(sel);
    return this.all().find((e) => (fk ? e.dataset.fk === fk[1] : sel.startsWith('.') && e.classList.contains(sel.slice(1)))) ?? null;
  }
}

class FakeDoc {
  readonly body: FakeEl;
  activeElement: FakeEl | null;
  hidden = false;
  readonly listeners = new Map<string, Listener[]>();
  readonly copied: Array<{ text: string; readOnly: boolean; inHost: boolean }> = [];
  commandWorks = true;

  constructor() {
    this.body = new FakeEl('body', this);
    this.activeElement = this.body;
  }

  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }

  querySelector(sel: string): FakeEl | { getAttribute(k: string): string } | null {
    if (sel.startsWith('script')) return { getAttribute: () => '/assets/index-abc.js' };
    return this.body.querySelector(sel);
  }

  addEventListener(t: string, f: Listener): void {
    on(this.listeners, t, f);
  }

  removeEventListener(t: string, f: Listener): void {
    off(this.listeners, t, f);
  }

  fire(type: string, e?: FakeEvent): void {
    for (const f of this.listeners.get(type) ?? []) f(e ?? ({ type } as FakeEvent));
  }

  /** The page's copy command: copies the focused field's selected text, as a browser does inside a press. */
  execCommand(cmd: string): boolean {
    const a = this.activeElement;
    if (cmd !== 'copy' || !this.commandWorks || !a || a.tagName !== 'textarea' || !a.selected) return false;
    this.copied.push({ text: a.value, readOnly: a.readOnly, inHost: a.parent !== this.body && a.isConnected });
    return true;
  }

  createRange(): { setStartBefore(): void; setEndAfter(): void } {
    return { setStartBefore: () => {}, setEndAfter: () => {} };
  }
}

class FakeWin {
  devicePixelRatio = 1;
  readonly listeners = new Map<string, Listener[]>();

  constructor(
    public innerWidth: number,
    public innerHeight: number,
  ) {}

  addEventListener(t: string, f: Listener): void {
    on(this.listeners, t, f);
  }

  removeEventListener(t: string, f: Listener): void {
    off(this.listeners, t, f);
  }

  setTimeout(): number {
    return 0;
  }

  fire(type: string): void {
    for (const f of this.listeners.get(type) ?? []) f({ type } as FakeEvent);
  }
}

/** A card on the stand-in page: its frames stepped as the app's loop would, the page's parts at hand. */
function rig(o: { w?: number; h?: number; clipboard?: unknown; ride?: () => CardRide } = {}) {
  const doc = new FakeDoc();
  const win = new FakeWin(o.w ?? 1280, o.h ?? 720);
  const clip: string[] = [];
  let selected = 0;
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', win);
  vi.stubGlobal('navigator', {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    clipboard: 'clipboard' in o ? o.clipboard : { writeText: async (t: string) => void clip.push(t) },
  });
  vi.stubGlobal('getSelection', () => ({ removeAllRanges: () => {}, addRange: () => void selected++ }));
  const tiers = { tier: 'medium', locked: false };
  const scaler = { scale: 1 };
  const gl = { RENDERER: 7937, getParameter: () => 'ANGLE (Test GPU)', getExtension: () => null };
  const r = {
    domElement: { width: 1280, height: 720 },
    ratio: 1,
    getPixelRatio(): number {
      return this.ratio;
    },
    getContext: () => gl,
  };
  const fps = new FpsCard(tiers as unknown as TierController, scaler as unknown as ResolutionScaler, () => r as unknown as CardRenderer, 'medium', null, o.ride ?? null);
  let t = 0;
  const step = (phase: string, n = 1, ms = 16): void => {
    for (let i = 0; i < n; i++) fps.frame((t += ms), phase, false);
  };
  const card = (): FakeEl | null => doc.body.querySelector('.gs-fps-card');
  const button = (word: string): FakeEl => {
    const found = card()?.all().find((e) => e.tagName === 'button' && e.textContent === word);
    if (!found) throw new Error(`no ${word} on the card`);
    return found;
  };
  /** A run ridden to its results' second frame, when its card is due. */
  const toResults = (end = 'finished'): void => {
    step('run', 40);
    step(end, 10);
    step('results', 2);
  };
  /** The polite word the page says as the card comes. */
  const said = (): string => doc.body.children.find((e) => e.getAttribute('aria-live') === 'polite')?.textContent ?? '';
  return { doc, win, r, tiers, clip, selected: () => selected, step, card, button, toResults, said };
}

describe('the report card on the page', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('comes on the results’ second frame, says so politely, and copies the run’s card', async () => {
    const { step, card, button, clip, said } = rig();
    step('run', 40);
    step('finished', 10);
    step('results', 1);
    expect(card()).toBeNull();
    step('results', 1);
    expect(card()).not.toBeNull();
    expect(said()).toBe(FPS['fps.arrived']);
    button('Copy').fire('click');
    await vi.waitFor(() => expect(button('Copied')).toBeTruthy());
    // (49 intervals: the run's first frame begins it, and its 39 more and the finish beat's 10 are timed.)
    expect(clip[0].split('\n').slice(0, 3)).toEqual(['Frame Report', 'Medium, guessed for this device', `49${NB}frames over 1${NB}s`]);
  });

  it('comes back with the results after the reel or the ride home, until the tester closes it', () => {
    const { step, card, button, toResults } = rig();
    toResults();
    expect(card()).not.toBeNull();
    step('reel', 10);
    expect(card()).toBeNull();
    step('results', 1);
    expect(card()).toBeNull();
    step('results', 1);
    expect(card()).not.toBeNull();
    step('home', 10);
    expect(card()).toBeNull();
    step('results', 2);
    expect(card()).not.toBeNull();
    // (Closed by the tester, it stays shut through the reel, until the next run's.)
    button('Close').fire('click');
    expect(card()).toBeNull();
    step('reel', 10);
    step('results', 3);
    expect(card()).toBeNull();
    toResults();
    expect(card()).not.toBeNull();
  });

  it('puts the corner readout aside on the results, where it sat over Home and Details, and back for the next run', () => {
    const { doc, step, toResults } = rig();
    const corner = (): FakeEl | undefined => doc.body.children.find((e) => e.className === 'gs-fps-corner');
    step('run', 40);
    expect(corner()).toBeTruthy();
    expect(corner()?.hidden).toBeFalsy();
    toResults();
    expect(corner()?.hidden).toBe(true);
    step('title', 2);
    expect(corner()?.hidden).toBe(false);
    step('run', 2);
    expect(corner()?.hidden).toBe(false);
  });

  it('is forgotten as the title comes, and as a run begins', () => {
    const { step, card, toResults } = rig();
    toResults();
    step('title', 3);
    expect(card()).toBeNull();
    step('results', 3);
    expect(card()).toBeNull();
    toResults();
    expect(card()).not.toBeNull();
    step('run', 1);
    expect(card()).toBeNull();
  });

  it('closes on Escape or Backspace inside it, the key kept from what is under it, and gives focus to the results’ button', () => {
    const { doc, card, button, toResults, said } = rig();
    const again = doc.createElement('button');
    again.dataset.fk = 'again';
    doc.body.append(again);
    let under = 0;
    doc.addEventListener('keydown', () => under++);
    for (const code of ['Escape', 'Backspace']) {
      toResults();
      button('Copy').focus();
      const e = button('Copy').fire('keydown', { code });
      expect(e.defaultPrevented, code).toBe(true);
      expect(card(), code).toBeNull();
      expect(doc.activeElement, code).toBe(again);
      expect(said()).toBe('');
    }
    expect(under).toBe(0);
    // (Space and Enter on its buttons are the buttons': kept from the game's Ride Again, and the card stays.)
    toResults();
    for (const code of ['Space', 'Enter']) {
      const e = button('Close').fire('keydown', { code });
      expect(e.stopped, code).toBe(true);
      expect(e.defaultPrevented, code).toBe(false);
    }
    expect(card()).not.toBeNull();
    expect(under).toBe(0);
  });

  it('closes on Escape or Backspace with focus anywhere, as the top surface, after what the page closes first (q5)', () => {
    const { doc, win, card, toResults } = rig();
    const again = doc.createElement('button');
    again.dataset.fk = 'again';
    doc.body.append(again);
    /** A key at the window, as it bubbles there from `target`: the page's own back (ui.ts) first, if given. */
    const key = (code: string, target: FakeEl, o: { repeat?: boolean; pageBack?: boolean } = {}): FakeEvent & { repeat: boolean } => {
      const e = { type: 'keydown', code, target, repeat: o.repeat ?? false, defaultPrevented: false, stopped: false, preventDefault: () => void (e.defaultPrevented = true), stopPropagation: () => void (e.stopped = true) };
      if (o.pageBack) e.preventDefault();
      for (const f of win.listeners.get('keydown') ?? []) f(e);
      return e;
    };
    for (const code of ['Escape', 'Backspace']) {
      // (Focus on Ride, as a mirrored run's results leave it: the card takes none as it comes, and keeps it there.)
      toResults();
      again.focus();
      expect(card(), code).not.toBeNull();
      expect(doc.activeElement, code).toBe(again);
      const e = key(code, again);
      expect(card(), code).toBeNull();
      expect(e.defaultPrevented, code).toBe(true);
      expect(doc.activeElement, code).toBe(again);
      // (Focus on the page: to Ride, as the card's own keys give it.)
      toResults();
      doc.activeElement = doc.body;
      key(code, doc.body);
      expect(card(), code).toBeNull();
      expect(doc.activeElement, code).toBe(again);
    }
    // (A sheet, a room or Details over it closes first and takes the key: the card stays. A held key's repeats, and
    // other keys, leave it.)
    toResults();
    key('Backspace', again, { pageBack: true });
    key('Escape', again, { repeat: true });
    key('KeyA', again);
    expect(card()).not.toBeNull();
    // (A field being typed in keeps Backspace.)
    const field = doc.createElement('INPUT');
    field.type = 'text';
    key('Backspace', field);
    expect(card()).not.toBeNull();
    // (Gone with the card: no key reaches a card that is not up.)
    key('Escape', again);
    expect(card()).toBeNull();
    expect(win.listeners.get('keydown') ?? []).toHaveLength(0);
  });

  it('gives focus back to what held it as the card came where the results’ button is not there', () => {
    const { doc, card, button, toResults } = rig();
    const story = doc.createElement('div');
    doc.body.append(story);
    story.focus();
    toResults();
    button('Close').focus();
    button('Close').fire('click');
    expect(card()).toBeNull();
    expect(doc.activeElement).toBe(story);
  });

  it('reads the tier, the canvas, its pixel ratio and the window as the run begins, not as the card is drawn', async () => {
    const { r, win, tiers, step, button, clip } = rig();
    win.devicePixelRatio = 1.5;
    step('run', 40);
    tiers.tier = 'low';
    r.domElement = { width: 640, height: 360 };
    r.ratio = 0.5;
    win.innerWidth = 1000;
    win.innerHeight = 600;
    win.devicePixelRatio = 3;
    step('crashed', 10);
    step('results', 2);
    button('Copy').fire('click');
    await vi.waitFor(() => expect(clip).toHaveLength(1));
    expect(clip[0]).toContain('Medium, guessed for this device');
    expect(clip[0]).toContain('Canvas: 1280 × 720 at the start, pixel ratio 1');
    expect(clip[0]).toContain('Window: 1280 × 720, device pixel ratio 1.5');
  });

  it('names the mountain as the run began, and where the run ended', async () => {
    let now: CardRide = { mountain: 'Frostfang Glacier', metres: 0, finished: false };
    const { step, button, clip } = rig({ ride: () => now });
    step('run', 40);
    now = { mountain: 'Pinecrest', metres: 1234, finished: false };
    step('crashed', 10);
    step('results', 2);
    button('Copy').fire('click');
    await vi.waitFor(() => expect(clip).toHaveLength(1));
    expect(clip[0]).toContain(`Mountain: Frostfang Glacier, 1,234${NB}m down`);
  });

  it('counts no frame across a hidden tab in the finish beat: the minute away is not the run’s longest', async () => {
    const { doc, step, button, clip } = rig();
    step('run', 40);
    step('finished', 3);
    doc.hidden = true;
    doc.fire('visibilitychange');
    doc.hidden = false;
    doc.fire('visibilitychange');
    step('finished', 1, 60000);
    step('finished', 3);
    step('results', 2);
    button('Copy').fire('click');
    await vi.waitFor(() => expect(clip).toHaveLength(1));
    expect(clip[0]).toContain(`longest 16.0${NB}ms`);
    expect(clip[0]).toContain(`45${NB}frames over 1${NB}s`);
  });

  it('copies by the page’s command where the page has no clipboard, and selects its words where that fails too', () => {
    const { doc, button, toResults, selected } = rig({ clipboard: undefined });
    toResults();
    button('Copy').fire('click');
    expect(doc.copied).toHaveLength(1);
    expect(doc.copied[0].text.split('\n')[0]).toBe('Frame Report');
    expect(doc.copied[0].readOnly).toBe(true);
    expect(button('Copied')).toBeTruthy();
    expect(selected()).toBe(0);
    doc.commandWorks = false;
    button('Copied').fire('click');
    expect(button(FPS['fps.copyFail'])).toBeTruthy();
    expect(selected()).toBe(1);
  });

  it('on a short frame stands under the moment, clear of the column where Ride is, and takes its corner again on a tall one', () => {
    const { doc, win, card, toResults, button } = rig({ w: 800, h: 450 });
    const mo = doc.createElement('div');
    mo.className = 'gs9-mo';
    mo.box = { left: 12, right: 380, top: 12, bottom: 150, width: 368, height: 138 };
    const col = doc.createElement('div');
    col.className = 'gs9-col';
    col.box = { left: 420, right: 788, top: 150, bottom: 438, width: 368, height: 288 };
    doc.body.append(mo, col);
    toResults();
    const c = card();
    expect(c?.classList.contains('is-short')).toBe(true);
    expect(c?.classList.contains('is-right')).toBe(false);
    expect([c?.props.get('--fps-top'), c?.props.get('--fps-x'), c?.props.get('--fps-room')]).toEqual(['162px', '12px', '396px']);
    win.innerWidth = 1280;
    win.innerHeight = 720;
    win.fire('resize');
    expect(c?.classList.contains('is-short')).toBe(false);
    expect(c?.classList.contains('is-capped')).toBe(false);
    // (Run 2's foot lifts Ride under the card's corner: the card keeps its corner, its foot a gap above Ride.)
    const ride = doc.createElement('button');
    ride.dataset.fk = 'again';
    ride.box = { left: 823, right: 1263, top: 523, bottom: 595, width: 440, height: 72 };
    col.append(ride);
    if (c) c.box = { left: 903, right: 1263, top: 17, bottom: 519, width: 360, height: 502 };
    win.fire('resize');
    expect(c?.classList.contains('is-short')).toBe(false);
    expect(c?.classList.contains('is-capped')).toBe(true);
    expect(c?.props.get('--fps-max')).toBe('494px');
    button('Close').fire('click');
    expect(win.listeners.get('resize')).toEqual([]);
  });
});

describe('the ?fps readout and card in the app (round 12, G5)', () => {
  const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8');
  const card = readFileSync(join(process.cwd(), 'src/ui/fpscard.ts'), 'utf8');

  it('loads only with ?fps, as a chunk of its own', () => {
    expect(app).toMatch(/if \(DEV\.has\('fps'\)\) void import\('\.\.\/ui\/fpscard'\)/);
    expect(app).not.toMatch(/^import[^\n]*ui\/fpscard/m);
  });

  it('no longer sorts a copy of the frames each frame: the readout takes its figures every fifteenth frame, in place', () => {
    expect(app).not.toMatch(/drawFps/);
    expect(card).toMatch(/\+\+this\.sinceDraw >= CORNER_EVERY/);
    expect(card).toMatch(/quantileOf\(this\.ring, 0, n, 0\.5\)/);
    // (frameStats keeps its shape for the play-test scripts.)
    expect(app).toMatch(/frameStats\(\): \{ fps: number; p90: number; tier: Tier \}/);
    // (Nor does the word inventory name the readout that left app.ts.)
    expect(readFileSync(join(process.cwd(), 'scripts/playtest/r10-words.ts'), 'utf8')).not.toMatch(/drawFps/);
  });

  it('feeds the GPU’s times through one function made once, not one made each frame', () => {
    expect(app).toMatch(/this\.gpuTimer\?\.poll\(this\.onGpu\)/);
  });

  it('reads on the results what the results still have: the moment, the column, the one button and Details’ view', () => {
    const seq = readFileSync(join(process.cwd(), 'src/ui/sequence.ts'), 'utf8');
    const res = readFileSync(join(process.cwd(), 'src/ui/results.ts'), 'utf8');
    expect(seq).toMatch(/h\('div', `gs9-mo /);
    expect(seq).toMatch(/h\('div', 'gs9-col'\)/);
    expect(seq).toMatch(/fk: 'again',/);
    expect(res).toMatch(/dataset\.view = 'details'/);
    // (And what its rules read: the garage's mark and the thumbs' rings.)
    expect(readFileSync(join(process.cwd(), 'src/ui/menus.ts'), 'utf8')).toMatch(/classList\.add\('gs-garage-on'\)/);
    expect(readFileSync(join(process.cwd(), 'src/ui/hint.ts'), 'utf8')).toMatch(/h\('div', `gs10-spot is-\$\{side\}`/);
  });
});

describe('the card’s look (fpscard.css)', () => {
  const css = readFileSync(join(process.cwd(), 'src/ui/fpscard.css'), 'utf8').replace(/\r\n/g, '\n');
  const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Every rule for a selector, the @supports block's too, as one text. */
  const rule = (sel: string): string => [...css.matchAll(new RegExp(`\\n\\s*${esc(sel)} \\{([^}]*)\\}`, 'g'))].map((m) => m[1]).join('\n');

  it('is ink whole: nothing of the results reads through it or its foot', () => {
    expect(rule('.gs-fps-card')).toMatch(/background: var\(--c-ink\);/);
    expect(css).not.toMatch(/surface-solid/);
    expect(rule('.gs-fps-foot')).not.toMatch(/background/);
  });

  it('lets a phone’s long press copy what Copy selected', () => {
    expect(rule('.gs-fps-card')).toMatch(/-webkit-touch-callout: default;/);
    expect(rule('.gs-fps-copyfield')).toMatch(/user-select: text;/);
  });

  it('keeps Copy and Close in sight on a short frame: the rows scroll in a body of their own, with the kit’s scroll cue', () => {
    const cardRule = rule('.gs-fps-card');
    expect(cardRule).toMatch(/display: flex;/);
    expect(cardRule).toMatch(/flex-direction: column;/);
    expect(cardRule).toMatch(/overflow: hidden;/);
    expect(cardRule).toMatch(/timeline-scope: --gs-fps-body;/);
    const body = rule('.gs-fps-body');
    expect(body).toMatch(/overflow-y: auto;/);
    expect(body).toMatch(/scrollbar-width: thin;/);
    expect(body).toMatch(/scrollbar-color: var\(--hair-strong\) transparent;/);
    expect(body).toMatch(/scroll-timeline: --gs-fps-body block;/);
    expect(body).toMatch(/animation: gs9-fold-t linear both, gs9-fold-b linear both;/);
    const chevron = rule('.gs-fps-card::after');
    expect(chevron).toMatch(/animation: gs9-more linear both;/);
    expect(chevron).toMatch(/animation-timeline: --gs-fps-body;/);
    const foot = rule('.gs-fps-foot');
    expect(foot).toMatch(/flex: none;/);
    expect(foot).not.toMatch(/sticky/);
    // (The cue's properties and keyframes are kit9.css's, shared.)
    const kit = readFileSync(join(process.cwd(), 'src/ui/kit9.css'), 'utf8');
    for (const k of ['@property --gs9-fold-t', '@property --gs9-fold-b', '@keyframes gs9-fold-t', '@keyframes gs9-fold-b', '@keyframes gs9-more']) expect(kit).toContain(k);
  });

  it('on a short frame stands where the card measured, and steps out of sight under Details', () => {
    const short = rule('.gs-fps-card.is-short');
    expect(short).toMatch(/top: var\(--fps-top\);/);
    expect(short).toMatch(/left: var\(--fps-x\);/);
    expect(short).toMatch(/width: min\(360px, var\(--fps-room\)\);/);
    expect(short).toMatch(/max-height: calc\(100dvh - var\(--fps-top\) - var\(--sb\)\);/);
    expect(rule('.gs-fps-card.is-short.is-right')).toMatch(/right: var\(--fps-x\);/);
    expect(rule(`body:has(.gs9-results[data-view='details']) .gs-fps-card`)).toMatch(/visibility: hidden;/);
  });

  it('keeps its height to what cardPlace leaves above Ride, stands in the band upright, and steps out of sight under the garage', () => {
    expect(rule('.gs-fps-card.is-capped')).toMatch(/max-height: var\(--fps-max\);/);
    expect(rule('.gs-fps-card.is-band')).toMatch(/top: var\(--fps-top\);/);
    // (After .is-short's, so a capped card's height is the cap.)
    expect(css.indexOf('.gs-fps-card.is-capped {')).toBeGreaterThan(css.indexOf('.gs-fps-card.is-short {'));
    expect(rule('body:has(.gs-garage-on) .gs-fps-card')).toMatch(/visibility: hidden;/);
  });

  it('puts the corner readout out of sight while the thumbs’ rings stand at the foot of a touch screen', () => {
    expect(rule('body:has(.gs10-spot) .gs-fps-corner')).toMatch(/visibility: hidden;/);
  });

  it('keeps the corner readout inside the safe area', () => {
    const corner = rule('.gs-fps-corner');
    expect(corner).toMatch(/right: calc\(env\(safe-area-inset-right, 0px\) \+ 8px\);/);
    expect(corner).toMatch(/bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 8px\);/);
  });

  it('puts the corner readout out of sight while a lesson stands at the foot of the screen, not one under the lantern', () => {
    // (The lane is the hint layer's own, made only while its lesson is up: hint.ts build and retire.)
    expect(rule('body:has(.gs10-lane:not(.is-lantern)) .gs-fps-corner')).toMatch(/visibility: hidden;/);
  });
});
