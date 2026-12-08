async (page) => {
  // Round 11, the main lane after the sitting (DECISIONS 447): what a per-frame cost of round 11's is worth on Low at 6x,
  // measured by taking it away on every other frame of one run: the frame callback's script (ms, wrapped) on each frame
  // without it against the mean of its two neighbours with it, so the place on the course and the CPU's own swings (on
  // battery, other sessions' work) fall on both alike. (Taken away a window at a time, 2 s each, the control alone
  // differed by 2.9 ms a frame at 6x: ablate1; frame by frame at 6x, by 0.3 +- 0.7, the throttle's own slices: ablate2.
  // At 1x a frame's script is steady enough to price a cost of a few hundredths of a millisecond; at 6x it is about
  // six times as much.) `?debug&autoride=1&m=<m>&tier=low` with r11-main-trace.js's safe-line pilot, `settle` s at
  // the throttle, then `seconds` of frames. A run that ends is carried on by Run Again.
  //   toggle: none (the control) | gpu (the GPU timer) | gpuhalf (the GPU timer on every other frame of the kept ones) | hints (updateHints) | arch (archAhead) | hud (ui.updateHud) |
  //           ghosts (the riders' poses) | labels (the riders' labels drawn) | all (gpu, hints, arch, hud, ghosts)
  // playwright-cli run-code; window.__abCfg = { base, m, throttle, toggle, seconds, settle }. Prints JSON.
  const c = Object.assign({ throttle: 1, m: 5, toggle: 'none', seconds: 40, settle: 6 }, await page.evaluate(() => window.__abCfg || {}));
  const cdp = await page.context().newCDPSession(page);
  // (A warm visit first: a fresh browser's first loads wait on its own start.)
  await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000 });
  await page.evaluate(() => {
    const app = window.__gs;
    const pilot = () => {
      const sim = app.run.sim;
      const co = sim.course;
      app.run.input = {
        sample: () => {
          const s = sim.s;
          if (!s.grounded) return { steer: 4, action: false };
          const look = s.z + 4 + s.speed * 0.35;
          const err = Math.atan2(co.safeX(look) - s.x, look - s.z) - s.velHeading + (co.safeX(s.z) - s.x) * 0.08;
          return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
        },
      };
      window.__abRun = app.run;
    };
    pilot();
    window.__abPilot = pilot;
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  await page.waitForTimeout(c.settle * 1000);
  const res = await page.evaluate(async (c) => {
    const app = window.__gs;
    const proto = Object.getPrototypeOf(app);
    const kept = {};
    const off = {
      gpu: [() => { kept.gpu = app.gpuTimer; app.gpuTimer = null; }, () => { app.gpuTimer = kept.gpu; }],
      // (Every other away frame only: half the timer's cost taken, as Low's cut does, DECISIONS 447.)
      gpuhalf: [() => { kept.gh = (kept.gh || 0) + 1; if (kept.gh & 1) { kept.gpu = app.gpuTimer; app.gpuTimer = null; } }, () => { if (kept.gh & 1) app.gpuTimer = kept.gpu; }],
      hints: [() => { app.updateHints = () => {}; }, () => { delete app.updateHints; }],
      arch: [() => { app.archAhead = () => {}; }, () => { delete app.archAhead; }],
      hud: [() => { app.ui.updateHud = () => {}; }, () => { delete app.ui.updateHud; }],
      ghosts: [() => { app.world.ghosts.update = () => {}; }, () => { delete app.world.ghosts.update; }],
      labels: [() => { app.world.ghosts.drawLabels = () => {}; }, () => { delete app.world.ghosts.drawLabels; }],
    };
    const set = c.toggle === 'all' ? ['gpu', 'hints', 'arch', 'hud', 'ghosts'] : c.toggle === 'none' ? [] : [c.toggle];
    const keptMs = [];
    const awayMs = [];
    // (Every frame in order: away or not, its script, or null for one left out.)
    const seq = [];
    let n = 0;
    let on = true;
    // The frame callback, wrapped: on every other frame the cost is taken away for its length and put back after.
    app.frame = function (t) {
      if (!on) return proto.frame.call(this, t);
      const away = (n++ & 1) === 1;
      if (away) for (const k of set) off[k][0]();
      const t0 = performance.now();
      try {
        proto.frame.call(this, t);
      } finally {
        const d = performance.now() - t0;
        if (away) for (const k of set) off[k][1]();
        // (Frames of a run that is not the pilot's, or not a run, are left out.)
        const ok = app.phase === 'run' && app.run === window.__abRun;
        if (ok) (away ? awayMs : keptMs).push(d);
        seq.push(ok ? [away ? 1 : 0, d] : null);
      }
    };
    // (The occluders' measure, outside the frame: how often the HUD's layout is marked moved, and what reading the
    // rects costs, in the ResizeObserver's callback after the browser's layout.)
    const occ = { marks: 0, measures: 0, ms: 0 };
    const ui = app.ui;
    const uiProto = Object.getPrototypeOf(ui);
    ui.markOcc = function () { occ.marks++; return uiProto.markOcc.call(this); };
    ui.measureOcc = function () { const t0 = performance.now(); const r = uiProto.measureOcc.call(this); occ.ms += performance.now() - t0; occ.measures++; return r; };
    const until = performance.now() + c.seconds * 1000;
    while (performance.now() < until) {
      await new Promise((r) => setTimeout(r, 500));
      if (app.phase !== 'run' || app.run !== window.__abRun) {
        await new Promise((r) => setTimeout(r, 1500));
        if (app.phase !== 'run') try { app.runAgain(); } catch {}
        for (let k = 0; k < 100 && !(app.phase === 'run' && app.run); k++) await new Promise((r) => setTimeout(r, 100));
        if (app.run) window.__abPilot();
      }
    }
    on = false;
    delete app.frame;
    delete ui.markOcc;
    delete ui.measureOcc;
    return { keptMs, awayMs, seq, occ: { ...occ, ms: +occ.ms.toFixed(1), seconds: c.seconds }, mountain: app.mountain && app.mountain.id, tier: app.frameStats().tier };
  }, c);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.goto('about:blank');
  // Each set's mean and median, and the difference of the means with its standard error.
  const st = (a) => {
    const s = [...a].sort((x, y) => x - y);
    const mean = a.reduce((p, x) => p + x, 0) / Math.max(1, a.length);
    const v = a.reduce((p, x) => p + (x - mean) ** 2, 0) / Math.max(1, a.length - 1);
    return { n: a.length, mean: +mean.toFixed(3), median: +(s[Math.floor(s.length / 2)] ?? NaN).toFixed(3), p90: +(s[Math.floor(s.length * 0.9)] ?? NaN).toFixed(3), se: Math.sqrt(v / Math.max(1, a.length)) };
  };
  const k = st(res.keptMs);
  const a = st(res.awayMs);
  // Paired: each away frame against the mean of the kept frames either side of it.
  const pairs = [];
  for (let i = 1; i + 1 < res.seq.length; i++) {
    const [x, y, z] = [res.seq[i - 1], res.seq[i], res.seq[i + 1]];
    if (x && y && z && y[0] === 1 && x[0] === 0 && z[0] === 0) pairs.push((x[1] + z[1]) / 2 - y[1]);
  }
  const pd = st(pairs);
  return JSON.stringify({ cfg: c, mountain: res.mountain, tier: res.tier, kept: k, away: a, saved: +(k.mean - a.mean).toFixed(3), savedSe: +Math.hypot(k.se, a.se).toFixed(3), savedMedian: +(k.median - a.median).toFixed(3), paired: { n: pd.n, mean: pd.mean, se: +pd.se.toFixed(3), median: pd.median }, occ: res.occ });
}
