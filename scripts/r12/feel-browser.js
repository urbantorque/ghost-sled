// Round 12, milestone 0, the F0 lane's one browser session (notes/r12-f0.md "The feel build", notes/r12-feel-route.md):
// the feel build on the dev server, proved in a headless Chrome. Nothing here judges feel (a hands-off sled, and a
// browser's frame rate is never a feel): it proves that each switch turns on and off, that the tag shows, that the
// same URL rides the same run, that a ride with a switch on leaves the real save and the album as they were, that the
// route's URLs load, and what the console said.
//   1. A cold start: the title with no switch on a fresh profile, nothing touched for 20 s, the console read.
//   2. Each of the route's URLs with &autoride=1 (the run starts itself; nobody steers), ridden `seconds` of sim time:
//      the tag's text, the switches the run's Sim rides (sim.fe), the input's key ramp and sensitivity, the run's seed,
//      chaos and field, and the sled's z on every tick from the hook on. `off` twice, to show the same URL rides the
//      same run tick for tick.
//   3. The guard: three runs pinned to the line (scripts/playtest/finish.js's pin: the sled set on the safe line 300 m
//      out), each to its results: a switch on with the fixture save, a switch on with none (feelStorage's copy), and a
//      control with no switch and no fixture, which may write. The real save (localStorage) and the album (IndexedDB)
//      before and after each.
//   playwright-cli -s=r12-f0 open --config=.playwright/cli-headless.config.json
//   playwright-cli -s=r12-f0 eval "window.__fbCfg = { base: 'http://127.0.0.1:4930/', out: 'C:/.../shots/r12/f0/browser/' }"
//   playwright-cli -s=r12-f0 --raw run-code --filename=scripts/r12/feel-browser.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4930/', out: 'shots/r12/f0/browser/', seconds: 20 },
    (await page.evaluate(() => window.__fbCfg).catch(() => null)) || {},
  );
  const msgs = [];
  let at = 'cold';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning' || (t === 'info' && /\[feel\]/.test(m.text()))) msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { cfg: c, cold: null, rides: [], same: null, guard: [], msgs };

  const store = () =>
    page.evaluate(async () => {
      const save = localStorage.getItem('ghostsled.save.v1');
      let album = null;
      try {
        const dbs = (await indexedDB.databases()).map((d) => d.name);
        if (dbs.includes('ghostsled-album'))
          album = await new Promise((res) => {
            const req = indexedDB.open('ghostsled-album');
            req.onsuccess = async () => {
              const db = req.result;
              const counts = {};
              for (const name of db.objectStoreNames)
                counts[name] = await new Promise((r2) => {
                  const q = db.transaction(name).objectStore(name).count();
                  q.onsuccess = () => r2(q.result);
                  q.onerror = () => r2(-1);
                });
              db.close();
              res(counts);
            };
            req.onerror = () => res('error');
          });
      } catch (e) {
        album = 'error: ' + String(e);
      }
      const hash = (t) => {
        let h = 2166136261;
        for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
        return h.toString(16);
      };
      const all = {};
      for (const k of Object.keys(localStorage)) {
        const v = localStorage.getItem(k) || '';
        all[k] = v.length + ':' + hash(v);
      }
      // (Inside the SDK's local data, each of its keys alone, if it parses: the save's own entry is told from the SDK's.)
      const sdk = {};
      try {
        const o = JSON.parse(localStorage.getItem('SDK_DATA_local') || 'null');
        const walk = (x, p) => {
          if (x && typeof x === 'object') for (const k of Object.keys(x)) walk(x[k], p ? p + '.' + k : k);
          else sdk[p] = String(x).length + ':' + hash(String(x));
        };
        walk(o, '');
      } catch (e) {
        sdk.error = String(e);
      }
      return { save, album, keys: Object.keys(localStorage), all, sdk };
    });

  // (`only: 'guard'`: the guard alone, the rides having been proved in a session before.)
  if (c.only !== 'guard') {
  // 1. The cold start.
  at = 'cold';
  await page.goto(c.base + '?debug');
  await page.waitForTimeout(20000);
  const s0 = await store();
  out.cold = { phase: await page.evaluate(() => window.__gs && window.__gs.phase), saveLength: s0.save ? s0.save.length : 0, keys: s0.keys, album: s0.album };
  await page.screenshot({ path: c.out + 'cold-title.png' }).catch(() => {});

  // 2. The route's URLs.
  const ride = async (name, q) => {
    at = name;
    await page.goto(c.base + q + '&autoride=1');
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000 });
    await page.evaluate(() => {
      const sim = window.__gs.run.sim;
      window.__zs = {};
      const st = sim.step.bind(sim);
      sim.step = (b) => {
        const r = st(b);
        window.__zs[sim.tick] = sim.s.z;
        return r;
      };
    });
    await page
      .waitForFunction((n) => { const r = window.__gs.run; return !r || r.sim.tick >= n || window.__gs.phase !== 'run'; }, c.seconds * 60, { timeout: (c.seconds + 60) * 1000, polling: 250 })
      .catch(() => {});
    const st = await page.evaluate(() => {
      const g = window.__gs;
      const r = g.run;
      const sim = r ? r.sim : null;
      const tagEl = [...document.querySelectorAll('div, span, p')].find((e) => e.children.length === 0 && /^feel: /.test(e.textContent || ''));
      const fe = sim && sim.fe ? Object.keys(sim.fe).filter((k) => sim.fe[k] === true) : null;
      const cfg = sim ? sim.config : null;
      return {
        phase: g.phase,
        tick: sim ? sim.tick : null,
        z: sim ? +sim.s.z.toFixed(3) : null,
        tag: tagEl ? tagEl.textContent : null,
        tagStyle: tagEl ? (({ position, left, bottom, fontSize, fontFamily, pointerEvents }) => ({ position, left, bottom, fontSize, fontFamily, pointerEvents }))(getComputedStyle(tagEl)) : null,
        tagHidden: tagEl ? tagEl.getAttribute('aria-hidden') : null,
        fe,
        tune: sim && sim.fe ? sim.fe.t : null,
        feelInConfig: cfg ? cfg.feel ?? null : null,
        keyRamp: g.input.keyRamp,
        sens: g.input.sens,
        seed: cfg ? cfg.seed : null,
        chaos: cfg && cfg.chaos ? JSON.stringify(cfg.chaos).slice(0, 200) : null,
        mood: sim && sim.mood ? sim.mood.name ?? null : null,
        field: (g.ghosts.tracks || []).map((t) => (t.entry && (t.entry.name || t.entry.id)) || '?').join(', '),
        zs: window.__zs,
      };
    });
    out.rides.push({ name, q, ...st, zs: undefined, zFirst: Math.min(...Object.keys(st.zs).map(Number)) });
    return st;
  };
  const route = [
    ['off', 'off'],
    ['off again', 'off'],
    ['airBoost', 'airBoost'],
    ['flatDrift', 'flatDrift'],
    ['softCap', 'softCap'],
    ['quickUp', 'quickUp'],
    ['jumpBuffer', 'jumpBuffer'],
    ['quickKeys', 'quickKeys'],
    ['sens 1.5', 'off&sens=1.5'],
    ['quietTuck', 'quietTuck'],
    ['lowDrift', 'lowDrift'],
    ['the set', 'airBoost,flatDrift,softCap,quickUp'],
    ['all', 'all'],
    ['an unknown name', 'airBoost,bogus'],
  ];
  const traces = {};
  for (const [name, f] of route) {
    const st = await ride(name, `?debug&save=mid-20&m=0&roll=7&feel=${f}`);
    traces[name] = st.zs;
    if (name === 'the set') await page.screenshot({ path: c.out + 'tag-the-set.png' }).catch(() => {});
  }
  // The same URL, the same run: z on every tick both loads saw.
  const cmp = (a, b) => {
    const ticks = Object.keys(traces[a]).filter((k) => k in traces[b]);
    let worst = 0;
    for (const k of ticks) worst = Math.max(worst, Math.abs(traces[a][k] - traces[b][k]));
    return { ticks: ticks.length, from: Math.min(...ticks.map(Number)), to: Math.max(...ticks.map(Number)), worstDiff: worst };
  };
  out.same = { offTwice: cmp('off', 'off again'), offVsSet: cmp('off', 'the set'), offVsAll: cmp('off', 'all') };
  } else {
    // (The game's own origin first, so the guard's first look at the storage is the title's, not about:blank's.)
    at = 'cold';
    await page.goto(c.base + '?debug');
    await page.waitForTimeout(8000);
  }

  // 3. The guard.
  const pinned = async (name, q) => {
    at = name;
    const before = await store();
    await page.goto(c.base + q + '&autoride=1');
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000 });
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      window.__pinOn = true;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed && window.__pinOn) {
          const q2 = rr.sim.s;
          const cc = rr.sim.course;
          if (q2.z > cc.finishZ - 20) window.__pinOn = false;
          q2.x = cc.safeX(q2.z);
          q2.y = cc.ground(q2.x, q2.z);
          q2.vx = ((cc.safeX(q2.z + 1) - cc.safeX(q2.z - 1)) * 30) / 2;
          q2.vz = 30;
          q2.vy = 0;
          q2.speed = 30;
          q2.grounded = true;
          q2.heading = Math.atan2(q2.vx, q2.vz);
          q2.velHeading = q2.heading;
          q2.invuln = 10;
        }
        if (window.__pinOn) requestAnimationFrame(pin);
      };
      window.__gs.run.sim.s.z = window.__gs.run.sim.course.finishZ - 300;
      pin();
    });
    await page.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(3000);
    const phase = await page.evaluate(() => window.__gs.phase);
    if (name === 'guard: a switch on, no fixture') await page.screenshot({ path: c.out + 'guard-results.png' }).catch(() => {});
    // Back to the title with no switch and no fixture, as a player's next load would be.
    at = name + ' (after)';
    await page.goto(c.base + '?debug');
    await page.waitForTimeout(6000);
    const after = await store();
    out.guard.push({
      name,
      q,
      phase,
      saveSame: before.save === after.save,
      // (Every key of localStorage, and every entry inside the SDK's local data, that changed across the run.)
      changed: Object.keys({ ...before.all, ...after.all }).filter((k) => before.all[k] !== after.all[k]),
      sdkChanged: Object.keys({ ...before.sdk, ...after.sdk }).filter((k) => before.sdk[k] !== after.sdk[k]),
      saveLength: [before.save ? before.save.length : 0, after.save ? after.save.length : 0],
      albumBefore: before.album,
      albumAfter: after.album,
    });
  };
  await pinned('guard: a switch on, the fixture', '?debug&save=mid-20&m=0&roll=7&feel=airBoost,softCap');
  await pinned('guard: a switch on, no fixture', '?debug&m=0&roll=7&feel=airBoost,softCap');
  await pinned('guard: the control, no switch and no fixture', '?debug&m=0&roll=7');
  at = 'end';
  await page.goto('about:blank');
  return JSON.stringify(out);
}
