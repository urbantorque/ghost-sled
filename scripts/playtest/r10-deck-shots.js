// Round 10, the deck lane: frames of the screens outside the run at one save stage, on the dev server with a save
// fixture, for looking at (the words' bars are r10-words-runs.js and r10-plain.ts). The title, each door's room and the
// views pushed in them, the books, the garage and its shelves, settings, the pause card, and the console.
//   playwright-cli -s=r10-deck eval "window.__dk = { stage: 'mid-5', base: 'http://127.0.0.1:4960/', out: 'C:/.../shots/r10/deck/desk' }"
//   playwright-cli -s=r10-deck --raw run-code --filename=scripts/playtest/r10-deck-shots.js
// It prints one JSON line: the frames written and any console errors.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4960/', stage: 'mid-5', out: '', tier: 'high', pause: true }, (await page.evaluate(() => window.__dk).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 240)); });
  const shots = [];
  // (Each frame's words too, as r10-words-runs.js keeps them, so r10-plain.ts can read these captures: the page's
  // innerText lines, and each visible button's own words.)
  const texts = {};
  const words = () =>
    page.evaluate(() => {
      const vis = (el) => {
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.15) return false;
        }
        return true;
      };
      // (A sheet's own words where one is up: the top visible sheet, not the title made inert under it, so a reader
      // reads what the sheet says, each line in order and as often as it shows.)
      const sheets = [...document.querySelectorAll('.gs9-sheet')].filter((e) => vis(e) && !e.closest('[inert]') && e.getBoundingClientRect().width > 0);
      const top = sheets[sheets.length - 1] ?? document.body;
      const lines = top.innerText.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const controls = [];
      for (const b of document.querySelectorAll('button, [role="button"]')) {
        if (!vis(b) || b.closest('[inert]')) continue;
        const r = b.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > innerHeight) continue;
        const main = [];
        const why = [];
        const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          const t = n.nodeValue.replace(/\s+/g, ' ').trim();
          const el = n.parentElement;
          if (!t || !el || el.closest('kbd, .gs-sr') || !vis(el)) continue;
          (el.closest('[class*="-why"]') ? why : main).push(t);
        }
        const text = main.join(' ').trim();
        if (text || why.length) controls.push({ text, why: why.join(' '), aria: b.getAttribute('aria-label') || '' });
      }
      return { lines, controls };
    }).catch(() => ({ lines: [], controls: [] }));
  const shot = async (name) => {
    const p = `${c.out}/${c.stage}-${name}.png`;
    await page.screenshot({ path: p }).catch((e) => errors.push(`shot ${name}: ${String(e).slice(0, 120)}`));
    texts[name] = await words();
    shots.push(name);
  };
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 100 }).catch(() => {});
  const press = async (fk) => { const el = await page.$(`[data-fk="${fk}"]`); if (el && (await el.isVisible().catch(() => false))) { await el.click().catch(() => {}); return true; } return false; };
  const back = async (ms = 700) => { await page.keyboard.press('Backspace'); await page.waitForTimeout(ms); };
  await page.goto(`${c.base}?debug&save=${c.stage}&tier=${c.tier}`);
  await phase('title');
  await page.waitForTimeout(3500);
  await shot('title');
  for (const door of ['events', 'progress']) {
    if (!(await press(`door-${door}`))) continue;
    await page.waitForTimeout(1500);
    await shot(`room-${door}`);
    if (door === 'progress') {
      for (const v of ['twelve', 'medals', 'almanac', 'album']) {
        if (!(await press(v))) continue;
        await page.waitForTimeout(1400);
        await shot(`view-${v}`);
        if (v === 'medals') {
          const b = await page.$('[data-fk^="board-"]');
          if (b) { await b.click().catch(() => {}); await page.waitForTimeout(1200); await shot('view-board'); await back(); }
        }
        if (v === 'album') {
          const b = await page.$('[data-fk^="album-"]');
          if (b) { await b.click().catch(() => {}); await page.waitForTimeout(1200); await shot('view-album-page'); await back(); }
        }
        await back();
      }
    } else if (await press('league')) { await page.waitForTimeout(1200); await shot('view-league'); await back(); }
    await back(900);
  }
  if (await press('door-garage')) {
    await page.waitForTimeout(4000);
    await shot('garage');
    const tabs = await page.$$eval('[data-fk^="g-tab-"]', (els) => els.map((e) => e.getAttribute('data-fk')));
    for (const t of tabs.slice(1)) if (await press(t)) { await page.waitForTimeout(800); await shot(`garage-${t.slice(6)}`); }
    await back(1600);
  }
  if (await press('door-settings')) { await page.waitForTimeout(1000); await shot('settings'); await back(900); }
  if (c.pause && (await press('ride'))) {
    await phase('run', 60000);
    await page.waitForTimeout(4000);
    await page.keyboard.press('p');
    await page.waitForTimeout(1200);
    await shot('pause');
    await page.keyboard.press('p');
  }
  return JSON.stringify({ stage: c.stage, tag: c.form ?? 'desk', frames: shots, shots: texts, errors });
}
