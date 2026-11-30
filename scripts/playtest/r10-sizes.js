// Round 10, the sizes lane (milestone 3, D4): every screen at one size, audited, on the dev server with a save fixture.
// Run by r10-sizes.sh, one part at a time, in one browser per size:
//   screens  every screen outside the run on a fixture (the title, each room and the views pushed in it, the books and
//            an album page, a mountain's board, the garage and each of its shelves, settings), then a run: the HUD,
//            the pause card, settings over it, photo mode; then the results with the ad offer, Details, the reel,
//            the offer pressed (its wait and its answer), and a second results with the ad blocker's line. What
//            Backspace does on each surface is checked as it goes.
//   moments  one ride by the pool's replay, shot when the HUD shows the fold (a callout line with its count pip), the
//            hush (the combo faded in the air) and the race pill's "behind you": the hud lane's last fixes.
//   notices  the ad's notices: an offer whose ad breaks, its toast, the wait while a midgame is asked for.
//   quick    a quick look at the screens named in `screens`.
//   cue      the scroll cue: each sheet that may scroll (and, with `strip`, the title's chips where they scroll) at its
//            top, half way and its end, with the fade at each edge and the chevron as the page computes them.
// The audit is r10-play.js's (the play lane's: words, type under 12 px, cut or clipped words, overlapping words, the
// controls and their boxes, the primary in view), with what this lane adds: words that leave their box (a pill, a
// button, a card), controls that overlap, and how near each control stands to the screen's edges. Its report has the
// play lane's shape (`screens`, `keys`, `errors`), so r10-play-bars.mjs reads it beside r10-play.js's.
//   playwright-cli -s=r10-sizes eval "window.__sz = { base: 'http://127.0.0.1:4990/', out: 'C:/.../shots/r10/sizes/before/', tag: 'cg907', stage: 'mid-50', part: 'screens' }"
//   playwright-cli -s=r10-sizes --raw run-code --filename=scripts/playtest/r10-sizes.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4990/', out: 'shots/r10/sizes/', tag: 'cg907', tier: 'high', part: 'screens', stage: 'mid-50', touch: false, q: '', demo: 2, ride: 40 }, (await page.evaluate(() => window.__sz).catch(() => null)) || {});
  const errors = [];
  const warns = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error') errors.push(t.slice(0, 240));
    else if (m.type() === 'warning') warns.push(t.slice(0, 240));
  });
  const report = { tag: c.tag, part: `sizes-${c.part}`, stage: c.stage, cfg: { ...c }, runs: [], screens: {}, keys: [], notes: [], moments: [] };
  const vp = page.viewportSize();
  report.viewport = vp;

  // ------------------------------------------------------------ in the page: the audit of one screen
  const AUDIT = (touch) => {
    const vw = innerWidth;
    const vh = innerHeight;
    const gs = window.__gs;
    const ui = gs && gs.ui;
    const menus = ui && ui.menus;
    const photo = document.querySelector('.gs-photo');
    const film = document.querySelector('.gs-film');
    let top = null;
    let topName = 'none';
    const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered') && !e.closest('[inert]'));
    if (film && film.checkVisibility()) {
      top = film;
      topName = 'reel';
    } else if (photo && photo.checkVisibility()) {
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
    const shown = (el) => !!el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && !el.closest('.gs-sr, .gs9-sr') && !el.closest('[inert]') && opacityOf(el) > 0.15;
    const inView = (r) => r.width >= 2 && r.height >= 4 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
    const kept = (el, r, hard = false) => {
      let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
      let inScroller = false;
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        // (This lane: a scroller is where a hard clip ends. What lies past its edge is its fold, a row or a tile to
        // scroll to, even where a sheet or the screen's edge hides it too: the phone garage's third tile, by design.)
        if (hard && /(auto|scroll)/.test(cs.overflowX + cs.overflowY)) {
          inScroller = true;
          break;
        }
        const b = e.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { x0 = Math.max(x0, b.left); x1 = Math.min(x1, b.right); }
        if (cs.overflowY !== 'visible') { y0 = Math.max(y0, b.top); y1 = Math.min(y1, b.bottom); }
      }
      if (!inScroller) { x0 = Math.max(x0, 0); y0 = Math.max(y0, 0); x1 = Math.min(x1, vw); y1 = Math.min(y1, vh); }
      const a = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      return r.width * r.height > 0 ? a / (r.width * r.height) : 0;
    };
    // (This lane: the part of a box left in sight inside every clipping ancestor and the viewport, a scroller's fold
    // included, so a tile under a strip's fold is not taken for one laid over the words below the strip.)
    const seen = (el, r) => {
      let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const b = e.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { x0 = Math.max(x0, b.left); x1 = Math.min(x1, b.right); }
        if (cs.overflowY !== 'visible') { y0 = Math.max(y0, b.top); y1 = Math.min(y1, b.bottom); }
      }
      return { left: Math.max(x0, 0), top: Math.max(y0, 0), right: Math.min(x1, vw), bottom: Math.min(y1, vh) };
    };
    // (This lane: the box a run of words is drawn in, the nearest ancestor drawn as one: a control, a filled or ringed
    // pill, a card. Words whose line box runs past it have left their box.)
    const alphaOf = (col) => {
      const m = /rgba?\(([^)]+)\)/.exec(col);
      if (!m) return 0;
      const p = m[1].split(',');
      return p.length < 4 ? 1 : Number(p[3]);
    };
    const boxOf = (el) => {
      for (let e = el; e && e !== scope && e !== document.body; e = e.parentElement) {
        if (e.matches('button, [role=button], [role=tab], [role=switch], kbd, .gs9-tag, .gs9-card, .gs9-b')) return e;
        const cs = getComputedStyle(e);
        if (cs.display === 'inline' || cs.display === 'contents') continue;
        if (alphaOf(cs.backgroundColor) > 0.08) return e;
        if (parseFloat(cs.borderTopWidth) >= 1 && alphaOf(cs.borderTopColor) > 0.08 && parseFloat(cs.borderLeftWidth) >= 1) return e;
        if (/inset/.test(cs.boxShadow) && /\b1(\.5)?px\b/.test(cs.boxShadow)) return e;
      }
      return null;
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
      if (kh < 0.97 && r.bottom > vh - 40) { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2) { kh = 1; break; } } }
      const cs = getComputedStyle(el);
      const own = (cs.overflowX !== 'visible' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1;
      let spill = null;
      if (k >= 0.97) {
        const bx = boxOf(el);
        if (bx) {
          const b = bx.getBoundingClientRect();
          const over = Math.max(b.left - r.left, b.top - r.top, r.right - b.right, r.bottom - b.bottom);
          if (over > 2 && b.width > 0) spill = [String(bx.className || bx.tagName).split(' ')[0].slice(0, 28), Math.round(over)];
        }
      }
      texts.push({ k, t: t.slice(0, 90), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), px: Math.round(parseFloat(cs.fontSize) * 10) / 10, cut: own || kh < 0.97, fold: k < 0.97 && kh >= 0.97, spill, el });
    }
    const overlaps = [];
    for (let i = 0; i < texts.length; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || a.k < 0.5 || b.k < 0.5) continue;
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const hh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (w <= 1 || hh <= 1) continue;
        if (hh <= 0.35 * Math.min(a.h, b.h)) continue;
        if (w * hh > 0.2 * Math.min(a.w * a.h, b.w * b.h)) overlaps.push([a.t.slice(0, 40), b.t.slice(0, 40), Math.round(w), Math.round(hh)]);
        if (overlaps.length > 40) break;
      }
    const controls = [];
    const ctlEls = [];
    const ctlSpills = [];
    for (const el of scope.querySelectorAll('button, [role=button], [role=tab], [role=switch], a[href], input, select')) {
      if (!shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (!inView(r) || kept(el, r) < 0.34) continue;
      const vis = (el.innerText || '').replace(/\s+/g, ' ').trim();
      const name = (el.getAttribute('aria-label') || vis || el.getAttribute('title') || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      ctlEls.push([el, seen(el, r)]);
      // (This lane: what a control holds is wider or taller than the control, its words or its glyph out of the pill.)
      // (A control that clips its own overflow, Ride with its passing light, is left to the cut check.)
      // (A centred row of a glyph and words overflows on both sides, and scrollWidth counts only the right: each child in
      // the flow is held to the control's box too.)
      // (Up and down, a line box set at line-height 1 reaches a few pixels past its glyphs: 4 px of that is not counted.)
      let over = Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight - 4);
      for (const k of el.querySelectorAll(':scope > *, :scope > * > *')) {
        const kcs = getComputedStyle(k);
        if (kcs.position === 'absolute' || kcs.position === 'fixed' || kcs.display === 'none') continue;
        const kr = k.getBoundingClientRect();
        if (kr.width < 1 || kr.height < 1) continue;
        over = Math.max(over, r.left - kr.left, kr.right - r.right);
      }
      over = Math.round(over);
      const ccs = getComputedStyle(el);
      if (over > 1 && el.clientWidth > 0 && ccs.display !== 'contents' && ccs.overflowX === 'visible' && ccs.overflowY === 'visible') ctlSpills.push([name.slice(0, 40) || el.dataset.fk || '', String(el.className).split(' ')[0].slice(0, 24), over]);
      controls.push({ name, fk: el.dataset.fk || '', primary: el.classList.contains('gs-btn-primary') || el.classList.contains('gs9-b-primary') || /primary/.test(el.className), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), inView: r.bottom <= vh + 1 && r.top >= -1 && r.left >= -1 && r.right <= vw + 1, kept: Math.round(kept(el, r) * 100) / 100, gaps: [Math.round(r.left), Math.round(r.top), Math.round(vw - r.right), Math.round(vh - r.bottom)] });
    }
    // (This lane: two controls whose boxes cross, neither inside the other.)
    const ctlOverlaps = [];
    for (let i = 0; i < ctlEls.length; i++)
      for (let j = i + 1; j < ctlEls.length; j++) {
        const [ea, a] = ctlEls[i], [eb, b] = ctlEls[j];
        if (ea.contains(eb) || eb.contains(ea)) continue;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const hh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 2 && hh > 2) ctlOverlaps.push([controls[i].name.slice(0, 30), controls[j].name.slice(0, 30), Math.round(w), Math.round(hh)]);
      }
    // (This lane: a control laid over words not its own, and anything laid over the logo, whose words the checks above
    // leave out.)
    const ctlOverText = [];
    for (const [el, r] of ctlEls)
      for (const t of texts) {
        if (el.contains(t.el) || t.el.contains(el) || t.k < 0.5) continue;
        const w = Math.min(r.right, t.x + t.w) - Math.max(r.left, t.x);
        const hh = Math.min(r.bottom, t.y + t.h) - Math.max(r.top, t.y);
        if (w > 2 && hh > 2 && w * hh > 0.2 * t.w * t.h) ctlOverText.push([(el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 24), t.t.slice(0, 24), Math.round(w), Math.round(hh)]);
      }
    const logoHits = [];
    const logo = topName === 'title' ? document.querySelector('.gs-title .gs-logo') : null;
    if (logo && shown(logo)) {
      const L = logo.getBoundingClientRect();
      for (const [el, r] of ctlEls) {
        const w = Math.min(L.right, r.right) - Math.max(L.left, r.left);
        const hh = Math.min(L.bottom, r.bottom) - Math.max(L.top, r.top);
        if (w > 2 && hh > 2) logoHits.push([(el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 24), Math.round(w), Math.round(hh)]);
      }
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
    const inViewCtl = controls.filter((x) => x.inView);
    const bottomGap = inViewCtl.length ? Math.min(...inViewCtl.map((x) => x.gaps[3])) : null;
    const edgeGap = inViewCtl.length ? Math.min(...inViewCtl.map((x) => Math.min(...x.gaps))) : null;
    return {
      phase: gs ? gs.phase : null,
      top: topName,
      vw,
      vh,
      touch,
      words: texts.reduce((n, x) => n + x.t.split(/\s+/).filter(Boolean).length, 0),
      texts: texts.map(({ el, k, ...x }) => x),
      small: texts.filter((x) => x.px < 12).map((x) => [x.t.slice(0, 40), x.px]),
      fold: texts.filter((x) => x.fold).map((x) => x.t.slice(0, 40)),
      cut: texts.filter((x) => x.cut).map((x) => [x.t.slice(0, 50), x.x, x.y, x.w, x.h]),
      spills: [...texts.filter((x) => x.spill).map((x) => [x.t.slice(0, 40), ...x.spill]), ...ctlSpills],
      overlaps,
      controls,
      ctlOverlaps,
      ctlOverText,
      logoHits,
      smallTargets: controls.filter((x) => x.w < 44 || x.h < 44).map((x) => [x.name || x.fk, x.w, x.h]),
      nearEdge: inViewCtl.filter((x) => Math.min(...x.gaps) < 12).map((x) => [x.name || x.fk, ...x.gaps]),
      bottomGap,
      edgeGap,
      primary: primary.map((x) => ({ name: x.name, inView: x.inView, kept: x.kept, x: x.x, y: x.y, w: x.w, h: x.h })),
      scrollers,
      focus: document.activeElement && document.activeElement !== document.body ? (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) : 'body',
    };
  };
  // What is on top now: the reel, photo mode, a sheet by its heading, the results, the title, else the phase.
  const SIG = () => {
    const gs = window.__gs;
    const ui = gs.ui;
    const film = document.querySelector('.gs-film');
    if (film && film.checkVisibility()) return 'reel';
    const ph = document.querySelector('.gs-photo');
    if (ph && ph.checkVisibility()) return 'photo';
    const sh = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.closest('[inert]') && !e.classList.contains('is-covered'));
    const top = ui.menus.topEl || sh[sh.length - 1];
    if (top) {
      const hd = top.querySelector('h1, h2, h3');
      // (Its own close key too: an album page and the album's contents share a heading.)
      const xs = Array.from(top.querySelectorAll('[data-fk^="close-"]')).filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-fk'));
      return 'sheet:' + (hd ? hd.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) : String(top.className).split(' ')[0]) + (xs.length ? ':' + xs.join(',') : '');
    }
    if (gs.paused) return 'paused';
    if (ui.results && ui.results.layer.open) return 'results';
    if (ui.title && ui.title.layer.open) return 'title';
    return String(gs.phase);
  };

  // ------------------------------------------------------------ helpers
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const shoot = async (name) => {
    const file = `${c.tag}-${c.stage}${c.safe ? '-safe' : ''}-${name}.png`;
    await page.screenshot({ path: c.out + file }).catch((e) => errors.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    return file;
  };
  const audit = async (name) => {
    const file = await shoot(name);
    const a = await page.evaluate(AUDIT, !!c.touch).catch((e) => ({ error: String(e).slice(0, 200) }));
    report.screens[`${c.stage}${c.safe ? '-safe' : ''}-${name}`] = { file, ...a };
    return a;
  };
  const sig = () => page.evaluate(SIG).catch(() => 'error');
  let cdp = null;
  const touchAt = async (x, y, holdMs = 60) => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(holdMs);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // A press as the player of this size makes it: a mouse click on a desk, a tap on a touch screen.
  const pressEl = async (sel) => {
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
  const fk = (k, inSheet = false) => pressEl(`${inSheet ? '.gs9-sheet ' : ''}[data-fk="${k}"]`);
  const byText = async (re) => {
    const sel = await page.evaluate((src) => {
      const re = new RegExp(src);
      const all = Array.from(document.querySelectorAll('button, [role=button], [role=tab]'));
      const el = all.find((b) => b.checkVisibility() && !b.closest('[inert]') && (re.test((b.getAttribute('aria-label') || '').trim()) || re.test((b.innerText || '').replace(/\s+/g, ' ').trim())));
      if (!el) return null;
      el.setAttribute('data-sz', src);
      return `[data-sz="${src.replace(/["\\]/g, '\\$&')}"]`;
    }, re.source);
    return sel ? pressEl(sel) : false;
  };
  // Back to the title (or the results, or the pause card) by each sheet's own Close or Back.
  const closeAll = async () => {
    for (let i = 0; i < 5; i++) {
      const done = await page.evaluate(() => {
        const ui = window.__gs.ui;
        const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered') && !e.closest('[inert]'));
        const top = (ui.menus.topEl && !window.__gs.paused ? ui.menus.topEl : null) ?? sheets.pop() ?? null;
        if (!top) return true;
        const x = top.querySelector('[data-fk^="close-"]') || Array.from(top.querySelectorAll('button')).find((b) => /^(Close|Back|Done)\b/.test((b.innerText || '').trim()));
        if (!x) return true;
        x.click();
        return false;
      }).catch(() => true);
      if (done) return;
      await page.waitForTimeout(700);
    }
  };
  // Backspace on the surface up now: what was on top before and after, and whether it closed.
  const backspace = async (surface, wait = 800) => {
    const before = await sig();
    await page.keyboard.press('Backspace');
    await page.waitForTimeout(wait);
    const after = await sig();
    report.keys.push({ surface, key: 'Backspace', before, after, closed: after !== before });
    return after !== before;
  };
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
        if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      }
    }, to);
  const unpin = () => page.evaluate(() => { window.__pinOn = false; });
  // (`safe: { top, right, bottom, left }`: the device's safe-area insets, as an iPhone's notch and home indicator give
  // them, through Chrome's own override, so env(safe-area-inset-*) reads them as a real phone would.)
  const safeArea = async () => {
    if (!c.safe) return;
    if (!cdp) cdp = await page.context().newCDPSession(page);
    const s = { top: 0, right: 0, bottom: 0, left: 0, ...c.safe };
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: s.top, topMax: s.top, right: s.right, rightMax: s.right, bottom: s.bottom, bottomMax: s.bottom, left: s.left, leftMax: s.left } }).then(() => report.notes.push(`safe area ${JSON.stringify(s)}`)).catch((e) => report.notes.push('safe area: ' + String(e).slice(0, 120)));
  };
  const warm = async (q) => {
    await safeArea();
    await page.goto(c.base + q, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await phase('title', 90000);
    // (A fresh browser compiles the world's programs first (the smooth lane's warm): the scene is drawn once it is done.)
    const t = Date.now();
    await page.waitForFunction(() => window.__gs && window.__gs.world && !window.__gs.world.warming, null, { timeout: 90000, polling: 250 }).catch(() => report.notes.push('the world was still warming after 90 s'));
    report.warmMs = Date.now() - t;
    if (c.safe) report.safeRead = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(d); const cs = getComputedStyle(d); const r = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '); d.remove(); return r; }).catch(() => null);
  };
  // To the line from a run, then the results' three beats.
  const toResults = async (before) => {
    await pin(true);
    await phase('finished', 30000);
    if (before) await page.evaluate(before).catch(() => {});
    await phase('results', 40000);
    await unpin();
    await page.waitForTimeout(4200);
  };

  // ------------------------------------------------------------ parts
  if (c.part === 'screens') {
    const st = c.stage;
    // (The mock platform, so the offers can be shown; each ad starts 2.5 s late so its wait is seen.)
    await warm(`?debug&save=${st}&tier=${c.tier}&platform=mock&mockAdDelay=2500${c.q}`);
    await page.waitForTimeout(3500);
    await audit('title');
    // The rooms and what is pushed in them, each with its path of presses, then Backspace on it.
    const openers = [
      ['room-daily', ['door-events']],
      ['league', ['door-events', 'league']],
      ['room-progress', ['door-progress']],
      ['almanac', ['door-progress', 'almanac']],
      ['album', ['door-progress', 'album']],
      ['album-page', ['door-progress', 'album', '^album-']],
      ['twelve', ['door-progress', 'twelve']],
      ['medals', ['door-progress', 'medals']],
      ['board', ['door-progress', 'medals', '^board-']],
      ['settings', ['door-settings']],
    ];
    for (const [name, path] of openers) {
      await closeAll();
      let ok = true;
      for (let i = 0; i < path.length && ok; i++) {
        const k = path[i];
        ok = k.startsWith('^') ? await pressEl(`.gs9-sheet [data-fk^="${k.slice(1)}"]`) : await fk(k, i > 0);
        await page.waitForTimeout(1300);
      }
      if (!ok) {
        report.notes.push(`${name}: not opened`);
        continue;
      }
      await audit(name);
      await backspace(name);
    }
    await closeAll();
    // The garage and each shelf.
    if (await fk('door-garage')) {
      await page.waitForTimeout(4000);
      await audit('garage');
      const tabs = await page.evaluate(() => Array.from(document.querySelectorAll('[data-fk^="g-tab-"]')).filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-fk'))).catch(() => []);
      for (const t of tabs.slice(1)) {
        if (await fk(t)) {
          await page.waitForTimeout(900);
          await audit(`garage-${t.slice(6)}`);
        }
      }
      await backspace('garage', 1800);
      await closeAll();
    } else report.notes.push('garage: no door');
    await page.waitForTimeout(800);
    // A run: the HUD, the pause card, settings over it, photo mode.
    if (!(await fk('ride'))) report.notes.push('no ride');
    await phase('run', 60000);
    await page.waitForTimeout(6000);
    await audit('hud-6s');
    const pauseByTouch = c.touch && (await page.evaluate(() => !!document.querySelector('.gs-pausebtn')));
    if (pauseByTouch) await pressEl('.gs-pausebtn');
    else await page.keyboard.press('KeyP');
    await page.waitForTimeout(1000);
    await audit('pause');
    await backspace('pause');
    if (await fk('p-settings')) {
      await page.waitForTimeout(1100);
      await audit('pause-settings');
      await backspace('pause-settings');
    }
    if (await fk('p-photo')) {
      await page.waitForTimeout(1600);
      await audit('photo');
      await backspace('photo', 1000);
    }
    if (await page.evaluate(() => window.__gs.paused)) {
      if (!(await fk('resume'))) await page.keyboard.press('KeyP');
    }
    await page.waitForTimeout(600);
    // The results with the offer: ads shown to work this session, and a garage purchase made.
    await toResults(() => {
      const gs = window.__gs;
      gs.platform.ads = 'on';
      const d = gs.save.data;
      if (!(d.lifetimeGifts > d.gifts)) d.lifetimeGifts = d.gifts + 1;
    });
    await audit('results');
    if (await fk('details')) {
      await page.waitForTimeout(1400);
      await audit('details');
      if (await fk('reel')) {
        await page.waitForTimeout(2600);
        await audit('reel');
        await backspace('reel', 1500);
      } else report.notes.push('no reel button in Details');
      await page.waitForTimeout(500);
      if ((await sig()).startsWith('sheet')) await backspace('details', 1000);
    }
    await closeAll();
    // The offer pressed: its wait, then its answer.
    if (await fk('double')) {
      await page.waitForTimeout(900);
      await audit('results-ad-loading');
      await page.waitForTimeout(5200);
      await audit('results-ad-done');
    } else if (await fk('revive')) {
      report.notes.push('the offer was Revive');
      await page.waitForTimeout(900);
      await audit('results-ad-loading');
    } else report.notes.push('no offer on the results');
    // A second run, its results with the ad blocker's line.
    if ((await sig()) === 'results') {
      if (!(await fk('again'))) await page.keyboard.press('Space');
      await phase('run', 30000);
      await page.waitForTimeout(1500);
      await toResults(() => {
        window.__gs.platform.blocked = true;
      });
      await audit('results-adblock');
    }
  }

  if (c.part === 'quick') {
    // A quick look while fixing: the screens named in `screens` (title, garage, settings, hud, photo, results), one each.
    const want = new Set(c.screens || ['title']);
    await warm(`?debug&save=${c.stage}&tier=${c.tier}&platform=mock${c.q}`);
    await page.waitForTimeout(2500);
    if (want.has('title')) await audit('q-title');
    // (With `picks`, the title with the Cup, the Trial (where open) and the Daily chosen in Daily and Cup, as round 9's
    // r9-truth.js shoots it: a Trial's rule stands over Ride.)
    if (c.picks) {
      for (const k of ['cup', 'trial', 'daily']) {
        await closeAll();
        if (!(await fk('door-events'))) break;
        await page.waitForFunction(() => !!document.querySelector('[data-fk="choose-cup"], [data-fk="choose-daily"]'), null, { timeout: 60000, polling: 250 }).catch(() => {});
        await page.waitForTimeout(500);
        if (await fk(`choose-${k}`, true)) {
          await page.waitForTimeout(1800);
          await audit(`q-title-${k}`);
        } else report.notes.push(`picks: no choose-${k}`);
      }
      await closeAll();
      await page.waitForTimeout(900);
    }
    if (want.has('garage') && (await fk('door-garage'))) {
      await page.waitForTimeout(3500);
      await audit('q-garage');
      await closeAll();
      await page.waitForTimeout(1800);
    }
    if (want.has('settings') && (await fk('door-settings'))) {
      await page.waitForTimeout(1200);
      await audit('q-settings');
      await closeAll();
      await page.waitForTimeout(900);
    }
    if (want.has('hud') || want.has('photo') || want.has('pause') || want.has('results')) {
      await fk('ride');
      await phase('run', 60000);
      await page.waitForTimeout(5000);
      if (want.has('hud')) await audit('q-hud');
      if (want.has('photo') || want.has('pause')) {
        if (c.touch) await pressEl('.gs-pausebtn');
        else await page.keyboard.press('KeyP');
        await page.waitForTimeout(1000);
        if (want.has('pause')) await audit('q-pause');
        if (want.has('photo') && (await fk('p-photo'))) {
          await page.waitForTimeout(1600);
          await audit('q-photo');
          await page.keyboard.press('Backspace');
          await page.waitForTimeout(900);
        }
        if (!(await fk('resume'))) await page.keyboard.press('KeyP');
        await page.waitForTimeout(600);
      }
      if (want.has('results')) {
        await toResults(() => {
          const gs = window.__gs;
          gs.platform.ads = 'on';
          const d = gs.save.data;
          if (!(d.lifetimeGifts > d.gifts)) d.lifetimeGifts = d.gifts + 1;
        });
        await audit('q-results');
      }
    }
  }

  if (c.part === 'notices') {
    // The ad's notices: an offer whose ad starts and breaks (its wait on the button, then "No Ad Ready" and the toast),
    // then the wait between runs while a midgame is asked for (the mock's ad a moment late, the 3 minutes at none).
    await warm(`?debug&save=${c.stage}&tier=${c.tier}&platform=mock&mockAdFail=1&mockAdDelay=1800&adclock=0${c.q}`);
    await page.waitForTimeout(2500);
    await fk('ride');
    await phase('run', 60000);
    await page.waitForTimeout(1500);
    const onWorks = () => {
      const gs = window.__gs;
      gs.platform.ads = 'on';
      const d = gs.save.data;
      if (!(d.lifetimeGifts > d.gifts)) d.lifetimeGifts = d.gifts + 1;
    };
    await toResults(onWorks);
    if (await fk('double')) {
      await page.waitForTimeout(700);
      await audit('notice-ad-loading');
      await page.waitForTimeout(2300);
      await audit('notice-ad-failed');
      await page.waitForTimeout(1200);
      await shoot('notice-ad-failed-later');
    } else report.notes.push('notices: no offer');
    for (let n = 2; n <= 3; n++) {
      if (!(await fk('again'))) await page.keyboard.press('Space');
      await phase('run', 30000);
      await page.waitForTimeout(1200);
      await toResults(onWorks);
    }
    if (!(await fk('again'))) await page.keyboard.press('Space');
    await page.waitForTimeout(900);
    await audit('notice-midgame-wait');
    await phase('run', 30000);
  }

  if (c.part === 'moments') {
    // One ride by the pool's replay; frames when the fold, the hush or "behind you" show (two of each at most).
    await warm(`?debug&save=${c.stage}&tier=${c.tier}&demo=${c.demo}${c.q}`);
    await page.waitForTimeout(2500);
    await fk('ride');
    await phase('run', 60000);
    const t0 = Date.now();
    const got = { fold: 0, hush: 0, behind: 0 };
    const WATCH = () => {
      const vis = (e) => !!e && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const hud = document.querySelector('.gs-hud');
      const combo = document.querySelector('.gs-combo-row');
      const pill = document.querySelector('.gs-next');
      const counts = Array.from(document.querySelectorAll('.gs-call-count')).filter((e) => vis(e) && e.textContent.trim());
      return {
        ph: window.__gs.phase,
        fold: counts.length ? counts.map((e) => e.closest('.gs-call').textContent.replace(/\s+/g, ' ').trim()).join(' | ') : null,
        hush: hud && hud.classList.contains('is-hush') && vis(combo) ? combo.textContent.replace(/\s+/g, ' ').trim() : null,
        behind: vis(pill) && /behind you/.test(pill.textContent) ? pill.textContent.replace(/\s+/g, ' ').trim() : null,
      };
    };
    while (Date.now() - t0 < c.ride * 1000) {
      const w = await page.evaluate(WATCH).catch(() => ({}));
      if (w.ph && w.ph !== 'run') break;
      for (const k of ['fold', 'hush', 'behind']) {
        if (w[k] && got[k] < 2) {
          got[k]++;
          const file = await shoot(`moment-${k}-${got[k]}`);
          const a = await page.evaluate(AUDIT, !!c.touch).catch(() => null);
          report.moments.push({ kind: k, at: Math.round((Date.now() - t0) / 100) / 10, words: w[k], file, small: a && a.small, overlaps: a && a.overlaps, spills: a && a.spills });
        }
      }
      await page.waitForTimeout(90);
    }
    // (A ride rarely repeats one line inside its life: if none folded, the same line is said twice by the callout line's
    // own call (ui.fx.pop), 300 ms apart, and shot as it folds. Its layout is the real one; the moment is made. A line
    // with no points, "1 km": a trick's points would go into the combo's figure and take no line while the combo shows.)
    if (!got.fold && (await page.evaluate(() => window.__gs.phase).catch(() => '')) === 'run') {
      await page.evaluate(() => window.__gs.ui.fx.pop('1 km', 0, 'normal')).catch(() => {});
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__gs.ui.fx.pop('1 km', 0, 'normal')).catch(() => {});
      await page.waitForTimeout(250);
      const w = await page.evaluate(WATCH).catch(() => ({}));
      const file = await shoot('moment-fold-made');
      const a = await page.evaluate(AUDIT, !!c.touch).catch(() => null);
      report.moments.push({ kind: 'fold (made)', at: Math.round((Date.now() - t0) / 100) / 10, words: w.fold, file, small: a && a.small, overlaps: a && a.overlaps, spills: a && a.spills });
    }
    report.notes.push(`moments seen: fold ${got.fold}, hush ${got.hush}, behind ${got.behind}`);
  }

  if (c.part === 'cue') {
    // The scroll cue (the sizes lane's second pass): each sheet that may scroll, and the title's strip where it scrolls,
    // shot at its top, half way and at its end, with what the cue reads there: how much is left to scroll, the fade at
    // each edge (--gs9-fold-t and -b) and the chevron's opacity. With nothing to scroll there should be neither.
    report.cue = [];
    await warm(`?debug&save=${c.stage}&tier=${c.tier}&platform=mock${c.q}`);
    await page.waitForTimeout(2500);
    const READ = (sel) => {
      const ui = window.__gs.ui;
      let host = null;
      let el = null;
      if (sel) el = host = document.querySelector(sel);
      else {
        const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered'));
        host = ui.menus.topEl && ui.menus.topEl.classList.contains('gs9-sheet') ? ui.menus.topEl : sheets.pop();
        el = host && host.querySelector(':scope > .gs9-sheet-body');
      }
      if (!el) return null;
      const cs = getComputedStyle(el);
      const ca = getComputedStyle(host, '::after');
      const inline = !!sel;
      const left = inline ? el.scrollWidth - el.clientWidth - el.scrollLeft : el.scrollHeight - el.clientHeight - el.scrollTop;
      return { over: inline ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight, at: Math.round(inline ? el.scrollLeft : el.scrollTop), left: Math.round(left), foldStart: cs.getPropertyValue('--gs9-fold-t').trim(), foldEnd: cs.getPropertyValue('--gs9-fold-b').trim(), chevron: sel ? null : ca.content !== 'none' ? Number(ca.opacity) : 'none', bar: inline ? null : el.offsetWidth - el.clientWidth };
    };
    const SCROLL = ([sel, to]) => {
      let el = sel ? document.querySelector(sel) : null;
      if (!sel) {
        const ui = window.__gs.ui;
        const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered'));
        const host = ui.menus.topEl && ui.menus.topEl.classList.contains('gs9-sheet') ? ui.menus.topEl : sheets.pop();
        el = host && host.querySelector(':scope > .gs9-sheet-body');
      }
      if (!el) return;
      if (sel) el.scrollLeft = to === 'end' ? el.scrollWidth : to === 'mid' ? (el.scrollWidth - el.clientWidth) / 2 : 0;
      else el.scrollTop = to === 'end' ? el.scrollHeight : to === 'mid' ? (el.scrollHeight - el.clientHeight) / 2 : 0;
    };
    const three = async (name, sel) => {
      const row = { name };
      for (const at of ['top', 'mid', 'end']) {
        if (at !== 'top') {
          if (!row.top || !(row.top.over > 0)) break;
          await page.evaluate(SCROLL, [sel, at]);
          await page.waitForTimeout(500);
        }
        row[at] = await page.evaluate(READ, sel).catch(() => null);
        row[`${at}File`] = await shoot(`cue-${name}-${at}`);
      }
      if (row.top && row.top.over > 0) await page.evaluate(SCROLL, [sel, 'top']);
      report.cue.push(row);
    };
    if (c.strip) await three('strip', '.gs9-strip');
    const sheets = c.sheets || [
      ['settings', ['door-settings']],
      ['room-progress', ['door-progress']],
      ['medals', ['door-progress', 'medals']],
      ['room-daily', ['door-events']],
      ['almanac', ['door-progress', 'almanac']],
    ];
    for (const [name, path] of sheets) {
      await closeAll();
      let ok = true;
      for (let i = 0; i < path.length && ok; i++) {
        ok = await fk(path[i], i > 0);
        await page.waitForTimeout(1300);
      }
      if (!ok) {
        report.notes.push(`cue ${name}: not opened`);
        continue;
      }
      await three(name, null);
    }
    await closeAll();
  }

  report.errors = errors;
  report.warns = warns.slice(0, 30);
  return JSON.stringify(report);
}
