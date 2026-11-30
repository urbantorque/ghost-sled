// Round 11, the smooth1 lane: stills for the blind pairs of what this lane changes on screen, each pair the same frame of
// a held run (the run paused, the UI hidden): the snow as a first visit draws it before the full snow is in (lite)
// against the full snow, and the frame at the resolution scaler's steps (0.85, 0.72) against the full scale. For each
// `shots` entry: the mountain ridden on the safe line for `at` seconds, then held.
//   playwright-cli -s=r11-smooth1-st eval "window.__stCfg = { base: 'http://127.0.0.1:4920/r11-smooth1/', out: '...' }"
//   playwright-cli -s=r11-smooth1-st --raw run-code --filename=scripts/playtest/r11-smooth1-stills.js
async (page) => {
  const c = Object.assign(
    {
      base: 'http://127.0.0.1:4920/r11-smooth1/',
      out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth1/stills',
      shots: [
        { name: 'pine-med', tier: 'medium', m: 0, at: 7 },
        { name: 'frost-med', tier: 'medium', m: 1, at: 9 },
        { name: 'ember-med', tier: 'medium', m: 2, at: 12 },
        { name: 'gable-med', tier: 'medium', m: 7, at: 8 },
        { name: 'pine-high', tier: 'high', m: 0, at: 7 },
        { name: 'frost-high', tier: 'high', m: 1, at: 9 },
      ],
    },
    (await page.evaluate(() => window.__stCfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  const sleep = (ms) => page.waitForTimeout(ms);
  const done = [];
  for (const s of c.shots) {
    await page.goto(c.base + `?platform=mock&debug&tier=${s.tier}&m=${s.m}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 200 });
    await sleep(2500);
    await page.evaluate(() => window.__gs.ride());
    await page.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000, polling: 100 });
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
    await sleep(s.at * 1000);
    await page.evaluate(() => {
      window.__gs.setPaused(true);
      const st = document.createElement('style');
      st.id = 'st-hide';
      st.textContent = '.gs-ui, .gs-ui * { visibility: hidden !important; }';
      document.head.append(st);
    });
    await sleep(1500);
    const shot = (k) => page.screenshot({ path: `${c.out}/${k}/${s.name}.png` });
    await shot('full');
    // The lite snow: its program compiled (the ground is held out of the picture meanwhile), then given a second.
    await page.evaluate(() => window.__gs.world.terrain.setSnowLite(true));
    await sleep(1000);
    await page.waitForFunction(() => window.__gs.world.unready.length === 0, null, { timeout: 60000, polling: 200 }).catch(() => errors.push(s.name + ': lite never drew'));
    await sleep(2500);
    await shot('lite');
    await page.evaluate(() => window.__gs.world.terrain.setSnowLite(false));
    await sleep(2500);
    for (const k of [0.85, 0.72]) {
      await page.evaluate((k) => window.__gs.world.setRenderScale(k), k);
      await sleep(1500);
      await shot('s' + Math.round(k * 100));
    }
    await page.evaluate(() => window.__gs.world.setRenderScale(1));
    await sleep(1500);
    await shot('full2');
    done.push(s.name);
  }
  return JSON.stringify({ done, errors });
}
