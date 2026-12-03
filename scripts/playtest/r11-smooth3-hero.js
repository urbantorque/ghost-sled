// Round 11, the smooth3 lane: stills for the blind pair of the rider's shadow on High and Ultra (world.ts, the sun on
// the after pass's layers). Each pair is the same frame of a held run (paused, the UI hidden): today's, where the rider
// drawn again after the reconstruction takes no cast shadow, then the same frame with the sun lighting that pass too
// (turned on live, the run still held), then off again and the run goes on. For each `shots` entry: the mountain ridden
// on the safe line, held at each of `at` (seconds from the run's start). Frames are written to <out>/before/<tier>/ and
// <out>/after/<tier>/ under the same name, for blind-pairs.mjs. A shot with `receive: true` also has the rider's meshes
// take the shadow map in its lit frame; `atZ` holds at metres of the course in place of seconds.
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4922/r11-smooth3/', out: '...' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth3-hero.js
async (page) => {
  const c = Object.assign(
    {
      base: 'http://127.0.0.1:4922/r11-smooth3/',
      out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth3/hero',
      shots: [{ name: 'pine', tier: 'high', m: 0, at: [4, 7, 10, 13, 16, 19] }],
      settle: 1500,
    },
    (await page.evaluate(() => window.__cfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  const sleep = (ms) => page.waitForTimeout(ms);
  const done = [];
  for (const s of c.shots) {
    await page.goto(c.base + `?platform=mock&debug&tier=${s.tier}&m=${s.m}${s.q || ''}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 200 });
    await sleep(2500);
    await page.evaluate(() => window.__gs.ride());
    await page.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000, polling: 100 });
    const t0 = Date.now();
    // (Seconds of the run: the time each hold took is not counted.)
    let held = 0;
    // The safe line (r11-matrix.js's pilot), no pops.
    await page.evaluate(() => {
      const run = window.__gs.run;
      const sim = run.sim;
      const cc = sim.course;
      run.input = {
        sample: () => {
          const st = sim.s;
          if (!st.grounded) return { steer: 4, action: false };
          const look = st.z + 4 + st.speed * 0.35;
          const err = Math.atan2(cc.safeX(look) - st.x, look - st.z) - st.velHeading + (cc.safeX(st.z) - st.x) * 0.08;
          return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
        },
      };
    });
    // (`atZ` in place of `at`: held as the sled passes each of those metres, for the places that cast a shadow.)
    for (const at of s.atZ || s.at) {
      if (s.atZ) await page.waitForFunction((z) => window.__gs.run && window.__gs.run.sim.s.z >= z, at, { timeout: 60000, polling: 'raf' });
      const wait = s.atZ ? 0 : at * 1000 - (Date.now() - t0 - held);
      if (wait > 0) await sleep(wait);
      const h0 = Date.now();
      const z = await page.evaluate(() => {
        const g = window.__gs;
        g.setPaused(true);
        let st = document.getElementById('st-hide');
        if (!st) {
          st = document.createElement('style');
          st.id = 'st-hide';
          st.textContent = '.gs-ui, .gs-ui * { visibility: hidden !important; }';
          document.head.append(st);
        }
        st.disabled = false;
        return Math.round(g.run.sim.s.z);
      });
      const name = `${s.name}-z${String(z).padStart(4, '0')}`;
      await sleep(c.settle);
      await page.screenshot({ path: `${c.out}/before/${s.tier}/${name}.png` });
      // (`receive`: the rider's meshes made to take the shadow map too, which none of them does on any tier: three's
      // receiveShadow is false unless set. Each pair's meshes are counted: how many, how many took it already.)
      const rec = await page.evaluate((receive) => {
        const w = window.__gs.world;
        w.sun.layers.enable(1);
        w.sun.layers.enable(2);
        if (w.post.pipe.after.host) w.post.pipe.after.host.lights = [w.sun];
        const n = { meshes: 0, took: 0 };
        window.__recv = [];
        w.rider.root.traverse((o) => {
          if (!o.isMesh) return;
          n.meshes++;
          if (o.receiveShadow) n.took++;
          else if (receive) {
            o.receiveShadow = true;
            window.__recv.push(o);
          }
        });
        return n;
      }, !!s.receive);
      await sleep(c.settle);
      await page.screenshot({ path: `${c.out}/after/${s.tier}/${name}.png` });
      await page.evaluate(() => {
        const w = window.__gs.world;
        w.sun.layers.disable(1);
        w.sun.layers.disable(2);
        for (const o of window.__recv) o.receiveShadow = false;
        if (w.post.pipe.after.host) delete w.post.pipe.after.host.lights;
        document.getElementById('st-hide').disabled = true;
        window.__gs.setPaused(false);
      });
      held += Date.now() - h0;
      done.push(`${s.tier}/${name} ${rec.took}/${rec.meshes}`);
    }
  }
  return JSON.stringify({ done, errors });
}
