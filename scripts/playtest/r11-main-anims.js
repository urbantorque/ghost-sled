async (page) => {
  // Round 11, the main lane after the sitting (DECISIONS 447): what the page animates during a Low run, and how often
  // its style and layout are touched. `?debug&autoride=1&m=<m>&tier=low` with r11-main-trace.js's safe-line pilot, no
  // throttle; at `at` s into the run, every animation the document holds (its target, name, state, iterations,
  // duration), and over `seconds` the page's style recalculations, layouts and their milliseconds (the CDP's
  // Performance metrics), the elements in the page and the HUD's.
  // With `click`, the run is the sitting's own (r10-smooth.js's low part): the title on a fresh save at `throttle` from
  // the navigation, Ride clicked after 2 s, the first run with its teaching, then the same pilot; the figures are read
  // at the throttle, and the frames' intervals over the same seconds (median, p95, over 33 and 50 ms).
  // playwright-cli run-code; window.__anCfg = { base, m, at, seconds, click, throttle }. Prints JSON.
  const c = Object.assign({ m: 5, at: 15, seconds: 10, click: false, throttle: 1 }, await page.evaluate(() => window.__anCfg || {}));
  const cdp = await page.context().newCDPSession(page);
  await page.goto(c.base + '?platform=mock', { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(1500);
  if (c.click) {
    await page.evaluate(() => { try { localStorage.clear(); } catch {} });
    if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
    await page.goto(`${c.base}?platform=mock&debug&tier=low&m=${c.m}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000 });
    await page.waitForTimeout(2000);
    await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
  } else await page.goto(`${c.base}?platform=mock&debug&autoride=1&m=${c.m}&tier=low`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: 60000 });
  await page.evaluate(() => {
    const app = window.__gs;
    const sim = app.run.sim;
    const co = sim.course;
    app.run.input = {
      sample: () => {
        const s = sim.s;
        if (!s.grounded) return { steer: 4, action: false };
        const look = s.z + 4 + s.speed * 0.35;
        const err = Math.atan2(co.safeX(look) - s.x, look - s.z) - s.velHeading + (co.safeX(s.z) - s.x) * 0.08;
        return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false };
      },
    };
  });
  await page.waitForTimeout(c.at * 1000);
  const anims = await page.evaluate(() =>
    document.getAnimations().map((a) => {
      const t = a.effect && a.effect.target;
      const tm = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
      return {
        kind: a.constructor.name,
        name: a.animationName || a.transitionProperty || a.id || '',
        target: t ? `${t.tagName.toLowerCase()}.${String(t.className).split(' ').slice(0, 3).join('.')}` : '',
        state: a.playState,
        iter: tm.iterations,
        dur: tm.duration,
        props: a.effect && a.effect.getKeyframes ? [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k).filter((x) => !['offset', 'easing', 'composite', 'computedOffset'].includes(x))))].join(',') : '',
      };
    }),
  );
  // (And every change made to the page's elements over the same seconds, by element and kind: what makes the style and
  // layout work.)
  await page.evaluate(() => {
    const key = (n) => {
      const e = n.nodeType === 1 ? n : n.parentElement;
      if (!e) return '?';
      return `${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ').filter(Boolean).slice(0, 2).join('.')}`;
    };
    const m = new Map();
    window.__mut = m;
    window.__mutObs = new MutationObserver((list) => {
      for (const r of list) {
        const k = `${key(r.target)} ${r.type === 'attributes' ? '@' + r.attributeName : r.type}`;
        m.set(k, (m.get(k) || 0) + 1);
      }
    });
    window.__mutObs.observe(document.body, { subtree: true, attributes: true, characterData: true, childList: true });
  });
  await cdp.send('Performance.enable');
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await page.evaluate(() => { const d = []; window.__anDts = d; let last = performance.now(); const tick = (t) => { d.push(t - last); last = t; if (window.__anDts === d) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.waitForTimeout(c.seconds * 1000);
  const fr = await page.evaluate(() => { const d = window.__anDts.slice(1); window.__anDts = null; const s = [...d].sort((x, y) => x - y); const q = (p) => +(s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? NaN).toFixed(1); return { n: d.length, p50: q(0.5), p95: q(0.95), over33: d.filter((x) => x > 33.4).length, over50: d.filter((x) => x > 50).length, scale: window.__gs.world && window.__gs.world.renderScale }; });
  const f0 = Math.round(fr.n / c.seconds);
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const d = (k) => +(m1[k] - m0[k]).toFixed(3);
  const mut = await page.evaluate(() => {
    window.__mutObs.disconnect();
    return [...window.__mut.entries()].sort((x, y) => y[1] - x[1]).slice(0, 30);
  });
  const els = await page.evaluate(() => ({ all: document.querySelectorAll('*').length, hud: document.querySelectorAll('.gs-hud *').length, mountain: window.__gs.mountain && window.__gs.mountain.id, z: Math.round(window.__gs.run ? window.__gs.run.sim.s.z : 0), phase: window.__gs.phase }));
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.goto('about:blank');
  return JSON.stringify({ cfg: c, els, fps: f0, frames: fr, perf: { recalcStyleCount: d('RecalcStyleCount'), recalcStyleMs: +(d('RecalcStyleDuration') * 1000).toFixed(1), layoutCount: d('LayoutCount'), layoutMs: +(d('LayoutDuration') * 1000).toFixed(1), scriptMs: +(d('ScriptDuration') * 1000).toFixed(1), taskMs: +(d('TaskDuration') * 1000).toFixed(1), seconds: c.seconds }, mut, anims });
}
