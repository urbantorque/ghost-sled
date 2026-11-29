// Round 10, the smooth lane: every wait on the driver for a program (three asks for a program's logs and its link status
// on its first use, and the ask blocks until the GPU process has compiled it), with how long, whether the world was
// compiling behind the veil then, the program's cache key and the stack that asked. On the dev server with a save
// fixture (`?debug&save=mid-50`); the title held, then a switch to `to` by the app's own selectMountain under the
// title's travel veil, held again, then Ride and a few seconds of the run. Open a fresh browser (a cold program cache).
//   playwright-cli -s=r10-smooth eval "window.__waitsCfg = { to: 'gablefall' }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/waits-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '&debug&save=mid-50&tier=medium', to: 'gablefall', hold: 12, after: 25, run: 6 }, (await page.evaluate(() => window.__waitsCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.addInitScript(() => {
    Error.stackTraceLimit = 30;
    const W = (window.__W = { waits: [], d: [], deleted: [] });
    const P = WebGL2RenderingContext.prototype;
    const isProgram = P.isProgram;
    for (const name of ['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getShaderParameter']) {
      const f = P[name];
      P[name] = function (...a) {
        // (A program asked after it was deleted: the warnings after a tier change, "Program object expected".)
        if ((name === 'getProgramParameter' || name === 'getProgramInfoLog') && a[0] && !isProgram.call(this, a[0]) && W.deleted.length < 20) {
          W.deleted.push({ t: +(performance.now() / 1000).toFixed(2), fn: name, pname: a[1], stack: new Error().stack.split('\n').slice(2, 9).map((l) => l.trim().replace(/https?:\/\/[^/]+/, '').replace(/\?t=\d+/, '')).join(' < ') });
        }
        const t0 = performance.now();
        const r = f.apply(this, a);
        const d = performance.now() - t0;
        if (d > 30 && W.waits.length < 200) {
          const stack = new Error().stack.split('\n').slice(2).map((l) => (l.match(/\/src\/([^?:)]+)[^:]*:(\d+)/) || [])[0]).filter(Boolean).map((s) => s.replace(/\?[^:]*/, '')).slice(0, 6).join(' < ');
          const g = window.__gs;
          // (The program waited on, by three's cache key, and the meshes that draw with it.)
          let key = '';
          let users = [];
          try {
            const r = g.world.renderer;
            const target = name === 'getShaderInfoLog' || name === 'getShaderParameter' ? null : a[0];
            const p = target && (r.info.programs || []).find((pp) => pp.program === target);
            if (p) {
              key = String(p.cacheKey).slice(0, 90);
              g.world.scene.traverse((o) => {
                const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
                for (const m of ms) if (users.length < 4 && r.properties.get(m).currentProgram === p) users.push(`${o.name || o.type}/${m.name || m.type}${o.parent ? ' in ' + (o.parent.name || o.parent.type) : ''}`);
              });
            }
          } catch {}
          W.waits.push({ t: +(t0 / 1000).toFixed(2), ms: Math.round(d), fn: name, warming: !!(g && g.world && g.world.warming), phase: g ? g.phase : 'boot', stack, key, users });
        }
        return r;
      };
    }
    let last = performance.now();
    const f = (t) => {
      if (t - last > 100) W.d.push([+(t / 1000).toFixed(2), Math.round(t - last), window.__gs ? window.__gs.phase : 'boot', !!(window.__gs && window.__gs.world && window.__gs.world.warming)]);
      last = t;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await page.goto(`${c.base}?platform=mock${c.q}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 });
  const marks = {};
  // (Tier changes on the title, as the settings make them, each after the last one's warm.)
  for (const t of c.tiers || []) {
    await page.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 180000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(3000);
    marks['tier-' + t] = await page.evaluate((t) => { window.__gs.applySettings({ quality: t }); return +(performance.now() / 1000).toFixed(2); }, t);
  }
  await page.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 180000, polling: 100 }).catch(() => {});
  marks.bootWarm = await page.evaluate(() => +(performance.now() / 1000).toFixed(2));
  // (The programs the warm made, by id, so those made after it are named: their keys in full.)
  await page.evaluate(() => { window.__W.known = new Set(window.__gs.world.renderer.info.programs.map((p) => p.id)); });
  await page.waitForTimeout(c.hold * 1000);
  marks.switch = await page.evaluate((to) => {
    if (to) window.__gs.selectMountain(to);
    return +(performance.now() / 1000).toFixed(2);
  }, c.to);
  await page.waitForTimeout(500);
  await page.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 180000, polling: 100 }).catch(() => {});
  marks.switchWarm = await page.evaluate(() => +(performance.now() / 1000).toFixed(2));
  await page.waitForTimeout(c.after * 1000);
  marks.ride = await page.evaluate(() => +(performance.now() / 1000).toFixed(2));
  await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 }).catch((e) => errors.push('ride: ' + String(e).slice(0, 120)));
  await page.waitForTimeout(c.run * 1000);
  const W = await page.evaluate(() => {
    const ps = window.__gs.world.renderer.info.programs;
    const later = ps.filter((p) => !window.__W.known.has(p.id)).map((p) => String(p.cacheKey));
    const depth = ps.filter((p) => String(p.cacheKey).startsWith('depth')).map((p) => String(p.cacheKey));
    const { known, ...rest } = window.__W;
    return { ...rest, mountain: window.__gs.mountain.id, programs: ps.length, later, depth };
  });
  return JSON.stringify({ cfg: c, marks, ...W, errors: errors.slice(0, 20) });
}
