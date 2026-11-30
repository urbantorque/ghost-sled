// Round 10, the low lane: warm a fresh headless browser before a probe. A new browser's first loads stall 9 to 13 s,
// and its program cache is cold (the snow program alone compiles for seconds): each origin is loaded with the probe's
// own query (its tier and mountain, so the programs the probe draws are the ones compiled) and held until the title
// is up and the world's warm is done, then left for a blank page.
//   playwright-cli -s=r10-low eval "window.__wmCfg = { origins: ['http://127.0.0.1:4981/'], query: '&debug&tier=low&m=6' }"
//   playwright-cli -s=r10-low --raw run-code --filename=scripts/playtest/low/warm.js
async (page) => {
  const c = { origins: [], query: '', ...((await page.evaluate(() => window.__wmCfg).catch(() => null)) || {}) };
  const out = [];
  for (const o of c.origins) {
    const t0 = Date.now();
    await page.goto(o + '?platform=mock' + c.query, { timeout: 120000 }).catch(() => {});
    const ok = await page
      .waitForFunction(() => window.__gs && window.__gs.phase === 'title' && window.__gs.world && !window.__gs.world.warming, null, { timeout: 120000, polling: 250 })
      .then(() => true)
      .catch(() => false);
    await page.waitForTimeout(1500);
    out.push({ o, ok, ms: Date.now() - t0 });
    await page.goto('about:blank');
  }
  return JSON.stringify(out);
}
