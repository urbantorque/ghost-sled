// Round 12, the sitting (notes/r12-sit.md): scripts/playtest/r10-smooth.js brought to round 12, three changes and no
// other:
//   - ride `reached: true`: the Low a player reaches (the brief's "on the Low a player reaches"). The page opens at its
//     own guess (no ?tier=, so its canvas is made as the guess makes it), and on the title the tier controller is
//     forced to Low as it steps there itself (g6.js' 'reached'). A forced ?tier=low page opens with a 4x MSAA canvas;
//     this one keeps the guess's canvas, as a session that stepped down does (DECISIONS 468).
//   - load: each round keeps the longest frame interval after Ride is in the page (`gapAfterRide`), so a stalled
//     machine is told from a slow build (a gap over 1 s marks the try stalled).
//   - memory: each run's row keeps its longest frame and the frames' time past the app's 100 ms clamp (`max`,
//     `clampedMs`, `sumMs`), for the same check; its p50 and p95 are as before.
// Round 10, the perf lane (notes/r10-perf.md): where a ride's time goes, and section 2's "Smooth" bars as figures.
// One run-code script with modes, all on a release build served by vite preview, `?platform=mock` (no SDK fetch):
//   ride:      a first ride (or any ride) as a player gets it: the cache and the save cleared, the page loaded, the title
//              held 2 s, Ride clicked, then a pilot rides (perf.js's safe line, with a small pop every 4 s). Every frame's
//              interval is kept; a frame over 33 ms keeps what the page spent in it: shader compile and link (and the
//              sync queries three makes after them), texture and buffer uploads, audio decodes and worklets, script
//              fetches and their landing, plus the Long Animation Frames entry that holds it. A devtools trace (GC,
//              style and layout, script, and a CPU sample) is written to `out` for the digest
//              (r10-smooth-digest.mjs). With `switch`, the save opens on `from`, the title's mountain chip for `to` is
//              clicked (the travel veil and the rebuild under it), then Ride. With `minutes`, Run Again (app.runAgain,
//              what the results' button calls) keeps the pilot riding that long.
//   load:      the first frame (performance mark 'gs-first-frame') and Ride working (the Ride button in the page and a
//              click on it starting the run), from navigation start, at a CPU throttle, a fresh save and a cold cache
//              each round, after one warm load. Also the JavaScript fetched before the title, by file.
//   coverage:  which bytes of each script ran before the title, and by the end of `seconds` of a first ride (V8
//              precise coverage, function by function), for the digest to put down to source modules.
//   memory:    `runs` runs in one session (ride `seconds`, then carried to the line by the review's pin, then Run
//              Again; a mountain switch every `switchEvery` runs): after each, a forced GC and then the JS heap, the DOM's
//              nodes, documents and listeners, the renderer's geometries, textures and programs, and the run's frame times.
//   tier:      the auto tier watched: what it picks, every change and when, under a throttle.
//   hz:        a virtual clock (stills.js's) stepped at 1000/hz ms: the sim at fixed metres, the clock at the line, the
//              camera, and the run's per-frame state, for 60, 144 and 165 against each other.
//   playwright-cli -s=r10-perf eval "window.__smCfg = { mode: 'ride', base: 'http://127.0.0.1:4910/', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/ride/desk-first' }"
//   playwright-cli -s=r10-perf --raw run-code --filename=scripts/playtest/r10-smooth.js > out.json
async (page) => {
  const c = Object.assign(
    {
      mode: 'ride',
      base: 'http://127.0.0.1:4910/',
      out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/ride/run',
      save: null,
      tier: 'auto',
      from: null,
      to: null,
      seconds: 60,
      minutes: 0,
      finish: false,
      trace: true,
      throttle: 1,
      rounds: 3,
      pops: true,
      runs: 20,
      switchEvery: 7,
      hz: [60, 144, 165],
      zs: [300, 900, 1500],
      toLine: false,
      m: 0,
      demo: 0,
      shots: false,
      // (Round 10, the main lane: how long the title is held before Ride, so the idle queue can be let finish first.)
      look: 2000,
    },
    (await page.evaluate(() => window.__smCfg).catch(() => null)) || {},
  );
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const q0 = '?platform=mock' + (c.tier !== 'auto' ? `&debug&tier=${c.tier}` : '') + (c.extra || '');
  const phase = (p, t = 120000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 });

  // The page's own ledger, put in before any of the game's script runs.
  const ledger = () => {
    const L = (window.__L = {
      t0: performance.now(),
      dts: [],
      ph: [],
      dc: [],
      long: [],
      acc: {},
      n: {},
      programs: [],
      uploads: [],
      audio: [],
      res: [],
      loaf: [],
      draws: 0,
      lastRun: null,
      pilot: false,
      pops: true,
      runs: 0,
      // (Round 10, the smooth lane: every change of tier, when and in which phase; the bar is none in a run.)
      tiers: [],
      lastTier: null,
      // (Round 10, the smooth2 lane: every step of the resolution scaler, with the frame index it came at.)
      scales: [],
      lastScale: null,
    });
    const CATS = ['compile', 'link', 'query', 'upload', 'mip', 'buffer', 'sync', 'audio', 'worklet'];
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
    const dims = (a, fn) => {
      // texImage2D(t, l, if, w, h, b, f, ty, px) or (t, l, if, f, ty, source); texSubImage2D(t, l, x, y, w, h, f, ty, px)
      // or (t, l, x, y, f, ty, source); texStorage2D(t, levels, if, w, h).
      if (fn === 'texStorage2D') return [a[3], a[4]];
      if (fn === 'texSubImage2D') return typeof a[6] === 'object' && a[6] ? [a[6].width, a[6].height] : [a[4], a[5]];
      if (fn === 'texImage2D') return a.length >= 9 || typeof a[3] === 'number' && typeof a[4] === 'number' && a.length > 6 ? [a[3], a[4]] : a[5] ? [a[5].width, a[5].height] : [0, 0];
      return [a[3], a[4]];
    };
    for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype, window.WebGLRenderingContext && WebGLRenderingContext.prototype]) {
      if (!P) continue;
      timed(P, 'compileShader', 'compile');
      timed(P, 'linkProgram', 'link', (a, d, t0) => {
        const w = where();
        if (L.programs.length < 3000) L.programs.push({ t: +t0.toFixed(1), ms: +d.toFixed(2), ...w });
      });
      // (The wait on each program's link status, by program: three asks on its first use, and the call blocks until the
      // GPU process has compiled it. Named at the end from renderer.info.programs.)
      // (three's onFirstUse asks for the info logs first when checkShaderErrors is on, its default, so the wait lands in
      // whichever of getProgramInfoLog, getShaderInfoLog or getProgramParameter comes first.)
      L.pw = new Map();
      L.sp = new Map();
      const pwAdd = (prog, d) => {
        if (d > 0.5 && prog) L.pw.set(prog, (L.pw.get(prog) || 0) + d);
      };
      const att = P.attachShader;
      P.attachShader = function (prog, sh) {
        L.sp.set(sh, prog);
        return att.call(this, prog, sh);
      };
      timed(P, 'getProgramParameter', 'query', (a, d) => pwAdd(a[0], d));
      timed(P, 'getProgramInfoLog', 'query', (a, d) => pwAdd(a[0], d));
      timed(P, 'getShaderInfoLog', 'query', (a, d) => pwAdd(L.sp.get(a[0]), d));
      for (const q of ['getShaderParameter', 'getShaderSource', 'getUniformLocation', 'getAttribLocation', 'getActiveUniform', 'getActiveAttrib', 'getUniformBlockIndex', 'getActiveUniformBlockParameter'])
        timed(P, q, 'query');
      for (const u of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'texStorage3D', 'compressedTexImage2D', 'copyTexImage2D'])
        timed(P, u, 'upload', (a, d, t0) => {
          const w = where();
          if (L.uploads.length < 4000) {
            const [wd, ht] = dims(a, u);
            L.uploads.push({ t: +t0.toFixed(1), fn: u, w: wd, h: ht, ms: +d.toFixed(2), ...w });
          }
        });
      timed(P, 'generateMipmap', 'mip');
      for (const b of ['bufferData', 'bufferSubData']) timed(P, b, 'buffer');
      for (const s of ['readPixels', 'finish', 'getError', 'clientWaitSync', 'getBufferSubData']) timed(P, s, 'sync');
      for (const dname of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
        const f = P[dname];
        if (typeof f !== 'function') continue;
        P[dname] = function (...a) {
          L.draws++;
          return f.apply(this, a);
        };
      }
    }
    // Audio: a decode's main-thread part and when it lands; a worklet's module; an offline render.
    const BAC = window.BaseAudioContext && BaseAudioContext.prototype;
    if (BAC && BAC.decodeAudioData) {
      const f = BAC.decodeAudioData;
      BAC.decodeAudioData = function (...a) {
        const t0 = performance.now();
        const bytes = a[0] && a[0].byteLength;
        const p = f.apply(this, a);
        const d = performance.now() - t0;
        L.acc.audio += d;
        L.n.audio++;
        const e = { kind: 'decode', t: +t0.toFixed(1), sync: +d.toFixed(2), bytes, ...where() };
        if (L.audio.length < 2000) L.audio.push(e);
        if (p && p.then) p.then(() => (e.done = +performance.now().toFixed(1)), () => (e.done = -1));
        return p;
      };
    }
    if (window.AudioWorklet && AudioWorklet.prototype.addModule) {
      const f = AudioWorklet.prototype.addModule;
      AudioWorklet.prototype.addModule = function (...a) {
        const t0 = performance.now();
        const p = f.apply(this, a);
        const d = performance.now() - t0;
        L.acc.worklet += d;
        L.n.worklet++;
        const e = { kind: 'worklet', t: +t0.toFixed(1), sync: +d.toFixed(2), ...where() };
        L.audio.push(e);
        if (p && p.then) p.then(() => (e.done = +performance.now().toFixed(1)), () => (e.done = -1));
        return p;
      };
    }
    if (window.OfflineAudioContext && OfflineAudioContext.prototype.startRendering) {
      const f = OfflineAudioContext.prototype.startRendering;
      OfflineAudioContext.prototype.startRendering = function (...a) {
        const t0 = performance.now();
        const p = f.apply(this, a);
        const e = { kind: 'offline', t: +t0.toFixed(1), sync: +(performance.now() - t0).toFixed(2), len: this.length, ...where() };
        L.audio.push(e);
        if (p && p.then) p.then(() => (e.done = +performance.now().toFixed(1)), () => (e.done = -1));
        return p;
      };
    }
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (L.res.length > 3000) break;
          L.res.push({ name: e.name.split('/').slice(-2).join('/'), kind: e.initiatorType, t: +e.startTime.toFixed(1), end: +e.responseEnd.toFixed(1), tx: e.transferSize, body: e.decodedBodySize, enc: e.encodedBodySize, ...where() });
        }
      }).observe({ type: 'resource', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.duration < 50 || L.loaf.length > 2000) continue;
          L.loaf.push({
            t: +e.startTime.toFixed(1),
            dur: +e.duration.toFixed(1),
            block: +e.blockingDuration.toFixed(1),
            render: +(e.renderStart ? e.renderStart - e.startTime : 0).toFixed(1),
            style: +(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0).toFixed(1),
            scripts: (e.scripts || []).map((s) => ({
              inv: s.invoker,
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
    let last = performance.now();
    const tick = (t) => {
      const dt = t - last;
      last = t;
      const a = window.__gs;
      if (L.pilot && a && a.run && a.run !== L.lastRun) {
        L.lastRun = a.run;
        L.runs++;
        L.install(a.run);
      }
      const w = where();
      const tierNow = a && a.tiers ? a.tiers.tier : null;
      if (tierNow !== L.lastTier) {
        if (L.lastTier !== null) L.tiers.push({ t: +t.toFixed(1), from: L.lastTier, to: tierNow, ph: w.ph });
        L.lastTier = tierNow;
      }
      const scaleNow = a && a.world ? a.world.renderScale : null;
      if (scaleNow !== L.lastScale) {
        if (L.lastScale !== null) L.scales.push({ t: +t.toFixed(1), i: L.dts.length, from: L.lastScale, to: scaleNow, ph: w.ph });
        L.lastScale = scaleNow;
      }
      L.dts.push(+dt.toFixed(2));
      L.ph.push(w.ph === 'run' ? 1 : w.ph === 'title' ? 2 : w.ph === 'results' ? 3 : w.ph === 'crashed' || w.ph === 'finished' ? 4 : 0);
      // (GL draw calls in the frame just drawn, every pass: the scene, shadows, mirrors, post.)
      L.dc.push(L.draws);
      if (dt > 33 && L.long.length < 3000) {
        const acc = {};
        for (const k of CATS) if (L.n[k]) acc[k] = [+L.acc[k].toFixed(1), L.n[k]];
        const info = a && a.world && a.world.renderer && a.world.renderer.info;
        L.long.push({ i: L.dts.length - 1, t: +t.toFixed(1), dt: +dt.toFixed(1), late: +(performance.now() - t).toFixed(1), ...w, acc, draws: L.draws, programs: info ? info.programs.length : -1, tex: info ? info.memory.textures : -1, geo: info ? info.memory.geometries : -1 });
      }
      zero();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const fresh = async () => {
    // A first visit: no cache (no V8 code cache either), no music packs, no save, no album frames.
    await cdp.send('Network.enable').catch(() => {});
    await cdp.send('Network.clearBrowserCache').catch(() => {});
    await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await page.evaluate(async () => {
      try {
        localStorage.clear();
      } catch {}
      // (The music packs live in the Cache API, gs-music-1, apart from the HTTP cache.)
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
  const putSave = async (save) => {
    if (!save && !c.saveFile) return;
    await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    // A save file (a fixture moved to today, too long for a command line) reaches the page through a route: the
    // Playwright side reads the file, the page fetches it. (A switch opens the title on `from`: the save's mountain.)
    if (c.saveFile) {
      await page.route('**/__r10-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
      save = await page.evaluate(() => fetch('./__r10-save.json').then((x) => x.text()));
      await page.unroute('**/__r10-save.json');
    }
    const obj = typeof save === 'string' ? JSON.parse(save) : save;
    if (c.from) obj.mountain = c.from;
    await page.evaluate((s) => localStorage.setItem('ghostsled.save.v1', JSON.stringify(s)), obj);
    await page.goto('about:blank');
  };
  const warm = async () => {
    // A fresh headless browser's first loads stall 9 to 13 s on any build: load the origin once first.
    await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await phase('title').catch(() => {});
    await page.waitForTimeout(1500);
    await page.goto('about:blank');
  };
  // (Tasks, script, GC, style and layout, the marks, CPU samples, loading: toplevel, v8 and the GC detail tripled the file.)
  const traceCats = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'disabled-by-default-v8.cpu_profiler', 'loading'];
  const browser = page.context().browser();
  const summary = (L) => {
    const run = L.dts.filter((_, i) => L.ph[i] === 1);
    const s = [...run].sort((a, b) => a - b);
    const qq = (p) => (s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null);
    return { frames: run.length, p50: qq(0.5), p95: qq(0.95), p99: qq(0.99), max: s[s.length - 1] ?? null, over33: run.filter((x) => x > 33.4).length, over50: run.filter((x) => x > 50).length, over100: run.filter((x) => x > 100).length };
  };
  const readL = () => page.evaluate(() => { const L = window.__L; const { where, install, lastRun, pw, sp, lastTier, ...rest } = L; return JSON.parse(JSON.stringify(rest)); });

  if (c.mode === 'ride') {
    await warm();
    await fresh();
    await putSave(c.save);
    await page.addInitScript(ledger);
    if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
    if (c.trace) await browser.startTracing(page, { path: c.out + '.trace.json', categories: traceCats });
    const tNav = Date.now();
    await page.goto(c.base + q0, { timeout: 120000 });
    await phase('title');
    await page.waitForFunction(() => document.querySelector('[data-fk="ride"]'), null, { timeout: 60000 });
    const titleAt = await page.evaluate(() => performance.now());
    // (Round 12, the sitting: the Low a player reaches, forced on the title as the controller steps; its rebuild and
    // warm-up land inside the look.)
    let reached = null;
    if (c.reached) {
      reached = await page.evaluate(() => {
        const g = window.__gs;
        const from = g.tiers.tier;
        g.tiers.force('low', from);
        return { from, to: g.tiers.tier };
      });
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(c.look);
    let switchAt = null;
    if (c.to) {
      // The title's mountain chip (its accessible name starts with the mountain's name), the veil and the rebuild.
      const names = { pinecrest: 'Pinecrest', frostfang: 'Frostfang', ember: 'Ember', sakura: 'Sakura', lanternfall: 'Lanternfall', oldrun: 'The Old Run', gullhaven: 'Gullhaven', gablefall: 'Gablefall' };
      switchAt = await page.evaluate(() => performance.now());
      const chip = page.locator('button.gs9-chip', { hasText: names[c.to].replace('The ', '') }).first();
      await chip.click({ timeout: 10000 }).catch((e) => errors.push('chip: ' + String(e).slice(0, 120)));
      await page.waitForTimeout(3500);
      await page.waitForFunction(() => !document.querySelector('.gs-t-veil:not([hidden])'), null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(2500);
      switchAt = { at: switchAt, now: await page.evaluate(() => window.__gs.mountain.id) };
    }
    await page.evaluate((pops) => { window.__L.pilot = true; window.__L.pops = pops; }, c.pops);
    const rideAt = await page.evaluate(() => performance.now());
    await page.locator('[data-fk="ride"]').first().click({ timeout: 10000 });
    await phase('run', 60000);
    const runAt = await page.evaluate(() => performance.now());
    const until = Date.now() + (c.minutes ? c.minutes * 60000 : c.seconds * 1000);
    let lastPhase = 'run';
    let inRun = 0;
    while (Date.now() < until) {
      await page.waitForTimeout(500);
      const ph = await page.evaluate(() => window.__gs.phase).catch(() => 'gone');
      if (ph === 'run') inRun += 0.5;
      if (ph !== 'run' && !c.minutes && !c.finish) break;
      if (ph !== 'run' && c.finish && !c.minutes) {
        await page.waitForTimeout(4000);
        break;
      }
      if (ph === 'results' || ((ph === 'crashed' || ph === 'finished') && lastPhase === ph)) {
        await page.waitForTimeout(1500);
        await page.evaluate(() => window.__gs.runAgain());
        await phase('run', 30000).catch(() => {});
      }
      lastPhase = ph;
      if (c.minutes && inRun >= c.minutes * 60) break;
    }
    const endAt = await page.evaluate(() => performance.now());
    if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const L = await readL();
    const slow = await page.evaluate(() => {
      const pw = window.__L.pw;
      const ps = window.__gs.world.renderer.info.programs || [];
      // Who uses each program: the scene's meshes whose material's current program it is (name, material, a few uniforms).
      const r = window.__gs.world.renderer;
      const users = new Map();
      window.__gs.world.scene.traverse((o) => {
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of ms) {
          const cp = r.properties.get(m).currentProgram;
          if (!cp) continue;
          const u = users.get(cp) || [];
          if (u.length < 3) u.push(`${o.name || o.type}/${m.name || m.type}[${Object.keys(m.uniforms || {}).slice(0, 4).join(' ')}]`);
          users.set(cp, u);
        }
      });
      const named = ps.map((p) => ({ name: p.name || '?', type: p.type || '', key: String(p.cacheKey || '').slice(0, 70), users: users.get(p) || [], ms: +(pw.get(p.program) || 0).toFixed(1) }));
      const known = new Set(ps.map((p) => p.program));
      let gone = 0;
      for (const [k, v] of pw) if (!known.has(k)) gone += v;
      return { top: named.sort((a, b) => b.ms - a.ms).slice(0, 25), total: +[...pw.values()].reduce((a, b) => a + b, 0).toFixed(1), disposed: +gone.toFixed(1) };
    });
    const meta = await page.evaluate(() => {
      const a = window.__gs;
      const r = a.world.renderer;
      const cr = a.run && a.run.sim.course;
      return { tier: a.frameStats().tier, antialias: r.getContext().getContextAttributes().antialias, dpr: r.getPixelRatio(), size: [innerWidth, innerHeight], gpu: (() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch { return '?'; } })(), programs: r.info.programs.length, tex: r.info.memory.textures, geo: r.info.memory.geometries, stages: cr ? cr.stages.map((s) => [s.name, s.z0, s.z1]) : null, mountain: a.mountain && a.mountain.id, nav: performance.getEntriesByType('navigation').map((n) => ({ dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }))[0], ff: (performance.getEntriesByName('gs-first-frame')[0] || {}).startTime };
    });
    if (c.trace) await browser.stopTracing();
    if (c.shots) await page.screenshot({ path: c.out + '-end.png' }).catch(() => {});
    await page.goto('about:blank');
    return JSON.stringify({ cfg: { ...c, save: c.save ? '(given)' : null }, wall: Date.now() - tNav, marks: { titleAt, switchAt, rideAt, runAt, endAt }, reached, meta, slow, sum: summary(L), L, errors });
  }

  if (c.mode === 'load') {
    await warm();
    // (Round 12, the sitting: the longest frame interval once Ride is in the page, each round, for the stall check. The
    // button is looked for until it is seen, then only intervals are kept.)
    await page.addInitScript(() => {
      const G = (window.__gap = { last: 0, seen: false, after: 0 });
      const f = (t) => {
        if (!G.seen) G.seen = !!document.querySelector('[data-fk="ride"]');
        else if (G.last && t - G.last > G.after) G.after = t - G.last;
        G.last = t;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    const rounds = [];
    for (let r = 0; r < c.rounds; r++) {
      await fresh();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
      await page.goto(c.base + '?platform=mock', { timeout: 120000, waitUntil: 'commit' });
      // Ride is in the page, then a click on it starts the run.
      const h = await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && window.__gs && window.__gs.phase === 'title' ? performance.now() : null, null, { timeout: 120000, polling: 16 });
      const rideIn = await h.jsonValue();
      const t1 = await page.evaluate(() => performance.now());
      await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
      const runAt = await page.waitForFunction(() => (window.__gs.phase === 'run' ? performance.now() : null), null, { timeout: 60000, polling: 16 }).then((x) => x.jsonValue());
      const marks = await page.evaluate(() => ({
        gapAfterRide: window.__gap ? Math.round(window.__gap.after) : null,
        ff: (performance.getEntriesByName('gs-first-frame')[0] || {}).startTime,
        nav: performance.getEntriesByType('navigation').map((n) => ({ dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }))[0],
        js: performance
          .getEntriesByType('resource')
          .filter((e) => /\.js$/.test(e.name))
          .map((e) => ({ f: e.name.split('/').pop(), t: Math.round(e.startTime), end: Math.round(e.responseEnd), body: e.decodedBodySize, tx: e.transferSize })),
      }));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const beforeTitle = marks.js.filter((j) => j.t <= rideIn);
      rounds.push({ gapAfterRide: marks.gapAfterRide, ff: Math.round(marks.ff), rideIn: Math.round(rideIn), clickAt: Math.round(t1), runAt: Math.round(runAt), clickToRun: Math.round(runAt - t1), load: marks.nav, jsBeforeTitle: beforeTitle.reduce((s, j) => s + j.body, 0), jsFiles: beforeTitle.map((j) => `${j.f} ${j.body} @${j.t}-${j.end}`), jsLater: marks.js.filter((j) => j.t > rideIn).map((j) => `${j.f} ${j.body} @${j.t}`) });
      await page.goto('about:blank');
    }
    return JSON.stringify({ cfg: c, rounds, errors });
  }

  if (c.mode === 'coverage') {
    await warm();
    await fresh();
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.startPreciseCoverage', { callCount: false, detailed: false });
    await page.goto(c.base + '?platform=mock', { timeout: 120000 });
    await phase('title');
    await page.waitForTimeout(3000);
    const title = await cdp.send('Profiler.takePreciseCoverage');
    await page.locator('[data-fk="ride"]').first().click();
    await phase('run');
    await page.evaluate(() => {
      const a = window.__gs;
      const sim = a.run.sim;
      const cc = sim.course;
      a.run.input = { sample: () => { const s = sim.s; if (!s.grounded) return { steer: 4, action: false }; const look = s.z + 4 + s.speed * 0.35; const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08; return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: sim.tick > 240 && sim.tick % 240 < 18 }; } };
    });
    await page.waitForTimeout(c.seconds * 1000);
    const ride = await cdp.send('Profiler.takePreciseCoverage');
    await cdp.send('Profiler.stopPreciseCoverage');
    const keep = (r) => r.result.filter((s) => /\/assets\/.*\.js$/.test(s.url)).map((s) => ({ url: s.url.split('/').pop(), functions: s.functions.map((f) => ({ n: f.functionName, r: f.ranges.map((x) => [x.startOffset, x.endOffset, x.count]) })) }));
    await page.goto('about:blank');
    return JSON.stringify({ title: keep(title), ride: keep(ride), errors });
  }

  if (c.mode === 'memory') {
    await warm();
    await fresh();
    await putSave(c.save);
    await page.addInitScript(ledger);
    await cdp.send('HeapProfiler.enable').catch(() => {});
    await cdp.send('Memory.enable').catch(() => {});
    await page.goto(c.base + q0, { timeout: 120000 });
    await phase('title');
    await page.waitForTimeout(2000);
    await page.evaluate(() => { window.__L.pilot = true; window.__L.pops = true; });
    const order = ['pinecrest', 'gablefall', 'ember', 'gullhaven'];
    const names = { pinecrest: 'Pinecrest', gablefall: 'Gablefall', ember: 'Ember', gullhaven: 'Gullhaven' };
    const rows = [];
    await page.locator('[data-fk="ride"]').first().click();
    for (let r = 1; r <= c.runs; r++) {
      await phase('run', 60000);
      const i0 = await page.evaluate(() => window.__L.dts.length);
      await page.waitForTimeout(c.seconds * 1000);
      const i1 = await page.evaluate(() => window.__L.dts.length);
      // Carried to the line (the review's pin), so the run ends and the results come.
      await page.evaluate(() => {
        window.__pinOn = true;
        const pin = () => {
          const rr = window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn) {
            const qq = rr.sim.s, cc = rr.sim.course;
            qq.x = cc.safeX(qq.z); qq.y = cc.ground(qq.x, qq.z);
            qq.vx = ((cc.safeX(qq.z + 1) - cc.safeX(qq.z - 1)) * 30) / 2; qq.vz = 30; qq.vy = 0; qq.speed = 30; qq.grounded = true;
            qq.heading = Math.atan2(qq.vx, qq.vz); qq.velHeading = qq.heading; qq.invuln = 10;
          }
          if (window.__pinOn) requestAnimationFrame(pin);
        };
        pin();
        const rr = window.__gs.run;
        rr.sim.s.z = Math.max(rr.sim.s.z, (rr.sim.course.finishZ ?? 4470) - 90);
      });
      await page.waitForFunction(() => window.__gs.phase !== 'run', null, { timeout: 60000, polling: 100 }).catch(() => {});
      await page.evaluate(() => { window.__pinOn = false; });
      await page.waitForTimeout(3500);
      await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
      await page.waitForTimeout(300);
      const heap = await cdp.send('Runtime.getHeapUsage').catch(() => ({}));
      const dom = await cdp.send('Memory.getDOMCounters').catch(() => ({}));
      const st = await page.evaluate(([a, b]) => {
        const g = window.__gs;
        const info = g.world.renderer.info;
        const all = window.__L.dts.slice(a, b);
        const d = all.filter((x) => x < 1000);
        const s = [...d].sort((x, y) => x - y);
        const q = (p) => +(s[Math.min(s.length - 1, Math.floor(p * s.length))] || 0).toFixed(1);
        let obj = 0;
        g.world.scene.traverse(() => obj++);
        return { max: all.length ? Math.max(...all) : null, clampedMs: Math.round(all.reduce((x, y) => x + Math.max(0, y - 100), 0)), sumMs: Math.round(all.reduce((x, y) => x + y, 0)), mountain: g.mountain.id, phase: g.phase, programs: info.programs.length, geo: info.memory.geometries, tex: info.memory.textures, sceneObjects: obj, frames: d.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), over50: d.filter((x) => x > 50).length, mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, nodes: document.getElementsByTagName('*').length, anims: document.getAnimations().length, ctxState: typeof g.audio?.ctx?.state === 'string' ? g.audio.ctx.state : null };
      }, [i0, i1]);
      rows.push({ run: r, heapMB: heap.usedSize ? +(heap.usedSize / 1048576).toFixed(1) : null, totalMB: heap.totalSize ? +(heap.totalSize / 1048576).toFixed(1) : null, domNodes: dom.nodes, docs: dom.documents, listeners: dom.jsEventListeners, ...st });
      if (r === c.runs) break;
      // Every switchEvery runs, home to the title and over to the next mountain in the list; otherwise Run Again.
      if (c.switchEvery && r % c.switchEvery === 0) {
        await page.evaluate(() => window.__gs.home?.());
        await phase('title', 30000).catch(() => {});
        await page.waitForTimeout(1500);
        const to = order[(r / c.switchEvery) % order.length];
        await page.locator('button.gs9-chip', { hasText: names[to] }).first().click({ timeout: 10000 }).catch((e) => errors.push('chip: ' + String(e).slice(0, 120)));
        await page.waitForTimeout(5000);
        await page.locator('[data-fk="ride"]').first().click({ timeout: 10000 }).catch((e) => errors.push('ride: ' + String(e).slice(0, 120)));
      } else {
        await page.evaluate(() => window.__gs.runAgain());
      }
    }
    await page.goto('about:blank');
    return JSON.stringify({ cfg: { ...c, save: c.save ? '(given)' : null }, rows, errors });
  }

  if (c.mode === 'tier') {
    await warm();
    await fresh();
    await putSave(c.save);
    await page.addInitScript(ledger);
    await page.goto(c.base + '?platform=mock' + (c.extra || ''), { timeout: 120000 });
    await phase('title');
    const guess = await page.evaluate(() => ({ tier: window.__gs.frameStats().tier, dpr: window.__gs.world.renderer.getPixelRatio(), devDpr: devicePixelRatio, size: [innerWidth, innerHeight], mem: navigator.deviceMemory, cores: navigator.hardwareConcurrency, coarse: matchMedia('(pointer: coarse)').matches }));
    await page.evaluate(() => {
      const a = window.__gs;
      window.__tierLog = [];
      const ctl = a.tiers;
      const prev = ctl.onChange;
      ctl.onChange = (t) => {
        const w = window.__L.where();
        window.__tierLog.push({ t: +(performance.now() / 1000).toFixed(2), tier: t, ...w, dpr: null });
        prev && prev(t);
        const e = window.__tierLog[window.__tierLog.length - 1];
        e.dpr = a.world.renderer.getPixelRatio();
      };
    });
    if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
    const t0 = await page.evaluate(() => performance.now() / 1000);
    await page.waitForTimeout(c.titleSeconds ? c.titleSeconds * 1000 : 8000);
    await page.evaluate(() => { window.__L.pilot = true; });
    await page.locator('[data-fk="ride"]').first().click();
    await phase('run', 60000).catch(() => {});
    const r0 = await page.evaluate(() => performance.now() / 1000);
    await page.waitForTimeout(c.seconds * 1000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const out = await page.evaluate(() => ({ log: window.__tierLog, end: { tier: window.__gs.frameStats().tier, dpr: window.__gs.world.renderer.getPixelRatio(), phase: window.__gs.phase } }));
    const L = await readL();
    await page.goto('about:blank');
    return JSON.stringify({ cfg: { ...c, save: null }, guess, t0, r0, ...out, sum: summary(L), errors });
  }

  if (c.mode === 'hz') {
    // A pool rider replayed as the player (?demo, its own inputs) on a virtual clock, as stills.js does, stepped at each
    // rate in turn from a fresh save. Kept at fixed metres: the sim's state, the camera, and the page's counts.
    const res = {};
    for (const hz of c.hz) {
      await page.goto(c.base + '?platform=mock');
      await page.evaluate(() => { try { localStorage.clear(); } catch {} });
      await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier === 'auto' ? 'high' : c.tier}&autoride=1&m=${c.m}&demo=${c.demo}`, { timeout: 120000 });
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000 });
      await page.evaluate(() => {
        const vc = { t: performance.now(), q: [], timers: [], id: 1, frames: 0 };
        performance.now = () => vc.t;
        window.requestAnimationFrame = (cb) => { vc.q.push(cb); return vc.id++; };
        window.cancelAnimationFrame = () => {};
        window.setTimeout = (fn, ms, ...a) => { const id = vc.id++; vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} }); return id; };
        window.clearTimeout = (id) => { vc.timers = vc.timers.filter((x) => x.id !== id); };
        vc.step = (dt) => {
          vc.t += dt;
          vc.frames++;
          const due = vc.timers.filter((x) => x.at <= vc.t);
          if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
          for (const x of due) { try { x.fn(); } catch (e) { console.error(e); } }
          const q = vc.q;
          vc.q = [];
          for (const cb of q) cb(vc.t);
        };
        window.__vc = vc;
      });
      const rows = [];
      for (const z of c.zs) {
        const r = await page.evaluate(([z, hz]) => {
          const g = window.__gs;
          const vc = window.__vc;
          for (let i = 0; i < 60 * 600; i++) {
            const run = g.run;
            if (!run || g.phase !== 'run' || run.sim.s.z >= z) break;
            vc.step(1000 / hz);
          }
          const run = g.run;
          if (!run || g.phase !== 'run') return { z, end: g.phase };
          const s = run.sim.s;
          const cam = g.world.cam.camera;
          const pc = g.world.particles;
          const lay = (l) => (l && typeof l.n === 'number' ? l.n : null);
          const hud = document.querySelector('.gs-hud') || document.body;
          return {
            z,
            tick: run.sim.tick,
            simZ: +s.z.toFixed(4),
            x: +s.x.toFixed(4),
            speed: +s.speed.toFixed(4),
            score: run.sim.score ?? null,
            vclock: +(vc.t / 1000).toFixed(3),
            frames: vc.frames,
            cam: [cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(3)),
            fov: +cam.fov.toFixed(3),
            // (Frame-rate tells: live particles in each layer, the trail ribbons' eased length, the weather's gust.)
            particles: pc ? [lay(pc.powder), lay(pc.glow)] : null,
            ribbonK: g.world.trailForms && typeof g.world.trailForms.ribbonK === 'number' ? +g.world.trailForms.ribbonK.toFixed(4) : null,
            hud: (hud.innerText || '').replace(/\s+/g, ' ').slice(0, 240),
          };
        }, [z, hz]);
        rows.push(r);
        if (r.end) break;
      }
      // On to the line (with toLine): the clock it shows and the sim's at the finish.
      const fin = !c.toLine ? null : await page.evaluate((hz) => {
        const g = window.__gs;
        const vc = window.__vc;
        for (let i = 0; i < 60 * 900 && g.phase === 'run'; i++) vc.step(1000 / hz);
        const run = g.run;
        return { phase: g.phase, tick: run ? run.sim.tick : null, z: run ? +run.sim.s.z.toFixed(3) : null, score: run ? run.sim.score ?? null : null, vclock: +(vc.t / 1000).toFixed(3) };
      }, hz);
      res[hz] = { rows, fin };
    }
    await page.goto('about:blank');
    return JSON.stringify({ cfg: c, res, errors });
  }
  if (c.mode === 'hzreal') {
    // Real time at a set rate: a browser without vsync or a frame-rate limit (.playwright/cli-headless-unvsync.config.json)
    // runs rAF as fast as it can, and a shim put in before the game's script hands the frames on at `?hzr=` Hz on the real
    // clock, so the page's timeline, its animations and timers all run as on a screen of that rate. The pilot rides
    // `seconds`; kept: the rate achieved, the sim's ticks a second, the HUD's DOM changes a second, draws a second.
    const shim = () => {
      const hz = Number(new URLSearchParams(location.search).get('hzr')) || 0;
      if (!hz) return;
      const raf = window.requestAnimationFrame.bind(window);
      const q = [];
      let next = 0;
      window.__hzr = { hz, frames: 0, t0: 0 };
      const pump = (t) => {
        if (!next) next = t;
        if (t >= next - 0.25 && q.length) {
          const cbs = q.splice(0, q.length);
          window.__hzr.frames++;
          for (const cb of cbs) cb(t);
          next = Math.max(next + 1000 / hz, t - 1000 / hz);
        }
        raf(pump);
      };
      raf(pump);
      window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
      window.cancelAnimationFrame = () => {};
    };
    const res = {};
    for (const hz of c.hz) {
      await page.goto(c.base + '?platform=mock');
      await page.evaluate(() => { try { localStorage.clear(); } catch {} });
      await page.addInitScript(shim);
      await page.addInitScript(ledger);
      await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier === 'auto' ? 'medium' : c.tier}&hzr=${hz}`, { timeout: 120000 });
      await phase('title');
      await page.waitForTimeout(1500);
      await page.evaluate(() => { window.__L.pilot = true; window.__L.pops = true; });
      await page.locator('[data-fk="ride"]').first().click();
      await phase('run', 60000);
      await page.waitForTimeout(3000);
      const a = await page.evaluate(() => {
        window.__mut = 0;
        const hud = document.getElementById('app');
        new MutationObserver((l) => (window.__mut += l.length)).observe(hud, { subtree: true, childList: true, characterData: true, attributes: true });
        return { t: performance.now(), f: window.__hzr ? window.__hzr.frames : 0, tick: window.__gs.run.sim.tick, i: window.__L.dts.length };
      });
      await page.waitForTimeout(c.seconds * 1000);
      const b = await page.evaluate((i0) => {
        const L = window.__L;
        const d = L.dts.slice(i0);
        const dc = L.dc.slice(i0);
        // (The app clamps a frame's dt at 100 ms: time in frames past that is never fed to the sim.)
        const clamped = d.reduce((x, y) => x + Math.max(0, y - 100), 0);
        return { t: performance.now(), f: window.__hzr ? window.__hzr.frames : 0, tick: window.__gs.run ? window.__gs.run.sim.tick : -1, mut: window.__mut, n: d.length, draws: dc.reduce((x, y) => x + y, 0), over21: d.filter((x) => x > 21).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, max: Math.max(...d), clampedMs: Math.round(clamped), sum: Math.round(d.reduce((x, y) => x + y, 0)), p50: [...d].sort((x, y) => x - y)[d.length >> 1], phase: window.__gs.phase };
      }, a.i);
      const s2 = (b.t - a.t) / 1000;
      res[hz] = { over50: b.over50, over100: b.over100, max: b.max, clampedMs: b.clampedMs, framesSumMs: b.sum, seconds: +s2.toFixed(2), fps: +(b.n / s2).toFixed(1), shimFrames: +((b.f - a.f) / s2).toFixed(1), ticksPerS: +((b.tick - a.tick) / s2).toFixed(2), hudChangesPerS: +(b.mut / s2).toFixed(1), drawsPerS: Math.round(b.draws / s2), drawsPerFrame: +(b.draws / Math.max(1, b.n)).toFixed(1), p50: b.p50, over21: b.over21, phase: b.phase };
      // (A fresh page for the next rate: the init scripts stay with the page, so it is closed and reopened.)
      const ctx = page.context();
      if (hz === c.hz[c.hz.length - 1]) break;
      const np = await ctx.newPage();
      np.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
      np.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
      });
      await page.close();
      page = np;
    }
    return JSON.stringify({ cfg: c, res, errors });
  }
  return JSON.stringify({ error: 'unknown mode ' + c.mode });
}
