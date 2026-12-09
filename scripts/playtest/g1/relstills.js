// Round 12, the g1 lane (notes/r12-g1.md): held-frame stills from two release builds served side by side (g6-serve.mjs,
// /a/ and /b/), for a blind pair between builds rather than between switches in one page. Each case: the page loaded
// as its tier with the scaler pinned at 1 and the ghosts out, the sled carried along its line at a crawl to each metre,
// left 6 s, then the run held (photo mode's pause) and the canvas shot 1.2 s later, the page's own words hidden.
// playwright-cli run-code; config in window.__rsCfg on the open page:
//   { base: 'http://127.0.0.1:4922/', out, cases: [{ name, side: 'a'|'b', tier, m, zs: [..], w, h }] }
async (page) => {
  const c = await page.evaluate(() => window.__rsCfg);
  const browser = page.context().browser();
  const out = { shots: [], errors: [] };
  for (const k of c.cases) {
    const ctx = await browser.newContext({ viewport: { width: k.w || 1280, height: k.h || 720 } });
    const p = await ctx.newPage();
    p.on('console', (m) => {
      if (m.type() === 'error') out.errors.push(`${k.name}/${k.side}: ${m.text().slice(0, 160)}`);
    });
    try {
      await p.goto(`${c.base}${k.side}/?platform=mock&debug&tier=${k.tier}&autoride=1&m=${k.m}&ghosts=0`, { timeout: 120000 });
      await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
      await p.evaluate(() => {
        const g = window.__gs;
        g.scaler.frame = () => {};
        g.scaler.go(0);
        const s = document.createElement('style');
        s.textContent = 'body *{visibility:hidden!important} canvas{visibility:visible!important}';
        document.head.appendChild(s);
        window.__rsSpeed = 0.01;
        const pin = () => {
          const rr = window.__gs.run;
          if (rr && !rr.sim.s.crashed) {
            const q = rr.sim.s;
            const cc = rr.sim.course;
            const v = window.__rsSpeed;
            q.x = cc.safeX(q.z);
            q.y = cc.ground(q.x, q.z);
            q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * v) / 2;
            q.vz = v;
            q.vy = 0;
            q.speed = v;
            q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz);
            q.velHeading = q.heading;
            q.invuln = 10;
          }
          requestAnimationFrame(pin);
        };
        pin();
      });
      for (const z of k.zs) {
        await p.evaluate((z) => {
          const g = window.__gs;
          g.paused = false;
          g.run.sim.s.z = z;
        }, z);
        await p.waitForTimeout(6000);
        await p.evaluate(() => {
          window.__gs.paused = true;
        });
        await p.waitForTimeout(1200);
        const file = `${c.out}/${k.name}/${k.side}/z${z}.png`;
        await p.screenshot({ path: file });
        out.shots.push(file);
      }
    } catch (e) {
      out.errors.push(`${k.name}/${k.side}: ${String(e).slice(0, 200)}`);
    }
    await ctx.close();
  }
  return JSON.stringify(out);
}
