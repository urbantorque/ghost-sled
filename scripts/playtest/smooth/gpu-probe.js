// Round 10, the smooth lane: the GPU's time by pass (`?gpu`, the pipeline's timer: EXT_disjoint_timer_query_webgl2)
// over a stretch of a run, for a build switch (`q`) against another, e.g. the snow compiled with and without the D3D
// compiler's optimiser (`&quick=0`, `&quick=1`). The run is ridden by the coverage mode's pilot from `from` seconds;
// the timer's means are read every second for `seconds`, and their medians returned, with the frames' median.
//   playwright-cli -s=r10-smooth eval "window.__gpuCfg = { q: '&debug&gpu&quick=1&tier=high' }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/gpu-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '&debug&gpu&tier=high', from: 4, seconds: 12 }, (await page.evaluate(() => window.__gpuCfg).catch(() => null)) || {});
  await page.goto(`${c.base}?platform=mock${c.q}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming, null, { timeout: 180000, polling: 100 });
  await page.waitForTimeout(1500);
  await page.locator('[data-fk="ride"]').first().click({ timeout: 20000 });
  await page.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 50 });
  await page.evaluate(() => {
    const a = window.__gs;
    const sim = a.run.sim;
    const cc = sim.course;
    a.run.input = { sample: () => { const s = sim.s; if (!s.grounded) return { steer: 4, action: false }; const look = s.z + 4 + s.speed * 0.35; const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08; return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: false }; } };
  });
  await page.waitForTimeout(c.from * 1000);
  const reads = [];
  for (let i = 0; i < c.seconds; i++) {
    await page.waitForTimeout(1000);
    reads.push(await page.evaluate(() => ({ ...window.__gs.world.post.pipe.timer.ms, ft: [...window.__gs.frameTimes].sort((a, b) => a - b)[window.__gs.frameTimes.length >> 1] })));
  }
  const keys = [...new Set(reads.flatMap((r) => Object.keys(r)))];
  const med = (a) => { const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(2) : null; };
  const out = {};
  for (const k of keys) out[k] = med(reads.map((r) => r[k]));
  const timer = await page.evaluate(() => window.__gs.world.post.pipe.timer.available);
  return JSON.stringify({ cfg: c, timer, med: out, tier: await page.evaluate(() => window.__gs.tiers.tier) });
}
