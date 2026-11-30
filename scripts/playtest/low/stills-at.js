// Round 8: still frames that hold the run still, for blind before-and-after pairs. frames.js shoots a live pilot's
// run, so two builds' frames at the same metre differ in where the rider is, which ghost is in view and what the HUD
// says, and a critic judges the run rather than the change. Here a pool rider is replayed as the player (?demo=N:
// its own inputs, dashes and wards) on a virtual clock, exactly as motion30.js does, and each frame is the first
// tick at or past its metre, so two builds with the same sim and pools show the same tick: the same rider pose, the
// same ghosts, the same light. The HUD's DOM is hidden; labels drawn in the canvas stay (they are part of the picture
// and the same on both builds). Effects that roll Math.random may differ; the sim does not.
//   playwright-cli -s=st eval "window.__stillsCfg = { base: 'http://127.0.0.1:4860/', out: 'C:/.../high/', tier: 'high', m: 0, demo: 0, zs: [300, 900] }"
//   playwright-cli -s=st run-code --filename=scripts/playtest/stills.js
// scripts/playtest/stills.sh shoots the round's fixed list (frames-r7.json) for every mountain on the tiers named.
async (page0) => {
  // (Round 10, the low lane: the stills are taken in a page of their own, closed at the end without its unload handlers.
  // Left on the virtual clock, the CLI's own page once hung its next navigation for ten minutes after the last still.)
  const page = await page0.context().newPage();
  try {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4860/', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/stills-default/', tier: 'high', m: 0, demo: 0, zs: [300], extra: '' },
    (await page0.evaluate(() => window.__stillsCfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  if (c.width && c.height) await page.setViewportSize({ width: c.width, height: c.height });
  // A fresh save every load: a save left by the last load lays a different field (a first run's riders read you).
  await page.goto(c.base);
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  // (Round 10, the smooth2 lane: `at`, seconds. The page runs on the virtual clock below from its first script, its
  // frames stepped here until the world's compile behind the title is done, then on to `at` on that clock, and only
  // then does Ride go: two builds whose compiles take different times start the run at the same page time, so the
  // lens's sway and the field's labels stand at the same phase in both. Without it, ?autoride rides once ready.)
  // (Round 10, the low lane: `seed`, Math.random seeded from the page's first script, so the snowfall, the spray and
  // every other effect that rolls dice roll the same on two builds whose code takes the same path: a still pair then
  // differs only where the change does, and a change that should show nothing can be proved pixel for pixel.)
  if (c.seed) {
    await page.addInitScript((seed) => {
      let a = seed >>> 0;
      window.__reseed = (x) => (a = x >>> 0);
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, Number(c.seed) || 7);
  }
  if (c.at) {
    await page.addInitScript(() => {
      const vc = { t: performance.now(), q: [], timers: [], id: 1 };
      window.__vcEarly = vc;
      performance.now = () => vc.t;
      window.requestAnimationFrame = (cb) => {
        vc.q.push(cb);
        return vc.id++;
      };
      window.cancelAnimationFrame = () => {};
      window.setTimeout = (fn, ms, ...a) => {
        const id = vc.id++;
        vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} });
        return id;
      };
      window.clearTimeout = (id) => {
        vc.timers = vc.timers.filter((x) => x.id !== id);
      };
      vc.step = (dt) => {
        vc.t += dt;
        const due = vc.timers.filter((x) => x.at <= vc.t);
        if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
        for (const x of due) {
          try {
            x.fn();
          } catch (e) {
            console.error(e);
          }
        }
        const q = vc.q;
        vc.q = [];
        for (const cb of q) cb(vc.t);
      };
    });
    await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&m=${c.m}&demo=${c.demo}${c.extra}`);
    // (Frames stepped one at a time at about the real rate, so the page's real work (the compile, the chunks fetched)
    // goes on as it would and the clock does not run on past `at` meanwhile. No waitForFunction: its polling runs on the
    // clocks replaced.)
    const t0 = Date.now();
    for (;;) {
      const st = await page.evaluate(() => {
        const vc = window.__vcEarly;
        vc.step(1000 / 60);
        const g = window.__gs;
        return { ok: !!(g && g.phase === 'title' && g.world && !g.world.warming && document.querySelector('[data-fk="ride"]')), t: vc.t };
      });
      if (st.ok) {
        if (st.t > c.at * 1000) throw new Error('stills: the title came ready at ' + Math.round(st.t) + ' ms, after at');
        break;
      }
      if (Date.now() - t0 > 240000) throw new Error('stills: the title never came ready');
      await page.waitForTimeout(16);
    }
    // (Round 10, the low lane: `settle`, ms of real time with the page's clock held, so what loads in the background (the
    // mountain's riders' records, the director, the run's worlds) is in on both builds before Ride. Without it two builds
    // could pick another field at Ride, and the chase framed its rival: frames of one tick that differed in framing.)
    if (c.settle !== 0) await page.waitForTimeout(c.settle || 8000);
    // (On to `at` on the page's clock, then Ride; its waits (the records, the director) are long done by then.)
    for (;;) {
      const t = await page.evaluate((at) => {
        const vc = window.__vcEarly;
        for (let i = 0; i < 30 && vc.t < at * 1000; i++) vc.step(1000 / 60);
        return vc.t;
      }, c.at);
      if (t >= c.at * 1000) break;
    }
    await page.evaluate((seed) => {
      // (The dice set again at Ride: the frames before it depend on how long the compile took.)
      if (window.__reseed && seed) window.__reseed(Number(seed) || 7);
      window.__gs.ride();
      for (let i = 0; i < 3 && !(window.__gs.phase === 'run' && window.__gs.run); i++) window.__vcEarly.step(1000 / 60);
    }, c.seed || 0);
  } else {
    await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&autoride=1&m=${c.m}&demo=${c.demo}${c.extra}`);
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000 });
  }
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  // (Round 10, the low lane: `reorder`, the draw-order trial lowprof.js makes, for stills of it: `dome`, `massif`, `sea`.)
  if (c.reorder) {
    await page.evaluate((r) => {
      const w = window.__gs.world;
      const want = String(r).split(',');
      if (want.includes('dome') && w.sky && w.sky.dome) w.sky.dome.renderOrder = 50;
      if (want.includes('massif') && w.sky && w.sky.massif && w.sky.massif.mesh) w.sky.massif.mesh.renderOrder = 49;
      if (want.includes('sea') && w.gullhaven && w.gullhaven.seaMesh) w.gullhaven.seaMesh.renderOrder = 48;
      if (want.includes('valley') && w.gablefall && w.gablefall.valleyMesh) w.gablefall.valleyMesh.renderOrder = 47;
      if (want.includes('midground') && w.midground && w.midground.shoulder) w.midground.shoulder.renderOrder = 1;
    }, c.reorder);
  }
  await page.evaluate(() => {
    // (Round 10: the clock installed at the page's first script, with `at`, is the one kept.)
    const vc = window.__vcEarly || { t: performance.now(), q: [], timers: [], id: 1 };
    if (!window.__vcEarly) performance.now = () => vc.t;
    window.requestAnimationFrame = (cb) => {
      vc.q.push(cb);
      return vc.id++;
    };
    window.cancelAnimationFrame = () => {};
    window.setTimeout = (fn, ms, ...a) => {
      const id = vc.id++;
      vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} });
      return id;
    };
    window.clearTimeout = (id) => {
      vc.timers = vc.timers.filter((x) => x.id !== id);
    };
    vc.step = (dt) => {
      vc.t += dt;
      const due = vc.timers.filter((x) => x.at <= vc.t);
      if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
      for (const x of due) {
        try {
          x.fn();
        } catch (e) {
          console.error(e);
        }
      }
      const q = vc.q;
      vc.q = [];
      for (const cb of q) cb(vc.t);
    };
    const zNow = () => {
      const r = window.__gs.run;
      return r && window.__gs.phase === 'run' ? r.sim.s.z : -1;
    };
    window.__stSkip = (zTo) => {
      for (let i = 0; i < 400; i++) {
        const z = zNow();
        if (z < 0) return { end: true, z };
        if (z >= zTo) return { done: true, z };
        vc.step(50);
      }
      return { more: true, z: zNow() };
    };
    // Exact steps until the sled reaches z (at most n of them), then the tick it is on.
    // (Round 8's review lanes: the frame's cost, summed over every pass of the last frame stepped, as frames.js
    // and speedstrips.js count it.)
    const gl = window.__gs.world && window.__gs.world.renderer;
    if (gl && gl.info) gl.info.autoReset = false;
    window.__stTo = (z, n) => {
      for (let i = 0; i < n; i++) {
        const now = zNow();
        if (now < 0 || now >= z) break;
        if (gl && gl.info) gl.info.reset();
        vc.step(1000 / 60);
      }
      const r = window.__gs.run;
      const info = gl && gl.info ? { calls: gl.info.render.calls, tris: gl.info.render.triangles } : null;
      return { z: zNow(), tick: r ? r.sim.tick : -1, info };
    };
  });
  const shots = [];
  for (const z of [...c.zs].sort((a, b) => a - b)) {
    let st;
    // Exact 1/60 s steps from the start line (a coarse fast-forward leaves the camera's smoothing with a different
    // history, so the same tick was framed differently), handing back to the driver every 300 steps.
    do st = await page.evaluate((zz) => window.__stTo(zz, 300), z);
    while (st.z >= 0 && st.z < z);
    if (st.z < 0) break;
    const name = `m${c.m}-z${String(z).padStart(4, '0')}.png`;
    await page.screenshot({ path: `${c.out}${name}` });
    shots.push({ z, at: Math.round(st.z * 10) / 10, tick: st.tick, calls: st.info && st.info.calls, tris: st.info && st.info.tris });
  }
    return JSON.stringify({ m: c.m, tier: c.tier, demo: c.demo, shots, errors });
  } finally {
    await page.close({ runBeforeUnload: false }).catch(() => {});
  }
}
