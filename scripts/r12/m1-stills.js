// Round 12, the m1 lane: q2's stills (shots/r12/q2/probe/scripts/r12/q2-stills3.js, below, unchanged), kept here so the
// rung on Run Again after a race (R6's leftover, q2's R-C) is taken on the merged release with the script this lane ran.
// Two additions, for "nothing lost": Details' whole text is kept with its still (tr.detailsText), and `howto: true` ends
// the job by riding again, pausing (Escape) and opening How to Ride from the pause card (data-fk p-howto), its still
// and its whole text kept (out.howto).
//
// Round 12, q2's third sitting (the critics' recheck): stills on the release build, one headless session a job.
//   window.__q2s = { base, mods, out, mode, save, m, rows, pilot, skill, close, results, details, tries }
// - rows: the first charm gate's row at these distances (m) out, the sled riding straight (c5, decision 6's pointers).
// - pilot: the game's own bot (src/bot/bot.ts from the dev server `mods`) rides to the line at `skill`.
// - close: the finish beat the director hands the UI at the real line gets a close rider of this name, 0.23 s (c6: the
//   close line at the real finish, on its own screen; everything else in the beat and the run is the game's).
// - results / details: the results as they come, Run Again's words, then Details' run (s3's reading, s1's mark).
// What the console said (errors and warnings) is kept. No evaluate before the press but the pilot's module warm-up.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4914/', mods: 'http://127.0.0.1:4915/', out: '', mode: 'keys', save: null, m: 0, rows: null, pilot: false, skill: 0.7, close: null, results: false, details: false, tries: 3, reduced: false }, (await page.evaluate(() => window.__q2s).catch(() => null)) || {});
  const msgs = [];
  let at = 'load';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { mode: c.mode, viewport: page.viewportSize(), stills: [], msgs, tries: [] };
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
      return [...new Set(seen)].slice(0, 48);
    }).catch(() => []);
  const simNow = () =>
    page.evaluate(() => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      if (!sim) return { phase: g ? g.phase : null };
      const q = sim.charmGates[0];
      return { tick: sim.tick, z: Math.round(sim.s.z * 10) / 10, toLine: Math.round(sim.course.finishZ - sim.s.z), speed: Math.round(sim.s.speed * 10) / 10, gate: q ? { z: Math.round(q.z), lane: q.lane, offers: Array.from(q.offers) } : null, phase: g.phase, crashed: sim.s.crashed, finished: sim.finished };
    }).catch(() => null);
  const still = async (name) => {
    const before = await simNow();
    const file = `${c.mode}-${name}.png`;
    await page.screenshot({ path: `${c.out}${file}` }).catch(() => {});
    out.stills.push({ name, file, sim: before, words: await words() });
  };
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  if (c.reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  at = 'warm';
  await page.goto(c.base, { timeout: 90000 });
  await wait(12000);
  if (c.pilot) {
    out.warm = await page.evaluate((m) => import(m + 'src/bot/bot.ts').then(() => 'ok', (e) => String(e).slice(0, 200)), c.mods).catch((e) => String(e).slice(0, 200));
    await wait(2000);
  }
  at = 'title';
  await page.goto(`${c.base}?debug&m=${c.m}`, { timeout: 90000 });
  await wait(14000);
  await page.screenshot({ path: `${c.out}${c.mode}-title.png` }).catch(() => {});
  const press = async () => {
    if (page.viewportSize().width < 600 || c.mode.startsWith('touch') || c.mode.startsWith('phone')) {
      const b = (await page.$('.gs9-ride')) || (await page.$('[data-fk="ride"]'));
      const box = b ? await b.boundingBox() : null;
      if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      else await page.keyboard.press('Space');
    } else await page.keyboard.press('Space');
  };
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
    window.__q2pilot = run;
    return true;
  };
  const CLOSE = (name) => {
    const ui = window.__gs.ui;
    if (ui.__q2close) return true;
    const orig = ui.beats.bind(ui);
    ui.__q2close = true;
    ui.beats = (bs) => {
      const list = Array.from(bs || []).map((b) => {
        if (!b || b.type !== 'finish') return b;
        const was = b.close ? { name: b.close.name, gap: b.close.gap } : null;
        const nb = Object.assign({}, b, { close: { id: b.close ? b.close.id : 999, name, kind: 'pool', gap: 0.23 } });
        window.__q2fin = { at: performance.now(), was, rank: b.rank, of: b.of, seconds: b.seconds };
        return nb;
      });
      return orig(list);
    };
    return true;
  };
  const PILLWATCH = () => {
    if (window.__q2pillOn) return true;
    window.__q2pillOn = true;
    window.__q2pill = [];
    const norm = (x) => x.replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim();
    const nameOf = (x) => norm(x).replace(/\s*(# [ms]\s*)?(ahead|behind you|behind|side by side)$/i, '').replace(/\s*# [ms]$/, '');
    let was = null;
    const tick = () => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      const el = document.querySelector('.gs-next');
      let op = 1;
      for (let p = el; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
      const vis = !!el && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && op >= 0.25;
      const text = vis ? el.innerText.replace(/\s+/g, ' ').trim() : null;
      if (text && sim && g.phase === 'run' && !sim.finished && sim.course.finishZ - sim.s.z <= 300 && (was === null || nameOf(was) !== nameOf(text)))
        window.__q2pill.push({ at: Math.round(performance.now()), text, was, toLine: Math.round(sim.course.finishZ - sim.s.z) });
      was = text;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  };
  at = 'run';
  await press();
  for (let k = 0; k < 400; k++) {
    const s = await simNow();
    if (s && s.phase === 'run') break;
    await wait(100);
  }
  out.run = await simNow();
  if (c.rows) {
    const gz = out.run && out.run.gate ? out.run.gate.z : 110;
    for (const d of c.rows) {
      await page.waitForFunction(([z, dd]) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (z - s.s.z <= dd || s.s.crashed || s.finished); }, [gz, d], { timeout: 60000, polling: 'raf' }).catch(() => {});
      await still(`row-${d}m`);
    }
  }
  if (c.pilot) {
    let pn = 0;
    for (let k = 1; k <= c.tries; k++) {
      const tr = { k };
      out.tries.push(tr);
      tr.pilot = await page.evaluate(PILOT, [c.mods, c.skill, 4101 + k * 31]).catch((e) => String(e).slice(0, 200));
      if (c.close) tr.close = await page.evaluate(CLOSE, c.close).catch((e) => String(e).slice(0, 200));
      tr.watch = await page.evaluate(PILLWATCH).catch((e) => String(e).slice(0, 200));
      // (To the line, or the run's end; on the way, a still each time the race pill comes up or names a new rider in
      // the last 300 m, up to six.)
      for (let w = 0; w < 3000; w++) {
        const st = await page.evaluate(() => { const g = window.__gs; const s = g && g.run && g.run.sim; return { done: !!window.__q2fin || !s || s.finished || g.phase === 'results' || (s.s.crashed && g.phase !== 'run'), p: (window.__q2pill || []).length }; }).catch(() => ({ done: false, p: 0 }));
        if (st.done) break;
        if (st.p > pn && pn < 6) {
          pn = st.p;
          await still(`pill300-${k}-${pn}`);
          out.stills[out.stills.length - 1].pill = await page.evaluate((i) => (window.__q2pill || [])[i - 1] || null, pn).catch(() => null);
        }
        await wait(100);
      }
      tr.end = await simNow();
      const fin = await page.evaluate(() => window.__q2fin || null).catch(() => null);
      tr.fin = fin;
      if (c.close && fin) {
        const since = async () => page.evaluate(() => performance.now() - window.__q2fin.at).catch(() => 0);
        for (const [name, ms] of [['close-in', 700], ['close-mid', 1600], ['close-line', 3300]]) {
          const left = ms - (await since());
          if (left > 0) await wait(left);
          await still(name);
          out.stills[out.stills.length - 1].ms = Math.round(await since());
        }
      }
      if (c.results || !fin) {
        await page.waitForFunction(() => window.__gs && window.__gs.phase === 'results', null, { timeout: 90000, polling: 200 }).catch(() => {});
        await wait(2500);
        await still(`results-${k}`);
        // (q2, the second recheck t3: the moment's mountain name, its size.)
        tr.where = await page.evaluate(() => Array.from(document.querySelectorAll('.gs9-mo-where')).filter((e) => e.checkVisibility()).map((e) => ({ text: e.textContent.trim(), px: getComputedStyle(e).fontSize, word: getComputedStyle(e.parentElement).fontSize }))).catch(() => null);
        await wait(5000);
        await still(`results-${k}-b`);
        tr.again = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('[data-fk="again"]')).find((e) => e.checkVisibility()); return el ? { text: el.innerText.replace(/\s+/g, ' ').trim(), aria: el.getAttribute('aria-label') } : null; }).catch(() => null);
      }
      const done = !!fin || !!(tr.end && tr.end.finished);
      if (done && c.details) {
        at = 'details';
        const d = await page.$('[data-fk="details"]');
        if (d) {
          await d.click().catch(() => {});
          await wait(1800);
          await still(`details-${k}`);
          tr.detailsText = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('.gs9-det')).find((e) => e.checkVisibility()); return el ? el.innerText.replace(/[ \t]+/g, ' ').trim().slice(0, 6000) : null; }).catch(() => null);
          // (s1: the Points row, scrolled to, and its own words.)
          tr.pointsRow = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('body *')).find((e) => e.children.length === 0 && (e.textContent || '').trim() === 'Points' && e.checkVisibility()); if (!el) return null; el.parentElement.scrollIntoView({ block: 'center' }); return el.parentElement.innerText.replace(/\s+/g, ' ').trim().slice(0, 200); }).catch(() => null);
          await wait(500);
          await still(`details-${k}-points`);
          tr.points = await page.evaluate(() => { const rows = Array.from(document.querySelectorAll('.gs9-det *')).filter((e) => e.children.length === 0 && /^Points$/.test((e.textContent || '').trim())); const r = rows[0] && rows[0].closest('div, li, tr'); return r ? r.parentElement.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null; }).catch(() => null);
          await page.keyboard.press('Escape').catch(() => {});
          await wait(1200);
        }
      }
      // (untilPill: ride again until the pill has had its still in the last 300 m.)
      // (untilRung: ride again until Run Again names the board's rung, s3's reading.)
      const rung = /best time here/.test((tr.again && tr.again.text) || '');
      if (done && !(c.untilPill && pn === 0) && !(c.untilRung && !rung)) break;
      // (A wreck: ride again from the results, a fresh pilot.)
      at = 'again';
      await page.keyboard.press('Space');
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run !== window.__q2pilot, null, { timeout: 60000, polling: 200 }).catch(() => {});
      at = 'run';
    }
  }
  if (c.howto) {
    at = 'howto';
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000, polling: 200 }).catch(() => {});
    await wait(2500);
    // (15 December, 07:20: Escape pauses nothing in a run; the game's pause key is P, app.ts 1034. The first rung job's
    // How to Ride still was the run itself.)
    await page.keyboard.press('KeyP');
    await wait(1200);
    const hb = await page.$('[data-fk="p-howto"]');
    if (hb) {
      await hb.click().catch(() => {});
      await wait(1500);
      await still('howto');
      out.howto = await page.evaluate(() => { const els = Array.from(document.querySelectorAll('[class*="howto"], [class*="gs9-sheet"]')).filter((e) => e.checkVisibility()); const el = els.sort((x, y) => y.innerText.length - x.innerText.length)[0]; return el ? el.innerText.replace(/[ \t]+/g, ' ').trim().slice(0, 8000) : null; }).catch(() => null);
    } else out.howto = 'no p-howto button';
  }
  at = 'end';
  return JSON.stringify(out);
}
