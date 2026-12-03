// Round 11, the smooth4 lane: what the HUD shows on a run's first frames, frame by frame, for Ride from the title and
// then Run Again from the results. Each frame (read after the game's own frame callback, so as the frame is painted):
// the phase, whether the start chain still owes a frame, whether the HUD was brought up in it (ui.showHud), whether the
// world drew, the HUD as the page shows it (hidden or not, its entrance class, its text) and the HUD model the frame
// wrote (updateHud's clock, distance and place).
//   cfg: { base, q: '&debug&tier=high&m=0', saveFile, ride: 5, look: 3000, frames: 14, runs: 2 }
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4923/r11-smooth4-a/', q: '&debug&tier=high&m=0', saveFile: null, ride: 5, look: 3000, frames: 14, runs: 2 }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const p = await page.context().newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  await p.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { try { localStorage.clear(); } catch {} });
  if (c.saveFile) {
    await p.route('**/__r11-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await p.evaluate(() => fetch('./__r11-save.json').then((x) => x.text()));
    await p.unroute('**/__r11-save.json');
    await p.evaluate((s) => localStorage.setItem('ghostsled.save.v1', s), save);
  }
  await p.goto(c.base + '?platform=mock' + c.q, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 200 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => {
    const g = window.__gs;
    const L = (window.__hf = { on: false, rows: [], cur: null });
    const row = () => L.cur || (L.cur = {});
    const ui = g.ui;
    const upd = ui.updateHud.bind(ui);
    ui.updateHud = (m) => {
      if (L.on) row().model = { clock: +m.clock.toFixed(2), dist: +m.distance.toFixed(1), place: m.place ? m.place.rank + '/' + m.place.of : null };
      return upd(m);
    };
    const show = ui.showHud.bind(ui);
    ui.showHud = (n) => {
      if (L.on) row().showHud = n === undefined ? 'revive' : n;
      return show(n);
    };
    const w = g.world;
    const wf = w.frame.bind(w);
    w.frame = (o) => {
      if (L.on) row().drew = o.mode;
      return wf(o);
    };
    const t0 = { v: 0 };
    const log = (now) => {
      if (L.on) {
        const r = row();
        const el = document.querySelector('.gs-hud');
        const lay = el ? el.parentElement && el.parentElement.hidden ? 'parent hidden' : el.hidden ? 'hidden' : el.className.replace('gs-hud', '').trim() || 'shown' : 'none';
        r.t = Math.round(now - t0.v);
        r.phase = g.phase;
        r.chain = !!g.startNext;
        r.hud = lay;
        r.text = el && !el.hidden ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : '';
        L.rows.push(r);
        L.cur = null;
      }
      requestAnimationFrame(log);
    };
    window.__hfStart = () => {
      t0.v = performance.now();
      L.on = true;
      L.rows.length = 0;
      L.cur = null;
    };
    requestAnimationFrame(log);
  });
  const take = async (what, go) => {
    await p.evaluate(() => window.__hfStart());
    await p.waitForTimeout(40);
    await go();
    await p.waitForFunction((n) => window.__hf.rows.length >= n, c.frames, { timeout: 30000, polling: 100 }).catch(() => errors.push('few frames'));
    const rows = await p.evaluate(() => { window.__hf.on = false; return window.__hf.rows.slice(); });
    // (A look at the HUD as it stands once the frames are read: its first frames are the rows.)
    if (c.out) await p.screenshot({ path: c.out + '-' + what + '.png' }).catch(() => {});
    return { what, rows };
  };
  const toLine = async () => {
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
    await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 100 }).catch(() => errors.push('no results'));
    await p.evaluate(() => { window.__pinOn = false; });
  };
  const out = [];
  out.push(await take('ride', () => p.locator('[data-fk="ride"]').first().click({ timeout: 20000 })));
  for (let k = 1; k < c.runs; k++) {
    await p.waitForTimeout(c.ride * 1000);
    await toLine();
    await p.waitForTimeout(c.look);
    out.push(await take('again', () => p.evaluate(() => window.__gs.runAgain())));
  }
  await p.close();
  return JSON.stringify({ cfg: c, errors, out });
}
