// Round 10 review captures (the release refinement pass: performance, words and design). Two parts:
//   screens: on the dev server with save fixtures, every screen a player meets, its frame and its visible text;
//   lag: on a build as a player gets it (the live site by default), page load to Ride, then a first ride at the tier
//        the game picks itself, every frame's time kept, so hitches show as well as the median.
//   playwright-cli -s=r10 eval "window.__rvCfg = { part: 'screens', base: 'http://127.0.0.1:4905/', out: 'C:/.../shots/r10/review/', tag: 'desk' }"
//   playwright-cli -s=r10 --raw run-code --filename=scripts/playtest/r10-review.js
async (page) => {
  const c = Object.assign({ part: 'screens', base: 'http://127.0.0.1:4905/', live: 'https://urbantorque.github.io/ghost-sled/', out: 'shots/r10/review/', tag: 'desk' }, (await page.evaluate(() => window.__rvCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).catch(() => {});
  const texts = {};
  const shoot = async (name) => {
    await page.screenshot({ path: `${c.out}${c.tag}-${name}.png` }).catch(() => {});
    texts[name] = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim()).catch(() => null);
  };
  const press = async (fk) => { const el = await page.$(`[data-fk="${fk}"]`); if (el) { await el.click().catch(() => {}); return true; } return false; };
  const byName = async (re) => { const b = page.getByRole('button', { name: re }).first(); if (await b.count()) { await b.click().catch(() => {}); return true; } return false; };
  const finishRun = async () => {
    // Pin the rider to the safe line and carry it to the line, so a run's results come in seconds.
    await page.evaluate(() => {
      window.__pinOn = true;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed && window.__pinOn) {
          const q = rr.sim.s, cc = rr.sim.course;
          q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
        }
        requestAnimationFrame(pin);
      };
      pin();
      const r = window.__gs.run; r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
    });
    await phase('results', 60000);
    await page.evaluate(() => { window.__pinOn = false; });
    await page.waitForTimeout(3500);
  };

  if (c.part === 'screens') {
    // A new player: the first title, the first ride's HUD, the first results and Details.
    await page.goto(c.base + '?debug&save=fresh&tier=high');
    await phase('title');
    await page.waitForTimeout(2500);
    await shoot('01-title-first');
    await press('ride');
    await phase('run');
    await page.waitForTimeout(9000);
    await shoot('02-hud-first-9s');
    await page.waitForTimeout(12000);
    await shoot('03-hud-first-21s');
    await finishRun();
    await shoot('04-results-first');
    if (await byName(/^Details/)) { await page.waitForTimeout(1200); await shoot('05-details-first'); await page.keyboard.press('Escape'); }
    // A player fifty runs in.
    await page.goto(c.base + '?debug&save=mid-50&tier=high');
    await phase('title');
    await page.waitForTimeout(3000);
    await shoot('06-title-mid50');
    for (const [door, name] of [['door-events', '07-room-daily'], ['door-progress', '08-room-progress']]) {
      if (await press(door)) { await page.waitForTimeout(1500); await shoot(name); await page.keyboard.press('Escape'); await page.waitForTimeout(800); }
    }
    if (await press('door-progress')) {
      await page.waitForTimeout(1200);
      if (await byName(/Almanac/)) { await page.waitForTimeout(1500); await shoot('09-almanac'); await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
      if (await press('twelve')) { await page.waitForTimeout(1500); await shoot('10-twelve'); await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    }
    if (await press('door-garage')) { await page.waitForTimeout(3500); await shoot('11-garage'); await page.keyboard.press('Escape'); await page.waitForTimeout(1200); }
    await press('ride');
    await phase('run');
    await page.waitForTimeout(25000);
    await shoot('12-hud-mid50-25s');
    await page.keyboard.press('p');
    await page.waitForTimeout(1200);
    await shoot('13-pause');
    await page.keyboard.press('p');
    await page.waitForTimeout(800);
    await finishRun();
    await shoot('14-results-mid50');
    // A new mountain's HUD: Gullhaven, a set piece and a home rider in the field.
    await page.goto(c.base + '?debug&save=mid-50&tier=high&m=6');
    await phase('title');
    await page.waitForTimeout(2000);
    await press('ride');
    await phase('run');
    await page.waitForTimeout(30000);
    await shoot('15-hud-gullhaven-30s');
    return JSON.stringify({ texts, errors });
  }

  // lag: as a player gets it, no debug switch, the tier the game picks.
  const t0 = Date.now();
  await page.goto(c.live, { waitUntil: 'load', timeout: 90000 });
  const loadMs = Date.now() - t0;
  await page.waitForFunction(() => document.querySelector('[data-fk="ride"]'), null, { timeout: 90000 });
  const rideMs = Date.now() - t0;
  await page.waitForTimeout(1500);
  const t1 = Date.now();
  await press('ride');
  await page.waitForFunction(() => !document.querySelector('[data-fk="ride"]') || window.__gs?.phase === 'run', null, { timeout: 60000 }).catch(() => {});
  const toRunMs = Date.now() - t1;
  await page.evaluate(() => {
    window.__ft = []; let last = performance.now();
    const tick = (t) => { window.__ft.push(t - last); last = t; if (window.__ft.length < 100000) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.waitForTimeout(40000);
  const ft = await page.evaluate(() => window.__ft.slice(5));
  const s = [...ft].sort((a, b) => a - b);
  const q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1);
  const over = (ms) => ft.filter((x) => x > ms).length;
  await shoot('20-live-ride-40s');
  return JSON.stringify({ loadMs, rideMs, toRunMs, frames: ft.length, fps: +(1000 / q(0.5)).toFixed(1), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +s[s.length - 1].toFixed(1), over33: over(33.4), over50: over(50), over100: over(100), errors });
}
