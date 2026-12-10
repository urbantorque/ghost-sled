// Round 12, the b1 lane (notes/r12-b1.md): the settings page's vibration row, by keys, by pad and by touch, at 1280x720,
// 907x510 and 800x450 (and a phone, 390x844), on the UI harness (ui-harness.html?s=settings, the real UI over a painted
// scene). Touch is a context of its own (a coarse pointer and touch, as a phone's browser reports them), in the same
// browser. Each: a frame, whether the row is shown, its words, and the console.
//   playwright-cli -s=r12-b1 eval "window.__jobCfg = { base, out }"
//   playwright-cli -s=r12-b1 --raw run-code --filename=scripts/playtest/r12-b1-row.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4952/', out: '' }, (await page.evaluate(() => window.__jobCfg).catch(() => null)) || {});
  const errors = [];
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${String(e).slice(0, 300)}`));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push(`${tag} ${m.type()}: ${m.text().slice(0, 300)}`);
    });
  };
  watch(page, 'desk');
  const sizes = [[1280, 720], [907, 510], [800, 450], [390, 844]];
  const out = [];
  const read = (p) =>
    p.evaluate(() => {
      const row = document.querySelector('.gs9-set-rumble');
      if (!row) return { row: false };
      const cs = getComputedStyle(row);
      const r = row.getBoundingClientRect();
      return { row: true, shown: cs.display !== 'none' && r.height > 0, text: row.textContent.trim().replace(/\s+/g, ' '), buzz: row.classList.contains('gs9-set-buzz'), box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], inView: r.bottom <= innerHeight && r.top >= 0, vibrate: typeof navigator.vibrate === 'function', coarse: matchMedia('(pointer: coarse)').matches };
    });
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    for (const mode of ['keyboard', 'gamepad']) {
      await page.goto(`${c.base}ui-harness.html?s=settings&mode=${mode}&bare=1`);
      await page.waitForTimeout(1500);
      // (By keys, the focus walked down to the row: what a pad or keyboard player lands on.)
      if (mode === 'gamepad') for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${c.out}row-${w}x${h}-${mode}.png` });
      out.push({ size: `${w}x${h}`, mode, ...(await read(page)), focused: await page.evaluate(() => (document.activeElement ? document.activeElement.textContent.trim().slice(0, 40) : null)) });
    }
    const ctx = await page.context().browser().newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const tp = await ctx.newPage();
    watch(tp, `touch ${w}x${h}`);
    await tp.goto(`${c.base}ui-harness.html?s=settings&mode=touch&bare=1`);
    await tp.waitForTimeout(1500);
    await tp.screenshot({ path: `${c.out}row-${w}x${h}-touch.png` });
    const r = await read(tp);
    // (A tap on it: the setting turns, as a pad's press does.)
    let after = null;
    if (r.shown) {
      await tp.tap('.gs9-set-rumble');
      await tp.waitForTimeout(300);
      after = (await read(tp)).text;
      await tp.screenshot({ path: `${c.out}row-${w}x${h}-touch-tapped.png` });
    }
    out.push({ size: `${w}x${h}`, mode: 'touch', ...r, afterTap: after });
    await ctx.close();
  }
  // (The critics' review: a touch screen whose browser has no vibration, as iOS Safari: the row is not shown.)
  const nctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await nctx.addInitScript(() => {
    try {
      delete Navigator.prototype.vibrate;
    } catch {}
  });
  const np = await nctx.newPage();
  watch(np, 'touch no-vibrate 390x844');
  await np.goto(`${c.base}ui-harness.html?s=settings&mode=touch&bare=1`);
  await np.waitForTimeout(1500);
  await np.screenshot({ path: `${c.out}row-390x844-touch-novibrate.png` });
  out.push({ size: '390x844', mode: 'touch, no vibrate', ...(await read(np)) });
  await nctx.close();
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ out, errors });
}
