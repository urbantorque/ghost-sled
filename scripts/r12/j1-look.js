// Round 12, the j1 lane: the stills, by keys (notes/r12-j1.md, "Looked at"). A returning save (the mid-50 fixture) loads
// to its title on a player's page (`?platform=mock`, no debug switch). Ride and Run Again are pressed with Enter, as a
// player presses them; each run is held on the safe line `ride` s and carried to the line, as jobsready.js does, and the
// finish's beat runs its own time. At `throttle` 1 (mains): a quick title (Enter `titleWait` ms after Ride shows),
// run 1, its results (the button the field set), run 2 and run 2's results. At 4x or 6x (the page's throttle and the
// bots' worker slowed alike, as jobsready.js `workerSlow`): run 1, then its results stayed until the job in flight has
// told `keepAt` of its steps (or `stayMax` s), then Run Again with that job finishing beside run 2's start, stills at
// `shotsAt` s into it, and run 2's results. Every still is written to `out`; the console, each phase and each job's
// post, progress and answer are returned. The page reads the game (`__gs`) only after the first press.
//   (through scripts/r12/m2-pages.sh, cfg in window.__m2Cfg: { base, side, throttle, out })
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4944/', side: 'b', throttle: 1, w: 1280, h: 720, ride: 5, titleWait: 2500, keepAt: 0.6, stayMax: 40, shotsAt: [0.6, 2, 4], saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/j1/look' },
    (await page.evaluate(() => window.__m2Cfg).catch(() => null)) || {},
  );
  const tag = `look-t${c.throttle}`;
  const browser = page.context().browser();
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h } });
  const p = await ctx.newPage();
  const consoleLog = [];
  p.on('pageerror', (e) => consoleLog.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => consoleLog.push(`${m.type()}: ${m.text().slice(0, 300)}`));
  await p.addInitScript((k) => {
    const L = (window.__jl = { ph: [], jobs: [], fr: [] });
    const now = () => Math.round(performance.now());
    const W = window.Worker;
    if (W) {
      const PRE = `const K = ${k}; const P = self.postMessage.bind(self); let s = 0, b = 0;
self.addEventListener('message', () => { s = performance.now(); b = 0; });
self.postMessage = function (m, t) { if (s) { const t0 = performance.now(); const to = s + K * (t0 - s - b); while (performance.now() < to) {} b += performance.now() - t0; } return P(m, t); };`;
      const Wrapped = function (url, o) {
        let src = url;
        if (k > 1 && o && o.type === 'module' && /ghost\.worker/.test(String(url))) {
          const pre = URL.createObjectURL(new Blob([PRE], { type: 'text/javascript' }));
          src = URL.createObjectURL(new Blob([`import ${JSON.stringify(pre)};\nimport ${JSON.stringify(new URL(String(url), location.href).href)};\n`], { type: 'text/javascript' }));
        }
        const w = new W(src, o);
        const post = w.postMessage.bind(w);
        w.postMessage = (m, t) => {
          if (m && (m.type === 'pool' || m.type === 'trial')) L.jobs.push(['>', m.type, m.reqId, now()]);
          post(m, t);
        };
        w.addEventListener('message', (e) => {
          const d = e.data;
          if (d && (d.type === 'pool' || d.type === 'trial')) L.jobs.push(['<', d.type, d.reqId, now()]);
          if (d && d.type === 'progress' && (d.done === d.of || d.done * 2 >= d.of) && !L.jobs.some((x) => x[0] === 'half' && x[2] === d.reqId)) L.jobs.push(['half', 'progress', d.reqId, now()]);
        });
        const term = w.terminate.bind(w);
        w.terminate = () => {
          L.jobs.push(['ended', '', null, now()]);
          term();
        };
        return w;
      };
      Wrapped.prototype = W.prototype;
      window.Worker = Wrapped;
    }
    let last = null;
    let lastT = 0;
    const tick = () => {
      const t = performance.now();
      if (lastT && L.fr.length < 20000) L.fr.push([Math.round(t), +(t - lastT).toFixed(1)]);
      lastT = t;
      const g = window.__gs;
      if (g && g.phase !== last) {
        L.ph.push([g.phase, now(), g.mountain ? g.mountain.id : null]);
        last = g.phase;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, c.throttle);
  await p.route('**/__jl-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
  await p.goto(c.base + '__jl-blank', { timeout: 60000 }).catch(() => {});
  await p.unroute('**/__jl-blank');
  await p.route('**/__jl-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
  const save = await p.evaluate(() => fetch('/__jl-save.json').then((x) => x.text()));
  await p.unroute('**/__jl-save.json');
  await p.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('ghostsled.save.v1', sv);
  }, save);
  if (c.throttle > 1) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  }
  const shots = [];
  const shot = async (name) => {
    const f = `${c.out}/${tag}-${name}.png`;
    await p.screenshot({ path: f });
    shots.push({ name, at: await p.evaluate(() => Math.round(performance.now())), phase: await p.evaluate(() => window.__gs.phase), mountain: await p.evaluate(() => window.__gs.mountain?.id ?? null) });
  };
  await p.goto(`${c.base}${c.side}/?platform=mock`, { timeout: 180000 });
  // (Ride's button on the title, waited for in the page's DOM; the game's state is not read before the first press.)
  await p.waitForSelector('[data-fk="ride"]', { timeout: 180000 });
  await p.waitForTimeout(c.titleWait);
  await p.screenshot({ path: `${c.out}/${tag}-01-title.png` });
  shots.push({ name: '01-title' });
  const runTo = async (k) => {
    await p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 100 });
    return k;
  };
  const pilot = async () => {
    await p.evaluate(() => {
      const sim = window.__gs.run.sim;
      const cc = sim.course;
      const step = sim.step.bind(sim);
      sim.step = (inp) => {
        const q = sim.s;
        if (!q.crashed) {
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = (cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 15;
          q.vz = 30;
          q.vy = 0;
          q.speed = 30;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        return step(inp);
      };
    });
  };
  const toResults = async () => {
    await p.evaluate(() => {
      const g = window.__gs;
      if (g.run && g.phase === 'run') g.run.sim.s.z = Math.max(g.run.sim.s.z, g.run.sim.course.finishZ - 60);
    });
    // (The finish's beat runs its own time: a key pressed as it turns to the results would be Run Again.)
    await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 120000, polling: 100 });
  };
  const notes = [];
  // Run 1, from a quick title, by its key.
  await p.keyboard.press('Enter');
  await runTo(1);
  await p.waitForTimeout(1000);
  await shot('02-run1');
  await pilot();
  await p.waitForTimeout(c.ride * 1000);
  await toResults();
  const up1 = await p.evaluate(() => Math.round(performance.now()));
  notes.push({ results: 1, button: await p.evaluate(() => window.__gs.againTo), dailyReady: await p.evaluate(() => window.__gs.dailyReady) });
  if (c.throttle > 1) {
    // (Stayed on until the job in flight has told keepAt of its steps, then Run Again with it beside run 2's start.)
    const t0 = Date.now();
    let j = null;
    while (Date.now() - t0 < c.stayMax * 1000) {
      j = await p.evaluate(() => {
        const job = window.__gs.ghosts.jobs.find((x) => x.reqId);
        return job ? { reqId: job.reqId, done: job.done, of: job.of } : null;
      });
      if (j && j.of && j.done / j.of >= c.keepAt) break;
      await p.waitForTimeout(250);
    }
    notes.push({ stayed: Date.now() - t0, job: j });
  } else await p.waitForTimeout(2500);
  await shot('03-results1');
  notes.push({ results: 1, buttonAtPress: await p.evaluate(() => window.__gs.againTo), dailyReady: await p.evaluate(() => window.__gs.dailyReady) });
  await p.keyboard.press('Enter');
  const go2 = await runTo(2).then(() => p.evaluate(() => Math.round(performance.now())));
  if (c.throttle > 1) {
    let k = 4;
    for (const at of c.shotsAt) {
      const wait = at * 1000 - ((await p.evaluate(() => Math.round(performance.now()))) - go2);
      if (wait > 0) await p.waitForTimeout(wait);
      await shot(`0${k++}-run2-${at}s`);
    }
  } else {
    await p.waitForTimeout(1500);
    await shot('04-run2');
  }
  await pilot();
  await p.waitForTimeout(c.ride * 1000);
  await toResults();
  await p.waitForTimeout(2500);
  await shot('09-results2');
  notes.push({ results: 2, button: await p.evaluate(() => window.__gs.againTo), dailyReady: await p.evaluate(() => window.__gs.dailyReady) });
  const L = await p.evaluate(() => window.__jl);
  // The frames of run 2's first 6 s.
  const dts = L.fr.filter(([t]) => t > go2 && t <= go2 + 6000).map(([, d]) => d);
  const frames = dts.length ? { n: dts.length, fps: +((1000 * dts.length) / dts.reduce((x, y) => x + y, 0)).toFixed(1), p95: [...dts].sort((x, y) => x - y)[Math.floor(0.95 * dts.length)], over50: dts.filter((x) => x > 50).length } : null;
  await ctx.close();
  return JSON.stringify({ cfg: c, up1, go2, notes, shots, ph: L.ph, jobs: L.jobs, frames, console: consoleLog });
}
