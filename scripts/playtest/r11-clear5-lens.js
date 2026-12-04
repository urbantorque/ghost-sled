// Round 11, clear5: clear4's lens probe under this lane's name and folder; run 1's fly-in from the title shot every
// 0.15 s from 0.3 to 1.2 s, and an off-course case on run 2 (`offCourse`): 6 s in, the sled is set 4 m past the course's
// right edge, 7 m/s, heading 50 degrees across the slope into the bank, and the lens is sampled for 4 s with frames every
// 0.3 s (a sequence to judge in motion against the old build's chase, which looked along the sled's travel).
// Round 11, clear4: a probe of a run's opening shot from the results (run 2 and on). A fresh save rides run 1 for a few
// seconds, is crashed out (the sim's own crash, so the results come as they do after a fall), and Run Again is clicked;
// then run 2 is ridden to near its finish (the sled set down 60 m short, so a finish's results come), and Run Again
// again. From each Run Again, every frame for 6 s: the lens's mode, its distance to the rider, where it stands against
// the rider (behind, up, aside, in metres along the travel), the run's tick, and the render clock; frames at set times.
//   playwright-cli -s=r11-clear5 eval "window.__lens = { base: 'http://127.0.0.1:4913/', out: 'C:/.../shots/r11/clear5/lens/' }"
//   playwright-cli -s=r11-clear5 --raw run-code --filename=scripts/playtest/r11-clear5-lens.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4913/', out: 'shots/r11/clear5/lens/', tier: 'high', tag: 'keys' }, (await page.evaluate(() => window.__lens).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300));
  });
  const out = { cfg: c, opens: [], errors };
  const press = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, sel);
    if (!r) return false;
    await page.mouse.click(r.x, r.y);
    return true;
  };
  const phase = (p, t = 60000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 100 }).then(() => true).catch(() => false);
  const visible = (sel, t = 60000) => page.waitForFunction((sel) => Array.from(document.querySelectorAll(sel)).some((e) => e.checkVisibility() && !e.closest('[inert]')), sel, { timeout: t, polling: 100 }).then(() => true).catch(() => false);

  // In the page: every frame's lens against the rider, from now until the run (a new one: its tick under 2 s) has gone
  // `secs`; the frames and a player's steer (`steer`: [from, to, key] in seconds of the run) timed from the run's start,
  // as the page first sees it. (A Run Again after a finish waited 4.4 s for the world's warm before its run began.)
  const sample = async (label, secs, shots, steer = []) => {
    const clickAt = Date.now();
    await page.evaluate(() => {
      const gs = window.__gs;
      const T = (window.__lensT = { t0: performance.now(), rows: [], stop: false });
      const V = gs.world.cam.camera.position.constructor;
      const step = () => {
        const t = (performance.now() - T.t0) / 1000;
        const cam = gs.world.cam;
        const sim = gs.run && gs.run.sim;
        const s = sim && sim.s;
        const p = cam.camera.position;
        let rel = null;
        if (s) {
          // The world runs down -z: the rider at (x, y, -z); its travel is about -z.
          const rx = s.x, ry = s.y, rz = -s.z;
          const h = s.heading || 0;
          const fx = Math.sin(h), fz = -Math.cos(h);
          const dx = p.x - rx, dy = p.y - ry, dz = p.z - rz;
          rel = { behind: -(dx * fx + dz * fz), up: dy, aside: dx * -fz + dz * fx };
          // Where the rider stands on the screen.
          const v = new V(rx, ry + 0.6, rz).project(cam.camera);
          rel.sx = Math.round((v.x * 0.5 + 0.5) * innerWidth);
          rel.sy = Math.round((-v.y * 0.5 + 0.5) * innerHeight);
        }
        T.rows.push({ t: Math.round(t * 1000) / 1000, ph: gs.phase, mode: cam.mode, gap: Math.round(cam.riderGapNow * 100) / 100, tick: sim ? sim.tick : null, z: s ? Math.round(s.z * 10) / 10 : null, speed: s ? Math.round(s.speed * 10) / 10 : null, steer: s ? Math.round((s.steer || 0) * 100) / 100 : null, gate: sim && sim.charmGates && sim.charmGates.length ? Math.round(sim.charmGates[0].z - s.z) : null, rel: rel && { b: Math.round(rel.behind * 100) / 100, u: Math.round(rel.up * 100) / 100, a: Math.round(rel.aside * 100) / 100, sx: rel.sx, sy: rel.sy } });
        if (!T.stop) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    await page.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run && window.__gs.run.sim.tick < 120, null, { timeout: 30000, polling: 16 }).catch(() => {});
    const t0 = Date.now();
    const acts = [...shots.map((at) => ({ at, go: () => page.screenshot({ path: `${c.out}${c.tag}-${label}-${at.toFixed(1)}s.png` }).catch(() => {}) }))];
    for (const [from, to, key] of steer) acts.push({ at: from, go: () => page.keyboard.down(key) }, { at: to, go: () => page.keyboard.up(key) });
    acts.sort((x, y) => x.at - y.at);
    for (const a of acts) {
      const wait = a.at * 1000 - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      await a.go();
    }
    const left = secs * 1000 - (Date.now() - t0);
    if (left > 0) await page.waitForTimeout(left);
    const rows = await page.evaluate(() => {
      window.__lensT.stop = true;
      return window.__lensT.rows;
    });
    out.opens.push({ label, waitedMs: t0 - clickAt, rows });
  };

  await page.goto(`${c.base}?debug&save=fresh&tier=${c.tier}`);
  await visible('[data-fk="ride"]');
  await page.waitForTimeout(1500);
  await press('[data-fk="ride"]');
  // (Run 1 from the title, for the reference: its fly-in from the title's shot is run 1's own.)
  await sample('fromTitle', 4.5, [0.3, 0.45, 0.6, 0.75, 0.9, 1.05, 1.2, 2.0, 3.2, 4.0], [[0.3, 0.9, 'ArrowRight'], [1.4, 1.9, 'ArrowLeft']]);
  // Run 1: out at a fall (the sim crashed, then the app told, as r10-play.js does).
  await page.evaluate(() => { const r = window.__gs.run; r.sim.s.invuln = 0; r.sim.crash('tree'); window.__gs.crashed(); });
  await visible('[data-fk="again"]', 30000);
  await page.waitForTimeout(2500);
  await press('[data-fk="again"]');
  await sample('fromCrash', 6, [0.1, 0.4, 0.8, 1.2, 1.6, 2.0, 2.6, 3.2, 4.0, 5.0], [[0.3, 0.9, 'ArrowRight'], [1.4, 1.9, 'ArrowLeft']]);
  // Off the course: set past the right edge, slow, heading into the bank (as a save beside a tree near the edge leaves
  // it), and the lens sampled from there with no steer.
  const offAt = Date.now();
  await page.evaluate(() => {
    const sim = window.__gs.run.sim;
    const s = sim.s;
    const z = s.z + 20;
    const h = 0.87;
    s.z = z;
    s.x = sim.course.centerX(z) + sim.course.halfWidth(z) + 4;
    s.y = sim.course.ground(s.x, z);
    s.heading = h;
    s.velHeading = h;
    s.speed = 7;
    s.vx = Math.sin(h) * 7;
    s.vz = Math.cos(h) * 7;
    sim.maxZ = Math.max(sim.maxZ, z);
    window.__offSet = { z, x: s.x, cx: sim.course.centerX(z), hw: sim.course.halfWidth(z) };
  });
  await page.evaluate(() => {
    const gs = window.__gs;
    const O = (window.__offT = { t0: performance.now(), rows: [], stop: false });
    const step = () => {
      const s = gs.run.sim.s;
      const cam = gs.world.cam.camera;
      const d = new cam.position.constructor();
      cam.getWorldDirection(d);
      O.rows.push({ t: Math.round(performance.now() - O.t0) / 1000, x: Math.round(s.x * 10) / 10, z: Math.round(s.z * 10) / 10, speed: Math.round(s.speed * 10) / 10, e: Math.round(gs.run.sim.course.edgeExcess(s.x, s.z) * 10) / 10, look: Math.round((Math.atan2(d.x, -d.z) * 180) / Math.PI), vel: Math.round((Math.atan2(s.vx, s.vz) * 180) / Math.PI), hint: gs.hints ? gs.hints.shown : null });
      if (!O.stop) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  for (let i = 0; i <= 12; i++) {
    const at = i * 0.3;
    const wait = at * 1000 - (Date.now() - offAt);
    if (wait > 0) await page.waitForTimeout(wait);
    await page.screenshot({ path: `${c.out}${c.tag}-offCourse-${at.toFixed(1)}s.png` }).catch(() => {});
  }
  const offRows = await page.evaluate(() => {
    window.__offT.stop = true;
    return { set: window.__offSet, rows: window.__offT.rows };
  });
  out.opens.push({ label: 'offCourse', rows: offRows });
  // Run 2: set down 60 m short of the line, so its results are a finish's. (The app's own crash above: the sim's alone
  // froze the run with no results.)
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const sim = window.__gs.run.sim;
    sim.s.z = sim.course.finishZ - 60;
    sim.maxZ = sim.s.z;
  });
  await visible('[data-fk="again"]', 60000);
  await page.waitForTimeout(2500);
  await press('[data-fk="again"]');
  await sample('fromFinish', 6, [0.1, 0.4, 0.8, 1.2, 1.6, 2.0, 2.6, 3.2, 4.0, 5.0], [[0.3, 0.9, 'ArrowRight'], [1.4, 1.9, 'ArrowLeft']]);
  return JSON.stringify(out);
}
