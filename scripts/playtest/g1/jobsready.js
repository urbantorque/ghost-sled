// Round 12, the g1 lane (critics n12, n15, n50): when the bots' fields arrive in a session of short results stays, and
// what the bots' kept worker holds after it. A returning save (the mid-50 fixture) loads to its title; Ride is pressed
// `titleWait` ms in (the title's Daily job then dies with the run, as a quick player's does); each run is held on the
// safe line for `ride` s, carried to the line, and its results stay `dwell` s before Run Again (which on a returning save
// may go to the Daily: the mountain each run took is kept). `runs` runs, then the last results stay `idle` s. Read by an
// init script from the page's start: each phase change, the first frame the App's dailyReady, cupReady and trialReady
// read true (app.ts: the Daily's rivals, the Cup's, the Trial's), and every Worker made and ended, with the kinds of
// its messages. At the end the workers alive, and each one's heap (Runtime.getHeapUsage through the page's own target
// sessions, `Target.setAutoAttach` unflattened), where the browser gives it. Times are ms from the page's start.
// For a merged build's re-measure (f2's longer jobs): the same call on the merged build against the base, `dwell` 3 and 6.
// The mid-50 save has no Trials open, so its chain stops at the Cup: `q: '&trials'` (a `?debug` switch, a release build's
// too) opens them, and the Trial's field is asked after the Cup's.
// (Round 12, the m2 lane, DECISIONS 468: the jobs on a throttled CPU. `throttle` slows the page's CPU that many times,
// set on the page's own session before the game loads; with `workerThrottle` the same rate is sent to each worker's own
// target as it is made (Target.setAutoAttach, unflattened), since the page's throttle does not reach a dedicated worker
// (scripts/r12/m2-throttle-probe.js). `calib` times one loop on the main thread and in a worker of its own (made with
// the page's own Worker, so it is in no count) at 1x and as throttled: the rate each actually ran at. Each results
// records the button Run Again follows as it came up and as it was pressed (app.ts againTo: 'daily', a duel's
// mountain, or null for this one). The worker's own target refuses the throttle ("Operation is only supported for pages,
// not workers"), so `workerSlow` k stands in for it: each worker whose script matches `slowMatch` (the bots' and the
// replays', ghost.worker) is loaded behind a module of the page's own that holds each reply until k times the compute
// its handler has spent on it (a spin, so the worker's core stays as busy as a k-times slower one; ended by a run, it
// dies as a slow job would). Its default is the throttle, so a 4x page is 4x on both threads; `workerThrottle` now
// defaults off.)
// (Round 12, the j1 lane, DECISIONS 473: a job past half finishes across Run Again. Each bots' worker's jobs are kept by
// their ask (`req`: each post and answer, its type, its reqId and its time), and the progress the worker tells after each
// step apart from the kinds (`prog`: reqId, done, of, the time heard and the time told on the worker's clock), so the
// kinds' 30 still hold the jobs. Each phase change
// carries the job in flight as the frame before saw it and as this frame sees it ([reqId, done, of], or null once its
// worker is ended), and every frame's time is kept (`fr`: [time, dt] in tenths of a ms) for the frames at each run's
// start, with a job beside it or not. scripts/r12/j1-jobsum.cjs reads them.)
//   playwright-cli -s=<s> eval "window.__jrCfg = { base: 'http://127.0.0.1:4922/', side: 'b', dwell: 3 }"
//   playwright-cli -s=<s> --raw run-code --filename=scripts/playtest/g1/jobsready.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4922/', side: 'a', flat: false, m: 0, w: 1280, h: 720, dwell: 3, runs: 6, ride: 6, titleWait: 2500, idle: 20, saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json', q: '', throttle: 1, workerThrottle: false, workerSlow: null, slowMatch: 'ghost\\.worker', calib: true, calibN: 20000000 },
    (await page.evaluate(() => window.__jrCfg || window.__m2Cfg).catch(() => null)) || {},
  );
  if (c.workerSlow === null) c.workerSlow = c.throttle;
  const browser = page.context().browser();
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push('error: ' + m.text().slice(0, 300));
  });
  await p.addInitScript((slow) => {
    const L = (window.__jr = { ph: [], ready: {}, workers: [], slow: slow.k });
    const now = () => Math.round(performance.now());
    const W = window.Worker;
    window.__jrW0 = W;
    if (W) {
      const PRE = (k) =>
        `const K = ${k}; const P = self.postMessage.bind(self); let s = 0, b = 0;
self.addEventListener('message', () => { s = performance.now(); b = 0; });
self.postMessage = function (m, t) { if (s) { const t0 = performance.now(); const to = s + K * (t0 - s - b); while (performance.now() < to) {} b += performance.now() - t0; } return P(m, t); };`;
      const Wrapped = function (url, o) {
        let src = url;
        const slowed = slow.k > 1 && o && o.type === 'module' && new RegExp(slow.match).test(String(url));
        if (slowed) {
          const pre = URL.createObjectURL(new Blob([PRE(slow.k)], { type: 'text/javascript' }));
          const abs = new URL(String(url), location.href).href;
          src = URL.createObjectURL(new Blob([`import ${JSON.stringify(pre)};\nimport ${JSON.stringify(abs)};\n`], { type: 'text/javascript' }));
        }
        const w = new W(src, o);
        const rec = { made: now(), url: String(url).split('/').pop().slice(0, 40), ended: null, kinds: [], slowed, req: [], prog: [] };
        L.workers.push(rec);
        const term = w.terminate.bind(w);
        w.terminate = () => {
          rec.ended = now();
          term();
        };
        const post = w.postMessage.bind(w);
        w.postMessage = (m, t) => {
          if (m && m.type && rec.kinds.length < 30) rec.kinds.push(m.type + '@' + now());
          if (m && (m.type === 'pool' || m.type === 'trial') && rec.req.length < 300) rec.req.push(['>', m.type, m.reqId, now()]);
          post(m, t);
        };
        w.addEventListener('message', (e) => {
          const d = e.data;
          if (!d || !d.type) return;
          if (d.type === 'progress') {
            if (rec.prog.length < 6000) rec.prog.push([d.reqId, d.done, d.of, now(), typeof d.at === 'number' ? Math.round(d.at * 10) / 10 : null]);
            return;
          }
          if (rec.kinds.length < 30) rec.kinds.push('<' + d.type + '@' + now());
          if ((d.type === 'pool' || d.type === 'trial') && rec.req.length < 300) rec.req.push(['<', d.type, d.reqId, now()]);
        });
        return w;
      };
      Wrapped.prototype = W.prototype;
      window.Worker = Wrapped;
    }
    let last = null;
    let lastJob = null;
    let lastT = 0;
    L.fr = [];
    const inFlight = (g) => {
      const j = g.ghosts && g.ghosts.jobs ? g.ghosts.jobs.find((x) => x.reqId) : null;
      return j ? [j.reqId, j.done || 0, j.of || 0] : null;
    };
    const tick = () => {
      const g = window.__gs;
      const t = performance.now();
      if (lastT && L.fr.length < 40000) L.fr.push([Math.round(t * 10), Math.round((t - lastT) * 10)]);
      lastT = t;
      if (g) {
        const job = inFlight(g);
        if (g.phase !== last) {
          L.ph.push([g.phase, now(), g.mountain ? g.mountain.id : null, lastJob, job]);
          last = g.phase;
        }
        lastJob = job;
        for (const k of ['dailyReady', 'cupReady', 'trialReady']) if (g[k] && L.ready[k] === undefined) L.ready[k] = now();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { k: c.workerSlow || 1, match: c.slowMatch });
  // The save, through a page of the origin that is not the game. (Answered here, not by the server: g6-serve answers an
  // unknown path with an empty 404, which Chrome shows as its own error page, of another origin, where fetch fails.)
  await p.route('**/__jr-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
  await p.goto(c.base + '__jr-blank', { timeout: 60000 }).catch(() => {});
  await p.unroute('**/__jr-blank');
  await p.route('**/__jr-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
  const save = await p.evaluate(() => fetch('/__jr-save.json').then((x) => x.text()));
  await p.unroute('**/__jr-save.json');
  await p.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('ghostsled.save.v1', sv);
  }, save);
  // (The m2 lane: the throttle, and what it does to a loop on each thread, timed here on the save's page, the game's
  // origin, before the game loads.)
  const calibLoop = (n) =>
    p.evaluate(async (n) => {
      const body = 'let x = 0; for (let i = 0; i < n; i++) x += Math.sqrt(i) * 1.0000001;';
      const t0 = performance.now();
      new Function('n', body)(n);
      const main = performance.now() - t0;
      const W0 = window.__jrW0 || window.Worker;
      const w = new W0(URL.createObjectURL(new Blob(['onmessage = (e) => { const n = e.data; const t0 = performance.now(); ' + body + ' postMessage(performance.now() - t0); }'], { type: 'text/javascript' })));
      // (A moment for the worker's target to be attached and throttled before it is timed.)
      await new Promise((r) => setTimeout(r, 300));
      const worker = await new Promise((r) => { w.onmessage = (e) => r(e.data); w.postMessage(n); });
      w.terminate();
      return { main: +main.toFixed(1), worker: +worker.toFixed(1) };
    }, n);
  const calib = {};
  if (c.calib) calib.x1 = await calibLoop(c.calibN);
  const tcdp = c.throttle > 1 ? await ctx.newCDPSession(p) : null;
  const throttled = [];
  if (tcdp) {
    await tcdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
    if (c.workerThrottle) {
      let id = 1;
      tcdp.on('Target.attachedToTarget', (e) => {
        if (!/worker/i.test(e.targetInfo.type)) return;
        throttled.push({ url: (e.targetInfo.url || '').split('/').pop().slice(0, 40), at: Date.now() });
        tcdp.send('Target.sendMessageToTarget', { sessionId: e.sessionId, message: JSON.stringify({ id: id++, method: 'Emulation.setCPUThrottlingRate', params: { rate: c.throttle } }) }).catch(() => {});
      });
      await tcdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
    }
    if (c.calib) {
      calib.throttled = await calibLoop(c.calibN);
      calib.rate = { main: +(calib.throttled.main / calib.x1.main).toFixed(2), worker: +(calib.throttled.worker / calib.x1.worker).toFixed(2) };
    }
  }
  await p.goto(`${c.base}${c.flat ? '' : c.side + '/'}?platform=mock&debug&m=${c.m}${c.q}`, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 100 });
  await p.waitForTimeout(c.titleWait);
  const results = [];
  for (let r = 1; r <= c.runs; r++) {
    await p.evaluate((first) => (first ? window.__gs.ride() : window.__gs.runAgain()), r === 1);
    await p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 100 }).catch(() => {});
    await p.evaluate(() => {
      const g = window.__gs;
      const sim = g.run.sim;
      const cc = sim.course;
      window.__jrCarry = 30;
      const step = sim.step.bind(sim);
      sim.step = (inp) => {
        const q = sim.s;
        const sp = window.__jrCarry;
        if (!q.crashed) {
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * sp) / 2;
          q.vz = sp;
          q.vy = 0;
          q.speed = sp;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        return step(inp);
      };
    });
    await p.waitForTimeout(c.ride * 1000);
    await p.evaluate(() => {
      const g = window.__gs;
      if (g.run && g.phase === 'run') g.run.sim.s.z = Math.max(g.run.sim.s.z, g.run.sim.course.finishZ - 90);
    });
    await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 120000, polling: 100 }).catch(() => {});
    const [up, button0] = await p.evaluate(() => [Math.round(performance.now()), window.__gs.againTo === undefined ? 'unread' : window.__gs.againTo]);
    await p.waitForTimeout(c.dwell * 1000);
    const [left, button] = await p.evaluate(() => [Math.round(performance.now()), window.__gs.againTo === undefined ? 'unread' : window.__gs.againTo]);
    results.push({ run: r, resultsAt: up, left, button0, button });
  }
  await p.waitForTimeout(c.idle * 1000);
  // (The m2 lane: the throttle as the page ends, on the game's own page: that it held through the loads.)
  if (c.calib && tcdp) {
    calib.end = await calibLoop(c.calibN).catch((e) => ({ error: String(e).slice(0, 120) }));
    if (calib.end && calib.end.main) calib.endRate = { main: +(calib.end.main / calib.x1.main).toFixed(2), worker: +(calib.end.worker / calib.x1.worker).toFixed(2) };
  }
  const out = await p.evaluate(() => {
    const L = window.__jr;
    const g = window.__gs;
    // (The m2 lane: what keeping each field would store, as JSON characters, beside the save's own.)
    const len = (v) => { try { return v ? JSON.stringify(v).length : null; } catch { return null; } };
    const sizes = { daily: len(g.dailyPool), cup: len(g.cupPool), trial: len(g.trialPool), save: (localStorage.getItem('ghostsled.save.v1') || '').length };
    // (The m2 lane: what keeping a made field would cost on the page's thread, at the page's throttle: each field
    // written as JSON, put in local storage under a key of the probe's own and read back, and parsed, in ms. The key is
    // removed after.)
    const keep = {};
    for (const [k, v] of [['daily', g.dailyPool], ['cup', g.cupPool], ['trial', g.trialPool]]) {
      if (!v || !v.length) continue;
      const t0 = performance.now();
      const s = JSON.stringify(v);
      const t1 = performance.now();
      localStorage.setItem('__m2keep', s);
      const t2 = performance.now();
      const back = localStorage.getItem('__m2keep');
      const t3 = performance.now();
      JSON.parse(back);
      const t4 = performance.now();
      localStorage.removeItem('__m2keep');
      keep[k] = { chars: s.length, stringify: +(t1 - t0).toFixed(2), store: +(t2 - t1).toFixed(2), read: +(t3 - t2).toFixed(2), parse: +(t4 - t3).toFixed(2) };
    }
    return { ph: L.ph, fr: L.fr, ready: L.ready, workers: L.workers, flags: { dailyReady: !!g.dailyReady, cupReady: !!g.cupReady, trialReady: !!g.trialReady }, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, sizes, keep };
  });
  // Each worker's heap, through the page's target's own sessions.
  const heaps = [];
  try {
    const cdp = await ctx.newCDPSession(p);
    const pending = new Map();
    let id = 1;
    const attached = [];
    cdp.on('Target.attachedToTarget', (e) => attached.push(e));
    cdp.on('Target.receivedMessageFromTarget', (e) => {
      try {
        const m = JSON.parse(e.message);
        const res = pending.get(m.id);
        if (res) res(m.result || m.error);
      } catch {}
    });
    await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
    await p.waitForTimeout(1500);
    for (const a of attached) {
      if (!/worker/i.test(a.targetInfo.type)) continue;
      const ask = (method, params) =>
        new Promise((res) => {
          const k = id++;
          pending.set(k, res);
          cdp.send('Target.sendMessageToTarget', { sessionId: a.sessionId, message: JSON.stringify({ id: k, method, params: params || {} }) }).catch((e) => res({ error: String(e) }));
          // (run-code's sandbox has no setTimeout: the page's own clock gives up on an answer that never comes.)
          p.waitForTimeout(4000).then(() => res({ timeout: true }), () => res({ timeout: true }));
        });
      const hu = await ask('Runtime.getHeapUsage');
      heaps.push({ url: (a.targetInfo.url || '').split('/').pop().slice(0, 40), type: a.targetInfo.type, usedMB: hu && hu.usedSize ? +(hu.usedSize / 1048576).toFixed(2) : null, totalMB: hu && hu.totalSize ? +(hu.totalSize / 1048576).toFixed(2) : null, raw: hu && !hu.usedSize ? JSON.stringify(hu).slice(0, 200) : undefined });
    }
  } catch (e) {
    heaps.push({ error: String(e).slice(0, 200) });
  }
  await ctx.close();
  const t0 = out.ph.length ? out.ph[0][1] : 0;
  return JSON.stringify({ cfg: c, results, ...out, heaps, errors: errors.slice(0, 20), t0, calib, throttled });
}
