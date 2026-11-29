// Round 10, the smooth lane (P4): which geometries a run leaves behind, and which shader programs the run makes after the
// title. On the dev server (`?debug&platform=mock&tier=<t>`): once the title is up, BufferGeometry's own methods are
// wrapped (setAttribute and setIndex keep the stack that first filled a geometry; addEventListener('dispose') is the
// renderer taking it on, dispose() it giving it back), and every new program three makes is noted with the phase and
// the second it came in. Then `runs` runs are ridden (the coverage mode's pilot, `seconds` each, then carried to the
// line by the review's pin, then Run Again), and after each the geometries the renderer holds that no scene in the
// page reaches are counted, grouped by where they were made. `switchTo` sends the title to that mountain before run 1.
//   playwright-cli -s=r10-smooth eval "window.__probeCfg = { runs: 4, seconds: 15 }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/probe-objects.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', tier: 'medium', runs: 4, seconds: 15, m: null, extra: '' }, (await page.evaluate(() => window.__probeCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const phase = (p, t = 120000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 });
  await page.goto(`${c.base}?debug&platform=mock&tier=${c.tier}${c.m !== null ? `&m=${c.m}` : ''}${c.extra}`, { waitUntil: 'load' });
  await phase('title');
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    Error.stackTraceLimit = 40;
    const w = window.__gs.world;
    let proto = null;
    w.scene.traverse((o) => {
      if (!proto && o.geometry) {
        let p = Object.getPrototypeOf(o.geometry);
        while (p && !Object.prototype.hasOwnProperty.call(p, 'setAttribute')) p = Object.getPrototypeOf(p);
        proto = p;
      }
    });
    const made = new WeakMap();
    const held = new Set();
    // (Each frame of the stack in /src/ as its function and file: line numbers in the dev server's modules are its own.)
    const where = (stack) =>
      stack
        .split('\n')
        .slice(2)
        .map((l) => {
          const m = l.match(/at (?:new )?([\w.$<>]+) \(.*\/src\/([^?:)]+)/) || l.match(/at .*\/src\/([^?:)]+)/);
          return m ? (m.length > 2 ? `${m[1]}@${m[2].split('/').pop()}` : `?@${m[1].split('/').pop()}`) : null;
        })
        .filter(Boolean)
        .slice(0, 5)
        .join(' < ');
    const note = (g) => {
      if (!made.has(g)) made.set(g, where(new Error().stack));
    };
    const sa = proto.setAttribute;
    proto.setAttribute = function (...a) {
      note(this);
      return sa.apply(this, a);
    };
    const si = proto.setIndex;
    proto.setIndex = function (...a) {
      note(this);
      return si.apply(this, a);
    };
    const ae = proto.addEventListener;
    proto.addEventListener = function (type, l) {
      if (type === 'dispose') held.add(this);
      return ae.call(this, type, l);
    };
    const di = proto.dispose;
    proto.dispose = function () {
      held.delete(this);
      return di.call(this);
    };
    const r = w.renderer;
    const known = new Set(r.info.programs.map((p) => p.id));
    const newPrograms = [];
    const t0 = performance.now();
    const watch = () => {
      for (const p of r.info.programs) {
        if (known.has(p.id)) continue;
        known.add(p.id);
        const k = String(p.cacheKey);
        newPrograms.push({ t: +((performance.now() - t0) / 1000).toFixed(2), phase: window.__gs.phase, name: p.name, defines: k.split(',').filter((s) => /^[A-Z_]{3,}$/.test(s)).slice(0, 8).join(' '), key: k.slice(0, 60) });
      }
      requestAnimationFrame(watch);
    };
    watch();
    window.__probe = {
      made,
      held,
      newPrograms,
      orphans() {
        const reach = new Set();
        const scenes = new Set([w.scene]);
        // Every Object3D the page holds that is a root (a scene of the post passes, the garage, a portrait): reached
        // through the world's own fields one level down.
        for (const v of Object.values(w)) if (v && v.isObject3D) scenes.add(v);
        for (const v of Object.values(w.post || {})) if (v && v.isObject3D) scenes.add(v);
        for (const s of scenes) s.traverse((o) => o.geometry && reach.add(o.geometry));
        const groups = new Map();
        let n = 0;
        for (const g of held) {
          if (reach.has(g)) continue;
          n++;
          const k = (made.get(g) || '(made before the probe)') + ` | ${g.type}${g.name ? ' ' + g.name : ''}`;
          groups.set(k, (groups.get(k) || 0) + 1);
        }
        return { held: held.size, orphans: n, info: r.info.memory.geometries, groups: [...groups].sort((a, b) => b[1] - a[1]).slice(0, 30) };
      },
    };
  });
  const pilot = () =>
    page.evaluate(() => {
      const a = window.__gs;
      const sim = a.run.sim;
      const cc = sim.course;
      a.run.input = { sample: () => { const s = sim.s; if (!s.grounded) return { steer: 4, action: false }; const look = s.z + 4 + s.speed * 0.35; const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08; return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: sim.tick > 240 && sim.tick % 240 < 18 }; } };
    });
  const rows = [{ run: 0, ...(await page.evaluate(() => window.__probe.orphans())) }];
  await page.locator('[data-fk="ride"]').first().click();
  for (let r = 1; r <= c.runs; r++) {
    await phase('run', 60000);
    await pilot();
    await page.waitForTimeout(c.seconds * 1000);
    await page.evaluate(() => {
      window.__pinOn = true;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed && window.__pinOn) {
          const qq = rr.sim.s, cc = rr.sim.course;
          qq.x = cc.safeX(qq.z); qq.y = cc.ground(qq.x, qq.z);
          qq.vx = ((cc.safeX(qq.z + 1) - cc.safeX(qq.z - 1)) * 30) / 2; qq.vz = 30; qq.vy = 0; qq.speed = 30; qq.grounded = true;
          qq.heading = Math.atan2(qq.vx, qq.vz); qq.velHeading = qq.heading; qq.invuln = 10;
        }
        if (window.__pinOn) requestAnimationFrame(pin);
      };
      pin();
      const rr = window.__gs.run;
      rr.sim.s.z = Math.max(rr.sim.s.z, (rr.sim.course.finishZ ?? 4470) - 90);
    });
    await page.waitForFunction(() => window.__gs.phase !== 'run', null, { timeout: 60000, polling: 100 }).catch(() => {});
    await page.evaluate(() => { window.__pinOn = false; });
    await page.waitForTimeout(3500);
    rows.push({ run: r, phase: await page.evaluate(() => window.__gs.phase), ...(await page.evaluate(() => window.__probe.orphans())) });
    if (r < c.runs) await page.evaluate(() => window.__gs.runAgain());
  }
  const programs = await page.evaluate(() => window.__probe.newPrograms);
  return JSON.stringify({ cfg: c, rows, programs, errors });
}
