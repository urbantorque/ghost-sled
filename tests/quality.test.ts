import { beforeAll, describe, expect, it } from 'vitest';
import { RENDER_SCALES, ResolutionScaler, TierController, autoCeiling, climbCeiling, gpuClass, quantileOf, tierMayStep, TIER_REST_MS } from '../src/game/quality';

// The controller only reads document.hidden from the DOM.
beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { hidden: false };
});

function feed(c: TierController, ms: number[]): void {
  for (const x of ms) c.frame(x / 1000);
}

const smooth = (n: number) => Array.from({ length: n }, () => 16.7);

describe('the automatic ceiling', () => {
  it('gives Ultra to a discrete GPU by name and to nothing else', () => {
    const discrete = [
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002503) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
    ];
    for (const n of discrete) {
      expect(gpuClass(n), n).toBe('discrete');
      expect(autoCeiling(n), n).toBe('ultra');
    }
    const integrated = [
      // The laptop this round is built on.
      'ANGLE (Intel, Intel(R) Arc(TM) 130V GPU (8GB) (0x000064A0) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon(TM) 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (NVIDIA, NVIDIA GeForce MX150 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)',
      'Mali-G78',
      'Adreno (TM) 740',
    ];
    for (const n of integrated) {
      expect(gpuClass(n), n).toBe('integrated');
      expect(autoCeiling(n), n).toBe('high');
    }
    expect(gpuClass('')).toBe('unknown');
    expect(autoCeiling('')).toBe('high');
    expect(autoCeiling('Some Future Renderer')).toBe('high');
    expect(gpuClass('Google SwiftShader')).toBe('software');
  });
});

