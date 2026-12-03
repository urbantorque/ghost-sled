// Round 11, the smooth3 lane: the far shadows' idle jobs over a run's start (farshadow.ts stats: the longest job, its
// stage, the five longest, how many ran over 2, 4, 8 and 16 ms). The page loaded and left to settle, its stats taken,
// Ride, `after` ms, its stats again.
//   playwright-cli -s=<session> eval "window.__cfg = { base: 'http://127.0.0.1:4922/r11-smooth3/', q: '&tier=high&m=0&mood=1' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth3-far.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4922/r11-smooth3/', q: '&tier=high&m=0', settle: 6000, after: 5000 }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
  await page.goto(c.base + `?platform=mock&debug${c.q}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 200 });
  await page.waitForTimeout(c.settle);
  const read = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__gs.world.far.stats)));
  const title = await read();
  await page.evaluate(() => {
    const s = window.__gs.world.far.stats;
    s.maxJobMs = 0;
    s.worst = '';
    s.top = [];
    s.over = [0, 0, 0, 0];
  });
  await page.evaluate(() => window.__gs.ride());
  await page.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 100 });
  await page.waitForTimeout(c.after);
  const run = await read();
  return JSON.stringify({ cfg: c, title, run, errors });
}
