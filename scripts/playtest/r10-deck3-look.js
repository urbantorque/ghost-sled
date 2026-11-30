// Round 10, the deck3 lane: frames of the screens whose words this lane changed, to look at (not to count): the title's
// quiet line and the level rewards row that opens Lanternfall, a ride's first seconds (the charm offers line) and its
// HUD at run 21 (the lantern's name and its key cap), the results' reward card and Details' gifts. A save fixture on
// the dev server, the ride the dev server's demo, carried to the line on the safe line as r10-words-runs.js does.
//   playwright-cli -s=r10-deck3 eval "window.__d3 = { base: 'http://127.0.0.1:4965/', out: 'C:/.../shots/r10/deck3/look/', tag: 'desk' }"
//   playwright-cli -s=r10-deck3 --raw run-code --filename=scripts/playtest/r10-deck3-look.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4965/', out: '', tag: 'desk', tier: 'high', save: 'mid-20', demo: 40, title: true }, (await page.evaluate(() => window.__d3).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 100 }).catch(() => {});
  const shot = async (name) => { await page.screenshot({ path: `${c.out}${c.tag}-${name}.png` }).catch((e) => errors.push(`shot ${name}: ${String(e).slice(0, 80)}`)); };
  const press = async (fk) => { const el = await page.$(`[data-fk="${fk}"]`); if (el && (await el.isVisible().catch(() => false))) { await el.click().catch(() => {}); return true; } return false; };
  const esc = async (ms = 800) => { await page.keyboard.press('Escape'); await page.waitForTimeout(ms); };
  const said = [];
  if (c.title) {
    await page.goto(`${c.base}?debug&save=${c.save}&tier=${c.tier}`);
    await phase('title');
    await page.waitForTimeout(4000);
    await shot('title');
    if (await press('door-progress')) {
      await page.waitForTimeout(1600);
      if (await press('almanac')) {
        await page.waitForTimeout(1600);
        const ok = await page.evaluate(() => {
          const row = [...document.querySelectorAll('.gs9-bk-rank')].find((r) => /Lanternfall/.test(r.textContent || ''));
          if (!row) return '';
          row.scrollIntoView({ block: 'center' });
          return row.textContent;
        });
        said.push(`almanac row: ${ok}`);
        await page.waitForTimeout(700);
        await shot('almanac-lanternfall');
        await esc(700);
      }
      await esc(900);
    }
  }
  await page.goto(`${c.base}?debug&save=${c.save}&tier=${c.tier}&demo=${c.demo}`);
  await phase('title');
  await page.waitForTimeout(3000);
  await press('ride');
  await phase('run', 60000);
  const t0 = Date.now();
  for (const [name, at] of [['ride-00.6', 600], ['ride-01.5', 1500], ['ride-03', 3000], ['ride-08', 8000]]) {
    const wait = at - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    await shot(name);
  }
  said.push(`lantern: ${await page.evaluate(() => document.querySelector('.gs-lantern')?.innerText.replace(/\s+/g, ' ') ?? '')}`);
  // The charm offers line, the next time a gate comes up (up to 60 s).
  const gate = await page.waitForFunction(() => { const e = document.querySelector('.gs-call.is-gate'); return !!e && getComputedStyle(e).opacity > 0.5 && e.getBoundingClientRect().width > 0; }, null, { timeout: 60000, polling: 100 }).then(() => true).catch(() => false);
  if (gate) {
    const g0 = Date.now();
    await page.waitForTimeout(250);
    await shot('offers');
    said.push(`offers: ${await page.evaluate(() => { const e = document.querySelector('.gs-call.is-gate'); if (!e) return '(gone)'; const r = e.getBoundingClientRect(); return `${e.innerText.replace(/\s+/g, ' ')} (${Math.round(r.width)}x${Math.round(r.height)} px)`; })}`);
    // How long it stays readable.
    await page.waitForFunction(() => { const e = document.querySelector('.gs-call.is-gate'); return !e || getComputedStyle(e).opacity < 0.5 || e.getBoundingClientRect().width === 0; }, null, { timeout: 15000, polling: 50 }).catch(() => {});
    said.push(`offers shown about ${Date.now() - g0} ms`);
  }
  // Carry the rider to the line on the safe line.
  await page.evaluate(() => {
    window.__pinOn = true;
    const pin = () => {
      const rr = window.__gs.run;
      if (rr && !rr.sim.s.crashed && window.__pinOn) {
        const q = rr.sim.s, cc = rr.sim.course;
        q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
        q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
        q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
      }
      requestAnimationFrame(pin);
    };
    pin();
    const r = window.__gs.run; r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
  });
  await phase('results', 90000);
  await page.evaluate(() => { window.__pinOn = false; });
  await page.waitForTimeout(5000);
  await shot('results');
  if (await press('details')) {
    await page.waitForTimeout(1500);
    const paid = await page.evaluate(() => {
      const h = [...document.querySelectorAll('h2, h3, .gs9-sec-h, [class*="sec"]')].find((e) => /What It Paid/i.test(e.textContent || ''));
      const sec = h?.closest('section') ?? h?.parentElement;
      sec?.scrollIntoView({ block: 'start' });
      return sec ? sec.innerText.replace(/\n+/g, ' | ') : '';
    });
    said.push(`paid: ${paid}`);
    await page.waitForTimeout(700);
    await shot('details-paid');
    await esc(900);
  }
  if (await press('home')) { await phase('title', 30000); await page.waitForTimeout(3000); said.push(`garage door: ${await page.evaluate(() => document.querySelector('[data-fk="door-garage"]')?.innerText.replace(/\s+/g, ' ') ?? '')}`); }
  return JSON.stringify({ tag: c.tag, save: c.save, said, errors });
}
