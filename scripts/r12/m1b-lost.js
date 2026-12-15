// Round 12, the m1b lane ("nothing lost", brief item 6): the places m1 left unchecked, each a still, on round-12 merged
// (f7c12c07). After m1-stills.js (q2's stills): one headless session a job, no evaluate before the press but the
// pilot's module warm-up.
//   window.__m1bl = { base, mods, out, mode, save, m, skill, runs, pauseAt, fixture, esc }
// - mode 'ride' (the release build, a save put in the page before every load): Ride pressed (Space), the game's own bot
//   (src/bot/bot.ts from the dev server `mods`) riding at `skill`. Three things on the way:
//   - q2's named jump: a frame watcher (requestAnimationFrame) logs every new text under the HUD's top centre
//     (`.gs-hud-tc`: the race pill's line, the combo's chip and its name line, the callout) that reads "Jumped ...",
//     drawn at a quarter opacity or more; the probe takes a still as soon as it sees one (polling every 100 ms) and
//     another 0.5 s later, each with the words on screen;
//   - How to Ride from the pause menu in a run: on the first run, `pauseAt` seconds after the press (past the first
//     charm gate, so a charm is held), P pauses (the game's pause key, app.ts), a still of the pause card, How to Ride
//     opened from it (`data-fk="p-howto"`), stills of its top, its foot and its "charms held" (scrolled to), its whole
//     text kept; then closed (`close-howto`) and the run resumed with P;
//   - Details' "Survived": on the results, Details opened, its whole text kept, the "Survived" row scrolled to and a
//     still. A run with no graveyard survived, or no named jump seen, rides again (Space on the results), up to `runs`.
// - mode 'trial' (the dev server: `?debug&save=<fixture>&trials`, Trials opened by the dev switch): the title kept until
//   the week's Trial field is in (its bot jobs run on the title), the Daily and Cup room opened (`door-events`) and a
//   still, the Trial chosen there (`choose-trial`), the title's Trial card (its name and rule over Ride) a still with
//   its words, then Ride pressed and stills at 1, 2, 3, 4.5 and 6 s (a Trial's twist was a toast at its start until q1;
//   its place is the title's card).
// What the console said (errors and warnings) is kept.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4916/', mods: 'http://127.0.0.1:4917/', out: '', mode: 'ride', save: null, m: 0, skill: 0.5, runs: 3, pauseAt: 22, fixture: 'mid-50' }, (await page.evaluate(() => window.__m1bl).catch(() => null)) || {});
  const msgs = [];
  let at = 'load';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { mode: c.mode, viewport: page.viewportSize(), stills: [], msgs, runs: [] };
  const wait = (ms) => page.waitForTimeout(ms);
  const words = () =>
    page.evaluate(() => {
      const seen = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.children.length || !el.textContent || !el.textContent.trim()) continue;
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width < 1 || r.height < 1 || st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < 0.05) continue;
        let o = 1;
        for (let p = el; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
        if (o < 0.05) continue;
        seen.push(el.textContent.replace(/\s+/g, ' ').trim());
      }
      return [...new Set(seen)].slice(0, 60);
    }).catch(() => []);
  const simNow = () =>
    page.evaluate(() => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      if (!sim) return { phase: g ? g.phase : null };
      return { tick: sim.tick, z: Math.round(sim.s.z * 10) / 10, toLine: Math.round(sim.course.finishZ - sim.s.z), speed: Math.round(sim.s.speed * 10) / 10, phase: g.phase, paused: !!g.paused, crashed: sim.s.crashed, finished: sim.finished };
    }).catch(() => null);
  const still = async (name, extra) => {
    const before = await simNow();
    const file = `${c.mode}-${name}.png`;
    await page.screenshot({ path: `${c.out}${file}` }).catch(() => {});
    const s = { name, file, sim: before, words: await words() };
    if (extra) Object.assign(s, extra);
    out.stills.push(s);
    return s;
  };
  const phase = () => page.evaluate(() => (window.__gs ? window.__gs.phase : null)).catch(() => null);

  if (c.mode === 'trial') {
    at = 'warm';
    await page.goto(c.base, { timeout: 90000 });
    await wait(12000);
    at = 'title';
    await page.goto(`${c.base}?debug&save=${c.fixture}&trials`, { timeout: 90000 });
    await wait(14000);
    await still('title-0');
    // (The week's Trial field: the Daily's job, then the Cup's, then the Trial's, all on the title.)
    const t0 = Date.now();
    let ready = false;
    while (Date.now() - t0 < 360000) {
      ready = await page.evaluate(() => !!(window.__gs && window.__gs.trialReady)).catch(() => false);
      if (ready) break;
      await wait(2000);
    }
    out.trialReadyS = Math.round((Date.now() - t0) / 1000);
    out.trialReady = ready;
    await wait(1500);
    const door = await page.$('[data-fk="door-events"]');
    if (door) {
      await door.click().catch(() => {});
      await wait(1800);
      await still('room');
      const tb = await page.$('[data-fk="choose-trial"]');
      if (tb) {
        await tb.scrollIntoViewIfNeeded().catch(() => {});
        await wait(500);
        await still('room-trial');
        await tb.click().catch(() => {});
        await wait(3500);
      } else out.noChoose = true;
    } else out.noDoor = true;
    await still('title-trial');
    out.trialCard = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('.gs9-trial')).find((e) => e.checkVisibility()); return el ? el.innerText.replace(/\s+/g, ' ').trim() : null; }).catch(() => null);
    out.ride = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((e) => e.checkVisibility()); return el ? { text: el.innerText.replace(/\s+/g, ' ').trim(), aria: el.getAttribute('aria-label') } : null; }).catch(() => null);
    at = 'run';
    await page.keyboard.press('Space');
    const tp = Date.now();
    for (const s of [1, 2, 3, 4.5, 6]) {
      const left = s * 1000 - (Date.now() - tp);
      if (left > 0) await wait(left);
      await still(`start-${s}s`);
    }
    out.trialRun = await page.evaluate(() => { const g = window.__gs; return g ? { phase: g.phase, trial: g.trialRun ? { week: g.trialRun.week, measure: g.trialRun.measure } : null } : null; }).catch(() => null);
    at = 'end';
    return JSON.stringify(out);
  }

  // mode 'ride'
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  at = 'warm';
  await page.goto(c.base, { timeout: 90000 });
  await wait(12000);
  out.warm = await page.evaluate((m) => import(m + 'src/bot/bot.ts').then(() => 'ok', (e) => String(e).slice(0, 200)), c.mods).catch((e) => String(e).slice(0, 200));
  await wait(2000);
  at = 'title';
  await page.goto(`${c.base}?debug&m=${c.m}`, { timeout: 90000 });
  await wait(14000);
  await still('title');
  const PILOT = async ([mods, skill, seed]) => {
    const { Bot } = await import(mods + 'src/bot/bot.ts');
    const gs = window.__gs;
    const run = gs.run;
    const sim = run.sim;
    const bot = new Bot(sim, { skill, seed, sled: run.sled, name: 'pilot' });
    run.input = {
      sample() {
        const real = gs.input.sample();
        const b = bot.input();
        return { steer: b & 15, action: (b & 16) !== 0, spirit: (b & 64) !== 0 || !!real.spirit };
      },
    };
    const orig = run.tick.bind(run);
    run.tick = () => {
      const t0 = sim.tick;
      const r = orig();
      if (sim.tick !== t0) bot.observe();
      return r;
    };
    window.__m1bpilot = run;
    return true;
  };
  // (Every new text under the HUD's top centre that says what was jumped, drawn at a quarter opacity or more.)
  const JUMPWATCH = () => {
    if (window.__m1bjw) return true;
    window.__m1bjw = [];
    let was = '';
    const tick = () => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      const root = document.querySelector('.gs-hud-tc');
      let text = '';
      if (root && sim && g.phase === 'run') {
        for (const el of root.querySelectorAll('*')) {
          if (el.children.length || !/Jumped /.test(el.textContent || '')) continue;
          let op = 1;
          for (let p = el; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
          if (op >= 0.25 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) { text = el.textContent.replace(/\s+/g, ' ').trim(); break; }
        }
      }
      if (text && text !== was) window.__m1bjw.push({ at: Math.round(performance.now()), text, t: sim ? Math.round(sim.tick / 6) / 10 : null, z: sim ? Math.round(sim.s.z) : null });
      was = text;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  };
  const press = async () => page.keyboard.press('Space');
  let jn = 0;
  let paused = false;
  let survived = false;
  for (let k = 1; k <= c.runs; k++) {
    const tr = { k };
    out.runs.push(tr);
    at = 'run';
    if (k === 1) await press();
    for (let w = 0; w < 400; w++) {
      if ((await phase()) === 'run') break;
      await wait(100);
    }
    const tp = Date.now();
    tr.start = await simNow();
    tr.pilot = await page.evaluate(PILOT, [c.mods, c.skill, 5101 + k * 37]).catch((e) => String(e).slice(0, 200));
    tr.watch = await page.evaluate(JUMPWATCH).catch((e) => String(e).slice(0, 200));
    for (let w = 0; w < 4000; w++) {
      const st = await page.evaluate(() => { const g = window.__gs; const s = g && g.run && g.run.sim; return { done: !s || s.finished || g.phase === 'results', j: (window.__m1bjw || []).length }; }).catch(() => ({ done: false, j: jn }));
      if (st.done) break;
      if (st.j > jn) {
        const list = await page.evaluate(() => window.__m1bjw || []).catch(() => []);
        const fresh = list.slice(jn);
        jn = st.j;
        const n = out.stills.filter((s) => /^jump-/.test(s.name)).length;
        if (n < 8) {
          const a = await still(`jump-${k}-${jn}-a`, { jump: fresh });
          a.since = await page.evaluate((t) => Math.round(performance.now() - t), fresh[fresh.length - 1].at).catch(() => null);
          await wait(500);
          await still(`jump-${k}-${jn}-b`);
        }
      }
      if (k === 1 && !paused && Date.now() - tp >= c.pauseAt * 1000) {
        paused = true;
        at = 'pause';
        await page.keyboard.press('KeyP');
        await wait(1200);
        await still('pause');
        const hb = await page.$('[data-fk="p-howto"]');
        if (hb) {
          await hb.click().catch(() => {});
          await wait(1600);
          await still('howto-top');
          out.howto = await page.evaluate(() => { const els = Array.from(document.querySelectorAll('.gs-howto')).filter((e) => e.checkVisibility()); const el = els.sort((x, y) => y.innerText.length - x.innerText.length)[0]; return el ? el.innerText.replace(/[ \t]+/g, ' ').trim().slice(0, 8000) : null; }).catch(() => null);
          const hasCharms = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('.gs-ht-sub')).find((e) => e.checkVisibility()); if (!el) return false; el.scrollIntoView({ block: 'start' }); return true; }).catch(() => false);
          out.howtoCharms = hasCharms;
          await wait(600);
          await still('howto-charms');
          await page.evaluate(() => { for (const el of document.querySelectorAll('.gs-howto *')) if (el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight; }).catch(() => {});
          await wait(600);
          await still('howto-foot');
          const cb = await page.$('[data-fk="close-howto"]');
          if (cb) await cb.click().catch(() => {});
          await wait(900);
          await still('howto-closed');
        } else out.howto = 'no p-howto button';
        await page.keyboard.press('KeyP');
        await wait(800);
        out.resumed = await simNow();
        at = 'run';
      }
      await wait(100);
    }
    tr.end = await simNow();
    at = 'results';
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'results', null, { timeout: 90000, polling: 200 }).catch(() => {});
    await wait(4500);
    await still(`results-${k}`);
    at = 'details';
    const d = await page.$('[data-fk="details"]');
    if (d) {
      await d.click().catch(() => {});
      await wait(1800);
      await still(`details-${k}`);
      tr.detailsText = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('.gs9-det')).find((e) => e.checkVisibility()); return el ? el.innerText.replace(/[ \t]+/g, ' ').trim().slice(0, 8000) : null; }).catch(() => null);
      tr.survived = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('.gs9-det *')).find((e) => e.children.length === 0 && (e.textContent || '').trim() === 'Survived' && e.checkVisibility()); if (!el) return null; const row = el.closest('div, li, tr') || el.parentElement; row.scrollIntoView({ block: 'center' }); return row.parentElement.innerText.replace(/\s+/g, ' ').trim().slice(0, 300); }).catch(() => null);
      await wait(600);
      if (tr.survived) {
        survived = true;
        await still(`details-${k}-survived`);
      }
      if (c.esc) {
        // (m1b, 19:05: with `esc`, the keys' way on from Details, each step a still and what has focus: Escape closes
        // Details, then Space, which the Race button names. Then the same again by Details' Back, clicked.)
        const look = () => page.evaluate(() => { const a = document.activeElement; const g = window.__gs; return { phase: g && g.phase, det: Array.from(document.querySelectorAll('.gs9-det')).some((e) => e.checkVisibility()), focus: a ? `${a.tagName.toLowerCase()} fk=${a.getAttribute('data-fk')} "${(a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60)}"` : null }; }).catch((e) => String(e).slice(0, 120));
        out.esc = [];
        out.esc.push({ step: 'details open', ...(await look()) });
        await page.keyboard.press('Escape').catch(() => {});
        await wait(1200);
        out.esc.push({ step: 'after Escape', ...(await look()) });
        await still(`esc-${k}-after-escape`);
        await page.keyboard.press('Space').catch(() => {});
        await wait(2500);
        out.esc.push({ step: 'after Space', ...(await look()) });
        await still(`esc-${k}-after-space`);
        if ((await phase()) === 'results') {
          const bk = await page.$('.gs9-det [data-fk="close-details"], .gs9-det button[aria-label="Back"]');
          if (bk) {
            await bk.click().catch(() => {});
            await wait(1200);
            out.esc.push({ step: 'after Back clicked', ...(await look()) });
            await still(`esc-${k}-after-back`);
            await page.keyboard.press('Space').catch(() => {});
            await wait(2500);
            out.esc.push({ step: 'after Space (2)', ...(await look()) });
            await still(`esc-${k}-after-space-2`);
          } else out.esc.push({ step: 'no Back found' });
        }
        break;
      }
      await page.keyboard.press('Escape').catch(() => {});
      await wait(1200);
    }
    tr.jumps = await page.evaluate(() => window.__m1bjw || []).catch(() => []);
    if (paused && survived && jn > 0) break;
    if (k === c.runs) break;
    at = 'again';
    await press();
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run !== window.__m1bpilot, null, { timeout: 60000, polling: 200 }).catch(() => {});
    await page.evaluate(() => { window.__m1bjw = []; }).catch(() => {});
    jn = 0;
  }
  at = 'end';
  return JSON.stringify(out);
}
