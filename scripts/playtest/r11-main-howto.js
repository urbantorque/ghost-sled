async (page) => {
  // Round 11, the main lane at qa's merge (DECISIONS 444): How to Ride from Settings on a save twenty runs in, opened by
  // the mouse and then read by the keys: its rows as each way shows them, and a frame of each. The keys' frame shows the
  // one-letter caps as pills and the drift row's Space and D. playwright-cli run-code; window.__htCfg = { base, out }.
  const c = await page.evaluate(() => window.__htCfg || {});
  const base = c.base || 'http://127.0.0.1:4939/';
  const out = c.out || 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/main/howto';
  const logs = [];
  page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  await page.goto(`${base}?debug&save=novice-20&platform=mock`);
  await page.waitForTimeout(9000);
  const rows = () => page.evaluate(() => {
    const sheet = document.querySelector('.gs-howto');
    const vis = (e) => e.checkVisibility();
    return Array.from(document.querySelectorAll('.gs-ht-row')).map((r) => {
      const name = r.querySelector('.gs-ht-name')?.textContent ?? '';
      const said = Array.from(r.querySelectorAll('.gs-ht-said .gs-ht-way')).filter(vis).map((e) => e.textContent).join(' / ');
      const caps = Array.from(r.querySelectorAll('.gs-ht-g .gs-ht-way')).filter(vis).flatMap((w) => Array.from(w.querySelectorAll('.gs-kbd')).map((k) => {
        const b = k.getBoundingClientRect();
        return `${k.textContent} ${Math.round(b.width)}x${Math.round(b.height)}`;
      }));
      const g = r.querySelector('.gs-ht-g');
      const over = g ? g.scrollWidth > g.clientWidth + 1 : false;
      return { name, said, caps, glyphOverflow: over };
    }).concat(sheet ? [] : [{ name: 'no sheet' }]);
  });
  const root = () => page.evaluate(() => document.querySelector('.gs-ui')?.className ?? '');
  const door = page.locator('[data-fk="door-settings"]').first();
  await door.hover();
  await page.waitForTimeout(300);
  await door.click();
  await page.waitForTimeout(1200);
  await page.locator('.gs9-sheet [data-fk="s-howto"]').first().click();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}-mouse.png` });
  const mouse = { root: await root(), rows: await rows() };
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}-keys.png` });
  const keys = { root: await root(), rows: await rows() };
  return JSON.stringify({ mouse, keys, logs }, null, 1);
}
