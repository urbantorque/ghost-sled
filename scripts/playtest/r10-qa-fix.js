// Round 10, the qa lane: the frames and console behind the lane's small fixes, before and after, on a release build.
//   oldsafari  a browser without Element.checkVisibility (Safari before 17.4, Chrome before 105) stood in for by taking
//              it away before the game's first script: a mid-50 save's run, its results with the Double Gifts offer
//              (ads marked working, as a midgame would), the offer pressed, its wait and its answer; the console kept.
//   names      each control whose words this round changed, its words on screen beside the name a screen reader or
//              voice control reads (aria-label): Pick the Daily, Cup and Trial in Daily and Cup, the pause card's
//              Home once armed, photo mode's Save With Card.
//   audio      a first visit with no press, then a press: the console's lines before and after the press.
//   playwright-cli -s=r10-qa eval "window.__qf = { base: 'http://127.0.0.1:4935/', out: 'C:/.../shots/r10/qa/fix/before-', save: 'C:/.../mid-50.json', parts: ['oldsafari', 'names'] }"
//   playwright-cli -s=r10-qa --raw run-code --filename=scripts/playtest/r10-qa-fix.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4935/', out: '', save: '', parts: ['oldsafari', 'names'], q: '?platform=mock&mockAds=1&mockAdDelay=800' }, (await page.evaluate(() => window.__qf).catch(() => null)) || {});
  let step = 'boot';
  const report = { cfg: c, console: [], names: [], notes: [] };
  page.on('pageerror', (e) => report.console.push({ step, type: 'pageerror', text: String(e).slice(0, 300) }));
  page.on('console', (m) => {
    const ty = m.type();
    if (ty === 'error' || ty === 'warning') report.console.push({ step, type: ty, text: m.text().slice(0, 300) });
  });
  const wait = (ms) => page.waitForTimeout(ms);
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const shoot = (n) => (c.out ? page.screenshot({ path: `${c.out}${n}.png` }).catch(() => {}) : Promise.resolve());
  // (The probe's own look at what is shown, through the saved method where the page has had it taken away.)
  const press = async (sel) => {
    const r = await page.evaluate((sel) => {
      const cv = (e) => (Element.prototype.__cv || Element.prototype.checkVisibility).call(e);
      const el = Array.from(document.querySelectorAll(sel)).find((e) => cv(e) && !e.closest('[inert]'));
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest' });
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, sel).catch(() => null);
    if (!r) return false;
    await page.mouse.click(r.x, r.y);
    return true;
  };
  const fk = (k) => press(`[data-fk="${k}"]`);
  const nameOf = (sel, label) =>
    page.evaluate(([sel, label]) => {
      const cv = (e) => (Element.prototype.__cv || Element.prototype.checkVisibility).call(e);
      const el = Array.from(document.querySelectorAll(sel)).find((e) => cv(e));
      if (!el) return { label, missing: true };
      const shown = (el.querySelector('.gs9-b-t') || el).textContent.replace(/\s+/g, ' ').trim();
      const aria = el.getAttribute('aria-label') || '';
      return { label, shown, aria, inName: !aria || aria.toLowerCase().includes(shown.toLowerCase()) };
    }, [sel, label]);
  const loadSave = async () => {
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.route('**/__qa-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__qa-save.json').then((x) => x.text()));
    await page.unroute('**/__qa-save.json');
    await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await page.goto('about:blank');
  };
  const ready = () => page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && window.__gs.world && !window.__gs.world.warming && !!document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 100 }).catch(() => {});
  const toLine = async () => {
    await page.evaluate(() => {
      const r = window.__gs.run;
      const loop = () => {
        const rr = window.__gs.run;
        if (rr && window.__gs.phase === 'run') {
          const q = rr.sim.s, cc = rr.sim.course;
          q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z); q.vz = 30; q.vx = 0; q.vy = 0; q.speed = 30; q.grounded = true; q.invuln = 10;
          requestAnimationFrame(loop);
        }
      };
      if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      loop();
    });
    await phase('results', 40000);
    await wait(4200);
  };

  if (c.parts.includes('oldsafari')) {
    step = 'oldsafari';
    await page.addInitScript(() => {
      Element.prototype.__cv = Element.prototype.checkVisibility;
      delete Element.prototype.checkVisibility;
    });
    await loadSave();
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    report.notes.push(`checkVisibility in the page: ${await page.evaluate(() => typeof Element.prototype.checkVisibility)}`);
    await wait(1500);
    await fk('ride');
    await phase('run', 60000);
    await wait(2500);
    step = 'oldsafari-results';
    // (Ads shown to work this session, as the session's first midgame would show them, before the results ask.)
    await page.evaluate(() => { window.__gs.platform.ads = 'on'; });
    await toLine();
    await shoot('oldsafari-results');
    step = 'oldsafari-offer';
    if (await fk('double')) {
      await wait(500);
      await shoot('oldsafari-offer-wait');
      await page.waitForFunction(() => !!document.querySelector('[data-platform-mock-ad]'), null, { timeout: 8000, polling: 100 }).catch(() => report.notes.push('no ad showed'));
      await page.waitForFunction(() => !document.querySelector('[data-platform-mock-ad]'), null, { timeout: 15000, polling: 100 }).catch(() => {});
      await wait(1500);
      step = 'oldsafari-answer';
      await shoot('oldsafari-answer');
      report.notes.push(`after the ad: focus on ${await page.evaluate(() => (document.activeElement && document.activeElement.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40))}; ui inert ${await page.evaluate(() => Array.from(document.querySelectorAll('.gs-ui')).some((e) => e.inert))}`);
    } else report.notes.push('no Double Gifts offer');
  }

  if (c.parts.includes('names')) {
    step = 'names';
    await loadSave();
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(1500);
    if (await fk('door-events')) {
      await page.waitForFunction(() => !!document.querySelector('[data-fk^="choose-"]'), null, { timeout: 30000, polling: 250 }).catch(() => {});
      await wait(800);
      await shoot('names-room');
      for (const k of ['daily', 'cup', 'trial']) report.names.push(await nameOf(`[data-fk="choose-${k}"]`, `choose-${k}`));
      await page.keyboard.press('Backspace');
      await wait(900);
    }
    await fk('ride');
    await phase('run', 60000);
    await wait(2000);
    await page.keyboard.press('KeyP');
    await wait(1000);
    await fk('p-home');
    await wait(400);
    await shoot('names-quit');
    report.names.push(await nameOf('[data-fk="p-home"]', 'p-home armed'));
    await page.keyboard.press('KeyP');
    await wait(800);
    await toLine();
    if (await fk('photo')) {
      await wait(1500);
      await shoot('names-photo');
      report.names.push(await nameOf('[data-fk="ph-card"]', 'ph-card'));
      report.names.push(await nameOf('[data-fk="ph-save"]', 'ph-save'));
    } else report.notes.push('no Photo on the results');
  }

  if (c.parts.includes('firstload')) {
    // A first visit with no press, `loads` times: every console line with its time from the load, and the sound's
    // context each second (none, suspended or running), for 10 s.
    report.loads = [];
    for (let i = 0; i < (c.loads || 3); i++) {
      step = `firstload-${i + 1}`;
      await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await page.goto('about:blank');
      const before = report.console.length;
      const t0 = Date.now();
      const seen = [];
      const onMsg = (m) => seen.push({ ms: Date.now() - t0, type: m.type(), text: m.text().slice(0, 80) });
      page.on('console', onMsg);
      await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
      const ctx = [];
      for (let s = 0; s < 10; s++) {
        await wait(1000);
        ctx.push(await page.evaluate(() => { const a = window.__gs && window.__gs.audio; return a && a.ctx ? a.ctx.state : 'none'; }).catch(() => 'n/a'));
      }
      page.off('console', onMsg);
      const warns = seen.filter((x) => x.type === 'warning' || x.type === 'error');
      report.loads.push({ warnings: warns.length, first: warns[0] || null, last: warns[warns.length - 1] || null, ctx: ctx.join(' '), titleAt: null, lines: report.console.length - before });
    }
  }

  if (c.parts.includes('chipfocus')) {
    // A phone held sideways (run in the land844 config): the title's chips with the pad's focus mark on one and the
    // keyboard's focus on another, and the ring each draws (its box-shadow and outline as the page computes them).
    step = 'chipfocus';
    await loadSave();
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(2000);
    report.chips = await page.evaluate(() => {
      const chips = Array.from(document.querySelectorAll('.gs9-chip')).filter((e) => e.checkVisibility());
      const sel = chips.find((e) => e.classList.contains('is-sel'));
      const other = chips.find((e) => !e.classList.contains('is-sel'));
      if (sel) sel.classList.add('gs-pad-focus');
      const read = (e) => {
        if (!e) return null;
        const cs = getComputedStyle(e);
        return { name: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 24), boxShadow: cs.boxShadow.slice(0, 160), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineOffset}`, ring: getComputedStyle(e, '::after').boxShadow.slice(0, 200) };
      };
      return { vw: innerWidth, vh: innerHeight, many: !!document.querySelector('.gs9-strip.is-many'), selPad: read(sel), otherBefore: read(other) };
    });
    await shoot('chipfocus-pad');
    // The keyboard: Tab until a chip that is not the pick has the focus.
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      const on = await page.evaluate(() => !!(document.activeElement && document.activeElement.classList.contains('gs9-chip') && !document.activeElement.classList.contains('is-sel')));
      if (on) break;
    }
    report.chips.keyFocus = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || !e.classList.contains('gs9-chip')) return null;
      const cs = getComputedStyle(e);
      return { name: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 24), focusVisible: e.matches(':focus-visible'), boxShadow: cs.boxShadow.slice(0, 160), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineOffset}`, ring: getComputedStyle(e, '::after').boxShadow.slice(0, 200) };
    });
    await shoot('chipfocus-key');
  }

  if (c.parts.includes('ctxprobe')) {
    // What makes Chrome print "The AudioContext was not allowed to start" before any press: a context made, or each
    // source started in it. On a blank page with no press, as a first visit has none.
    step = 'ctx-make';
    await page.goto('about:blank');
    await page.setContent('<html><body>probe</body></html>');
    await page.evaluate(() => { window.__ctx = new AudioContext(); });
    await wait(400);
    report.notes.push(`made: ${await page.evaluate(() => window.__ctx.state)}`);
    step = 'ctx-gain';
    await page.evaluate(() => { const g = window.__ctx.createGain(); g.connect(window.__ctx.destination); window.__g = g; });
    await wait(300);
    step = 'ctx-start1';
    await page.evaluate(() => { const o = window.__ctx.createOscillator(); o.connect(window.__g); o.start(); });
    await wait(300);
    step = 'ctx-start3';
    await page.evaluate(() => { for (let i = 0; i < 3; i++) { const b = window.__ctx.createBufferSource(); b.buffer = window.__ctx.createBuffer(1, 128, 48000); b.connect(window.__g); b.start(); } });
    await wait(300);
    step = 'ctx-suspend';
    await page.evaluate(() => window.__ctx.suspend());
    await wait(300);
    step = 'ctx-resume';
    await page.evaluate(() => { void window.__ctx.resume(); });
    await wait(300);
    step = 'ctx-close';
    await page.evaluate(() => window.__ctx.close());
  }

  if (c.parts.includes('callout')) {
    // A minor line with its points ("Drift +150", the callout line's own call), at the HUD's smallest unit.
    step = 'callout';
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(1200);
    await fk('ride');
    await phase('run', 60000);
    await wait(3000);
    // (A minor line as fx.ts builds one, put in the HUD's own callout slot so the HUD's sizes apply: a pop's points
    // count up from nothing, and a short line may take the fit rule, so a built line is read instead.)
    report.callout = await page.evaluate(() => {
      const slot = document.querySelector('.gs-callouts');
      if (!slot) return { missing: 'no callout slot' };
      const wrap = document.createElement('div');
      wrap.className = 'gs-call-wrap';
      wrap.innerHTML = '<div class="gs-call is-normal"><span class="gs-call-label"><span class="gs-call-t">Drift</span><span class="gs-call-count"></span></span><span class="gs-call-pts gs-num">+150</span></div>';
      slot.append(wrap);
      const pts = wrap.querySelector('.gs-call-pts');
      return { pts: parseFloat(getComputedStyle(pts).fontSize), line: parseFloat(getComputedStyle(wrap.firstElementChild).fontSize), vh: innerHeight };
    });
    await wait(200);
    await shoot('callout');
  }

  if (c.parts.includes('audio')) {
    step = 'audio-first';
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.evaluate(() => { localStorage.clear(); });
    await page.goto('about:blank');
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(6000);
    report.notes.push(`before a press: audio context ${await page.evaluate(() => (window.__gs.audio && window.__gs.audio.ctx ? window.__gs.audio.ctx.state : 'none'))}`);
    await shoot('audio-title');
    step = 'audio-press';
    await fk('ride');
    await phase('run', 60000);
    await wait(2500);
    report.notes.push(`after the press: audio context ${await page.evaluate(() => (window.__gs.audio && window.__gs.audio.ctx ? window.__gs.audio.ctx.state : 'none'))}, ready ${await page.evaluate(() => !!(window.__gs.audio && window.__gs.audio.ready))}`);
    await shoot('audio-run');
  }

  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify(report);
}
