async (page) => {
  // Round 11, the main lane after the quiet sitting (DECISIONS 446): where round 11's first ride and its Low at 6x spend
  // the time round 10's do not. A CPU profile (CDP Profiler, 250 us samples) and the app's own state each frame.
  //   mode 'ride': a first visit (every cache emptied, as r10-smooth.js's load), the CPU throttled, Ride clicked the
  //                moment it is in the page; the profile and the frames from the click to the run.
  //   mode 'low':  `?debug&autoride=1&m=<m>&tier=low` with r10-smooth's safe-line pilot (pagework.js's), 6 s at the
  //                throttle to settle, then `seconds` of the run profiled with every frame's interval.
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
    for (let r = 0; r < c.rounds; r++) {
      await fresh();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
      await page.goto(c.base + '?platform=mock', { timeout: 120000, waitUntil: 'commit' });
      const h = await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && window.__gs && window.__gs.phase === 'title' ? performance.now() : null, null, { timeout: 120000, polling: 16 });
      const rideIn = await h.jsonValue();
      // (The app's state each frame from here: the phase, the compile behind the veil, a run asked for, the sound.)
      await page.evaluate(() => {
        const a = window.__gs;
        const F = (window.__trF = []);
        const tick = () => {
          let warming = null; let ctx = null;
          try { warming = !!a.world.warming; } catch {}
          try { const au = a.audio; ctx = au && (au.ctx ? au.ctx.state : au.context ? au.context.state : null); } catch {}
          F.push({ t: Math.round(performance.now()), ph: a.phase, warming, sn: !!a.startNext, ctx });
          if (a.phase !== 'run' || F.length < 400) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await startProfile();
      const t1 = await page.evaluate(() => performance.now());
      await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
      const runAt = await page.waitForFunction(() => (window.__gs.phase === 'run' ? performance.now() : null), null, { timeout: 60000, polling: 16 }).then((x) => x.jsonValue());
      const profile = await stopProfile();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const frames = await page.evaluate(() => window.__trF);
      const js = await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\.js$/.test(e.name)).map((e) => ({ f: e.name.split('/').pop(), t: Math.round(e.startTime), end: Math.round(e.responseEnd) })));
      out.rounds.push({ rideIn: Math.round(rideIn), clickAt: Math.round(t1), runAt: Math.round(runAt), clickToRun: Math.round(runAt - t1), frames, js, profile });
      await page.goto('about:blank');
    }
  } else {
    for (let r = 0; r < c.rounds; r++) {
      await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000 });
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
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
      await page.waitForTimeout(6000);
      await page.evaluate(() => {
        const D = (window.__trD = []);
        let last = performance.now();
        const tick = (t) => { D.push(+(t - last).toFixed(1)); last = t; if (D.length < 20000) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
      await startProfile();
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
