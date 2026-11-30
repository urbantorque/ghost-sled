// Round 10, the load3 lane (notes/r10-load3.md): where a first visit's time goes before the first frame, builds side by
// side, interleaved (the order turns each round), each round a first visit (the HTTP cache and the save cleared) after
// one warm load of each origin, at each CPU throttle. From navigation (ms):
//   doc        the page's HTML in
//   first      the last of the first script's files in (the entry and its modulepreloads, by index.html)
//   light      the mountain's light asked for and in (a build that splits palette.ts per mountain; else null)
//   ff         the first frame (the game's 'gs-first-frame' mark)
//   busy       the main thread's long tasks before the first frame, summed (ms over 50 ms each counted whole): the work
//              the page did, which a shared machine stretches less than it stretches the wall clock
//   tasks      how many long tasks there were
//   playwright-cli -s=r10-load3 eval "window.__btCfg = { builds: { cut: 'http://127.0.0.1:4926/cut/', load3: 'http://127.0.0.1:4926/load3/' }, throttles: [1, 4], rounds: 6 }"
//   playwright-cli -s=r10-load3 --raw run-code --filename=scripts/playtest/r10-load3-boot.js > out.json
async (page) => {
  const c = Object.assign({ builds: {}, throttles: [1, 4], rounds: 6, query: '?platform=mock' }, (await page.evaluate(() => window.__btCfg).catch(() => null)) || {});
  const cdp = await page.context().newCDPSession(page);
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.addInitScript(() => {
    const L = (window.__btL = []);
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) L.push([Math.round(e.startTime), Math.round(e.duration)]);
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });
  const fresh = async (base) => {
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.clearBrowserCache').catch(() => {});
    await page.goto(base + c.query, { timeout: 120000 }).catch(() => {});
    await page.evaluate(() => {
      try {
        localStorage.clear();
      } catch {}
    });
    await page.goto('about:blank');
    await cdp.send('Network.clearBrowserCache').catch(() => {});
  };
  for (const base of Object.values(c.builds)) {
    await page.goto(base + c.query, { timeout: 120000 }).catch(() => {});
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.goto('about:blank');
  }
  const names = Object.keys(c.builds);
  const rows = [];
  for (let r = 0; r < c.rounds; r++)
    for (const t of c.throttles) {
      const order = r % 2 ? [...names].reverse() : names;
      for (const name of order) {
        const base = c.builds[name];
        await fresh(base);
        const before = msgs.length;
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: t });
        await page.goto(base + c.query, { timeout: 120000, waitUntil: 'commit' });
        await page.waitForFunction(() => performance.getEntriesByName('gs-first-frame').length > 0, null, { timeout: 120000, polling: 16 });
        const m = await page.evaluate(() => {
          const ff = performance.getEntriesByName('gs-first-frame')[0].startTime;
          const nav = performance.getEntriesByType('navigation')[0];
          const html = document.documentElement.outerHTML;
          const firstFiles = [...html.matchAll(/(?:src|href)="\.\/assets\/([^"]+\.js)"/g)].map((x) => x[1]);
          const js = performance.getEntriesByType('resource').filter((e) => /\.js$/.test(e.name));
          const first = js.filter((e) => firstFiles.includes(e.name.split('/').pop()));
          const light = js.find((e) => /light-[\w-]{8}\.js$/.test(e.name) && e.startTime < ff);
          const L = (window.__btL || []).filter(([s]) => s < ff);
          return {
            doc: Math.round(nav ? nav.responseEnd : 0),
            first: Math.round(Math.max(0, ...first.map((e) => e.responseEnd))),
            files: first.length,
            light: light ? [Math.round(light.startTime), Math.round(light.responseEnd)] : null,
            ff: Math.round(ff),
            busy: L.reduce((s, [, d]) => s + d, 0),
            tasks: L.length,
            longest: L.reduce((s, [, d]) => Math.max(s, d), 0),
          };
        });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        rows.push({ build: name, throttle: t, round: r, ...m, msgs: msgs.slice(before) });
        await page.goto('about:blank');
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
      summary[`${name} ${t}x`] = Object.fromEntries(['doc', 'first', 'ff', 'busy', 'tasks', 'longest'].map((k) => [k, med(R.map((x) => x[k]))]));
    }
  return JSON.stringify({ cfg: c, summary, rows }, null, 1);
}
