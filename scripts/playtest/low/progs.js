// Round 10, the low lane: how many programs the title has made once the world's warm is done (the smooth2 lane counts 84
// on the title), for a tier and mountain: a cut that changed a material's defines would add programs here.
//   playwright-cli -s=r10-low eval "window.__pgCfg = { base: 'http://127.0.0.1:4980/', tier: 'low', m: 0 }"
//   playwright-cli -s=r10-low --raw run-code --filename=scripts/playtest/low/progs.js
async (page) => {
  const c = { tier: 'low', m: 0, ...((await page.evaluate(() => window.__pgCfg).catch(() => null)) || {}) };
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  await page.goto(c.base + '?platform=mock');
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&m=${c.m}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && window.__gs.world && !window.__gs.world.warming, null, { timeout: 120000, polling: 250 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const w = window.__gs.world;
    const i = w.renderer.info;
    const order = {};
    w.scene.traverse((o) => {
      if (o.renderOrder) order[o.renderOrder] = (order[o.renderOrder] || 0) + 1;
    });
    return { programs: i.programs.length, geometries: i.memory.geometries, textures: i.memory.textures, renderOrders: order, tier: window.__gs.frameStats().tier };
  });
  return JSON.stringify({ ...c, ...r, errors: errors.slice(0, 10) });
}
