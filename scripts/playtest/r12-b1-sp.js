// Round 12, the b1 lane (notes/r12-b1.md): a reward's strip and its cost. r11-course0-sp.js's capture (a pool rider
// replayed as the player, ?demo=N, on a virtual clock: 100 ms a frame while every shot left is more than 150 ticks off,
// then one tick a frame; the HUD's DOM hidden), with each frame's real script time, draws and programs kept near the
// shots, so each reward's trigger frame, its draws and its programs can be read against the second before it.
//   playwright-cli -s=r12-b1 eval "window.__b1Cfg = { base, out, m, demo, shots: [{ name, tick }], kinds: { lit: { tick } }, reduced: false }"
//   playwright-cli -s=r12-b1 --raw run-code --filename=scripts/playtest/r12-b1-sp.js
// `pin: { line: 0, v: 26, lead: 70 }` (no demo; `extra: '&lamps'`) rides the safe-line pilot and, once the run is going,
// carries the rider through the first lamplit line's lamps at `v` (the sim takes each lamp and lights the line itself),
// shooting `lineLit-1..5` around the fifth lamp. `reduced: true` asks for reduced motion (prefers-reduced-motion).
// (The critics' review.) `lights: true` keeps, each frame near a shot, the frame's local lights (lights.ts, the live module
// the app uses, imported from the dev server) and the set pieces' glows (MomentKit's count against its tier's cap): how
// many of the kept lights ride at the rider (the rewards' glows: within 2 m of its chest, a reward's reach) and how many
// are the world's. `lens: true` keeps the chase lens's distance from the rider each frame (m, on the snow's plane).
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4952/', out: '', tier: 'high', m: 0, demo: null, shots: [], kinds: {}, extra: '', reduced: false, pin: null, g0: false, cpu: 1, lights: false, lens: false }, (await page.evaluate(() => window.__b1Cfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.emulateMedia({ reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
  // (`cpu: 6`: the main thread slowed six times, as the frame-cost bar is set at Low; Chromium only.)
  let cdp = null;
  if (c.cpu > 1) {
    cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.cpu });
  }
  await page.goto(c.base);
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  const demo = c.demo == null ? '' : `&demo=${c.demo}`;
  await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&autoride=1&m=${c.m}${demo}${c.extra}${c.g0 ? '&g0' : ''}`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 180000 });
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  if (c.lights) await page.evaluate(async () => (window.__b1Lights = await import('/src/render/lights.ts')));
  await page.evaluate((opt) => {
    window.__b1Opt = opt;
    const realNow = performance.now.bind(performance);
    const vc = { t: performance.now(), q: [], timers: [], id: 1 };
    performance.now = () => vc.t;
    window.requestAnimationFrame = (cb) => {
      vc.q.push(cb);
      return vc.id++;
    };
    window.cancelAnimationFrame = () => {};
    window.setTimeout = (fn, ms, ...a) => {
      const id = vc.id++;
      vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} });
      return id;
    };
    window.clearTimeout = (id) => {
      vc.timers = vc.timers.filter((x) => x.id !== id);
    };
    vc.step = (dt) => {
      vc.t += dt;
      const due = vc.timers.filter((x) => x.at <= vc.t);
      if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
      for (const x of due) {
        try {
          x.fn();
        } catch (e) {
          console.error(e);
        }
      }
      const q = vc.q;
      vc.q = [];
      for (const cb of q) cb(vc.t);
    };
    window.__c0vc = vc;
    const gl = window.__gs.world && window.__gs.world.renderer;
    if (gl && gl.info) gl.info.autoReset = false;
    const now = () => {
      const g = window.__gs;
      const r = g.run;
      if (!r || (g.phase !== 'run' && g.phase !== 'finished')) return null;
      return { tick: r.sim.tick, z: r.sim.s.z, v: Math.max(5, r.sim.s.speed) };
    };
    // Each frame stepped one tick at a time: its tick, its real script time (ms), its draws and the programs linked so far.
    window.__b1Frames = [];
    window.__c0Step = (pending, n) => {
      for (let i = 0; i < n; i++) {
        const s = now();
        if (!s) return { hit: -2 };
        const hit = pending.findIndex((p) => (p.tick != null ? s.tick >= p.tick : s.z >= p.z));
        if (hit >= 0) return { hit, ...s };
        const near = pending.some((p) => (p.tick != null ? p.tick - s.tick <= 150 : (p.z - s.z) / s.v <= 2.5));
        if (gl && gl.info) gl.info.reset();
        const t0 = realNow();
        vc.step(near ? 1000 / 60 : 100);
        const ms = realNow() - t0;
        if (near) {
          const a = now();
          if (a) {
            const row = [a.tick, Math.round(ms * 100) / 100, gl && gl.info ? gl.info.render.calls : -1, gl && gl.info ? gl.info.programs.length : -1, vc.t];
            const g = window.__gs;
            const q = g.run.sim.s;
            if (window.__b1Opt.lights && window.__b1Lights) {
              const L = window.__b1Lights.localLights;
              let rider = 0;
              const radii = [];
              for (let k = 0; k < L.count; k++) {
                const x = L.pos[k * 4];
                const y = L.pos[k * 4 + 1];
                const z = L.pos[k * 4 + 2];
                const rad = L.pos[k * 4 + 3];
                radii.push(Math.round(rad * 10) / 10);
                if (rad >= 6.5 && Math.hypot(x - q.x, y - (q.y + 1.2), z + q.z) < 2) rider++;
              }
              const kit = g.world.marquee && g.world.marquee.kit;
              row.push({ kept: L.count, rider, world: L.count - rider, radii, glows: kit ? kit.nGlow : -1, cap: kit ? kit.glowCap : -1 });
            }
            if (window.__b1Opt.lens) {
              const cp = g.world.cam.pos;
              row.push({ lens: Math.round(Math.hypot(cp.x - q.x, cp.z + q.z) * 1000) / 1000, render: g.director.time ? g.director.time.render : null, feed: g.director.time ? g.director.time.feed : null });
            }
            window.__b1Frames.push(row);
          }
        }
      }
      return { hit: -1, ...(now() || {}) };
    };
    window.__c0Say = () => {
      const r = window.__gs.run;
      const sim = r.sim;
      const mo = sim.mo || {};
      return { tick: sim.tick, z: Math.round(sim.s.z * 10) / 10, speed: Math.round(sim.s.speed * 10) / 10, active: mo.active, n: mo.n, of: mo.of, mask: sim.stats.momentMask, calls: gl && gl.info ? gl.info.render.calls : null, programs: gl && gl.info ? gl.info.programs.length : null, feed: window.__gs.director.time ? window.__gs.director.time.feed : null, render: window.__gs.director.time ? window.__gs.director.time.render : null };
    };
  }, { lights: c.lights, lens: c.lens });
  const plays = await page.evaluate(() => window.__gs.run.sim.plays.map((p) => ({ key: p.key, verb: p.verb, style: p.style, variant: p.variantKey, z0: Math.round(p.z0), z1: Math.round(p.z1) })));
  let shotsIn = c.shots;
  const kinds = { ...c.kinds };
  if (c.pin) {
    // The rider carried through the first lamplit line at a steady pace: the fifth lamp's tick is known as it starts.
    const got = await page.evaluate((pin) => {
      const rr = window.__gs.run;
      const sim = rr.sim;
      const line = sim.mx && sim.mx.lines[pin.line];
      if (!line) return null;
      const lamps = line.lamps;
      const cc = sim.course;
      const z0 = lamps[0].z - pin.lead;
      const zEnd = lamps[lamps.length - 1].z + 6;
      const xAt = (z) => {
        if (z <= lamps[0].z) {
          const k = Math.max(0, Math.min(1, (z - z0) / pin.lead));
          return cc.safeX(z) + (lamps[0].x - cc.safeX(z)) * k * k * (3 - 2 * k);
        }
        for (let i = 1; i < lamps.length; i++) if (z <= lamps[i].z) return lamps[i - 1].x + ((lamps[i].x - lamps[i - 1].x) * (z - lamps[i - 1].z)) / (lamps[i].z - lamps[i - 1].z);
        return lamps[lamps.length - 1].x;
      };
      window.__pinOn = true;
      const pinStep = () => {
        const r = window.__gs.run;
        if (r && window.__pinOn && r.sim.s.z < zEnd) {
          const q = r.sim.s;
          q.x = xAt(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((xAt(q.z + 1) - xAt(q.z - 1)) * pin.v) / 2;
          q.vz = pin.v;
          q.vy = 0;
          q.speed = pin.v;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
        }
        requestAnimationFrame(pinStep);
      };
      pinStep();
      sim.s.z = z0;
      return { tick: sim.tick, at: Math.ceil(((lamps[lamps.length - 1].z - z0) / pin.v) * 60) + sim.tick, lamps: lamps.map((l) => [Math.round(l.x * 10) / 10, Math.round(l.z)]) };
    }, c.pin);
    if (!got) return JSON.stringify({ error: 'no lamplit line on this run', errors });
    kinds.lineLit = { tick: got.at, what: JSON.stringify(got.lamps) };
    shotsIn = [-6, 6, 18, 36, 60].map((o, k) => ({ name: `lineLit-${k + 1}`, tick: got.at + o }));
  }
  const pending = shotsIn.map((s) => ({ ...s }));
  const shots = [];
  let guard = 0;
  while (pending.length && guard++ < 400) {
    const st = await page.evaluate((p) => window.__c0Step(p, 240), pending.map((p) => ({ tick: p.tick, z: p.z })));
    if (st.hit === -2) break;
    if (st.hit < 0) continue;
    const s = pending.splice(st.hit, 1)[0];
    await page.screenshot({ path: `${c.out}${s.name}.png` });
    shots.push({ name: s.name, want: { tick: s.tick }, ...(await page.evaluate(() => window.__c0Say())) });
  }
  // Each reward's cost: its trigger frame, the worst frame of its second, its draws and programs, against the half second
  // before it.
  const frames = await page.evaluate(() => window.__b1Frames);
  const cost = {};
  for (const [k, v] of Object.entries(kinds)) {
    const T = v.tick;
    const pre = frames.filter((f) => f[0] >= T - 36 && f[0] < T);
    const post = frames.filter((f) => f[0] >= T && f[0] <= T + 60);
    const trig = frames.find((f) => f[0] >= T);
    const mean = (a, i) => (a.length ? Math.round((a.reduce((x, f) => x + f[i], 0) / a.length) * 100) / 100 : null);
    const max = (a, i) => (a.length ? Math.max(...a.map((f) => f[i])) : null);
    cost[k] = { tick: T, what: v.what, trigger: trig ? { tick: trig[0], ms: trig[1], calls: trig[2], programs: trig[3] } : null, pre: { n: pre.length, ms: mean(pre, 1), maxMs: max(pre, 1), calls: mean(pre, 2), maxCalls: max(pre, 2), programs: max(pre, 3) }, post: { n: post.length, ms: mean(post, 1), maxMs: max(post, 1), calls: mean(post, 2), maxCalls: max(post, 2), programs: max(post, 3) } };
  }
  // (`g0`: G0's per-pass probe, each of its frames matched to the tick stepped at its start; the GPU's milliseconds in
  // all, in the scene and in the bloom, before and after each reward.)
  if (c.g0) {
    const g0 = await page.evaluate(() => (window.__gs.world.g0 ? window.__gs.world.g0.frames.map((r) => [r.at, r.total, r.ms.scene || 0, r.ms.bloom || 0]) : []));
    const tickAt = (at) => {
      let best = null;
      for (const f of frames) if (Math.abs(f[4] - at) < 9 && (!best || Math.abs(f[4] - at) < Math.abs(best[4] - at))) best = f;
      return best ? best[0] : null;
    };
    const rows = g0.map((r) => [tickAt(r[0]), r[1], r[2], r[3]]).filter((r) => r[0] !== null);
    const med = (a) => (a.length ? Math.round([...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] * 1000) / 1000 : null);
    for (const [k, v] of Object.entries(kinds)) {
      const T = v.tick;
      const pre = rows.filter((r) => r[0] >= T - 36 && r[0] < T);
      const post = rows.filter((r) => r[0] >= T && r[0] <= T + 60);
      cost[k].gpu = { pre: { n: pre.length, total: med(pre.map((r) => r[1])), scene: med(pre.map((r) => r[2])), bloom: med(pre.map((r) => r[3])) }, post: { n: post.length, total: med(post.map((r) => r[1])), scene: med(post.map((r) => r[2])), bloom: med(post.map((r) => r[3])) } };
    }
  }
  // (`lights`: by each reward, the second before it and the second after: the world's kept lights (fewest), the rider's
  // (most), and the set pieces' glows (most, and the frames at the cap). `lens`: the lens's distance, before and through.)
  const ext = (f, key) => f.find((x) => x && typeof x === 'object' && !Array.isArray(x) && key in x);
  if (c.lights || c.lens) {
    for (const [k, v] of Object.entries(kinds)) {
      const T = v.tick;
      const pre = frames.filter((f) => f[0] >= T - 60 && f[0] < T);
      const post = frames.filter((f) => f[0] >= T && f[0] <= T + 60);
      const sum = (a) => {
        const li = a.map((f) => ext(f, 'kept')).filter(Boolean);
        const le = a.map((f) => ext(f, 'lens')).filter(Boolean);
        return {
          n: a.length,
          ...(li.length ? { worldMin: Math.min(...li.map((x) => x.world)), riderMax: Math.max(...li.map((x) => x.rider)), keptMax: Math.max(...li.map((x) => x.kept)), glowsMax: Math.max(...li.map((x) => x.glows)), atCap: li.filter((x) => x.glows >= x.cap).length, cap: li[0].cap } : {}),
          ...(le.length ? { lensMin: Math.min(...le.map((x) => x.lens)), lensMax: Math.max(...le.map((x) => x.lens)), renderMin: Math.min(...le.map((x) => x.render)), feedMin: Math.min(...le.map((x) => x.feed)) } : {}),
        };
      };
      cost[k] = { ...(cost[k] || {}), lightsPre: sum(pre), lightsPost: sum(post) };
    }
    // (The whole window, frame by frame, for the strips' own reading.)
    cost.trace = frames.filter((f) => f.length > 5).map((f) => [f[0], ...f.slice(5).map((x) => ('kept' in x ? [x.kept, x.rider, x.glows] : [x.lens, x.render, x.feed]))]);
  }
  if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  // (The slow frames, over 30 ms of script: their tick, ms, draws and programs.)
  const slow = frames.filter((f) => f[1] > 30).map((f) => f.slice(0, 4));
  return JSON.stringify({ slow, m: c.m, demo: c.demo, reduced: c.reduced, plays, cost, shots, missed: pending.map((p) => p.name), errors });
}
