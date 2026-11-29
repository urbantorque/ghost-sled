// Round 10, the cg lane: the ads, the SDK's calls and the keys, played through on the dev server. Run by r10-cg.sh,
// one part at a time, each on a fresh page:
//   session  a fresh save on the page's own platform (CrazyGames' local SDK on 127.0.0.1), real time: the first finish;
//            runs to a first purchase (the Watch Cap, bought through the app's own garage call, buyPiece); waiting on the results
//            until 3 minutes have passed; Run Again (the first midgame, keys pressed while it is asked for and plays);
//            Double Gifts pressed; a wreck's Revive left; waiting again until 3 minutes after the last ad; Run Again.
//            Every [platform] line kept with its time, so the SDK's calls read in order.
//   offers   a fixture on a given platform and switches (`q`: `&platform=mock&mockAdFail=adsDisabled`, `adblock`, ...),
//            with `adclock` standing for the 3 minutes: `runs` runs, each one's offers, the platform's state and a frame,
//            and, when `press` names one, that offer pressed (its ad, its pay or its toast).
//   keys     a fixture: Backspace on every surface (the rooms, the views pushed in them, the books, the garage,
//            settings, Details, photo mode, the ride home as a spirit), then Escape on the same, what each closed.
//   look     a fixture on the mock with a short ad clock: the results with Double Gifts, the wait while it loads,
//            Gifts Doubled, then the same page with an ad blocker: the frames the critics see.
//   playwright-cli -s=r10-cg eval "window.__cg = { base: 'http://127.0.0.1:4970/', out: 'C:/.../shots/r10/cg/', tag: 'desk', part: 'session' }"
//   playwright-cli -s=r10-cg --raw run-code --filename=scripts/playtest/r10-cg.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4970/', out: 'shots/r10/cg/', tag: 'desk', tier: 'medium', part: 'session', save: 'mid-20', q: '', adclock: null, runs: 5, press: null, wreck: [], touch: false, wait: 180 }, (await page.evaluate(() => window.__cg).catch(() => null)) || {});
  const t0 = Date.now();
  const errors = [];
  const warns = [];
  const plog = [];
  const sec = () => Math.round((Date.now() - t0) / 100) / 10;
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (m) => {
    const t = m.text();
    if (t.startsWith('[platform]')) plog.push([sec(), t.slice(11, 140)]);
    if (m.type() === 'error') errors.push(t.slice(0, 240));
    else if (m.type() === 'warning') warns.push(t.slice(0, 240));
  });
  const report = { tag: c.tag, part: c.part, cfg: { ...c }, steps: [], keys: [], frames: [], notes: [] };
  const step = (what, more = {}) => report.steps.push({ t: sec(), what, ...more });

  const phase = (p, t = 60000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const shoot = async (name) => {
    const file = `${c.tag}-${c.name || c.part}-${name}.png`;
    await page.screenshot({ path: c.out + file }).catch((e) => errors.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    report.frames.push(file);
    return file;
  };
  let cdp = null;
  const touchAt = async (x, y) => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const pressEl = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest' });
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, sel).catch(() => null);
    if (!r) return false;
    if (c.touch) await touchAt(r.x, r.y);
    else await page.mouse.click(r.x, r.y);
    return true;
  };
  const byText = async (re) => {
    const sel = await page.evaluate((src) => {
      const re = new RegExp(src);
      const el = Array.from(document.querySelectorAll('button')).find((b) => b.checkVisibility() && !b.closest('[inert]') && (re.test((b.getAttribute('aria-label') || '').trim()) || re.test((b.innerText || '').replace(/\s+/g, ' ').trim())));
      if (!el) return null;
      el.setAttribute('data-cg', src);
      return `[data-cg="${src.replace(/["\\]/g, '\\$&')}"]`;
    }, re.source);
    return sel ? pressEl(sel) : false;
  };
  // The pinned rider (r10-review.js): on the safe line at 30 m/s, never wrecking; `to` carries it to the finish.
  const pin = (to) =>
    page.evaluate((to) => {
      window.__pinOn = true;
      if (!window.__pinLoop) {
        window.__pinLoop = true;
        const loop = () => {
          const rr = window.__gs && window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
            const q = rr.sim.s, cc = rr.sim.course;
            q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
            q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
          }
          requestAnimationFrame(loop);
        };
        loop();
      }
      if (to) {
        const r = window.__gs.run;
        if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? 4470) - 90);
      }
    }, to);
  const unpin = () => page.evaluate(() => { window.__pinOn = false; });
  const state = () => page.evaluate(() => {
    const gs = window.__gs, p = gs.platform, d = gs.save.data;
    return { phase: gs.phase, kind: p.kind, ads: p.adsState, adblock: p.adblock, busy: p.adBusy, runs: d.runs, gifts: d.gifts, lifetime: d.lifetimeGifts };
  });
  const offers = () => page.evaluate(() => {
    const vis = (e) => e && e.checkVisibility() && !e.closest('.gs-sr');
    const out = [];
    for (const b of document.querySelectorAll('.gs9-results [data-fk="double"], .gs9-results [data-fk="revive"]')) if (vis(b)) out.push({ fk: b.dataset.fk, text: b.innerText.replace(/\s+/g, ' ').trim(), aria: b.getAttribute('aria-label'), disabled: b.getAttribute('aria-disabled') === 'true' });
    const note = Array.from(document.querySelectorAll('.gs9-ad-note')).find(vis);
    return { offers: out, note: note ? note.innerText.trim() : null };
  });
  // One run: Ride or Run Again already pressed. A finish (pinned to the line) or a wreck 260 m in.
  const ride = async (n, wreck) => {
    if (!(await phase('run', 60000))) return { n, error: 'no run' };
    await page.waitForTimeout(1500);
    if (wreck) {
      await page.evaluate(() => { const r = window.__gs.run; r.sim.s.z = Math.max(r.sim.s.z, 260); });
      await page.waitForTimeout(400);
      await page.evaluate(() => { const r = window.__gs.run; r.sim.s.invuln = 0; r.sim.crash('tree'); window.__gs.crashed(); });
      await phase('crashed', 8000);
    } else await pin(true);
    await phase('results', 60000);
    await unpin();
    await page.waitForTimeout(3800);
    const o = await offers();
    const s = await state();
    step(`run ${n} results`, { wreck: !!wreck, ...o, ...s });
    await shoot(`run${n}-results`);
    return { n, ...o, ...s };
  };
  // Run Again, with keys and a click pressed while an ad is asked for or plays; when the run started, against the log.
  const again = async (n) => {
    const before = plog.length;
    const ta = Date.now();
    await pressEl('[data-fk="again"]');
    await page.waitForTimeout(200);
    const asked = await page.evaluate(() => window.__gs.platform.adBusy);
    const during = [];
    if (asked) {
      for (let i = 0; i < 8; i++) {
        await page.waitForTimeout(400);
        await page.keyboard.press(i % 2 ? 'Enter' : 'Space');
        await page.mouse.click(innerW() / 2, innerH() / 2).catch(() => {});
        during.push(await page.evaluate(() => ({ phase: window.__gs.phase, busy: window.__gs.platform.adBusy, inert: document.querySelector('.gs-ui').inert, wait: !document.querySelector('.gs-adwait')?.hidden, pill: document.querySelector('.gs-adwait')?.classList.contains('is-talking') })));
        if (i === 1) await shoot(`again${n}-ad-wait`);
        if (!during[during.length - 1].busy) break;
      }
    }
    const got = await phase('run', 60000);
    const log = plog.slice(before).map((x) => `${x[0]} ${x[1]}`);
    step(`Run Again ${n}`, { ms: Date.now() - ta, midgame: log.some((l) => l.includes('requestAd midgame')), log, during: during.slice(0, 4), got });
    return asked;
  };
  function innerW() { return page.viewportSize().width; }
  function innerH() { return page.viewportSize().height; }
  const goto = async (q) => {
    await page.goto(c.base + q, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await phase('title', 90000);
    await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && document.querySelector('[data-fk="ride"]').checkVisibility(), null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2500);
  };
  // Idle on the results until `at` seconds after the page loaded.
  const idleUntil = async (at, label) => {
    const w = at * 1000 - (Date.now() - t0);
    step(`waiting ${Math.max(0, Math.round(w / 1000))} s on the results (${label})`);
    if (w > 0) await page.waitForTimeout(w);
  };

  // ------------------------------------------------------------ parts
  if (c.part === 'session') {
    await goto(`?debug&save=fresh&tier=${c.tier}${c.q}`);
    report.platform = await state();
    report.css = await page.evaluate(() => { const s = getComputedStyle(document.body); return { userSelect: s.userSelect, webkitUserSelect: s.webkitUserSelect, touchCallout: s.webkitTouchCallout ?? s.getPropertyValue('-webkit-touch-callout') }; });
    await pressEl('[data-fk="ride"]');
    let n = 1;
    let r = await ride(n, false);
    report.firstFinish = r;
    // Runs until the cap can be bought, then the purchase.
    while (n < 8) {
      if ((await state()).gifts >= 80) break;
      await again(n);
      r = await ride(++n, false);
    }
    const bought = await page.evaluate(() => { const gs = window.__gs; const before = gs.save.data.gifts; const name = gs.buyPiece('hat', 'watch'); gs.save.flush(); return { name, before, after: gs.save.data.gifts, life: gs.save.data.lifetimeGifts }; });
    step('bought the Watch Cap', bought);
    // Two more runs (the third of the session at least), then the results kept up until 3 minutes have passed.
    while (n < 3) {
      await again(n);
      await ride(++n, false);
    }
    await again(n);
    await ride(++n, false);
    await idleUntil(c.wait + 5, 'the first midgame waits for 3 minutes of the session');
    await again(n);
    r = await ride(++n, false);
    // Double Gifts, pressed: its ad, keys pressed during it, then its pay.
    if (r.offers.some((o) => o.fk === 'double')) {
      const before = plog.length;
      const w0 = (await state()).gifts;
      await pressEl('[data-fk="double"]');
      const during = [];
      for (let i = 0; i < 10; i++) {
        await page.waitForTimeout(400);
        await page.keyboard.press('Space');
        during.push(await page.evaluate(() => ({ phase: window.__gs.phase, busy: window.__gs.platform.adBusy })));
        if (i === 1) await shoot(`double-wait`);
        if (!during[during.length - 1].busy) break;
      }
      await page.waitForTimeout(1500);
      step('Double Gifts pressed', { wallet: [w0, (await state()).gifts], during, log: plog.slice(before).map((x) => `${x[0]} ${x[1]}`), ...(await offers()) });
      await shoot('double-after');
    } else report.notes.push('no Double Gifts on the results after the first midgame');
    // A wreck while no midgame is due: Revive, once a session. Left, and Run Again plays no midgame.
    await again(n);
    r = await ride(++n, true);
    await again(n);
    r = await ride(++n, true);
    // The next midgame: 3 minutes after the last ad.
    const lastAd = [...plog].reverse().find((x) => /adFinished|adError/.test(x[1]));
    await idleUntil((lastAd ? lastAd[0] : sec()) + c.wait + 5, 'the next midgame waits 3 minutes after the last ad');
    await again(n);
    await ride(++n, false);
  }

  if (c.part === 'offers') {
    const clock = c.adclock === null ? '' : `&adclock=${c.adclock}`;
    await goto(`?debug&save=${c.save}&tier=${c.tier}${clock}${c.q}`);
    report.platform = await state();
    await pressEl('[data-fk="ride"]');
    for (let n = 1; n <= c.runs; n++) {
      const r = await ride(n, c.wreck.includes(n));
      if (c.press && r.offers.some((o) => o.fk === c.press) && !report.pressed) {
        const before = plog.length;
        const w0 = r.gifts;
        await pressEl(`[data-fk="${c.press}"]`);
        await page.waitForTimeout(300);
        await shoot(`run${n}-${c.press}-wait`);
        for (let i = 0; i < 20 && (await page.evaluate(() => window.__gs.platform.adBusy)); i++) await page.waitForTimeout(250);
        await page.waitForTimeout(1500);
        const toast = await page.evaluate(() => Array.from(document.querySelectorAll('.gs-notices *')).filter((e) => e.checkVisibility() && e.children.length === 0).map((e) => e.innerText.trim()).filter(Boolean).slice(0, 4));
        report.pressed = { n, press: c.press, wallet: [w0, (await state()).gifts], phase: (await state()).phase, log: plog.slice(before).map((x) => `${x[0]} ${x[1]}`), toast, ...(await offers()) };
        await shoot(`run${n}-${c.press}-after`);
        if (c.press === 'revive' && (await state()).phase === 'run') {
          await page.waitForTimeout(1500);
          await pin(true);
          await phase('results', 60000);
          await unpin();
          await page.waitForTimeout(3800);
          step(`run ${n} second card`, { ...(await offers()), ...(await state()) });
        }
      }
      if (n < c.runs) {
        if (c.adclock !== null && n === 3) await page.waitForTimeout(c.adclock * 1000);
        await again(n);
      }
    }
  }

  if (c.part === 'keys') {
    await goto(`?debug&save=${c.save}&tier=${c.tier}`);
    const top = () => page.evaluate(() => {
      const ui = window.__gs.ui;
      if (document.querySelector('.gs-photo') && document.querySelector('.gs-photo').checkVisibility()) return 'photo mode';
      const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered'));
      const t = ui.menus.topEl || sh[sh.length - 1];
      if (t) { const hd = t.querySelector('h1, h2, h3'); return hd ? hd.textContent.trim().slice(0, 30) : 'a sheet'; }
      if (window.__gs.phase === 'home') return 'the ride home';
      if (ui.results.layer.open) return 'the results';
      return window.__gs.phase === 'title' ? 'the title' : window.__gs.phase;
    });
    const closeAll = async () => {
      for (let i = 0; i < 5; i++) {
        const t = await top();
        if (t === 'the title' || t === 'the results') return;
        await page.evaluate(() => { const ui = window.__gs.ui; const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered')); const t = ui.menus.topEl || sh.pop(); const x = t && (t.querySelector('[data-fk^="close-"]') || Array.from(t.querySelectorAll('button')).find((b) => /^(Close|Back|Done)\b/.test(b.innerText.trim()))); if (x) x.click(); });
        await page.waitForTimeout(700);
      }
    };
    const openers = [
      ['Daily and Cup room', ['door-events']],
      ['Progress room', ['door-progress']],
      ['Almanac', ['door-progress', 'almanac']],
      ['Spirit Album', ['door-progress', 'album']],
      ['The Twelve', ['door-progress', 'twelve']],
      ['Medals', ['door-progress', 'medals']],
      ['League table', ['door-events', 'league']],
      ['Garage', ['door-garage']],
      ['Settings', ['door-settings']],
    ];
    for (const key of ['Backspace', 'Escape']) {
      for (const [name, path] of openers) {
        await closeAll();
        let ok = true;
        for (let i = 0; i < path.length && ok; i++) {
          ok = i === 0 ? await pressEl(`[data-fk="${path[i]}"]`) : await pressEl(`.gs9-sheet [data-fk="${path[i]}"]`);
          await page.waitForTimeout(name === 'Garage' ? 3000 : 1100);
        }
        if (!ok) {
          report.keys.push({ surface: name, key, opened: false });
          continue;
        }
        const before = await top();
        await page.keyboard.press(key);
        await page.waitForTimeout(800);
        report.keys.push({ surface: name, key, before, after: await top() });
      }
      await closeAll();
    }
    // A run: P pauses; on the pause card Backspace and Escape do nothing (P and Resume go on); photo mode from pause.
    await pressEl('[data-fk="ride"]');
    await phase('run', 60000);
    await page.waitForTimeout(2500);
    await pin(false);
    for (const key of ['Backspace', 'Escape']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(400);
      report.keys.push({ surface: 'a run', key, after: (await page.evaluate(() => window.__gs.paused)) ? 'paused' : 'riding' });
    }
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(700);
    report.keys.push({ surface: 'a run', key: 'P', after: (await page.evaluate(() => window.__gs.paused)) ? 'paused' : 'riding' });
    for (const key of ['Backspace', 'Escape']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(500);
      report.keys.push({ surface: 'the pause card', key, after: (await page.evaluate(() => window.__gs.paused)) ? 'paused' : 'riding' });
    }
    for (const key of ['Backspace', 'Escape']) {
      if (!(await byText(/^Photo/))) { report.notes.push('no Photo on the pause card'); break; }
      await page.waitForTimeout(1500);
      const before = await top();
      const help = await page.evaluate(() => Array.from(document.querySelectorAll('.gs-ph-help-row')).map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
      if (key === 'Backspace') { report.photoHelp = help; await shoot('photo-help'); }
      await page.keyboard.press(key);
      await page.waitForTimeout(900);
      report.keys.push({ surface: 'photo mode', key, before, after: await top() });
    }
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(700);
    report.keys.push({ surface: 'the pause card', key: 'P', after: (await page.evaluate(() => window.__gs.paused)) ? 'paused' : 'riding' });
    await pin(true);
    await phase('results', 60000);
    await unpin();
    await page.waitForTimeout(3800);
    for (const key of ['Backspace', 'Escape']) {
      await byText(/^Details/);
      await page.waitForTimeout(1300);
      const before = await top();
      await page.keyboard.press(key);
      await page.waitForTimeout(800);
      report.keys.push({ surface: 'Details', key, before, after: await top() });
    }
    // The ride home as a spirit (Details' last button after a wreck, once a run): Backspace ends it, as P and Escape
    // do. A wreck 260 m in for each key.
    for (const key of ['Backspace', 'KeyP', 'Escape']) {
      await pressEl('[data-fk="again"]');
      if (!(await phase('run', 60000))) { report.notes.push(`no run for the ride home (${key})`); break; }
      await page.waitForTimeout(1500);
      await page.evaluate(() => { const r = window.__gs.run; r.sim.s.z = Math.max(r.sim.s.z, 260); });
      await page.waitForTimeout(400);
      await page.evaluate(() => { const r = window.__gs.run; r.sim.s.invuln = 0; r.sim.crash('tree'); window.__gs.crashed(); });
      await phase('results', 30000);
      await page.waitForTimeout(3800);
      await byText(/^Details/);
      await page.waitForTimeout(1300);
      if (!(await byText(/Ride Home/))) { report.notes.push(`no Ride Home in Details (${key})`); break; }
      await phase('home', 10000);
      await page.waitForTimeout(1500);
      const before = await top();
      if (key === 'Backspace') await shoot('ride-home');
      await page.keyboard.press(key);
      await page.waitForTimeout(1200);
      report.keys.push({ surface: 'the ride home', key, before, after: await top() });
      await phase('results', 15000);
      await page.waitForTimeout(1500);
      await page.evaluate(() => { const ui = window.__gs.ui; const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]')); const t = ui.menus.topEl || sh.pop(); const x = t && t.querySelector('[data-fk^="close-"]'); if (x) x.click(); });
      await page.waitForTimeout(800);
    }
  }

  if (c.part === 'look') {
    const clock = `&adclock=${c.adclock ?? 4}`;
    // (Each size in turn on this page's own context: `sizes` as [w, h] pairs, else the form's own size. The mock's ad starts
    // 1.5 s late here, so the wait and the offer's Loading show.)
    for (const [w, hh] of c.sizes || [[innerW(), innerH()]]) {
    await page.setViewportSize({ width: w, height: hh });
    const sz = `${w}x${hh}`;
    for (const [label, q] of [['offer', '&platform=mock&mockAdDelay=1500'], ['adblock', '&platform=mock&mockAdFail=adblock']]) {
      await goto(`?debug&save=${c.save}&tier=${c.tier}${clock}${q}`);
      await pressEl('[data-fk="ride"]');
      for (let n = 1; n <= 4; n++) {
        const r = await ride(n, false);
        if (n === 4 || r.offers.length || r.note) {
          await shoot(`${sz}-${label}-results`);
          if (label === 'offer' && r.offers.some((o) => o.fk === 'double')) {
            await pressEl('[data-fk="double"]');
            await page.waitForTimeout(700);
            await shoot(`${sz}-offer-loading`);
            for (let i = 0; i < 20 && (await page.evaluate(() => window.__gs.platform.adBusy)); i++) await page.waitForTimeout(250);
            await page.waitForTimeout(1600);
            await shoot(`${sz}-offer-doubled`);
          }
          break;
        }
        if (n === 3) await page.waitForTimeout((c.adclock ?? 4) * 1000 + 500);
        await again(n);
      }
    }
    }
  }

  report.errors = errors;
  report.warns = warns.slice(0, 30);
  report.platformLog = plog.map((x) => `${x[0]} ${x[1]}`);
  return JSON.stringify(report);
}
