// Round 11, the perf0 lane (notes/r11-perf.md): one scenario of the mode-by-tier matrix on a release build served by
// vite preview, `?platform=mock`, in a page of its own (opened and closed by this call, so a session can run many in one
// browser). The sibling of r10-smooth.js: the same ledger (every frame's interval; for a frame over 33 ms what WebGL
// took inside it, shader compile, link and the waits on them, uploads; the Long Animation Frames over 50 ms with their
// scripts), plus, each frame: the GPU's time for the whole frame (EXT_disjoint_timer_query_webgl2 around App.frame),
// the frame callback's own time, the workers alive, the sled's metre and the scaler's scale. Workers are logged (made,
// ended, messages), and may be held: `holdWorkers: 'end'` keeps the bot pools' and the Trial's work from starting until
// the scenario is over, `'ride'` until Ride is pressed (the race's replay worker is never held). `holdScaler` keeps the
// resolution scaler at 1 (its frame() made a no-op). None of this changes the game's code: the switches are the probe's.
//   kind     ride       Ride, then the safe-line pilot for `seconds` (Run Again keeps it riding)
//            title      the title itself for `seconds` (after `look`)
//            setpieces  Ride, then for each set piece down the course: the sled put 150 m before it (unhurt for the
//                       probe: invuln), the pilot through it to 20 m past; a window per set piece
//            night      `q` has &night&legs=N: leg 1 for `seconds`, carried to its line, the beat between legs, leg 2
//                       for `seconds`
//            results    Ride, `seconds`, carried to the line: the finish, its fireworks and the results for `after` s
//            reel       as results, then Watch Your Run: the reel for `after` s or to its end
//            photo      Ride, `seconds`, then pause and photo mode for `after` s with the lens dragged about
//            garage     the garage opened from the title, `after` s, its shelves stepped through
//   pre      code run in the page before Ride (`g` is the App, `d` its save), after `waitFor` (an expression) holds
//   playwright-cli -s=r11-perf0 eval "window.__mxCfg = { name: 'x', base: 'http://127.0.0.1:4920/', out: '...', kind: 'ride' }"
//   playwright-cli -s=r11-perf0 --raw run-code --filename=scripts/playtest/r11-matrix.js > x.json
async (page) => {
  const c = Object.assign(
    {
      name: 'run',
      base: 'http://127.0.0.1:4920/',
      out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/m/run',
      kind: 'ride',
      tier: 'auto',
      q: '',
      saveFile: null,
      fresh: false,
      look: 2000,
      seconds: 45,
      after: 12,
      pops: true,
      throttle: 1,
      trace: false,
      gpu: true,
      holdWorkers: 'none',
      holdScaler: false,
      pre: '',
      waitFor: '',
      warmFirst: false,
      shots: false,
      keepFrames: true,
      traceCats: null,
    },
    (await page.evaluate(() => window.__mxCfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const browser = ctx.browser();
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const q0 = '?platform=mock' + (c.tier !== 'auto' ? `&debug&tier=${c.tier}` : '') + (c.q || '');
  const phase = (ph, t = 120000) => p.waitForFunction((ph) => window.__gs && window.__gs.phase === ph, ph, { timeout: t, polling: 50 });
  const sleep = (ms) => p.waitForTimeout(ms);
  const marks = {};
  const mark = async (k) => (marks[k] = await p.evaluate(() => window.__L.dts.length).catch(() => -1));

  const ledger = (opts) => {
    if (window.__L) return;
    const L = (window.__L = {
      t0: performance.now(),
      dts: [], ft: [], ph: [], dc: [], gpu: [], cpu: [], wk: [], z: [],
      long: [], acc: {}, n: {}, programs: [], uploads: [], loaf: [],
      draws: 0, lastRun: null, pilot: false, pops: true, runs: 0,
      tiers: [], lastTier: null, scales: [], lastScale: null,
      workers: [], heldQ: [], hold: opts.holdWorkers !== 'none', gpuOn: !!opts.gpu, gpuLost: 0, gpuHooked: false, scalerHeld: false,
      pend: [],
    });
    const CATS = ['compile', 'link', 'query', 'upload', 'mip', 'buffer', 'sync'];
    const zero = () => {
      for (const k of CATS) {
        L.acc[k] = 0;
        L.n[k] = 0;
      }
      L.draws = 0;
    };
    zero();
    const where = () => {
      const a = window.__gs;
      const r = a && a.run;
      const s = r && r.sim && r.sim.s;
      return { ph: a ? a.phase : 'boot', z: s ? Math.round(s.z) : -1, rt: r && r.sim ? +(r.sim.tick / 60).toFixed(2) : -1 };
    };
    L.where = where;
    const timed = (proto, name, cat, log) => {
      const f = proto && proto[name];
      if (typeof f !== 'function') return;
      proto[name] = function (...a) {
        const t0 = performance.now();
        try {
          return f.apply(this, a);
        } finally {
          const d = performance.now() - t0;
          L.acc[cat] += d;
          L.n[cat]++;
          if (log) log(a, d, t0);
        }
      };
    };
    for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype]) {
      if (!P) continue;
      timed(P, 'compileShader', 'compile');
      timed(P, 'linkProgram', 'link', (a, d, t0) => {
        if (L.programs.length < 3000) L.programs.push({ t: +t0.toFixed(1), ms: +d.toFixed(2), ...where() });
      });
      for (const q of ['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getShaderParameter']) timed(P, q, 'query');
      for (const u of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'texStorage3D', 'copyTexImage2D'])
        timed(P, u, 'upload', (a, d, t0) => {
          if (d > 1 && L.uploads.length < 2000) L.uploads.push({ t: +t0.toFixed(1), fn: u, ms: +d.toFixed(2), ...where() });
        });
      timed(P, 'generateMipmap', 'mip');
      for (const b of ['bufferData', 'bufferSubData']) timed(P, b, 'buffer');
      for (const s of ['readPixels', 'finish', 'clientWaitSync', 'getBufferSubData']) timed(P, s, 'sync');
      for (const dname of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
        const f = P[dname];
        if (typeof f !== 'function') continue;
        P[dname] = function (...a) {
          L.draws++;
          return f.apply(this, a);
        };
      }
    }
    // Workers: when each was made and ended, its messages; the bot pools' and the Trial's work may be held.
    const W = window.Worker;
    if (W) {
      const Wrapped = function (url, o) {
        const w = new W(url, o);
        const rec = { t0: +performance.now().toFixed(1), url: String(url).split('/').pop().slice(0, 40), ph: where().ph, end: null, msgs: 0, kinds: [], held: 0, released: null, last: null };
        L.workers.push(rec);
        const term = w.terminate.bind(w);
        w.terminate = () => {
          rec.end = +performance.now().toFixed(1);
          term();
        };
        const post = w.postMessage.bind(w);
        w.postMessage = (m, t) => {
          const k = m && m.type;
          if (k && rec.kinds.length < 12) rec.kinds.push(k + '@' + Math.round(performance.now()));
          if (L.hold && (k === 'pool' || k === 'trial')) {
            rec.held++;
            L.heldQ.push(() => {
              rec.released = +performance.now().toFixed(1);
              post(m, t);
            });
            return;
          }
          post(m, t);
        };
        w.addEventListener('message', (e) => {
          rec.msgs++;
          rec.last = +performance.now().toFixed(1);
          const k = e.data && e.data.type;
          if (k && rec.kinds.length < 24) rec.kinds.push('<' + k + '@' + Math.round(performance.now()));
        });
        return w;
      };
      Wrapped.prototype = W.prototype;
      window.Worker = Wrapped;
    }
    // Audio decodes (the music packs, off the main thread): when each began and ended, and its size.
    L.decodes = [];
    const BAC = window.BaseAudioContext && BaseAudioContext.prototype;
    if (BAC && BAC.decodeAudioData) {
      const f = BAC.decodeAudioData;
      BAC.decodeAudioData = function (...a) {
        const e = { t0: +performance.now().toFixed(1), bytes: a[0] && a[0].byteLength, end: null, secs: null };
        if (L.decodes.length < 400) L.decodes.push(e);
        const pr = f.apply(this, a);
        if (pr && pr.then) pr.then((b) => { e.end = +performance.now().toFixed(1); e.secs = b ? +b.duration.toFixed(1) : null; }, () => (e.end = -1));
        return pr;
      };
    }
    L.release = () => {
      L.hold = false;
      const q = L.heldQ.splice(0);
      for (const f of q) f();
      return q.length;
    };
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.duration < 50 || L.loaf.length > 3000) continue;
          L.loaf.push({
            t: +e.startTime.toFixed(1),
            dur: +e.duration.toFixed(1),
            block: +e.blockingDuration.toFixed(1),
            render: +(e.renderStart ? e.renderStart - e.startTime : 0).toFixed(1),
            style: +(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0).toFixed(1),
            scripts: (e.scripts || []).map((s) => ({
              inv: String(s.invoker).slice(0, 80),
              type: s.invokerType,
              url: (s.sourceURL || '').split('/').pop(),
              fn: s.sourceFunctionName,
              pos: s.sourceCharPosition,
              dur: +s.duration.toFixed(1),
              forced: +(s.forcedStyleAndLayoutDuration || 0).toFixed(1),
              start: +(s.executionStart - e.startTime).toFixed(1),
            })),
            ...where(),
          });
        }
      }).observe({ type: 'long-animation-frame', buffered: true });
    } catch {}
    // The pilot (perf.js's safe line), put on each new run as it starts; a small pop every 4 s on the ground.
    L.install = (run) => {
      const sim = run.sim;
      const cc = sim.course;
      run.input = {
        sample: () => {
          const s = sim.s;
          if (!s.grounded) return { steer: 4, action: false };
          const look = s.z + 4 + s.speed * 0.35;
          const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08;
          const pop = L.pops && sim.tick > 240 && sim.tick % 240 < 18;
          return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: pop };
        },
      };
    };
    // The GPU's time for each whole frame: a timer query around App.frame (the game makes none of its own).
    const hook = (a) => {
      L.gpuHooked = true;
      const g = a.world.renderer.getContext();
      // (`gpuPasses`: each renderer.render call in a timer query of its own instead of the whole frame's, labelled by
      // its target and scene, kept a frame at a time: which pass carries a slow frame. Queries cannot nest, so the
      // frame's own query is off then.)
      if (opts.gpuPasses) {
        const tqp = g.getExtension('EXT_disjoint_timer_query_webgl2');
        const r = a.world.renderer;
        const orig = r.render.bind(r);
        L.passes = [];
        const pend = [];
        r.render = (scene, camera) => {
          const rt = r.getRenderTarget();
          const label = (rt ? (rt.texture && rt.texture.name) || `${rt.width}x${rt.height}` : 'canvas') + ':' + (scene.name || scene.type) + ':' + (scene.children ? scene.children.length : 0);
          const qq = tqp ? g.createQuery() : null;
          if (qq) g.beginQuery(tqp.TIME_ELAPSED_EXT, qq);
          try {
            return orig(scene, camera);
          } finally {
            if (qq) {
              g.endQuery(tqp.TIME_ELAPSED_EXT);
              pend.push([qq, L.dts.length - 1, label]);
            }
          }
        };
        L.pollGpu = () => {
          const disjoint = tqp && g.getParameter(tqp.GPU_DISJOINT_EXT);
          while (pend.length && g.getQueryParameter(pend[0][0], g.QUERY_RESULT_AVAILABLE)) {
            const [qq, i, label] = pend.shift();
            const ns = g.getQueryParameter(qq, g.QUERY_RESULT);
            g.deleteQuery(qq);
            if (!disjoint && L.passes.length < 200000) L.passes.push([i, label, +(ns / 1e6).toFixed(3)]);
          }
        };
        return;
      }
      // (Round 11, the smooth1 lane: a game that times its own frames, gputimer.ts, is read from instead: queries cannot
      // nest, and one of the probe's around the frame would leave the game's scaler with none.)
      const own = a.gpuTimer && a.gpuTimer.available ? a.gpuTimer : null;
      if (own && opts.gpu) {
        L.gpuExt = 'game';
        L.tagI = new Map();
        L.tagSeen = -1;
        own.onSample = (ms, tag) => {
          const i = L.tagI.get(tag);
          if (i == null) return;
          L.tagI.delete(tag);
          L.gpu[i] = +ms.toFixed(2);
        };
        const origOwn = a.frame;
        a.frame = function (t) {
          const i = L.dts.length - 1;
          const t0 = performance.now();
          try {
            return origOwn.call(this, t);
          } finally {
            L.cpu[i] = +(performance.now() - t0).toFixed(2);
            if (own.lastTag >= 0 && own.lastTag !== L.tagSeen) {
              L.tagSeen = own.lastTag;
              L.tagI.set(own.lastTag, i);
            }
          }
        };
        L.pollGpu = () => {};
        return;
      }
      const tq = opts.gpu ? g.getExtension('EXT_disjoint_timer_query_webgl2') : null;
      L.gpuExt = !!tq;
      const orig = a.frame;
      a.frame = function (t) {
        const i = L.dts.length - 1;
        let qq = null;
        if (tq && L.gpuOn) {
          qq = g.createQuery();
          g.beginQuery(tq.TIME_ELAPSED_EXT, qq);
        }
        const t0 = performance.now();
        try {
          return orig.call(this, t);
        } finally {
          L.cpu[i] = +(performance.now() - t0).toFixed(2);
          if (qq) {
            g.endQuery(tq.TIME_ELAPSED_EXT);
            L.pend.push([qq, i]);
          }
        }
      };
      L.pollGpu = () => {
        if (!tq || !L.pend.length) return;
        const disjoint = g.getParameter(tq.GPU_DISJOINT_EXT);
        while (L.pend.length && g.getQueryParameter(L.pend[0][0], g.QUERY_RESULT_AVAILABLE)) {
          const [qq, i] = L.pend.shift();
          const ns = g.getQueryParameter(qq, g.QUERY_RESULT);
          g.deleteQuery(qq);
          if (disjoint) {
            L.gpuLost++;
            L.gpu[i] = -1;
          } else L.gpu[i] = +(ns / 1e6).toFixed(2);
        }
      };
    };
    let last = performance.now();
    const tick = (t) => {
      const dt = t - last;
      last = t;
      const a = window.__gs;
      if (a && a.world && a.world.renderer && !L.gpuHooked) hook(a);
      if (a && opts.holdScaler && !L.scalerHeld && a.scaler) {
        a.scaler.frame = () => {};
        L.scalerHeld = true;
      }
      if (L.pollGpu) L.pollGpu();
      if (L.pilot && a && a.run && a.run !== L.lastRun) {
        L.lastRun = a.run;
        L.runs++;
        L.install(a.run);
      }
      const w = where();
      const tierNow = a && a.tiers ? a.tiers.tier : null;
      if (tierNow !== L.lastTier) {
        if (L.lastTier !== null) L.tiers.push({ t: +t.toFixed(1), i: L.dts.length, from: L.lastTier, to: tierNow, ph: w.ph });
        L.lastTier = tierNow;
      }
      const scaleNow = a && a.world ? a.world.renderScale : null;
      if (scaleNow !== L.lastScale) {
        if (L.lastScale !== null) L.scales.push({ t: +t.toFixed(1), i: L.dts.length, from: L.lastScale, to: scaleNow, ph: w.ph });
        L.lastScale = scaleNow;
      }
      L.dts.push(+dt.toFixed(2));
      L.ft.push(+t.toFixed(1));
      const ph = a && a.garagePlace ? 7 : a && a.photo ? 6 : w.ph === 'run' ? 1 : w.ph === 'title' ? 2 : w.ph === 'results' ? 3 : w.ph === 'crashed' || w.ph === 'finished' ? 4 : w.ph === 'reel' ? 5 : 0;
      L.ph.push(ph);
      L.z.push(w.z);
      L.dc.push(L.draws);
      let alive = 0;
      for (const k of L.workers) if (k.end === null && (k.held === 0 || k.released !== null)) alive++;
      L.wk.push(alive);
      if (dt > 33 && L.long.length < 3000) {
        const acc = {};
        for (const k of CATS) if (L.n[k]) acc[k] = [+L.acc[k].toFixed(1), L.n[k]];
        const info = a && a.world && a.world.renderer && a.world.renderer.info;
        L.long.push({ i: L.dts.length - 1, t: +t.toFixed(1), dt: +dt.toFixed(1), ...w, acc, draws: L.draws, programs: info ? info.programs.length : -1, tex: info ? info.memory.textures : -1, geo: info ? info.memory.geometries : -1 });
      }
      zero();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // A save for the page: a file (a fixture moved to today, through a route), or a cleared origin.
  const putSave = async () => {
    await p.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    if (c.fresh) {
      await cdp.send('Network.enable').catch(() => {});
      await cdp.send('Network.clearBrowserCache').catch(() => {});
    }
    await p.evaluate(async (fresh) => {
      try {
        localStorage.clear();
      } catch {}
      if (fresh) {
        try {
          for (const k of await caches.keys()) await caches.delete(k);
        } catch {}
      }
    }, c.fresh);
    if (c.saveFile) {
      await p.route('**/__r11-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
      const save = await p.evaluate(() => fetch('./__r11-save.json').then((x) => x.text()));
      await p.unroute('**/__r11-save.json');
      const obj = JSON.parse(save);
      if (c.from) obj.mountain = c.from;
      if (c.settings) Object.assign(obj.settings, c.settings);
      await p.evaluate((s) => localStorage.setItem('ghostsled.save.v1', JSON.stringify(s)), obj);
    }
    await p.goto('about:blank');
  };
  const readL = () => p.evaluate(() => { const L = window.__L; const { where, install, lastRun, pollGpu, release, heldQ, pend, ...rest } = L; return JSON.parse(JSON.stringify(rest)); });
  const pinToLine = async () => {
    await p.evaluate(() => {
      window.__pinOn = true;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
          const qq = rr.sim.s, cc = rr.sim.course;
          qq.x = cc.safeX(qq.z); qq.y = cc.ground(qq.x, qq.z);
          qq.vx = ((cc.safeX(qq.z + 1) - cc.safeX(qq.z - 1)) * 34) / 2; qq.vz = 34; qq.vy = 0; qq.speed = 34; qq.grounded = true;
          qq.heading = Math.atan2(qq.vx, qq.vz); qq.velHeading = qq.heading; qq.invuln = 10;
        }
        if (window.__pinOn) requestAnimationFrame(pin);
      };
      pin();
      const rr = window.__gs.run;
      rr.sim.s.z = Math.max(rr.sim.s.z, (rr.sim.course.finishZ ?? 4470) - 160);
    });
    await p.waitForFunction(() => window.__gs.phase !== 'run' || (window.__gs.run && window.__gs.run.sim.s.finished), null, { timeout: 60000, polling: 100 }).catch(() => {});
    await p.evaluate(() => { window.__pinOn = false; });
  };
  // The sled put down `back` metres before z, on the safe line at its speed, unhurt for the probe (invuln).
  const putAt = (z, back = 150) =>
    p.evaluate(([z, back]) => {
      const rr = window.__gs.run;
      const s = rr.sim.s, cc = rr.sim.course;
      if (s.z > z - back) return false;
      s.z = z - back;
      s.x = cc.safeX(s.z); s.y = cc.ground(s.x, s.z);
      const v = Math.max(26, s.speed);
      s.vx = ((cc.safeX(s.z + 1) - cc.safeX(s.z - 1)) * v) / 2; s.vz = v; s.vy = 0; s.speed = v; s.grounded = true;
      s.heading = Math.atan2(s.vx, s.vz); s.velHeading = s.heading; s.invuln = 60 * 120;
      return true;
    }, [z, back]);

  // A fresh headless browser's first loads stall 9 to 13 s on any build: load the origin once first.
  if (c.warmFirst) {
    await p.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await phase('title').catch(() => {});
    await sleep(1500);
    await p.goto('about:blank');
  }
  await putSave();
  await p.addInitScript(ledger, { holdWorkers: c.holdWorkers, gpu: c.gpu, holdScaler: c.holdScaler, gpuPasses: !!c.gpuPasses });
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  const traceCats = c.traceCats || ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'disabled-by-default-v8.cpu_profiler', 'v8.execute', 'toplevel', 'gpu', 'disabled-by-default-gpu.service', 'viz'];
  if (c.trace) await browser.startTracing(p, { path: c.out + '.trace.json', categories: traceCats });
  const tNav = Date.now();
  await p.goto(c.base + q0, { timeout: 120000 });
  if (c.rideAsap) {
    // (A first load ridden at once: Ride clicked the moment it is in the page, the title's warm still running; the
    // page's own clock at each step, from navigation.)
    const h = await p.waitForFunction(() => (document.querySelector('[data-fk="ride"]') && window.__gs && window.__gs.phase === 'title' ? performance.now() : null), null, { timeout: 120000, polling: 16 });
    marks.rideIn = Math.round(await h.jsonValue());
    await p.evaluate(() => {
      const L = window.__L;
      const w0 = () => (L.warmEnd = window.__gs.world.warming ? null : performance.now());
      w0();
      const poll = () => { if (L.warmEnd == null) { if (!window.__gs.world.warming) L.warmEnd = performance.now(); else requestAnimationFrame(poll); } };
      poll();
    });
  } else await phase('title');
  if (!c.rideAsap) await p.waitForFunction(() => document.querySelector('[data-fk="ride"]') && !window.__gs.world.warming, null, { timeout: 90000, polling: 100 });
  await mark('title');
  await sleep(c.look);
  if (c.waitFor) await p.waitForFunction(new Function('return (' + c.waitFor + ')'), null, { timeout: 90000, polling: 250 }).catch((e) => errors.push('waitFor: ' + String(e).slice(0, 120)));
  if (c.pre) {
    marks.preAt = await p.evaluate(() => window.__L.dts.length);
    const r = await p.evaluate((code) => { const g = window.__gs; const d = g.save.data; try { return String(new Function('g', 'd', code)(g, d)); } catch (e) { return 'pre error: ' + e; } }, c.pre);
    marks.pre = r;
    await sleep(600);
  }
  // (`timers`: methods by their path from the App, e.g. 'startRun', 'world.beginRun', timed on every call over 0.3 ms with
  // the frame they fell in, so the run's first frame splits into its parts. `timerMin`, ms: record only calls over it, so
  // a long session's per-frame calls do not fill the record before the frame looked for.)
  if (c.timers && c.timers.length) {
    marks.timers = await p.evaluate(([paths, min]) => {
      const L = window.__L;
      L.calls = [];
      const ok = [];
      for (const path of paths) {
        const keys = path.split('.');
        let o = window.__gs;
        for (const k of keys.slice(0, -1)) o = o && o[k];
        const k = keys[keys.length - 1];
        if (!o || typeof o[k] !== 'function') continue;
        const f = o[k];
        o[k] = function (...a) {
          const t0 = performance.now();
          try {
            return f.apply(this, a);
          } finally {
            const d = performance.now() - t0;
            if (d > min && L.calls.length < 4000) L.calls.push({ f: path, i: L.dts.length, t: +t0.toFixed(1), ms: +d.toFixed(2) });
          }
        };
        ok.push(path);
      }
      return ok;
    }, [c.timers, c.timerMin || 0.3]);
  }
  const windows = {};
  const win = async (name, from) => (windows[name] = [from, await p.evaluate(() => window.__L.dts.length)]);
  const ride = async () => {
    if (c.holdWorkers === 'ride') marks.released = await p.evaluate(() => window.__L.release());
    await p.evaluate((pops) => { window.__L.pilot = true; window.__L.pops = pops; }, c.pops);
    await mark('ride');
    marks.clickAt = Math.round(await p.evaluate(() => performance.now()));
    // (Round 11, the smooth3 lane: `rideBy`, code run in the page in place of the click (`g` is the App): an Almanac
    // page's Ride, `g.rideMode({ kind: 'night' })`, as its button calls it.)
    if (c.rideBy) await p.evaluate((code) => new Function('g', code)(window.__gs), c.rideBy);
    // (A page busy under load can miss a click's actionability checks: the App's own ride() then, as the button does.)
    else await p.locator('[data-fk="ride"]').first().click({ timeout: 20000 }).catch(async (e) => {
      errors.push('ride click: ' + String(e).split('\n')[0].slice(0, 120));
      await p.evaluate(() => window.__gs.ride());
    });
    await phase('run', 90000);
    await mark('run');
    marks.runAt = Math.round(await p.evaluate(() => performance.now()));
  };
  const rideFor = async (secs) => {
    const until = Date.now() + secs * 1000;
    let inRun = 0;
    let lastPhase = 'run';
    while (Date.now() < until) {
      await sleep(500);
      const ph = await p.evaluate(() => window.__gs.phase).catch(() => 'gone');
      if (ph === 'run') inRun += 0.5;
      if (ph === 'results' || ((ph === 'crashed' || ph === 'finished') && lastPhase === ph)) {
        await sleep(1500);
        await p.evaluate(() => window.__gs.runAgain());
        await phase('run', 30000).catch(() => {});
      }
      lastPhase = ph;
    }
  };

  if (c.kind === 'memory') {
    // `plan`: one entry a run, 'again' (Run Again, which on a returning save may go to the Daily), 'switch:<id>' (home,
    // the title's chip, Ride), 'daily', 'night' (home, a new Long Night, Ride: its legs then follow on their own). Each
    // run ridden `seconds`, carried to the line, the results held 3 s; then a forced GC and the counts.
    await cdp.send('HeapProfiler.enable').catch(() => {});
    await cdp.send('Memory.enable').catch(() => {});
    const rows = [];
    await ride();
    const plan = c.plan || [];
    for (let r = 1; r <= plan.length; r++) {
      await phase('run', 90000).catch(() => errors.push('run ' + r + ' never started'));
      const i0 = await p.evaluate(() => window.__L.dts.length);
      await sleep(c.seconds * 1000);
      const i1 = await p.evaluate(() => window.__L.dts.length);
      const what = await p.evaluate(() => ({ m: window.__gs.mountain.id, night: window.__gs.night ? window.__gs.night.leg : null }));
      // (Round 11, the perf2 lane: the pin's place, for a digest to leave its frames out.)
      await mark('carry' + r);
      await pinToLine();
      await p.waitForFunction(() => window.__gs.phase === 'results' || (window.__gs.phase === 'run' && window.__gs.night && !window.__gs.run.sim.s.finished), null, { timeout: 60000, polling: 100 }).catch(() => {});
      // (Round 12, the g1 lane: `resultsHold` ms on the results, and `gc: false` leaves the GC to the page, so the run of
      // runs is a session as a player sits it: G3's session probe, scripts/playtest/g1/session-digest.mjs.)
      await sleep(c.resultsHold || 3000);
      if (c.gc !== false) {
        await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
        await sleep(300);
      }
      const heap = await cdp.send('Runtime.getHeapUsage').catch(() => ({}));
      const dom = await cdp.send('Memory.getDOMCounters').catch(() => ({}));
      const st = await p.evaluate(([a, b]) => {
        const g = window.__gs;
        const info = g.world.renderer.info;
        const d = window.__L.dts.slice(a, b).filter((x) => x < 1000);
        const s = [...d].sort((x, y) => x - y);
        const q = (pp) => +(s[Math.min(s.length - 1, Math.floor(pp * s.length))] || 0).toFixed(1);
        let obj = 0;
        g.world.scene.traverse(() => obj++);
        return { phase: g.phase, programs: info.programs.length, geo: info.memory.geometries, tex: info.memory.textures, sceneObjects: obj, frames: d.length, p50: q(0.5), p95: q(0.95), over50: d.filter((x) => x > 50).length, nodes: document.getElementsByTagName('*').length, anims: document.getAnimations().length };
      }, [i0, i1]);
      rows.push({ run: r, plan: plan[r - 1], ...what, heapMB: heap.usedSize ? +(heap.usedSize / 1048576).toFixed(1) : null, totalMB: heap.totalSize ? +(heap.totalSize / 1048576).toFixed(1) : null, domNodes: dom.nodes, docs: dom.documents, listeners: dom.jsEventListeners, ...st });
      if (r === plan.length) break;
      const next = plan[r] || 'again';
      const inNight = await p.evaluate(() => window.__gs.phase === 'run' && !!window.__gs.night);
      if (inNight) continue;
      if (next === 'again') {
        await p.evaluate(() => window.__gs.runAgain());
        continue;
      }
      await p.evaluate(() => window.__gs.home && window.__gs.home());
      await phase('title', 30000).catch(() => {});
      await p.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 60000, polling: 100 }).catch(() => {});
      await sleep(1200);
      if (next.startsWith('switch:')) await p.evaluate((id) => window.__gs.selectMountain(id), next.slice(7));
      else if (next === 'daily') await p.evaluate(() => window.__gs.selectMountain('daily'));
      else if (next === 'night') await p.evaluate(() => window.__gs.newNight());
      await sleep(800);
      await p.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 60000, polling: 100 }).catch(() => {});
      await p.evaluate(() => window.__gs.ride());
    }
    marks.rows = rows;
  } else if (c.kind === 'heapdiff') {
    // (Round 11, the perf2 lane: what a run leaves behind. `runs` runs by Run Again, each ridden `seconds`, carried to the
    // line and its results held 3 s; a heap snapshot after run `a` and after run `b`, each after a forced GC; the objects
    // in the second that the first did not have (made between and still kept), summed by kind and name, and by what
    // holds each (its first retainer's kind and name, and the edge's).)
    await cdp.send('HeapProfiler.enable');
    const snap = async () => {
      const chunks = [];
      const on = (e) => chunks.push(e.chunk);
      cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
      await cdp.send('HeapProfiler.collectGarbage');
      await sleep(300);
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
      cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
      return JSON.parse(chunks.join(''));
    };
    const fieldsOf = (S) => {
      const m = S.snapshot.meta;
      const NF = m.node_fields.length;
      const EF = m.edge_fields.length;
      return { NF, EF, nT: m.node_fields.indexOf('type'), nN: m.node_fields.indexOf('name'), nI: m.node_fields.indexOf('id'), nS: m.node_fields.indexOf('self_size'), nE: m.node_fields.indexOf('edge_count'), eT: m.edge_fields.indexOf('type'), eN: m.edge_fields.indexOf('name_or_index'), eTo: m.edge_fields.indexOf('to_node'), types: m.node_types[0], etypes: m.edge_types[0] };
    };
    let idsA = null;
    const rowsH = [];
    await ride();
    for (let r = 1; r <= (c.runs || 8); r++) {
      await phase('run', 90000).catch(() => errors.push('run ' + r + ' never started'));
      await sleep(c.seconds * 1000);
      await pinToLine();
      await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 100 }).catch(() => {});
      await sleep(3000);
      const isStr = (t) => t === 'string' || t === 'concatenated string' || t === 'sliced string';
      const classes = (S, F) => {
        const N = S.nodes;
        const m = new Map();
        for (let i = 0; i < N.length; i += F.NF) {
          const t = F.types[N[i + F.nT]];
          const key = t + ':' + (isStr(t) ? '(string)' : String(S.strings[N[i + F.nN]]).slice(0, 70));
          const e = m.get(key) || [0, 0];
          e[0]++;
          e[1] += N[i + F.nS];
          m.set(key, e);
        }
        return m;
      };
      if (r === (c.a || 3)) {
        const S = await snap();
        const F = fieldsOf(S);
        idsA = new Set();
        for (let i = 0; i < S.nodes.length; i += F.NF) idsA.add(S.nodes[i + F.nI]);
        idsA.classes = classes(S, F);
        rowsH.push({ run: r, nodes: S.nodes.length / F.NF });
      }
      if (r === (c.b || 7)) {
        const S = await snap();
        const F = fieldsOf(S);
        const N = S.nodes;
        const str = S.strings;
        const nN = N.length / F.NF;
        const name = (i) => {
          const t = F.types[N[i + F.nT]];
          return t + ':' + (isStr(t) ? '(string)' : String(str[N[i + F.nN]]).slice(0, 60));
        };
        // (The net change by kind and name, B against A.)
        const cb = classes(S, F);
        const ca = idsA.classes;
        const net = [];
        for (const [k, [n, b]] of cb) {
          const a = ca.get(k) || [0, 0];
          if (b - a[1] !== 0 || n - a[0] !== 0) net.push([k, [n - a[0], b - a[1]]]);
        }
        for (const [k, [n, b]] of ca) if (!cb.has(k)) net.push([k, [-n, -b]]);
        // (Each node's first strong retainer, by a property, an element or a closure's context where it has one.)
        const ret = new Int32Array(nN).fill(-1);
        const retE = new Int32Array(nN).fill(-1);
        const retRank = new Uint8Array(nN);
        const E = S.edges;
        for (let i = 0, e = 0; i < N.length; i += F.NF) {
          const ec = N[i + F.nE];
          for (let j = 0; j < ec; j++, e += F.EF) {
            const et = F.etypes[E[e + F.eT]];
            if (et === 'weak' || et === 'shortcut') continue;
            const tk = E[e + F.eTo] / F.NF;
            const rank = et === 'property' || et === 'element' || et === 'context' ? 3 : et === 'internal' ? 2 : 1;
            if (rank > retRank[tk]) {
              retRank[tk] = rank;
              ret[tk] = i;
              retE[tk] = e;
            }
          }
        }
        const edgeName = (e) => {
          const et = F.etypes[E[e + F.eT]];
          return et === 'element' || et === 'hidden' ? '[]' : String(str[E[e + F.eN]]).slice(0, 30);
        };
        // (The new and kept, by their chain of holders three up: where the new things hang from.)
        const chains = new Map();
        let total = 0;
        const samples = [];
        for (let i = 0, k = 0; i < N.length; i += F.NF, k++) {
          if (idsA.has(N[i + F.nI])) continue;
          const sz = N[i + F.nS];
          total += sz;
          const t = F.types[N[i + F.nT]];
          if (t === 'code' || t === 'hidden' || t === 'object shape' || t === 'native') continue;
          let key = name(i);
          let at = k;
          // (Five holders up, old or new: an old array whose elements grew shows what holds the array.)
          for (let up = 0; up < 5 && ret[at] >= 0; up++) {
            key = name(ret[at]) + ' .' + edgeName(retE[at]) + ' > ' + key;
            at = ret[at] / F.NF;
          }
          const h = chains.get(key) || [0, 0];
          h[0]++;
          h[1] += sz;
          chains.set(key, h);
          if (isStr(t) && samples.length < 60 && Math.random() < 0.002) samples.push(String(str[N[i + F.nN]]).slice(0, 50));
        }
        rowsH.push({ run: r, nodes: nN, newBytes: total, net: net.sort((x, y) => y[1][1] - x[1][1]).slice(0, 60), holders: [...chains].sort((x, y) => y[1][1] - x[1][1]).slice(0, 80), samples });
        idsA = null;
      }
      if (r < (c.runs || 8)) await p.evaluate(() => window.__gs.runAgain());
    }
    marks.heapdiff = rowsH;
  } else if (c.kind === 'alloc') {
    // A sampling heap profile over `seconds` of a run's steady frames (after 6 s), garbage included: where a run's
    // frame allocates. (Round 11, the perf2 lane: `warmRuns` runs first, each ridden `warmSeconds` and carried to the
    // line, then Run Again: a session some minutes in, its per-frame code optimized, as a first run's is not.)
    await ride();
    for (let r = 0; r < (c.warmRuns || 0); r++) {
      await sleep((c.warmSeconds || 20) * 1000);
      await pinToLine();
      await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 100 }).catch(() => {});
      await sleep(1500);
      await p.evaluate(() => window.__gs.runAgain());
      await phase('run', 60000).catch(() => errors.push('warm run ' + r + ' never started'));
    }
    await sleep(6000);
    await cdp.send('HeapProfiler.enable');
    const a = await mark('alloc');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: c.sampling || 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const m0 = await p.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
    await sleep(c.seconds * 1000);
    const prof = await cdp.send('HeapProfiler.stopSampling');
    await win('alloc', a);
    const flat = [];
    const walk = (n, stack) => {
      const cf = n.callFrame;
      const here = { fn: cf.functionName, url: (cf.url || '').split('/').pop(), line: cf.lineNumber, col: cf.columnNumber };
      const st = [here, ...stack].slice(0, 6);
      if (n.selfSize > 0) flat.push({ self: n.selfSize, stack: st });
      for (const ch of n.children || []) walk(ch, st);
    };
    walk(prof.profile.head, []);
    flat.sort((x, y) => y.self - x.self);
    const total = flat.reduce((s, x) => s + x.self, 0);
    // (Round 11, the perf2 lane: `allocTop` keeps more of the sites than the top 60, for the long tail.)
    marks.alloc = { seconds: c.seconds, sampling: c.sampling || 8192, totalBytes: total, top: flat.slice(0, c.allocTop || 60), heapStart: m0 };
  } else if (c.kind === 'title') {
    // (A switch: `pre` picks another mountain; the window then starts where `pre` ran, the veil and the rebuild in it.)
    const a = marks.preAt != null ? marks.preAt : await mark('measure');
    await sleep(c.seconds * 1000);
    await win('title', a);
  } else if (c.kind === 'garage') {
    const a = await mark('measure');
    await p.evaluate(() => window.__gs.openGarage());
    await p.waitForFunction(() => !!window.__gs.garagePlace, null, { timeout: 30000, polling: 100 }).catch(() => errors.push('garage did not open'));
    await mark('garageOpen');
    // Its shelves stepped through by their tabs, a beat each, then held.
    const tabs = await p.locator('.gs-ui [role="tab"]').count().catch(() => 0);
    for (let i = 0; i < Math.min(tabs, 8); i++) {
      await p.locator('.gs-ui [role="tab"]').nth(i).click({ timeout: 3000 }).catch(() => {});
      await sleep(1200);
    }
    await sleep(Math.max(0, c.after * 1000 - Math.min(tabs, 8) * 1200));
    await win('garage', a);
  } else {
    await ride();
    const r0 = marks.run;
    if (c.kind === 'ride') {
      await rideFor(c.seconds);
      await win('run', r0);
    } else if (c.kind === 'setpieces') {
      const plays = await p.evaluate(() => window.__gs.run.sim.plays.map((x) => ({ i: x.index, verb: x.verb, style: x.style, name: x.name, z0: Math.round(x.z0), z1: Math.round(x.z1) })));
      marks.plays = plays;
      await sleep(3000);
      for (const pl of plays) {
        const ok = await putAt(pl.z0, 150);
        const a = await mark('sp' + pl.i);
        await p.waitForFunction((z) => { const g = window.__gs; return g.phase !== 'run' || (g.run && g.run.sim.s.z > z); }, pl.z1 + 20, { timeout: 60000, polling: 100 }).catch(() => errors.push('setpiece ' + pl.verb + ' timed out'));
        await win('sp' + pl.i + '-' + pl.verb, a);
        pl.put = ok;
        const ph = await p.evaluate(() => window.__gs.phase);
        if (ph !== 'run') break;
      }
    } else if (c.kind === 'burn') {
      // The run paused after `seconds` (the world still draws the same picture each frame), then windows of `burnS`
      // seconds with 0, 1, 2 ... `burnMax` busy workers of the probe's own (a spin loop each, made from a blob), in turn,
      // `cycles` times: does the GPU's time for the same frame move with the CPU's load on other cores?
      await rideFor(c.seconds);
      await p.evaluate(() => window.__gs.setPaused(true));
      await sleep(2500);
      const order = [];
      for (let k = 0; k < (c.cycles || 2); k++) for (let n = 0; n <= (c.burnMax || 3); n++) order.push(n);
      for (let j = 0; j < order.length; j++) {
        const n = order[j];
        await p.evaluate((n) => {
          const L = window.__L;
          for (const w of L.burners || []) w.terminate();
          const src = URL.createObjectURL(new Blob(['let x = 0; for (;;) { x = (x * 1103515245 + 12345) | 0; }'], { type: 'text/javascript' }));
          L.burners = [];
          for (let i = 0; i < n; i++) L.burners.push(new window.Worker(src));
        }, n);
        await sleep(800);
        const a = await mark('burn' + j);
        await sleep((c.burnS || 4) * 1000);
        await win(`burn${n}#${j}`, a);
      }
      await p.evaluate(() => { for (const w of window.__L.burners || []) w.terminate(); window.__L.burners = []; });
    } else if (c.kind === 'at') {
      // (`at`: an expression on the page giving [z0, z1], e.g. a legend's or a chaos event's place: the sled put 150 m
      // before z0, then ridden to z1 or for `seconds`.)
      await sleep(3000);
      const span = await p.evaluate((code) => { const g = window.__gs; try { return new Function('g', 'return (' + code + ')')(g); } catch (e) { return String(e); } }, c.at);
      marks.span = span;
      if (Array.isArray(span)) {
        await putAt(span[0], 150);
        const a = await mark('at');
        const until = Date.now() + c.seconds * 1000;
        while (Date.now() < until) {
          await sleep(500);
          const st = await p.evaluate(() => { const g = window.__gs; return [g.phase, g.run ? g.run.sim.s.z : 0]; });
          if (st[0] !== 'run' || st[1] > span[1]) break;
        }
        await win('at', a);
      } else errors.push('at: ' + span);
    } else if (c.kind === 'night') {
      await rideFor(c.seconds);
      await win('leg1', r0);
      const legRun = await p.evaluate(() => window.__gs.run);
      const b0 = await mark('carry');
      await pinToLine();
      // The beat between legs, then leg 2 (a new run).
      await p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.night && window.__gs.night.leg >= 1 && !window.__gs.run.sim.s.finished, null, { timeout: 60000, polling: 100 }).catch((e) => errors.push('leg 2: ' + String(e).slice(0, 100)));
      const l2 = await mark('leg2');
      await win('beat', b0);
      marks.legs = await p.evaluate(() => (window.__gs.night ? { leg: window.__gs.night.leg, legs: window.__gs.night.legs } : null));
      await rideFor(c.seconds);
      await win('leg2', l2);
      void legRun;
    } else if (c.kind === 'results' || c.kind === 'reel') {
      await rideFor(c.seconds);
      await win('run', r0);
      const f0 = await mark('finish');
      await pinToLine();
      await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 30000, polling: 100 }).catch(() => errors.push('no results'));
      const rs = await mark('results');
      await win('finish', f0);
      if (c.kind === 'results') {
        await sleep(c.after * 1000);
        await win('results', rs);
      } else {
        await sleep(3000);
        await p.evaluate(() => window.__gs.watchReel());
        await phase('reel', 20000).catch(() => errors.push('no reel'));
        const r1 = await mark('reel');
        const until = Date.now() + c.after * 1000;
        while (Date.now() < until && (await p.evaluate(() => window.__gs.phase)) === 'reel') await sleep(500);
        await win('reel', r1);
      }
    } else if (c.kind === 'photo') {
      await rideFor(c.seconds);
      await win('run', r0);
      await p.evaluate(() => { window.__gs.setPaused(true); });
      await sleep(400);
      await p.evaluate(() => window.__gs.openPhoto());
      await p.waitForFunction(() => !!window.__gs.photo, null, { timeout: 20000, polling: 100 }).catch(() => errors.push('no photo mode'));
      const ph0 = await mark('photo');
      const vp = p.viewportSize() || { width: 1280, height: 720 };
      const until = Date.now() + c.after * 1000;
      let k = 0;
      while (Date.now() < until) {
        const x = vp.width / 2, y = vp.height / 2;
        await p.mouse.move(x, y);
        await p.mouse.down();
        for (let s = 0; s < 20; s++) await p.mouse.move(x + Math.sin((k + s) / 6) * vp.width * 0.25, y + Math.cos((k + s) / 9) * vp.height * 0.12, { steps: 2 });
        await p.mouse.up();
        k += 20;
        await sleep(300);
      }
      await win('photo', ph0);
    }
  }
  // (Round 11, the perf2 lane: `post`, code run in the page once the scenario is over, its answer kept.)
  if (c.post) marks.post = await p.evaluate((code) => { const g = window.__gs; try { return new Function('g', code)(g); } catch (e) { return 'post error: ' + e; } }, c.post);
  if (c.holdWorkers === 'end') marks.released = await p.evaluate(() => window.__L.release());
  await sleep(600);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const L = await readL();
  const meta = await p.evaluate(() => {
    const a = window.__gs;
    const r = a.world.renderer;
    return { tier: a.tiers.tier, dpr: r.getPixelRatio(), scale: a.world.renderScale, size: [innerWidth, innerHeight], programs: r.info.programs.length, tex: r.info.memory.textures, geo: r.info.memory.geometries, mountain: a.mountain && a.mountain.id, mood: a.run && a.run.chaos ? a.run.chaos.mood : null, event: a.run && a.run.chaos ? a.run.chaos.event : null, mirror: !!a.mirrorRun, ff: (performance.getEntriesByName('gs-first-frame')[0] || {}).startTime, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
  }).catch((e) => ({ error: String(e).slice(0, 200) }));
  if (c.trace) await browser.stopTracing();
  if (c.shots) await p.screenshot({ path: c.out + '-end.png' }).catch(() => {});
  // Each window's figures: frames over 33, 50 and 100 ms, p50 and p95, fps, the GPU's and the callback's median and p95.
  const sumOf = (a, b) => {
    const d = L.dts.slice(a, b);
    const s = [...d].sort((x, y) => x - y);
    const qq = (arr, pp) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(pp * arr.length))] : null);
    const g = L.gpu.slice(a, b).filter((x) => x != null && x >= 0).sort((x, y) => x - y);
    const cp = L.cpu.slice(a, b).filter((x) => x != null).sort((x, y) => x - y);
    const total = d.reduce((x, y) => x + y, 0);
    return { frames: d.length, secs: +(total / 1000).toFixed(1), fps: total ? +((d.length * 1000) / total).toFixed(1) : null, p50: qq(s, 0.5), p95: qq(s, 0.95), max: s[s.length - 1] ?? null, over21: d.filter((x) => x > 21).length, over33: d.filter((x) => x > 33.4).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, gpu50: qq(g, 0.5), gpu95: qq(g, 0.95), cpu50: qq(cp, 0.5), cpu95: qq(cp, 0.95) };
  };
  const sums = {};
  for (const [k, [a, b]] of Object.entries(windows)) sums[k] = sumOf(a, b);
  marks.clock = [new Date(tNav).toTimeString().slice(0, 8), new Date().toTimeString().slice(0, 8)];
  const res = { cfg: c, wall: Date.now() - tNav, marks, windows, sums, meta, L: c.keepFrames ? L : { ...L, dts: undefined, ph: undefined, dc: undefined, gpu: undefined, cpu: undefined, wk: undefined, z: undefined }, errors };
  await p.close().catch(() => {});
  return JSON.stringify(res);
}
