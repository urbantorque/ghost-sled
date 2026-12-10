import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FrameReport, RunWatch, frameKind } from '../src/game/framereport';
import { browserName, cardFacts, cardText, msText, tierLine } from '../src/ui/fpscard';

// Round 12 (the g1 lane, G5): `?fps`'s report card. A run's frames into arrays made once, its figures sorted a frame
// after the results' first, the card's words through the deck, and the readout no longer sorting every frame.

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

  it('names the browser and its system', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    expect(browserName(chrome)).toEqual({ name: 'Chrome 131', os: 'Windows' });
    expect(browserName(`${chrome} Edg/131.0.2903.70`).name).toBe('Edge 131');
    expect(browserName('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:133.0) Gecko/20100101 Firefox/133.0')).toEqual({ name: 'Firefox 133', os: 'macOS' });
    expect(browserName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toEqual({ name: 'Safari 18.1', os: 'iOS' });
    expect(browserName('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36').os).toBe('Android');
  });

  const run = { frames: 7512, dropped: 0, seconds: 125.2, p50: 16.66, p95: 18.21, longest: 49.3, gpuFrames: 7500, gpuP50: 9.12, gpuP95: 12.04, scales: [0.64, 0.36, 0, 0] };
  const page = { tier: 'Medium, guessed for this device', canvas: { w: 1280, h: 720, ratio: 1 }, graphics: 'ANGLE (Intel)', ua: 'Chrome/131.0 Windows', build: 'index-abc.js' };

  it('copies as plain lines, a label on each, the GPU’s left blank where no timer ran', () => {
    const text = cardText(cardFacts(run, page));
    expect(text.split('\n')).toEqual([
      'Frame Report',
      'Medium, guessed for this device',
      '7,512 frames over 125 s',
      'Frame: Median 16.7 ms, 95% 18.2 ms, Longest 49.3 ms',
      'GPU: Median 9.1 ms, 95% 12.0 ms',
      'Frames at each size: 100% 64%, 85% 36%, 72% 0%, 60% 0%',
      'Canvas: 1280 × 720, pixel ratio 1',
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
  });

  it('feeds the GPU’s times through one function made once, not one made each frame', () => {
    expect(app).toMatch(/this\.gpuTimer\?\.poll\(this\.onGpu\)/);
  });

  it('keeps Copy and Close in sight on a short screen: the card scrolls under its foot', () => {
    const css = readFileSync(join(process.cwd(), 'src/ui/fpscard.css'), 'utf8').replace(/\r\n/g, '\n');
    const rule = (sel: string): string => css.match(new RegExp(`\\n${sel.replace(/\./g, '\\.')} \\{([^}]*)\\}`))?.[1] ?? '';
    expect(rule('.gs-fps-card')).toMatch(/overflow-y: auto;/);
    expect(rule('.gs-fps-card')).toMatch(/padding: var\(--sp-4\) var\(--sp-4\) 0;/);
    const foot = rule('.gs-fps-foot');
    expect(foot).toMatch(/position: sticky;/);
    expect(foot).toMatch(/bottom: 0;/);
    expect(foot).toMatch(/background: var\(--surface-solid\);/);
  });
});
