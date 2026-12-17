// Round 12, q4: the stills of q4's changes, in the page playwright-cli holds (its config's size). Guarded by
// scripts/r12/q4-looks.sh (q4-guard.sh: the release on 4956, the dev server on 4957).
//   window.__q4l = { base, out, tag, mode, ... }
// - mode 'held' (item 8): the release at `base`, a save put in first (`saveFile`, through a blank page of the origin, as
//   m2b-sends.js does), `?debug&autoride=1&m=<m>`; once the run is up the sled is held on the safe line at `z` riding at
//   30 m/s (m2b-sends.js's pin), and after `ms` a still, with what the particles and the moment kit draw read beside it.
// - mode 'details' (item 1): the overlay harness (ui-harness.html) on the dev server, a results scenario; Details opened
//   and closed by the pointer (or a tap), then Space: whether Run again came (the harness logs onRunAgain) and where
//   focus stood; then the same by keys (Tab to Details, Enter, Escape): focus back on Details. Stills at each step.
// - mode 'room' (item 1, the critic's M1 and M2): the harness's title (`scenario`, title-ladder), its Progress door
//   opened and closed by the pointer, then Space: where focus stood (the title's Ride) and whether a ride came (onRide);
//   then by keys (Tab to the door, Enter, Escape): focus back on the door.
// - mode 'line' (item 7): the harness's live HUD, a line put on the callout slot with the real Fx ("The crash slowed
//   you" and the step words it stands in for), a still of each.
// The console's errors and warnings are kept.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4956/', out: '', tag: 'q4', mode: 'held', m: 0, z: 600, ms: 4000, saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json', scenario: 'results-finish', touch: false }, (await page.evaluate(() => window.__q4l).catch(() => null)) || {});
  const msgs = [];
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ type: 'pageerror', text: String(e).slice(0, 300) }));
  const wait = (ms) => page.waitForTimeout(ms);
  const shots = [];
  const shot = async (name) => {
    const f = `${c.out}${c.tag}-${name}.png`;
    await page.screenshot({ path: f });
    shots.push(f);
  };
  const out = { tag: c.tag, mode: c.mode, steps: [] };
  if (c.mode === 'held') {
    await page.route('**/__q4-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
    await page.goto(c.base + '__q4-blank', { timeout: 60000 }).catch(() => {});
    await page.unroute('**/__q4-blank');
    await page.route('**/__q4-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('/__q4-save.json').then((x) => x.text()));
    await page.unroute('**/__q4-save.json');
    await page.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('ghostsled.save.v1', sv);
    }, save);
    await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
    await page.evaluate((z) => {
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const q = rr.sim.s;
          const cc = rr.sim.course;
          q.z = z;
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2;
          q.vz = 30;
          q.vy = 0;
          q.speed = 30;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        requestAnimationFrame(pin);
      };
      pin();
    }, c.z);
    await wait(c.ms);
    const read = () =>
      page.evaluate(() => {
        const w = window.__gs.world;
        const P = w.particles;
        const K = w.marquee && w.marquee.kit;
        return {
          z: Math.round(window.__gs.run.sim.s.z),
          powder: P ? P.powder.points.geometry.drawRange.count : -1,
          glow: P ? P.glow.points.geometry.drawRange.count : -1,
          kitGlows: K ? K.gGeo.instanceCount : -1,
          kitDecals: K ? K.decals.count : -1,
          kitPools: K ? K.pools.map((p) => p.mesh.count) : [],
        };
      });
    out.steps.push({ at: 'held', ...(await read()) });
    await shot('held');
    out.steps.push({ at: 'after the still', ...(await read()) });
  } else if (c.mode === 'details' || c.mode === 'line' || c.mode === 'room') {
    await page.goto(`${c.base}ui-harness.html?s=${c.mode === 'line' ? 'hud-live' : c.scenario}&mode=${c.touch ? 'touch' : 'mouse'}&bare=1`, { timeout: 120000 });
    await wait(c.mode === 'line' ? 3000 : 7000);
    // (Round 12, q4, the critic's M2: what holds focus, by its tag, class, focus key, role and words.)
    const focus = () => page.evaluate(() => {
      const a = document.activeElement;
      if (!a) return 'none';
      const cls = String(a.className || '').split(' ').filter(Boolean).slice(0, 2).join('.');
      const fk = a.dataset && a.dataset.fk ? ' fk=' + a.dataset.fk : '';
      const role = a.getAttribute && a.getAttribute('role') ? ' role=' + a.getAttribute('role') : '';
      const vis = a.matches && a.matches(':focus-visible') ? ' ring' : '';
      return a.tagName + (cls ? '.' + cls : '') + fk + role + vis + (a.textContent ? ' "' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) + '"' : '');
    });
    const calls = () => page.evaluate(() => window.__calls.slice());
    if (c.mode === 'room') {
      await shot('title');
      const door = page.locator('[data-fk="door-progress"]').first();
      const doors = await page.evaluate(() => Array.from(document.querySelectorAll('[data-fk^="door-"]')).map((d) => d.dataset.fk));
      out.steps.push({ at: 'doors', doors });
      await door.click({ timeout: 15000 });
      await wait(1500);
      await shot('room-open');
      out.steps.push({ at: 'room open', focus: await focus() });
      const close = page.locator('.gs9-room').getByRole('button', { name: /close|back|done/i }).first();
      await close.click();
      await wait(900);
      out.steps.push({ at: 'room closed by pointer', focus: await focus() });
      await shot('room-closed');
      const n0 = (await calls()).length;
      await page.keyboard.press('Space');
      await wait(700);
      const after = (await calls()).slice(n0);
      out.steps.push({ at: 'Space', rode: after.some((x) => /onRide/.test(x)), roomOpen: await page.locator('.gs9-room').first().isVisible().catch(() => false), calls: after.slice(0, 6) });
      await shot('room-space');
      await page.reload();
      await wait(7000);
      let found = false;
      for (let i = 0; i < 30 && !found; i++) {
        await page.keyboard.press('Tab');
        found = await page.evaluate(() => (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.fk) === 'door-progress');
      }
      out.steps.push({ at: 'tabbed to the door', found });
      await page.keyboard.press('Enter');
      await wait(1500);
      out.steps.push({ at: 'room open by key', focus: await focus() });
      await page.keyboard.press('Escape');
      await wait(900);
      out.steps.push({ at: 'room closed by Escape', focus: await focus() });
      await shot('room-keys-closed');
    } else if (c.mode === 'details') {
      // (Landed: a tap or a key lands the sequence; a click on the scene's empty middle.)
      await shot('results');
      const det = page.getByRole('button', { name: /^Details/ }).first();
      if (c.touch) await det.tap();
      else await det.click();
      await wait(900);
      await shot('details-open');
      out.steps.push({ at: 'details open', focus: await focus() });
      const close = page.locator('.gs9-sheet').getByRole('button', { name: /close|back|done/i }).first();
      if (c.touch) await close.tap();
      else await close.click();
      await wait(900);
      out.steps.push({ at: 'closed by ' + (c.touch ? 'tap' : 'pointer'), focus: await focus() });
      await shot('details-closed');
      if (!c.touch) {
        const n0 = (await calls()).length;
        await page.keyboard.press('Space');
        await wait(700);
        const after = (await calls()).slice(n0);
        out.steps.push({ at: 'Space', ranAgain: after.some((x) => /onRunAgain/.test(x)), detailsOpen: await page.locator('.gs9-sheet').first().isVisible().catch(() => false), calls: after.slice(0, 6) });
        await shot('space');
        // By keys: reload, Tab to Details, Enter, Escape.
        await page.reload();
        await wait(7000);
        let found = false;
        for (let i = 0; i < 20 && !found; i++) {
          await page.keyboard.press('Tab');
          found = await page.evaluate(() => /^Details/.test((document.activeElement && document.activeElement.textContent || '').trim()));
        }
        out.steps.push({ at: 'tabbed to Details', found });
        await page.keyboard.press('Enter');
        await wait(900);
        await page.keyboard.press('Escape');
        await wait(900);
        out.steps.push({ at: 'closed by Escape', focus: await focus() });
        await shot('keys-closed');
      }
    } else {
      // The live HUD's callout slot through the real Fx.
      const lines = c.lines || ['The crash slowed you', '2\u00a0riders passed you'];
      for (let i = 0; i < lines.length; i++) {
        const ok = await page.evaluate((t) => {
          const ui = window.__ui;
          const fx = ui && (ui.fx || (ui.run && ui.run.fx));
          if (!fx) return 'no fx';
          fx.side({ text: t, tone: 'normal', key: 'q4-' + t, by: true });
          return 'ok';
        }, lines[i]);
        await wait(500);
        out.steps.push({ at: 'line', text: lines[i], ok });
        await shot('line-' + i);
        await wait(2500);
      }
    }
  }
  out.shots = shots;
  out.console = msgs.slice(0, 30);
  return JSON.stringify(out);
}
