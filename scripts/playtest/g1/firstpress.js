// Round 12, the g1 lane (critics n4): the first press as a first visit meets it. Playwright's evaluate and waitForFunction
// are user gestures (notes/r12-lanes.md, The machine): a probe that polls the page before its press has unlocked the
// sound already. So the page measured is touched by nothing before its press: a fresh context (no storage), a page that
// is only loaded and waited on (waitForTimeout), the press a real click (page.mouse.click) at the Ride button, whose
// place a scout page in a context of its own read first (the title's layout is a first visit's at the same size).
// What is read comes from an init script, there before the page's own: every frame's interval, the App's frame
// callback timed once the App is up, the AudioContext's making, resume calls and state changes (wrapped on the
// constructor), the audio engine's unlock, buildCore and create timed on the engine once it is up, and the press
// itself. The console is listened to from outside (no gesture). Only after `after` ms past the press is the page read.
// The browser must be one opened without the autoplay flag (shots/r12/g1/scratch/headless-noautoplay.json).
//   playwright-cli -s=<s> eval "window.__fpCfg = { base: 'http://127.0.0.1:4922/', side: 'a' }"
//   playwright-cli -s=<s> --raw run-code --filename=scripts/playtest/g1/firstpress.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4922/', side: 'a', flat: false, w: 1280, h: 720, wait: 25000, after: 10000, q: '' }, (await page.evaluate(() => window.__fpCfg).catch(() => null)) || {});
  const browser = page.context().browser();
  const url = `${c.base}${c.flat ? '' : c.side + '/'}?platform=mock${c.q}`;
  // The scout: where the title's Ride button is, read in a context of its own.
  const sctx = await browser.newContext({ viewport: { width: c.w, height: c.h } });
  const sp = await sctx.newPage();
  let box = null;
  try {
    await sp.goto(url, { timeout: 120000 });
    await sp.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 250 });
    await sp.waitForTimeout(1500);
    box = await sp.locator('[data-fk="ride"]').first().boundingBox();
  } catch (e) {
    box = null;
  }
  await sctx.close();
  if (!box) return JSON.stringify({ error: 'the scout found no Ride button', cfg: c });
  // The first visit.
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h } });
  const p = await ctx.newPage();
  const t0 = Date.now();
  const con = [];
  p.on('console', (m) => con.push({ ms: Date.now() - t0, type: m.type(), text: m.text().slice(0, 300) }));
  p.on('pageerror', (e) => con.push({ ms: Date.now() - t0, type: 'pageerror', text: String(e).slice(0, 300) }));
  await p.addInitScript(() => {
    const L = (window.__fp = { dt: [], cb: [], press: null, calls: [], ac: [], hooked: false });
    const now = () => +performance.now().toFixed(1);
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      const Wrapped = function (...a) {
        const t = now();
        const x = new AC(...a);
        L.ac.push({ t, what: 'made', state: x.state, ms: +(performance.now() - t).toFixed(2) });
        x.addEventListener('statechange', () => L.ac.push({ t: now(), what: 'state', state: x.state }));
        return x;
      };
      Wrapped.prototype = AC.prototype;
      window.AudioContext = Wrapped;
      if (window.webkitAudioContext) window.webkitAudioContext = Wrapped;
      const res = AC.prototype.resume;
      AC.prototype.resume = function () {
        L.ac.push({ t: now(), what: 'resume', state: this.state });
        return res.call(this);
      };
    }
    addEventListener(
      'pointerdown',
      (e) => {
        if (!L.press) L.press = { t: now(), trusted: e.isTrusted, x: e.clientX, y: e.clientY, phase: window.__gs ? window.__gs.phase : null };
      },
      true,
    );
    let last = performance.now();
    const tick = (t) => {
      L.dt.push([+t.toFixed(1), +(t - last).toFixed(1)]);
      last = t;
      const a = window.__gs;
      if (a && a.world && !L.hooked) {
        L.hooked = true;
        L.hookedAt = now();
        const orig = a.frame;
        a.frame = function (n) {
          const s = performance.now();
          try {
            return orig.call(this, n);
          } finally {
            L.cb.push([+s.toFixed(1), +(performance.now() - s).toFixed(2)]);
          }
        };
        const au = a.audio;
        if (au) {
          for (const k of ['unlock', 'buildCore', 'create']) {
            if (typeof au[k] !== 'function') continue;
            const o = au[k];
            au[k] = function (...x) {
              const s = performance.now();
              try {
                return o.apply(this, x);
              } finally {
                L.calls.push([k, +s.toFixed(1), +(performance.now() - s).toFixed(2)]);
              }
            };
          }
          L.audioAtHook = { core: !!au.core, ctx: au.ctx ? au.ctx.state : null };
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await p.goto(url, { timeout: 120000 });
  await p.waitForTimeout(c.wait);
  const pressAt = Date.now() - t0;
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(c.after);
  // (Read only now, after the press.)
  const r = await p.evaluate(() => {
    const L = window.__fp;
    const g = window.__gs;
    const at = L.press ? L.press.t : null;
    const near = (t) => at !== null && t >= at - 200 && t <= at + 1500;
    const frames = L.dt.filter(([t]) => near(t));
    const cbs = L.cb.filter(([t]) => near(t));
    const before = L.dt.filter(([t]) => at !== null && t < at - 200 && t > at - 5200).map(([, d]) => d);
    const rel = (t) => (at === null ? null : +(t - at).toFixed(1));
    return {
      press: L.press,
      phaseNow: g ? g.phase : null,
      run: !!(g && g.run),
      hookedAt: L.hookedAt ?? null,
      audioAtHook: L.audioAtHook ?? null,
      audioNow: g && g.audio ? { core: !!g.audio.core, ctx: g.audio.ctx ? g.audio.ctx.state : null } : null,
      ac: L.ac.map((x) => ({ ...x, rel: rel(x.t) })),
      calls: L.calls.map(([k, t, ms]) => ({ k, rel: rel(t), ms })),
      pressFrames: { n: frames.length, max: frames.length ? Math.max(...frames.map(([, d]) => d)) : null, over33: frames.filter(([, d]) => d > 33.4).length, over50: frames.filter(([, d]) => d > 50).length, list: frames.map(([t, d]) => [rel(t), d]) },
      pressCallbacks: { n: cbs.length, max: cbs.length ? Math.max(...cbs.map(([, d]) => d)) : null, list: cbs.filter(([, d]) => d > 8).map(([t, d]) => [rel(t), d]) },
      before5s: before.length ? { n: before.length, max: Math.max(...before), over33: before.filter((d) => d > 33.4).length } : null,
    };
  });
  await ctx.close();
  return JSON.stringify({ cfg: c, box, pressAt, ...r, console: con.slice(0, 40) });
}
