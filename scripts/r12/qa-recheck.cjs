// Round 12, the qa lane (17 December, on 8c04eb90): what the matrix left open, each on round 11's build and the
// candidate's, in one browser (the real Chrome, headless, Playwright's own profile), a context per look.
//   A. A round 11 save's title at 907x510 (the save qa-oldsave.cjs exported from round 11): the logo's box against the
//      column's top, and a still.
//   B. The narrowest phone's title (320x568, upright, touch), the mid-50 save: the chips' names whole or cut, a still.
//   C. Settings opened by a click from the title (907x510), closed by Backspace: where focus lands.
//   D. The paid line: the mid-50 save, its own mountain ridden by keys for 45 s (steer, a held Space every third
//      step), no carry. Every frame reads each callout's words and the combo chip's state, so nothing waits on a
//      sample: how many pays (the chip turning to its paid state), how many "Combo" lines, and what stood beside each.
//   bash scripts/r12/qa-run.sh r12-qa-re scripts/r12/qa-recheck.cjs http://127.0.0.1:4947/ http://127.0.0.1:4946/ <r11 save.json> <mid-50.json> <out dir/>
const fs = require('fs');
const path = require('path');
const { launch, ROOT } = require('../playtest/r11-qa-launch.cjs');

const [b11, b12, oldSave, midSave, out] = process.argv.slice(2);
const Q = '?platform=mock';
const builds = [['r11', b11], ['r12', b12]];

