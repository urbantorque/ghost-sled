// Round 11, milestone 0, the course0 lane (notes/r11-course0.md): the set pieces and the stages as stills. A pool rider is
// replayed as the player (?demo=N) and, once its run is going, the page runs on a virtual clock (as stills.js does): it is
// fast-forwarded 100 ms a frame while every shot left is more than two seconds off, then stepped one tick at a time, so
// the lens has settled when each frame is taken. A shot is a tick (the set pieces' tell, peak, won and lost, from
// r11-course0-pick.mjs) or a metre (the stages). The HUD's DOM is hidden; what the canvas draws stays. Logs the sim's own
// account at each shot (the set piece open, its count, the won mask, each play's variant) and the console.
//   playwright-cli -s=r11-course0 eval "window.__c0Cfg = { base: 'http://127.0.0.1:4950/', out: 'C:/.../', m: 0, demo: 14, shots: [{ name: 'sp-firstdrop-1tell', tick: 2210 }] }"
//   playwright-cli -s=r11-course0 --raw run-code --filename=scripts/playtest/r11-course0-sp.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4950/', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/raw/', tier: 'high', m: 0, demo: 0, shots: [], extra: '' }, (await page.evaluate(() => window.__c0Cfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.goto(c.base);
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&autoride=1&m=${c.m}&demo=${c.demo}${c.extra}`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 180000 });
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
    window.__c0vc = vc;
    const gl = window.__gs.world && window.__gs.world.renderer;
    if (gl && gl.info) gl.info.autoReset = false;
    const now = () => {
      const g = window.__gs;
      const r = g.run;
      // (A finished run coasts on through the square: the First Flame is won on the line, so its win is shot there.)
      if (!r || (g.phase !== 'run' && g.phase !== 'finished')) return null;
      return { tick: r.sim.tick, z: r.sim.s.z, v: Math.max(5, r.sim.s.speed) };
    };
    // Steps until a pending shot is reached (returns its index) or n frames have gone (returns -1); -2 if the run ended.
    window.__c0Step = (pending, n) => {
      for (let i = 0; i < n; i++) {
        const s = now();
        if (!s) return { hit: -2 };
        const hit = pending.findIndex((p) => (p.tick != null ? s.tick >= p.tick : s.z >= p.z));
        if (hit >= 0) return { hit, ...s };
        const near = pending.some((p) => (p.tick != null ? p.tick - s.tick <= 150 : (p.z - s.z) / s.v <= 2.5));
        // (The last frame's draws and triangles, summed over every pass, as stills.js counts them.)
        if (gl && gl.info) gl.info.reset();
        vc.step(near ? 1000 / 60 : 100);
      }
      return { hit: -1, ...(now() || {}) };
    };
    window.__c0Say = () => {
      const r = window.__gs.run;
      const sim = r.sim;
      const mo = sim.mo || {};
      return { tick: sim.tick, z: Math.round(sim.s.z * 10) / 10, speed: Math.round(sim.s.speed * 10) / 10, active: mo.active, n: mo.n, of: mo.of, mask: sim.stats.momentMask, mood: window.__gs.run.chaos ? window.__gs.run.chaos.mood : undefined, calls: gl && gl.info ? gl.info.render.calls : null, tris: gl && gl.info ? gl.info.render.triangles : null, dress: window.__gs.world.stageDress ? window.__gs.world.stageDress.root.children.filter((m) => m.visible).length : null, kit: window.__gs.world.marquee && window.__gs.world.marquee.kit ? window.__gs.world.marquee.kit.cost().draws : null, sq: (() => { const g = window.__gs.world.gullhaven; const m = g && g.squall; if (!m) return null; const cam = window.__gs.world.cam && window.__gs.world.cam.camera; const p = m.geometry.getAttribute('position'); return { vis: m.visible, k: m.material.uniforms.uK.value, verts: p.count, x0: Math.round(p.getX(0)), y0: Math.round(p.getY(0)), z0: Math.round(p.getZ(0)), cam: cam ? [Math.round(cam.position.x), Math.round(cam.position.y), Math.round(cam.position.z)] : null, inScene: !!m.parent && !!m.parent.parent }; })(), roots: (() => { const out = {}; const sc = window.__gs.world.scene; if (!sc) return out; sc.children.forEach((r, i) => { let n = 0; if (r.visible) r.traverseVisible((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) n++; }); if (n) out[(r.name || r.type) + ':' + i] = n; }); return out; })() };
    };
  });
  const plays = await page.evaluate(() => window.__gs.run.sim.plays.map((p) => ({ key: p.key, verb: p.verb, style: p.style, variant: p.variantKey, z0: Math.round(p.z0), z1: Math.round(p.z1) })));
  const pending = c.shots.map((s) => ({ ...s }));
  const shots = [];
  let guard = 0;
  while (pending.length && guard++ < 400) {
    const st = await page.evaluate((p) => window.__c0Step(p, 240), pending.map((p) => ({ tick: p.tick, z: p.z })));
    if (st.hit === -2) break;
    if (st.hit < 0) continue;
    const s = pending.splice(st.hit, 1)[0];
    await page.screenshot({ path: `${c.out}${s.name}.png` });
    shots.push({ name: s.name, want: s.tick != null ? { tick: s.tick } : { z: s.z }, note: s.note, ...(await page.evaluate(() => window.__c0Say())) });
  }
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ m: c.m, demo: c.demo, plays, shots, missed: pending.map((p) => p.name), errors });
}
