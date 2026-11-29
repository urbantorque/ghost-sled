// Round 10, the load lane (notes/r10-load.md): the first load and a click on Ride, two builds side by side in one
// browser, interleaved (the order turns each round), after one warm load of each origin. Each round of each build is a
// first visit: the HTTP cache, the music cache, the save and the album cleared. At a CPU throttle, from navigation:
//   ff        the first frame (the game's 'gs-first-frame' mark)
//   rideIn    Ride in the page with the title up
//   click     a click on Ride to the run's phase ('run') seen by the script: the click, with the driver's own time
//   inPage    the pointer going down to the click handled with the run started, in the page: what the click costs
//   paint     a click on Ride to the run's first frame drawn (the next animation frame once the phase is 'run')
//   runAt     the run's phase from navigation (Ride works: in the page and clicked)
//   longest   the longest frame in the first 2 s of the run (rAF intervals)
//   js        the JavaScript fetched before Ride was in the page (bytes, decoded), and the files after it
// With `wait` (ms), the click waits that long after Ride is in the page: a player who looks first (the idle work done).
//   playwright-cli -s=r10-load eval "window.__ldCfg = { builds: { base: 'http://127.0.0.1:4920/r10-load-base/', load: 'http://127.0.0.1:4920/r10-load/' }, throttles: [1, 4], rounds: 4 }"
//   playwright-cli -s=r10-load --raw run-code --filename=scripts/playtest/r10-load.js > out.json
async (page) => {
  const c = Object.assign({ builds: {}, throttles: [1, 4], rounds: 4, wait: 0, query: '?platform=mock' }, (await page.evaluate(() => window.__ldCfg).catch(() => null)) || {});
  const cdp = await page.context().newCDPSession(page);
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const fresh = async (base) => {
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.clearBrowserCache').catch(() => {});
    await page.goto(base + c.query, { timeout: 120000 }).catch(() => {});
    await page.evaluate(async () => {
      try {
        localStorage.clear();
      } catch {}
      try {
        for (const k of await caches.keys()) await caches.delete(k);
      } catch {}
      try {
        const dbs = (await indexedDB.databases?.()) || [];
        await Promise.all(dbs.map((d) => new Promise((r) => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = () => r(); })));
      } catch {}
    });
    await page.goto('about:blank');
    await cdp.send('Network.clearBrowserCache').catch(() => {});
  };
  // The page's own frame clock, before any of the game's script runs (every page from here on).
  await page.addInitScript(() => {
    const F = (window.__ldF = []);
    // The click's own cost in the page: from the pointer going down to the click handled with the run's phase set
    // (a window listener in the bubble phase runs after the button's own handler).
    window.__ldIn = null;
    addEventListener('pointerdown', () => (window.__ldIn = { down: performance.now() }), { capture: true });
    addEventListener('click', () => {
      if (window.__ldIn && window.__gs && window.__gs.phase === 'run') window.__ldIn.run = performance.now();
    });
    const tick = (now) => {
      F.push(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // A fresh headless browser's first loads stall 9 to 13 s on any build: load each origin once, untimed.
  for (const base of Object.values(c.builds)) {
    await page.goto(base + c.query, { timeout: 120000 }).catch(() => {});
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.goto('about:blank');
  }
  const names = Object.keys(c.builds);
  const rows = [];
  for (let r = 0; r < c.rounds; r++) {
    for (const t of c.throttles) {
      const order = r % 2 ? [...names].reverse() : names;
      for (const name of order) {
        const base = c.builds[name];
        await fresh(base);
        const before = msgs.length;
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: t });
        await page.goto(base + c.query, { timeout: 120000, waitUntil: 'commit' });
        const rideIn = await page
          .waitForFunction(() => (document.querySelector('[data-fk="ride"]') && window.__gs && window.__gs.phase === 'title' ? performance.now() : null), null, { timeout: 120000, polling: 16 })
          .then((h) => h.jsonValue());
        if (c.wait) await page.waitForTimeout(c.wait);
        const t1 = await page.evaluate(() => performance.now());
        await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
        const runAt = await page.waitForFunction(() => (window.__gs.phase === 'run' ? performance.now() : null), null, { timeout: 60000, polling: 16 }).then((h) => h.jsonValue());
        await page.waitForTimeout(2000 * Math.max(1, t / 2));
        const m = await page.evaluate(
          ([t1, runAt]) => {
            const F = window.__ldF || [];
            const after = F.filter((x) => x > runAt);
            const dts = [];
            for (let i = 1; i < F.length; i++) if (F[i] > runAt && F[i] < runAt + 2000) dts.push(F[i] - F[i - 1]);
            const a = window.__gs && window.__gs.audio;
            return {
              ff: (performance.getEntriesByName('gs-first-frame')[0] || {}).startTime,
              inPage: window.__ldIn && window.__ldIn.run ? window.__ldIn.run - window.__ldIn.down : null,
              paint: after.length ? after[0] - t1 : null,
              longest: dts.length ? Math.max(...dts) : null,
              audio: a ? { ready: !!a.ready } : null,
              js: performance
                .getEntriesByType('resource')
                .filter((e) => /\.js$/.test(e.name))
                .map((e) => ({ f: e.name.split('/').pop(), t: Math.round(e.startTime), body: e.decodedBodySize })),
            };
          },
          [t1, runAt],
        );
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const js = m.js.filter((j) => j.t <= rideIn);
        rows.push({
          build: name,
          throttle: t,
          round: r,
          ff: Math.round(m.ff),
          rideIn: Math.round(rideIn),
          click: Math.round(runAt - t1),
          inPage: m.inPage === null ? null : Math.round(m.inPage),
          paint: m.paint === null ? null : Math.round(m.paint),
          runAt: Math.round(runAt),
          longest: m.longest === null ? null : Math.round(m.longest),
          audio: m.audio,
          js: js.reduce((s, j) => s + j.body, 0),
          jsFiles: js.map((j) => `${j.f} ${j.body}`),
          later: m.js.filter((j) => j.t > rideIn).map((j) => `${j.f} ${j.body} @${j.t}`),
          msgs: msgs.slice(before),
        });
        await page.goto('about:blank');
      }
    }
  }
  const med = (a) => {
    const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y);
    return s.length ? s[Math.floor((s.length - 1) / 2)] : null;
  };
  const summary = {};
  for (const name of names)
    for (const t of c.throttles) {
      const R = rows.filter((x) => x.build === name && x.throttle === t);
      summary[`${name} ${t}x`] = Object.fromEntries(['ff', 'rideIn', 'click', 'inPage', 'paint', 'runAt', 'longest', 'js'].map((k) => [k, med(R.map((x) => x[k]))]));
    }
  return JSON.stringify({ cfg: c, summary, rows }, null, 1);
}
