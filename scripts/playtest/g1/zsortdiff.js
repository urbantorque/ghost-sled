// Round 12, the g1 lane (critics n19): does drawing the opaque things nearest first within an order (G0's `zsort`) change
// any pixel? For each scene, on the dev server: the run ridden on the safe line at a pinned speed to metre `z`, the
// game's loop stopped after a frame, then that one frame drawn again and again (the world's own post.render) with
// three's sort (A) and with nearest first (B), each read back whole: A three times (its first draws settle what a
// moved frame leaves in the stack's history), B three times, A twice more. A2 against A3 is the noise floor (a frame
// drawn twice the same way); B3 against A3 and A5 against B3 are the change. Pixels that differ, and the largest
// difference in a channel, are reported.
//   playwright-cli -s=<s> eval "window.__zsCfg = { base: 'http://127.0.0.1:4922/', scenes: [{ m: 0, tier: 'medium', z: 1000 }] }"
//   playwright-cli -s=<s> --raw run-code --filename=scripts/playtest/g1/zsortdiff.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4922/', w: 1280, h: 720, speed: 30, scenes: [] }, (await page.evaluate(() => window.__zsCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('error: ' + m.text().slice(0, 300));
  });
  await page.setViewportSize({ width: c.w, height: c.h });
  const out = [];
  for (const sc of c.scenes) {
    const r = { ...sc };
    try {
      await page.goto(`${c.base}?platform=mock&debug&tier=${sc.tier}&autoride=1&m=${sc.m}&mood=0&event=0${sc.q || ''}`, { timeout: 120000 });
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && !window.__gs.world.warming, null, { timeout: 120000, polling: 200 });
      await page.waitForTimeout(1200);
      await page.evaluate(
        ([z, sp]) => {
          const raf = window.requestAnimationFrame.bind(window);
          window.__zsRaf = raf;
          const pin = () => {
            const rr = window.__gs.run;
            if (rr && !rr.sim.s.crashed) {
              const q = rr.sim.s;
              const cc = rr.sim.course;
              q.x = cc.safeX(q.z);
              q.y = cc.ground(q.x, q.z);
              q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * sp) / 2;
              q.vz = sp;
              q.vy = 0;
              q.speed = sp;
              q.grounded = true;
              q.heading = Math.atan2(q.vx, q.vz);
              q.velHeading = q.heading;
              q.invuln = 10;
            }
            raf(pin);
          };
          pin();
          window.__gs.run.sim.s.z = z - 3 * sp;
        },
        [sc.z, c.speed],
      );
      await page.waitForTimeout(3500);
      r.res = await page.evaluate(async () => {
        const g = window.__gs;
        const w = g.world;
        const ren = w.renderer;
        const raf = window.__zsRaf;
        // (Stops the game's loop after its current frame: its next frame is held, never run.)
        window.requestAnimationFrame = () => 0;
        await new Promise((res) => setTimeout(res, 300));
        const zSort = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;
        const gl = ren.getContext();
        const W = gl.drawingBufferWidth;
        const H = gl.drawingBufferHeight;
        const draw = (sort) =>
          new Promise((res) =>
            raf(() => {
              ren.setOpaqueSort(sort);
              w.post.render(w.scene, w.cam.camera);
              const buf = new Uint8Array(W * H * 4);
              gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
              res(buf);
            }),
          );
        const diff = (a, b) => {
          let px = 0;
          let max = 0;
          for (let i = 0; i < a.length; i += 4) {
            const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
            if (d > 0) {
              px++;
              if (d > max) max = d;
            }
          }
          return { px, max };
        };
        const A = [];
        for (let i = 0; i < 3; i++) A.push(await draw(null));
        const B = [];
        for (let i = 0; i < 3; i++) B.push(await draw(zSort));
        const A2 = [];
        for (let i = 0; i < 2; i++) A2.push(await draw(null));
        ren.setOpaqueSort(null);
        window.requestAnimationFrame = raf;
        const s = g.run ? g.run.sim.s : null;
        let lit = 0;
        for (let i = 0; i < A[2].length; i += 4 * 97) lit += A[2][i] + A[2][i + 1] + A[2][i + 2] > 30 ? 1 : 0;
        return {
          size: [W, H],
          z: s ? Math.round(s.z) : null,
          phase: g.phase,
          scale: w.renderScale,
          post: w.post.enabled,
          lit,
          noiseA: diff(A[1], A[2]),
          aToB: diff(A[2], B[2]),
          bSteady: diff(B[1], B[2]),
          bToA: diff(B[2], A2[1]),
          aAgain: diff(A[2], A2[1]),
        };
      });
    } catch (e) {
      r.error = String(e).slice(0, 300);
    }
    out.push(r);
  }
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ out, errors });
}
