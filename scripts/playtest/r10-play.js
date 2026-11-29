// Round 10, the play lane (milestone 0, D0): the first ten minutes as a new player, at CrazyGames' reviewer sizes and
// ours, on the dev server with the save fixtures. Run by r10-play.sh, one part at a time:
//   first    a fresh save: the first title, the first ride (the pinned rider, below), its results and Details, Run
//            Again; then runs 2 to `runs` ridden by the pool's replay (`?demo=<k>`, the save carried over), each one's
//            results; then Home and the rooms a new player opens (Daily and Cup, Progress, Garage, Settings)
//   stage    one ride on a fixture (`stage`, e.g. mid-50) by the pool's replay, for the HUD at a busier stage
//   screens  every screen on a fixture (title, the rooms, the books, garage, settings, pause, photo, the results and
//            Details), each one's layout audited; then what Escape, Backspace and P do on each surface
//   ads      the results' ad offers and the Run Again midgame on the platform the page got (the local CrazyGames SDK on
//            127.0.0.1 unless `?platform=mock`), a second Run Again pressed while the midgame is asked for
// The pilots. Run 1 is the review script's pinned rider (r10-review.js finishRun): held on the course's safe line at
// 30 m/s, so it never wrecks, with a responder that does what each lesson asks a moment after it shows (steer a
// second after "Steer"; hold the button for 0.8 s when a hold or a release is asked), through the input a player of
// that size has (keys on a desk, a touch on a touch screen). It never flies, so the air lessons wait for run 2. The
// later runs are the pool's replay: a recorded rider's inputs (`?demo=<k>`), which plays (carves, pops, flies, passes).
// Each ride is cut to `ride` seconds, then carried to the finish (finishRun), so the results come in seconds.
// While a ride runs, a sampler in the page keeps every 200 ms each HUD element and card on screen (its words, its box
// and its smallest type), the sim's state and the lesson up; frames every `every` s. Each screen's audit keeps its
// visible words, its controls (with their boxes: a touch target under 44 px is named), type under 12 px, cut or
// clipped text, overlapping text and whether the primary is in view without a scroll.
//   playwright-cli -s=r10-play eval "window.__p10 = { base: 'http://127.0.0.1:4930/', out: 'C:/.../shots/r10/play/', tag: 'cg907', part: 'first' }"
//   playwright-cli -s=r10-play --raw run-code --filename=scripts/playtest/r10-play.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4930/', out: 'shots/r10/play/', tag: 'cg907', tier: 'high', part: 'first', stage: 'mid-50', runs: 5, demo: 2, ride: 40, every: 3, touch: false, q: '' }, (await page.evaluate(() => window.__p10).catch(() => null)) || {});
  const errors = [];
  const warns = [];
  const platformLog = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (m) => {
    const t = m.text();
    if (t.startsWith('[platform]')) platformLog.push([Date.now(), t.slice(11, 120)]);
    if (m.type() === 'error') errors.push(t.slice(0, 240));
    else if (m.type() === 'warning') warns.push(t.slice(0, 240));
  });
  const report = { tag: c.tag, part: c.part, cfg: { ...c }, runs: [], screens: {}, keys: [], ads: null, notes: [], timings: {} };
  const vp = page.viewportSize();
  report.viewport = vp;

  // ------------------------------------------------------------ in the page: the audit of one screen
  const AUDIT = () => {
    const vw = innerWidth;
    const vh = innerHeight;
    const gs = window.__gs;
    const ui = gs && gs.ui;
    const menus = ui && ui.menus;
    const photo = document.querySelector('.gs-photo');
    let top = null;
    let topName = 'none';
    const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered') && !e.closest('[inert]'));
    if (photo && photo.checkVisibility()) {
      top = photo;
      topName = 'photo';
    } else if (menus && menus.topEl) {
      top = menus.topEl;
      topName = menus.settings.open ? 'settings' : menus.books.open ? 'books' : menus.sleds.open ? 'garage' : menus.garage && menus.garage.open ? 'garage' : 'pause';
    } else if (sheets.length) {
      top = sheets[sheets.length - 1];
      topName = 'sheet';
    } else if (ui && ui.results && ui.results.layer.open) {
      top = ui.results.layer.el;
      topName = 'results';
    } else if (ui && ui.title && ui.title.layer.open) {
      top = ui.title.layer.el;
      topName = 'title';
    }
    const scope = top && topName !== 'title' && topName !== 'results' ? top : document.querySelector('.gs-ui') || document.body;
    const opacityOf = (el) => {
      let a = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
      return a;
    };
    const shown = (el) => !!el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && !el.closest('.gs-sr') && !el.closest('[inert]') && opacityOf(el) > 0.15;
    const inView = (r) => r.width >= 2 && r.height >= 4 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
    // The share of r left inside every clipping ancestor (1 = whole).
    // (hard: only clips that hide for good, overflow hidden or clip, and the viewport; a scroller's fold is not a cut.)
    const kept = (el, r, hard = false) => {
      let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        if (hard && /(auto|scroll)/.test(cs.overflowX + cs.overflowY)) continue;
        const b = e.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { x0 = Math.max(x0, b.left); x1 = Math.min(x1, b.right); }
        if (cs.overflowY !== 'visible') { y0 = Math.max(y0, b.top); y1 = Math.min(y1, b.bottom); }
      }
      x0 = Math.max(x0, 0); y0 = Math.max(y0, 0); x1 = Math.min(x1, vw); y1 = Math.min(y1, vh);
      const a = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      return r.width * r.height > 0 ? a / (r.width * r.height) : 0;
    };
    const texts = [];
    const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || !shown(el)) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rs = Array.from(rg.getClientRects()).filter(inView);
      if (!rs.length) continue;
      const r = rs.reduce((a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }), { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 });
      r.width = r.right - r.left;
      r.height = r.bottom - r.top;
      if (el.closest('[class*=logo]') || el.closest('.gs-place-nwrap')) continue;
      const k = kept(el, r);
      if (k <= 0.02) continue;
      let kh = kept(el, r, true);
      // (A row at a sheet's foot, under a scroller, is the scroller's fold behind the sheet's own edge.)
      if (kh < 0.97 && r.bottom > vh - 40) { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2) { kh = 1; break; } } }
      const cs = getComputedStyle(el);
      // Cut: an ellipsis or clip on the element itself, or a part of the words outside a clip or the viewport.
      const own = (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1;
      texts.push({ k, t: t.slice(0, 90), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), px: Math.round(parseFloat(cs.fontSize) * 10) / 10, cut: own || kh < 0.97, fold: k < 0.97 && kh >= 0.97, el });
    }
    // Overlap: two runs of words from different blocks whose boxes cross by more than a fifth of the smaller.
    const overlaps = [];
    for (let i = 0; i < texts.length; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || a.k < 0.5 || b.k < 0.5) continue;
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const hh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (w <= 1 || hh <= 1) continue;
        // (Two lines whose line boxes touch, the ink apart: a vertical overlap of a third of the smaller or less.)
        if (hh <= 0.35 * Math.min(a.h, b.h)) continue;
        if (w * hh > 0.2 * Math.min(a.w * a.h, b.w * b.h)) overlaps.push([a.t.slice(0, 40), b.t.slice(0, 40), Math.round(w), Math.round(hh)]);
        if (overlaps.length > 40) break;
      }
    const controls = [];
    for (const el of scope.querySelectorAll('button, [role=button], [role=tab], [role=switch], a[href], input, select')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (!inView(r) || kept(el, r) < 0.34) continue;
      const vis = (el.innerText || '').replace(/\s+/g, ' ').trim();
      const name = (el.getAttribute('aria-label') || vis || el.getAttribute('title') || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      controls.push({ name, fk: el.dataset.fk || '', primary: el.classList.contains('gs-btn-primary') || el.classList.contains('gs9-b-primary') || /primary/.test(el.className), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), inView: r.bottom <= vh + 1 && r.top >= -1 && r.left >= -1 && r.right <= vw + 1, kept: Math.round(kept(el, r) * 100) / 100 });
    }
    const scrollers = [];
    for (const el of scope.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (!/(auto|scroll)/.test(cs.overflowY + cs.overflowX)) continue;
      if (el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) continue;
      if (!shown(el)) continue;
      scrollers.push({ cls: String(el.className).split(' ')[0], sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth });
    }
    const primary = controls.filter((x) => x.primary);
    return {
      phase: gs ? gs.phase : null,
      top: topName,
      vw,
      vh,
      words: texts.reduce((n, x) => n + x.t.split(/\s+/).filter(Boolean).length, 0),
      texts: texts.map(({ el, k, ...x }) => x),
      small: texts.filter((x) => x.px < 12).map((x) => [x.t.slice(0, 40), x.px]),
      fold: texts.filter((x) => x.fold).map((x) => x.t.slice(0, 40)),
      cut: texts.filter((x) => x.cut).map((x) => [x.t.slice(0, 50), x.x, x.y, x.w, x.h]),
      overlaps,
      controls,
      smallTargets: controls.filter((x) => x.w < 44 || x.h < 44).map((x) => [x.name || x.fk, x.w, x.h]),
      primary: primary.map((x) => ({ name: x.name, inView: x.inView, kept: x.kept, x: x.x, y: x.y, w: x.w, h: x.h })),
      scrollers,
      focus: document.activeElement && document.activeElement !== document.body ? (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) : 'body',
    };
  };

  // ------------------------------------------------------------ in the page: the ride's sampler
  const SAMPLER = () => {
    if (window.__p10s && window.__p10s.timer) clearInterval(window.__p10s.timer);
    const UNITS = [
      ['score', '.gs-score'], ['clock', '.gs-clock'], ['dist', '.gs-hud-dist'], ['stage', '.gs-leg'], ['wipe', '.gs-wipe'],
      ['mood', '.gs-mood'], ['countdown', '.gs-cd'], ['lantern', '.gs-lantern'], ['pause', '.gs-pausebtn'],
      ['place', '.gs-place'], ['rival', '.gs-next'], ['comboRow', '.gs-combo-row'], ['comboBar', '.gs-combo-track'],
      ['stake', '.gs-stake'], ['callout', '.gs-callouts > *'], ['avMirror', '.gs-av-mirror'], ['avMeter', '.gs-danger'],
      ['drift', '.gs-drift'], ['draft', '.gs-draft'], ['banner', '.gs-stage > *'], ['reveal', '.gs-slot > *'],
      ['fx', '.gs-fx > :not(.gs-spark):not(.gs-burst)'], ['hint', '.gs-hintlayer > *'], ['touchRing', '.gs-touch > *'],
      // (Round 10, the hud lane: the line to the finish under the time, and a race's line under the pill.)
      ['toline', '.gs-toline'], ['raceline', '.gs-raceline'],
    ];
    const opacityOf = (el) => {
      let a = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
      return a;
    };
    const pxOf = (el) => {
      let m = Infinity;
      let x = 0;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (!n.textContent.trim() || !n.parentElement || n.parentElement.closest('.gs-sr')) continue;
        if (!n.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const f = parseFloat(getComputedStyle(n.parentElement).fontSize);
        m = Math.min(m, f);
        x = Math.max(x, f);
      }
      return m === Infinity ? [0, 0] : [Math.round(m * 10) / 10, Math.round(x * 10) / 10];
    };
    const textOf = (el) => {
      let s = '';
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const p = n.parentElement;
        if (!p || p.closest('.gs-sr') || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        s += ' ' + n.textContent;
      }
      return s.replace(/\s+/g, ' ').trim().slice(0, 90);
    };
    // A box with no words is counted only if something of it is drawn: a fill, a border, an icon.
    const painted = (el) => {
      for (const e of [el, ...el.querySelectorAll('*')].slice(0, 40)) {
        const cs = getComputedStyle(e);
        if (e.tagName === 'svg' || e.tagName === 'CANVAS') return true;
        if (cs.backgroundImage !== 'none') return true;
        const m = /rgba?(([^)]+))/.exec(cs.backgroundColor);
        if (m && (m[1].split(',')[3] === undefined || Number(m[1].split(',')[3]) > 0.05)) return true;
        if (parseFloat(cs.borderTopWidth) > 0 && !/rgba([^)]*,s*0)/.test(cs.borderTopColor)) return true;
      }
      return false;
    };
    const S = { t0: performance.now(), rows: [], on: false, timer: 0 };
    window.__p10s = S;
    S.timer = setInterval(() => {
      if (!S.on) return;
      const gs = window.__gs;
      const units = [];
      for (const [key, sel] of UNITS)
        for (const el of document.querySelectorAll(sel)) {
          if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          const op = opacityOf(el);
          if (op < 0.15) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
          const txt = textOf(el);
          if (!txt && !painted(el)) continue;
          const cls = String(el.className).split(' ').filter((k) => k.startsWith('gs-') || k.startsWith('is-') || k.startsWith('k-') || k.startsWith('e-') || k.startsWith('t-')).slice(0, 4).join('.');
          units.push([key, txt, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), ...pxOf(el), Math.round(op * 100) / 100, cls]);
        }
      const run = gs && gs.run;
      const s = run && run.sim && run.sim.s;
      S.rows.push({
        t: Math.round(performance.now() - S.t0),
        ph: gs ? gs.phase : null,
        z: s ? Math.round(s.z) : null,
        v: s ? Math.round(s.speed) : null,
        gr: s ? !!s.grounded : null,
        hint: gs && gs.hints ? gs.hints.shown : null,
        mode: gs && gs.input ? gs.input.mode : null,
        // (Round 10: the save's lesson counts, so the teaching bar reads when steer, crouch and the jump were done.)
        lc: gs && gs.save && gs.save.data.hints ? { steer: gs.save.data.hints.steer || 0, crouch: gs.save.data.hints.crouch || 0, pop: gs.save.data.hints.pop || 0 } : null,
        u: units,
      });
    }, 200);
  };

  // ------------------------------------------------------------ helpers
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const shoot = async (name) => {
    const file = `${c.tag}-${name}.png`;
    await page.screenshot({ path: c.out + file }).catch((e) => errors.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    return file;
  };
  const audit = async (name) => {
    const file = await shoot(name);
    const a = await page.evaluate(AUDIT).catch((e) => ({ error: String(e).slice(0, 200) }));
    report.screens[name] = { file, ...a };
    return a;
  };
  let cdp = null;
  const touchAt = async (x, y, holdMs = 60, dx = 0) => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    if (dx) {
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        await page.waitForTimeout(Math.max(10, holdMs / steps));
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / steps, y, id: 1 }] });
      }
    } else await page.waitForTimeout(holdMs);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // A press on a control as the player of this size makes it: a mouse click on a desk, a tap on a touch screen.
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
      const all = Array.from(document.querySelectorAll('button, [role=button], [role=tab]'));
      const el = all.find((b) => b.checkVisibility() && !b.closest('[inert]') && (re.test((b.getAttribute('aria-label') || '').trim()) || re.test((b.innerText || '').replace(/\s+/g, ' ').trim())));
      if (!el) return null;
      el.setAttribute('data-p10', src);
      return `[data-p10="${src.replace(/["\\]/g, '\\$&')}"]`;
    }, re.source);
    return sel ? pressEl(sel) : false;
  };
  const closeTop = async () => {
    for (let i = 0; i < 4; i++) {
      const done = await page.evaluate(() => {
        const ui = window.__gs.ui;
        const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered') && !e.closest('[inert]'));
        const top = ui.menus.topEl ?? sheets.pop() ?? null;
        if (!top) return true;
        const x = top.querySelector('[data-fk^="close-"]') || Array.from(top.querySelectorAll('button')).find((b) => /^(Close|Back|Done)\b/.test((b.innerText || '').trim()));
        if (x) x.click();
        return false;
      });
      if (done) return;
      await page.waitForTimeout(700);
    }
  };
  // The pinned rider (r10-review.js): on the safe line at 30 m/s, never wrecking; `to` carries it to the finish.
  // (Round 10, the first lane: `softPin` holds the rider on the safe line and its speed up, but leaves its height to the
  // sim, so it rides the snow, holds a crouch and jumps off a lip as a player does; the default pin sets the sled's
  // vertical speed to nothing every frame, which the game reads as leaving the snow on a downhill.)
  const pin = (to) =>
    page.evaluate(([to, soft]) => {
      window.__pinOn = true;
      window.__pinSoft = soft;
      if (!window.__pinLoop) {
        window.__pinLoop = true;
        const loop = () => {
          const rr = window.__gs && window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
            const q = rr.sim.s, cc = rr.sim.course;
            if (window.__pinSoft) {
              q.x = cc.safeX(q.z);
              q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.speed = Math.max(q.speed, 22);
            } else {
              q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
              q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
            }
            q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
          }
          requestAnimationFrame(loop);
        };
        loop();
      }
      if (to) {
        const r = window.__gs.run;
        if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      }
    }, [to, !!c.softPin]);
  const unpin = () => page.evaluate(() => { window.__pinOn = false; });
  const samplerOn = (on) => page.evaluate((on) => { if (window.__p10s) { window.__p10s.on = on; if (on) { window.__p10s.t0 = performance.now(); window.__p10s.rows = []; } } }, on);
  const rows = () => page.evaluate(() => (window.__p10s ? window.__p10s.rows : []));
  // (Round 10, the first lane: "Hold to crouch" is answered by holding the button and keeping it held, "Release to jump"
  // by letting go: a touch held by its own id, or Space kept down.)
  let held = false;
  const holdDown = async () => {
    if (held) return;
    held = true;
    if (c.touch) {
      if (!cdp) cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: vp.width * 0.8, y: vp.height * 0.72, id: 7 }] });
    } else await page.keyboard.down('Space');
  };
  const holdUp = async () => {
    if (!held) return;
    held = false;
    if (c.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.keyboard.up('Space');
  };
  // The responder: a moment after a lesson shows, does what it asks with this size's input.
  const respond = async (kind) => {
    const w = vp.width, hgt = vp.height;
    if (kind === 'crouch') {
      await holdDown();
      return 'crouch';
    }
    if (kind === 'pop' && held) {
      await holdUp();
      return 'release';
    }
    if (kind === 'steer' || kind === 'spin') {
      if (c.touch) await touchAt(w * 0.3, hgt * 0.72, 500, w * 0.12);
      else {
        await page.keyboard.down('KeyD');
        await page.waitForTimeout(500);
        await page.keyboard.up('KeyD');
      }
      return 'steer';
    }
    if (kind === 'boostPop' || kind === 'pop' || kind === 'drift' || kind === 'flip' || kind === 'stomp') {
      if (c.touch) await touchAt(w * 0.8, hgt * 0.72, kind === 'stomp' ? 80 : 800);
      else {
        await page.keyboard.down('Space');
        await page.waitForTimeout(kind === 'stomp' ? 80 : 800);
        await page.keyboard.up('Space');
      }
      return 'hold';
    }
    if (kind === 'dash') {
      if (c.touch) await pressEl('.gs-lantern');
      else await page.keyboard.press('KeyE');
      return 'dash';
    }
    return null;
  };

  // One ride: frames every `every` s and the sampler, for `secs` s; the responder on run 1. Then to the finish.
  const ride = async (n, secs, responder) => {
    const out = { n, frames: [], responses: [], hintsSeen: [] };
    await phase('run', 30000);
    await samplerOn(true);
    const t0 = Date.now();
    let nextShot = 0;
    let lastHint = null;
    let answered = new Set();
    let hintSince = 0;
    while (Date.now() - t0 < secs * 1000) {
      const el = Date.now() - t0;
      if (el >= nextShot) {
        out.frames.push(await shoot(`run${n}-${String(Math.round(el / 1000)).padStart(2, '0')}s`));
        nextShot += c.every * 1000;
      }
      const st = await page.evaluate(() => ({ ph: window.__gs.phase, hint: window.__gs.hints && window.__gs.hints.shown })).catch(() => ({}));
      if (st.ph && st.ph !== 'run') break;
      if (st.hint !== lastHint) {
        lastHint = st.hint;
        hintSince = Date.now();
        if (st.hint) out.hintsSeen.push([Math.round((Date.now() - t0) / 100) / 10, st.hint]);
      }
      // (Round 10: the jump's lesson stands a second before its lip, so it is answered in half a second.)
      if (responder && st.hint && !answered.has(st.hint + ':' + out.hintsSeen.length) && Date.now() - hintSince > (st.hint === 'pop' ? 500 : 1000)) {
        answered.add(st.hint + ':' + out.hintsSeen.length);
        const did = await respond(st.hint);
        if (did) out.responses.push([Math.round((Date.now() - t0) / 100) / 10, st.hint, did]);
      }
      await page.waitForTimeout(150);
    }
    await holdUp();
    out.rideMs = Date.now() - t0;
    out.samples = await rows();
    await samplerOn(false);
    out.endPhase = await page.evaluate(() => window.__gs.phase);
    // To the finish, its card, then the results' three beats.
    if (out.endPhase === 'run') {
      await pin(true);
      await phase('finished', 30000);
    }
    const tf = Date.now();
    await page.waitForTimeout(700);
    out.frames.push(await shoot(`run${n}-finish-card`));
    await phase('results', 30000);
    out.toResultsMs = Date.now() - tf;
    await unpin();
    await page.waitForTimeout(600);
    out.frames.push(await shoot(`run${n}-results-0.6s`));
    await page.waitForTimeout(1200);
    out.frames.push(await shoot(`run${n}-results-1.8s`));
    await page.waitForTimeout(2200);
    out.results = await audit(`run${n}-results`);
    if (await byText(/^Details/)) {
      await page.waitForTimeout(1300);
      out.details = await audit(`run${n}-details`);
      await closeTop();
      await page.waitForTimeout(800);
    }
    return out;
  };
  const runAgain = async () => {
    const t = Date.now();
    const ok = (await pressEl('[data-fk="again"]')) || (await byText(/^(Run Again|Rematch|Ride|Today|Next)/));
    if (!ok) await page.keyboard.press('Space');
    const got = await phase('run', 20000);
    return { ms: Date.now() - t, got, how: ok ? 'button' : 'Space' };
  };
  const warm = async (q) => {
    await page.goto(c.base + q, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await phase('title', 90000);
  };

  // ------------------------------------------------------------ parts
  if (c.part === 'first') {
    const t0 = Date.now();
    await page.goto(`${c.base}?debug&save=fresh&tier=${c.tier}${c.q}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await phase('title', 90000);
    report.timings.loadToTitle = Date.now() - t0;
    await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && document.querySelector('[data-fk="ride"]').checkVisibility(), null, { timeout: 30000 }).catch(() => {});
    report.timings.loadToRide = Date.now() - t0;
    await page.waitForTimeout(2500);
    report.platform = await page.evaluate(() => ({ kind: window.__gs.platform.kind, ads: window.__gs.platform.adsAvailable, device: window.__gs.platform.deviceType, mode: window.__gs.input.mode, tier: window.__gs.tiers && window.__gs.tiers.tier }));
    await audit('run1-title');
    await page.evaluate(SAMPLER);
    const tr = Date.now();
    await pressEl('[data-fk="ride"]');
    await phase('run', 30000);
    report.timings.rideToRun = Date.now() - tr;
    await pin(false);
    const r1 = await ride(1, c.ride1 || c.ride, true);
    r1.pilot = 'pinned rider with the responder';
    report.runs.push(r1);
    // Run Again from the first results, then the pool's replay for the rest (the save carried, the fixture not set again).
    report.timings.again1 = await runAgain();
    await page.waitForTimeout(1500);
    await shoot('run2-start-after-again');
    // (Where the save lives on this page, before and after a reload: the dev server runs on CrazyGames' local SDK.)
    report.saveBefore = await page.evaluate(() => { const k = 'ghostsled.save.v1'; let sdk = null; try { const v = window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.data.getItem(k); sdk = v ? v.length : 0; } catch (e) { sdk = 'error'; } const ls = Object.keys(localStorage).map((x) => `${x}:${(localStorage.getItem(x) || '').length}`); return { kind: window.__gs.platform.kind, runs: window.__gs.save.data.runs, sdk, ls }; }).catch((e) => String(e).slice(0, 120));
    await page.goto(`${c.base}?debug&tier=${c.tier}&demo=${c.demo}${c.q}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await phase('title', 90000);
    await page.waitForTimeout(2500);
    report.saveAfter = await page.evaluate(() => { const k = 'ghostsled.save.v1'; let sdk = null; try { const v = window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.data.getItem(k); sdk = v ? v.length : 0; } catch (e) { sdk = 'error'; } const ls = Object.keys(localStorage).map((x) => `${x}:${(localStorage.getItem(x) || '').length}`); return { kind: window.__gs.platform.kind, runs: window.__gs.save.data.runs, sdk, ls }; }).catch((e) => String(e).slice(0, 120));
    await audit('run2-title');
    await page.evaluate(SAMPLER);
    await pressEl('[data-fk="ride"]');
    for (let n = 2; n <= c.runs; n++) {
      const r = await ride(n, c.ride, false);
      r.pilot = `the pool's replay (demo ${c.demo})`;
      report.runs.push(r);
      if (n < c.runs) report.timings[`again${n}`] = await runAgain();
    }
    // Home, and the rooms a new player opens.
    if (!(await byText(/^Home/))) await page.keyboard.press('Escape');
    await phase('title', 20000);
    await page.waitForTimeout(2500);
    await audit(`run${c.runs}-home-title`);
    for (const [door, name] of [['door-events', 'room-daily'], ['door-progress', 'room-progress'], ['door-garage', 'garage'], ['door-settings', 'settings']]) {
      if (await pressEl(`[data-fk="${door}"]`)) {
        await page.waitForTimeout(door === 'door-garage' ? 3500 : 1500);
        await audit(name);
        await closeTop();
        await page.waitForTimeout(900);
      } else report.notes.push(`no ${door} on the title after ${c.runs} runs`);
    }
  }

  if (c.part === 'stage') {
    await warm(`?debug&save=${c.stage}&tier=${c.tier}&demo=${c.demo}${c.q}`);
    await page.waitForTimeout(2500);
    await page.evaluate(SAMPLER);
    await pressEl('[data-fk="ride"]');
    const r = await ride(c.stage, c.ride, false);
    r.pilot = `the pool's replay (demo ${c.demo})`;
    report.runs.push(r);
  }

  if (c.part === 'screens') {
    const st = c.stage;
    await warm(`?debug&save=${st}&tier=${c.tier}${c.q}`);
    await page.waitForTimeout(3000);
    await audit(`${st}-title`);
    const openers = [
      ['room-daily', ['door-events']],
      ['room-progress', ['door-progress']],
      ['almanac', ['door-progress', 'almanac']],
      ['album', ['door-progress', 'album']],
      ['twelve', ['door-progress', 'twelve']],
      ['medals', ['door-progress', 'medals']],
      ['missions', ['door-progress', 'missions']],
      ['league', ['door-events', 'league']],
      ['garage', ['door-garage']],
      ['settings', ['door-settings']],
    ];
    for (const [name, path] of openers) {
      await closeTop();
      let ok = true;
      for (let i = 0; i < path.length && ok; i++) {
        ok = i === 0 ? await pressEl(`[data-fk="${path[i]}"]`) : await pressEl(`.gs9-sheet [data-fk="${path[i]}"]`);
        await page.waitForTimeout(name === 'garage' ? 3500 : 1200);
      }
      if (!ok) {
        report.notes.push(`${name}: not opened`);
        continue;
      }
      await audit(`${st}-${name}`);
      // What each key does here: Backspace, then (opened again) Escape. P only matters in a run.
      for (const key of ['Backspace', 'Escape']) {
        const before = await page.evaluate(() => (() => { const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered')); const top = window.__gs.ui.menus.topEl || sh[sh.length - 1]; const hd = top && top.querySelector('h1, h2, h3'); return top ? (hd ? hd.textContent.trim().slice(0, 30) : 'sheet') : 'none'; })());
        await page.keyboard.press(key);
        await page.waitForTimeout(800);
        const after = await page.evaluate(() => (() => { const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered')); const top = window.__gs.ui.menus.topEl || sh[sh.length - 1]; const hd = top && top.querySelector('h1, h2, h3'); return top ? (hd ? hd.textContent.trim().slice(0, 30) : 'sheet') : 'none'; })());
        report.keys.push({ surface: name, key, before, after, closed: after !== before });
        if (key === 'Backspace') {
          await closeTop();
          for (let i = 0; i < path.length; i++) {
            if (i === 0) await pressEl(`[data-fk="${path[i]}"]`);
            else await pressEl(`.gs9-sheet [data-fk="${path[i]}"]`);
            await page.waitForTimeout(name === 'garage' ? 2500 : 1000);
          }
        }
      }
    }
    await closeTop();
    // A run: pause with P, the pause card, Escape and Backspace on it, P again; photo from pause; then the results.
    await pressEl('[data-fk="ride"]');
    await phase('run', 30000);
    await page.waitForTimeout(6000);
    await audit(`${st}-hud-6s`);
    for (const key of ['Escape', 'Backspace']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(500);
      report.keys.push({ surface: 'run', key, paused: await page.evaluate(() => window.__gs.paused) });
    }
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(900);
    await audit(`${st}-pause`);
    for (const key of ['Escape', 'Backspace']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(600);
      report.keys.push({ surface: 'pause', key, paused: await page.evaluate(() => window.__gs.paused) });
    }
    if (await byText(/^Photo/)) {
      await page.waitForTimeout(1500);
      await audit(`${st}-photo`);
      await page.keyboard.press('Backspace');
      await page.waitForTimeout(900);
      report.keys.push({ surface: 'photo', key: 'Backspace', photoOpen: await page.evaluate(() => !!document.querySelector('.gs-photo') && document.querySelector('.gs-photo').checkVisibility()) });
    }
    if (await page.evaluate(() => window.__gs.paused)) await page.keyboard.press('KeyP');
    await page.waitForTimeout(600);
    report.keys.push({ surface: 'pause', key: 'P (resume)', paused: await page.evaluate(() => window.__gs.paused) });
    await pin(true);
    await phase('results', 40000);
    await unpin();
    await page.waitForTimeout(4000);
    await audit(`${st}-results`);
    if (await byText(/^Details/)) {
      await page.waitForTimeout(1300);
      await audit(`${st}-details`);
      await page.keyboard.press('Backspace');
      await page.waitForTimeout(800);
      report.keys.push({ surface: 'details', key: 'Backspace', closed: await page.evaluate(() => !Array.from(document.querySelectorAll('.gs9-sheet')).some((e) => e.checkVisibility() && !e.closest('[inert]'))) });
    }
  }

  if (c.part === 'ads') {
    // The offers on a wreck's results and a finish's, and the Run Again midgame after the third run.
    await warm(`?debug&save=${c.stage}&tier=${c.tier}${c.q}`);
    await page.waitForTimeout(3000);
    const ads = { platform: await page.evaluate(() => ({ kind: window.__gs.platform.kind, ads: window.__gs.platform.adsAvailable, adblock: window.__gs.adblock })), results: [], again: [] };
    await pressEl('[data-fk="ride"]');
    for (let n = 1; n <= 4; n++) {
      await phase('run', 30000);
      await page.waitForTimeout(2500);
      if (n === 1 && !c.noCrash) {
        // A wreck 200 m in: the Revive offer needs a crash past 120 m.
        await page.evaluate(() => { const r = window.__gs.run; r.sim.s.z = Math.max(r.sim.s.z, 260); });
        await page.waitForTimeout(400);
        await page.evaluate(() => { const r = window.__gs.run; r.sim.s.invuln = 0; r.sim.crash('tree'); window.__gs.crashed(); });
        const crashed = await phase('crashed', 8000);
        if (!crashed) { await pin(true); }
      } else await pin(true);
      await phase('results', 40000);
      await unpin();
      await page.waitForTimeout(4000);
      const offers = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((b) => b.checkVisibility() && /Watch Ad|Revive|Double/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
      ads.results.push({ n, crashed: await page.evaluate(() => window.__gs.run && window.__gs.run.sim.s.crashed), offers });
      await shoot(`ads-results-${n}`);
      if (n === 2 && !c.noDouble && offers.some((o) => /Double/.test(o))) {
        const before = platformLog.length;
        await byText(/Double Gifts/);
        await page.waitForTimeout(1200);
        await shoot('ads-double-during');
        await page.waitForTimeout(5000);
        await shoot('ads-double-after');
        ads.double = { log: platformLog.slice(before).map((x) => x[1]), offersAfter: await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((b) => b.checkVisibility() && /Watch Ad|Double/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ').trim())), toast: await page.evaluate(() => Array.from(document.querySelectorAll('.gs-stage > *')).map((e) => e.innerText.replace(/\s+/g, ' ').trim())) };
      }
      if (n < 4) {
        const before = platformLog.length;
        const t = Date.now();
        await pressEl('[data-fk="again"]') || (await page.keyboard.press('Space'));
        // On the third Run Again a midgame is asked for: press Run Again's key again while it is.
        if (n === 3) {
          await page.waitForTimeout(250);
          await shoot('ads-midgame-asked');
          await page.keyboard.press('Space');
          await page.waitForTimeout(250);
          await page.keyboard.press('Enter');
        }
        await phase('run', 30000);
        const starts = [];
        if (n === 3) {
          for (let i = 0; i < 12; i++) {
            starts.push(await page.evaluate(() => ({ ph: window.__gs.phase, runSeq: window.__gs.run ? window.__gs.run.sim.tick : null, z: window.__gs.run ? Math.round(window.__gs.run.sim.s.z) : null })));
            await page.waitForTimeout(500);
          }
        }
        ads.again.push({ n, ms: Date.now() - t, log: platformLog.slice(before).map((x) => x[1]), starts });
      }
    }
    report.ads = ads;
  }

  report.errors = errors;
  report.warns = warns.slice(0, 30);
  report.platformLog = platformLog.map((x) => x[1]);
  return JSON.stringify(report);
}
