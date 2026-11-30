// Round 11, teach0: the prototype pages shot as frames (prototypes/r11/stage.html), one per entry of a list, each with
// the words a player would read on it. Run by r11-teach-protoshots.sh in one headless browser at the list's size.
// The list is a JSON file the dev server serves (`list`, a path under the site): [{ "name": "...", "q": "s=...&v=map&..." }].
// Frames go to `out` as <name>.jpg; the words come back in the run's JSON.
//   playwright-cli -s=r11-teach0 eval "window.__t11p = { base: 'http://127.0.0.1:4910/', list: 'prototypes/r11/lists/keys.json', out: 'C:/.../' }"
//   playwright-cli -s=r11-teach0 --raw run-code --filename=scripts/playtest/r11-teach-protoshots.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', list: '', out: '', only: '' }, (await page.evaluate(() => window.__t11p).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 240));
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url().slice(0, 200)}`);
  });
  await page.goto(c.base + c.list, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const list = JSON.parse(await page.evaluate(() => document.body.innerText));
  const WORDS = () => {
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || el.closest('.gs-sr') || el.closest('[inert]') || el.closest('svg') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      let a = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
      if (a < 0.15) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.bottom < 0 || r.right < 0 || r.left > innerWidth || r.top > innerHeight) continue;
      out.push(t);
    }
    return out.join(' / ');
  };
  const res = [];
  for (const s of list) {
    if (c.only && !s.name.includes(c.only)) continue;
    const t0 = Date.now();
    await page.goto(`${c.base}prototypes/r11/stage.html?${s.q}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const ok = await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${c.out}${s.name}.jpg`, type: 'jpeg', quality: 88 });
    res.push({ name: s.name, ok, ms: Date.now() - t0, words: await page.evaluate(WORDS).catch(() => '') });
  }
  return JSON.stringify({ shots: res, errors });
}
