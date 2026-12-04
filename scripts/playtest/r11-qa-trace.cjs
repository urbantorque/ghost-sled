// Round 11, the qa lane (item 10, DECISIONS 442): the results' first second, traced. smooth4 found the card's making
// (43 to 69 ms) and then a frame of 100 to 217 ms with no script in it, with or without stickers. Here each run ends
// under a DevTools performance trace (CDP Tracing: the timeline's own categories, the compositor's and the GPU
// process's), from about 1.8 s before the results to 1.6 s after, on the release build at 907x510 (cg-907 without the
// autoplay switch: qa-chrome-907). Each run is a fresh page on a fresh save, Ride pressed with the mouse, a few seconds
// ridden by keys, then the sled carried to 90 m from the line along the safe line, as the qa sessions do.
// `stickers: false` takes the run's album frames away before the line (the app's `shots`: keepShots then finds nothing
// to encode); `true` keeps them (a fresh save's run 1 earns its first stickers). The marks 'qa-finished' and
// 'qa-results' are set by a rAF watcher in the frame each phase is first seen. Each trace: <out><tag>.json; read by
// r11-qa-traceread.cjs.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-trace scripts/playtest/r11-qa-trace.cjs http://127.0.0.1:4935/ C:/.../trace/ [high:1,high:0,low:1,low:0]
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [base = 'http://127.0.0.1:4935/', out = './', list = 'high:1,high:0,low:1,low:0', cfgName = 'qa-chrome-907'] = process.argv.slice(2);
const runs = list.split(',').map((x) => ({ tier: x.split(':')[0], stickers: x.split(':')[1] === '1' }));
const CATS = [
  'devtools.timeline',
  'disabled-by-default-devtools.timeline',
  'disabled-by-default-devtools.timeline.frame',
  'blink.user_timing',
  'v8.execute',
  'loading',
  'toplevel',
  'cc',
  'gpu',
  'viz',
  'benchmark',
  'disabled-by-default-devtools.timeline.paint',
];
(async () => {
  const { browser, context } = await launch(cfgName);
  const report = { base, runs: [] };
  try {
    // (A fresh browser's first loads stall 9 to 13 s: the origin loaded once first.)
    const warm = await context.newPage();
    await warm.goto(base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await warm.waitForTimeout(12000);
    await warm.close();
    for (const [i, r] of runs.entries()) {
      const tag = `${r.tier}-${r.stickers ? 'stickers' : 'none'}-${i}`;
      const p = await context.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 200)));
      p.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 200));
      });
      await p.goto(base + '?platform=mock', { timeout: 120000 }).catch(() => {});
      await p.evaluate(() => { try { localStorage.clear(); } catch {} });
      await p.goto('about:blank');
      await p.goto(`${base}?platform=mock&debug&tier=${r.tier}`, { timeout: 120000 });
      await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility()), null, { timeout: 120000, polling: 200 });
      await p.waitForTimeout(2500);
      const b = await p.evaluate(() => { const e = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((x) => x.checkVisibility()); const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      await p.mouse.click(b.x, b.y);
      await p.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 100 });
      const t0 = Date.now();
      let k = 0;
      while (Date.now() - t0 < 6000) {
        const key = k++ % 2 ? 'KeyD' : 'KeyA';
        await p.keyboard.down(key);
        await p.waitForTimeout(350);
        await p.keyboard.up(key);
        await p.waitForTimeout(250);
      }
      const shots = await p.evaluate((keep) => {
        const gs = window.__gs;
        const had = !!gs.shots;
        if (!keep) gs.shots = null;
        return had;
      }, r.stickers);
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
        const r = window.__gs.run;
        r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
        let was = window.__gs.phase;
        const watch = () => {
          const ph = window.__gs.phase;
          if (ph !== was) {
            performance.mark('qa-' + ph);
            was = ph;
          }
          if (!window.__qaWatchDone) requestAnimationFrame(watch);
        };
        watch();
      });
      const cdp = await context.newCDPSession(p);
      await p.waitForTimeout(1000);
      await cdp.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: CATS, recordMode: 'recordContinuously' } });
      const okRes = await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 40000, polling: 100 }).then(() => true).catch(() => false);
      await p.waitForTimeout(1600);
      const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
      await cdp.send('Tracing.end');
      const ev = await done;
      const chunks = [];
      for (;;) {
        const { data, eof, base64Encoded } = await cdp.send('IO.read', { handle: ev.stream, size: 1 << 20 });
        chunks.push(base64Encoded ? Buffer.from(data, 'base64').toString('utf8') : data);
        if (eof) break;
      }
      await cdp.send('IO.close', { handle: ev.stream });
      const data = chunks.join('');
      fs.writeFileSync(`${out}${tag}.json`, data);
      const after = await p.evaluate(() => { window.__qaPin = false; window.__qaWatchDone = true; const gs = window.__gs; return { frames: (gs.frameLog || []).length, frameLog: (gs.frameLog || []).slice(-12), tier: gs.frameStats ? gs.frameStats().tier : null }; }).catch((e) => ({ error: String(e).slice(0, 120) }));
      await p.screenshot({ path: `${out}${tag}.png` }).catch(() => {});
      report.runs.push({ tag, tier: r.tier, stickers: r.stickers, shots, okRes, after, bytes: data.length, errors: errs });
      console.error(`${tag}: results ${okRes}, ${data.length} bytes, frames kept ${after.frames}`);
      await cdp.detach().catch(() => {});
      await p.close();
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(`${out}trace-report.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report.runs.map((r) => [r.tag, r.okRes, r.after.frames, r.errors.length])));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
