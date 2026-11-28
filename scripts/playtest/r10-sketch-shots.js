// Round 10, the sketch lane: every prototype state at every size (CrazyGames' 907 x 510, 800 x 450, 1080 x 607 and
// 1920 x 1080 at DPR 1, and our 1280 x 720 and 390 x 844), plus the owner's pages, with the console read on each.
//   playwright-cli -s=r10-sketch eval "window.__shCfg = { form: 'land', out: 'C:/.../shots/r10/sketch/pages/' }"
//   playwright-cli -s=r10-sketch --raw run-code --filename=scripts/playtest/r10-sketch-shots.js
// form 'land' shoots the landscape sizes in a desk browser; 'tall' the 390 x 844 phone in the mobile config (DPR 2).
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4950/prototypes/r10/', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/sketch/pages/', form: 'land', only: null, tag: '' },
    (await page.evaluate(() => window.__shCfg).catch(() => null)) || {},
  );
  const errors = [];
  let where = '';
  page.on('pageerror', (e) => errors.push(`${where}: pageerror ${String(e).slice(0, 200)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`${where}: ${m.type()} ${m.text().slice(0, 200)}`);
  });
  page.on('requestfailed', (r) => errors.push(`${where}: failed ${r.url().slice(-80)}`));
  const SIZES =
    c.form === 'tall'
      ? [{ id: 'phone', w: 390, h: 844, input: 'touch' }]
      : [
          { id: '1280', w: 1280, h: 720, input: 'keys' },
          { id: '907', w: 907, h: 510, input: 'keys' },
          { id: '800', w: 800, h: 450, input: 'touch' },
          { id: '1080', w: 1080, h: 607, input: 'touch' },
          { id: '1920', w: 1920, h: 1080, input: 'keys' },
        ];
  const SCREENS = [
    ...['quiet', 'pass', 'duel', 'lantern', 'setpiece', 'combo', 'bank', 'near'].map((s) => ['hud', s, `page=hud&s=${s}`]),
    ...['steer', 'crouch', 'jump', 'good', 'lantern', 'boost', 'land'].map((s) => ['teach', s, `page=teach&s=${s}`]),
    ...['first', 'fifth', 'fiftieth'].map((s) => ['results', s, `page=results&s=${s}`]),
    ['results', 'first-details', 'page=results&s=first&details'],
    ['results', 'fiftieth-details', 'page=results&s=fiftieth&details'],
  ];
  const shots = [];
  for (const z of SIZES) {
    await page.setViewportSize({ width: z.w, height: z.h });
    for (const [pg, st, qs] of SCREENS) {
      const name = `${pg}-${st}-${z.id}${c.tag}`;
      if (c.only && !c.only.some((o) => name.includes(o))) continue;
      where = name;
      await page.goto(`${c.base}screen.html?${qs}&input=${z.input}`);
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(pg === 'results' ? 1700 : 700);
      await page.screenshot({ path: `${c.out}${name}.jpg`, type: 'jpeg', quality: 90 });
      // What a player reads: the visible words, and anything cut off or off screen.
      const m = await page.evaluate(() => {
        const vw = innerWidth;
        const vh = innerHeight;
        const out = [];
        const clipped = [];
        for (const el of document.querySelectorAll('body *')) {
          if (!(el instanceof HTMLElement) || el.closest('.k-sr')) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' && !el.matches('.res-sheet, .v-list, .tbl-wrap')) clipped.push(el.className);
          if (r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1) if (!el.matches('.scene, .zones, .zone, .pool, .hud, .res, #screen')) clipped.push(`off:${el.className}`);
        }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          const p = n.parentElement;
          if (!p || p.closest('.k-sr') || !n.textContent.trim()) continue;
          out.push(n.textContent.trim());
        }
        const small = [];
        for (const el of document.querySelectorAll('body *')) {
          if (!(el instanceof HTMLElement) || el.closest('.k-sr')) continue;
          if ([...el.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) {
            const fs = parseFloat(getComputedStyle(el).fontSize);
            if (fs < 11) small.push(`${el.className}:${fs}`);
          }
        }
        const targets = [];
        for (const b of document.querySelectorAll('button')) {
          const r = b.getBoundingClientRect();
          if (r.width && (r.width < 44 || r.height < 44)) targets.push(`${b.className}:${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return { words: out.join(' ').split(/\s+/).filter(Boolean).length, text: out.join(' | '), clipped: [...new Set(clipped)], small, targets };
      });
      shots.push({ name, ...m });
    }
  }
  // The owner's pages, whole.
  if (!c.only) {
    for (const p of ['index', 'hud/index', 'first-minute/index', 'results/index', 'cards/index']) {
      where = p;
      const vw = c.form === 'tall' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
      await page.setViewportSize(vw);
      await page.goto(`${c.base}${p}.html`);
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${c.out}page-${p.replace('/index', '')}-${c.form}.png`, fullPage: true });
    }
  }
  await page.goto('about:blank');
  return JSON.stringify({ form: c.form, shots, errors });
}
