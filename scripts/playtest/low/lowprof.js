// Round 10, the low lane: where a Low frame at 6x goes. systime.js's per-system timing (every world system's update,
// the renderer's draw, the frame callback) on a very first run with perf.js's safe-line pilot, plus:
//   - the frame intervals (the page's own rAF timestamps): median, p95, how many frames took one, two, three vsyncs;
//   - each frame whose callback ran long, with the systems that took its time;
//   - with `draws`, every draw three makes, timed and put down to what it draws (object name or its parent's, the
//     material), so the renderer's share splits by thing drawn; the scene graph's matrix walk timed apart;
//   - the callbacks outside the frame (timers, intervals, idle callbacks), timed by kind, the longest kept.
//   playwright-cli -s=r10-low eval "window.__lpCfg = { base: 'http://127.0.0.1:4981/', m: 6, draws: true }"
//   playwright-cli -s=r10-low --raw run-code --filename=scripts/playtest/low/lowprof.js
async (page) => {
  const cfg = { m: 0, tier: 'low', throttle: 6, warm: 8, seconds: 25, query: '', draws: false, longMs: 40, ...((await page.evaluate(() => window.__lpCfg).catch(() => null)) || {}) };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.goto(cfg.base + '?platform=mock');
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  // Callbacks outside the frame, timed by kind (installed before the game's own script).
  await page.addInitScript(() => {
    const T = (window.__lpT = { on: false, kinds: {}, top: [], byLabel: {} });
    const where = () => {
      const s = String(new Error().stack || '').split('\n').slice(3, 6).map((l) => l.trim().replace(/^at /, '')).join(' < ');
      return s.slice(0, 220);
    };
    const timed = (kind, fn, label) =>
      function (...a) {
        if (!T.on) return fn.apply(this, a);
        const t0 = performance.now();
        try {
          return fn.apply(this, a);
        } finally {
          const d = performance.now() - t0;
          const k = (T.kinds[kind] = T.kinds[kind] || { n: 0, ms: 0 });
          k.n++;
          k.ms += d;
          // (And by where it was asked for: its first frame of stack, the digest reads it back to a source line.)
          const lk = kind + ' ' + String(label).split(' < ')[0];
          const b = (T.byLabel[lk] = T.byLabel[lk] || { n: 0, ms: 0, max: 0 });
          b.n++;
          b.ms += d;
          b.max = Math.max(b.max, d);
          if (d > 4) {
            T.top.push({ kind, ms: +d.toFixed(1), label, t: Math.round(t0) });
            if (T.top.length > 400) T.top.sort((x, y) => y.ms - x.ms).length = 100;
          }
        }
      };
    const st = window.setTimeout;
    window.setTimeout = function (fn, ms, ...a) {
      return typeof fn === 'function' ? st.call(window, timed('timeout', fn, fn.name || ''), ms, ...a) : st.call(window, fn, ms, ...a);
    };
    const si = window.setInterval;
    window.setInterval = function (fn, ms, ...a) {
      return typeof fn === 'function' ? si.call(window, timed('interval', fn, where()), ms, ...a) : si.call(window, fn, ms, ...a);
    };
    const ric = window.requestIdleCallback;
    if (ric) window.requestIdleCallback = function (fn, o) {
      return ric.call(window, timed('idle', fn, where()), o);
    };
  });
  await page.goto(`${cfg.base}?platform=mock&debug&autoride=1&m=${cfg.m}&tier=${cfg.tier}${cfg.query}`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 120000 });
  await page.evaluate((cfg) => {
    const app = window.__gs;
    const w = app.world;
    const sim = app.run.sim;
    const c = sim.course;
    app.run.input = {
      sample: () => {
        const s = sim.s;
        if (!s.grounded) return { steer: 4, action: false };
        const look = s.z + 4 + s.speed * 0.35;
        const err = Math.atan2(c.safeX(look) - s.x, look - s.z) - s.velHeading + (c.safeX(s.z) - s.x) * 0.08;
        return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
      },
    };
    // (With `reorder`, a draw-order trial in the page: the named far things drawn after the world's opaque draws, so the
    // depth test turns away what the ground hides before it is shaded. `dome` the sky (at the far plane already, xyww),
    // `massif` the far ranges (1.35 to 5 km, writing depth), `sea` Gullhaven's sea plane.)
    if (cfg.reorder) {
      const want = String(cfg.reorder).split(',');
      const sky = w.sky;
      const sea = () => w.gullhaven && w.gullhaven.seaMesh;
      if (want.includes('dome') && sky && sky.dome) sky.dome.renderOrder = 50;
      if (want.includes('massif') && sky && sky.massif && sky.massif.mesh) sky.massif.mesh.renderOrder = 49;
      if (want.includes('sea') && sea()) sea().renderOrder = 48;
    }
    // (With `ab`, the same trial switched on and off every 30 frames in the one page, and one GPU timer query round each
    // frame's scene draw: the GPU's clock, the machine's load and the stretch of run are the same for both, which two
    // pages minutes apart never are. ab.a and ab.b: the GPU and CPU milliseconds of the scene draw, each side.)
    const ab = cfg.ab ? { a: { n: 0, gpu: 0, cpu: 0, gn: 0 }, b: { n: 0, gpu: 0, cpu: 0, gn: 0 }, frame: 0, lost: 0 } : null;
    if (ab) {
      const want = String(cfg.ab).split(',');
      const sky = w.sky;
      const objs = [];
      if (want.includes('dome') && sky && sky.dome) objs.push([sky.dome, 50]);
      if (want.includes('massif') && sky && sky.massif && sky.massif.mesh) objs.push([sky.massif.mesh, 49]);
      if (want.includes('sea') && w.gullhaven && w.gullhaven.seaMesh) objs.push([w.gullhaven.seaMesh, 48]);
      if (want.includes('valley') && w.gablefall && w.gablefall.valleyMesh) objs.push([w.gablefall.valleyMesh, 47]);
      // (`midground`: the far flanks' shoulder mesh, drawn after the world's other opaque draws.)
      if (want.includes('midground') && w.midground && w.midground.shoulder) objs.push([w.midground.shoulder, 1]);
      const orig = objs.map(([o]) => o.renderOrder);
      const g = w.renderer.getContext();
      const tq = g.getExtension('EXT_disjoint_timer_query_webgl2');
      const pend = [];
      const pr = w.post.render;
      w.post.render = function () {
        if (!on) return pr.apply(this, arguments);
        const side = Math.floor(ab.frame++ / 30) % 2 ? 'b' : 'a';
        objs.forEach(([o, late], i) => (o.renderOrder = side === 'b' ? late : orig[i]));
        let q = null;
        if (tq) {
          q = g.createQuery();
          g.beginQuery(tq.TIME_ELAPSED_EXT, q);
        }
        const t0 = performance.now();
        try {
          return pr.apply(this, arguments);
        } finally {
          ab[side].cpu += performance.now() - t0;
          ab[side].n++;
          if (q) {
            g.endQuery(tq.TIME_ELAPSED_EXT);
            pend.push({ q, side });
          }
          const disjoint = tq ? g.getParameter(tq.GPU_DISJOINT_EXT) : false;
          while (pend.length && g.getQueryParameter(pend[0].q, g.QUERY_RESULT_AVAILABLE)) {
            const p = pend.shift();
            const ns = g.getQueryParameter(p.q, g.QUERY_RESULT);
            g.deleteQuery(p.q);
            if (disjoint) {
              ab.lost++;
              continue;
            }
            ab[p.side].gpu += ns / 1e6;
            ab[p.side].gn++;
          }
        }
      };
      window.__lpAb = ab;
    }
    const acc = new Map();
    let on = false;
    const wrap = (label, o, k) => {
      if (!o || typeof o[k] !== 'function') return;
      const f = o[k];
      o[k] = function (...a) {
        if (!on) return f.apply(this, a);
        const t0 = performance.now();
        try {
          return f.apply(this, a);
        } finally {
          acc.set(label, (acc.get(label) ?? 0) + performance.now() - t0);
        }
      };
    };
    const names = ['terrain', 'midground', 'far', 'props', 'setPieces', 'overlooks', 'spirit', 'marquee', 'lantern', 'rails', 'sky', 'rider', 'particles', 'weather', 'trail', 'ghosts', 'chaos', 'landing', 'life', 'speedPosts', 'sloughs', 'moments', 'lakeMirror', 'cam', 'treeLife', 'verbs', 'legends', 'climax', 'stages', 'breaks', 'poster'];
    for (const n of names) wrap(n, w[n], 'update');
    for (const n of ['oldrun', 'gullhaven', 'gablefall', 'row', 'charmGates', 'spiritFlow', 'nearForest', 'trailForms']) wrap(n, w[n], 'update');
    wrap('sky.follow', w.sky, 'follow');
    wrap('weather.follow', w.weather, 'follow');
    wrap('journey', w, 'journey');
    wrap('updateChunks', w, 'updateChunks');
    wrap('labels', w.ghosts, 'drawLabels');
    wrap('post.render', w.post, 'render');
    wrap('renderer.render', w.renderer, 'render');
    wrap('scene.updateMatrixWorld', w.scene, 'updateMatrixWorld');
    wrap('world.frame', w, 'frame');
    wrap('app.frameRun', app, 'frameRun');
    wrap('hud', app.ui, 'updateHud');
    wrap('advance', app.loop ?? app.run, 'advance');
    // WebGL's slow calls, timed per frame (a long frame keeps them): compiles and links and the waits on them, texture
    // and buffer uploads.
    const gl = { compile: 0, link: 0, query: 0, tex: 0, buf: 0, texN: 0, bufN: 0 };
    const glAll = { compile: 0, link: 0, query: 0, tex: 0, buf: 0, texN: 0, bufN: 0 };
    for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype]) {
      if (!P) continue;
      const time = (name, cat, n) => {
        const f = P[name];
        if (typeof f !== 'function') return;
        P[name] = function () {
          if (!on) return f.apply(this, arguments);
          const t0 = performance.now();
          try {
            return f.apply(this, arguments);
          } finally {
            const d = performance.now() - t0;
            gl[cat] += d;
            glAll[cat] += d;
            if (n) {
              gl[n]++;
              glAll[n]++;
            }
          }
        };
      };
      time('compileShader', 'compile');
      time('linkProgram', 'link');
      time('getProgramParameter', 'query');
      time('getShaderParameter', 'query');
      time('getProgramInfoLog', 'query');
      time('getShaderInfoLog', 'query');
      for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'generateMipmap']) time(n, 'tex', 'texN');
      for (const n of ['bufferData', 'bufferSubData']) time(n, 'buf', 'bufN');
    }
    // The frame callback, with the systems that took a long one's time.
    const longs = [];
    const f0 = app.frame;
    app.frame = function (...a) {
      if (!on) return f0.apply(this, a);
      const before = new Map(acc);
      // (What the ghost layer made this frame: words rasterised into the labels' atlas, and bodies given their form.)
      const gh = w.ghosts;
      const ras0 = gh && gh.batch ? gh.batch.rasters : 0;
      const bod0 = gh && gh.items ? gh.items.filter((it) => it.body).length : 0;
      for (const k in gl) gl[k] = 0;
      const t0 = performance.now();
      try {
        return f0.apply(this, a);
      } finally {
        const d = performance.now() - t0;
        acc.set('app.frame', (acc.get('app.frame') ?? 0) + d);
        if (d > cfg.longMs && longs.length < 300) {
          const parts = [];
          for (const [k, v] of acc) {
            const x = v - (before.get(k) ?? 0);
            if (x > 1 && k !== 'app.frame' && k !== 'world.frame' && k !== 'app.frameRun') parts.push([k, +x.toFixed(1)]);
          }
          parts.sort((p, q) => q[1] - p[1]);
          const g = {};
          for (const k in gl) if (gl[k] > 0.5) g[k] = +gl[k].toFixed(1);
          longs.push({ t: Math.round(t0), ms: +d.toFixed(1), z: Math.round(sim.s.z), parts: parts.slice(0, 6), gl: g, rasters: gh && gh.batch ? gh.batch.rasters - ras0 : 0, bodies: gh && gh.items ? gh.items.filter((it) => it.body).length - bod0 : 0 });
        }
      }
    };
    // Every draw, timed and named.
    const draws = new Map();
    let nDraws = 0;
    if (cfg.draws) {
      const r = w.renderer;
      const rbd = r.renderBufferDirect;
      // Which world system each object belongs to: the world's own fields that are, or hold, an Object3D (its root,
      // group, mesh, points), found from the drawn object up through its parents.
      const sysOf = new Map();
      const mark = (o, k) => {
        if (o && o.isObject3D && !sysOf.has(o)) sysOf.set(o, k);
      };
      for (const [k, v] of Object.entries(w)) {
        if (!v || typeof v !== 'object') continue;
        mark(v, k);
        for (const f of ['root', 'group', 'mesh', 'points', 'object', 'line', 'body', 'meshes', 'items']) {
          const x = v[f];
          if (Array.isArray(x)) for (const y of x) mark(y && (y.isObject3D ? y : y.mesh), k);
          else mark(x, k);
        }
      }
      if (w.ghosts) for (const f of ['wisp', 'shadow', 'aura', 'sleds']) mark(w.ghosts[f], 'ghosts.' + f);
      window.__lpSysOf = sysOf;
      const keyOf = (o, m) => {
        let sys = '';
        for (let p = o; p && !sys; p = p.parent) sys = sysOf.get(p) || (p.name && p !== o ? p.name : '');
        const u = m.uniforms ? Object.keys(m.uniforms).length : 0;
        return `${sys || '?'}/${o.name || o.type}|${m.name || m.type}${u ? `[${u}u]` : ''}${m.transparent ? ' t' : ''}`;
      };
      // (With `gpu`, each draw also inside a GPU timer query (EXT_disjoint_timer_query_webgl2), read back a few frames
      // later: the GPU's own time by thing drawn. Meaningful at 1x, where the CPU throttle does not stretch the frame.)
      const g = r.getContext();
      const tq = cfg.gpu ? g.getExtension('EXT_disjoint_timer_query_webgl2') : null;
      const pending = [];
      const gpuDraws = new Map();
      let gpuFrames = 0;
      let gpuLost = 0;
      if (tq) {
        window.__lpGpu = { gpuDraws, pending, stats: () => ({ gpuFrames, gpuLost }) };
        const poll = () => {
          if (on) gpuFrames++;
          const disjoint = g.getParameter(tq.GPU_DISJOINT_EXT);
          while (pending.length && g.getQueryParameter(pending[0].q, g.QUERY_RESULT_AVAILABLE)) {
            const p = pending.shift();
            const ns = g.getQueryParameter(p.q, g.QUERY_RESULT);
            g.deleteQuery(p.q);
            if (disjoint) {
              gpuLost++;
              continue;
            }
            const e = gpuDraws.get(p.k) || { n: 0, ms: 0 };
            e.n++;
            e.ms += ns / 1e6;
            gpuDraws.set(p.k, e);
          }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      }
      r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        if (!on) return rbd.apply(this, arguments);
        let q = null;
        if (tq && pending.length < 4000) {
          q = g.createQuery();
          g.beginQuery(tq.TIME_ELAPSED_EXT, q);
        }
        const t0 = performance.now();
        try {
          return rbd.apply(this, arguments);
        } finally {
          if (q) {
            g.endQuery(tq.TIME_ELAPSED_EXT);
            pending.push({ q, k: keyOf(object, material) });
          }
          const d = performance.now() - t0;
          const k = keyOf(object, material);
          const e = draws.get(k) || { n: 0, ms: 0, tris: 0 };
          e.n++;
          e.ms += d;
          const ix = geometry.index;
          e.tris += Math.round((ix ? ix.count : geometry.attributes.position ? geometry.attributes.position.count : 0) / 3) * (object.isInstancedMesh ? object.count : 1);
          draws.set(k, e);
          nDraws++;
        }
      };
    }
    // The resolution scaler's steps (round 10, the smooth lane): when, to what, and how long the step itself took.
    const scales = [];
    const srs = w.setRenderScale;
    if (typeof srs === 'function') {
      w.setRenderScale = function (k) {
        const t0 = performance.now();
        try {
          return srs.apply(this, arguments);
        } finally {
          // (Every step from the run's start, timed or not: the scaler acts in the warm-up too.)
          scales.push({ t: Math.round(t0), k, ms: +(performance.now() - t0).toFixed(1), z: Math.round(sim.s.z), timed: on, work: app.tiers ? +(+app.tiers.lastWork).toFixed(1) : null });
        }
      };
    }
    const stamps = [];
    const raf = window.requestAnimationFrame.bind(window);
    const tick = (t) => {
      if (on) stamps.push(t);
      raf(tick);
    };
    raf(tick);
    window.__lp = {
      start: () => {
        acc.clear();
        draws.clear();
        nDraws = 0;
        stamps.length = 0;
        longs.length = 0;
        on = true;
        window.__lpT.on = true;
      },
      read: () => {
        on = false;
        window.__lpT.on = false;
        // The scene graph at the end: every object, those visible, the drawables among them, and which systems hold
        // the most (three walks every visible object each frame to cull it).
        const census = { all: 0, visible: 0, drawable: 0, matrixAuto: 0, bySys: {} };
        try {
          w.scene.traverse((o) => {
            census.all++;
            if (o.matrixAutoUpdate) census.matrixAuto++;
          });
          w.scene.traverseVisible((o) => {
            census.visible++;
            if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
              census.drawable++;
              let p = o;
              let k = '';
              while (p && !k) {
                k = (window.__lpSysOf && window.__lpSysOf.get(p)) || '';
                p = p.parent;
              }
              census.bySys[k || '?'] = (census.bySys[k || '?'] || 0) + 1;
            }
          });
        } catch {}
        const G = window.__lpGpu;
        const gpu = G ? { draws: [...G.gpuDraws], ...G.stats(), pending: G.pending.length } : null;
        const AB = window.__lpAb;
        const abOut = AB ? Object.fromEntries(['a', 'b'].map((k) => [k, { frames: AB[k].n, gpu: +(AB[k].gpu / Math.max(1, AB[k].gn)).toFixed(3), cpu: +(AB[k].cpu / Math.max(1, AB[k].n)).toFixed(3) }])) : null;
        if (abOut) abOut.lost = AB.lost;
        return { ab: abOut, gpu, census, gl: glAll, stamps: [...stamps], acc: [...acc], draws: [...draws], nDraws, longs: [...longs], T: window.__lpT, scale: w.renderScale ?? null, scales: [...scales], dpr: w.renderer.getPixelRatio(), size: [innerWidth, innerHeight], tier: app.frameStats ? app.frameStats().tier : null, sampleRate: app.audio && app.audio.ctx ? app.audio.ctx.sampleRate : null };
      },
    };
  }, cfg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cfg.throttle });
  await page.waitForTimeout(cfg.warm * 1000);
  const z0 = await page.evaluate(() => Math.round(window.__gs.run.sim.s.z));
  // (With `cpu`, V8's sampling profiler over the same window: self time by function, read back to source files by the
  // digest through the build's hidden maps.)
  if (cfg.cpu) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: cfg.cpuUs || 250 });
    await cdp.send('Profiler.start');
  }
  await page.evaluate(() => window.__lp.start());
  await page.waitForTimeout(cfg.seconds * 1000);
  const r = await page.evaluate(() => window.__lp.read());
  let cpu = null;
  if (cfg.cpu) {
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map();
    const dts = profile.timeDeltas || [];
    let total = 0;
    for (let i = 0; i < profile.samples.length; i++) {
      const n = byId.get(profile.samples[i]);
      if (!n) continue;
      const f = n.callFrame;
      const k = `${f.functionName || '(anon)'}|${f.url ? f.url.split('/').pop() : ''}|${f.lineNumber}|${f.columnNumber}`;
      const d = (dts[i + 1] ?? dts[i] ?? 0) / 1000;
      self.set(k, (self.get(k) || 0) + d);
      total += d;
    }
    cpu = { totalMs: +total.toFixed(1), top: [...self].sort((a, b) => b[1] - a[1]).slice(0, 400).map(([k, ms]) => [k, +ms.toFixed(2)]) };
  }
  const z1 = await page.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? 0));
  const phase = await page.evaluate(() => window.__gs.phase);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const frames = Math.max(1, r.stamps.length - 1);
  const iv = [];
  for (let i = 1; i < r.stamps.length; i++) iv.push(r.stamps[i] - r.stamps[i - 1]);
  const s = [...iv].sort((a, b) => a - b);
  const q = (p) => (s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null);
  const vs = 1000 / 60;
  const hist = [0, 0, 0, 0, 0, 0];
  for (const d of iv) hist[Math.min(5, Math.max(0, Math.round(d / vs) - 1))]++;
  const span = (r.stamps[r.stamps.length - 1] - r.stamps[0]) / 1000;
  const rows = r.acc.sort((a, b) => b[1] - a[1]).map(([k, ms]) => [k, +(ms / frames).toFixed(2)]);
  const draws = r.draws.sort((a, b) => b[1].ms - a[1].ms).map(([k, e]) => [k, +(e.n / frames).toFixed(2), +(e.ms / frames).toFixed(3), Math.round(e.tris / Math.max(1, e.n))]);
  const kinds = Object.fromEntries(Object.entries(r.T.kinds).map(([k, v]) => [k, { perS: +(v.n / span).toFixed(1), msPerS: +(v.ms / span).toFixed(1) }]));
  const top = r.T.top.sort((a, b) => b.ms - a.ms).slice(0, 15);
  const byLabel = Object.entries(r.T.byLabel).sort((a, b) => b[1].ms - a[1].ms).slice(0, 12).map(([k, v]) => [k, +(v.ms / span).toFixed(2), v.n, +v.max.toFixed(1)]);
  // Each scaler step with the frames either side of it.
  const steps = (r.scales || []).map((x) => {
    const i = r.stamps.findIndex((t) => t >= x.t);
    return { ...x, around: i > 0 ? iv.slice(Math.max(0, i - 3), i + 3).map((d) => +d.toFixed(1)) : [] };
  });
  return JSON.stringify({ ab: r.ab, abTrial: cfg.ab || null, m: cfg.m, tier: cfg.tier, ranTier: r.tier, sampleRate: r.sampleRate, throttle: cfg.throttle, z0, z1, phase, scaleSteps: steps, fps: +(frames / span).toFixed(1), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1), hist, dpr: r.dpr, scale: r.scale, size: r.size, drawsPerFrame: +(r.nDraws / frames).toFixed(1), gpu: r.gpu ? { frames: r.gpu.gpuFrames, lost: r.gpu.gpuLost, pending: r.gpu.pending, msPerFrame: +(r.gpu.draws.reduce((a, d) => a + d[1].ms, 0) / Math.max(1, r.gpu.gpuFrames)).toFixed(3), draws: r.gpu.draws.sort((a, b) => b[1].ms - a[1].ms).slice(0, 40).map(([k, e]) => [k, +(e.n / Math.max(1, r.gpu.gpuFrames)).toFixed(2), +(e.ms / Math.max(1, r.gpu.gpuFrames)).toFixed(4)]) } : null, census: r.census, glPerFrame: Object.fromEntries(Object.entries(r.gl).map(([k, v]) => [k, +(v / frames).toFixed(3)])), rows, draws: draws.slice(0, 60), outside: kinds, outsideByLabel: byLabel, outsideTop: top, longs: r.longs.sort((a, b) => b.ms - a.ms).slice(0, 25), nLong: r.longs.length, cpu, frames, errors: errors.slice(0, 20) });
}
