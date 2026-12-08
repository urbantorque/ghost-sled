async (page) => {
  // Round 11, the main lane after the sitting (DECISIONS 447): what Low draws along a mountain, round 10 against round 11.
  // Low at 6x lost frames in stretches where every part of three's frame grew alike: more draws. `?debug&autoride=1&m=<m>
  // &tier=low` with r10-smooth's safe-line pilot (as r11-main-trace.js's low), no throttle; each frame the renderer's
  // draws (every renderBufferDirect, all passes) with the rider's metres, and every `every` metres one frame's draws counted by what they
  // draw (renderBufferDirect wrapped: the nearest named ancestor, else its kind, and the material's).
  // playwright-cli run-code; window.__drCfg = { base, m, seconds, every }. Prints JSON.
  const c = Object.assign({ m: 5, seconds: 40, every: 50 }, await page.evaluate(() => window.__drCfg || {}));
  await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 120000 });
  await page.evaluate((c) => {
    const app = window.__gs;
    const sim = app.run.sim;
    const co = sim.course;
    app.run.input = {
      sample: () => {
        const s = sim.s;
        if (!s.grounded) return { steer: 4, action: false };
        const look = s.z + 4 + s.speed * 0.35;
        const err = Math.atan2(co.safeX(look) - s.x, look - s.z) - s.velHeading + (co.safeX(s.z) - s.x) * 0.08;
        return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
      },
    };
    const r = app.world.renderer;
    const out = (window.__dr = { frames: [], snaps: [] });
    let next = Math.ceil(sim.s.z / c.every) * c.every;
    let snap = null;
    let draws = 0;
    const orig = r.renderBufferDirect.bind(r);
    const label = (o) => {
      for (let p = o; p; p = p.parent) if (p.name) return p === o ? p.name : `${p.name}/${o.type}`;
      return o.type;
    };
    r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      draws++;
      if (snap) {
        const k = `${label(object)} [${material.type}${material.name ? ' ' + material.name : ''}]`;
        snap.by[k] = (snap.by[k] || 0) + 1;
        snap.n++;
      }
      return orig(camera, scene, geometry, material, object, group);
    };
    const tick = () => {
      const z = sim.s.z;
      out.frames.push([Math.round(z), draws]);
      draws = 0;
      if (snap) {
        out.snaps.push(snap);
        snap = null;
      }
      if (z >= next) {
        snap = { z: Math.round(z), n: 0, by: {} };
        next += c.every;
      }
      if (app.phase === 'run') requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, c);
  await page.waitForTimeout(c.seconds * 1000);
  const r = await page.evaluate(() => ({ mountain: window.__gs.mountain && window.__gs.mountain.id, tier: window.__gs.frameStats().tier, ...window.__dr }));
  return JSON.stringify(r);
}
