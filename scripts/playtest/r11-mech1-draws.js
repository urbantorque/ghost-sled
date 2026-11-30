// Round 11, the mech1 lane: what the lamplit line costs in draws, on the tier asked (Low by default). Rides a run with
// the lines standing (?lamps) and the safe line's own pilot, and counts the renderer's draws over each frame (info's
// auto reset off, reset at each animation frame): the mean over the frames while a line's lamps are drawn, and over
// the frames of the 2 s before they come and after they go. Read only.
//   playwright-cli -s=r11-mech1 eval "window.__drawCfg = { base: 'http://127.0.0.1:4930/', m: 0, tier: 'low' }"
//   playwright-cli -s=r11-mech1 --raw run-code --filename=scripts/playtest/r11-mech1-draws.js
async (page) => {
  const cfg = { m: 0, tier: 'low', ...((await page.evaluate(() => window.__drawCfg).catch(() => null)) || {}) };
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${cfg.base}?platform=mock&debug&autoride=1&m=${cfg.m}&tier=${cfg.tier}&lamps`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000 });
  const out = await page.evaluate(async () => {
    const app = window.__gs;
    const sim = app.run.sim;
    const c = sim.course;
    const rider = { x: 0, y: 0, z: 0, v: 0, skill: 0.85, nerve: 0.8 };
    app.run.input = {
      sample: () => {
        const s = sim.s;
        if (!s.grounded) return { steer: 4, action: false };
        const look = s.z + 4 + s.speed * 0.35;
        rider.x = s.x; rider.z = s.z; rider.y = s.y; rider.v = s.speed;
        const err = Math.atan2(c.lineFor(look, rider) - s.x, look - s.z) - s.velHeading;
        return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
      },
    };
    const r = app.world.renderer;
    r.info.autoReset = false;
    const lit = app.world.lamplit;
    const rows = [];
    await new Promise((done) => {
      const t0 = performance.now();
      // (While the lamps are drawn they are hidden every other frame, so two frames side by side differ only by the
      // line's own draws: the cleaner measure.)
      let odd = false;
      const frame = () => {
        const on = !!lit && lit.root.visible && lit.lamps.count > 0;
        rows.push({ t: performance.now(), on, hid: odd, calls: r.info.render.calls, tris: r.info.render.triangles, z: sim.s.z });
        r.info.reset();
        odd = on && !odd;
        if (lit) lit.lamps.visible = !odd;
        if (performance.now() - t0 > 45000 || sim.s.crashed || (rows.length > 200 && rows.filter((q) => q.on).length > 60 && !on)) done();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    r.info.autoReset = true;
    if (lit) lit.lamps.visible = true;
    const pairs = [];
    for (let i = 1; i < rows.length; i++) if (rows[i].on && rows[i - 1].on && rows[i].hid !== rows[i - 1].hid) pairs.push(rows[i].hid ? rows[i - 1].calls - rows[i].calls : rows[i].calls - rows[i - 1].calls);
    const onRows = rows.filter((q) => q.on && !q.hid);
    const first = rows.findIndex((q) => q.on);
    const last = rows.length - 1 - [...rows].reverse().findIndex((q) => q.on);
    const near = rows.filter((q, i) => !q.on && first >= 0 && ((i < first && rows[first].t - q.t < 2000) || (i > last && q.t - rows[last].t < 2000)));
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
    const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
    return { lampDraws: med(pairs), lampDrawsMean: mean(pairs), pairs: pairs.length, tier: app.world.quality?.detail, frames: rows.length, withLamps: onRows.length, callsWith: mean(onRows.map((q) => q.calls)), callsAround: mean(near.map((q) => q.calls)), trisWith: mean(onRows.map((q) => q.tris)), trisAround: mean(near.map((q) => q.tris)), z: [first >= 0 ? Math.round(rows[first].z) : null, last >= 0 ? Math.round(rows[last].z) : null] };
  });
  return JSON.stringify({ cfg, ...out, errors });
}