(async () => {
  const { browser, context: warmCtx } = await launch('qa-chrome-907');
  const opts = JSON.parse(fs.readFileSync(path.join(ROOT, '.playwright', 'qa-chrome-907.config.json'), 'utf8')).browser.contextOptions;
  const R = { A: {}, B: {}, C: {}, D: {}, errors: [] };
  const ready = (p) => p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && !(window.__gs.ui.title && window.__gs.ui.title.travelling) && Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility() && !e.closest('[inert]')), null, { timeout: 120000, polling: 200 });
  const open = async (base, save, ctxOver, tag) => {
    const c = await browser.newContext({ ...opts, ...ctxOver });
    const p = await c.newPage();
    p.on('pageerror', (e) => R.errors.push(`${tag} pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().startsWith('[platform]')) R.errors.push(`${tag} ${m.type()}: ${m.text().slice(0, 200)}`); });
    await p.goto(base + Q, { timeout: 120000 });
    await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await p.goto('about:blank');
    await p.goto(base + Q, { timeout: 120000 });
    await ready(p);
    await p.waitForTimeout(2500);
    return { c, p };
  };
  const rects = (p) => p.evaluate(() => {
    const r = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; };
    const vis = (sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.checkVisibility());
    const chips = vis('.gs9-chip');
    const top = chips.length ? Math.min(...chips.map((e) => e.getBoundingClientRect().top)) : null;
    const logo = vis('.gs-logo')[0];
    const lr = logo ? logo.getBoundingClientRect() : null;
    const cut = chips.map((e) => { const t = e.querySelector('.gs9-chip-name') || e; return { name: t.textContent.replace(/\s+/g, ' ').trim().slice(0, 30), cut: t.scrollWidth > t.clientWidth + 1 }; });
    const garage = vis('[data-fk="door-garage"]')[0];
    return { logo: r(logo), chipsTop: top ? Math.round(top) : null, logoOverChips: lr && top !== null ? Math.round(lr.bottom - top) : null, chips: cut, garage: garage ? garage.innerText.replace(/\s+/g, ' ').trim() : null, doors: vis('[data-fk^="door-"]').map((e) => [e.dataset.fk, ...r(e)]) };
  });
  try {
    for (const [, u] of builds) {
      const w = await warmCtx.newPage();
      await w.goto(u + Q, { timeout: 120000 }).catch(() => {});
      await w.waitForTimeout(12000);
      await w.close();
    }
    await warmCtx.close();
    const old = fs.readFileSync(oldSave, 'utf8');
    const mid = fs.readFileSync(midSave, 'utf8');

    for (const [tag, base] of builds) {
      // A. The round 11 save's title at 907x510.
      {
        const { c, p } = await open(base, old, {}, `${tag}-A`);
        R.A[tag] = await rects(p);
        await p.screenshot({ path: `${out}${tag}-A-oldsave-title-907.png` });
        await c.close();
      }
      // B. The narrowest phone's title, the mid-50 save.
      {
        const { c, p } = await open(base, mid, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, `${tag}-B`);
        R.B[tag] = await rects(p);
        await p.screenshot({ path: `${out}${tag}-B-title-320.png` });
        await c.close();
      }
      // C. Settings by a click, closed by Backspace; D. the paid line.
      {
        const { c, p } = await open(base, mid, {}, `${tag}-CD`);
        const at = await p.evaluate(() => { const e = Array.from(document.querySelectorAll('[data-fk="door-settings"]')).find((x) => x.checkVisibility()); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
        const focusName = () => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; return `${e.tagName.toLowerCase()}${e.dataset.fk ? ' fk:' + e.dataset.fk : ''} ${(e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50)}`; });
        if (at) {
          await p.mouse.click(at.x, at.y);
          await p.waitForTimeout(1500);
          R.C[tag] = { open: await focusName() };
          await p.keyboard.press('Backspace');
          await p.waitForTimeout(1200);
          R.C[tag].afterBackspace = await focusName();
          await p.keyboard.press('Tab');
          await p.waitForTimeout(300);
          R.C[tag].afterTab = await focusName();
        } else R.C[tag] = { note: 'no settings door' };
        await ready(p).catch(() => {});
        await p.evaluate(() => {
          window.__qaD = { log: [], last: '' };
          const loop = () => {
            const g = window.__gs;
            const vis = (sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.checkVisibility());
            if (g && (g.phase === 'run' || g.phase === 'crashed')) {
              const calls = vis('.gs-call-wrap').map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
              const cb = vis('.gs-combo')[0];
              const chip = cb ? (cb.classList.contains('is-paid') ? 'paid' : cb.classList.contains('is-held') ? 'held' : 'live') : '';
              const ct = cb ? cb.innerText.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
              const card = vis('.gs-card').map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)).join(' | ');
              const k = `${calls}#${chip}#${ct}#${card}`;
              if (k !== window.__qaD.last) {
                window.__qaD.last = k;
                window.__qaD.log.push({ t: Math.round(performance.now()), z: Math.round(g.run.sim.s.z), calls, chip, ct, card });
              }
            }
            requestAnimationFrame(loop);
          };
          loop();
        });
        R.D[tag] = { mountain: await p.evaluate(() => window.__gs.mountain.id), runNo: null };
        const rideAt = await p.evaluate(() => { const e = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((x) => x.checkVisibility()); const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
        await p.mouse.click(rideAt.x, rideAt.y);
        await p.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 100 }).catch(() => {});
        R.D[tag].runNo = await p.evaluate(() => (window.__gs.ui && window.__gs.ui.hud && window.__gs.ui.hud.runNo) || null).catch(() => null);
        const t0 = Date.now();
        let i = 0;
        let shot = 0;
        while (Date.now() - t0 < 45000) {
          const ph = await p.evaluate(() => window.__gs.phase).catch(() => '');
          if (ph !== 'run' && ph !== 'crashed') break;
          const k = i % 2 ? 'KeyD' : 'KeyA';
          await p.keyboard.down(k);
          await p.waitForTimeout(380);
          await p.keyboard.up(k);
          if (i % 3 === 1) {
            await p.keyboard.down('Space');
            await p.waitForTimeout(900);
            await p.keyboard.up('Space');
          } else await p.waitForTimeout(300);
          i++;
          // A still the first time a "Combo" line stands, and the first time the chip is paid with no line.
          const st = await p.evaluate(() => { const L = window.__qaD.log; const x = L[L.length - 1] || {}; return { combo: /Combo/.test(x.calls || ''), paid: x.chip === 'paid' }; }).catch(() => ({}));
          if (st.combo && !(shot & 1)) { shot |= 1; await p.screenshot({ path: `${out}${tag}-D-combo-line.png` }); }
          if (st.paid && !st.combo && !(shot & 2)) { shot |= 2; await p.screenshot({ path: `${out}${tag}-D-paid-chip.png` }); }
        }
        const log = await p.evaluate(() => window.__qaD.log);
        R.D[tag].phaseEnd = await p.evaluate(() => window.__gs.phase).catch(() => '');
        R.D[tag].log = log;
        let pays = 0, lines = 0, prevChip = '', besideOwn = 0;
        for (const x of log) {
          if (x.chip === 'paid' && prevChip !== 'paid') pays++;
          prevChip = x.chip;
          if (x.chip === 'paid' && /Combo/.test(x.calls) && x.ct && x.calls.includes(x.ct)) besideOwn++;
        }
        let prevCalls = '';
        for (const x of log) { if (/Combo/.test(x.calls) && !/Combo/.test(prevCalls)) lines++; prevCalls = x.calls; }
        Object.assign(R.D[tag], { pays, comboLines: lines, besideOwn, samples: log.length });
        await c.close();
      }
    }
  } catch (e) {
    R.errors.push('probe: ' + String(e).slice(0, 400));
  }
  await browser.close();
  fs.writeFileSync(`${out}recheck.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify({ A: R.A, B: Object.fromEntries(Object.entries(R.B).map(([k, v]) => [k, { cut: v.chips.filter((c) => c.cut).map((c) => c.name), logoOverChips: v.logoOverChips }])), C: R.C, D: Object.fromEntries(Object.entries(R.D).map(([k, v]) => [k, { mountain: v.mountain, runNo: v.runNo, pays: v.pays, comboLines: v.comboLines, besideOwn: v.besideOwn, samples: v.samples, phaseEnd: v.phaseEnd }])), errors: R.errors }));
})();