describe('TierController', () => {
  it('holds a tier that renders every frame on time', () => {
    const c = new TierController('high');
    feed(c, smooth(1200));
    expect(c.tier).toBe('high');
  });

  it('steps down when frames run long on average', () => {
    const c = new TierController('high');
    feed(c, smooth(120));
    for (let i = 0; i < 200 && c.tier === 'high'; i++) c.frame(0.024);
    expect(c.tier).toBe('medium');
  });

  it('steps down on judder: a quarter of frames missing vsync while the median stays on time', () => {
    const c = new TierController('high');
    const judder = Array.from({ length: 400 }, (_, i) => (i % 4 === 0 ? 33.3 : 16.7));
    feed(c, smooth(120));
    for (const ms of judder) if (c.tier === 'high') c.frame(ms / 1000);
    expect(c.tier).toBe('medium');
  });

  it('rides out a short burst of hitches (chunk builds, shader warm-up)', () => {
    const c = new TierController('high');
    const burst = Array.from({ length: 20 }, () => 40);
    feed(c, [...smooth(300), ...burst, ...smooth(600)]);
    expect(c.tier).toBe('high');
  });

  it('steps down within about three seconds of the world turning heavy, at 30 fps', () => {
    const c = new TierController('high');
    feed(c, smooth(200));
    let frames = 0;
    while (c.tier === 'high' && frames < 400) {
      c.frame(0.0333);
      frames++;
    }
    expect(c.tier).toBe('medium');
    expect(frames * 0.0333).toBeLessThan(3);
  });

  it('keeps stepping down to Low when Medium is still too heavy', () => {
    const c = new TierController('high');
    feed(c, Array.from({ length: 600 }, () => 33.3));
    expect(c.tier).toBe('low');
  });

  it('steps up when the frame work leaves headroom, and only after holding it', () => {
    const c = new TierController('medium');
    for (let i = 0; i < 300; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('medium');
    for (let i = 0; i < 600; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('high');
  });

  it('does not step up when the work fills the frame, or when it is unmeasured', () => {
    const c = new TierController('medium');
    for (let i = 0; i < 1200; i++) c.frame(1 / 60, 11);
    expect(c.tier).toBe('medium');
    feed(c, smooth(1200));
    expect(c.tier).toBe('medium');
  });

  it('never steps back up to a tier it left for running long (no see-saw)', () => {
    const c = new TierController('high');
    for (let i = 0; i < 200; i++) c.frame(0.025, 3);
    expect(c.tier).toBe('medium');
    for (let i = 0; i < 2000; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('medium');
  });

  it('never steps into Ultra by itself under the default ceiling, whatever the headroom', () => {
    const c = new TierController('high');
    for (let i = 0; i < 6000; i++) c.frame(1 / 60, 1);
    expect(c.tier).toBe('high');
    // From Medium it climbs to High and stops there.
    const m = new TierController('medium');
    for (let i = 0; i < 6000; i++) m.frame(1 / 60, 1);
    expect(m.tier).toBe('high');
  });

  it('steps into Ultra under an Ultra ceiling, after holding the headroom twice as long', () => {
    const c = new TierController('high', 'ultra');
    // Warm-up, the window, then just over the six seconds a step to High asks: not yet.
    for (let i = 0; i < 60 * 11; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('high');
    for (let i = 0; i < 60 * 10; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('ultra');
  });

  it('leaves Ultra for High when its frames run long, and never climbs back', () => {
    const c = new TierController('ultra', 'ultra');
    feed(c, smooth(120));
    for (let i = 0; i < 200 && c.tier === 'ultra'; i++) c.frame(0.024, 3);
    expect(c.tier).toBe('high');
    for (let i = 0; i < 3000; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('high');
  });

  it('never steps down when locked to a tier', () => {
    const c = new TierController('high');
    c.locked = true;
    feed(c, Array.from({ length: 600 }, () => 33.3));
    expect(c.tier).toBe('high');
  });
});

// Round 10 (the smooth lane, DECISIONS 413): the auto tier never changes during a run, never climbs by itself on an
// integrated GPU, and a resolution scaler holds the frame time inside a tier.
describe('the climb ceiling', () => {
  it('lets only a discrete GPU climb, and keeps every other at the tier it starts on', () => {
    expect(climbCeiling('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002503) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'high')).toBe('ultra');
    expect(climbCeiling('ANGLE (Intel, Intel(R) Arc(TM) 130V GPU (8GB) (0x000064A0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'medium')).toBe('medium');
    expect(climbCeiling('Adreno (TM) 740', 'medium')).toBe('medium');
    expect(climbCeiling('', 'high')).toBe('high');
  });

  it('never steps up under its own tier as the ceiling, whatever the headroom', () => {
    const c = new TierController('medium', 'medium');
    for (let i = 0; i < 6000; i++) c.frame(1 / 60, 1);
    expect(c.tier).toBe('medium');
  });
});

describe('TierController in a run', () => {
  it('holds the tier through a run however long the frames run, and steps down on the first frame out of it', () => {
    const c = new TierController('high');
    const seen: string[] = [];
    c.onChange = (t) => seen.push(t);
    c.inRun = true;
    feed(c, Array.from({ length: 600 }, () => 33.3));
    expect(c.tier).toBe('high');
    expect(c.pending).toBe('medium');
    expect(seen).toEqual([]);
    c.inRun = false;
    c.frame(1 / 60);
    expect(c.tier).toBe('medium');
    expect(seen).toEqual(['medium']);
    expect(c.pending).toBeNull();
  });

  it('keeps a step up for between runs, and a step down outranks it', () => {
    const c = new TierController('medium');
    c.inRun = true;
    for (let i = 0; i < 1200; i++) c.frame(1 / 60, 3);
    expect(c.tier).toBe('medium');
    expect(c.pending).toBe('high');
    c.inRun = false;
    c.frame(1 / 60, 3);
    expect(c.tier).toBe('high');
    const d = new TierController('high', 'ultra');
    d.inRun = true;
    for (let i = 0; i < 60 * 25; i++) d.frame(1 / 60, 3);
    expect(d.pending).toBe('ultra');
    for (let i = 0; i < 200; i++) d.frame(0.03, 3);
    expect(d.pending).toBe('medium');
    d.inRun = false;
    d.frame(1 / 60);
    expect(d.tier).toBe('medium');
  });

  it('never compiles a tier between a finish and the next race, only on the title or on results left standing', () => {
    expect(tierMayStep('title', 0, 0)).toBe(true);
    expect(tierMayStep('run', 1e6, 0)).toBe(false);
    expect(tierMayStep('results', 4000, 0)).toBe(false);
    expect(tierMayStep('results', TIER_REST_MS, 0)).toBe(true);
  });

  it('puts a step back that a press caught mid-warm-up, and keeps it for the next rest', () => {
    const c = new TierController('high');
    c.inRun = true;
    feed(c, Array.from({ length: 600 }, () => 33.3));
    expect(c.pending).toBe('medium');
    c.inRun = false;
    c.frame(1 / 60);
    expect(c.tier).toBe('medium');
    c.undo();
    expect([c.tier, c.pending]).toEqual(['high', 'medium']);
    // (Once only: there is nothing before that to go back to.)
    c.undo();
    expect(c.tier).toBe('high');
  });

  it('drops a waiting step when the player picks a tier', () => {
    const c = new TierController('high');
    c.inRun = true;
    feed(c, Array.from({ length: 600 }, () => 33.3));
    expect(c.pending).toBe('medium');
    c.force('high', 'high');
    c.inRun = false;
    c.frame(1 / 60);
    expect(c.tier).toBe('high');
  });
});

describe('ResolutionScaler', () => {
  const run = (s: ResolutionScaler, seconds: number, ms: number, work: number) => {
    for (let t = 0; t < seconds; t += ms / 1000) s.frame(ms / 1000, work);
  };

  it('holds the full scale while the frames are on time', () => {
    const s = new ResolutionScaler();
    run(s, 30, 16.7, 4);
    expect(s.scale).toBe(1);
  });

  it('draws fewer pixels within seconds when the GPU holds the frame', () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    s.onChange = (k) => seen.push(k);
    run(s, 4, 25, 5);
    expect(s.scale).toBeLessThan(1);
    expect(seen[0]).toBe(RENDER_SCALES[1]);
  });

  it('leaves the scale alone when the main thread is what holds the frame', () => {
    const s = new ResolutionScaler();
    run(s, 20, 33.3, 30);
    expect(s.scale).toBe(1);
  });

  it('comes back up a step at a time once the frames hold, slowly to a scale it just left', () => {
    const s = new ResolutionScaler();
    run(s, 3, 25, 5);
    const low = s.scale;
    expect(low).toBeLessThan(1);
    run(s, 6, 16.7, 4);
    expect(s.scale).toBe(low);
    run(s, 20, 16.7, 4);
    expect(s.scale).toBeGreaterThan(low);
  });

  // (Round 10, DECISIONS 426: frames that answer the scale as a GPU-bound frame does, their time by the pixels drawn.)
  const runBy = (s: ResolutionScaler, seconds: number, at: (scale: number) => number, work: number) => {
    for (let t = 0; t < seconds; ) {
      const ms = at(s.scale);
      s.frame(ms / 1000, work);
      t += ms / 1000;
    }
  };

  it('never goes under its last scale', () => {
    const s = new ResolutionScaler();
    runBy(s, 60, (k) => 60 * k * k, 5);
    expect(s.scale).toBe(RENDER_SCALES[RENDER_SCALES.length - 1]);
  });

  it('keeps a step down that made the frames faster', () => {
    const s = new ResolutionScaler();
    runBy(s, 30, (k) => 25 * k * k, 5);
    expect(s.scale).toBe(RENDER_SCALES[1]);
  });

  it('takes back a step down that did not make the frames faster, and goes no deeper for half a minute', () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    s.onChange = (k) => seen.push(k);
    run(s, 25, 25, 5);
    expect(s.scale).toBe(1);
    expect(seen).toEqual([RENDER_SCALES[1], 1]);
    // (Round 11: never for good. It tries again after half a minute, and takes it back again.)
    run(s, 15, 25, 5);
    expect(seen).toEqual([RENDER_SCALES[1], 1, RENDER_SCALES[1], 1]);
    // (A tier change judges afresh.)
    s.reset();
    run(s, 4, 25, 5);
    expect(s.scale).toBe(RENDER_SCALES[1]);
  });
});

// Round 11 (the smooth1 lane, notes/r11-perf.md 3b and 3f): where the browser times the GPU, the scaler judges by the
// GPU's own milliseconds. A 60 Hz screen keeps every frame at 16.7 ms while the GPU has room, and misses vsyncs once it
// has none; the frames alone could not show what a step saved.
describe('ResolutionScaler by the GPU', () => {
  /** `seconds` of 60 Hz frames, the GPU's time for each by the scale (its result a frame late, as the timer's are). */
  const runGpu = (s: ResolutionScaler, seconds: number, gpuAt: (scale: number) => number, work = 4) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      s.gpu(gpuAt(s.scale));
      s.frame(1 / 60, work);
    }
  };
  /** A GPU whose frame is `ms` at the full scale, 80% of it by the pixels. */
  const gpuOf = (ms: number) => (k: number) => ms * (0.2 + 0.8 * k * k);

  it('holds the full scale while the GPU has room, though the frames are all on time either way', () => {
    const s = new ResolutionScaler();
    runGpu(s, 60, gpuOf(15.5));
    expect(s.scale).toBe(1);
    expect(s.byGpu).toBe(true);
  });

  it('steps down within about three seconds when the GPU runs past a 60 Hz frame, though the main thread is idle', () => {
    const s = new ResolutionScaler();
    let t = 0;
    while (s.scale === 1 && t < 10) {
      s.gpu(20);
      s.frame(1 / 60, 3);
      t += 1 / 60;
    }
    expect(s.scale).toBe(RENDER_SCALES[1]);
    expect(t).toBeLessThan(3);
  });

  it('keeps a step down while the scale above would run long, and comes back up once it would not', () => {
    const s = new ResolutionScaler();
    // (Frostfang's heavy first stretch on Medium here: 20 ms of GPU at the full scale.)
    runGpu(s, 5, gpuOf(20));
    expect(s.scale).toBeLessThan(1);
    // (Still 17.5 at the full scale: it stays down.)
    runGpu(s, 20, gpuOf(17.5));
    expect(s.scale).toBeLessThan(1);
    // (High's settled frame here, 15.9 ms: the full scale fits, and it goes back up and stays.)
    runGpu(s, 30, gpuOf(15.9));
    expect(s.scale).toBe(1);
    runGpu(s, 30, gpuOf(15.9));
    expect(s.scale).toBe(1);
  });

  it('comes back to the full scale where the pixels stop mattering, though the GPU sits near its budget', () => {
    const s = new ResolutionScaler();
    // (Frostfang's first 400 m on High here: heavy, and by the pixels. Then a stretch whose frame is 15.8 ms of GPU at any
    // scale: High's next kilometre, measured at 0.72 and at 1 alike.)
    runGpu(s, 6, gpuOf(24));
    expect(s.scale).toBeLessThan(0.85);
    runGpu(s, 60, () => 15.8);
    expect(s.scale).toBe(1);
  });

  it('takes back a step down that did not make the GPU faster (a frame its pixels do not hold)', () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    s.onChange = (k) => seen.push(k);
    runGpu(s, 10, () => 20);
    expect(seen).toEqual([RENDER_SCALES[1], 1]);
    expect(s.hasRoom).toBe(false);
  });

  // DECISIONS 447: the timer's query spans the frame's commands, so a main thread slower than the GPU is timed as the GPU's.
  it("does not step down by the GPU while the main thread's own work fills most of the GPU's frame (a frame the CPU holds)", () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    s.onChange = (k) => seen.push(k);
    // (Low at 6x in the sitting: 19 ms of the thread's work, and the GPU's query 21 ms at any scale.)
    runGpu(s, 20, () => 21, 19);
    expect(s.byGpu).toBe(true);
    expect(seen).toEqual([]);
    // (Unmeasured work is the CPU's too.)
    runGpu(s, 10, gpuOf(24), NaN);
    expect(seen).toEqual([]);
    // (The same GPU with the thread at 4 ms: a frame the pixels hold, and it steps.)
    runGpu(s, 3, gpuOf(24), 4);
    expect(s.scale).toBeLessThan(1);
  });

  // Round 11 (the perf2 lane, notes/r11-perf2.md 4c): a step judged against a lighter second before it.
  it('lets a take-back go when the scale above then runs over what the step measured (a place grown heavier under it)', () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    s.onChange = (k) => seen.push(k);
    // (Pinecrest's run start at High here: 21 ms of GPU before the first step, then a place whose frame is 29 ms at the
    // full scale, 80% of it by the pixels. The step to 0.85 saved a fifth, but was judged against the lighter second.)
    let t = 0;
    for (; t < 12; t += 1 / 60) {
      s.gpu(t < 2.4 ? 21 : 29 * (0.2 + 0.8 * s.scale * s.scale));
      s.frame(1 / 60, 4);
    }
    expect(seen.slice(0, 3)).toEqual([RENDER_SCALES[1], 1, RENDER_SCALES[2]]);
    expect(s.scale).toBeLessThan(1);
  });

  it('lets a take-back go once in half a minute: the next one inside it holds', () => {
    const s = new ResolutionScaler();
    const seen: number[] = [];
    let at85 = 0;
    s.onChange = (k) => {
      seen.push(k);
      if (k === RENDER_SCALES[1]) at85++;
    };
    // (As above to the first take-back, let go; then a place whose pixels stop mattering: 0.72 saves nothing on 29 ms, and
    // its take-back, two seconds after the last was let go, holds 0.85.)
    const gpu = (k: number, t: number) => (t < 2.4 ? 21 : k === 1 ? 29 : k === RENDER_SCALES[1] ? (at85 === 1 ? 22.6 : 28.6) : 28.4);
    for (let t = 0; t < 30; t += 1 / 60) {
      s.gpu(gpu(s.scale, t));
      s.frame(1 / 60, 4);
    }
    expect(seen).toEqual([RENDER_SCALES[1], 1, RENDER_SCALES[2], RENDER_SCALES[1]]);
    expect(s.hasRoom).toBe(false);
  });

  it('waits twice as long before each try up that fails again', () => {
    const s = new ResolutionScaler();
    const ups: number[] = [];
    let t = 0;
    let since = 0;
    s.onChange = (k) => {
      since = 0;
      if (k === 1) ups.push(t);
    };
    // (A GPU whose step down always measures a saving of a fifth, and then reads light enough at 0.85 to try the full
    // scale, which is always over: each try fails the same way.)
    for (; t < 240; t += 1 / 60, since += 1 / 60) {
      s.gpu(s.scale === 1 ? 19 : since < 2.5 ? 14.8 : 11);
      s.frame(1 / 60, 4);
    }
    expect(ups.length).toBeGreaterThanOrEqual(3);
    const gaps = ups.slice(1).map((x, i) => x - ups[i]);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
  });

  it('falls back to the frames when the GPU stops reporting', () => {
    const s = new ResolutionScaler();
    runGpu(s, 3, gpuOf(15));
    expect(s.byGpu).toBe(true);
    for (let t = 0; t < 4; t += 0.025) s.frame(0.025, 5);
    expect(s.byGpu).toBe(false);
    expect(s.scale).toBeLessThan(1);
  });
});

describe('TierController beside the scaler (round 11)', () => {
  it('leaves frames the GPU holds to the scaler while it has room, and steps down once it has none', () => {
    const c = new TierController('high');
    c.scalerRoom = true;
    for (let i = 0; i < 600; i++) c.frame(0.025, 4);
    expect(c.tier).toBe('high');
    c.scalerRoom = false;
    for (let i = 0; i < 200 && c.tier === 'high'; i++) c.frame(0.025, 4);
    expect(c.tier).toBe('medium');
  });

  it('still steps down for frames the main thread holds, whatever the scaler could do', () => {
    const c = new TierController('high');
    c.scalerRoom = true;
    for (let i = 0; i < 200 && c.tier === 'high'; i++) c.frame(0.025, 20);
    expect(c.tier).toBe('medium');
  });

  it('takes no step in the ten seconds after a switch', () => {
    const c = new TierController('high');
    feed(c, smooth(120));
    c.hold(10);
    for (let i = 0; i < 9 * 40; i++) c.frame(0.025, 4);
    expect(c.tier).toBe('high');
    for (let i = 0; i < 200 && c.tier === 'high'; i++) c.frame(0.025, 4);
    expect(c.tier).toBe('medium');
  });

  it('does not climb while the GPU fills most of a 60 Hz frame, however light the main thread', () => {
    const c = new TierController('medium', 'ultra');
    c.gpuP90 = 14;
    for (let i = 0; i < 60 * 20; i++) c.frame(1 / 60, 2);
    expect(c.tier).toBe('medium');
    c.gpuP90 = 8;
    for (let i = 0; i < 60 * 20; i++) c.frame(1 / 60, 2);
    expect(c.tier).toBe('high');
  });
});
// Round 11 (the perf2 lane): the quantiles found in place, not sorted (a typed array's sort copied its window each call),
// and Medium's floor (DECISIONS 436).
describe('the scaler quantiles and floors (round 11, perf2)', () => {
  it('finds the element a sort would put at floor(n q), NaN counted as Infinity', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let round = 0; round < 400; round++) {
      const n = 1 + Math.floor(rnd() * 300);
      const a = Array.from({ length: n + 10 }, () => (rnd() < 0.05 ? NaN : rnd() < 0.3 ? 16.7 : 10 + rnd() * 20));
      const from = Math.floor(rnd() * 10);
      for (const q of [0, 0.5, 0.9, 0.99]) {
        const sorted = a.slice(from, from + n).map((x) => (Number.isNaN(x) ? Infinity : x)).sort((x, y) => x - y);
        expect(quantileOf(a, from, from + n, q)).toBe(sorted[Math.min(n - 1, Math.floor(n * q))]);
      }
    }
  });

  it('keeps Medium at 0.85 at the least, however long the GPU runs, and lets the other tiers go to 0.6', () => {
    for (const [tier, deepest] of [['medium', 0.85], ['high', 0.6], ['ultra', 0.6], ['low', 0.6]] as const) {
      const s = new ResolutionScaler();
      s.setTier(tier);
      for (let t = 0; t < 30; t += 1 / 60) {
        s.gpu(40 * (0.2 + 0.8 * s.scale * s.scale));
        s.frame(1 / 60, 3);
      }
      expect(s.scale, tier).toBe(deepest);
      expect(s.hasRoom, tier).toBe(false);
    }
  });

  it('leaves a scale under a new tier floor at once', () => {
    const s = new ResolutionScaler();
    s.setTier('high');
    for (let t = 0; t < 30; t += 1 / 60) {
      s.gpu(40 * (0.2 + 0.8 * s.scale * s.scale));
      s.frame(1 / 60, 3);
    }
    expect(s.scale).toBe(0.6);
    s.setTier('medium');
    expect(s.scale).toBe(0.85);
  });
});
