// Round 10, the load3 lane (notes/r10-load3.md): on a first visit, whether the run's pieces (world.ts loadPieces) are in
// before the title's first drawn frame. Each round a first visit (the HTTP cache and the save cleared) at each throttle;
// the page is watched every frame from its first script: when the World exists, when the pieces are in (world.spirit),
// when the compile behind the veil first ends (world.warming false), and what the title then shows of the pieces: the sky
// gates hung (spirit.gates.mesh.count) and the charm gates' mesh; and when the charm gates' own mesh is built and compiled
// (charmgates.ts join, on idle time), on this build and the base.
//   playwright-cli -s=r10-load3 eval "window.__pcCfg = { base: 'http://127.0.0.1:4926/load3/', throttles: [1, 4], rounds: 3 }"
//   playwright-cli -s=r10-load3 --raw run-code --filename=scripts/playtest/r10-load3-pieces.js > out.json
async (page) => {
  const c = Object.assign({ base: '', throttles: [1, 4], rounds: 3, query: '?platform=mock' }, (await page.evaluate(() => window.__pcCfg).catch(() => null)) || {});
  const cdp = await page.context().newCDPSession(page);
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.addInitScript(() => {
    const W = (window.__pcW = { world: null, pieces: null, warmEnd: null, gates: null, charm: null, charmIn: null });
    const tick = () => {
      const g = window.__gs;
      const w = g && g.world;
      const now = Math.round(performance.now());
      if (w && W.world === null) W.world = now;
      if (w && w.spirit && W.pieces === null) W.pieces = now;
      if (w && W.world !== null && !w.warming && W.warmEnd === null) {
        W.warmEnd = now;
        W.gates = w.spirit ? w.spirit.gates.mesh.count : null;
        W.charm = !!w.charmGates;
      }
      if (w && w.charmGates && w.charmGates.mesh && W.charmIn === null) W.charmIn = now;
      if ((W.warmEnd === null || W.pieces === null || W.charmIn === null) && now < 20000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const rows = [];
  await page.goto(c.base + c.query, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(3000);
  for (let r = 0; r < c.rounds; r++)
    for (const t of c.throttles) {
      await cdp.send('Network.enable').catch(() => {});
      await cdp.send('Network.clearBrowserCache').catch(() => {});
      await page.evaluate(() => localStorage.clear()).catch(() => {});
      await page.goto('about:blank');
      const before = msgs.length;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: t });
      await page.goto(c.base + c.query, { timeout: 120000, waitUntil: 'commit' });
      await page.waitForFunction(() => window.__pcW && window.__pcW.warmEnd !== null && window.__pcW.pieces !== null && window.__pcW.charmIn !== null, null, { timeout: 25000, polling: 50 }).catch(() => {});
      const W = await page.evaluate(() => ({ ...window.__pcW, ff: Math.round((performance.getEntriesByName('gs-first-frame')[0] || {}).startTime || 0) }));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      rows.push({ throttle: t, round: r, ...W, inFirst: W.pieces !== null && W.warmEnd !== null && W.pieces <= W.warmEnd, msgs: msgs.slice(before) });
    }
  await page.goto('about:blank');
  return JSON.stringify({ cfg: c, rows }, null, 1);
}
