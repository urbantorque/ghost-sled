// Round 11, the smooth4 lane: a first visit's first seconds, untouched (nothing evaluated before the end, so the page has
// no gesture: Playwright's evaluate is one), then the same page loaded again as a return visit. For each load, from the
// page's own clock: the first frame, the boot screen gone, the title's veil in and out, the AudioContext made (its
// constructor timed: the audio device's opening), every frame over 33 ms and every long animation frame with its scripts.
// `press`: ms after the load to press Ride with the mouse (found through the DevTools protocol, no script in the page),
// on load `pressOn` only (0, the first visit; 1, the return); 0 for none. `wait`: how long a load not pressed is left.
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4923/r11-smooth4/', out: '...' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth4-boot.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4923/r11-smooth4/', q: '', wait: 7000, again: true, press: 0, pressOn: 0, after: 3000, target: '[data-fk="ride"]' }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const ctx = page.context();
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await p.addInitScript(() => {
    const T = (window.__boot = { loaf: [], frames: [], marks: [], ac: [], press: null });
    const mark = (k) => T.marks.push([k, Math.round(performance.now())]);
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          if (e.duration > 50 && T.loaf.length < 300)
            T.loaf.push({ t: Math.round(e.startTime), dur: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.renderStart ? e.renderStart - e.startTime : 0), scripts: e.scripts.map((s) => [s.invoker, s.sourceFunctionName, Math.round(s.duration), Math.round(s.startTime - e.startTime), s.sourceURL ? s.sourceURL.split('/').pop() : '', s.sourceCharPosition]) });
      }).observe({ type: 'long-animation-frame', buffered: true });
    } catch {}
    // (The audio device's opening is the AudioContext's making: its constructor, timed.)
    for (const k of ['AudioContext', 'webkitAudioContext']) {
      const C = window[k];
      if (typeof C !== 'function') continue;
      const W = function (...a) {
        const t0 = performance.now();
        const x = new C(...a);
        T.ac.push({ t: Math.round(t0), ms: +(performance.now() - t0).toFixed(1), state: x.state });
        return x;
      };
      W.prototype = C.prototype;
      window[k] = W;
    }
    let last = 0;
    const tick = (t) => {
      if (last && t - last > 33.4 && T.frames.length < 2000) T.frames.push([Math.round(last), Math.round(t - last)]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    addEventListener('pointerdown', () => { if (T.press === null) T.press = Math.round(performance.now()); }, { capture: true, once: true });
    // The boot screen's going, and the title's veil.
    const watch = () => {
      const boot = document.getElementById('boot');
      let bootOn = !!boot;
      let veil = '';
      new MutationObserver(() => {
        if (bootOn && !document.getElementById('boot')) {
          bootOn = false;
          mark('boot gone');
        }
        const v = document.querySelector('.gs-t-veil');
        const s = v ? (v.hidden ? 'hidden' : v.className) : '';
        if (s !== veil) {
          veil = s;
          mark('veil ' + s);
        }
      }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    };
    if (document.documentElement) watch();
    else addEventListener('DOMContentLoaded', watch, { once: true });
  });
  const load = async (n) => {
    const t0 = Date.now();
    await p.goto(`${c.base}?platform=mock${c.q}`, { waitUntil: 'commit', timeout: 120000 });
    let pressed = false;
    if (n === c.pressOn && c.press > 0) {
      await p.waitForTimeout(c.press);
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: c.target });
      if (nodeId) {
        const { model } = await cdp.send('DOM.getBoxModel', { nodeId }).catch(() => ({ model: null }));
        if (model) {
          const q = model.content;
          await p.mouse.click((q[0] + q[2] + q[4] + q[6]) / 4, (q[1] + q[3] + q[5] + q[7]) / 4);
          pressed = true;
        }
      }
      if (!pressed) errors.push('no target ' + c.target);
      await p.waitForTimeout(c.after);
    } else await p.waitForTimeout(c.wait);
    const got = await p.evaluate(() => {
      const a = window.__gs;
      const ff = performance.getEntriesByName('gs-first-frame')[0];
      return { ...window.__boot, ff: ff ? Math.round(ff.startTime) : null, phase: a && a.phase, warming: a && a.world ? a.world.warming : null, ctx: a && a.audio && a.audio.ctx ? a.audio.ctx.state : null, core: a && a.audio ? !!a.audio.core : null, now: Math.round(performance.now()) };
    }).catch((e) => ({ err: String(e).slice(0, 200) }));
    return { n, wall: Date.now() - t0, pressed, ...got };
  };
  const loads = [await load(0)];
  if (c.again) loads.push(await load(1));
  await p.close();
  return JSON.stringify({ cfg: c, loads, errors });
}
