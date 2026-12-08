// Round 12, R0 (the run's arc): the title a player sees before a run and that run's first six seconds, for the goal
// readers (brief item 3: "a reader shown the title and a run's first five seconds names the run's goal"). For each dev
// fixture in `saves` (the dev server only: `?debug&save=<name>`) it loads the title, keeps a frame and its words, presses
// Ride with the mouse as a desk player does, and keeps a frame and the words on screen at each of `at` seconds into the
// run. Nobody steers: these are a run's first seconds, before a hand would change what is said. Console and page errors
// are kept from each load.
//   playwright-cli -s=r12-r0 eval "window.__r0s = { base: 'http://127.0.0.1:4940/', out: 'C:/.../shots/r12/r0/starts/', saves: ['fresh', 'novice-1'] }"
//   playwright-cli -s=r12-r0 --raw run-code --filename=scripts/playtest/r12-r0-starts.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4940/', out: 'shots/r12/r0/starts/', saves: ['fresh'], tier: 'high', at: [0.5, 1, 1.5, 2, 3, 4, 5, 6] },
    (await page.evaluate(() => window.__r0s).catch(() => null)) || {},
  );
  const errors = [];
  const warns = [];
  page.on('pageerror', (e) => errors.push([Date.now(), String(e).slice(0, 300)]));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push([Date.now(), m.text().slice(0, 300)]);
    else if (m.type() === 'warning') warns.push(m.text().slice(0, 200));
  });
  const WORDS = () => {
    const vw = innerWidth, vh = innerHeight;
    const out = [];
    const tw = document.createTreeWalker(document.querySelector('.gs-ui') || document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || el.closest('.gs-sr') || el.closest('[inert]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.bottom < 0 || r.right < 0 || r.left > vw || r.top > vh) continue;
      out.push(t);
    }
    return out.join(' / ').slice(0, 2000);
  };
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 100 }).then(() => true).catch(() => false);
  const report = { cfg: c, viewport: page.viewportSize(), loads: [] };
  for (const save of c.saves) {
    const L = { save, frames: [], words: {} };
    const dir = `${c.out}${save}/`;
    const shoot = async (name) => {
      await page.screenshot({ path: `${dir}${name}.jpg`, type: 'jpeg', quality: 80 }).catch((e) => (L.note = String(e).slice(0, 120)));
      L.frames.push(`${name}.jpg`);
    };
    const t0 = Date.now();
    await page.goto(`${c.base}?debug&save=${save}&tier=${c.tier}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    L.title = await phase('title');
    await page.waitForFunction(() => { const r = document.querySelector('[data-fk="ride"]'); return r && r.checkVisibility(); }, null, { timeout: 30000 }).catch(() => {});
    L.loadToRideMs = Date.now() - t0;
    await page.waitForTimeout(2500);
    await shoot('title');
    L.words.title = await page.evaluate(WORDS).catch(() => '');
    L.runs = await page.evaluate(() => window.__gs.save.data.runs).catch(() => null);
    const at = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, label: (el.innerText || '').replace(/\s+/g, ' ').trim() };
    }).catch(() => null);
    if (!at) {
      L.note = 'no Ride button';
      report.loads.push(L);
      continue;
    }
    L.ride = at.label;
    await page.mouse.click(at.x, at.y);
    L.run = await phase('run', 60000);
    const tRun = Date.now();
    L.mountain = await page.evaluate(() => (window.__gs.mountain ? window.__gs.mountain.id : null)).catch(() => null);
    for (const s of c.at) {
      const wait = tRun + s * 1000 - Date.now();
      if (wait > 0) await page.waitForTimeout(wait);
      const name = `run-${s.toFixed(1).padStart(4, '0')}s`;
      await shoot(name);
      L.words[name] = await page.evaluate(WORDS).catch(() => '');
    }
    report.loads.push(L);
  }
  report.errors = errors;
  report.warns = warns.slice(0, 30);
  await page.goto('about:blank').catch(() => {});
  return JSON.stringify(report);
}
