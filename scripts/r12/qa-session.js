// Round 12, the qa lane (milestone 6's QA as CrazyGames runs it): round 11's session (below, scripts/playtest/r11-qa.js)
// brought to round 12's screens:
//   - a watch in the page (`__qaW`, every 100 ms of each run) logs what the HUD says as it changes: the race pill, the
//     callout's words, the cards, the combo's chip (held, paid) and the charm gate's row (the world's arch tags drawn,
//     `archTags.nRects`), each by the run's own time; run 1 is read for no race, no names and no row (DECISIONS 437, the
//     stop's arrivals: no race pill, pass lines or names until 20 s);
//   - `peek`: the first time a session meets a race word, a held combo chip or a gate's row in a run, it is shot and
//     audited (`*-race`, `*-held`, `*-row`), and run 2 of a first visit waits for its first gate's row on the held start;
//   - the mid-50 save switches to Lanternfall (from a save's run 2 its first gate is at 575 m, DECISIONS 471) and is
//     carried to that row before anything else in its run;
//   - each results screen keeps its moment, the verdict, the try line and the one button with its reason (the rung,
//     "Today's Daily" where it comes), and run 2 of the mid-50 save rides whatever that button offers;
//   - `fps`: the mid-50 save with `?fps`: the corner readout in a run, the report card on the results, Copy, and
//     Backspace; then a mirrored run's card where the title offers the mirror.
//   window.__qa as round 11's, plus `parts` may hold 'fps'. qa-session.sh runs it per browser and size.
//
// Round 11, the qa lane (milestone 5's QA as CrazyGames runs it): round 10's session (below) with round 11's pieces met:
//   - a gift taken: on runs 2 and 3 of a first visit the sled is carried along the course for 8 s with its line laid
//     through the nearest ghost ahead (`giftHunt`), so a ghost is passed close and its gift is given; what it gave is kept
//     (the sim's `mx.gifts`, and the callout's words);
//   - `six`: a save at run 6 (`six`, a fixture moved to today), its first lamplit line met: settings and How to Ride
//     from the title, then run 6 carried through the first line's five lamps (its card, its chip, its lit lantern),
//     the pause card and its How to Ride, and the results;
//   - How to Ride from the pause card on the mid-50 run, and from settings on the title;
//   - each run's mech stats and the field's gifts kept in `mech`.
//
// Round 10, the qa lane (milestone 4's QA as CrazyGames runs it): one full session on a release build (vite preview), at
// one size, by the input that size is played with (keys and mouse on a desk, touch on a phone or tablet), with every
// console line kept and tagged by the step it came in. No `?debug`: the tier is the one the game picks, and the mock
// platform stands for the SDK (`?platform=mock&mockAds=1`, a Full Launch whose ads work).
//   first  a first visit (the origin's storage cleared): the loading veil, the title, three runs back to back (the
//          ride is real input for `ride` seconds, then the sled is carried to the line, as the lanes' captures do),
//          each results screen, then Home, a room and the garage where the save has them.
//   mid    a mid-50 save (`save`, a fixture moved to today, written into localStorage as the release has no fixture
//          switch): the title, a switch to `switchTo` and a ride, pause, settings over it, photo mode, the results,
//          Details and Watch Your Run, a room and a book, the garage, settings, then runs until the 3 minutes pass so
//          Run Again plays the midgame, and the Double Gifts offer it opens, pressed, its wait and its answer.
// Backspace is pressed on every surface and what it closed is kept. Every screen is shot and audited (type under 12 px,
// words cut or laid over words, controls out of sight, touch targets under 44 px on touch). The SDK's calls are read
// from the mock's own `[platform]` lines.
//   playwright-cli -s=r10-qa eval "window.__qa = { base: 'http://127.0.0.1:4935/', out: 'C:/.../shots/r10/qa/chrome-907/', tag: 'chrome-907', touch: false, save: 'C:/.../mid-50.json', switchTo: 'Gullhaven' }"
//   playwright-cli -s=r10-qa --raw run-code --filename=scripts/playtest/r10-qa.js
// r10-qa.sh runs it per browser and size inside one hold of the browser slot.
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4946/', out: '', tag: 'qa', touch: false, save: '', switchTo: 'Lanternfall', parts: ['first', 'six', 'mid', 'fps'], six: '', q: '?platform=mock&mockAds=1&mockAdDelay=1500', ride: 12, safe: null, midgameAt: 186 },
    (await page.evaluate(() => window.__qa).catch(() => null)) || {},
  );
  let step = 'boot';
  const report = { tag: c.tag, cfg: { ...c }, viewport: page.viewportSize(), screens: {}, keys: [], notes: [], timings: {}, console: [], platform: [], failed: [], other: 0 };
  page.on('pageerror', (e) => report.console.push({ step, type: 'pageerror', text: String(e).slice(0, 300) }));
  page.on('console', (m) => {
    const t = m.text();
    const ty = m.type();
    if (t.startsWith('[platform]')) return void report.platform.push({ step, t: t.slice(11, 140) });
    if (ty === 'error' || ty === 'warning' || ty === 'assert') report.console.push({ step, type: ty, text: t.slice(0, 300) });
    else report.other++;
  });
  page.on('requestfailed', (r) => report.failed.push({ step, url: r.url().slice(0, 160), err: (r.failure() || {}).errorText }));
  page.on('response', (r) => {
    if (r.status() >= 400) report.failed.push({ step, url: r.url().slice(0, 160), status: r.status() });
  });
  const vp = page.viewportSize();

  // ------------------------------------------------------------ in the page: what a player of this size meets
  const AUDIT = (touch) => {
    const vw = innerWidth;
    const vh = innerHeight;
    const opacityOf = (el) => {
      let a = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
      return a;
    };
    const shown = (el) => !!el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.gs-sr, .gs9-sr, [inert]') && opacityOf(el) > 0.15;
    // The share of a box in sight (`k`: inside every clipping ancestor and the screen) and the share not cut (`hard`:
    // the clips up to the nearest scroller with more to scroll, which is where a clip ends: what lies past a scroller's
    // edge is its fold, reached by scrolling, not cut).
    const kept = (el, r) => {
      const area = r.width * r.height;
      let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
      let fold = false;
      let hard = null;
      const share = () => (area > 0 ? (Math.max(0, x1 - x0) * Math.max(0, y1 - y0)) / area : 0);
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        if (!fold && /(auto|scroll)/.test(cs.overflowX + cs.overflowY) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2)) {
          fold = true;
          hard = share();
        }
        const b = e.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { x0 = Math.max(x0, b.left); x1 = Math.min(x1, b.right); }
        if (cs.overflowY !== 'visible') { y0 = Math.max(y0, b.top); y1 = Math.min(y1, b.bottom); }
      }
      x0 = Math.max(x0, 0); y0 = Math.max(y0, 0); x1 = Math.min(x1, vw); y1 = Math.min(y1, vh);
      const k = share();
      return { k, hard: hard === null ? k : hard, fold };
    };
    const texts = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || !shown(el)) continue;
      if (el.closest('[class*=logo]') || el.closest('.gs-place-nwrap')) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rs = Array.from(rg.getClientRects()).filter((r) => r.width >= 2 && r.height >= 4);
      if (!rs.length) continue;
      const r = rs.reduce((a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }), { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 });
      r.width = r.right - r.left;
      r.height = r.bottom - r.top;
      const { k, hard, fold } = kept(el, r);
      if (k <= 0.02 && !fold) continue;
      const cs = getComputedStyle(el);
      const own = (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1;
      texts.push({ t: t.slice(0, 60), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), px: Math.round(parseFloat(cs.fontSize) * 10) / 10, k, cut: own || (hard > 0.02 && hard < 0.97), el });
    }
    const overlaps = [];
    for (let i = 0; i < texts.length && overlaps.length < 20; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || a.k < 0.5 || b.k < 0.5) continue;
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const hh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (w <= 1 || hh <= 0.35 * Math.min(a.h, b.h)) continue;
        if (w * hh > 0.2 * Math.min(a.w * a.h, b.w * b.h)) overlaps.push([a.t.slice(0, 32), b.t.slice(0, 32), Math.round(w), Math.round(hh)]);
      }
    const controls = [];
    for (const el of document.querySelectorAll('button, [role=button], [role=tab], [role=switch], a[href], input, select')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const { k, hard, fold } = kept(el, r);
      if (k < 0.34 && !fold) continue;
      const name = (el.getAttribute('aria-label') || (el.innerText || '').replace(/\s+/g, ' ').trim() || el.getAttribute('title') || el.dataset.fk || '').slice(0, 40);
      controls.push({ name, fk: el.dataset.fk || '', primary: /primary/.test(String(el.className)), w: Math.round(r.width), h: Math.round(r.height), out: hard < 0.97 });
    }
    const vis = texts.filter((x) => x.k >= 0.5);
    return {
      words: vis.reduce((n, x) => n + x.t.split(/\s+/).filter(Boolean).length, 0),
      small: vis.filter((x) => x.px < 12).map((x) => [x.t.slice(0, 32), x.px]).slice(0, 12),
      cut: texts.filter((x) => x.cut).map((x) => [x.t.slice(0, 40), x.x, x.y, x.w, x.h]).slice(0, 12),
      overlaps,
      controls: controls.length,
      smallTargets: touch ? controls.filter((x) => x.w < 44 || x.h < 44).map((x) => [x.name || x.fk, x.w, x.h]).slice(0, 12) : [],
      outOfSight: controls.filter((x) => x.out).map((x) => x.name || x.fk).slice(0, 12),
      primary: controls.filter((x) => x.primary).map((x) => [x.name, x.out ? 'out of sight' : 'in sight']),
      text: vis.map((x) => x.t).join(' | ').slice(0, 600),
    };
  };
  // What is on top: the mock's ad, the reel, photo mode, a sheet by its heading, the pause card, the results, the title.
  const SIG = () => {
    const gs = window.__gs;
    const ui = gs.ui;
    if (document.querySelector('[data-platform-mock-ad]')) return 'ad';
    const film = document.querySelector('.gs-film');
    if (film && film.checkVisibility()) return 'reel';
    const ph = document.querySelector('.gs-photo');
    if (ph && ph.checkVisibility()) return 'photo';
    // (Round 12: `?fps`'s report card, the top surface while it is up.)
    const fc = document.querySelector('.gs-fps-card');
    if (fc && fc.checkVisibility()) return 'fps-card';
    // (Round 11: How to Ride is a sheet of its own over the pause card or settings, in their layer.)
    const how = Array.from(document.querySelectorAll('.gs-howto')).find((e) => e.checkVisibility());
    if (how) return 'sheet:How to Ride';
    const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered'));
    const top = (ui.menus && ui.menus.topEl) || sh[sh.length - 1];
    if (top) {
      const hd = top.querySelector('h1, h2, h3');
      return 'sheet:' + (hd ? hd.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) : String(top.className).split(' ')[0]);
    }
    if (gs.paused) return 'paused';
    if (ui.results && ui.results.layer.open) return 'results';
    if (ui.title && ui.title.layer.open) return 'title';
    return String(gs.phase);
  };

  // ------------------------------------------------------------ helpers
  const wait = (ms) => page.waitForTimeout(ms);
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const sig = () => page.evaluate(SIG).catch(() => 'error');
  const shoot = async (name) => {
    const file = `${c.tag}-${name}.png`;
    if (c.out) await page.screenshot({ path: c.out + file }).catch((e) => report.notes.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    return file;
  };
  // (Round 12: the results' moment, verdict, try line and one button with its reason, kept beside each results' audit.)
  const RES = () => {
    const tx = (sel) => {
      const e = Array.from(document.querySelectorAll(sel)).find((x) => x.checkVisibility());
      return e ? e.textContent.replace(/\s+/g, ' ').trim() : null;
    };
    return { mo: tx('.gs9-mo'), vd: tx('.gs9-mo-vd'), try: tx('.gs9-mo-try'), go: tx('.gs9-go-v'), why: tx('.gs9-go-why') };
  };
  // (8c04eb90: what holds focus, by its key, tag, class and words.)
  const FOCUS = () => {
    const a = document.activeElement;
    if (!a || a === document.body) return 'body';
    const fkv = a.getAttribute('data-fk');
    return `${fkv ? 'fk:' + fkv + ' ' : ''}${a.tagName.toLowerCase()}.${String(a.className).split(' ').slice(0, 2).join('.')} ${(a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)}`;
  };
  const audit = async (name) => {
    step = name;
    const file = await shoot(name);
    const a = await page.evaluate(AUDIT, !!c.touch).catch((e) => ({ error: String(e).slice(0, 200) }));
    const tier = await page.evaluate(() => (window.__gs.frameStats ? window.__gs.frameStats().tier : null)).catch(() => null);
    const on = await sig();
    const res = on === 'results' ? await page.evaluate(RES).catch(() => null) : undefined;
    const run = await page.evaluate(() => { const r = window.__gs.run; return r ? { m: window.__gs.mountain.id, t: Math.round(r.sim.tick / 6) / 10, z: Math.round(r.sim.s.z) } : null; }).catch(() => null);
    report.screens[name] = { file, on, tier, t: Math.round((Date.now() - T0) / 100) / 10, run, ...(res ? { res } : {}), ...a };
    return a;
  };
  // (Round 12: the watch in the page. Every 100 ms of a run it logs, as they change, the race pill, the callout's words,
  // the cards, the combo chip's state and the gate row's tags, each by the run's time; `__qaFlags` holds what stands now.)
  const watch = (label) =>
    page.evaluate((label) => {
      const W = (window.__qaW = window.__qaW || {});
      W[label] = [];
      const vis = (sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.checkVisibility({ opacityProperty: true }) && Number(getComputedStyle(e).opacity) > 0.15);
      const txt = (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
      let last = '';
      clearInterval(window.__qaWI);
      window.__qaWI = setInterval(() => {
        const gs = window.__gs;
        const r = gs && gs.run;
        if (!r || (gs.phase !== 'run' && gs.phase !== 'crashed' && gs.phase !== 'finished')) return;
        const combo = vis('.gs-combo')[0];
        const tags = gs.world && gs.world.archTags ? gs.world.archTags.nRects : null;
        const f = {
          pill: txt(vis('.gs-race')),
          call: txt(vis('.gs-call-wrap')),
          card: txt(vis('.gs-card')),
          chip: combo ? (combo.classList.contains('is-held') ? 'held' : combo.classList.contains('is-paid') ? 'paid' : combo.classList.contains('is-yield') ? 'yield' : 'live') : '',
          // (8c04eb90, q4: the chip's own figure, so a paid chip beside its own paid line, "Combo +N", is seen.)
          ct: combo ? combo.innerText.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
          row: tags,
        };
        // (8c04eb90, q4: the row's lead. The run's time when the row first stands for a gate, and when the sled reaches
        // that gate: the seconds between are the row's lead, 3.3 s and up by q4's rule. The sled's speed and whether the
        // lanes' carry held it are kept with it.)
        const q = r.sim.s;
        const RW = (window.__qaRow = window.__qaRow || { open: null, done: [] });
        // (A carry that moves the sled on, toward a line or the finish, makes the lead no lead: kept, marked `jump`.)
        if (RW.open && RW.lastZ !== undefined && q.z - RW.lastZ > 40) RW.open.jump = true;
        RW.lastZ = q.z;
        if (tags > 0 && !RW.open) {
          const g = (r.sim.charmGates || []).filter((x) => x.z > q.z).sort((a, b) => a.z - b.z)[0];
          if (g && !RW.done.some((d) => d.gz === Math.round(g.z) && d.label === label)) RW.open = { label, t: r.sim.tick / 60, z: Math.round(q.z), v: Math.round(q.speed * 10) / 10, gz: Math.round(g.z), pin: !!window.__pinOn, dash: q.dash, lantern: q.lantern, air: !q.grounded };
        }
        if (RW.open && (q.z >= RW.open.gz || RW.open.label !== label)) {
          const o = RW.open;
          RW.open = null;
          if (o.label === label) RW.done.push({ ...o, lead: Math.round((r.sim.tick / 60 - o.t) * 100) / 100, vAt: Math.round(q.speed * 10) / 10 });
        }
        window.__qaFlags = f;
        const k = JSON.stringify(f);
        if (k === last) return;
        last = k;
        if (W[label].length < 600) W[label].push({ t: Math.round(r.sim.tick / 6) / 10, z: Math.round(r.sim.s.z), ...f });
      }, 100);
    }, label).catch(() => {});
  const unwatch = async (label) => {
    const got = await page.evaluate((label) => { clearInterval(window.__qaWI); const RW = window.__qaRow || { done: [] }; return { log: (window.__qaW || {})[label] || [], rows: RW.done.filter((d) => d.label === label) }; }, label).catch(() => ({ log: [], rows: [] }));
    report.words = report.words || {};
    report.words[label] = got.log;
    report.rows = report.rows || {};
    report.rows[label] = got.rows;
    return got.log;
  };
  // (Round 12: the first race word, held chip and gate row a session meets in a run, each shot and audited once.)
  const met = {};
  const RACE = /passed|took the lead|lead|ahead|behind|riders/i;
  const peek = async (label) => {
    const f = await page.evaluate(() => window.__qaFlags || null).catch(() => null);
    if (!f) return;
    if (!met.race && RACE.test(f.call || '')) { met.race = 1; await audit(`${label}-race`); }
    if (!met.held && f.chip === 'held') { met.held = 1; await audit(`${label}-held`); }
    if (!met.row && f.row > 0) { met.row = 1; await audit(`${label}-row`); }
  };
  let cdp = null;
  const session = async () => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    return cdp;
  };
  const touchAt = async (x, y, holdMs = 60) => {
    const s = await session();
    await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await wait(holdMs);
    await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // A press as the player of this size makes it: a mouse click on a desk, a tap on touch.
  const pressSel = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, sel).catch(() => null);
    if (!r) return false;
    if (c.touch) await touchAt(r.x, r.y);
    else await page.mouse.click(r.x, r.y);
    return true;
  };
  const fk = (k, inSheet = false) => pressSel(`${inSheet ? '.gs9-sheet ' : ''}[data-fk="${k}"]`);
  const fkStarts = (k) => pressSel(`.gs9-sheet [data-fk^="${k}"]`);
  const has = (k) => page.evaluate((k) => Array.from(document.querySelectorAll(`[data-fk="${k}"]`)).some((e) => e.checkVisibility() && !e.closest('[inert]')), k).catch(() => false);
  const chip = async (name) => {
    const ok = await page.evaluate((name) => {
      const el = Array.from(document.querySelectorAll('.gs9-chip')).find((e) => e.checkVisibility() && (e.querySelector('.gs9-chip-name') || e).textContent.trim().startsWith(name));
      if (!el) return false;
      el.setAttribute('data-qa', 'chip');
      return true;
    }, name).catch(() => false);
    return ok ? pressSel('[data-qa="chip"]') : false;
  };
  const backspace = async (surface, ms = 900) => {
    const before = await sig();
    await page.keyboard.press('Backspace');
    await wait(ms);
    const after = await sig();
    report.keys.push({ surface, before, after, closed: after !== before });
    return after !== before;
  };
  // Back to the title, the results or the pause card by each sheet's own Close or Back.
  const closeAll = async () => {
    for (let i = 0; i < 5; i++) {
      const s = await sig();
      if (!s.startsWith('sheet') && s !== 'reel' && s !== 'photo') return;
      await page.keyboard.press('Backspace');
      await wait(800);
    }
  };
  // The sled carried along the safe line (and to 90 m from the line with `to`), as the lanes' captures carry it.
  const pin = (to, mode = '') =>
    page.evaluate(([to, mode]) => {
      window.__pinOn = true;
      window.__pinMode = mode;
      if (!window.__pinLoop) {
        window.__pinLoop = true;
        const loop = () => {
          const rr = window.__gs && window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
            const q = rr.sim.s, cc = rr.sim.course;
            // (Round 11: the line the sled is carried on. `gift`: through the nearest ghost 2 to 25 m ahead, at 38 m/s so
            // it is passed; `line`: through the next lamplit line's lamps, at 24 m/s; else the safe line at 30.)
            let lineX = null;
            let v = 30;
            const mode = window.__pinMode;
            if (mode === 'gift' && window.__gs.ghosts && window.__gs.ghosts.tracks) {
              const G = window.__gs.ghosts;
              const tick = rr.sim.tick;
              const P = window.__pinPose || (window.__pinPose = {});
              let best = null;
              for (const t of G.tracks) {
                try { if (!G.pose(t, tick, P) || P.done || P.finished) continue; } catch { continue; }
                const dz = P.z - q.z;
                if (dz > -1 && dz < 25 && (!best || dz < best.dz)) best = { dz, x: P.x };
              }
              if (best) { lineX = best.x; v = 38; }
            } else if (mode === 'line' && rr.sim.mx && rr.sim.mx.lines && rr.sim.mx.lineAt < rr.sim.mx.lines.length) {
              const ls = rr.sim.mx.lines[rr.sim.mx.lineAt].lamps;
              if (q.z > ls[0].z - 40 && q.z < ls[ls.length - 1].z + 3) {
                lineX = q.z <= ls[0].z ? ls[0].x : ls[ls.length - 1].x;
                for (let k = 1; k < ls.length; k++) if (q.z <= ls[k].z) { lineX = ls[k - 1].x + ((ls[k].x - ls[k - 1].x) * (q.z - ls[k - 1].z)) / (ls[k].z - ls[k - 1].z); break; }
                v = 24;
              }
            }
            const X = (z) => (lineX !== null ? lineX : cc.safeX(z));
            q.x = X(q.z); q.y = cc.ground(q.x, q.z);
            q.vx = lineX !== null ? 0 : ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * v) / 2; q.vz = v; q.vy = 0; q.speed = v; q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = mode ? 0 : 10;
          }
          requestAnimationFrame(loop);
        };
        loop();
      }
      if (to) {
        const r = window.__gs.run;
        if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      }
    }, [to, mode]);
  // (Round 11: what the run's new rules did, read from the sim: gifts given, the lines met, lit and put out.)
  const mechOf = (label) =>
    page.evaluate(() => {
      const r = window.__gs.run;
      const m = r && r.sim && r.sim.mx;
      return m ? { gifts: m.gifts, lines: m.lines.length, lineAt: m.lineAt, lampAt: m.lampAt, stats: JSON.parse(JSON.stringify(m.stats)) } : null;
    }).then((m) => { report.mech = report.mech || {}; report.mech[label] = m; return m; }).catch(() => null);
  // (Round 11: the gift. The sled is carried through the nearest ghost ahead for `s` seconds, then the safe line again.)
  const giftHunt = async (label, s = 8) => {
    step = label + '-gift';
    await pin(false, 'gift');
    const t0 = Date.now();
    let shot = false;
    while (Date.now() - t0 < s * 1000) {
      await wait(250);
      const said = await page.evaluate(() => Array.from(document.querySelectorAll('.gs-call-wrap')).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' | ')).catch(() => '');
      if (!shot && /Light from|light/i.test(said)) {
        shot = true;
        await audit(label + '-gift');
      }
    }
    await pin(false, '');
    await unpin();
    const m = await mechOf(label);
    if (!shot && m && m.gifts > 0) await audit(label + '-gift-after');
    return m;
  };
  const unpin = () => page.evaluate(() => { window.__pinOn = false; });
  const toResults = async () => {
    await pin(true);
    // (Round 12: the finish's last metres peeked twice, for a race word at the line.)
    await wait(700);
    await peek(runTag);
    await wait(700);
    await peek(runTag);
    const fin = await phase('finished', 40000);
    const res = await phase('results', 40000);
    if (runTag) await unwatch(runTag);
    await unpin();
    if (!fin || !res) report.notes.push(`${step}: the results did not come (finished ${fin}, results ${res})`);
    await wait(4200);
  };
  // Real input for `s` seconds: keys (or the mouse, with `mouse`) on a desk, the thumbs on touch.
  const ride = async (s, mouse = false) => {
    const t0 = Date.now();
    let i = 0;
    while (Date.now() - t0 < s * 1000) {
      const ph = await page.evaluate(() => window.__gs.phase).catch(() => '');
      if (ph !== 'run' && ph !== 'crashed') break;
      if (c.touch) {
        const S = await session();
        const sx = vp.width * 0.25, sy = vp.height * 0.62, dir = i % 2 ? 1 : -1;
        await S.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy, id: 1 }] });
        for (let j = 1; j <= 4; j++) {
          await S.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + dir * j * 12, y: sy, id: 1 }] });
          await wait(70);
        }
        await wait(200);
        await S.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        if (i % 3 === 1) {
          await S.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: vp.width * 0.8, y: vp.height * 0.6, id: 2 }] });
          await wait(900);
          await S.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else await wait(300);
      } else if (mouse) {
        await page.mouse.move(vp.width * (i % 2 ? 0.7 : 0.3), vp.height * 0.6, { steps: 6 });
        await wait(300);
        if (i % 3 === 1) {
          await page.mouse.down();
          await wait(900);
          await page.mouse.up();
        } else await wait(300);
      } else {
        const k = i % 2 ? 'KeyD' : 'KeyA';
        await page.keyboard.down(k);
        await wait(380);
        await page.keyboard.up(k);
        if (i % 3 === 1) {
          await page.keyboard.down('Space');
          await wait(900);
          await page.keyboard.up('Space');
        } else await wait(300);
      }
      i++;
      await peek(runTag);
    }
  };
  let runTag = 'run';
  const pause = async () => {
    if (c.touch && (await page.evaluate(() => !!Array.from(document.querySelectorAll('.gs-pausebtn')).find((e) => e.checkVisibility())))) await pressSel('.gs-pausebtn');
    else await page.keyboard.press('KeyP');
    await wait(1000);
  };
  const safeArea = async () => {
    if (!c.safe) return;
    const S = await session();
    const s = { top: 0, right: 0, bottom: 0, left: 0, ...c.safe };
    await S.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: s.top, topMax: s.top, right: s.right, rightMax: s.right, bottom: s.bottom, bottomMax: s.bottom, left: s.left, leftMax: s.left } }).then(() => report.notes.push(`safe area ${JSON.stringify(s)}`)).catch((e) => report.notes.push('safe area: ' + String(e).slice(0, 120)));
  };
  const ready = async (label) => {
    const t = Date.now();
    await phase('title', 120000);
    const ok = await page.waitForFunction(() => window.__gs && window.__gs.world && !window.__gs.world.warming && !!Array.from(document.querySelectorAll('[data-fk="ride"]')).find((e) => e.checkVisibility()), null, { timeout: 120000, polling: 100 }).then(() => true).catch(() => false);
    if (!ok) report.notes.push(`${label}: Ride never came ready`);
    return Date.now() - t;
  };
  const rideFromTitle = async (label) => {
    step = label + '-ride';
    const t = Date.now();
    if (!(await fk('ride'))) report.notes.push(`${label}: no Ride`);
    const ok = await phase('run', 60000);
    report.timings[label + 'RideToRunMs'] = ok ? Date.now() - t : null;
    return ok;
  };
  const again = async (label) => {
    step = label;
    if (!(await fk('again'))) {
      report.notes.push(`${label}: no Run Again button; Space`);
      await page.keyboard.press('Space');
    }
  };
  const T0 = Date.now();
  await safeArea();

  // ------------------------------------------------------------ a first visit
  if (c.parts.includes('first')) {
    step = 'first-clear';
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => {});
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
    await page.goto('about:blank');
    step = 'first-load';
    const tl = Date.now();
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await wait(1500);
    await audit('first-veil');
    await ready('first');
    report.timings.firstReadyMs = Date.now() - tl;
    await wait(1500);
    await audit('first-title');
    await backspace('first-title');
    for (let n = 1; n <= 3; n++) {
      if (n === 1) await rideFromTitle('first-run1');
      else {
        await again(`first-run${n}-again`);
        await phase('run', 60000);
      }
      step = `first-run${n}`;
      runTag = `first-run${n}`;
      await watch(runTag);
      const t0 = Date.now();
      // (Round 12: run 2 holds its start while the first gate's row stands, 3 s out, q2: waited for and shot.)
      if (n === 2) {
        const row = await page.waitForFunction(() => window.__qaFlags && window.__qaFlags.row > 0, null, { timeout: 9000, polling: 100 }).then(() => true).catch(() => false);
        if (row) {
          met.row = 1;
          await wait(400);
          await audit('first-run2-row');
        } else report.notes.push('run 2: no gate row in its first 9 s');
      }
      // Run 1's lessons: the steer, the crouch and the jump, each shot as it stands.
      if (n === 1) {
        await wait(1800);
        await audit('first-run1-2s');
        await ride(2.5);
        await audit('first-run1-5s');
        await ride(4);
        await audit('first-run1-10s');
        await ride(Math.max(0, c.ride - (Date.now() - t0) / 1000));
        // (Round 12: run 1 past 20 s, where the race may arrive: the sled carried 10 s more, then shot.)
        await pin(false, '');
        const tr = Date.now();
        while (Date.now() - tr < 10000) { await wait(500); await peek(runTag); }
        await unpin();
        await audit('first-run1-25s');
      } else {
        await ride(c.ride * 0.5, n === 2 && !c.touch);
        await audit(`first-run${n}-hud`);
        await ride(c.ride * 0.25);
        if (c.gift !== false) await giftHunt(`first-run${n}`);
        await ride(c.ride * 0.25);
      }
      step = `first-run${n}-finish`;
      await mechOf(`first-run${n}`);
      await toResults();
      await audit(`first-results${n}`);
      if (n === 1) await backspace('first-results1');
    }
    // Home, then a room and the garage where this save has them.
    step = 'first-home';
    if (await fk('home')) {
      await phase('title', 30000);
      await wait(2500);
      await audit('first-home-title');
      const doors = await page.evaluate(() => Array.from(document.querySelectorAll('[data-fk^="door-"]')).filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-fk'))).catch(() => []);
      report.notes.push(`first visit, after three runs: doors ${doors.join(', ') || 'none'}`);
      for (const d of doors.filter((x) => x !== 'door-garage')) {
        if (await fk(d)) {
          await wait(1400);
          await audit(`first-${d}`);
          await backspace(`first-${d}`);
          await closeAll();
        }
      }
      if (doors.includes('door-garage') && (await fk('door-garage'))) {
        await wait(4000);
        await audit('first-garage');
        await backspace('first-garage', 1800);
        await closeAll();
      }
    } else report.notes.push('first visit: no Home on the third results');
  }

  // ------------------------------------------------------------ a save at run 6 (round 11): its first lamplit line
  const loadSave = async (path) => {
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.route('**/__qa-save.json', (r) => r.fulfill({ path, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__qa-save.json').then((x) => x.text()));
    await page.unroute('**/__qa-save.json');
    await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await page.goto('about:blank');
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
  };
  if (c.parts.includes('six') && c.six) {
    step = 'six-load';
    await loadSave(c.six);
    await ready('six');
    await wait(2000);
    await audit('six-title');
    // Settings, and How to Ride from it, each closed by Backspace.
    step = 'six-settings';
    if (await fk('door-settings')) {
      await wait(1200);
      await audit('six-settings');
      if (await fk('s-howto', true)) {
        await wait(1200);
        await audit('six-settings-howto');
        await backspace('six-settings-howto');
      } else report.notes.push('settings: no How to Ride');
      await backspace('six-settings');
      await closeAll();
    } else report.notes.push('six: no settings door');
    await rideFromTitle('six-run6');
    step = 'six-run6';
    runTag = 'six-run6';
    await watch(runTag);
    await ride(4);
    await audit('six-run6-hud');
    // Carried to 150 m before the first line, then through its lamps.
    const first = await page.evaluate(() => { const m = window.__gs.run.sim.mx; return m && m.lines.length ? { z: m.lines[0].lamps[0].z, ground: m.lines[0].ground, stage: m.lines[0].stage, n: m.lines.length } : null; }).catch(() => null);
    report.sixLine = first;
    if (first) {
      await page.evaluate((z) => { const s = window.__gs.run.sim.s; if (s.z < z) s.z = z; }, first.z - 150);
      await pin(false, 'line');
      const t0 = Date.now();
      const seen = {};
      while (Date.now() - t0 < 14000) {
        await wait(120);
        const st = await page.evaluate(() => {
          const m = window.__gs.run && window.__gs.run.sim.mx;
          const card = Array.from(document.querySelectorAll('.gs-card')).filter((e) => e.checkVisibility({ opacityProperty: true })).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' | ');
          const call = Array.from(document.querySelectorAll('.gs-call-wrap')).filter((e) => e.checkVisibility({ opacityProperty: true })).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' | ');
          return { card, call, lampAt: m ? m.lampAt : null, lineAt: m ? m.lineAt : null, lit: m ? m.stats.lit : 0 };
        }).catch(() => ({}));
        if (/Lamplit/.test(st.card || '') && !seen.card) { seen.card = 1; await audit('six-line-card'); }
        if (st.lampAt >= 2 && st.lineAt === 0 && !seen.chip) { seen.chip = 1; await audit('six-line-chip'); }
        if (st.lit > 0 && !seen.lit) { seen.lit = 1; await wait(500); await audit('six-line-lit'); }
        if (st.lineAt >= 1 && (seen.lit || st.lampAt <= 0)) break;
      }
      await pin(false, '');
      await unpin();
      await mechOf('six-run6');
    } else report.notes.push('six: no lamplit line on this run');
    // The pause card's How to Ride.
    await pause();
    await audit('six-pause');
    if (await fk('p-howto')) {
      await wait(1200);
      await audit('six-pause-howto');
      await backspace('six-pause-howto', 1100);
    } else report.notes.push('pause: no How to Ride');
    await backspace('six-pause', 1100);
    if (await page.evaluate(() => window.__gs.paused)) {
      if (!(await fk('resume'))) await page.keyboard.press('KeyP');
      await wait(600);
    }
    step = 'six-run6-finish';
    await toResults();
    await audit('six-results');
  }

  // ------------------------------------------------------------ a mid-50 save
  if (c.parts.includes('mid') && c.save) {
    step = 'mid-load';
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.route('**/__qa-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__qa-save.json').then((x) => x.text()));
    await page.unroute('**/__qa-save.json');
    await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await page.goto('about:blank');
    const tl = Date.now();
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const M0 = Date.now();
    await ready('mid');
    report.timings.midReadyMs = Date.now() - tl;
    await wait(2000);
    await audit('mid-title');
    // The switch to a new mountain, under its veil, then Ride.
    step = 'mid-switch';
    const from = await page.evaluate(() => window.__gs.mountain.id);
    // (A tier the auto tier changes on the title is compiled behind the place's veil, and a chip pressed under a veil is
    // not taken: the veil is waited out first, and kept as a note when it came.)
    const veil = () => page.evaluate(() => !!(window.__gs.ui.title && window.__gs.ui.title.travelling)).catch(() => false);
    if (await veil()) {
      const tv = Date.now();
      await shoot('mid-title-veil');
      await page.waitForFunction(() => !(window.__gs.ui.title && window.__gs.ui.title.travelling), null, { timeout: 90000, polling: 100 }).catch(() => {});
      report.notes.push(`a veil stood over the title after it was ready (the tier ${await page.evaluate(() => window.__gs.frameStats().tier)}), ${Math.round((Date.now() - tv) / 100) / 10} s more`);
      await wait(800);
    }
    if (await chip(c.switchTo)) {
      await wait(700);
      await audit('mid-switch-veil');
      const ts = Date.now();
      await page.waitForFunction((from) => window.__gs.mountain.id !== from && !window.__gs.world.warming, from, { timeout: 90000, polling: 100 }).catch(() => report.notes.push('switch: never ready'));
      report.timings.switchReadyMs = Date.now() - ts + 700;
      await wait(1500);
      report.notes.push(`switch: ${from} to ${await page.evaluate(() => window.__gs.mountain.id)}`);
      await audit('mid-switch-title');
    } else report.notes.push(`switch: no chip ${c.switchTo}`);
    await rideFromTitle('mid-run1');
    step = 'mid-run1';
    runTag = 'mid-run1';
    await watch(runTag);
    // (Round 12: Lanternfall's first gate at 575 m from a save's run 2, DECISIONS 471: the sled carried along the safe
    // line until the row stands, then shot.)
    const gate = await page.evaluate(() => { const g = window.__gs.run.sim.charmGates; return { m: window.__gs.mountain.id, first: g && g.length ? Math.round(g[0].z) : null }; }).catch(() => null);
    report.midGate = gate;
    if (gate && gate.first !== null && gate.first > 300) {
      await ride(2);
      await pin(false, '');
      const row = await page.waitForFunction(() => window.__qaFlags && window.__qaFlags.row > 0, null, { timeout: 40000, polling: 100 }).then(() => true).catch(() => false);
      if (row) {
        await wait(600);
        await audit('mid-run1-row575');
        report.midGate.rowAt = report.screens['mid-run1-row575'].run;
        await wait(1500);
        await audit('mid-run1-row575-near');
      } else report.notes.push(`mid run 1: no row before the gate at ${gate.first} m`);
      await unpin();
    }
    await ride(c.ride * 0.6);
    await audit('mid-run1-hud');
    // The page hidden (another tab, the phone's home button): the run pauses, and the SDK hears no gameplayStop for it
    // (CrazyGames keeps focus and visibility itself). Its calls in this step are in the SDK list.
    step = 'mid-hidden';
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
    });
    await wait(700);
    report.hidden = { paused: await page.evaluate(() => !!window.__gs.paused), sdk: report.platform.filter((x) => x.step === 'mid-hidden').map((x) => x.t) };
    await page.evaluate(() => {
      delete document.hidden;
      delete document.visibilityState;
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    await wait(500);
    step = 'mid-run1';
    if (!report.hidden.paused) await pause();
    else await wait(500);
    await audit('mid-pause');
    if (await fk('p-settings')) {
      await wait(1100);
      await audit('mid-pause-settings');
      await backspace('mid-pause-settings');
    } else report.notes.push('pause: no Settings');
    if (await fk('p-photo')) {
      await wait(1600);
      await audit('mid-photo');
      await backspace('mid-photo', 1200);
    } else report.notes.push('pause: no Photo');
    await backspace('mid-pause', 1200);
    if (await page.evaluate(() => window.__gs.paused)) {
      report.notes.push('Backspace on the pause card left the run paused; Resume pressed');
      if (!(await fk('resume'))) await page.keyboard.press('KeyP');
      await wait(600);
    }
    await ride(c.ride * 0.4);
    step = 'mid-run1-finish';
    await toResults();
    await audit('mid-results1');
    if (await fk('details')) {
      await wait(1400);
      await audit('mid-details');
      if (await fk('reel')) {
        await wait(3000);
        await audit('mid-reel');
        await backspace('mid-reel', 1500);
      } else report.notes.push('no Watch Your Run in Details');
      await wait(400);
      if ((await sig()).startsWith('sheet')) await backspace('mid-details', 1000);
    } else report.notes.push('results: no Details');
    // (8c04eb90, q4 item 1: Details opened by a press of the mouse or a tap gives focus to the results' default as it
    // closes, the story or Run Again, so Space races. What holds focus is kept, then Space is pressed for run 2.)
    report.focus = report.focus || {};
    report.focus.detailsPointer = await page.evaluate(FOCUS).catch(() => null);
    let spaced = false;
    if ((await sig()) === 'results') {
      step = 'mid-run2-space';
      await page.keyboard.press('Space');
      spaced = await phase('run', 8000);
      report.focus.detailsPointerSpace = spaced ? 'raced' : await sig();
    }
    await closeAll();
    // Run 2, then Home: the rooms, a book, the garage and settings, each closed by Backspace.
    if (!spaced) await again('mid-run2-again');
    await phase('run', 60000);
    step = 'mid-run2';
    runTag = 'mid-run2';
    await watch(runTag);
    report.midRun2 = await page.evaluate(() => ({ m: window.__gs.mountain.id, mode: window.__gs.mode ?? null, daily: !!(window.__gs.run && window.__gs.run.daily) })).catch(() => null);
    await ride(c.ride * 0.5, !c.touch);
    await toResults();
    await audit('mid-results2');
    // (8c04eb90, q4 item 1: Details opened by keys, Tab to it and Enter, gives focus back to its button as it closes.)
    if (!c.touch) {
      step = 'mid-details-keys';
      let on = false;
      for (let i = 0; i < 16 && !on; i++) {
        await page.keyboard.press('Tab');
        await wait(150);
        on = await page.evaluate(() => { const a = document.activeElement; return !!a && a.getAttribute('data-fk') === 'details'; }).catch(() => false);
      }
      report.focus.detailsKeysReached = on;
      if (on) {
        await page.keyboard.press('Enter');
        await wait(1400);
        const open = (await sig()).startsWith('sheet');
        if (open) await audit('mid-details-keys');
        await page.keyboard.press('Escape');
        await wait(1000);
        report.focus.detailsKeys = { opened: open, after: await page.evaluate(FOCUS).catch(() => null), on: await sig() };
      }
      await closeAll();
    }
    step = 'mid-home';
    if (await fk('home')) {
      await phase('title', 30000);
      await wait(2000);
      const openers = [
        ['mid-room-daily', ['door-events']],
        ['mid-room-progress', ['door-progress']],
        ['mid-almanac', ['door-progress', 'almanac']],
        ['mid-twelve', ['door-progress', 'twelve']],
        ['mid-settings', ['door-settings']],
      ];
      for (const [name, path] of openers) {
        await closeAll();
        let ok = true;
        for (let i = 0; i < path.length && ok; i++) {
          ok = await fk(path[i], i > 0);
          await wait(1400);
        }
        if (!ok) {
          report.notes.push(`${name}: not opened`);
          continue;
        }
        await audit(name);
        await backspace(name);
        // (8c04eb90, q4 item 1: a room over the title opened by a press gives focus to Race as it closes.)
        if (path.length === 1) report.focus[name] = await page.evaluate(FOCUS).catch(() => null);
      }
      await closeAll();
      if (await fk('door-garage')) {
        await wait(4000);
        await audit('mid-garage');
        const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('[data-fk^="g-tab-"]')).filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-fk'))).catch(() => []);
        if (tabs[2] && (await fk(tabs[2]))) {
          await wait(900);
          await audit('mid-garage-shelf');
        }
        await backspace('mid-garage', 1800);
        await closeAll();
      } else report.notes.push('no garage door');
      await wait(1200);
      await rideFromTitle('mid-run3');
    } else {
      report.notes.push('results: no Home');
      await again('mid-run3-again');
    }
    await phase('run', 60000);
    step = 'mid-run3';
    runTag = 'mid-run3';
    await watch(runTag);
    await ride(c.ride * 0.4);
    await toResults();
    await audit('mid-results3');
    // (The pacing counts a run when Run Again ends it, app.ts runAgain: run 2 went Home, so one more run before the
    // midgame's three are counted.)
    await again('mid-run4-again');
    await phase('run', 60000);
    step = 'mid-run4';
    runTag = 'mid-run4';
    await watch(runTag);
    await ride(3);
    await toResults();
    // The midgame: Run Again once the 3 minutes have passed (three runs are done). It shows ads work this session.
    const left = c.midgameAt * 1000 - (Date.now() - M0);
    if (left > 0) {
      step = 'mid-wait-3min';
      report.notes.push(`waited ${Math.round(left / 1000)} s on the results for the 3 minutes`);
      await wait(left);
    }
    await again('mid-midgame');
    const sawAd = await page.waitForFunction(() => !!document.querySelector('[data-platform-mock-ad]'), null, { timeout: 8000, polling: 100 }).then(() => true).catch(() => false);
    if (sawAd) {
      await wait(500);
      await audit('mid-midgame-ad');
    } else report.notes.push('Run Again after 3 runs and 3 minutes: no midgame');
    await phase('run', 60000);
    step = 'mid-run5';
    runTag = 'mid-run5';
    await watch(runTag);
    await ride(3);
    await toResults();
    await audit('mid-results5-offer');
    step = 'mid-offer';
    if (await fk('double')) {
      await wait(900);
      await audit('mid-offer-wait');
      // (The mock's ad comes `mockAdDelay` late: its overlay is waited for, then its end.)
      await page.waitForFunction(() => !!document.querySelector('[data-platform-mock-ad]'), null, { timeout: 8000, polling: 100 }).catch(() => report.notes.push('the rewarded ad never showed'));
      await page.waitForFunction(() => !document.querySelector('[data-platform-mock-ad]'), null, { timeout: 15000, polling: 100 }).catch(() => {});
      await wait(1800);
      await audit('mid-offer-answer');
    } else report.notes.push('no Double Gifts offer on the results after the midgame');
    await backspace('mid-results-end');
  }

  // ------------------------------------------------------------ round 12: `?fps`, the corner and the report card
  if (c.parts.includes('fps') && c.save) {
    step = 'fps-load';
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.route('**/__qa-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__qa-save.json').then((x) => x.text()));
    await page.unroute('**/__qa-save.json');
    await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await page.goto('about:blank');
    await page.goto(c.base + c.q + '&fps', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready('fps');
    await wait(1500);
    await audit('fps-title');
    report.fps = {};
    const box = () =>
      page.evaluate(() => {
        const r = (s) => {
          const e = Array.from(document.querySelectorAll(s)).find((x) => x.checkVisibility());
          if (!e) return null;
          const b = e.getBoundingClientRect();
          return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)];
        };
        const fl = !!document.querySelector('.gs9-results.is-flipped');
        return { flipped: fl, card: r('.gs-fps-card'), mo: r('.gs9-mo'), go: r('[data-fk="again"]'), vw: innerWidth, vh: innerHeight };
      }).catch(() => null);
    for (const mirror of [false, true]) {
      const tag = mirror ? 'fps-mirror' : 'fps';
      if (mirror) {
        if (!(await has('mirror'))) {
          report.notes.push('fps: the title offers no mirror here');
          break;
        }
        await fk('mirror');
        await wait(1500);
        await audit('fps-mirror-title');
      }
      await rideFromTitle(`${tag}-run`);
      step = `${tag}-run`;
      runTag = `${tag}-run`;
      await watch(runTag);
      await ride(4);
      await audit(`${tag}-run`);
      step = `${tag}-finish`;
      await toResults();
      const card = await page.waitForFunction(() => { const e = document.querySelector('.gs-fps-card'); return !!e && e.checkVisibility(); }, null, { timeout: 8000, polling: 100 }).then(() => true).catch(() => false);
      if (!card) {
        report.notes.push(`${tag}: no report card on the results`);
      } else {
        await audit(`${tag}-card`);
        const b = await box();
        // (Whether the card's box meets the moment's or Ride's.)
        const meets = (p, q) => !!p && !!q && p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
        report.fps[tag] = { ...b, overMoment: b ? meets(b.card, b.mo) : null, overRide: b ? meets(b.card, b.go) : null };
        if (!mirror) {
          if (await pressSel('.gs-fps-card .gs9-b-secondary')) {
            await wait(500);
            report.fps.copy = await page.evaluate(() => { const e = document.querySelector('.gs-fps-card .gs9-b-secondary'); return e ? e.textContent : null; }).catch(() => null);
            await audit('fps-copied');
          } else report.notes.push('fps: no Copy');
        }
        await backspace(`${tag}-card`, 900);
      }
      if (!mirror) {
        step = 'fps-home';
        if (!(await fk('home'))) {
          report.notes.push('fps: no Home');
          break;
        }
        await phase('title', 30000);
        await ready('fps-home');
        await wait(1500);
      }
    }
  }

  // ------------------------------------------------------------ 8c04eb90: the title reel's Gablefall shot (p1 item 7)
  // The mid-50 save's title switched to Gablefall and its reel shot four times, 3 s apart; with each, where the reel's
  // riders are (the app's ghost poses) and who they are.
  if (c.parts.includes('reel') && c.save) {
    step = 'reel-load';
    await loadSave(c.save);
    await ready('reel');
    await wait(1500);
    const from = await page.evaluate(() => window.__gs.mountain.id).catch(() => '');
    if (from !== 'gablefall') {
      if (await chip('Gablefall')) await page.waitForFunction(() => window.__gs.mountain.id === 'gablefall' && !window.__gs.world.warming && !(window.__gs.ui.title && window.__gs.ui.title.travelling), null, { timeout: 90000, polling: 100 }).catch(() => report.notes.push('reel: Gablefall never ready'));
      else report.notes.push('reel: no Gablefall chip');
    }
    report.reel = [];
    for (let i = 1; i <= 4; i++) {
      await wait(i === 1 ? 2500 : 3000);
      await audit(`reel-gablefall-${i}`);
      report.reel.push(
        await page.evaluate(() => {
          const gs = window.__gs;
          const names = new Map(((gs.ghosts && gs.ghosts.tracks) || []).map((t) => [t.entry.id, t.entry.name]));
          const riders = [];
          for (const [id, p] of gs.ghostPoses || new Map()) if (p) riders.push({ name: names.get(id), z: Math.round(p.z), x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, done: !!p.done });
          return { m: gs.mountain.id, focus: gs.attract ? names.get(gs.attract.focus) : null, riders };
        }).catch((e) => ({ error: String(e).slice(0, 120) })),
      );
    }
  }

  // ------------------------------------------------------------ 8c04eb90: the stair of tags on the narrowest phones
  // (q4 item 5: on one tag a line, the leftmost arch's tag on top and the stair falling the way the arches go.) The
  // mid-50 save on Lanternfall, upright at 390x844 and 320x568, carried to its first gate's row; the row shot, and the
  // tags' boxes and the arches' screen x read from the world's arch tags.
  if (c.parts.includes('stair') && c.save) {
    report.stair = {};
    for (const [w, h] of [[390, 844], [320, 568]]) {
      const tag = `stair-${w}`;
      step = tag;
      await page.setViewportSize({ width: w, height: h });
      await loadSave(c.save);
      await ready(tag);
      await wait(1200);
      if (!(await chip(c.switchTo))) {
        report.notes.push(`${tag}: no ${c.switchTo} chip`);
        continue;
      }
      await page.waitForFunction((to) => window.__gs.mountain.name === to && !window.__gs.world.warming && !(window.__gs.ui.title && window.__gs.ui.title.travelling), c.switchTo, { timeout: 90000, polling: 100 }).catch(() => {});
      await wait(1200);
      await audit(`${tag}-title`);
      await rideFromTitle(tag);
      runTag = tag;
      await watch(tag);
      await wait(1500);
      await pin(false, '');
      const row = await page.waitForFunction(() => window.__qaFlags && window.__qaFlags.row > 0, null, { timeout: 40000, polling: 100 }).then(() => true).catch(() => false);
      if (row) {
        await wait(500);
        await audit(`${tag}-row`);
        report.stair[tag] = await page.evaluate(() => {
          const A = window.__gs.world.archTags;
          const n = A.nRects;
          const R = (a) => Array.from(a || []).slice(0, 3).map((v) => (typeof v === 'number' ? Math.round(v) : v));
          return { n, rects: A.rects.slice(0, n).map((r) => [Math.round(r.x0), Math.round(r.y0), Math.round(r.x1), Math.round(r.y1)]), xs: R(A.xs), placed: R(A.placed), up: R(A.up), ids: R(A.ids), order: R(A.order) };
        }).catch((e) => ({ error: String(e).slice(0, 120) }));
        await wait(1200);
        await audit(`${tag}-row-near`);
      } else report.notes.push(`${tag}: no row`);
      await unwatch(tag);
      await unpin();
    }
    await page.setViewportSize(vp);
  }

  step = 'end';
  report.seconds = Math.round((Date.now() - T0) / 1000);
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify(report);
}
