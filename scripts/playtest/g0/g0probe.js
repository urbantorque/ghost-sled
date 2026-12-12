// Round 12, the g0 lane (notes/r12-g0.md): one scenario of the GPU's time pass by pass (src/render/postfx/passprobe.ts,
// dev server only), in a page of its own opened and closed by this call. The sled is held on the safe line at a pinned
// speed from metre `from` (round 8's gpuprobe.js's pin, unhurt; that script is retired with `?gpu`), so two pages ride the same stretch at the same pace. The
// resolution scaler is pinned (`scale`: 'pin1', or an index into RENDER_SCALES) or left to judge ('free'). After `warm`
// ms the probe's records are cleared and `seconds` of frames are kept: medians and p95 by span, by A/B side when `ab`
// (code with `on`, `g` the App, `w` the World, `g0` the probe) turns a trial on and off every `period` frames. `draws`
// seconds of the draws, counted and timed, follow. `pre` (code, same names) runs once the run is up, before the pins.
//   playwright-cli -s=r12-g0 eval "window.__g0Cfg = { name: 'x', m: 0, tier: 'medium' }"
//   playwright-cli -s=r12-g0 --raw run-code --filename=scripts/playtest/g0/g0probe.js > x.json
async (page) => {
  const c = Object.assign(
    {
      name: 'x',
      base: 'http://127.0.0.1:4920/',
      m: 0,
      tier: 'medium',
      w: 1280,
      h: 720,
      q: '',
      scale: 'pin1',
      from: 400,
      speed: 30,
      warm: 7000,
      seconds: 15,
      draws: 0,
      ab: null,
      period: 30,
      skip: 4,
      pre: '',
      post: '',
      keepFrames: true,
      throttle: 1,
      shots: null,
      stills: null,
      pairShots: null,
      probe: true,
      fullSnow: true,
      shotDir: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/g0/stills',
    },
    (await page.evaluate(() => window.__g0Cfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const p = await ctx.newPage();
  await p.setViewportSize({ width: c.w, height: c.h });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const marks = { start: Date.now() };
  // (`probe: false`: a release build, which has no probe; `?debug` gives it the dev switches it reads, autoride and tier.)
  const url = `${c.base}?platform=mock${c.probe ? '' : '&debug'}${c.tier ? '&tier=' + c.tier : ''}&autoride=1&m=${c.m}&g0=on${c.q}`;
  let cdp = null;
  if (c.throttle > 1) {
    cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  }
  await p.goto(url, { timeout: 120000 });
  await p.waitForFunction((probe) => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world && (window.__gs.world.g0 || !probe), c.probe, { timeout: 120000, polling: 250 });
  marks.run = Date.now() - marks.start;
  const meta = await p.evaluate(
    ({ pre, from, speed, fullSnow }) => {
      const g = window.__gs;
      const w = g.world;
      // (No probe: a stand-in that keeps no records, so the frame intervals are all there is.)
      if (!w.g0) w.g0 = { frames: [], lost: 0, selfMs: 0, gaps: [], available: null, reset() {}, stats() { return {}; }, ab() {}, drawTable() { return null; } };
      const g0 = w.g0;
      // (A save with no run finished draws its snow lite (world.ts liteSnow) until the full one has compiled on a title
      // or a results screen; an autoride page never shows either, so it would ride the whole stretch on the lite snow, a
      // first visit's and no one else's. `fullSnow` (the default) puts the full snow in at once, as a returning player
      // has it, before the warm-up: its compile falls there.)
      const snow0 = w.liteSnow;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (pre) new Function('g', 'w', 'g0', pre)(g, w, g0);
      window.__g0stop = false;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const q = rr.sim.s;
          const cc = rr.sim.course;
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          const v = window.__g0speed ?? speed;
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * v) / 2;
          q.vz = v;
          q.vy = 0;
          q.speed = v;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        if (!window.__g0stop) requestAnimationFrame(pin);
      };
      pin();
      g.run.sim.s.z = from;
      const gl = w.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        tier: g.tiers.tier,
        locked: g.tiers.locked,
        canvas: [w.renderer.domElement.width, w.renderer.domElement.height],
        dpr: devicePixelRatio,
        ctx: gl.getContextAttributes(),
        samples: gl.getParameter(gl.SAMPLES),
        gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '',
        timer: g0.available,
        mountain: g.mountain && g.mountain.id,
        snowAtLoad: snow0,
        pixelRatio: w.renderer.getPixelRatio(),
        targets: w.post && w.post.targets ? w.post.targets.map((t) => [t.width, t.height, t.samples, !!t.depthTexture]) : null,
        snowLite: !!(w.terrain && w.terrain.lite),
      };
    },
    { pre: c.pre, from: c.from, speed: c.speed, fullSnow: c.fullSnow },
  );
  await p.evaluate((scale) => {
    const s = window.__gs.scaler;
    if (scale === 'free') return;
    s.frame = () => {};
    s.go(scale === 'pin1' ? 0 : scale);
  }, c.scale);
  if (c.ab)
    await p.evaluate(
      ({ ab, period }) => {
        const g = window.__gs;
        const w = g.world;
        const f = new Function('on', 'g', 'w', 'g0', ab);
        w.g0.ab('ab', (on) => f(on, g, w, w.g0), period);
      },
      { ab: c.ab, period: c.period },
    );
  await p.waitForTimeout(c.warm);
  await p.evaluate(() => {
    window.__gs.world.g0.reset();
    // (The frame intervals from here, as the page's own rAF sees them.)
    window.__g0dt = [];
    let last = performance.now();
    const tick = (t) => {
      window.__g0dt.push(t - last);
      last = t;
      if (!window.__g0stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const z0 = await p.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? -1));
  const t0 = await p.evaluate(() => performance.now());
  // (Shots while it runs, if asked: `shots` = { dir, every } in ms.)
  if (c.shots) {
    const n = Math.floor((c.seconds * 1000) / c.shots.every);
    for (let i = 0; i < n; i++) {
      await p.waitForTimeout(c.shots.every);
      await p.screenshot({ path: `${c.shots.dir}/${c.name}-${String(i).padStart(2, '0')}.png` }).catch(() => {});
    }
  } else await p.waitForTimeout(c.seconds * 1000);
  const out = await p.evaluate(
    ({ ab, skip, keep, post }) => {
      const g = window.__gs;
      const w = g.world;
      const g0 = w.g0;
      const t1 = performance.now();
      const r = {
        frames: g0.frames.length,
        lost: g0.lost,
        selfMsPerFrame: g0.frames.length ? +(g0.selfMs / g0.frames.length).toFixed(3) : null,
        z1: Math.round(g.run?.sim.s.z ?? -1),
        tierNow: g.tiers.tier,
        scaleNow: w.post.resScale,
        snowNow: w.liteSnow,
        targetsNow: w.post && w.post.targets ? w.post.targets.map((t) => [t.width, t.height, t.samples, !!t.depthTexture]) : null,
        snowLiteNow: !!(w.terrain && w.terrain.lite),
        programs: w.renderer.info.programs ? w.renderer.info.programs.length : null,
        memory: { ...w.renderer.info.memory },
        t1,
      };
      if (ab) {
        r.a = g0.stats({ side: 'a', skip });
        r.b = g0.stats({ side: 'b', skip });
      }
      r.all = g0.stats();
      const sc = {};
      for (const f of g0.frames) sc[f.scale] = (sc[f.scale] || 0) + 1;
      r.scales = sc;
      const dts = window.__g0dt.slice(1).sort((a, b) => a - b);
      r.dt = dts.length ? { n: dts.length, p50: +dts[Math.floor(dts.length / 2)].toFixed(2), p95: +dts[Math.floor(dts.length * 0.95)].toFixed(2), max: +dts[dts.length - 1].toFixed(1), fps: +((1000 * dts.length) / dts.reduce((a, b) => a + b, 0)).toFixed(1), over50: dts.filter((x) => x > 50).length } : null;
      const gs = [...g0.gaps].sort((a, b) => a - b);
      r.gap = gs.length ? { n: gs.length, p50: gs[Math.floor(gs.length / 2)], p95: gs[Math.floor(gs.length * 0.95)] } : null;
      if (keep) {
        const SP = ['pre', 'shadow', 'scene', 'ao', 'shafts', 'taa', 'after', 'lens', 'bloom', 'composite', 'inset', 'labels'];
        r.cols = ['id', 'side', 'since', 'scale', 'z', 'cpu', 'cpuPost', 'cpuAfter', 'total', ...SP];
        r.rows = g0.frames.map((f) => [f.id, f.side, f.since, f.scale, Math.round(f.z), +f.cpu.toFixed(2), +f.cpuPost.toFixed(2), +f.cpuAfter.toFixed(2), +f.total.toFixed(3), ...SP.map((k) => (f.ms[k] === undefined ? null : +f.ms[k].toFixed(3)))]);
      }
      if (post) r.post = new Function('g', 'w', 'g0', post)(g, w, g0);
      return r;
    },
    { ab: !!c.ab, skip: c.skip, keep: c.keepFrames, post: c.post },
  );
  out.seconds = +((out.t1 - t0) / 1000).toFixed(2);
  out.z0 = z0;
  // (Further phases in the same page, each with its own scale ('free' gives the scaler back its judgement), code,
  // warm-up and seconds: `then: [{ label, scale, code, warm, seconds }]`. Their figures go under `phases`.)
  out.phases = [];
  for (const ph of c.then || []) {
    await p.evaluate(
      ({ scale, code }) => {
        const g = window.__gs;
        const s = g.scaler;
        if (scale === 'free') delete s.frame;
        else if (scale !== undefined) {
          s.frame = () => {};
          s.go(scale === 'pin1' ? 0 : scale);
        }
        if (code) new Function('g', 'w', 'g0', code)(g, g.world, g.world.g0);
      },
      { scale: ph.scale, code: ph.code || '' },
    );
    await p.waitForTimeout(ph.warm ?? 5000);
    await p.evaluate(() => window.__gs.world.g0.reset());
    const pz0 = await p.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? -1));
    await p.waitForTimeout((ph.seconds ?? 15) * 1000);
    out.phases.push(
      await p.evaluate(
        ({ label, z0 }) => {
          const g = window.__gs;
          const g0 = g.world.g0;
          const sc = {};
          for (const f of g0.frames) sc[f.scale] = (sc[f.scale] || 0) + 1;
          return { label, frames: g0.frames.length, lost: g0.lost, z0, z1: Math.round(g.run?.sim.s.z ?? -1), tierNow: g.tiers.tier, scaleNow: g.world.post.resScale, snowLiteNow: !!(g.world.terrain && g.world.terrain.lite), scales: sc, all: g0.stats() };
        },
        { label: ph.label || '', z0: pz0 },
      ),
    );
  }
  // (Stills, if asked: the sled held still at each metre of `stills`, the lens let settle, the page shot.)
  out.stills = [];
  for (const z of c.stills || []) {
    await p.evaluate((z) => {
      window.__g0speed = 0.01;
      window.__gs.run.sim.s.z = z;
    }, z);
    await p.waitForTimeout(2500);
    const file = `${c.shotDir}/${c.name}-z${z}.png`;
    await p.screenshot({ path: file }).catch(() => {});
    out.stills.push(file);
  }
  // (Pairs, if asked: `pairShots` = { zs, code, settle }. At each metre the sled held still, the trial off (a), off again
  // a moment later (a2: what moves by itself, the floor of any difference) and on (b), each shot to <shotDir>/<name>/<side>/.)
  out.pairs = [];
  if (c.pairShots) {
    const ps = c.pairShots;
    for (const z of ps.zs) {
      await p.evaluate(
        ({ z, code }) => {
          const g = window.__gs;
          window.__g0speed = 0.01;
          g.run.sim.s.z = z;
          window.__g0pair = new Function('on', 'g', 'w', 'g0', code);
          window.__g0pair(false, g, g.world, g.world.g0);
        },
        { z, code: ps.code },
      );
      await p.waitForTimeout(ps.settle ?? 2500);
      for (const [tag, on] of [['a', false], ['a2', false], ['b', true]]) {
        await p.evaluate((on) => {
          const g = window.__gs;
          window.__g0pair(on, g, g.world, g.world.g0);
        }, on);
        await p.waitForTimeout(tag === 'a' ? 200 : 1200);
        const file = `${c.shotDir}/${c.name}/${tag}/z${z}.png`;
        await p.screenshot({ path: file }).catch((e) => errors.push('shot: ' + String(e).slice(0, 120)));
        out.pairs.push(file);
      }
      await p.evaluate(() => {
        const g = window.__gs;
        window.__g0pair(false, g, g.world, g.world.g0);
      });
    }
  }
  await p.evaluate(() => {
    window.__g0speed = undefined;
  });
  // (A sampling heap profile, garbage included, if asked: `heap` = { seconds, sampling, top }, over the run as it goes on,
  // put down as r11-matrix.js's `alloc` puts it (marks.alloc), so scripts/playtest/r11-perf2-alloc.mjs reads it.)
  if (c.heap) {
    if (!cdp) cdp = await ctx.newCDPSession(p);
    await cdp.send('HeapProfiler.enable');
    const m0 = await p.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
    const z0h = await p.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? -1));
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: c.heap.sampling || 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await p.waitForTimeout((c.heap.seconds || 15) * 1000);
    const prof = await cdp.send('HeapProfiler.stopSampling');
    const flat = [];
    const walk = (n, stack) => {
      const cf = n.callFrame;
      const here = { fn: cf.functionName, url: (cf.url || '').split('/').pop(), line: cf.lineNumber, col: cf.columnNumber };
      const st = [here, ...stack].slice(0, 6);
      if (n.selfSize > 0) flat.push({ self: n.selfSize, stack: st });
      for (const ch of n.children || []) walk(ch, st);
    };
    walk(prof.profile.head, []);
    flat.sort((x, y) => y.self - x.self);
    const total = flat.reduce((s, x) => s + x.self, 0);
    const z1h = await p.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? -1));
    marks.alloc = { seconds: c.heap.seconds || 15, sampling: c.heap.sampling || 4096, totalBytes: total, top: flat.slice(0, c.heap.top || 4000), heapStart: m0, z0: z0h, z1: z1h, phase: await p.evaluate(() => window.__gs.phase) };
  }
  if (c.draws > 0) {
    await p.evaluate(() => {
      const g0 = window.__gs.world.g0;
      if (g0.abState) g0.ab(null);
      g0.on = false;
      g0.reset();
      g0.draws = 'time';
    });
    await p.waitForTimeout(c.draws * 1000);
    out.draws = await p.evaluate(() => {
      const g0 = window.__gs.world.g0;
      g0.draws = '';
      return g0.drawTable(80);
    });
  }
  await p.evaluate(() => {
    window.__g0stop = true;
  });
  if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  await p.close();
  return JSON.stringify({ name: c.name, cfg: c, meta, marks, errors: errors.slice(0, 40), ...out });
}
