// Round 11, the smooth3 lane: a first visit's first press, CPU-profiled. Nothing touches the page before the press (no
// evaluate, no waitForFunction, no locator: Playwright's evaluate counts as a user gesture and would unlock the sound
// early): the page is loaded in a page of its own, left `wait` ms, Ride found through the DevTools protocol's DOM (no
// script in the page), the profiler started, and Ride pressed with the mouse. The profile runs `after` ms past the press;
// then the page's long animation frames are read. Run under a config with the browser's real autoplay policy
// (load-gesture-headless: the sound's Core is built in the first gesture, as on a real first visit).
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4922/r11-smooth3/', out: '...' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth3-press.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4922/r11-smooth3/', q: '', wait: 16000, after: 2500, interval: 100, target: '[data-fk="ride"]', out: null }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const ctx = page.context();
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const errors = [];
  const logs = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
    else if (logs.length < 40) logs.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: c.interval });
  // (The long animation frames, observed from the document's start: an init script runs no code the page can see as a gesture.)
  await p.addInitScript(() => {
    window.__loaf = [];
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (e.duration > 50 && window.__loaf.length < 300) window.__loaf.push({ t: Math.round(e.startTime), dur: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.startTime + e.duration - e.renderStart), scripts: e.scripts.map((s) => [s.invoker, s.sourceFunctionName, Math.round(s.duration), Math.round(s.startTime), s.sourceURL ? s.sourceURL.split('/').pop() : '', s.sourceCharPosition]) });
      }).observe({ type: 'long-animation-frame', buffered: true });
    } catch {}
    window.__press = null;
    addEventListener('pointerdown', () => { if (window.__press === null) window.__press = performance.now(); }, { capture: true, once: true });
  });
  const tNav = Date.now();
  await p.goto(`${c.base}?platform=mock${c.q}`, { waitUntil: 'commit', timeout: 120000 });
  await p.waitForTimeout(c.wait);
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: c.target });
  let box = null;
  if (nodeId) {
    const { model } = await cdp.send('DOM.getBoxModel', { nodeId }).catch(() => ({ model: null }));
    if (model) {
      const q = model.content;
      box = [(q[0] + q[2] + q[4] + q[6]) / 4, (q[1] + q[3] + q[5] + q[7]) / 4];
    }
  }
  if (!box) errors.push('no target ' + c.target);
  await cdp.send('Profiler.start');
  const tPress = Date.now();
  if (box) await p.mouse.click(box[0], box[1]);
  await p.waitForTimeout(c.after);
  const { profile } = await cdp.send('Profiler.stop');
  // (After the press: the page may be read now.)
  const page2 = await p.evaluate(() => {
    const a = window.__gs;
    const au = a && a.audio;
    return { press: window.__press, loaf: window.__loaf, phase: a && a.phase, ready: au ? au.ready : null, ctx: au && au.ctx ? au.ctx.state : null, core: au ? !!au.core : null, now: performance.now() };
  }).catch((e) => ({ err: String(e).slice(0, 200) }));
  await p.close();
  return JSON.stringify({ cfg: c, wall: Date.now() - tNav, pressAfterNav: tPress - tNav, box, page: page2, profileStart: profile.startTime, profileEnd: profile.endTime, samples: profile.samples.length, errors, logs, profile });
}
