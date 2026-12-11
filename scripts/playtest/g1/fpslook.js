// Round 12, the g1 lane: G5's report card as a tester meets it, at three sizes, by keys and by touch. Each size a page
// of its own in a context of its own (touch: `hasTouch`, the card's buttons tapped): `?debug&fps&autoride=1`, the
// corner readout shot mid-run, the sled carried to the line, the results' card shot, then worked: by keys, Tab until
// Copy has the focus, Enter (Copied, or Select and copy where the clipboard is refused), Tab to Close, Space (the card
// goes, the results stay: Space on a results screen would run again); by touch, Copy and Close tapped. The page's
// console errors and warnings are kept. (Round 12, after the critics: the card's fill and whether it covers the
// results' Ride; by keys Escape closes it and where the focus goes is read; by touch the clipboard is refused
// (navigator.clipboard taken away before the page loads, as on a plain-http address), and the card is read again
// after a ride home returns to the results, before Close.)
//   playwright-cli -s=<session> eval "window.__fpsCfg = { base: 'http://127.0.0.1:4922/b/', out: 'C:/.../g5' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/g1/fpslook.js
async (page) => {
  const homeAndBack = async (p) => {
    const can = await p.evaluate(() => typeof window.__gs.rideHome === 'function');
    if (!can) return 'no ride home';
    await p.evaluate(() => window.__gs.rideHome());
    await p.waitForTimeout(2500);
    const ph = await p.evaluate(() => window.__gs.phase);
    await p.evaluate(() => window.__gs.endHome());
    await p.waitForTimeout(1500);
    return 'went ' + ph + ', back ' + (await p.evaluate(() => window.__gs.phase)) + ', card ' + (await p.evaluate(() => !!document.querySelector('.gs-fps-card')));
  };
  const c = Object.assign(
    { base: 'http://127.0.0.1:4922/b/', out: '', m: 0, sizes: [[1280, 720], [907, 510], [800, 450]], modes: ['keys', 'touch'] },
    (await page.evaluate(() => window.__fpsCfg).catch(() => null)) || {},
  );
  const browser = page.context().browser();
  const out = { pages: [] };
  for (const [w, h] of c.sizes) {
    for (const mode of c.modes) {
      const tag = `${w}x${h}-${mode}`;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: mode === 'touch' });
      const p = await ctx.newPage();
      if (mode === 'touch') await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }));
      const log = [];
      p.on('pageerror', (e) => log.push('pageerror: ' + String(e).slice(0, 300)));
      p.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ': ' + m.text().slice(0, 300));
      });
      const r = { tag, steps: [] };
      try {
        await p.goto(`${c.base}?platform=mock&debug&fps&autoride=1&m=${c.m}&ghosts=0`, { timeout: 120000 });
        await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 250 });
        await p.waitForTimeout(6000);
        r.corner = await p.evaluate(() => (document.querySelector('.gs-fps-corner') || {}).textContent || null);
        // (Round 12, after batch 9: whether a lesson stood at the screen's foot then, and whether the readout showed. If
        // one did, its lane is taken out by the script, as its leaving would, and the corner shot again.)
        const seen = () => p.evaluate(() => {
          const el = document.querySelector('.gs-fps-corner');
          const lane = document.querySelector('.gs10-lane:not(.is-lantern)');
          const box = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
          return { shown: !!el && getComputedStyle(el).visibility === 'visible' && !el.hidden, box: el ? box(el) : null, lesson: lane ? lane.textContent.trim().slice(0, 40) : null, laneBox: lane ? box(lane) : null };
        });
        r.cornerSeen = await seen();
        await p.screenshot({ path: `${c.out}/${tag}-corner.png` });
        if (r.cornerSeen.lesson) {
          await p.evaluate(() => document.querySelector('.gs10-lane:not(.is-lantern)').remove());
          await p.waitForTimeout(200);
          r.cornerAfterLesson = await seen();
          await p.screenshot({ path: `${c.out}/${tag}-corner-nolesson.png` });
        }
        // (Carried to the line on the safe line, unhurt: r11-matrix.js's pin.)
        await p.evaluate(() => {
          window.__pinOn = true;
          const pin = () => {
            const rr = window.__gs.run;
            if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
              const qq = rr.sim.s, cc = rr.sim.course;
              qq.x = cc.safeX(qq.z); qq.y = cc.ground(qq.x, qq.z);
              qq.vx = ((cc.safeX(qq.z + 1) - cc.safeX(qq.z - 1)) * 34) / 2; qq.vz = 34; qq.vy = 0; qq.speed = 34; qq.grounded = true;
              qq.heading = Math.atan2(qq.vx, qq.vz); qq.velHeading = qq.heading; qq.invuln = 10;
            }
            if (window.__pinOn) requestAnimationFrame(pin);
          };
          pin();
          const rr = window.__gs.run;
          rr.sim.s.z = Math.max(rr.sim.s.z, (rr.sim.course.finishZ ?? 4470) - 160);
        });
        await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 90000, polling: 100 });
        await p.evaluate(() => (window.__pinOn = false));
        await p.waitForTimeout(3000);
        r.card = await p.evaluate(() => {
          const k = document.querySelector('.gs-fps-card');
          if (!k) return null;
          const b = k.getBoundingClientRect();
          const body = k.querySelector('.gs-fps-body');
          const ride = document.querySelector('.gs9-results [data-fk="again"]');
          const rb = ride ? ride.getBoundingClientRect() : null;
          const over = rb ? !(rb.right <= b.left || rb.left >= b.right || rb.bottom <= b.top || rb.top >= b.bottom) : null;
          return { text: k.innerText, box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], scroll: body ? body.scrollHeight > body.clientHeight + 1 : null, fill: getComputedStyle(k).backgroundColor, short: k.classList.contains('is-short'), ride: rb ? [Math.round(rb.left), Math.round(rb.top), Math.round(rb.width), Math.round(rb.height)] : null, coversRide: over };
        });
        await p.screenshot({ path: `${c.out}/${tag}-card.png` });
        if (r.card && mode === 'keys') {
          let n = 0;
          for (; n < 40; n++) {
            const on = await p.evaluate(() => document.activeElement && document.activeElement.closest('.gs-fps-card') && document.activeElement.textContent);
            if (on === 'Copy') break;
            await p.keyboard.press('Tab');
          }
          r.steps.push('Tab x' + n + ' to Copy');
          await p.screenshot({ path: `${c.out}/${tag}-focus.png` });
          await p.keyboard.press('Enter');
          await p.waitForTimeout(400);
          r.steps.push('Enter: ' + (await p.evaluate(() => document.querySelector('.gs-fps-card .gs9-b-secondary').textContent)) + ', phase ' + (await p.evaluate(() => window.__gs.phase)));
          await p.screenshot({ path: `${c.out}/${tag}-copied.png` });
          await p.keyboard.press('Escape');
          await p.waitForTimeout(400);
          r.steps.push('Escape: card ' + (await p.evaluate(() => !!document.querySelector('.gs-fps-card'))) + ', phase ' + (await p.evaluate(() => window.__gs.phase)) + ', focus ' + (await p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + ' ' + (a.getAttribute('data-fk') || '') + ' ' + (a.textContent || '').slice(0, 30) : null; })));
          await p.screenshot({ path: `${c.out}/${tag}-closed.png` });
          // (A closed card stays closed when the ride home returns to the same results.)
          r.steps.push('home and back: ' + (await homeAndBack(p)));
        } else if (r.card) {
          await p.tap('.gs-fps-card .gs9-b-secondary');
          await p.waitForTimeout(400);
          r.steps.push('tap Copy: ' + (await p.evaluate(() => document.querySelector('.gs-fps-card .gs9-b-secondary').textContent)) + ', phase ' + (await p.evaluate(() => window.__gs.phase)));
          await p.screenshot({ path: `${c.out}/${tag}-copied.png` });
          // (A card left open comes back when the ride home returns to the same results.)
          r.steps.push('home and back: ' + (await homeAndBack(p)));
          await p.screenshot({ path: `${c.out}/${tag}-back.png` });
          await p.tap('.gs-fps-card .gs9-b-quiet');
          await p.waitForTimeout(400);
          r.steps.push('tap Close: card ' + (await p.evaluate(() => !!document.querySelector('.gs-fps-card'))) + ', phase ' + (await p.evaluate(() => window.__gs.phase)));
        }
        await p.screenshot({ path: `${c.out}/${tag}-after.png` });
      } catch (e) {
        r.error = String(e).slice(0, 300);
      }
      r.console = log;
      out.pages.push(r);
      await ctx.close();
    }
  }
  return JSON.stringify(out);
}
