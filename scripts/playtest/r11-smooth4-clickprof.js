// Round 11, the smooth4 lane: a run's start CPU-profiled, Ride's click and then Run Again's, on a release build with its
// hidden source map (read back with r11-smooth3-prof.cjs once split: node -e "..." or r11-smooth4-split.cjs). The page
// is loaded with the save asked for, the title left `look` ms, the profiler started, Ride clicked; `span` ms later it is
// stopped. The run is carried to its line (pinned to the safe line), the results held `hold` ms, the profiler started
// again and Run Again pressed.
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4923/r11-smooth4/', q: '&debug&tier=low&m=0' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth4-clickprof.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4923/r11-smooth4/', q: '&debug&m=0', saveFile: null, look: 3000, span: 1200, hold: 4000, interval: 100, seconds: 4 }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const ctx = page.context();
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await p.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => { try { localStorage.clear(); } catch {} });
  if (c.saveFile) {
    await p.route('**/__r11-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await p.evaluate(() => fetch('./__r11-save.json').then((x) => x.text()));
    await p.unroute('**/__r11-save.json');
    await p.evaluate((s) => localStorage.setItem('ghostsled.save.v1', s), save);
  }
  await p.goto('about:blank');
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: c.interval });
  await p.goto(c.base + '?platform=mock' + c.q, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 100 });
  await p.waitForTimeout(c.look);
  const out = { cfg: c, errors, runs: [] };
  const take = async (what, go) => {
    await cdp.send('Profiler.start');
    const t0 = await p.evaluate(() => performance.now());
    await go();
    await p.waitForTimeout(c.span);
    const { profile } = await cdp.send('Profiler.stop');
    const st = await p.evaluate(() => ({ phase: window.__gs.phase, mood: window.__gs.run && window.__gs.run.chaos ? window.__gs.run.chaos.mood : null, mountain: window.__gs.mountain.id }));
    out.runs.push({ what, t0, ...st, profile });
  };
  await take('ride', () => p.locator('[data-fk="ride"]').first().click({ timeout: 20000 }));
  await p.waitForTimeout(c.seconds * 1000);
  // (Carried to the line on the safe line, as r11-matrix.js pins it.)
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
  await p.waitForTimeout(c.hold);
  await take('again', () => p.evaluate(() => window.__gs.runAgain()));
  await p.close();
  return JSON.stringify(out);
}
