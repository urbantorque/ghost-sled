// Round 12, R0 (the run's arc): the prototypes' frames. For each moment in prototypes/r12/lists/<form>-r0.json it
// opens the stage at the size the still was shot at, as the game drew it (Today) and with R0's words (R0), shoots both
// and reads the console. Driven by r12-r0-proto.sh under the browser slot (playwright-cli run-code).
// Config from window.__r0p: { base, out, form, items: [{ s, vw, vh }] }.
async (page) => {
  const c = (await page.evaluate(() => window.__r0p).catch(() => null)) || {};
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const shots = [];
  // The index first: the list of moments, at the form's size.
  await page.goto(`${c.base}prototypes/r12/index.html`);
  await page.waitForFunction(() => document.querySelectorAll('#lists li').length > 0, null, { timeout: 15000, polling: 100 }).catch(() => errors.push('index: no list'));
  await page.screenshot({ path: `${c.out}index.jpg`, type: 'jpeg', quality: 86, fullPage: true }).catch(() => {});
  for (const it of c.items || []) {
    if (it.vw && it.vh) await page.setViewportSize({ width: it.vw, height: it.vh });
    for (const v of ['today', 'r0']) {
      const url = `${c.base}prototypes/r12/arc-stage.html?s=${encodeURIComponent(it.s)}${v === 'r0' ? '&v=r0' : ''}`;
      await page.goto(url);
      await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000, polling: 100 }).catch(() => errors.push(`not ready: ${it.s} ${v}`));
      // (Fonts and the frame's image, then one more frame.)
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }).catch(() => {});
      await page.waitForTimeout(250);
      const file = `${c.out}${it.s}-${v}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 86 }).catch((e) => errors.push('shot ' + file + ': ' + String(e).slice(0, 120)));
      // What the page says, for the notes (the moment's own words, read back).
      const words = await page.evaluate(() => {
        const pick = (sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.checkVisibility()).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
        return { card: pick('.gs-stage > .gs-card, .gs-card.gs-done'), mo: pick('.gs9-mo') };
      }).catch(() => null);
      shots.push({ s: it.s, v, file, words });
    }
  }
  return JSON.stringify({ shots, errors });
}
