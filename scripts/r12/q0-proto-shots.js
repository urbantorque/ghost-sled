// Round 12, the q0 lane (brief items 7 and 8): the prototype pages shot as frames, for the blind pairs, the
// new-player critic and the gate's readers. Each job is one stage page at its still's own size; the console is read.
//   playwright-cli -s=r12-q0-proto eval "window.__q0p = { base, out, jobs: [{ s, v, arch, file }] }"
//   playwright-cli -s=r12-q0-proto --raw run-code --filename=scripts/r12/q0-proto-shots.js
async (page) => {
  const c = (await page.evaluate(() => window.__q0p).catch(() => null)) || { jobs: [] };
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
  });
  const done = [];
  for (const j of c.jobs) {
    if (j.w && j.h) await page.setViewportSize({ width: j.w, height: j.h });
    const url = `${c.base}prototypes/r12/stage.html?s=${encodeURIComponent(j.s)}${j.v === 'order' ? '&v=order' : ''}${j.arch ? '&arch=' + j.arch : ''}`;
    await page.goto(url, { waitUntil: 'load', timeout: 60000 }).catch((e) => errors.push('goto ' + String(e).slice(0, 120)));
    const ok = await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(500);
    await page.screenshot({ path: c.out + j.file, type: j.file.endsWith('.png') ? 'png' : 'jpeg', ...(j.file.endsWith('.png') ? {} : { quality: 88 }) }).catch((e) => errors.push('shot ' + String(e).slice(0, 120)));
    done.push({ file: j.file, ok });
  }
  return JSON.stringify({ done, errors });
}
