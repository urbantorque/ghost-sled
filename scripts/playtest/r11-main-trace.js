async (page) => {
  // Round 11, the main lane after the quiet sitting (DECISIONS 446): where round 11's first ride and its Low at 6x spend
  // the time round 10's do not. A CPU profile (CDP Profiler, 250 us samples) and the app's own state each frame.
  //   mode 'ride': a first visit (every cache emptied, as r10-smooth.js's load), the CPU throttled, Ride clicked the
  //                moment it is in the page; the profile and the frames from the click to the run.
  //   mode 'low':  `?debug&autoride=1&m=<m>&tier=low` with r10-smooth's safe-line pilot (pagework.js's), 6 s at the
  //                throttle to settle, then `seconds` of the run profiled with every frame's interval.
  //                With `first`, the sitting's own run instead (r10-smooth.js's low part): a fresh save, the throttle from
  //                the navigation, `?debug&tier=low&m=<m>`, Ride clicked 2 s after it is in the page, the first run
  //                (its teaching and its start's work) profiled from its first frame, no settling.
  // playwright-cli run-code; window.__trCfg = { base, mode, throttle, m, seconds, rounds }. Prints JSON (the profiles
  // whole: scripts/playtest/r11-main-trace.mjs reads them against the build's source maps).
  const c = Object.assign({ mode: 'ride', throttle: 4, rounds: 2, m: 1, seconds: 10 }, await page.evaluate(() => window.__trCfg || {}));
  const cdp = await page.context().newCDPSession(page);
  const fresh = async () => {
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.clearBrowserCache').catch(() => {});
    await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await page.evaluate(async () => {
      try { localStorage.clear(); } catch {}
      try { for (const k of await caches.keys()) await caches.delete(k); } catch {}
      try {
        const dbs = (await indexedDB.databases?.()) || [];
        await Promise.all(dbs.map((d) => new Promise((r) => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); })));
      } catch {}
    });
    await page.goto('about:blank');
    await cdp.send('Network.clearBrowserCache').catch(() => {});
  };
  const warm = async () => {
    await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.goto('about:blank');
  };
  const startProfile = async () => {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
    await cdp.send('Profiler.start');
  };
  const stopProfile = async () => (await cdp.send('Profiler.stop')).profile;
  const out = { cfg: c, rounds: [] };
  await warm();

  if (c.mode === 'ride') {
    // (DECISIONS 447: the console's warnings and errors from the visit, the autoplay warning among them.)
    let logs = [];
    page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') logs.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
    for (let r = 0; r < c.rounds; r++) {
      await fresh();
      logs = [];
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
      await page.goto(c.base + '?platform=mock', { timeout: 120000, waitUntil: 'commit' });
      const h = await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && window.__gs && window.__gs.phase === 'title' ? performance.now() : null, null, { timeout: 120000, polling: 16 });
      const rideIn = await h.jsonValue();
      // (The app's state each frame from here: the phase, the compile behind the veil, a run asked for, the sound.)
      await page.evaluate(() => {
        const a = window.__gs;
        const F = (window.__trF = []);
        const tick = () => {
          let warming = null; let ctx = null; let core = null;
          try { warming = !!a.world.warming; } catch {}
          try { const au = a.audio; ctx = au && (au.ctx ? au.ctx.state : au.context ? au.context.state : null); core = !!(au && au.core); } catch {}
          // (DECISIONS 447: and what a Ride waits for before the compile: the director, the run's worlds, the run's UI.)
          let dir = null; let rw = null; let rr = null;
          try { dir = !!a.dir; rw = !!a.runWorlds; rr = !!(a.ui && a.ui.runReady); } catch {}
          F.push({ t: Math.round(performance.now()), ph: a.phase, warming, sn: !!a.startNext, ctx, core, dir, rw, rr });
          // (DECISIONS 447: on until the sound's Core is in, to see when it comes after a quick click.)
          if (a.phase !== 'run' || F.length < 400 || (!core && F.length < 1200)) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      // (DECISIONS 447: when the click lands in the page; with noProfile, no profiler, as the sitting's load probe has none.)
      await page.evaluate(() => {
        window.__downAt = window.__clickAt = null;
        addEventListener('pointerdown', () => { window.__downAt ??= performance.now(); }, { capture: true });
        addEventListener('click', () => { window.__clickAt ??= performance.now(); }, { capture: true });
      });
      if (!c.noProfile) await startProfile();
      const t1 = await page.evaluate(() => performance.now());
      await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
      const runAt = await page.waitForFunction(() => (window.__gs.phase === 'run' ? performance.now() : null), null, { timeout: 60000, polling: 16 }).then((x) => x.jsonValue());
      const profile = c.noProfile ? null : await stopProfile();
      const landed = await page.evaluate(() => ({ down: window.__downAt, click: window.__clickAt }));
      // (The sound's Core after a quick click may come after the run starts: 2 s more at the throttle, frames still kept.)
      await page.waitForFunction(() => !!(window.__gs.audio && window.__gs.audio.core), null, { timeout: 4000, polling: 50 }).catch(() => {});
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const frames = await page.evaluate(() => window.__trF);
      const js = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\.js$/.test(e.name)).map((e) => ({ f: e.name.split('/').pop(), t: Math.round(e.startTime), end: Math.round(e.responseEnd) })));
      out.rounds.push({ rideIn: Math.round(rideIn), clickAt: Math.round(t1), runAt: Math.round(runAt), clickToRun: Math.round(runAt - t1), downAt: Math.round(landed.down ?? -1), landedToRun: Math.round(runAt - (landed.down ?? runAt)), frames, js, logs: logs.slice(), profile });
      await page.goto('about:blank');
    }
  } else {
    for (let r = 0; r < c.rounds; r++) {
      if (c.first) {
        await fresh();
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
        await page.goto(`${c.base}?platform=mock&debug&tier=low&m=${c.m}`, { timeout: 120000 });
        await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000 });
        await page.waitForTimeout(2000);
        await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
      } else await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000 });
      if (c.first) await startProfile();
      await page.evaluate(() => {
        const app = window.__gs;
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
      });
      if (!c.first) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
        await page.waitForTimeout(6000);
      }
      await page.evaluate(() => {
        const D = (window.__trD = []);
        let last = performance.now();
        const tick = (t) => { D.push(+(t - last).toFixed(1)); last = t; if (D.length < 20000) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
      // (DECISIONS 447: c.timeline: a devtools timeline trace in place of the profile, the page's main thread's events
      // summed by name as self time, so the browser's own work between and in frames (style, layout, paint, the GPU's
      // commands) is named, not "(program)".)
      if (c.timeline) {
        const ev = [];
        const onData = (p) => { for (const e of p.value) ev.push(e); };
        cdp.on('Tracing.dataCollected', onData);
        const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
        await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8.execute', 'blink', 'gpu', 'cc'] } });
        await page.waitForTimeout(c.seconds * 1000);
        await cdp.send('Tracing.end');
        await done;
        cdp.off('Tracing.dataCollected', onData);
        const dts = await page.evaluate(() => { const D = window.__trD; window.__trD = []; return D.slice(); });
        const meta = await page.evaluate(() => ({ mountain: window.__gs.mountain && window.__gs.mountain.id, z: Math.round(window.__gs.run ? window.__gs.run.sim.s.z : 0), tier: window.__gs.frameStats().tier }));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        // The renderer's main thread: the thread named CrRendererMain in the page's process.
        const names = ev.filter((e) => e.ph === 'M' && e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain');
        const counts = new Map();
        for (const n of names) counts.set(`${n.pid}:${n.tid}`, 0);
        for (const e of ev) { const k = `${e.pid}:${e.tid}`; if (counts.has(k) && e.ph === 'X') counts.set(k, counts.get(k) + 1); }
        const main = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        const xs = ev.filter((e) => e.ph === 'X' && `${e.pid}:${e.tid}` === main && e.dur > 0).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
        const self = new Map();
        const total = new Map();
        const stack = [];
        for (const e of xs) {
          while (stack.length && stack[stack.length - 1].end <= e.ts) stack.pop();
          const top = stack[stack.length - 1];
          if (top) top.child += Math.min(e.dur, top.end - e.ts);
          const f = { name: e.name, end: e.ts + e.dur, dur: e.dur, child: 0 };
          stack.push(f);
          total.set(e.name, (total.get(e.name) || 0) + e.dur);
          f.done = () => self.set(f.name, (self.get(f.name) || 0) + Math.max(0, f.dur - f.child));
          e.f = f;
        }
        for (const e of xs) e.f.done();
        const ms = (m) => Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, +(v / 1000).toFixed(1)]));
        out.rounds.push({ meta, dts, timeline: { events: xs.length, self: ms(self), total: ms(total) } });
        await page.goto('about:blank');
        continue;
      }
      if (!c.first) await startProfile();
      await page.waitForTimeout(c.seconds * 1000);
      const profile = await stopProfile();
      const dts = await page.evaluate(() => { const D = window.__trD; window.__trD = []; return D.slice(); });
      const meta = await page.evaluate(() => ({ mountain: window.__gs.mountain && window.__gs.mountain.id, z: Math.round(window.__gs.run ? window.__gs.run.sim.s.z : 0), tier: window.__gs.frameStats().tier }));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      out.rounds.push({ meta, dts, profile });
      await page.goto('about:blank');
    }
  }
  return JSON.stringify(out);
}
