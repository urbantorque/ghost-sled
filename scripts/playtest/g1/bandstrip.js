// Round 12, the g1 lane (critics n0 to n3, n8): r11-looks-strip.js's strips with three changes, for the blind pairs of G2's
// best-run band and its ribbon floor. (1) `best: { key, distance }`: the save's best on that mountain is made an
// unfinished one at `distance` (its time and splits taken out), so the run shows its best's band there (a line of 150 m
// or more: director.ts). (2) `pin`: the sled is held on the safe line at that speed before every tick (sim.step
// wrapped), so both builds reach each metre at the same tick and the strips are the same moment of the same ride; no
// pilot. (3) `reached: true`: the page made at its own guess, then stepped to Low as the controller steps it (g6.js),
// so its canvas has no antialias, as a reached Low's has not. Everything else is r11-looks-strip.js's: the mid-50 save,
// Math.random seeded before Ride, the virtual clock (a 60 Hz run's last 150 ticks before each strip), the scale pinned.
//   playwright-cli -s=<s> eval "window.__lkCfg = { base, out, tier: 'high', m: 0, scale: 0.6, best: { key: 'pinecrest', distance: 1000 }, pin: 30, strips: [{ z: 700, n: 3, every: 12 }] }"
//   playwright-cli -s=<s> --raw run-code --filename=scripts/playtest/g1/bandstrip.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4937/', out: '', tier: 'high', m: 0, scale: 1, seed: 436, look: 2000, saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json', strips: [] },
    (await page.evaluate(() => window.__lkCfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  // The save: r11-matrix.js's way (the fixture fetched through a route, into the origin's storage).
  await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  await page.route('**/__r11-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
  const save = await page.evaluate(() => fetch('./__r11-save.json').then((x) => x.text()));
  await page.unroute('**/__r11-save.json');
  const edited = (() => {
    if (!c.best) return save;
    const d = JSON.parse(save);
    const b = d.best && d.best[c.best.key];
    if (!b) throw new Error('no best on ' + c.best.key);
    b.distance = c.best.distance;
    delete b.time;
    delete b.splits;
    return JSON.stringify(d);
  })();
  await page.evaluate((s) => localStorage.setItem('ghostsled.save.v1', s), edited);
  await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&m=${c.m}&mood=0&event=0${c.q || ''}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]') && window.__gs.world && !window.__gs.world.warming, null, { timeout: 120000, polling: 100 });
  await page.waitForTimeout(c.look);
  const scales = [1, 0.85, 0.72, 0.6];
  const idx = scales.indexOf(c.scale);
  if (idx < 0) throw new Error('no such scale: ' + c.scale);
  if (c.reached) await page.evaluate(() => window.__gs.tiers.force('low', window.__gs.tiers.tier));
  if (c.reached) await page.waitForFunction(() => window.__gs.world && !window.__gs.world.warming, null, { timeout: 120000, polling: 100 });
  const pinned = await page.evaluate((i) => {
    const s = window.__gs.scaler;
    s.frame = () => {};
    s.go(i);
    return window.__gs.world.renderScale;
  }, idx);
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  await page.evaluate(() => {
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
    window.__lkvc = vc;
  });
  // (The App's loop asked for its next frame before the clock was swapped: that frame comes in real time, once, and
  // asks for the one after on the virtual clock. Until then a step has nothing to run.)
  // (Polled from here: the page's own timers and frames are the virtual clock's now.)
  for (let i = 0; i < 200 && !(await page.evaluate(() => window.__lkvc.q.length > 0)); i++) await page.waitForTimeout(50);
  const start = await page.evaluate(([seed, pinSpeed]) => {
    const vc = window.__lkvc;
    // The safe-line pilot (r11-matrix.js's, perf.js's): the same input from the same state, a small pop every 4 s.
    const install = (run) => {
      const sim = run.sim;
      const cc = sim.course;
      run.input = {
        sample: () => {
          const s = sim.s;
          if (!s.grounded) return { steer: 4, action: false };
          const look = s.z + 4 + s.speed * 0.35;
          const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08;
          const pop = sim.tick > 240 && sim.tick % 240 < 18;
          return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: pop };
        },
      };
    };
    // Math.random seeded as r11-looks-time.sh's Ride seeds it, then Ride, and one 60 Hz frame at a time until the run
    // is there, the pilot put on it at once.
    let s = seed;
    Math.random = function () {
      s = (s + 1831565813) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const g = window.__gs;
    g.ride();
    // (Ride goes on the next frame when nothing is missing; a Ride that waits for a load would draw its seed later.)
    if (!g.startNext) return { error: 'Ride waited for a load' };
    let n = 0;
    while (!(g.phase === 'run' && g.run) && n++ < 600) vc.step(1000 / 60);
    if (!g.run) return { error: 'no run after ' + n + ' frames' };
    if (pinSpeed > 0) {
      const sim = g.run.sim;
      const cc = sim.course;
      const step = sim.step.bind(sim);
      sim.step = (inp) => {
        const q = sim.s;
        if (!q.crashed) {
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * pinSpeed) / 2;
          q.vz = pinSpeed;
          q.vy = 0;
          q.speed = pinSpeed;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        return step(inp);
      };
    } else install(g.run);
    window.__lkNow = () => {
      const r = window.__gs.run;
      if (!r || window.__gs.phase !== 'run') return null;
      return { tick: r.sim.tick, z: r.sim.s.z, v: Math.max(5, r.sim.s.speed) };
    };
    // Steps until z (or a tick) is reached; fast while it is more than 150 ticks off, one tick a frame after.
    window.__lkTo = (want, max) => {
      for (let i = 0; i < max; i++) {
        const st = window.__lkNow();
        if (!st) return { gone: true };
        if (want.tick != null ? st.tick >= want.tick : st.z >= want.z) return st;
        const near = want.tick != null ? want.tick - st.tick <= 150 : (want.z - st.z) / st.v <= 2.5;
        vc.step(near ? 1000 / 60 : 100);
      }
      return { more: true };
    };
    const key = g.mountain && g.mountain.id;
    const best = g.save && g.save.data && g.save.data.best ? g.save.data.best[key] : null;
    return { frames: n, tick: g.run.sim.tick, seed: g.chaos ? g.chaos.seed : null, plays: g.run.sim.plays.map((p) => p.variantKey).join(' '), tier: g.tiers.tier, antialias: g.world.renderer.getContext().getContextAttributes().antialias, best: best ? { distance: Math.round(best.distance), time: best.time ?? null } : null };
  }, [c.seed, c.pin || 0]);
  const shots = [];
  let k = 0;
  for (const st of c.strips) {
    const pre = k === 0 ? '' : 'bcdefgh'[k - 1];
    k++;
    let at = null;
    for (let guard = 0; guard < 200; guard++) {
      at = await page.evaluate((w) => window.__lkTo(w, 240), { z: st.z });
      if (!at.more) break;
    }
    if (!at || at.gone) {
      errors.push('run ended before z ' + st.z);
      break;
    }
    const t0 = at.tick;
    for (let j = 0; j < st.n; j++) {
      if (j > 0) at = await page.evaluate((w) => window.__lkTo(w, 400), { tick: t0 + j * st.every });
      if (!at || at.gone) break;
      const name = `${c.out}${pre}${j + 1}.png`;
      await page.screenshot({ path: name });
      shots.push({ file: name, ...(await page.evaluate(() => { const g = window.__gs; const r = g.run; return { tick: r.sim.tick, z: +r.sim.s.z.toFixed(1), x: +r.sim.s.x.toFixed(2), speed: +r.sim.s.speed.toFixed(1), scale: g.world.renderScale, crashed: !!r.sim.s.crashed }; })) });
    }
  }
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ cfg: { tier: c.tier, m: c.m, scale: c.scale, best: c.best || null, pin: c.pin || 0, reached: !!c.reached }, pinned, start, shots, errors });
}
