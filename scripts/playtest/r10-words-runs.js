// Round 10, the words lane: every word a player is shown at one save stage, on the dev server with a save fixture. The
// title, its rooms and the views pushed in them, the garage and its shelves, settings, then one whole ride (the HUD
// sampled every 250 ms: each line with the second it first showed and how many samples held it), the pause card, the
// results and Details, and the title the run leaves. r10-plain.ts counts the named terms and the plain bars over it.
//   scripts/playtest/r10-words-runs.sh desk fresh mid-1 mid-5   (the wrapper: the slot, a warm load, one file a stage)
//   playwright-cli -s=r10-words eval "window.__w10 = { stage: 'mid-1', base: 'http://127.0.0.1:4920/', tag: 'desk' }"
//   playwright-cli -s=r10-words --raw run-code --filename=scripts/playtest/r10-words-runs.js
// The ride is the dev server's demo (`&demo=<n>`: a rider from the mountain's pool, replayed on the player's sled so
// the HUD meets what a real run meets: passes, tricks, combos, set pieces, charm gates). A demo rides its own record's
// charm gates and mood, so a fresh save's run may stand more gates than its own would (said in the notes). `ride:
// 'short'` rides `rideS` seconds and then carries the rider to the line on the safe line, as r10-review.js does.
// Text drawn in the canvas (riders' tags, the Low HUD's figures) and by CSS (::before) is not seen here.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4920/', stage: 'fresh', tag: 'desk', tier: 'high', ride: 'full', rideS: 45, sheets: true, demo: 40 }, (await page.evaluate(() => window.__w10).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 100 }).catch(() => {});
  const shots = {};
  // What a reader sees: each text node that is displayed, visible, not under 0.15 opacity and in the viewport (a
  // screen reader's .gs-sr text marked [sr], a sheet's covered page marked [inert]), and the aria-label of every
  // visible control that has one. And the page's innerText lines, as the review keeps them.
  const grab = async (name) => {
    shots[name] = await page.evaluate(() => {
      const vis = new Map();
      const ok = (el) => {
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          let v = vis.get(e);
          if (v === undefined) { const s = getComputedStyle(e); v = !(s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.15); vis.set(e, v); }
          if (!v) return false;
        }
        return true;
      };
      const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
      const nodes = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const t = n.nodeValue.replace(/\s+/g, ' ').trim();
        const el = n.parentElement;
        if (!t || !el || el.closest('script,style,noscript')) continue;
        const sr = !!el.closest('.gs-sr, .boot-sr');
        if (!ok(el) || (!sr && !inView(el))) continue;
        nodes.push(`${sr ? '[sr] ' : ''}${el.closest('[inert]') ? '[inert] ' : ''}${t}`);
      }
      const aria = [];
      for (const b of document.querySelectorAll('[aria-label]')) if (ok(b) && inView(b)) aria.push(b.getAttribute('aria-label'));
      const lines = document.body.innerText.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
      // Each visible button's own words (its keycap and its reason line apart), for the three-word bar.
      const controls = [];
      // (Its visible text nodes in order, a space between: a door's long and short labels are both in its DOM, one hidden
      // by CSS; a row-card's name and line are two blocks.)
      for (const b of document.querySelectorAll('button, [role="button"]')) {
        if (!ok(b) || !inView(b) || b.closest('[inert]')) continue;
        const main = [];
        const why = [];
        const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          const t = n.nodeValue.replace(/\s+/g, ' ').trim();
          const el = n.parentElement;
          if (!t || !el || el.closest('kbd, .gs-sr') || !ok(el)) continue;
          (el.closest('[class*="-why"]') ? why : main).push(t);
        }
        const text = main.join(' ').trim();
        if (text || why.length) controls.push({ text, why: why.join(' '), fk: b.getAttribute('data-fk') || '', aria: b.getAttribute('aria-label') || '', primary: b.className.includes('primary') });
      }
      return { nodes, aria, lines, controls };
    }).catch(() => ({ nodes: [], aria: [], lines: [], controls: [] }));
  };
  const press = async (fk) => { const el = await page.$(`[data-fk="${fk}"]`); if (el && (await el.isVisible().catch(() => false))) { await el.click().catch(() => {}); return true; } return false; };
  const esc = async (ms = 800) => { await page.keyboard.press('Escape'); await page.waitForTimeout(ms); };

  await page.goto(`${c.base}?debug&save=${c.stage}&tier=${c.tier}${c.demo !== null ? `&demo=${c.demo}` : ''}`);
  await phase('title');
  await page.waitForTimeout(3500);
  await grab('title');
  if (c.sheets) {
    for (const door of ['events', 'progress']) {
      // (Round 10, wave B, the deck2 lane: at run 3 the Daily's door, new that run, was not there to press at 3.5 s; one
      // more try after a breath.)
      if (!(await press(`door-${door}`)) && !(await page.waitForTimeout(1500).then(() => press(`door-${door}`)))) continue;
      await page.waitForTimeout(1800);
      // (Round 10, wave B, the deck3 lane: the Daily's Pick waits for its rivals, made by the bot in a worker for seconds
      // after a load; a reader shown the room before then asked where the button was. Up to 10 s more for it, the room
      // read again only if it came, so a room that closes meanwhile keeps its first reading.)
      await grab(`room-${door}`);
      if (door === 'events' && !(await page.$('[data-fk^="choose-"]'))) {
        const came = await page.waitForFunction(() => !!document.querySelector('[data-fk^="choose-"]'), null, { timeout: 10000, polling: 250 }).then(() => true).catch(() => false);
        if (came) await grab(`room-${door}`);
      }
      if (door === 'progress') {
        for (const v of ['almanac', 'twelve', 'medals', 'album']) {
          if (!(await press(v))) continue;
          await page.waitForTimeout(1600);
          await grab(`view-${v}`);
          if (v === 'medals') {
            // The first mountain's board, from the medal wall.
            const b = await page.$('[data-fk^="board-"]');
            if (b) { await b.click().catch(() => {}); await page.waitForTimeout(1400); await grab('view-board'); await esc(700); }
          }
          await esc(700);
        }
      } else if (await press('league')) { await page.waitForTimeout(1400); await grab('view-league'); await esc(700); }
      await esc(900);
    }
    if (await press('door-garage')) {
      await page.waitForTimeout(4500);
      await grab('garage');
      const tabs = await page.$$eval('[data-fk^="g-tab-"]', (els) => els.map((e) => e.getAttribute('data-fk')));
      for (const t of tabs.slice(1)) { if (await press(t)) { await page.waitForTimeout(900); await grab(`garage-${t.slice(6)}`); } }
      if (await press('g-rafters')) { await page.waitForTimeout(900); await grab('garage-rafters'); }
      await esc(1800);
    }
    if (await press('door-settings')) { await page.waitForTimeout(1200); await grab('settings'); await esc(900); }
  }
  // The ride.
  await press('ride');
  await phase('run', 60000);
  const t0 = Date.now();
  await page.evaluate(() => {
    window.__hud = new Map();
    window.__hudN = 0;
    let cache = new Map();
    const vis = (el) => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        let v = cache.get(e);
        if (v === undefined) { const s = getComputedStyle(e); v = !(s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.15); cache.set(e, v); }
        if (!v) return false;
      }
      return true;
    };
    const t0 = performance.now();
    window.__hudT = setInterval(() => {
      if (!window.__gs || window.__gs.phase !== 'run') return;
      cache = new Map();
      window.__hudN++;
      const now = (performance.now() - t0) / 1000;
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const here = new Set();
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const t = n.nodeValue.replace(/\s+/g, ' ').trim();
        const el = n.parentElement;
        if (!t || !el || el.closest('script,style,noscript')) continue;
        const sr = !!el.closest('.gs-sr');
        if (!vis(el)) continue;
        if (!sr) { const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > innerHeight) continue; }
        here.add(`${sr ? '[sr] ' : ''}${t}`);
      }
      for (const l of document.body.innerText.split('\n')) { const t = l.replace(/\s+/g, ' ').trim(); if (t) here.add(`[line] ${t}`); }
      for (const t of here) { const e = window.__hud.get(t); if (e) e.n++; else window.__hud.set(t, { first: +now.toFixed(2), n: 1 }); }
    }, 250);
  });
  let paused = false;
  const until = c.ride === 'full' ? 240000 : c.rideS * 1000;
  while (Date.now() - t0 < until) {
    const p = await page.evaluate(() => window.__gs && window.__gs.phase).catch(() => null);
    if (p !== 'run') break;
    if (!paused && Date.now() - t0 > 20000) {
      paused = true;
      await page.keyboard.press('p');
      await page.waitForTimeout(1200);
      await grab('pause');
      await page.keyboard.press('p');
    }
    await page.waitForTimeout(500);
  }
  if ((await page.evaluate(() => window.__gs && window.__gs.phase).catch(() => null)) === 'run') {
    // Carry the rider to the line on the safe line (r10-review.js finishRun).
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
  }
  const rideS = (Date.now() - t0) / 1000;
  const hud = await page.evaluate(() => { clearInterval(window.__hudT); return { samples: window.__hudN, seen: [...window.__hud.entries()].map(([t, v]) => ({ t, first: v.first, n: v.n })) }; }).catch(() => ({ samples: 0, seen: [] }));
  // (Round 10, wave B, the deck3 lane: the story lands before it is read, up to 12 s: a reader shown the level row
  // mid-count read "Level 4" after 651 XP.)
  await page.waitForFunction(() => !!document.querySelector('.gs9-story.is-done'), null, { timeout: 12000, polling: 250 }).catch(() => {});
  await page.waitForTimeout(800);
  await grab('results');
  if (await press('details')) { await page.waitForTimeout(1500); await grab('details'); await esc(900); }
  if (await press('home')) { await phase('title', 30000); await page.waitForTimeout(3000); await grab('title-after'); }
  return JSON.stringify({ stage: c.stage, tag: c.tag, tier: c.tier, demo: c.demo, ride: c.ride, rideS: +rideS.toFixed(1), hud, shots, errors });
}
