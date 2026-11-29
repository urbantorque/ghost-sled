// Round 10, the smooth lane: a cold first load, as a player's first visit gets it (a fresh browser: no program cache).
// Every frame's interval from navigation, when the first frame came (gs-first-frame), when the world's compile behind
// the title finished (world.warming false) and when the canvas came in (its opacity 1), the frames over 50 ms with
// their phase, the programs linked, and the console's errors and warnings. Open a fresh browser for each run.
//   playwright-cli -s=r10-smooth eval "window.__bootCfg = { q: '&debug&quick=1&tier=medium', seconds: 25 }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/boot-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '', seconds: 25, ride: false, tiers: [] }, (await page.evaluate(() => window.__bootCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.addInitScript(() => {
    const B = (window.__B = { d: [], warmEnd: null, shownAt: null, links: 0 });
    for (const P of [window.WebGL2RenderingContext && WebGL2RenderingContext.prototype]) {
      if (!P) continue;
      const lp = P.linkProgram;
      P.linkProgram = function (...a) {
        B.links++;
        return lp.apply(this, a);
      };
    }
    let last = performance.now();
    const f = (t) => {
      const a = window.__gs;
      const ph = a ? a.phase : 'boot';
      B.d.push([+(t / 1000).toFixed(3), +(t - last).toFixed(1), ph]);
      last = t;
      const w = a && a.world;
      if (w && B.warmEnd === null && B.d.length > 2 && !w.warming) B.warmEnd = +(t / 1000).toFixed(3);
      if (w && B.shownAt === null && w.renderer.domElement.style.opacity === '1') B.shownAt = +(t / 1000).toFixed(3);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const t0 = Date.now();
  await page.goto(`${c.base}?platform=mock${c.q}`, { waitUntil: 'commit', timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 }).catch(() => {});
  // (Tier changes on the title, as the settings make them: each under the veil, a few seconds apart.)
  const tierAt = [];
  for (const t of c.tiers) {
    await page.waitForFunction(() => !window.__gs.world.warming, null, { timeout: 120000, polling: 100 }).catch(() => {});
    await page.waitForTimeout(3000);
    tierAt.push([t, await page.evaluate((t) => { window.__gs.applySettings({ quality: t }); return +(performance.now() / 1000).toFixed(3); }, t)]);
  }
  let rideAt = null;
  if (c.ride) {
    await page.waitForTimeout(1500);
    rideAt = await page.evaluate(() => performance.now() / 1000);
    await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 }).catch((e) => errors.push('ride: ' + String(e).slice(0, 120)));
  }
  while (Date.now() - t0 < c.seconds * 1000) await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const B = window.__B;
    const w = window.__gs && window.__gs.world;
    return {
      ff: +((performance.getEntriesByName('gs-first-frame')[0] || {}).startTime / 1000).toFixed(3),
      warmEnd: B.warmEnd,
      shownAt: B.shownAt,
      links: B.links,
      programs: w ? w.renderer.info.programs.length : null,
      tier: window.__gs && window.__gs.tiers ? window.__gs.tiers.tier : null,
      phase: window.__gs && window.__gs.phase,
      frames: B.d.length,
      long: B.d.filter((x) => x[1] > 50),
      over100: B.d.filter((x) => x[1] > 100).length,
    };
  });
  return JSON.stringify({ cfg: c, rideAt, tierAt, ...r, errors: errors.slice(0, 30) });
}
