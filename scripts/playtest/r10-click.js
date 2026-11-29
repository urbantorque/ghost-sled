// Round 10, the load2 lane (notes/r10-load2.md): where a click on Ride goes, in the page, two builds side by side in one
// browser, interleaved (the order turns each round), each round a first visit (the HTTP cache, the music cache, the
// save and the album cleared) after one warm load of each origin. The click comes the moment Ride is in the page (or
// `wait` ms later). Each part is timed in the page by wrapping the app's own calls once Ride is in:
//   unlock      each audio.unlock() (the first one in a click opens the audio device unless the early context is made)
//   ride        each App.ride() (the first returns at once when it waits; the last starts the run)
//   wait        what the click waited for, each with when it was in (ms after the pointer went down): the mountain's
//               records, the director, the run's worlds, the run's UI and the sheets (ui.loadRun, where the build has it),
//               and the warm (world.whenWarm: the compile behind the veil)
//   startRun    the run's start itself (world.beginRun inside it)
//   run         the run's phase, ms after the pointer went down
// From navigation: ff (the first frame), rideIn (Ride in the page), downAt (the pointer down: a click waits for the
// title's veil, which holds while the world compiles), runAt (the run's phase).
//   playwright-cli -s=r10-load2 eval "window.__ckCfg = { builds: { base: 'http://127.0.0.1:4920/r10-load2-base/', load2: 'http://127.0.0.1:4920/r10-load2/' }, throttles: [1, 4], rounds: 3 }"
//   playwright-cli -s=r10-load2 --raw run-code --filename=scripts/playtest/r10-click.js > out.json
async (page) => {
  const c = Object.assign({ builds: {}, throttles: [1, 4], rounds: 3, wait: 0, query: '?platform=mock' }, (await page.evaluate(() => window.__ckCfg).catch(() => null)) || {});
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
  await page.addInitScript(() => {
    window.__ckDown = null;
    addEventListener('pointerdown', () => (window.__ckDown = performance.now()), { capture: true });
  });
  // The wrappers, installed once Ride is in the page (and before the click).
  const WRAP = () => {
    const app = window.__gs;
    const T = (window.__ckT = []);
    const at = () => Math.round((performance.now() - (window.__ckDown ?? performance.now())) * 10) / 10;
    const wrapSync = (obj, name, label) => {
      const f = obj && obj[name];
      if (typeof f !== 'function') return;
      obj[name] = function (...a) {
        const t0 = performance.now();
        const r = f.apply(this, a);
        T.push({ k: label, at: at(), ms: Math.round((performance.now() - t0) * 10) / 10 });
        return r;
      };
    };
    const wrapAsync = (obj, name, label) => {
      const f = obj && obj[name];
      if (typeof f !== 'function') return;
      obj[name] = function (...a) {
        const r = f.apply(this, a);
        if (r && typeof r.then === 'function' && window.__ckDown !== null && !T.some((x) => x.k === label + ' in')) {
          T.push({ k: label + ' asked', at: at() });
          r.then(() => T.push({ k: label + ' in', at: at() }));
        }
        return r;
      };
    };
    wrapSync(app.audio, 'unlock', 'unlock');
    wrapSync(app, 'ride', 'ride');
    wrapSync(app, 'startRun', 'startRun');
    wrapSync(app.world, 'beginRun', 'beginRun');
    wrapAsync(app, 'loadDirector', 'director');
    wrapAsync(app, 'loadRunWorlds', 'runWorlds');
    wrapAsync(app.ui, 'loadRun', 'runUi');
    wrapAsync(app.world, 'whenWarm', 'warm');
    return { dir: !!app.dir, runWorlds: !!app.runWorlds, runUi: app.ui.runReady === undefined ? 'n/a' : app.ui.runReady, warming: !!app.world.warming, ctx: !!(app.audio && app.audio.ctx), core: !!(app.audio && app.audio.core) };
  };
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
        const atClick = await page.evaluate(WRAP);
        await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
        const runAt = await page.waitForFunction(() => (window.__gs.phase === 'run' ? performance.now() : null), null, { timeout: 60000, polling: 16 }).then((h) => h.jsonValue());
        await page.waitForTimeout(600 * t);
        const m = await page.evaluate(() => ({ ff: (performance.getEntriesByName('gs-first-frame')[0] || {}).startTime, down: window.__ckDown, T: window.__ckT }));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        rows.push({ build: name, throttle: t, round: r, ff: Math.round(m.ff), rideIn: Math.round(rideIn), downAt: Math.round(m.down), runAt: Math.round(runAt), run: Math.round(runAt - m.down), atClick, T: m.T, msgs: msgs.slice(before) });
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
      const first = (x, k) => (x.T.find((e) => e.k === k) || {});
      summary[`${name} ${t}x`] = {
        ff: med(R.map((x) => x.ff)),
        rideIn: med(R.map((x) => x.rideIn)),
        downAt: med(R.map((x) => x.downAt)),
        runAt: med(R.map((x) => x.runAt)),
        run: med(R.map((x) => x.run)),
        unlock1: med(R.map((x) => first(x, 'unlock').ms)),
        director: med(R.map((x) => first(x, 'director in').at)),
        runWorlds: med(R.map((x) => first(x, 'runWorlds in').at)),
        runUi: med(R.map((x) => first(x, 'runUi in').at)),
        warm: med(R.map((x) => first(x, 'warm in').at)),
        startRun: med(R.map((x) => first(x, 'startRun').ms)),
      };
    }
  return JSON.stringify({ cfg: c, summary, rows }, null, 1);
}
