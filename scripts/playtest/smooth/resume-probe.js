// Round 10, the smooth lane (P4): a tab switch and an ad in the middle of a run, and what the run does coming back. On
// the dev server or a release (`?platform=mock`, the tier given): a run ridden by the coverage mode's pilot; at 6 s the
// page is hidden as a tab switch hides it (document.hidden and visibilitychange, then the page frozen with CDP's
// lifecycle state for `hideS`, as a background tab's timers and frames stop), shown again, and the pause the hide
// opened is closed; at 14 s an ad plays over the run (the platform's adPlaying hook, `adS`). Every frame's interval
// and the sim's tick around each, the frames over 50 ms after each resume, and the console.
//   playwright-cli -s=r10-smooth eval "window.__resumeCfg = { q: '&debug&tier=medium' }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/resume-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '&debug&tier=medium', hideS: 5, adS: 4 }, (await page.evaluate(() => window.__resumeCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const cdp = await page.context().newCDPSession(page);
  await page.addInitScript(() => {
    const R = (window.__R = { d: [], mark: [] });
    let last = performance.now();
    const f = (t) => {
      const a = window.__gs;
      const sim = a && a.run && a.run.sim;
      R.d.push([+(t / 1000).toFixed(3), +(t - last).toFixed(1), a ? a.phase : 'boot', sim ? sim.tick : -1]);
      last = t;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await page.goto(`${c.base}?platform=mock${c.q}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming, null, { timeout: 120000, polling: 100 });
  await page.waitForTimeout(1500);
  await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
  await page.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 50 });
  await page.evaluate(() => {
    const a = window.__gs;
    const sim = a.run.sim;
    const cc = sim.course;
    a.run.input = { sample: () => { const s = sim.s; if (!s.grounded) return { steer: 4, action: false }; const look = s.z + 4 + s.speed * 0.35; const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08; return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false }; } };
  });
  const mark = (k) => page.evaluate((k) => window.__R.mark.push([k, +(performance.now() / 1000).toFixed(3), window.__gs.run ? window.__gs.run.sim.tick : -1, window.__gs.phase]), k);
  await page.waitForTimeout(6000);
  // The tab switch.
  await mark('hide');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch((e) => errors.push('freeze: ' + e.message));
  // (run-code has no setTimeout; Playwright's own wait runs on its side, not in the frozen page.)
  await page.waitForTimeout(c.hideS * 1000);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch((e) => errors.push('thaw: ' + e.message));
  await page.evaluate(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await mark('shown');
  await page.waitForTimeout(1200);
  // The pause the hide opened, closed as the player would (P).
  await page.keyboard.press('KeyP');
  await mark('unpaused');
  await page.waitForTimeout(6000);
  // An ad over the run.
  await mark('ad');
  await page.evaluate(() => window.__gs.platform.hooks?.adPlaying?.(true));
  await page.waitForTimeout(c.adS * 1000);
  await page.evaluate(() => window.__gs.platform.hooks?.adPlaying?.(false));
  await mark('adDone');
  await page.waitForTimeout(4000);
  await mark('end');
  const r = await page.evaluate(() => window.__R);
  const after = (k, s = 2) => {
    const m = r.mark.find((x) => x[0] === k);
    if (!m) return null;
    const fr = r.d.filter((x) => x[0] >= m[1] && x[0] <= m[1] + s);
    return { at: m[1], tick: m[2], phase: m[3], frames: fr.length, over50: fr.filter((x) => x[1] > 50).map((x) => x[1]), maxDt: Math.max(0, ...fr.map((x) => x[1])) };
  };
  return JSON.stringify({ cfg: c, marks: r.mark, hide: after('hide', 0.5), shown: after('shown'), unpaused: after('unpaused'), ad: after('ad', c.adS), adDone: after('adDone'), errors: errors.slice(0, 20) });
}
