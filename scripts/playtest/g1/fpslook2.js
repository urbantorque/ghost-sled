// Round 12, the g1 lane, after the critics' recheck: G5's report card where the recheck found it wanting, stills only.
// Each page a context of its own (touch: `hasTouch`), `?debug&fps&autoride=1` on a fresh save: the corner readout read
// and shot mid-run (and whether the thumbs' rings stood at the foot), the sled carried to the line, the results' card read
// and shot (its box, its place, Ride's box, whether it covers Ride, the foot's rows); with `runs: 2` Run Again pressed
// (clicked, or tapped: a press the card's box would take fails) and the second results read and shot, whose foot has a
// second row (Garage and Photo); with `garage` the garage opened from the results and shot, and closed. Each page's
// console errors and warnings are kept.
//   playwright-cli -s=<session> eval "window.__fpsCfg = { base: 'http://127.0.0.1:4922/', out: 'C:/.../b15' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/g1/fpslook2.js
async (page) => {
  const c = Object.assign(
    {
      base: 'http://127.0.0.1:4922/',
      out: '',
      m: 0,
      pages: [
        { tag: '1280x720-keys', w: 1280, h: 720, touch: false, runs: 2, garage: true },
        { tag: '1280x617-keys', w: 1280, h: 617, touch: false, runs: 2 },
        { tag: '360x640-touch', w: 360, h: 640, touch: true, runs: 2 },
        { tag: '844x390-touch', w: 844, h: 390, touch: true, runs: 1 },
      ],
    },
    (await page.evaluate(() => window.__fpsCfg).catch(() => null)) || {},
  );
  const browser = page.context().browser();
  const out = { pages: [] };
  const box = (b) => (b ? [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)] : null);
  for (const pg of c.pages) {
    const ctx = await browser.newContext({ viewport: { width: pg.w, height: pg.h }, hasTouch: pg.touch });
    const p = await ctx.newPage();
    const log = [];
    p.on('pageerror', (e) => log.push('pageerror: ' + String(e).slice(0, 300)));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ': ' + m.text().slice(0, 300));
    });
    const r = { tag: pg.tag, results: [], steps: [] };
    const corner = () =>
      p.evaluate(() => {
        const el = document.querySelector('.gs-fps-corner');
        const b = (e) => { const x = e.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; };
        return {
          shown: !!el && getComputedStyle(el).visibility === 'visible' && !el.hidden,
          box: el ? b(el) : null,
          rings: Array.from(document.querySelectorAll('.gs10-spot')).map(b),
          words: Array.from(document.querySelectorAll('.gs10-ring-w')).map((w) => [w.textContent, ...b(w)]),
          lane: !!document.querySelector('.gs10-lane:not(.is-lantern)'),
        };
      });
    const pinToLine = () =>
      p.evaluate(() => {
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
    const card = () =>
      p.evaluate(() => {
        const b = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return x.width > 0 ? { left: x.left, right: x.right, top: x.top, bottom: x.bottom, width: x.width, height: x.height } : null; };
        const k = document.querySelector('.gs-fps-card');
        const ride = b(document.querySelector('.gs9-results [data-fk="again"]'));
        const kb = b(k);
        const over = kb && ride ? !(ride.right <= kb.left || ride.left >= kb.right || ride.bottom <= kb.top || ride.top >= kb.bottom) : null;
        const foot = Array.from(document.querySelectorAll('.gs9-foot > .gs9-b')).map((e) => e.getAttribute('data-fk'));
        return {
          card: kb,
          cls: k ? k.className : null,
          shown: !!k && getComputedStyle(k).visibility === 'visible',
          ride,
          coversRide: over,
          gap: kb && ride ? Math.round(ride.top - kb.bottom) : null,
          col: b(document.querySelector('.gs9-col')),
          mo: b(document.querySelector('.gs9-mo')),
          foot,
          scroll: k ? (k.querySelector('.gs-fps-body').scrollHeight > k.querySelector('.gs-fps-body').clientHeight + 1) : null,
        };
      });
    const round = (o) => JSON.parse(JSON.stringify(o, (key, v) => (typeof v === 'number' ? Math.round(v) : v)));
    try {
      await p.goto(`${c.base}?platform=mock&debug&fps&autoride=1&m=${c.m}&ghosts=0`, { timeout: 120000 });
      await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 250 });
      await p.waitForTimeout(6000);
      r.corner = await corner();
      await p.screenshot({ path: `${c.out}/${pg.tag}-run1-corner.png` });
      for (let n = 1; n <= pg.runs; n++) {
        await pinToLine();
        await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 90000, polling: 100 });
        await p.evaluate(() => (window.__pinOn = false));
        await p.waitForTimeout(3200);
        r.results.push(round({ run: n, ...(await card()) }));
        await p.screenshot({ path: `${c.out}/${pg.tag}-run${n}-card.png` });
        if (n < pg.runs) {
          // (Run Again by a real press on Ride: one the card's box took would fail here.)
          const sel = '.gs9-results [data-fk="again"]';
          try {
            if (pg.touch) await p.tap(sel, { timeout: 5000 });
            else await p.click(sel, { timeout: 5000 });
            r.steps.push(`run ${n}: Ride pressed`);
          } catch (e) {
            r.steps.push(`run ${n}: Ride not pressable: ${String(e).slice(0, 160)}`);
            await p.evaluate(() => document.querySelector('.gs9-results [data-fk="again"]').click());
          }
          await p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000, polling: 100 });
          await p.waitForTimeout(2500);
          r[`corner${n + 1}`] = await corner();
        }
      }
      if (pg.garage) {
        const g = '.gs9-results [data-fk="garage"]';
        if (await p.$(g)) {
          await p.click(g, { timeout: 5000 });
          await p.waitForTimeout(1500);
          r.garage = round({ on: await p.evaluate(() => !!document.querySelector('.gs-garage-on')), ...(await card()) });
          await p.screenshot({ path: `${c.out}/${pg.tag}-garage.png` });
          await p.keyboard.press('Escape');
          await p.waitForTimeout(1200);
          r.garageClosed = round({ on: await p.evaluate(() => !!document.querySelector('.gs-garage-on')), ...(await card()) });
          await p.screenshot({ path: `${c.out}/${pg.tag}-garage-closed.png` });
        } else r.steps.push('no Garage on these results');
      }
    } catch (e) {
      r.error = String(e).slice(0, 300);
      await p.screenshot({ path: `${c.out}/${pg.tag}-error.png` }).catch(() => undefined);
    }
    r.console = log;
    out.pages.push(r);
    await ctx.close();
  }
  return JSON.stringify(out);
}
