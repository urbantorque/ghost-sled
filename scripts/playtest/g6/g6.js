// Round 12, the g1 lane: G6's yardstick, one page (notes/r12-g1.md, "G6's yardstick"). A release build served by
// g6-serve.mjs, loaded fresh as a first visit (the page's storage cleared before it loads), at the Low a player reaches
// (`tier: 'reached'`: the page made at its own guess, then stepped to Low as the controller steps it, so its canvas has
// no antialias) or forced (`'forced'`: ?tier=low, a 4x canvas), the full snow put in as a returning player has it, the
// sled held on the safe line at a pinned speed from metre `from`, the scaler pinned at 1, the CPU throttled `throttle`
// times once the run is up. After `warm` ms, `seconds` of frames are kept:
//   - script: the App's frame callback, timed around it (App.frame: everything the game's script does in a frame, the
//     draw calls' own JS included), in throttled ms and divided back to 1x;
//   - gpu: the GPU's time for the whole frame, from the game's own frame query (gputimer.ts onSample), as the scaler
//     reads it (blank where the browser has no timer query);
//   - the frame intervals.
// g6.sh runs pages of two builds in turn (ABBA) and g6-digest.mjs pairs them. (Round 12, the g1 lane: or one build two
// ways, `flat`: the page at `base` itself, a side's own tier (`tierA`, `tierB`) and query (`qa`, `qb`): Medium against
// High each loaded as its tier, or a dev switch on the dev server, `?aa=on`.)
//   playwright-cli -s=<session> eval "window.__g6Cfg = { base: 'http://127.0.0.1:4922/', side: 'a', m: 0 }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/g6/g6.js > page.json
async (page) => {
  const c = Object.assign(
    { name: 'x', base: 'http://127.0.0.1:4922/', side: 'a', m: 0, tier: 'reached', w: 1280, h: 720, throttle: 6, from: 600, speed: 30, warm: 8000, seconds: 15, fullSnow: true, q: '' },
    (await page.evaluate(() => window.__g6Cfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const p = await ctx.newPage();
  await p.setViewportSize({ width: c.w, height: c.h });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await p.addInitScript(() => {
    // (Both builds share an origin: each page starts as a first visit.)
    try {
      localStorage.clear();
    } catch {}
    const L = (window.__g6 = { on: false, script: [], gpu: [], dt: [], hooked: false });
    let last = performance.now();
    const tick = (t) => {
      const a = window.__gs;
      if (a && a.world && !L.hooked) {
        L.hooked = true;
        const orig = a.frame;
        a.frame = function (now) {
          const t0 = performance.now();
          try {
            return orig.call(this, now);
          } finally {
            if (L.on) L.script.push(performance.now() - t0);
          }
        };
        const gt = a.gpuTimer;
        if (gt && gt.available) {
          const prev = gt.onSample;
          gt.onSample = (ms, tag) => {
            if (L.on) L.gpu.push(ms);
            if (prev) prev(ms, tag);
          };
        }
      }
      if (L.on) L.dt.push(t - last);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const tier = (c.side === 'a' ? c.tierA : c.tierB) || c.tier;
  c.tier = tier;
  const q = c.q + ((c.side === 'a' ? c.qa : c.qb) || '');
  const url = `${c.base}${c.flat ? '' : c.side + '/'}?platform=mock&debug${tier === 'forced' ? '&tier=low' : tier && tier !== 'reached' ? '&tier=' + tier : ''}&autoride=1&m=${c.m}${q}`;
  const t0 = Date.now();
  await p.goto(url, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
  const loadMs = Date.now() - t0;
  const meta = await p.evaluate(
    ({ tier, from, speed, fullSnow, scaleIdx }) => {
      const g = window.__gs;
      const w = g.world;
      const snow0 = w.liteSnow;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (tier === 'reached') g.tiers.force('low', g.tiers.tier);
      const s = g.scaler;
      s.frame = () => {};
      // (Pinned at full size, or at another of RENDER_SCALES by its index, `scaleIdx`: 1 is 0.85.)
      s.go(scaleIdx || 0);
      window.__g6stop = false;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const q = rr.sim.s;
          const cc = rr.sim.course;
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * speed) / 2;
          q.vz = speed;
          q.vy = 0;
          q.speed = speed;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        if (!window.__g6stop) requestAnimationFrame(pin);
      };
      pin();
      g.run.sim.s.z = from;
      const gl = w.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        tier: g.tiers.tier,
        mountain: g.mountain && g.mountain.id,
        antialias: gl.getContextAttributes().antialias,
        samples: gl.getParameter(gl.SAMPLES),
        canvas: [w.renderer.domElement.width, w.renderer.domElement.height],
        gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '',
        timer: !!(g.gpuTimer && g.gpuTimer.available),
        snowAtLoad: snow0,
      };
    },
    { tier: c.tier, from: c.from, speed: c.speed, fullSnow: c.fullSnow, scaleIdx: c.scaleIdx },
  );
  const cdp = await ctx.newCDPSession(p);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  await p.waitForTimeout(c.warm);
  const z0 = await p.evaluate(() => {
    const L = window.__g6;
    L.script.length = 0;
    L.gpu.length = 0;
    L.dt.length = 0;
    L.on = true;
    return Math.round(window.__gs.run?.sim.s.z ?? -1);
  });
  await p.waitForTimeout(c.seconds * 1000);
  const out = await p.evaluate((throttle) => {
    const L = window.__g6;
    L.on = false;
    window.__g6stop = true;
    const g = window.__gs;
    const sum = (v, k = 1) => {
      if (!v.length) return null;
      const s = v.map((x) => x / k).sort((x, y) => x - y);
      const at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
      return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: +s[s.length - 1].toFixed(2) };
    };
    const dts = L.dt.slice(1);
    return {
      z1: Math.round(g.run?.sim.s.z ?? -1),
      tierNow: g.tiers.tier,
      phaseNow: g.phase,
      script: sum(L.script),
      script1x: sum(L.script, throttle),
      gpu: sum(L.gpu),
      dt: sum(dts),
      fps: dts.length ? +((1000 * dts.length) / dts.reduce((x, y) => x + y, 0)).toFixed(1) : null,
      over50: dts.filter((x) => x > 50).length,
      programs: g.world.renderer.info.programs ? g.world.renderer.info.programs.length : null,
    };
  }, c.throttle);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  await p.close();
  return JSON.stringify({ name: c.name, cfg: c, loadMs, meta, z0, errors: errors.slice(0, 20), ...out });
}
