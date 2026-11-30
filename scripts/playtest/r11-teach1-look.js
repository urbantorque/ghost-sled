// Round 11, teach1: a look at "How to ride" and the pause card's and Settings' ways into it, on a save that has met
// its first runs' lessons (the mid-5 fixture), with the console kept from the first load. Run by r11-teach1-look.sh.
//   playwright-cli -s=r11-teach1 eval "window.__t11l = { base: 'http://127.0.0.1:4910/', out: 'C:/.../shots/r11/teach1/look/', tag: 'desk', touch: false }"
//   playwright-cli -s=r11-teach1 --raw run-code --filename=scripts/playtest/r11-teach1-look.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', out: 'shots/r11/teach1/look/', tag: 'desk', touch: false, save: 'mid-5', tier: 'medium' }, (await page.evaluate(() => window.__t11l).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300));
  });
  const shots = [];
  const shoot = async (name) => {
    const path = `${c.out}${c.tag}-${name}.png`;
    await page.screenshot({ path }).catch(() => {});
    shots.push(path);
  };
  let cdp = null;
  const tap = async (x, y) => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const press = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: Math.round(b.width), h: Math.round(b.height) };
    }, sel);
    if (!r) return null;
    if (c.touch) await tap(r.x, r.y);
    else await page.mouse.click(r.x, r.y);
    return r;
  };
  const phase = (p, t = 60000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 200 }).then(() => true).catch(() => false);
  const out = { tag: c.tag, viewport: page.viewportSize(), steps: [] };
  await page.goto(`${c.base}?debug&save=${c.save}&tier=${c.tier}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await phase('title', 90000);
  await page.waitForTimeout(3000);
  out.steps.push(['ride', await press('[data-fk="ride"]')]);
  out.steps.push(['run', await phase('run')]);
  await page.waitForTimeout(7000);
  await shoot('run');
  // Pause: P on keys, the pause button on touch.
  if (c.touch) out.steps.push(['pause', await press('.gs-pausebtn')]);
  else await page.keyboard.press('KeyP');
  await page.waitForTimeout(900);
  await shoot('pause');
  out.steps.push(['howto from pause', await press('[data-fk="p-howto"]')]);
  await page.waitForTimeout(900);
  await shoot('howto-pause');
  out.howto = await page.evaluate(() => {
    const s = document.querySelector('.gs-howto');
    if (!s) return null;
    const r = s.getBoundingClientRect();
    const rows = Array.from(s.querySelectorAll('.gs-ht-row')).map((row) => row.innerText.replace(/\s+/g, ' ').trim());
    const small = Array.from(s.querySelectorAll('*')).filter((e) => e.checkVisibility() && e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent.trim().slice(0, 30));
    const body = s.querySelector('.gs9-sheet-body');
    return { box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], rows, small, scrolls: body ? body.scrollHeight > body.clientHeight + 2 : null, focus: document.activeElement ? document.activeElement.className : null };
  });
  // Back, as a player does: the sheet's own Back.
  out.steps.push(['back', await press('[data-fk="close-howto"]')]);
  await page.waitForTimeout(700);
  out.afterBack = await page.evaluate(() => ({ howto: !!document.querySelector('.gs-howto'), pause: !!document.querySelector('.gs9-pause:not(.is-covered)'), focus: document.activeElement ? document.activeElement.getAttribute('data-fk') : null }));
  out.steps.push(['settings', await press('[data-fk="p-settings"]')]);
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const b = document.querySelector('.gs9-settings .gs9-sheet-body');
    if (b) b.scrollTop = b.scrollHeight;
  });
  await page.waitForTimeout(300);
  await shoot('settings');
  out.steps.push(['howto from settings', await press('[data-fk="s-howto"]')]);
  await page.waitForTimeout(900);
  await shoot('howto-settings');
  // Escape (Backspace on a desk) closes it first, and leaves Settings.
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(600);
  out.afterKey = await page.evaluate(() => ({ howto: !!document.querySelector('.gs-howto'), settings: !!document.querySelector('.gs9-settings') && document.querySelector('.gs9-settings').checkVisibility() }));
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(600);
  if (c.touch) await press('[data-fk="resume"]');
  else await page.keyboard.press('KeyP');
  await page.waitForTimeout(800);
  out.resumed = await page.evaluate(() => window.__gs.phase);
  out.errors = errors;
  out.shots = shots;
  return JSON.stringify(out);
}
