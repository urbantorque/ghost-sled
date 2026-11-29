// Round 10, the smooth2 lane: where "glGetProgramiv: Program object expected" comes from. On the title, tier changes
// the settings' way (each after the last one's compile), then `runs` runs (Ride, a few seconds, carried to the line,
// Run Again: each run's mood rebuilds the props). Every gl.deleteProgram is noted with whether the program had finished
// linking then (COMPLETION_STATUS_KHR), and every console warning with its second, so the two can be lined up. With
// `defer`, a program still linking when it is deleted is deleted only once it has finished (the fix on trial, made in
// the page by this probe, not by the game).
//   playwright-cli -s=r10-smooth2 eval "window.__warnCfg = { base: 'http://127.0.0.1:4911/', defer: false }"
//   playwright-cli -s=r10-smooth2 --raw run-code --filename=scripts/playtest/smooth/warn-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '', tiers: ['high', 'low', 'medium'], runs: 3, seconds: 6, defer: false }, (await page.evaluate(() => window.__warnCfg).catch(() => null)) || {});
  const warns = [];
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', async (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const t = await page.evaluate(() => +(performance.now() / 1000).toFixed(2)).catch(() => null);
    (/Program object expected/.test(m.text()) ? warns : errors).push([t, m.type() + ': ' + m.text().slice(0, 200)]);
  });
  await page.addInitScript((defer) => {
    const W = (window.__W = { deletes: [], deferred: 0, released: 0, marks: [] });
    const P = WebGL2RenderingContext.prototype;
    const del = P.deleteProgram;
    const pending = [];
    P.deleteProgram = function (p) {
      let done = null;
      try {
        const ext = this.getExtension('KHR_parallel_shader_compile');
        if (ext && p && this.isProgram(p)) done = this.getProgramParameter(p, 0x91b1);
      } catch {}
      const t = +(performance.now() / 1000).toFixed(2);
      if (W.deletes.length < 400) W.deletes.push([t, done]);
      if (defer && done === false) {
        W.deferred++;
        pending.push([this, p]);
        return;
      }
      return del.call(this, p);
    };
    if (defer) {
      const tick = () => {
        for (let i = pending.length - 1; i >= 0; i--) {
          const [gl, p] = pending[i];
          if (gl.getProgramParameter(p, 0x91b1)) {
            pending.splice(i, 1);
            W.released++;
            del.call(gl, p);
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, c.defer);
  const mark = (k) => page.evaluate((k) => window.__W.marks.push([k, +(performance.now() / 1000).toFixed(2)]), k);
  const phase = (p, t = 120000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 });
  const warm = () => page.waitForFunction(() => window.__gs && window.__gs.world && !window.__gs.world.warming, null, { timeout: 180000, polling: 100 }).catch(() => errors.push([0, 'warm timeout']));
  await page.goto(`${c.base}?platform=mock${c.q}`, { timeout: 120000 });
  await phase('title');
  await warm();
  await page.waitForTimeout(2000);
  await mark('title');
  for (const t of c.tiers) {
    await mark('tier ' + t);
    await page.evaluate((t) => window.__gs.applySettings({ quality: t }), t);
    await page.waitForTimeout(800);
    await warm();
    await page.waitForTimeout(2500);
  }
  for (let r = 1; r <= c.runs; r++) {
    await mark('run ' + r);
    if (r === 1) await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 }).catch((e) => errors.push([0, 'ride: ' + String(e).slice(0, 120)]));
    else await page.evaluate(() => window.__gs.runAgain());
    await phase('run', 90000).catch(() => errors.push([0, 'no run ' + r]));
    await page.waitForTimeout(c.seconds * 1000);
    await page.evaluate(() => {
      const rr = window.__gs.run;
      if (rr) rr.sim.s.z = Math.max(rr.sim.s.z, (rr.sim.course.finishZ ?? 4470) - 60);
    });
    await page.waitForFunction(() => window.__gs.phase !== 'run', null, { timeout: 60000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(3000);
  }
  const W = await page.evaluate(() => window.__W);
  return JSON.stringify({ cfg: c, warns: warns.length, firstWarns: warns.slice(0, 12), deletes: W.deletes.length, deletedLinking: W.deletes.filter((d) => d[1] === false).length, linkingAt: W.deletes.filter((d) => d[1] === false).map((d) => d[0]).slice(0, 40), deferred: W.deferred, released: W.released, marks: W.marks, errors: errors.slice(0, 20) });
}
