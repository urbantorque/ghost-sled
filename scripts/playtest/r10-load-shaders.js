// Round 10, the load lane: whether two builds hand the GPU the same shaders, up to whitespace and comments. Every
// shaderSource call is kept (from before the game's own script runs) through a first visit's title and the first
// seconds of a run, at a forced tier; each source is normalised (comments out, every run of whitespace one space) and
// the two builds' sets compared. The shaders' trim (vite.config.ts glslTrim) passes if the sets are the same.
// (Stills cannot show it: a run's field and its rider's poses differ from one ride to the next on any build.)
//   playwright-cli -s=r10-load eval "window.__shCfg = { builds: { base: 'http://127.0.0.1:4920/r10-load-base/', load: 'http://127.0.0.1:4920/r10-load/' }, tier: 'high' }"
//   playwright-cli -s=r10-load --raw run-code --filename=scripts/playtest/r10-load-shaders.js
async (page) => {
  const c = Object.assign({ builds: {}, tier: 'high', seconds: 4 }, (await page.evaluate(() => window.__shCfg).catch(() => null)) || {});
  await page.addInitScript(() => {
    const S = (window.__shS = []);
    for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!P) continue;
      const f = P.prototype.shaderSource;
      P.prototype.shaderSource = function (sh, src) {
        S.push(src);
        return f.call(this, sh, src);
      };
    }
  });
  const norm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ').trim();
  const sets = {};
  const sizes = {};
  for (const [name, base] of Object.entries(c.builds)) {
    await page.goto('about:blank');
    await page.goto(base + `?platform=mock&debug&tier=${c.tier}`, { timeout: 120000 });
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + `?platform=mock&debug&tier=${c.tier}`, { timeout: 120000 });
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000 });
    await page.waitForTimeout(3000);
    await page.locator('[data-fk="ride"]').first().click();
    await page.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000 });
    await page.waitForTimeout(c.seconds * 1000);
    const raw = await page.evaluate(() => window.__shS);
    sets[name] = new Set(raw.map(norm));
    sizes[name] = { calls: raw.length, unique: sets[name].size, bytes: raw.reduce((s, x) => s + x.length, 0) };
  }
  const [a, b] = Object.keys(sets);
  const onlyA = [...sets[a]].filter((x) => !sets[b].has(x));
  const onlyB = [...sets[b]].filter((x) => !sets[a].has(x));
  return JSON.stringify({ sizes, same: onlyA.length === 0 && onlyB.length === 0, onlyA: onlyA.length, onlyB: onlyB.length, sampleA: onlyA.slice(0, 2).map((x) => x.slice(0, 300)), sampleB: onlyB.slice(0, 2).map((x) => x.slice(0, 300)) }, null, 1);
}
