// Round 12, the qa lane (17 December, on 8c04eb90): q4's stair of tags on an upright phone, in a frame with no notch.
// The matrix's phone session stood its page upright with the sideways notch kept (47 px each side), so its stair stills
// are 94 px narrower than a phone's. Here each size is a fresh context, touch and a phone's pixel ratio, no safe area:
// the mid-50 save, Lanternfall, Ride, the sled carried along the safe line at 30 m/s (as the matrix carries it) to the
// first gate's row (575 m); a still as the row stands and 1.2 s on, and the row's boxes against the screen's edges.
//   bash scripts/r12/qa-run.sh r12-qa-st scripts/r12/qa-stair2.cjs http://127.0.0.1:4946/ <mid-50.json> <out dir/>
const fs = require('fs');
const { launch } = require('../playtest/r11-qa-launch.cjs');

const [base, midSave, out] = process.argv.slice(2);
const Q = '?platform=mock';
const SIZES = [[390, 844, 3], [320, 568, 2]];

(async () => {
  const { browser, context: warmCtx } = await launch('qa-chrome-907');
  const R = { sizes: {}, errors: [] };
  try {
    const w = await warmCtx.newPage();
    await w.goto(base + Q, { timeout: 120000 }).catch(() => {});
    await w.waitForTimeout(12000);
    await w.close();
    await warmCtx.close();
    const save = fs.readFileSync(midSave, 'utf8');
    for (const [vw, vh, dpr] of SIZES) {
      const tag = `stair-${vw}`;
      const c = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
      const p = await c.newPage();
      p.on('pageerror', (e) => R.errors.push(`${tag} pageerror: ${String(e).slice(0, 200)}`));
      p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().startsWith('[platform]')) R.errors.push(`${tag} ${m.type()}: ${m.text().slice(0, 200)}`); });
      const ready = () => p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && !(window.__gs.ui.title && window.__gs.ui.title.travelling) && Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility() && !e.closest('[inert]')), null, { timeout: 120000, polling: 200 });
      const tapSel = async (sel) => {
        const b = await p.evaluate((sel) => { const e = Array.from(document.querySelectorAll(sel)).find((x) => x.checkVisibility() && !x.closest('[inert]')); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, sel);
        if (!b) return false;
        await p.touchscreen.tap(b.x, b.y);
        return true;
      };
      await p.goto(base + Q, { timeout: 120000 });
      await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
      await p.goto('about:blank');
      await p.goto(base + Q, { timeout: 120000 });
      await ready();
      await p.waitForTimeout(1500);
      if ((await p.evaluate(() => window.__gs.mountain.id)) !== 'lanternfall') {
        await tapSel('[data-fk="m-lanternfall"]');
        await p.waitForFunction(() => window.__gs.mountain.id === 'lanternfall', null, { timeout: 60000, polling: 200 }).catch(() => {});
        await ready().catch(() => {});
        await p.waitForTimeout(1500);
      }
      const S = { mountain: await p.evaluate(() => window.__gs.mountain.id), safe: await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('padding-left')) };
      await p.screenshot({ path: `${out}${tag}-title.png` });
      await tapSel('[data-fk="ride"]');
      await p.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 100 }).catch(() => {});
      await p.waitForTimeout(1500);
      await p.evaluate(() => {
        window.__qaPin = true;
        const loop = () => {
          const rr = window.__gs.run;
          if (rr && window.__qaPin && window.__gs.phase === 'run') {
            const q = rr.sim.s, cc = rr.sim.course;
            q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
            q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
          }
          if (window.__qaPin) requestAnimationFrame(loop);
        };
        loop();
      });
      const row = await p.waitForFunction(() => { const A = window.__gs.world.archTags; return A && A.nRects > 0; }, null, { timeout: 60000, polling: 100 }).then(() => true).catch(() => false);
      S.row = row;
      if (row) {
        await p.waitForTimeout(500);
        for (const [k, gap] of [['row', 0], ['row-near', 1200]]) {
          if (gap) await p.waitForTimeout(gap);
          await p.screenshot({ path: `${out}${tag}-${k}.png` });
          S[k] = await p.evaluate(() => {
            const A = window.__gs.world.archTags;
            const n = A.nRects;
            const rects = A.rects.slice(0, n).map((r) => [Math.round(r.x0), Math.round(r.y0), Math.round(r.x1), Math.round(r.y1)]);
            const R = (a) => Array.from(a || []).slice(0, n).map((v) => (typeof v === 'number' ? Math.round(v) : v));
            return { z: Math.round(window.__gs.run.sim.s.z), vw: innerWidth, vh: innerHeight, n, rects, inside: rects.every((r) => r[0] >= 0 && r[2] <= innerWidth && r[1] >= 0 && r[3] <= innerHeight), xs: R(A.xs), up: R(A.up), ids: R(A.ids) };
          });
        }
      }
      await p.evaluate(() => { window.__qaPin = false; }).catch(() => {});
      R.sizes[tag] = S;
      await c.close();
    }
  } catch (e) {
    R.errors.push('probe: ' + String(e).slice(0, 400));
  }
  await browser.close();
  fs.writeFileSync(`${out}stair2.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R));
})();
