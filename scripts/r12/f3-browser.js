// Round 12, f3 (notes/r12-f3.md, "The start with a moved gate"): run 2's start on Lanternfall, whose first gate stands at
// 575 m from run 2 (charms.ts FIRST_GATE_Z), on a release build (vite preview), one headless session, by keys or by
// touch. q1's far-gate path: a first gate past 200 m holds nothing, so the run starts as any other, its reveal and race
// card at the start, and the gate's row whole from three seconds out. The save is the mid-1 fixture's (one run made),
// put in the page's storage before the title loads; ?debug&m=4 picks Lanternfall (a release reads ?m behind ?debug).
// Nothing is evaluated in the page between the title's load and the press that starts the run (an evaluate is a
// gesture). The rider's hands stay off after the press: the run rides itself down the line through the middle arch.
// Stills: the title, the start, each second to 9 s, the gate's row as it stands (three seconds out at the sled's
// speed), 2.5 s and 1.5 s out, the arches, and 3 s past them; at each, the words on screen. And what the console said.
//   playwright-cli -s=r12-f3 open --config=.playwright/cli-headless.config.json
//   playwright-cli -s=r12-f3 eval "window.__f3Cfg = { base: 'http://127.0.0.1:4934/', out: '.../keys/', mode: 'keys', save: {...} }"
//   playwright-cli -s=r12-f3 --raw run-code --filename=scripts/r12/f3-browser.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4934/', out: 'shots/r12/f3/browser/', mode: 'keys', save: null }, (await page.evaluate(() => window.__f3Cfg).catch(() => null)) || {});
  const msgs = [];
  let at = 'load';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { mode: c.mode, stills: [], run: null, msgs };
  const wait = (ms) => page.waitForTimeout(ms);
  // The words on screen: every visible element's own text that is not the canvas's.
  const words = () =>
    page.evaluate(() => {
      const seen = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.children.length || !el.textContent || !el.textContent.trim()) continue;
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width < 1 || r.height < 1 || st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < 0.05) continue;
        let o = 1;
        for (let p = el; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
        if (o < 0.05) continue;
        seen.push(el.textContent.replace(/\s+/g, ' ').trim());
      }
      return [...new Set(seen)].slice(0, 40);
    }).catch(() => []);
  const simNow = () =>
    page.evaluate(() => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      if (!sim) return null;
      const q = sim.charmGates[0];
      return { tick: sim.tick, z: sim.s.z, speed: sim.s.speed, w: sim.w, firstRun: sim.config.firstRun === true, gate: q ? { z: q.z, lane: q.lane, offers: q.offers } : null, hold: !!g.startHold, phase: g.phase, seed: sim.config.seed, crashed: sim.s.crashed };
    }).catch(() => null);
  const still = async (name) => {
    const file = `${c.mode}-${name}.png`;
    await page.screenshot({ path: `${c.out}${file}` }).catch(() => {});
    out.stills.push({ name, file, sim: await simNow(), words: await words() });
  };

  // The save (one run made) goes in before the origin's first load, by an init script, not an evaluate (the title's page
  // has no gesture before the press). It must be there on the first load: the platform's storage (the SDK's data, kept
  // under SDK_DATA_local on a local host) copies the game's localStorage keys once, on its first start, and the game
  // reads its save from there once the platform is up (crazygames.ts migrateToSdkData, app.ts rebind). A save put in
  // after a first load is read at boot and then replaced by the platform's fresh one, a race with the press.
  // The origin is warmed by that first load (a fresh browser's first loads stall).
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  at = 'warm';
  await page.goto(c.base);
  await wait(12000);
  // The title on Lanternfall, then the press.
  at = 'title';
  await page.goto(`${c.base}?debug&m=4`);
  await wait(14000);
  await page.screenshot({ path: `${c.out}${c.mode}-title.png` }).catch(() => {});
  if (c.mode === 'touch') {
    const b = await page.$('.gs9-ride');
    const box = b ? await b.boundingBox() : null;
    if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    else await page.touchscreen.tap(195, 700);
  } else await page.keyboard.press('Space');
  at = 'run';
  // The first frames of the run, then each second to nine.
  let t0 = null;
  for (let k = 0; k < 400 && !t0; k++) {
    const s = await simNow();
    if (s && s.phase === 'run') t0 = s;
    else await wait(100);
  }
  out.run = t0;
  await still('start');
  for (let sec = 1; sec <= 9; sec++) {
    await page.waitForFunction((tk) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.tick >= tk || s.s.crashed || s.finished); }, sec * 60, { timeout: 20000 }).catch(() => {});
    await still(`t${sec}`);
  }
  // The gate's row as it stands whole (three seconds out at the sled's speed, never under 36 m), the arches, and past.
  const gz = t0 && t0.gate ? t0.gate.z : 575;
  await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (z - s.s.z <= Math.max(36, s.s.speed * 3) || s.s.crashed || s.finished); }, gz, { timeout: 60000 }).catch(() => {});
  await still('row');
  await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (z - s.s.z <= Math.max(30, s.s.speed * 2.5) || s.s.crashed || s.finished); }, gz, { timeout: 30000 }).catch(() => {});
  await still('row-in');
  await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (z - s.s.z <= Math.max(18, s.s.speed * 1.5) || s.s.crashed || s.finished); }, gz, { timeout: 30000 }).catch(() => {});
  await still('row-half');
  await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.s.z >= z || s.s.crashed || s.finished); }, gz, { timeout: 30000 }).catch(() => {});
  await still('arches');
  await page.waitForFunction((tk) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.tick >= tk || s.s.crashed || s.finished); }, ((out.stills[out.stills.length - 1].sim || {}).tick || 0) + 180, { timeout: 20000 }).catch(() => {});
  await still('past');
  at = 'end';
  return JSON.stringify(out);
}
