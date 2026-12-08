async (page) => {
  // Round 11, the main lane after the sitting (DECISIONS 447): the WebGL calls a Low frame makes, by name, a frame. The
  // draws are level with round 10's (r11-main-draws.js) while three's own work a draw is not: this says whether round
  // 11's frames upload more uniforms, set up more attributes or switch more programs and textures for the same draws.
  // `?debug&autoride=1&m=<m>&tier=low` with r11-main-trace.js's safe-line pilot, no throttle, `settle` s, then every
  // WebGL2 call counted for `seconds` (the context's prototype wrapped: three calls it through the context).
  // playwright-cli run-code; window.__glCfg = { base, m, seconds, settle }. Prints JSON.
  const c = Object.assign({ m: 5, seconds: 12, settle: 5 }, await page.evaluate(() => window.__glCfg || {}));
  await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000 });
  await page.evaluate(() => {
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
  });
  await page.waitForTimeout(c.settle * 1000);
  const out = await page.evaluate(async (c) => {
    const app = window.__gs;
    const P = WebGL2RenderingContext.prototype;
    const counts = new Map();
    const orig = new Map();
    for (const k of Object.getOwnPropertyNames(P)) {
      const d = Object.getOwnPropertyDescriptor(P, k);
      if (!d || typeof d.value !== 'function' || k === 'constructor') continue;
      orig.set(k, d.value);
      const f = d.value;
      P[k] = function (...a) {
        counts.set(k, (counts.get(k) || 0) + 1);
        return f.apply(this, a);
      };
    }
    let frames = 0;
    let on = true;
    const tick = () => { if (!on) return; frames++; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const z0 = app.run ? app.run.sim.s.z : 0;
    await new Promise((r) => setTimeout(r, c.seconds * 1000));
    on = false;
    for (const [k, f] of orig) P[k] = f;
    // Objects in the scene: all, visible (with their parents), meshes, and those whose matrices three remakes each frame.
    let all = 0, auto = 0, worldAuto = 0, meshes = 0, vis = 0;
    app.world.scene.traverse((o) => { all++; if (o.matrixAutoUpdate) auto++; if (o.matrixWorldAutoUpdate !== false) worldAuto++; if (o.isMesh || o.isInstancedMesh || o.isPoints || o.isLine) meshes++; });
    app.world.scene.traverseVisible(() => { vis++; });
    const per = {};
    for (const [k, v] of [...counts.entries()].sort((a, b) => b[1] - a[1])) per[k] = +(v / Math.max(1, frames)).toFixed(2);
    return { frames, z: [Math.round(z0), Math.round(app.run ? app.run.sim.s.z : 0)], mountain: app.mountain && app.mountain.id, tier: app.frameStats().tier, scene: { all, auto, worldAuto, meshes, vis }, programs: app.world.renderer.info.programs.length, per };
  }, c);
  await page.goto('about:blank');
  return JSON.stringify({ cfg: c, ...out });
}
