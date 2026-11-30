// Round 10, the load3 lane (notes/r10-load3.md): how long a switch's travel veil stands, builds side by side,
// interleaved (the order turns each round). Each switch is a fresh page on a mid-50 save opened on `from`: the title up
// and held `hold` ms (the idle queue's chunks in), then the title's chip for the mountain named, and the veil timed from
// the click to the veil hidden again. The page's frames meanwhile are kept: the longest, and how many ran over 50 and
// 100 ms. The HTTP cache is kept (a return visit, as most switches are), the save put back each load.
//   playwright-cli -s=r10-load3 eval "window.__swCfg = { builds: { cut: 'http://127.0.0.1:4926/cut/', load3: 'http://127.0.0.1:4926/load3/' }, save: '<save json path>', from: 'pinecrest', to: ['gablefall', 'ember'], rounds: 2 }"
//   playwright-cli -s=r10-load3 --raw run-code --filename=scripts/playtest/r10-load3-switch.js > out.json
async (page) => {
  const c = Object.assign({ builds: {}, save: '', from: 'pinecrest', to: ['gablefall', 'ember', 'oldrun', 'lanternfall'], rounds: 2, hold: 3000, query: '?platform=mock' }, (await page.evaluate(() => window.__swCfg).catch(() => null)) || {});
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  const names = { pinecrest: 'Pinecrest', frostfang: 'Frostfang', ember: 'Ember', sakura: 'Sakura', lanternfall: 'Lanternfall', oldrun: 'Old Run', gullhaven: 'Gullhaven', gablefall: 'Gablefall' };
  await page.addInitScript(() => {
    const F = (window.__swF = []);
    const tick = (now) => {
      F.push(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // The save, read once through a route (the page cannot read the disk).
  const anyBase = Object.values(c.builds)[0];
  await page.goto(anyBase + c.query, { timeout: 120000 }).catch(() => {});
  await page.route('**/__r10-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
  const raw = await page.evaluate(() => fetch('./__r10-save.json').then((x) => x.text()));
  await page.unroute('**/__r10-save.json');
  const save = JSON.parse(raw);
  save.mountain = c.from;
  const saveText = JSON.stringify(save);
  const load = async (base) => {
    await page.goto(base + c.query, { timeout: 120000 });
    await page.evaluate((s) => localStorage.setItem('ghostsled.save.v1', s), saveText);
    await page.goto(base + c.query, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]') && !document.querySelector('.gs-t-veil:not([hidden])'), null, { timeout: 120000, polling: 50 });
  };
  // A fresh browser's first loads stall: each origin once, untimed.
  for (const base of Object.values(c.builds)) await load(base).catch(() => {});
  const rows = [];
  const names2 = Object.keys(c.builds);
  for (let r = 0; r < c.rounds; r++) {
    const order = r % 2 ? [...names2].reverse() : names2;
    for (const to of c.to)
      for (const name of order) {
        const before = msgs.length;
        await load(c.builds[name]);
        await page.waitForTimeout(c.hold);
        const t0 = await page.evaluate(() => performance.now());
        await page.locator('button.gs9-chip', { hasText: names[to] }).first().click({ timeout: 10000 });
        await page.waitForFunction(() => document.querySelector('.gs-t-veil:not([hidden])'), null, { timeout: 5000, polling: 16 }).catch(() => {});
        const t1 = await page
          .waitForFunction(() => (document.querySelector('.gs-t-veil:not([hidden])') ? null : performance.now()), null, { timeout: 60000, polling: 16 })
          .then((h) => h.jsonValue());
        const m = await page.evaluate(([t0, t1]) => {
          const F = window.__swF;
          const d = [];
          for (let i = 1; i < F.length; i++) if (F[i] > t0 && F[i] <= t1 + 50) d.push(F[i] - F[i - 1]);
          return { mountain: window.__gs.mountain.id, longest: d.length ? Math.round(Math.max(...d)) : null, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length };
        }, [t0, t1]);
        rows.push({ build: name, round: r, to, veil: Math.round(t1 - t0), ...m, msgs: msgs.slice(before) });
      }
  }
  const med = (a) => {
    const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y);
    return s.length ? s[Math.floor((s.length - 1) / 2)] : null;
  };
  const summary = {};
  for (const name of names2)
    for (const to of c.to) {
      const R = rows.filter((x) => x.build === name && x.to === to);
      summary[`${name} ${to}`] = { veil: R.map((x) => x.veil), longest: R.map((x) => x.longest), over100: R.map((x) => x.over100), reached: R.every((x) => x.mountain === to), med: med(R.map((x) => x.veil)) };
    }
  await page.goto('about:blank');
  return JSON.stringify({ cfg: { ...c, save: '(given)' }, summary, rows }, null, 1);
}
