// Round 11, the smooth3 lane: a Run Again's first frames, one by one. A run on the safe line, carried to its line, the
// results for `look` ms, then Run Again; from the frame before the press to `frames` frames after, each frame's: the
// phase, whether the start chain owed a frame, the director's input (the rider's z, the poses it was given, the field's
// ready tracks) and its rival, the HUD model's clock, place and pill, whether the world drew, the lens's place, the
// results card's state (open, leaving, hidden) and the pill as the page shows it. `runs` Run Agains in a row.
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4922/r11-smooth3/', q: '&tier=high&m=0' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth3-again.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4922/r11-smooth3/', q: '&tier=high&m=0', ride: 6, look: 4000, frames: 45, runs: 2 },
    (await page.evaluate(() => window.__cfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  const sleep = (ms) => page.waitForTimeout(ms);
  await page.goto(c.base + '?platform=mock&debug' + c.q, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 200 });
  await sleep(2500);
  // The hooks: each wrapped call writes into the frame's record.
  await page.evaluate(() => {
    const g = window.__gs;
    const L = (window.__ag = { on: false, rows: [], cur: null });
    const row = () => L.cur || (L.cur = {});
    const d = g.director;
    const step = d.step.bind(d);
    d.step = (f) => {
      const out = step(f);
      if (L.on) {
        const r = row();
        let ready = 0;
        for (const t of f.tracks) if (t.ready) ready++;
        const rv = out.rival;
        const rp = rv ? f.poses.get(rv.id) : null;
        const rt = rv ? f.tracks.find((t) => t.entry.id === rv.id) : null;
        r.dir = { tick: f.sim.tick, riderZ: +(f.riderZ ?? NaN).toFixed(1), simZ: +f.sim.s.z.toFixed(1), tracks: f.tracks.length, ready, poses: f.poses.size, rival: rv ? { id: rv.id, name: rt ? rt.entry.name : '?', gap: rv.gap, raw: +rv.raw.toFixed(1), poseZ: rp ? +rp.z.toFixed(1) : null } : null };
      }
      return out;
    };
    const ui = g.ui;
    const upd = ui.updateHud.bind(ui);
    ui.updateHud = (m) => {
      if (L.on) {
        const r = row();
        r.hud = { clock: +m.clock.toFixed(3), dist: +m.distance.toFixed(1), place: m.place ? m.place.rank + '/' + m.place.of : null, next: m.nextGhost ? m.nextGhost.name + ' ' + m.nextGhost.gap : null };
      }
      return upd(m);
    };
    const show = ui.showHud.bind(ui);
    ui.showHud = (n) => {
      if (L.on) row().showHud = n;
      return show(n);
    };
    const w = g.world;
    const wf = w.frame.bind(w);
    w.frame = (o) => {
      const res = wf(o);
      if (L.on) {
        const p = w.cam.camera.position;
        row().drew = { mode: o.mode, cam: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], gapNow: w.cam.riderGapNow ?? null };
      }
      return res;
    };
    const t0 = { v: 0 };
    const log = (now) => {
      if (L.on) {
        const r = row();
        const res = document.querySelector('.gs-results');
        const pill = document.querySelector('.gs-next');
        r.t = Math.round(now - t0.v);
        r.phase = g.phase;
        r.chain = !!g.startNext;
        r.results = res ? (res.hidden ? 'hidden' : res.classList.contains('is-out') ? 'leaving' : 'open') : 'none';
        r.pill = pill ? (pill.className.replace(/gs-next|gs-pill|k-ghost/g, '').trim() + ' ' + pill.textContent.trim()).trim() : null;
        L.rows.push(r);
        L.cur = null;
      }
      requestAnimationFrame(log);
    };
    window.__agStart = () => {
      t0.v = performance.now();
      L.on = true;
      L.rows.length = 0;
      L.cur = null;
    };
    requestAnimationFrame(log);
  });
  const pilot = () =>
    page.evaluate(() => {
      const run = window.__gs.run;
      const sim = run.sim;
      const cc = sim.course;
      run.input = {
        sample: () => {
          const st = sim.s;
          if (!st.grounded) return { steer: 4, action: false };
          const look = st.z + 4 + st.speed * 0.35;
          const err = Math.atan2(cc.safeX(look) - st.x, look - st.z) - st.velHeading + (cc.safeX(st.z) - st.x) * 0.08;
          return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
        },
      };
    });
  const toLine = async () => {
    await page.evaluate(() => {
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
    await page.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 100 }).catch(() => errors.push('no results'));
    await page.evaluate(() => { window.__pinOn = false; });
  };
  await page.evaluate(() => window.__gs.ride());
  await page.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000, polling: 100 });
  const out = [];
  for (let k = 0; k < c.runs; k++) {
    await pilot();
    await sleep(c.ride * 1000);
    await toLine();
    await sleep(c.look);
    await page.evaluate(() => window.__agStart());
    await sleep(40);
    await page.evaluate(() => window.__gs.runAgain());
    await page.waitForFunction((n) => window.__ag.rows.length >= n, c.frames, { timeout: 30000, polling: 200 }).catch(() => errors.push('few frames'));
    out.push(await page.evaluate(() => {
      window.__ag.on = false;
      return window.__ag.rows.slice();
    }));
  }
  return JSON.stringify({ cfg: c, runs: out, errors });
}
