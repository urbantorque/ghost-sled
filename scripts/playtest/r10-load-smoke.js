// Round 10, the load lane: what the seams must not break, on a release build (vite preview), with the console read.
// A first visit: the title up, what the idle queue brings (the sound engine's heavy half, the director, the run's
// worlds, every pool's records, photo mode) and when; a click on Ride and the sound after it; then a mid-50 save's
// title, a switch to each named mountain under the veil, and a Ride on each. Frames are kept for a person to look at.
//   playwright-cli -s=r10-load eval "window.__skCfg = { base: 'http://127.0.0.1:4920/r10-load/', out: 'C:/.../shots/r10/load/smoke/load', save: '<fixture path>' }"
//   playwright-cli -s=r10-load --raw run-code --filename=scripts/playtest/r10-load-smoke.js > out.json
async (page) => {
  const c = Object.assign({ base: '', out: '', save: '', query: '?platform=mock', mountains: ['frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall', 'pinecrest'] }, (await page.evaluate(() => window.__skCfg).catch(() => null)) || {});
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const phase = (p, t = 60000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 });
  const state = () =>
    page.evaluate(() => {
      const a = window.__gs;
      const js = performance.getEntriesByType('resource').filter((e) => /\.js$/.test(e.name));
      const when = (re) => {
        const e = js.find((x) => re.test(x.name.split('/').pop()));
        return e ? Math.round(e.responseEnd) : null;
      };
      return {
        t: Math.round(performance.now()),
        phase: a.phase,
        mountain: a.mountain && a.mountain.id,
        director: !!a.dir,
        runWorlds: !!a.runWorlds,
        photo: !!a.photoMod,
        audioReady: !!(a.audio && a.audio.ready),
        audioCore: !!(a.audio && a.audio.core),
        ghosts: a.ghosts ? a.ghosts.tracks.length : null,
        ghostsReady: a.ghosts ? a.ghosts.tracks.filter((t) => t.ready).length : null,
        chunks: { core: when(/^core-/), director: when(/^director-/), legendworld: when(/^legendworld-/), verbworld: when(/^verbworld-/), photo: when(/^photo-/), lanternworld: when(/^lanternworld-/), pinecrest: when(/^pinecrest-/), gablefall: when(/^gablefall-/) },
        ff: Math.round((performance.getEntriesByName('gs-first-frame')[0] || {}).startTime || 0),
      };
    });
  const out = { first: [], switches: [], msgs };
  // A fresh browser's first loads stall: one untimed load first.
  await page.goto(c.base + c.query, { timeout: 120000 }).catch(() => {});
  await phase('title', 120000).catch(() => {});
  await page.waitForTimeout(1500);
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank');
  // A first visit.
  await page.goto(c.base + c.query, { timeout: 120000 });
  await phase('title');
  out.first.push({ at: 'title', ...(await state()) });
  await page.waitForTimeout(400);
  out.first.push({ at: 'title +0.4 s', ...(await state()) });
  await page.waitForTimeout(2600);
  out.first.push({ at: 'title +3 s', ...(await state()) });
  if (c.out) await page.screenshot({ path: `${c.out}-title.png` });
  await page.locator('[data-fk="ride"]').first().click();
  await phase('run');
  out.first.push({ at: 'run', ...(await state()) });
  await page.waitForTimeout(3000);
  out.first.push({ at: 'run +3 s', ...(await state()) });
  if (c.out) await page.screenshot({ path: `${c.out}-run.png` });
  // A mid-50 save: every mountain open. Each switch goes under the veil, then Ride.
  if (c.save) {
    await page.goto(c.base + c.query, { timeout: 120000 });
    await page.route('**/__r10-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__r10-save.json').then((x) => x.text()));
    await page.unroute('**/__r10-save.json');
    await page.evaluate((s) => localStorage.setItem('ghostsled.save.v1', s), save);
    for (const m of c.mountains) {
      await page.goto(c.base + c.query, { timeout: 120000 });
      await phase('title');
      await page.waitForTimeout(1200);
      const before = msgs.length;
      await page.evaluate((id) => window.__gs.selectMountain(id), m);
      await page.waitForTimeout(2500);
      const at = await state();
      if (c.out) await page.screenshot({ path: `${c.out}-title-${m}.png` });
      await page.locator('[data-fk="ride"]').first().click();
      await phase('run', 30000).catch(() => {});
      await page.waitForTimeout(2500);
      const run = await state();
      if (c.out) await page.screenshot({ path: `${c.out}-run-${m}.png` });
      out.switches.push({ mountain: m, title: at, run, msgs: msgs.slice(before) });
    }
  }
  await page.goto('about:blank');
  return JSON.stringify(out, null, 1);
}
